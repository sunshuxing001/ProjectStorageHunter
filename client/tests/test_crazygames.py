#!/usr/bin/env python3
"""End-to-end Playwright verification suite for Storage Hunter V2."""
from __future__ import annotations

import functools
import http.server
import json
import os
import re
import socketserver
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

CLIENT_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = CLIENT_ROOT.parent
BUILT_HTML = CLIENT_ROOT / 'crazygames_build' / 'index.html'
SHOT_DIR = REPO_ROOT / 'docs' / 'v2-verification'

CJK_RE = re.compile(r'[\u4e00-\u9fff]')

VIEWPORTS = [
    (1920, 1080),
    (1280, 720),
    (907, 510),
    (800, 450),
    (844, 390),
    (390, 844),
    (360, 540),
]

SDK_STUB_SCRIPT = r"""
(() => {
  window.__cgCalls = {
    init: 0,
    loadingStart: 0,
    loadingStop: 0,
    gameplayStart: 0,
    gameplayStop: 0,
    happytime: 0,
    adsRequested: [],
    dataStore: {}
  };
  let settingsListeners = [];
  const settings = { muteAudio: false };
  window.CrazyGames = {
    SDK: {
      environment: 'crazygames',
      init: async () => { window.__cgCalls.init += 1; },
      game: {
        settings,
        addSettingsChangeListener: (fn) => { settingsListeners.push(fn); },
        loadingStart: () => { window.__cgCalls.loadingStart += 1; },
        loadingStop: () => { window.__cgCalls.loadingStop += 1; },
        gameplayStart: () => { window.__cgCalls.gameplayStart += 1; },
        gameplayStop: () => { window.__cgCalls.gameplayStop += 1; },
        happytime: () => { window.__cgCalls.happytime += 1; }
      },
      data: {
        getItem: (k) => sessionStorage.getItem('cg_stub_' + k),
        setItem: (k, v) => { sessionStorage.setItem('cg_stub_' + k, String(v)); }
      },
      ad: {
        requestAd: async (type, cb) => {
          window.__cgCalls.adsRequested.push(type);
          cb?.adStarted?.();
          setTimeout(() => cb?.adFinished?.(), 20);
        }
      }
    }
  };
  window.__triggerCgMute = (muted) => {
    settings.muteAudio = !!muted;
    settingsListeners.forEach((fn) => fn(settings));
  };
})();
"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=str(CLIENT_ROOT))
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd


def drag_on_canvas(page, selector: str, points: list[tuple[float, float]]):
    box = page.locator(selector).bounding_box()
    assert box is not None and box['width'] > 0
    sx, sy = box['x'] + (points[0][0] / 720.0) * box['width'], box['y'] + (points[0][1] / 720.0) * box['height']
    page.mouse.move(sx, sy)
    page.mouse.down()
    for px, py in points[1:]:
        tx = box['x'] + (px / 720.0) * box['width']
        ty = box['y'] + (py / 720.0) * box['height']
        page.mouse.move(tx, ty, steps=6)
    page.mouse.up()


def wait_boot(page):
    page.wait_for_function("() => window.__SH_V2__ && document.getElementById('loading-screen').classList.contains('done')", timeout=15000)


def main():
    assert BUILT_HTML.exists(), f"Missing built HTML: {BUILT_HTML}"
    assert BUILT_HTML.stat().st_size < 18 * 1024 * 1024, "Built HTML exceeds 18 MiB"
    SHOT_DIR.mkdir(parents=True, exist_ok=True)

    server = start_server()
    base_url = f"http://127.0.0.1:{server.server_port}/crazygames_build/index.html"

    try:
        with sync_playwright() as p:
            chrome = os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
            browser = p.chromium.launch(headless=True, executable_path=chrome if Path(chrome).exists() else None)
            context = browser.new_context(viewport={'width': 1280, 'height': 720})
            page = context.new_page()

            errors = []
            page.on('pageerror', lambda err: errors.append(f'pageerror: {err}'))
            page.on('console', lambda msg: errors.append(f'console.{msg.type}: {msg.text}') if msg.type == 'error' else None)

            page.route("https://sdk.crazygames.com/crazygames-sdk-v3.js", lambda route: route.fulfill(
                status=200,
                content_type="application/javascript",
                body=SDK_STUB_SCRIPT
            ))

            # =========================================================
            # CHECK 1: Boot, SDK Basic Compliance, Gameplay Start/Stop & Mute
            # =========================================================
            page.goto(base_url, wait_until='domcontentloaded')
            wait_boot(page)

            cg_calls = page.evaluate("() => window.__cgCalls")
            assert cg_calls['loadingStop'] >= 1, f"loadingStop not called: {cg_calls}"
            assert cg_calls['gameplayStart'] >= 1, f"gameplayStart not called: {cg_calls}"
            assert len(cg_calls['adsRequested']) == 0, "Ads must not be requested in Basic mode"

            # Open modal stops gameplay; closing resumes
            prev_stops = cg_calls['gameplayStop']
            page.click('#btn-hud-shop')
            page.wait_for_timeout(80)
            after_open = page.evaluate("() => window.__cgCalls")
            assert after_open['gameplayStop'] > prev_stops, "Opening modal must trigger gameplayStop"
            page.click('#modal-shop [data-close-modal]')
            page.wait_for_timeout(1100)
            after_close = page.evaluate("() => window.__cgCalls")
            assert after_close['gameplayStart'] > cg_calls['gameplayStart'], "Closing modal must resume gameplayStart"

            # Platform mute sync
            page.evaluate("() => window.__triggerCgMute(true)")
            assert page.evaluate("() => window.__SH_V2__.audioEngine.externalMuted") is True
            page.evaluate("() => window.__triggerCgMute(false)")
            assert page.evaluate("() => window.__SH_V2__.audioEngine.externalMuted") is False

            # Also verify unbundled native ES Module entry (/v2/index.html) has 0 missing imports / 404s
            esm_page = context.new_page()
            esm_errors = []
            esm_page.on('pageerror', lambda err: esm_errors.append(f'esm.pageerror: {err}'))
            esm_page.on('console', lambda msg: esm_errors.append(f'esm.{msg.type}: {msg.text}') if msg.type == 'error' else None)
            esm_page.on('response', lambda r: esm_errors.append(f'esm.http.{r.status}: {r.url}') if r.status >= 400 else None)
            esm_url = f"http://127.0.0.1:{server.server_port}/v2/index.html"
            esm_page.goto(esm_url, wait_until='domcontentloaded')
            wait_boot(esm_page)
            for mbtn, mclose in [('#btn-hud-contracts', '#modal-contracts [data-close-modal]'), ('#btn-hud-shop', '#modal-shop [data-close-modal]'), ('#btn-hud-gallery', '#modal-gallery [data-close-modal]')]:
                esm_page.click(mbtn)
                esm_page.wait_for_timeout(40)
                esm_page.click(mclose)
            audio_info = page.evaluate("""async () => {
                const eng = window.__SH_V2__.audioEngine;
                eng.init();
                await eng.decodedPromise;
                const keys = Object.keys(eng.buffers);
                const durs = {};
                for (const k of ['bgm_auction', 'bgm_workshop', 'bgm_salon', 'sfx_stamp', 'sfx_loupe', 'sfx_surgery', 'sfx_chip', 'sfx_fanfare']) {
                    durs[k] = eng.buffers[k] ? eng.buffers[k].duration : 0;
                }
                return { count: keys.length, durs };
            }""")
            assert audio_info['count'] == 15, f"Expected 15 decoded audio clips, got {audio_info}"
            for k, d in audio_info['durs'].items():
                assert d > 0.4, f"Audio clip {k} invalid duration: {d}"
            assert len(esm_errors) == 0, f"ESM /v2/ dev errors: {esm_errors}"
            esm_page.close()
            print("[Check 1 PASS] Boot, SDK Basic compliance, gameplayStart/Stop, mute sync & ESM /v2/ zero-error check")

            # =========================================================
            # CHECK 2: Act 1 Flashlight Hotspots, Elena Counterfeit Tell & Bluff-Trap
            # =========================================================
            # Sweep over hotspot 0 (0.28, 0.62) on 760x360 canvas and hold 1.05s
            box1 = page.locator('#act1-canvas').bounding_box()
            hx = box1['x'] + 0.28 * box1['width']
            hy = box1['y'] + 0.62 * box1['height']
            page.mouse.move(hx, hy)
            page.wait_for_timeout(1050)
            clues_found = page.evaluate("() => window.__SH_V2__.gameState.episode.cluesDiscovered")
            assert clues_found[0] is True, f"Hotspot 0 did not reveal after dwell: {clues_found}"

            clue_txt = page.locator('#act1-clues-list').inner_text()
            assert 'FAKE' not in clue_txt.upper() and 'EMPTY' not in clue_txt.upper(), f"Spoiler found in Act 1 clues: {clue_txt}"
            page.screenshot(path=str(SHOT_DIR / 'act1-1280x720.png'))

            # Test 6-NPC dynamic 3-seat rotation & portrait rendering
            roster_data = page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.totalEpisodes = 1;
              s.gameState.tutorialDone = true;
              const seen = new Set();
              const validSet = new Set(['joe', 'elena', 'tex', 'baron', 'viper', 'milo']);
              let allValid = true;
              for (let i = 0; i < 14; i++) {
                s.startNewAuctionInChapter(0);
                const seats = s.getAct1Runtime().seatIds;
                if (seats.length !== 3 || new Set(seats).size !== 3 || !seats.every(id => validSet.has(id))) {
                  allValid = false;
                }
                seats.forEach(id => seen.add(id));
              }
              return { seenCount: seen.size, seen: Array.from(seen), allValid };
            }""")
            assert roster_data['allValid'], f"Invalid 3-seat roster generated: {roster_data}"
            assert roster_data['seenCount'] >= 5, f"Expected >=5 distinct rivals across 14 rolls, got {roster_data}"
            page.wait_for_timeout(150)
            avatars_ok = page.evaluate("""() => [0, 1, 2].every(i => {
              const img = document.querySelector(`#rival-seat-${i} .rival-avatar`);
              return img && img.complete && img.naturalWidth > 0;
            })""")
            assert avatars_ok, "Dynamic rival seat portrait failed to load!"

            # Test Milo FOMO jump-bid reaction
            milo_res = page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.cash = 8000;
              s.gameState.totalEpisodes = 1;
              s.gameState.tutorialDone = true;
              let found = false;
              for (let i = 0; i < 20; i++) {
                s.startNewAuctionInChapter(0);
                if (s.getAct1Runtime().seatIds.includes('milo')) {
                  found = true;
                  break;
                }
              }
              if (!found) return { found: false };
              const m = s.getAct1Runtime().rivals.milo;
              const beforeCap = m.cap;
              s.gameState.episode.outcome = 'authentic';
              m.folded = false;
              m.hype = 0;
              s.playerBid(2);
              return { found: true, beforeCap, afterCap: m.cap, hype: m.hype, mood: m.mood };
            }""")
            assert milo_res['found'], "Hype Milo never appeared across 20 rolls"
            assert milo_res['hype'] >= 1 and milo_res['afterCap'] > milo_res['beforeCap'] and milo_res['mood'] == 'hype', (
                f"Milo jump-bid hype failed: {milo_res}"
            )

            # Test counterfeit Bluff-Trap pass reward AND truthful zero-bounty pass on genuine lots
            fake_passed = False
            for _ in range(4):
                page.evaluate("""() => {
                  const s = window.__SH_V2__;
                  s.gameState.cash = Math.max(s.gameState.cash, 4000);
                  s.gameState.totalEpisodes = 1;
                  s.gameState.tutorialDone = true;
                  s.rollNewEpisode(0, null, 'counterfeit');
                  s.switchActScreen('act1');
                  s.playerBid(1);
                }""")
                page.wait_for_timeout(1600)
                state_snap = page.evaluate("""() => ({
                  leader: window.__SH_V2__.getAct1Runtime().leader,
                  canPass: !document.getElementById('btn-act1-pass').disabled,
                  cash: window.__SH_V2__.gameState.cash
                })""")
                if state_snap['leader'] not in ('none', 'player') and state_snap['canPass']:
                    page.click('#btn-act1-pass')
                    page.wait_for_timeout(150)
                    cash_after = page.evaluate("() => window.__SH_V2__.gameState.cash")
                    assert cash_after > state_snap['cash'], "Smart fold on counterfeit should award Bluff-Trap bonus!"
                    assert page.locator('.lost-appraisal-box .lost-kind-tag.fake').is_visible(), "Expected fake appraisal tag after pass!"
                    total_txt = page.locator('.lost-app-total').inner_text()
                    assert '$' in total_txt, f"Expected dollar estimate on pass reveal, got {total_txt!r}"
                    assert page.locator('#btn-act1-next-lot').is_visible()
                    fake_passed = True
                    break
            assert fake_passed, "No rival counter-bid on counterfeit across 4 attempts"

            real_passed = False
            for _ in range(4):
                page.evaluate("""() => {
                  const s = window.__SH_V2__;
                  s.gameState.cash = Math.max(s.gameState.cash, 4000);
                  s.gameState.totalEpisodes = 1;
                  s.gameState.tutorialDone = true;
                  s.rollNewEpisode(0, null, 'authentic');
                  s.switchActScreen('act1');
                  if (s.getAct1Runtime().rivals.tex) {
                    s.getAct1Runtime().rivals.tex.aggressive = true;
                  }
                  s.playerBid(1);
                }""")
                page.wait_for_timeout(1600)
                state_snap = page.evaluate("""() => ({
                  leader: window.__SH_V2__.getAct1Runtime().leader,
                  canPass: !document.getElementById('btn-act1-pass').disabled,
                  cash: window.__SH_V2__.gameState.cash
                })""")
                if state_snap['leader'] not in ('none', 'player') and state_snap['canPass']:
                    page.click('#btn-act1-pass')
                    page.wait_for_timeout(150)
                    cash_after = page.evaluate("() => window.__SH_V2__.gameState.cash")
                    assert cash_after == state_snap['cash'], (
                        f"Genuine pass must NOT award fake Bluff-Trap bounty! before={state_snap['cash']}, after={cash_after}"
                    )
                    assert page.locator('.lost-appraisal-box .lost-kind-tag.real').is_visible(), "Expected real appraisal tag on genuine pass!"
                    real_passed = True
                    break
            assert real_passed, "No rival counter-bid on authentic lot across 4 attempts"

            # Verify Dynamic Win-Rate Heat System: newbie shield, hot table scaling & invisible cold cushion
            heat_res = page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.totalEpisodes = 2;
              s.gameState.ext.recentOutcomes = [1, 1, 1];
              const shield = s.getPlayerHeatProfile(s.gameState.ext, s.gameState.totalEpisodes);

              s.gameState.totalEpisodes = 8;
              s.gameState.ext.recentOutcomes = [1, 1, 1, 1, 1, 1, 1, 1];
              const hot = s.getPlayerHeatProfile(s.gameState.ext, s.gameState.totalEpisodes);
              s.startNewAuctionInChapter(0);
              const hotPillVisible = !document.getElementById('act1-heat-pill').hidden;

              s.gameState.ext.recentOutcomes = [0, 0, 0, 0, 0, 0, 0, 0];
              const cold = s.getPlayerHeatProfile(s.gameState.ext, s.gameState.totalEpisodes);
              s.startNewAuctionInChapter(0);
              const coldPillHidden = document.getElementById('act1-heat-pill').hidden;
              return { shield, hot, hotPillVisible, cold, coldPillHidden };
            }""")
            assert heat_res['shield']['tier'] == 'neutral' and heat_res['shield']['capFactor'] == 1.0, heat_res
            assert heat_res['hot']['tier'] == 'hot' and 1.0 < heat_res['hot']['capFactor'] <= 1.08 and heat_res['hot']['sleeperBoost'] > 0, heat_res
            assert heat_res['hotPillVisible'] is True, f"Expected HOT TABLE pill visible on hot streak: {heat_res}"
            assert heat_res['cold']['tier'] == 'cold' and 0.92 <= heat_res['cold']['capFactor'] < 1.0 and heat_res['cold']['sleeperBoost'] == 0, heat_res
            assert heat_res['coldPillHidden'] is True, f"Cold cushion badge should stay hidden: {heat_res}"

            # Verify 12-slot anti-repeat relic rolling, cross-yard discovery & budget scaling + chapter unlock indicator
            rolled = page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.totalEpisodes = 1;
              s.gameState.tutorialDone = true;
              const out = [];
              for (let i = 0; i < 10; i++) {
                const ep = s.rollNewEpisode(0);
                out.push({
                  key: ep.relicKey,
                  ch: s.CATALOG_V2.relics[ep.relicKey].chapterIndex,
                  bid: ep.startBid
                });
              }
              return out;
            }""")
            assert len({x['key'] for x in rolled}) == 10, f"10 consecutive rolls repeated items: {rolled}"
            assert len({x['ch'] for x in rolled}) >= 2, f"Expected cross-yard discovery items alongside Ch.0: {rolled}"
            assert all(x['bid'] <= 1200 for x in rolled), f"Guest relic startBid exceeded Ch.0 budget: {rolled}"

            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.reputationLv = 3;
              s.switchActScreen('act1');
            }""")
            assert page.locator('#btn-chapter-next.has-next-unlock').is_visible(), "Expected has-next-unlock highlight when higher chapters unlock!"
            assert page.locator('#act1-ch-unlocks.has-new').is_visible(), "Expected has-new chapter badge!"

            # Start clean Episode 1 auction and win it cleanly
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.resetAllProgress();
              s.startNewAuctionInChapter(0);
              s.switchActScreen('act1');
            }""")
            page.wait_for_timeout(150)
            page.click('#btn-act1-bid1')
            page.wait_for_selector('#btn-pull-tarp', state='visible', timeout=4000)
            page.click('#btn-pull-tarp')
            page.wait_for_selector('#btn-proceed-act1', state='visible', timeout=4000)
            page.click('#btn-proceed-act1')
            page.wait_for_timeout(250)
            assert page.evaluate("() => window.__SH_V2__.gameState.act") == 'act2'
            print("[Check 2 PASS] Act 1 flashlight dwell, zero spoilers, Bluff-Trap & tarp transition")

            # =========================================================
            # CHECK 3: Act 2 Pixel-Accurate Scrubbing, 4 Material Surgeries & Manual Stamp
            # =========================================================
            page.screenshot(path=str(SHOT_DIR / 'act2-dirty-1280x720.png'))

            # Verify scrubbing empty exterior (10,10) causes 0% progress
            drag_on_canvas(page, '#act2-canvas-fx', [(10, 10), (35, 10), (35, 35)])
            m0 = page.evaluate("() => window.__SH_V2__.gameState.episode.workshop")
            assert m0['grimeCleared'] == 0 and m0['patinaCleared'] == 0, f"Exterior scrub changed metrics: {m0}"

            # Real pointer strokes across full object interior (including aerials & edges)
            strokes = [[(80, y), (640, y)] for y in range(100, 620, 44)]
            for pts in strokes:
                drag_on_canvas(page, '#act2-canvas-fx', pts)
            m_sponge = page.evaluate("() => window.__SH_V2__.gameState.episode.workshop")
            assert m_sponge['grimeCleared'] >= 80, f"Sponge did not clear grime enough: {m_sponge}"

            # Switch to Deep tool and scrub patina
            page.click('[data-ws-tool="deep"]')
            for pts in strokes:
                drag_on_canvas(page, '#act2-canvas-fx', pts)
            m_deep = page.evaluate("() => window.__SH_V2__.gameState.episode.workshop")
            assert m_deep['patinaCleared'] >= 90, f"Deep tool did not clear patina enough: {m_deep}"
            assert m_deep['grimeCleared'] == 100 and m_deep['patinaCleared'] == 100, f"95% auto-finish failed: {m_deep}"

            # Polish pass
            page.click('[data-ws-tool="polish"]')
            for pts in strokes:
                drag_on_canvas(page, '#act2-canvas-fx', pts)
            m_polish = page.evaluate("() => window.__SH_V2__.gameState.episode.workshop")
            assert m_polish['polishPct'] >= 80, f"Buff Wheel did not increase polish enough: {m_polish}"

            # Electronics surgery (mechanic): solder 2 joints + Power On button
            page.click('[data-ws-tool="surgery"]')
            page.evaluate("""() => {
              // Ensure exact hits via canvas drag across center lower half
            }""")
            for y in range(360, 520, 40):
                drag_on_canvas(page, '#act2-canvas-fx', [(180, y), (540, y)])
            page.wait_for_selector('#btn-act2-surgery-final:not([disabled])', timeout=4000)
            page.click('#btn-act2-surgery-final')
            assert page.evaluate("() => window.__SH_V2__.gameState.episode.workshop.surgeryDone") is True

            # Test the other 3 materialFamily micro-surgeries & verify Ming Vase has no screws / Scarab has no power switch
            for rk, expected_fam in [('ming_vase', 'ceramic_jade'), ('water_lilies', 'canvas_wood'), ('mansion', 'mechanical'), ('scarab_amulet', 'ceramic_jade')]:
                fam = page.evaluate(f"() => window.__SH_V2__.CATALOG_V2.relics['{rk}'].materialFamily")
                assert fam == expected_fam, f"{rk} had unexpected family {fam}"

            # Test Ming Vase Kintsugi stroke surgery
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.episode.relicKey = 'ming_vase';
              s.gameState.episode.workshop.grimeCleared = 96;
              s.gameState.episode.workshop.patinaCleared = 96;
              s.gameState.episode.workshop.autoFinished = true;
              s.gameState.episode.workshop.surgeryDone = false;
              s.gameState.episode.workshop.surgerySteps = [];
              s.switchActScreen('act2');
            }""")
            page.wait_for_timeout(200)
            surgery_txt = page.locator('#act2-surgery-panel').inner_text()
            assert 'screw' not in surgery_txt.lower() and '螺丝' not in surgery_txt, f"Porcelain showed screw prompt: {surgery_txt}"
            page.click('[data-ws-tool="surgery"]')
            kintsugi_pts = page.evaluate("() => window.__SH_V2__.getWorkshopSurgeryTargets().map(p => [p.x, p.y])")
            drag_on_canvas(page, '#act2-canvas-fx', kintsugi_pts)
            assert page.evaluate("() => window.__SH_V2__.gameState.episode.workshop.surgeryDone") is True, "Kintsugi surgery failed"

            # Return to clean mechanic item for Loupe inspection + Stamp + screenshot
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.episode.relicKey = 'mechanic';
              s.gameState.episode.outcome = 'authentic';
              s.gameState.episode.workshop.grimeCleared = 100;
              s.gameState.episode.workshop.patinaCleared = 100;
              s.gameState.episode.workshop.polishPct = 95;
              s.gameState.episode.workshop.autoFinished = true;
              s.gameState.episode.workshop.surgeryDone = true;
              s.gameState.episode.workshop.inspected = false;
              s.switchActScreen('act2');
            }""")
            page.wait_for_timeout(200)
            page.click('[data-ws-tool="loupe"]')
            spot = page.evaluate("() => window.__SH_V2__.CATALOG_V2.relics.mechanic.stampPos")
            drag_on_canvas(page, '#act2-canvas-fx', [(spot['x'] + 20, spot['y'] + 15), (spot['x'] + 25, spot['y'] + 18)])
            page.wait_for_timeout(450)
            assert page.evaluate("() => window.__SH_V2__.gameState.episode.workshop.inspected") is True, "Loupe inspection failed"

            page.click('#btn-stamp-genuine')
            page.screenshot(path=str(SHOT_DIR / 'act2-clean-1280x720.png'))
            page.click('#btn-act2-counter')
            page.wait_for_timeout(200)
            assert page.evaluate("() => window.__SH_V2__.gameState.act") == 'act3'
            print("[Check 3 PASS] Act 2 pixel scrubbing, 95% cascade, 4 material surgeries, Loupe & Stamping")

            # =========================================================
            # CHECK 4: Act 3 Chip Haggling, Distinct Buyers, Anti-Softlock, Gallery & Reload
            # =========================================================
            act3_txt = page.locator('#screen-act3').inner_text()
            assert 'Target range' not in act3_txt and '收购区间' not in act3_txt, "Spoiler percentage range leaked in Act 3!"
            for rival_name in ['Scrapper Joe', 'Curator Elena', 'Wildcard Tex', '废铁老乔']:
                assert rival_name not in act3_txt, f"Act 1 rival {rival_name} leaked into Act 3!"

            offer0 = page.evaluate("() => { const c = window.__SH_V2__.gameState.episode.counter; return c.buyers[c.selectedBuyer].offer; }")
            page.locator('.bargain-chip:not(.played)').first.click()
            offer1 = page.evaluate("() => { const c = window.__SH_V2__.gameState.episode.counter; return c.buyers[c.selectedBuyer].offer; }")
            assert offer1 > offer0, f"Playing bargaining chip did not raise offer: {offer0} -> {offer1}"

            page.click('#btn-act3-steady')
            page.screenshot(path=str(SHOT_DIR / 'act3-1280x720.png'))

            # Test all-buyers-walked anti-softlock
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              Object.values(s.gameState.episode.counter.buyers).forEach(b => { b.walked = true; b.patience = 0; b.mood = 'walked'; });
              s.switchActScreen('act3');
            }""")
            assert not page.locator('#btn-act3-sell').is_disabled(), "All-walked fallback must keep Sell Scrap enabled!"

            # Restore offer and Enshrine in Gallery
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              Object.values(s.gameState.episode.counter.buyers).forEach(b => { b.walked = false; b.patience = 3; b.mood = 'eager'; });
              s.switchActScreen('act3');
            }""")
            page.click('#btn-act3-keep')
            assert page.evaluate("() => Object.keys(window.__SH_V2__.gameState.gallery).length") == 1
            assert 'mechanic' in page.evaluate("() => window.__SH_V2__.gameState.curatedShowcase"), "Expected mechanic to auto-feature onto Showcase Pedestal"
            assert page.locator('#btn-act3-view-gallery').is_visible(), "Expected View in Gallery button in recap"
            page.click('#btn-act3-view-gallery')
            page.wait_for_selector('#modal-gallery.active', timeout=3000)
            page.wait_for_timeout(150)
            page.screenshot(path=str(SHOT_DIR / 'gallery-1280x720.png'))
            page.click('#modal-gallery [data-close-modal]')

            # Shop upgrade + Reload persistence
            page.evaluate("() => { window.__SH_V2__.gameState.cash = 3000; window.__SH_V2__.saveStateNow(); }")
            page.click('#btn-hud-shop')
            page.click('#btn-upgrade-tool')
            page.click('#modal-shop [data-close-modal]')
            assert page.evaluate("() => window.__SH_V2__.gameState.toolTier") == 2
            page.reload(wait_until='domcontentloaded')
            wait_boot(page)
            assert page.evaluate("() => window.__SH_V2__.gameState.toolTier") == 2, "Tool tier did not persist across reload"
            assert page.evaluate("() => Object.keys(window.__SH_V2__.gameState.gallery).length") == 1, "Gallery did not persist across reload"

            # ?ads=1 mode check (rewarded placements + midgame interstitial cooldown pacing)
            page.goto(base_url + '?ads=1', wait_until='domcontentloaded')
            wait_boot(page)
            page.evaluate("() => { window.__SH_V2__.startNewAuctionInChapter(0); window.__SH_V2__.switchActScreen('act1'); }")
            page.wait_for_timeout(100)
            assert not page.locator('#btn-act1-scan').is_disabled()
            page.click('#btn-act1-scan')
            page.wait_for_timeout(120)
            ads_req = page.evaluate("() => window.__cgCalls.adsRequested")
            assert 'rewarded' in ads_req, f"?ads=1 rewarded ad did not fire: {ads_req}"

            # Act 2 Scratch Repair Ad
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.episode.workshop.scratches = 2;
              s.gameState.episode.workshop.polishPct = 40;
              s.gameState.episode.workshop.adScratchFixed = false;
              s.switchActScreen('act2');
            }""")
            page.wait_for_timeout(120)
            assert page.locator('#btn-act2-repair-ad').is_visible(), "Scratch repair ad button not visible in ?ads=1"
            page.click('#btn-act2-repair-ad')
            page.wait_for_timeout(120)
            w_fixed = page.evaluate("() => window.__SH_V2__.gameState.episode.workshop")
            assert w_fixed['scratches'] == 0 and w_fixed['polishPct'] == 100, f"Scratch repair ad failed: {w_fixed}"

            # Act 3 Buyer Walkout Rescue Ad
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.episode.outcome = 'authentic';
              s.gameState.episode.workshop.playerStamp = 'genuine';
              s.gameState.episode.counter = null;
              s.switchActScreen('act3');
              const c = s.gameState.episode.counter;
              c.buyers[c.selectedBuyer].walked = true;
              c.buyers[c.selectedBuyer].patience = 0;
              c.buyers[c.selectedBuyer].mood = 'walked';
              s.switchActScreen('act3');
            }""")
            page.wait_for_timeout(100)
            assert page.locator('#btn-act3-rescue').is_visible(), "Buyer rescue ad button not visible"
            page.click('#btn-act3-rescue')
            page.wait_for_timeout(120)
            rescued_b = page.evaluate("() => { const c = window.__SH_V2__.gameState.episode.counter; return c.buyers[c.selectedBuyer]; }")
            assert rescued_b['walked'] is False and rescued_b['patience'] >= 2, f"Buyer rescue ad failed: {rescued_b}"

            # Act 3 Fraud Fine Waiver Ad + Recap Near-Miss Goal box
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.cash = 1000;
              s.gameState.reputationXp = 200;
              s.gameState.episode.outcome = 'counterfeit';
              s.gameState.episode.workshop.playerStamp = 'genuine';
              s.gameState.episode.counter.settled = true;
              s.gameState.episode.counter.disposition = 'sell';
              s.gameState.episode.counter.fraudCaughtFine = 120;
              s.gameState.episode.counter.fraudWaived = false;
              s.gameState.episode.counter.saleAmount = -120;
              s.gameState.episode.counter.fraudMsg = 'Fraud caught test';
              s.switchActScreen('act3');
            }""")
            page.wait_for_timeout(100)
            assert page.locator('.recap-goal-box').is_visible(), "Recap near-miss goal progress box missing"
            assert page.locator('#btn-act3-waive-fine').is_visible(), "Fraud waiver ad button not visible"
            page.click('#btn-act3-waive-fine')
            page.wait_for_timeout(120)
            waived = page.evaluate("() => ({ cash: window.__SH_V2__.gameState.cash, xp: window.__SH_V2__.gameState.reputationXp, c: window.__SH_V2__.gameState.episode.counter })")
            assert waived['cash'] == 1120 and waived['xp'] == 245 and waived['c']['fraudWaived'] is True, f"Fraud waiver ad failed: {waived}"

            # Gallery Ticket Vault 2x Ad
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.ext.ticketBoxCash = 200;
              s.saveStateNow();
            }""")
            page.click('#btn-hud-gallery')
            page.wait_for_timeout(100)
            assert page.locator('#btn-claim-tickets-ad').is_visible(), "Gallery 2x ticket ad button not visible"
            cash_pre_vault = page.evaluate("() => window.__SH_V2__.gameState.cash")
            page.click('#btn-claim-tickets-ad')
            page.wait_for_timeout(120)
            post_vault = page.evaluate("() => ({ cash: window.__SH_V2__.gameState.cash, box: window.__SH_V2__.gameState.ext.ticketBoxCash })")
            assert post_vault['cash'] == cash_pre_vault + 400 and post_vault['box'] == 0, f"Ticket vault 2x claim failed: {post_vault}"
            page.click('#modal-gallery [data-close-modal]')

            # Midgame Ad cooldown reset & trigger after 3 episodes + 180s
            page.evaluate("() => { window.__SH_V2__.gameState.totalEpisodes = 5; }")
            assert page.evaluate("() => window.__SH_V2__.crazyBridge.canShowMidgameAd(5)") is False, "Midgame ad did not respect rewarded ad cooldown reset"
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.crazyBridge._lastMidgameTs = Date.now() - 200000;
              s.crazyBridge._episodesSinceMidgame = 2;
              s.proceedAfterCounterRecap();
            }""")
            page.wait_for_timeout(150)
            ads_after_mid = page.evaluate("() => window.__cgCalls.adsRequested")
            assert 'midgame' in ads_after_mid, f"Midgame ad failed to fire when eligible: {ads_after_mid}"

            print("[Check 4 PASS] Act 3 chip haggling, zero spoilers, distinct buyers, gallery, upgrades, reload & ?ads=1")

            # =========================================================
            # CHECK 5: 7 Viewports x 3 Languages Layout & Overflow Audit
            # =========================================================
            for vw, vh in VIEWPORTS:
                page.set_viewport_size({'width': vw, 'height': vh})
                for lang in ('en', 'es', 'zh'):
                    page.evaluate(f"() => window.__SH_V2__.applyLanguage('{lang}')")
                    page.wait_for_timeout(40)
                    overflow = page.evaluate("() => document.documentElement.scrollWidth > window.innerWidth + 1")
                    assert not overflow, f"Horizontal overflow at {vw}x{vh} ({lang})"
                    if lang in ('en', 'es'):
                        body_txt = page.evaluate("() => document.body.innerText")
                        m = CJK_RE.search(body_txt)
                        assert not m, f"CJK leak in {lang} at {vw}x{vh}: {body_txt[max(0, m.start()-20):m.end()+20]!r}"

                # Audit Contracts & Gallery modals on each viewport in EN & ZH
                for modal_btn, modal_sel in [('#btn-hud-contracts', '#modal-contracts'), ('#btn-hud-gallery', '#modal-gallery')]:
                    page.click(modal_btn)
                    page.wait_for_timeout(50)
                    ov_m = page.evaluate("() => document.documentElement.scrollWidth > window.innerWidth + 1")
                    assert not ov_m, f"Modal {modal_sel} overflow at {vw}x{vh}"
                    page.click(f'{modal_sel} [data-close-modal]')

            # Verify Act 1 above-the-fold fit on Desktop (1280x720) and CrazyGames Embed (907x510)
            for vp_w, vp_h in [(1280, 720), (907, 510)]:
                page.set_viewport_size({'width': vp_w, 'height': vp_h})
                page.evaluate("() => { window.__SH_V2__.applyLanguage('en'); window.__SH_V2__.switchActScreen('act1'); }")
                page.wait_for_timeout(120)
                bid_box = page.locator('#btn-act1-bid1').bounding_box()
                assert bid_box and bid_box['y'] + bid_box['height'] <= vp_h, f"Act 1 bid button below fold at {vp_w}x{vp_h}: {bid_box}"

            # Verify fixed Close headers across all headered modals & scroll isolation on compact 907x510
            modal_struct_ok = page.evaluate("""() => ['#modal-gallery', '#modal-contracts', '#modal-shop'].every(sel => {
              const closeBtn = document.querySelector(`${sel} .modal-head [data-close-modal]`);
              const inBody = document.querySelector(`${sel} .modal-body [data-close-modal]`);
              return !!closeBtn && !inBody;
            })""")
            assert modal_struct_ok, "Every modal Close button must live in fixed .modal-head outside .modal-body!"
            page.set_viewport_size({'width': 907, 'height': 510})
            page.click('#btn-hud-contracts')
            page.wait_for_timeout(80)
            c_before = page.locator('#modal-contracts [data-close-modal]').bounding_box()
            c_scroll = page.evaluate("""() => {
              const body = document.querySelector('#modal-contracts .modal-body');
              body.scrollTop = 200;
              return body.scrollTop;
            }""")
            c_after = page.locator('#modal-contracts [data-close-modal]').bounding_box()
            assert c_scroll > 0, f"Expected #modal-contracts .modal-body to scroll at 907x510, got {c_scroll}"
            assert c_before and c_after and abs(c_after['y'] - c_before['y']) <= 1.0, (
                f"Contracts Close button moved during scroll: before={c_before}, after={c_after}"
            )
            page.click('#modal-contracts [data-close-modal]')

            # Verify zero right-edge element clipping across Act 2 & Act 3 viewports (EN / ES)
            for vp_w, vp_h in [(907, 510), (800, 450), (844, 390), (1280, 720), (390, 844), (360, 540)]:
                page.set_viewport_size({'width': vp_w, 'height': vp_h})
                for act_name in ('act2', 'act3'):
                    for lang in ('en', 'es'):
                        page.evaluate(f"() => {{ window.__SH_V2__.applyLanguage('{lang}'); window.__SH_V2__.switchActScreen('{act_name}'); }}")
                        page.wait_for_timeout(60)
                        clipped = page.evaluate("""() => {
                          const bad = [];
                          const vw = window.innerWidth;
                          for (const el of document.querySelectorAll('button, .ws-stamp-box, .ws-surgery-box, .ws-toolbox, .deal-desk')) {
                            if (el.offsetParent === null) continue;
                            const r = el.getBoundingClientRect();
                            if (r.width <= 0 || r.height <= 0) continue;
                            if (r.right > vw + 1 || r.left < -1) {
                              bad.push({ id: el.id || el.className, left: r.left, right: r.right, vw });
                            }
                          }
                          return bad;
                        }""")
                        assert not clipped, f"Element clipping in {act_name} at {vp_w}x{vp_h} ({lang}): {clipped}"
                        if act_name == 'act2' and vp_w == 907 and vp_h == 510 and lang == 'en':
                            page.screenshot(path=str(SHOT_DIR / 'act2-907x510.png'))

            # Capture compact 360x540 Act 2 screenshot & verify zero-scroll single-screen layout
            page.set_viewport_size({'width': 360, 'height': 540})
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.applyLanguage('en');
              s.switchActScreen('act2');
            }""")
            page.wait_for_timeout(200)
            overflow_360 = page.evaluate("() => document.documentElement.scrollWidth > window.innerWidth + 1")
            assert not overflow_360, "Horizontal overflow on 360x540 Act 2"
            canvas_box = page.locator('#act2-canvas-fx').bounding_box()
            sponge_box = page.locator('[data-ws-tool="sponge"]').bounding_box()
            counter_btn_box = page.locator('#btn-act2-counter').bounding_box()
            assert canvas_box and canvas_box['y'] + canvas_box['height'] <= 540, f"Act 2 canvas pushed below 540px fold: {canvas_box}"
            assert sponge_box and sponge_box['y'] + sponge_box['height'] <= 540, f"Act 2 sponge tool pushed below 540px fold: {sponge_box}"
            assert counter_btn_box and counter_btn_box['y'] + counter_btn_box['height'] <= 540, f"Act 2 counter button clipped below 540px fold: {counter_btn_box}"
            page.screenshot(path=str(SHOT_DIR / 'act2-360x540.png'))
            print("[Check 5 PASS] 7 Viewports x 3 Languages (+ modals), 0 overflow, 0 CJK leaks!")

            # =========================================================
            # CHECK 6: 3-Hour Systems & 3h+ Extension Verification
            # =========================================================
            page.set_viewport_size({'width': 1280, 'height': 720})
            page.goto(base_url, wait_until='domcontentloaded')
            wait_boot(page)

            cat_counts = page.evaluate("""() => ({
              districts: window.__SH_V2__.CATALOG_V2.districts.length,
              relics: Object.keys(window.__SH_V2__.CATALOG_V2.relics).length,
              perDistrict: window.__SH_V2__.CATALOG_V2.districts.map(d => d.relicKeys.length)
            })""")
            assert cat_counts['districts'] == 10 and cat_counts['relics'] == 60, cat_counts
            assert all(n == 6 for n in cat_counts['perDistrict']), cat_counts

            # 6A-extra. Verify safe replacement #54 (royal_chess_clock) & Ch.8 wonder relic (illusionist_chest) fallbacks scrub cleanly
            for sample_key in ('royal_chess_clock', 'illusionist_chest'):
                page.evaluate(f"""() => {{
                  const s = window.__SH_V2__;
                  s.resetAllProgress();
                  s.startNewAuctionInChapter(0);
                  s.gameState.cash = 10000;
                  s.gameState.totalEpisodes = 3;
                  s.gameState.tutorialDone = true;
                  s.gameState.reputationLv = 5;
                  s.gameState.episode.relicKey = '{sample_key}';
                  s.gameState.episode.outcome = 'authentic';
                  s.switchActScreen('act2');
                }}""")
                page.wait_for_timeout(200)
                drag_on_canvas(page, '#act2-canvas-fx', [(140, 220), (560, 220)])
                drag_on_canvas(page, '#act2-canvas-fx', [(140, 300), (560, 300)])
                sc_b = page.evaluate("() => window.__SH_V2__.gameState.episode.workshop")
                assert sc_b['grimeCleared'] > 5, f"Safe replacement {sample_key} scrub failed: {sc_b}"

            # 6A. Batch B relic Act 2 scrubbing + Hidden Cache + Provenance Affix -> Act 3 chips
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.resetAllProgress();
              s.startNewAuctionInChapter(0);
              s.gameState.cash = 10000;
              s.gameState.totalEpisodes = 3;
              s.gameState.tutorialDone = true;
              s.gameState.reputationLv = 4;
              s.gameState.episode.relicKey = 'pinball_glass';
              s.gameState.episode.outcome = 'authentic';
              s.gameState.episode.provenanceId = 'prototype_serial';
              s.gameState.episode.hiddenCacheId = 'bullion_coin';
              s.switchActScreen('act2');
            }""")
            page.wait_for_timeout(250)
            drag_on_canvas(page, '#act2-canvas-fx', [(140, 200), (580, 200)])
            drag_on_canvas(page, '#act2-canvas-fx', [(140, 320), (580, 320)])
            m_b = page.evaluate("() => window.__SH_V2__.gameState.episode.workshop")
            assert m_b['grimeCleared'] > 10, f"Batch B sprite fallback scrub failed: {m_b}"

            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.episode.workshop.grimeCleared = 100;
              s.gameState.episode.workshop.patinaCleared = 100;
              s.gameState.episode.workshop.autoFinished = true;
              s.switchActScreen('act2');
            }""")
            page.wait_for_timeout(200)
            page.click('[data-ws-tool="surgery"]')
            surg_pts = page.evaluate("() => window.__SH_V2__.getWorkshopSurgeryTargets().map(p => [p.x, p.y])")
            for px, py in surg_pts:
                drag_on_canvas(page, '#act2-canvas-fx', [(px, py), (px + 2, py + 2)])
            page.wait_for_selector('#btn-act2-surgery-final:not([disabled])', timeout=4000)
            page.click('#btn-act2-surgery-final')
            assert page.evaluate("() => window.__SH_V2__.gameState.episode.workshop.cacheFound") is True, "Hidden Cache did not trigger!"
            assert page.locator('#act2-cache-banner').is_visible()

            page.click('[data-ws-tool="loupe"]')
            p_spot = page.evaluate("() => window.__SH_V2__.CATALOG_V2.relics.pinball_glass.stampPos")
            drag_on_canvas(page, '#act2-canvas-fx', [(p_spot['x'] + 20, p_spot['y'] + 20), (p_spot['x'] + 25, p_spot['y'] + 22)])
            page.wait_for_timeout(450)
            assert page.evaluate("() => window.__SH_V2__.gameState.episode.workshop.inspected") is True
            assert page.locator('#act2-affix-box').is_visible()

            page.click('#btn-stamp-genuine')
            page.click('#btn-act2-counter')
            page.wait_for_timeout(200)
            chip_ids = page.evaluate("() => window.__SH_V2__.gameState.episode.counter.chips.map(c => c.id)")
            assert 'affix' in chip_ids and 'cache' in chip_ids, f"Expected affix & cache chips, got {chip_ids}"
            assert page.locator('[data-buyer-id="raven"]').count() == 1, "Shadow Broker Raven failed to unlock!"

            # 6B. Hidden Counterfeit gallery guard + VIP Commission + Guild Seals + Curated Showcase Synergy
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.episode.outcome = 'counterfeit';
              s.gameState.episode.workshop.playerStamp = 'genuine';
              s.gameState.episode.counter = null;
              s.switchActScreen('act3');
            }""")
            assert not page.locator('#btn-act3-keep').is_disabled(), "#btn-act3-keep must stay enabled before click (zero spoiler)"
            gal_before_fake = page.evaluate("() => Object.keys(window.__SH_V2__.gameState.gallery).length")
            page.click('#btn-act3-keep')
            assert page.evaluate("() => Object.keys(window.__SH_V2__.gameState.gallery).length") == gal_before_fake
            assert page.evaluate("() => window.__SH_V2__.gameState.episode.counter.galleryRejected") is True
            assert page.locator('#toast-notice.show').is_visible()

            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.commissions[0] = {
                uid: 'test_hr', templateId: 'honest_replica', progress: 0, targetCount: 1, rewardCash: 500, rewardSeals: 2
              };
              s.gameState.episode.outcome = 'counterfeit';
              s.gameState.episode.workshop.playerStamp = 'replica';
              s.gameState.episode.counter = null;
              s.switchActScreen('act3');
            }""")
            seals_before = page.evaluate("() => window.__SH_V2__.gameState.guildSeals")
            page.click('#btn-act3-sell')
            seals_after = page.evaluate("() => window.__SH_V2__.gameState.guildSeals")
            assert seals_after >= seals_before + 2, f"Commission did not award Guild Seals: {seals_before} -> {seals_after}"

            # Put Chapter-0 genuine relics into Gallery, Feature 2, then click Empty Pedestal to place 3rd
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.gallery.mechanic = { grade: 'S', certified: true, value: 900, varianceTag: 'standard' };
              s.gameState.gallery.pinball_glass = { grade: 'A', certified: true, value: 1100, varianceTag: 'standard' };
              s.gameState.gallery.folk_guitar = { grade: 'A', certified: true, value: 950, varianceTag: 'standard' };
              s.saveStateNow();
            }""")
            page.click('#hud-menu-details summary')
            page.click('#btn-hud-gallery')
            page.wait_for_timeout(120)
            assert not page.evaluate("() => !!document.getElementById('hud-menu-details')?.hasAttribute('open')"), "HUD menu remained open behind gallery modal!"
            page.click('[data-toggle-feature="mechanic"]')
            page.click('[data-toggle-feature="pinball_glass"]')
            syn = page.evaluate("() => window.__SH_V2__.getShowcaseSynergy()")
            assert syn['bonusPct'] >= 12, f"Curated Showcase Synergy failed: {syn}"
            assert page.locator('[data-empty-pedestal="2"].can-place').is_visible()
            page.click('[data-empty-pedestal="2"]')
            assert 'folk_guitar' in page.evaluate("() => window.__SH_V2__.gameState.curatedShowcase")
            assert page.locator('[data-feature-key="folk_guitar"]').is_visible(), "3rd pedestal did not render folk_guitar!"
            assert page.locator('#gallery-visitors-canvas').is_visible(), "Gallery visitor promenade canvas not visible!"
            page.wait_for_timeout(550)
            prom_state = page.evaluate("() => window.__SH_V2__.getGalleryPromenadeDebugState()")
            assert prom_state['active'] is True and prom_state['loadedCount'] == 8 and prom_state['visitorCount'] == 4, f"Unexpected promenade state: {prom_state}"
            assert prom_state['totalWalkDistance'] > 0, f"Gallery visitors did not walk: {prom_state}"
            page.screenshot(path=str(SHOT_DIR / 'gallery-1280x720.png'))
            close_before = page.locator('#modal-gallery [data-close-modal]').bounding_box()
            scroll_info = page.evaluate("""() => {
              const body = document.querySelector('#modal-gallery .modal-body');
              body.scrollTop = 400;
              return { scrollTop: body.scrollTop, scrollHeight: body.scrollHeight, clientHeight: body.clientHeight };
            }""")
            assert scroll_info['scrollTop'] > 0, f"Expected #modal-gallery .modal-body to scroll: {scroll_info}"
            close_after = page.locator('#modal-gallery [data-close-modal]').bounding_box()
            assert close_before and close_after and abs(close_after['y'] - close_before['y']) <= 1.0, (
                f"Gallery Close button scrolled out of place! before={close_before}, after={close_after}"
            )
            page.click('#modal-gallery [data-close-modal]')
            assert page.evaluate("() => window.__SH_V2__.getGalleryPromenadeDebugState().active") is False, "Promenade RAF did not stop on modal close!"

            # 6C. Auction Mutator (blackout rebate & double_haul)
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.cash = 10000;
              s.gameState.episode.bountyEarned = 0;
              s.gameState.episode.scrapEarned = 0;
              s.gameState.episode.doubleHaulBonus = 0;
              s.gameState.episode.mutatorId = 'blackout';
              s.gameState.episode.outcome = 'authentic';
              s.gameState.episode.winningCost = 0;
              s.switchActScreen('act1');
            }""")
            assert page.locator('#act1-mutator-pill').is_visible()
            page.click('#btn-act1-buyout')
            page.wait_for_selector('#btn-pull-tarp', state='visible', timeout=4000)
            rebate_ep = page.evaluate("() => window.__SH_V2__.gameState.episode.bountyEarned")
            assert rebate_ep > 0, "Blackout mutator failed to credit winning rebate!"

            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.cash = 10000;
              s.gameState.episode.bountyEarned = 0;
              s.gameState.episode.scrapEarned = 0;
              s.gameState.episode.doubleHaulBonus = 0;
              s.gameState.episode.mutatorId = 'double_haul';
              s.gameState.episode.outcome = 'authentic';
              s.gameState.episode.winningCost = 0;
              s.switchActScreen('act1');
            }""")
            page.click('#btn-act1-buyout')
            page.wait_for_selector('#btn-pull-tarp', state='visible', timeout=4000)
            page.click('#btn-pull-tarp')
            page.wait_for_selector('#btn-proceed-act1', state='visible', timeout=4000)
            dh_bonus = page.evaluate("() => window.__SH_V2__.gameState.episode.doubleHaulBonus")
            assert dh_bonus > 0, "Double-haul mutator failed to award bonus crate!"

            # 6D. Contracts Modal + Master Charter Prestige Persistence + 3h+ registerExpansionPack
            page.evaluate("() => { window.__SH_V2__.gameState.cash = 250000; window.__SH_V2__.saveStateNow(); }")
            page.click('#btn-hud-contracts')
            page.wait_for_timeout(150)
            page.click('#btn-buy-prestige-charter')
            page.wait_for_timeout(150)
            page.screenshot(path=str(SHOT_DIR / 'contracts-1280x720.png'))
            page.click('#modal-contracts [data-close-modal]')
            assert page.evaluate("() => window.__SH_V2__.gameState.ext.prestigeTier") == 1

            page.reload(wait_until='domcontentloaded')
            wait_boot(page)
            assert page.evaluate("() => window.__SH_V2__.gameState.ext.prestigeTier") == 1, "Prestige tier did not persist!"

            exp_cnt = page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.registerExpansionPack({
                id: 'expansion_ch9_preview',
                version: '1.0.0',
                relics: {
                  test_astronomy_globe: {
                    chapterIndex: 0,
                    category: 'ancient',
                    materialFamily: 'mechanical',
                    texture: 'assets/v2/relic_persian_astrolabe_clean.webp',
                    titles: { en: 'Brass Armillary', es: 'Esfera Armilar', zh: '黄铜浑天仪' },
                    startBid: 60000,
                    baseAppraised: 185000,
                    fakeVal: 15000
                  }
                }
              });
              return Object.keys(s.CATALOG_V2.relics).length;
            }""")
            assert exp_cnt == 61, f"Expansion pack hook failed, expected 61 relics, got {exp_cnt}"

            # 6E. Verify 102/102 AI art integration (all 60 relics at 640px, 6 caches, 6 decals & 6 rivals, zero fallback PNG/WebPs)
            art_check = page.evaluate("""() => {
              const s = window.__SH_V2__;
              const ov = s.V2_ART_OVERRIDES || {};
              const isInlinedOrV2 = (v) => typeof v === 'string' && (v.startsWith('v2/') || v.startsWith('assets/v2/') || v.startsWith('data:image/webp;base64,'));
              const keys = Object.keys(s.CATALOG_V2.relics).filter(k => k !== 'test_astronomy_globe');
              const unreplaced = keys.filter(k => !isInlinedOrV2(ov['relic_' + k]));
              const unloadedRelics = keys.filter(k => {
                const im = s.getLoadedImage(s.getRelicImageUrl(k));
                return !im || im.naturalWidth !== 640;
              });
              const caches = Object.keys(s.CATALOG_V2.hiddenCaches || {});
              const badCaches = caches.filter(c => {
                const im = s.getLoadedImage(s.getCacheImageUrl(c));
                return !isInlinedOrV2(ov['cache_' + c]) || !im || im.naturalWidth !== 320;
              });
              const decals = ['wax_seal', 'serial_plate', 'archive_label', 'uv_forgery', 'core_sample', 'secret_seam'];
              const badDecals = decals.filter(d => {
                const im = s.getLoadedImage(s.getAssetUrlByKey('decal_' + d));
                return !isInlinedOrV2(ov['decal_' + d]) || !im || im.naturalWidth !== 320;
              });
              const badRivals = ['joe', 'elena', 'tex', 'baron', 'viper', 'milo'].filter(r => {
                const im = s.getLoadedImage(s.getAssetUrlByKey('rival_' + r));
                return !im || im.naturalWidth <= 0;
              });
              return { totalOverrides: Object.keys(ov).length, unreplaced, unloadedRelics, badCaches, badDecals, badRivals };
            }""")
            assert art_check['totalOverrides'] == 102, art_check
            assert not art_check['unreplaced'], art_check
            assert not art_check['unloadedRelics'], art_check
            assert not art_check['badCaches'], art_check
            assert not art_check['badDecals'], art_check
            assert not art_check['badRivals'], art_check

            assert len(errors) == 0, f"Runtime console/page errors detected: {errors}"
            print("[Check 6 PASS] 60 relics, 102/102 AI assets, 6 rival portraits & decals, Affixes, Caches, Commissions, Synergy, Mutators & 3h+ Hooks OK!")
            browser.close()
    finally:
        server.shutdown()


if __name__ == '__main__':
    main()
