#!/usr/bin/env python3
"""End-to-end Playwright verification suite for Storage Hunter V3 (Zero-HTML Three.js WebGL 3D)."""
from __future__ import annotations

import functools
import http.server
import os
import re
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

CLIENT_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = CLIENT_ROOT.parent
BUILT_HTML = CLIENT_ROOT / 'crazygames_build' / 'index.html'
SHOT_DIR = REPO_ROOT / 'docs' / 'v2-verification'

CHROME_EXECUTABLE = os.environ.get(
    'PLAYWRIGHT_CHROMIUM_EXECUTABLE',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
)
CHROME_ARGS = [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
]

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


def wait_boot(page):
    page.wait_for_function(
        "() => window.__SH_V2__ && window.__SH_V2__.getUiSnapshot().loadingDone === true",
        timeout=20000,
    )
    # Wait for loading curtain fadeout so screenshots & hit rects reflect live gameplay
    page.wait_for_function(
        "() => window.__SH_V2__ && window.__SH_V2__.ui && window.__SH_V2__.ui.loadingFade <= 0.01",
        timeout=5000,
    )
    page.wait_for_timeout(120)


def get_snap(page) -> dict:
    return page.evaluate("() => window.__SH_V2__.getUiSnapshot()")


def find_hit(snap: dict, hit_id: str) -> dict | None:
    for h in reversed(snap.get('hits', [])):
        if h.get('id') == hit_id:
            return h
    return None


def wait_hit(page, hit_id: str, require_enabled: bool = True, timeout_ms: int = 4000) -> dict:
    deadline = time.monotonic() + timeout_ms / 1000.0
    last_hit = None
    while time.monotonic() < deadline:
        snap = get_snap(page)
        h = find_hit(snap, hit_id)
        if h is not None:
            last_hit = h
            if not require_enabled or not h.get('disabled'):
                return h
        page.wait_for_timeout(40)
    raise AssertionError(f"Hit '{hit_id}' not ready (require_enabled={require_enabled}). Last={last_hit}")


def click_hit(page, hit_id: str, use_mouse: bool = True, timeout_ms: int = 4000) -> dict:
    h = wait_hit(page, hit_id, require_enabled=True, timeout_ms=timeout_ms)
    if use_mouse:
        cx = h['x'] + h['w'] * 0.5
        cy = h['y'] + h['h'] * 0.5
        page.mouse.click(cx, cy)
    else:
        ok = page.evaluate("(id) => window.__SH_V2__.clickUi(id)", hit_id)
        assert ok, f"clickUi({hit_id!r}) returned False"
    page.wait_for_timeout(60)
    return h


def project_act2_points(page, points_720: list[tuple[float, float]]) -> list[tuple[float, float]]:
    pts = page.evaluate(
        "(pts) => pts.map(([x, y]) => window.__SH_V2__.projectAct2Point(x, y))",
        [[float(x), float(y)] for x, y in points_720],
    )
    out = []
    for pt in pts:
        assert pt is not None and 'x' in pt and 'y' in pt, f"projectAct2Point returned invalid: {pt}"
        out.append((float(pt['x']), float(pt['y'])))
    return out


def drag_act2(page, points_720: list[tuple[float, float]], steps: int = 5):
    scr_pts = project_act2_points(page, points_720)
    sx, sy = scr_pts[0]
    page.mouse.move(sx, sy)
    page.mouse.down()
    for tx, ty in scr_pts[1:]:
        page.mouse.move(tx, ty, steps=steps)
    page.mouse.up()


def assert_zero_html_and_webgl(page, label: str = ""):
    dom_check = page.evaluate("""() => {
      const forbidden = document.querySelectorAll('div, button, header, section, nav, details, p, h1, h2, h3, span, ul, li');
      const canvases = Array.from(document.querySelectorAll('canvas')).map(c => c.id);
      const glCanvas = document.getElementById('gl-canvas');
      const uiCanvas = document.getElementById('ui-canvas');
      const s = window.__SH_V2__;
      const gl = s?.engine?.renderer?.getContext?.();
      if (!glCanvas || !uiCanvas || !gl) {
        return { forbidden: forbidden.length, canvases, glOk: false, reason: 'missing canvas or gl' };
      }
      const lost = gl.isContextLost();
      if (lost) {
        return { forbidden: forbidden.length, canvases, glOk: false, lost: true };
      }
      s.engine.render();
      const w = gl.drawingBufferWidth;
      const h = gl.drawingBufferHeight;
      const px = new Uint8Array(4);
      const buckets = new Set();
      let minSum = 9999;
      let maxSum = -1;
      for (let gy = 1; gy <= 7; gy++) {
        for (let gx = 1; gx <= 7; gx++) {
          const rx = Math.max(0, Math.min(w - 1, Math.floor((gx / 8) * w)));
          const ry = Math.max(0, Math.min(h - 1, Math.floor((gy / 8) * h)));
          gl.readPixels(rx, ry, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          const sum = px[0] + px[1] + px[2];
          if (sum < minSum) minSum = sum;
          if (sum > maxSum) maxSum = sum;
          buckets.add(`${px[0] >> 3},${px[1] >> 3},${px[2] >> 3}`);
        }
      }
      return {
        forbidden: forbidden.length,
        canvases,
        glOk: true,
        lost,
        w,
        h,
        distinctBuckets: buckets.size,
        minSum,
        maxSum
      };
    }""")
    assert dom_check['forbidden'] == 0, f"[{label}] Expected 0 HTML elements, got {dom_check}"
    assert len(dom_check['canvases']) == 2 and set(dom_check['canvases']) == {'gl-canvas', 'ui-canvas'}, (
        f"[{label}] Expected exactly #gl-canvas and #ui-canvas, got {dom_check}"
    )
    assert dom_check['glOk'] and not dom_check.get('lost'), f"[{label}] WebGL context invalid/lost: {dom_check}"
    assert dom_check['w'] > 0 and dom_check['h'] > 0, f"[{label}] WebGL buffer zero size: {dom_check}"
    assert dom_check['distinctBuckets'] >= 5, f"[{label}] WebGL rendered pixels look uniform/blank: {dom_check}"
    return dom_check


def assert_hits_in_bounds(snap: dict, vw: int, vh: int, ctx_label: str):
    bad = []
    for h in snap.get('hits', []):
        x, y, w, hh = h['x'], h['y'], h['w'], h['h']
        if w <= 0 or hh <= 0 or x < -1 or y < -1 or x + w > vw + 1 or y + hh > vh + 1:
            bad.append(h)
    assert not bad, f"[{ctx_label}] Out-of-bounds hit-boxes at {vw}x{vh}: {bad}"


def main():
    assert BUILT_HTML.exists(), f"Missing built HTML: {BUILT_HTML}"
    assert BUILT_HTML.stat().st_size < 18 * 1024 * 1024, (
        f"Built HTML exceeds 18 MiB: {BUILT_HTML.stat().st_size} bytes"
    )
    SHOT_DIR.mkdir(parents=True, exist_ok=True)

    server = start_server()
    base_url = f"http://127.0.0.1:{server.server_port}/crazygames_build/index.html"

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                executable_path=CHROME_EXECUTABLE if Path(CHROME_EXECUTABLE).exists() else None,
                args=CHROME_ARGS,
            )
            context = browser.new_context(viewport={'width': 1280, 'height': 720}, locale='en-US')
            page = context.new_page()

            errors: list[str] = []
            page.on('pageerror', lambda err: errors.append(f'pageerror: {err}'))
            page.on('console', lambda msg: errors.append(f'console.{msg.type}: {msg.text}') if msg.type == 'error' else None)

            context.route(
                "https://sdk.crazygames.com/crazygames-sdk-v3.js",
                lambda route: route.fulfill(
                    status=200,
                    content_type="application/javascript",
                    body=SDK_STUB_SCRIPT,
                ),
            )

            # =========================================================
            # CHECK 0: Zero-HTML DOM & Active WebGL 3D Rendering
            # =========================================================
            page.goto(base_url, wait_until='domcontentloaded')
            wait_boot(page)
            gl_info = assert_zero_html_and_webgl(page, "Check 0 Standalone")
            print(
                f"[Check 0 PASS] Zero-HTML (0 forbidden tags, 2 canvases) & active WebGL "
                f"({gl_info['w']}x{gl_info['h']}, {gl_info['distinctBuckets']} distinct pixel buckets)"
            )

            # =========================================================
            # CHECK 1: Stage 0 Boot (Act 2 Gramophone), SDK Basic, Modals, Mute, ESM & Audio
            # =========================================================
            boot_state = page.evaluate("""() => ({
              act: window.__SH_V2__.gameState.act,
              relicKey: window.__SH_V2__.gameState.episode?.relicKey,
              stage: window.__SH_V2__.getUnlockStage(),
              cgCalls: window.__cgCalls
            })""")
            assert boot_state['act'] == 'act2', f"Expected Stage 0 boot on act2, got {boot_state}"
            assert boot_state['relicKey'] == 'gramophone', f"Expected starter Gramophone, got {boot_state}"
            assert boot_state['stage'] == 0, f"Expected unlock stage 0 on fresh boot, got {boot_state}"
            assert boot_state['cgCalls']['loadingStop'] >= 1, f"loadingStop not called: {boot_state}"
            assert boot_state['cgCalls']['gameplayStart'] >= 1, f"gameplayStart not called: {boot_state}"
            assert len(boot_state['cgCalls']['adsRequested']) == 0, "Ads must not be requested in Basic mode"

            page.screenshot(path=str(SHOT_DIR / 'v3-stage0-workbench-1280x720.png'))

            # Modal open/close triggers gameplayStop / gameplayStart via real mouse clicks
            prev_stops = boot_state['cgCalls']['gameplayStop']
            prev_starts = boot_state['cgCalls']['gameplayStart']
            click_hit(page, 'btn_hud_menu', use_mouse=True)
            page.wait_for_timeout(80)
            after_open = page.evaluate("() => ({ calls: window.__cgCalls, modal: window.__SH_V2__.getUiSnapshot().activeModal })")
            assert after_open['modal'] == 'menu', f"Menu modal failed to open: {after_open}"
            assert after_open['calls']['gameplayStop'] > prev_stops, "Opening modal must trigger gameplayStop"
            click_hit(page, 'btn_modal_close', use_mouse=True)
            page.wait_for_timeout(1100)
            after_close = page.evaluate("() => ({ calls: window.__cgCalls, modal: window.__SH_V2__.getUiSnapshot().activeModal })")
            assert after_close['modal'] is None, f"Menu modal failed to close: {after_close}"
            assert after_close['calls']['gameplayStart'] > prev_starts, "Closing modal must resume gameplayStart"

            # Platform mute sync
            page.evaluate("() => window.__triggerCgMute(true)")
            assert page.evaluate("() => window.__SH_V2__.audioEngine.externalMuted") is True
            page.evaluate("() => window.__triggerCgMute(false)")
            assert page.evaluate("() => window.__SH_V2__.audioEngine.externalMuted") is False

            # ESM /v2/index.html zero-error check
            esm_page = context.new_page()
            esm_errors: list[str] = []
            esm_page.on('pageerror', lambda err: esm_errors.append(f'esm.pageerror: {err}'))
            esm_page.on('console', lambda msg: esm_errors.append(f'esm.{msg.type}: {msg.text}') if msg.type == 'error' else None)
            esm_page.on('response', lambda r: esm_errors.append(f'esm.http.{r.status}: {r.url}') if r.status >= 400 else None)
            esm_url = f"http://127.0.0.1:{server.server_port}/v2/index.html"
            esm_page.goto(esm_url, wait_until='domcontentloaded')
            wait_boot(esm_page)
            assert_zero_html_and_webgl(esm_page, "Check 1 ESM")
            esm_page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.totalEpisodes = 3;
              s.gameState.tutorialDone = true;
            }""")
            esm_page.wait_for_timeout(80)
            for mbtn in ('btn_hud_contracts', 'btn_hud_shop', 'btn_hud_gallery'):
                click_hit(esm_page, mbtn, use_mouse=True)
                click_hit(esm_page, 'btn_modal_close', use_mouse=True)
            assert len(esm_errors) == 0, f"ESM /v2/ dev errors: {esm_errors}"
            esm_page.close()

            # 15 decoded audio clips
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
            print("[Check 1 PASS] Stage 0 Gramophone boot, SDK Basic, modal pause/resume, mute sync, ESM /v2/ & 15 audio clips")

            # =========================================================
            # CHECK 2: Act 1 3D Flashlight Dwell, Zero Spoilers, 6-NPC Roster, Milo Hype & Bluff-Trap
            # =========================================================
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.cash = 6000;
              s.gameState.totalEpisodes = 2;
              s.gameState.tutorialDone = true;
              s.startNewAuctionInChapter(0);
              s.switchActScreen('act1');
            }""")
            page.wait_for_timeout(450)
            assert_zero_html_and_webgl(page, "Check 2 Act 1")

            # Project 3D hotspot 0 and dwell 1.1s with mouse
            hs0 = page.evaluate("() => window.__SH_V2__.projectAct1Hotspot(0)")
            assert hs0 and 'x' in hs0 and 'y' in hs0, f"projectAct1Hotspot(0) invalid: {hs0}"
            page.mouse.move(hs0['x'], hs0['y'])
            page.wait_for_timeout(1100)
            clues_found = page.evaluate("() => window.__SH_V2__.gameState.episode.cluesDiscovered")
            assert clues_found[0] is True, f"Hotspot 0 did not reveal after 3D dwell at {hs0}: {clues_found}"

            snap_act1 = get_snap(page)
            act1_txt = snap_act1.get('text', '')
            assert 'FAKE' not in act1_txt.upper() and 'EMPTY' not in act1_txt.upper(), (
                f"Spoiler found in Act 1 UI snapshot text: {act1_txt!r}"
            )
            page.screenshot(path=str(SHOT_DIR / 'v3-act1-auction-1280x720.png'))

            # Test 6-NPC rotating 3-seat roster
            roster_data = page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.totalEpisodes = 2;
              s.gameState.tutorialDone = true;
              const seen = new Set();
              const validSet = new Set(['joe', 'elena', 'tex', 'baron', 'viper', 'milo']);
              let allValid = true;
              for (let i = 0; i < 16; i++) {
                s.startNewAuctionInChapter(0);
                const seats = s.getAct1Runtime().seatIds;
                if (seats.length !== 3 || new Set(seats).size !== 3 || !seats.every(id => validSet.has(id))) {
                  allValid = false;
                }
                seats.forEach(id => seen.add(id));
              }
              const loadedRivals = ['joe', 'elena', 'tex', 'baron', 'viper', 'milo'].filter(id => {
                const im = s.getLoadedImage(s.getAssetUrlByKey('rival_' + id));
                return im && im.naturalWidth > 0;
              });
              return { seenCount: seen.size, seen: Array.from(seen), allValid, loadedRivals: loadedRivals.length };
            }""")
            assert roster_data['allValid'], f"Invalid 3-seat roster generated: {roster_data}"
            assert roster_data['seenCount'] >= 5, f"Expected >=5 distinct rivals across 16 rolls, got {roster_data}"
            assert roster_data['loadedRivals'] == 6, f"Expected 6 loaded rival portraits: {roster_data}"

            # Test Milo FOMO jump-bid reaction
            milo_res = page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.cash = 8000;
              s.gameState.totalEpisodes = 2;
              s.gameState.tutorialDone = true;
              let found = false;
              for (let i = 0; i < 24; i++) {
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
            assert milo_res['found'], "Hype Milo never appeared across 24 rolls"
            assert milo_res['hype'] >= 1 and milo_res['afterCap'] > milo_res['beforeCap'] and milo_res['mood'] == 'hype', (
                f"Milo jump-bid hype failed: {milo_res}"
            )

            # Bluff-Trap bonus on counterfeit
            fake_passed = False
            for _ in range(5):
                page.evaluate("""() => {
                  const s = window.__SH_V2__;
                  s.gameState.cash = Math.max(s.gameState.cash, 4000);
                  s.gameState.totalEpisodes = 2;
                  s.gameState.tutorialDone = true;
                  s.rollNewEpisode(0, null, 'counterfeit');
                  s.switchActScreen('act1');
                  s.playerBid(1);
                }""")
                page.wait_for_timeout(1600)
                snap = get_snap(page)
                pass_hit = find_hit(snap, 'btn_act1_pass')
                rt = page.evaluate("() => ({ leader: window.__SH_V2__.getAct1Runtime().leader, cash: window.__SH_V2__.gameState.cash })")
                if rt['leader'] not in ('none', 'player') and pass_hit and not pass_hit['disabled']:
                    click_hit(page, 'btn_act1_pass', use_mouse=True)
                    page.wait_for_timeout(180)
                    after = page.evaluate("""() => ({
                      cash: window.__SH_V2__.gameState.cash,
                      overlay: window.__SH_V2__.getAct1Runtime().stageOverlay,
                      banner: window.__SH_V2__.getAct1Runtime().lostBanner
                    })""")
                    assert after['cash'] > rt['cash'], f"Smart fold on counterfeit should award Bluff-Trap bonus: {rt} -> {after}"
                    assert after['overlay'] == 'lost' and after['banner'] and after['banner'].get('isTrap') is True, after
                    wait_hit(page, 'btn_act1_next_lot', require_enabled=True)
                    fake_passed = True
                    break
            assert fake_passed, "No rival counter-bid on counterfeit across 5 attempts"

            # Truthful zero-bounty pass on authentic
            real_passed = False
            for _ in range(5):
                page.evaluate("""() => {
                  const s = window.__SH_V2__;
                  s.gameState.cash = Math.max(s.gameState.cash, 4000);
                  s.gameState.totalEpisodes = 2;
                  s.gameState.tutorialDone = true;
                  s.rollNewEpisode(0, null, 'authentic');
                  s.switchActScreen('act1');
                  const r = s.getAct1Runtime().rivals;
                  if (r.tex) r.tex.aggressive = true;
                  s.playerBid(1);
                }""")
                page.wait_for_timeout(1600)
                snap = get_snap(page)
                pass_hit = find_hit(snap, 'btn_act1_pass')
                rt = page.evaluate("() => ({ leader: window.__SH_V2__.getAct1Runtime().leader, cash: window.__SH_V2__.gameState.cash })")
                if rt['leader'] not in ('none', 'player') and pass_hit and not pass_hit['disabled']:
                    click_hit(page, 'btn_act1_pass', use_mouse=True)
                    page.wait_for_timeout(180)
                    after = page.evaluate("""() => ({
                      cash: window.__SH_V2__.gameState.cash,
                      overlay: window.__SH_V2__.getAct1Runtime().stageOverlay,
                      banner: window.__SH_V2__.getAct1Runtime().lostBanner
                    })""")
                    assert after['cash'] == rt['cash'], f"Genuine pass must NOT award Bluff-Trap bounty: {rt} -> {after}"
                    assert after['overlay'] == 'lost' and after['banner'] and after['banner'].get('isTrap') is False, after
                    real_passed = True
                    break
            assert real_passed, "No rival counter-bid on authentic lot across 5 attempts"

            # Heat profile & 12-slot anti-repeat
            heat_res = page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.totalEpisodes = 2;
              s.gameState.ext.recentOutcomes = [1, 1, 1];
              const shield = s.getPlayerHeatProfile(s.gameState.ext, s.gameState.totalEpisodes);
              s.gameState.totalEpisodes = 8;
              s.gameState.ext.recentOutcomes = [1, 1, 1, 1, 1, 1, 1, 1];
              const hot = s.getPlayerHeatProfile(s.gameState.ext, s.gameState.totalEpisodes);
              s.gameState.ext.recentOutcomes = [0, 0, 0, 0, 0, 0, 0, 0];
              const cold = s.getPlayerHeatProfile(s.gameState.ext, s.gameState.totalEpisodes);
              return { shield, hot, cold };
            }""")
            assert heat_res['shield']['tier'] == 'neutral' and heat_res['shield']['capFactor'] == 1.0, heat_res
            assert heat_res['hot']['tier'] == 'hot' and 1.0 < heat_res['hot']['capFactor'] <= 1.08, heat_res
            assert heat_res['cold']['tier'] == 'cold' and 0.92 <= heat_res['cold']['capFactor'] < 1.0, heat_res

            # Win auction -> pull tarp -> proceed to Act 2
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.cash = 8000;
              s.gameState.totalEpisodes = 2;
              s.gameState.tutorialDone = true;
              s.rollNewEpisode(0, 'mechanic', 'authentic');
              s.switchActScreen('act1');
            }""")
            page.wait_for_timeout(200)
            click_hit(page, 'btn_act1_buyout', use_mouse=True)
            click_hit(page, 'btn_pull_tarp', use_mouse=True, timeout_ms=4000)
            click_hit(page, 'btn_proceed_act1', use_mouse=True, timeout_ms=4000)
            page.wait_for_timeout(250)
            assert page.evaluate("() => window.__SH_V2__.gameState.act") == 'act2'
            print("[Check 2 PASS] Act 1 3D flashlight dwell, zero spoilers, 6-NPC roster, Milo hype, Bluff-Trap & tarp flow")

            # =========================================================
            # CHECK 3: Act 2 3D Raycast Scrubbing, Stage 0 Flow, 4 Material Surgeries, Loupe/UV, Cache & Stamp
            # =========================================================
            # 3A: Stage 0 rapid clean -> stamp -> counter flow
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.resetAllProgress();
              s.rollNewEpisode(0);
              s.switchActScreen('act2');
            }""")
            page.wait_for_timeout(260)
            assert page.evaluate("() => window.__SH_V2__.getUnlockStage() === 0 && window.__SH_V2__.gameState.episode.relicKey === 'gramophone'")

            # Exterior drag (10,10)->(35,35) causes 0% progress
            drag_act2(page, [(10, 10), (35, 10), (35, 35)])
            m0 = page.evaluate("() => window.__SH_V2__.gameState.episode.workshop")
            assert m0['grimeCleared'] == 0 and m0['patinaCleared'] == 0, f"Exterior scrub changed metrics: {m0}"

            # Real 3D raycast mouse drags across full relic interior
            strokes = [[(80, y), (640, y)] for y in range(100, 620, 42)]
            for pts in strokes:
                drag_act2(page, pts, steps=5)
            m_sponge = page.evaluate("() => window.__SH_V2__.gameState.episode.workshop")
            assert m_sponge['grimeCleared'] >= 80, f"Stage 0 sponge drag failed: {m_sponge}"

            # Ensure deep tool visible (>=95% grime)
            if m_sponge['grimeCleared'] < 95:
                for pts in [[(100, y), (620, y)] for y in range(120, 600, 36)]:
                    drag_act2(page, pts, steps=5)
            click_hit(page, 'btn_ws_tool_deep', use_mouse=True)
            for pts in strokes:
                drag_act2(page, pts, steps=5)
            m_deep = page.evaluate("() => window.__SH_V2__.gameState.episode.workshop")
            assert m_deep['grimeCleared'] == 100 and m_deep['patinaCleared'] == 100, f"Stage 0 deep/95% auto-finish failed: {m_deep}"

            click_hit(page, 'btn_ws_tool_polish', use_mouse=True)
            for pts in strokes[:8]:
                drag_act2(page, pts, steps=5)
            m_pol = page.evaluate("() => window.__SH_V2__.gameState.episode.workshop")
            assert m_pol['polishPct'] >= 75, f"Stage 0 polish failed: {m_pol}"

            click_hit(page, 'btn_stamp_genuine', use_mouse=True)
            click_hit(page, 'btn_act2_counter', use_mouse=True)
            page.wait_for_timeout(200)
            assert page.evaluate("() => window.__SH_V2__.gameState.act") == 'act3', "Stage 0 failed to reach Act 3 counter"

            # 3B: Stage 2 workbench — 4 material surgeries, hidden cache, Loupe & UV inspection, wax stamping
            for rk, expected_fam in [
                ('ming_vase', 'ceramic_jade'),
                ('water_lilies', 'canvas_wood'),
                ('mansion', 'mechanical'),
                ('mechanic', 'electronics'),
            ]:
                fam = page.evaluate(f"() => window.__SH_V2__.CATALOG_V2.relics['{rk}'].materialFamily")
                assert fam == expected_fam, f"{rk} had unexpected family {fam}"

            # Test Ming Vase Kintsugi stroke surgery via 3D raycast drag
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.totalEpisodes = 3;
              s.gameState.tutorialDone = true;
              s.gameState.reputationLv = 4;
              s.gameState.cash = 10000;
              s.rollNewEpisode(0, 'ming_vase', 'authentic');
              s.gameState.episode.workshop.grimeCleared = 100;
              s.gameState.episode.workshop.patinaCleared = 100;
              s.gameState.episode.workshop.autoFinished = true;
              s.gameState.episode.workshop.surgeryDone = false;
              s.gameState.episode.workshop.surgerySteps = [];
              s.switchActScreen('act2');
            }""")
            page.wait_for_timeout(260)
            snap_ming = get_snap(page)
            assert 'screw' not in snap_ming['text'].lower() and '螺丝' not in snap_ming['text'], (
                f"Porcelain showed screw prompt: {snap_ming['text']!r}"
            )
            click_hit(page, 'btn_ws_tool_surgery', use_mouse=True)
            kintsugi_pts = page.evaluate("() => window.__SH_V2__.getWorkshopSurgeryTargets().map(p => [p.x, p.y])")
            drag_act2(page, kintsugi_pts, steps=6)
            assert page.evaluate("() => window.__SH_V2__.gameState.episode.workshop.surgeryDone") is True, "Kintsugi surgery failed"

            # Test Canvas/Wood varnish removal surgery
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.rollNewEpisode(0, 'water_lilies', 'authentic');
              s.gameState.episode.workshop.grimeCleared = 100;
              s.gameState.episode.workshop.patinaCleared = 100;
              s.gameState.episode.workshop.autoFinished = true;
              s.switchActScreen('act2');
            }""")
            page.wait_for_timeout(240)
            click_hit(page, 'btn_ws_tool_surgery', use_mouse=True)
            can_pts = page.evaluate("() => window.__SH_V2__.getWorkshopSurgeryTargets().map(p => [p.x, p.y])")
            for px, py in can_pts:
                drag_act2(page, [(px, py), (px + 4, py + 4)], steps=3)
            assert page.evaluate("() => window.__SH_V2__.gameState.episode.workshop.surgeryDone") is True, "Canvas/wood surgery failed"

            # Test Mechanical pin + wind-up surgery
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.rollNewEpisode(0, 'mansion', 'authentic');
              s.gameState.episode.workshop.grimeCleared = 100;
              s.gameState.episode.workshop.patinaCleared = 100;
              s.gameState.episode.workshop.autoFinished = true;
              s.switchActScreen('act2');
            }""")
            page.wait_for_timeout(240)
            click_hit(page, 'btn_ws_tool_surgery', use_mouse=True)
            mech_pts = page.evaluate("() => window.__SH_V2__.getWorkshopSurgeryTargets().map(p => [p.x, p.y])")
            for px, py in mech_pts:
                drag_act2(page, [(px, py), (px + 4, py + 4)], steps=3)
            click_hit(page, 'btn_act2_surgery_final', use_mouse=True)
            assert page.evaluate("() => window.__SH_V2__.gameState.episode.workshop.surgeryDone") is True, "Mechanical surgery failed"

            # Test Electronics surgery + Hidden Cache + Provenance Affix + UV & Loupe inspection + screenshot
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.rollNewEpisode(0, 'pinball_glass', 'authentic');
              s.gameState.episode.provenanceId = 'prototype_serial';
              s.gameState.episode.hiddenCacheId = 'bullion_coin';
              s.gameState.episode.workshop.grimeCleared = 100;
              s.gameState.episode.workshop.patinaCleared = 100;
              s.gameState.episode.workshop.polishPct = 95;
              s.gameState.episode.workshop.autoFinished = true;
              s.gameState.episode.workshop.polishAutoFinished = true;
              s.switchActScreen('act2');
            }""")
            page.wait_for_timeout(260)
            click_hit(page, 'btn_ws_tool_surgery', use_mouse=True)
            elec_pts = page.evaluate("() => window.__SH_V2__.getWorkshopSurgeryTargets().map(p => [p.x, p.y])")
            for px, py in elec_pts:
                drag_act2(page, [(px, py), (px + 4, py + 4)], steps=3)
            click_hit(page, 'btn_act2_surgery_final', use_mouse=True)
            wk_cache = page.evaluate("() => window.__SH_V2__.gameState.episode.workshop")
            assert wk_cache['surgeryDone'] is True and wk_cache['cacheFound'] is True, f"Electronics surgery/cache failed: {wk_cache}"

            # UV check on counterfeit then Loupe inspection on authentic pinball_glass
            click_hit(page, 'btn_ws_tool_uv', use_mouse=True)
            page.wait_for_timeout(60)
            click_hit(page, 'btn_ws_tool_loupe', use_mouse=True)
            spot = page.evaluate("() => window.__SH_V2__.CATALOG_V2.relics.pinball_glass.stampPos")
            scr_spot = project_act2_points(page, [(spot['x'] + spot['w'] * 0.5, spot['y'] + spot['h'] * 0.5)])[0]
            page.mouse.move(scr_spot[0], scr_spot[1])
            page.wait_for_timeout(520)
            assert page.evaluate("() => window.__SH_V2__.gameState.episode.workshop.inspected") is True, "Loupe inspection failed"

            click_hit(page, 'btn_stamp_genuine', use_mouse=True)
            page.wait_for_timeout(150)
            page.screenshot(path=str(SHOT_DIR / 'v3-act2-workbench-1280x720.png'))
            click_hit(page, 'btn_act2_counter', use_mouse=True)
            page.wait_for_timeout(260)
            assert page.evaluate("() => window.__SH_V2__.gameState.act") == 'act3'
            print("[Check 3 PASS] Act 2 3D raycast scrubbing, Stage 0 flow, 4 material surgeries, Loupe/UV, hidden cache & stamp")

            # =========================================================
            # CHECK 4: Act 3 Buyers, Bargaining Chips, Haggle, Zero-Spoiler Counterfeit, Enshrine & Reload
            # =========================================================
            assert_zero_html_and_webgl(page, "Check 4 Act 3")
            snap_act3 = get_snap(page)
            act3_txt = snap_act3.get('text', '')
            assert 'Target range' not in act3_txt and '收购区间' not in act3_txt, "Spoiler percentage range leaked in Act 3!"
            for rival_name in ['Scrapper Joe', 'Curator Elena', 'Wildcard Tex', '废铁老乔']:
                assert rival_name not in act3_txt, f"Act 1 rival {rival_name} leaked into Act 3!"

            chip_ids = page.evaluate("() => window.__SH_V2__.gameState.episode.counter.chips.map(c => c.id)")
            assert 'affix' in chip_ids and 'cache' in chip_ids, f"Expected affix & cache chips, got {chip_ids}"
            assert find_hit(snap_act3, 'btn_buyer_raven') is not None, "Shadow Broker Raven failed to unlock!"

            # Play a bargaining chip -> offer increases
            offer0 = page.evaluate("() => { const c = window.__SH_V2__.gameState.episode.counter; return c.buyers[c.selectedBuyer].offer; }")
            first_chip = next((h for h in snap_act3['hits'] if h['id'].startswith('btn_chip_') and not h['disabled']), None)
            assert first_chip is not None, f"No playable bargaining chip hit found: {snap_act3['hits']}"
            click_hit(page, first_chip['id'], use_mouse=True)
            offer1 = page.evaluate("() => { const c = window.__SH_V2__.gameState.episode.counter; return c.buyers[c.selectedBuyer].offer; }")
            assert offer1 > offer0, f"Playing bargaining chip did not raise offer: {offer0} -> {offer1}"

            # Steady & Bold haggle
            click_hit(page, 'btn_act3_steady', use_mouse=True)
            page.wait_for_timeout(120)
            page.screenshot(path=str(SHOT_DIR / 'v3-act3-counter-1280x720.png'))
            if find_hit(get_snap(page), 'btn_act3_bold') and not find_hit(get_snap(page), 'btn_act3_bold')['disabled']:
                click_hit(page, 'btn_act3_bold', use_mouse=True)

            # All-buyers-walked anti-softlock
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              Object.values(s.gameState.episode.counter.buyers).forEach(b => { b.walked = true; b.patience = 0; b.mood = 'walked'; });
              s.switchActScreen('act3');
            }""")
            page.wait_for_timeout(80)
            sell_hit = wait_hit(page, 'btn_act3_sell', require_enabled=False)
            assert not sell_hit['disabled'], "All-walked fallback must keep Sell Scrap enabled!"

            # Zero-spoiler counterfeit gallery rejection
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.episode.outcome = 'counterfeit';
              s.gameState.episode.workshop.playerStamp = 'genuine';
              s.gameState.episode.counter = null;
              s.switchActScreen('act3');
            }""")
            page.wait_for_timeout(120)
            keep_hit = wait_hit(page, 'btn_act3_keep', require_enabled=False)
            assert not keep_hit['disabled'], "btn_act3_keep must stay enabled before click (zero spoiler)!"
            gal_before = page.evaluate("() => Object.keys(window.__SH_V2__.gameState.gallery).length")
            click_hit(page, 'btn_act3_keep', use_mouse=True)
            assert page.evaluate("() => Object.keys(window.__SH_V2__.gameState.gallery).length") == gal_before
            assert page.evaluate("() => window.__SH_V2__.gameState.episode.counter.galleryRejected") is True

            # Honest-replica sale awards Guild Seals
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
            page.wait_for_timeout(120)
            seals_before = page.evaluate("() => window.__SH_V2__.gameState.guildSeals")
            click_hit(page, 'btn_act3_sell', use_mouse=True)
            page.wait_for_timeout(120)
            seals_after = page.evaluate("() => window.__SH_V2__.gameState.guildSeals")
            assert seals_after >= seals_before + 2, f"Honest-replica commission did not award Guild Seals: {seals_before} -> {seals_after}"
            wait_hit(page, 'btn_act3_next_ep', require_enabled=True)

            # Gallery enshrinement + View in Gallery + Receipt next-lot transition
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.episode.relicKey = 'mechanic';
              s.gameState.episode.outcome = 'authentic';
              s.gameState.episode.workshop.playerStamp = 'genuine';
              s.gameState.episode.counter = null;
              s.switchActScreen('act3');
            }""")
            page.wait_for_timeout(120)
            click_hit(page, 'btn_act3_keep', use_mouse=True)
            page.wait_for_timeout(120)
            assert page.evaluate("() => Object.keys(window.__SH_V2__.gameState.gallery).length") == 1
            assert 'mechanic' in page.evaluate("() => window.__SH_V2__.gameState.curatedShowcase")
            click_hit(page, 'btn_act3_view_gallery', use_mouse=True)
            page.wait_for_timeout(140)
            assert get_snap(page)['activeModal'] == 'gallery'
            click_hit(page, 'btn_modal_close', use_mouse=True)
            click_hit(page, 'btn_act3_next_ep', use_mouse=True)
            page.wait_for_timeout(200)
            assert page.evaluate("() => window.__SH_V2__.gameState.act") == 'act1', "Receipt next-lot did not transition to Act 1"

            # Shop upgrade & reload persistence
            page.evaluate("() => { window.__SH_V2__.gameState.cash = 3000; window.__SH_V2__.saveStateNow(); }")
            click_hit(page, 'btn_hud_shop', use_mouse=True)
            click_hit(page, 'btn_upgrade_tool', use_mouse=True)
            click_hit(page, 'btn_modal_close', use_mouse=True)
            assert page.evaluate("() => window.__SH_V2__.gameState.toolTier") == 2
            page.reload(wait_until='domcontentloaded')
            wait_boot(page)
            assert page.evaluate("() => window.__SH_V2__.gameState.toolTier") == 2, "Tool tier did not persist"
            assert page.evaluate("() => Object.keys(window.__SH_V2__.gameState.gallery).length") == 1, "Gallery did not persist"

            # ?ads=1 rewarded placements & midgame cooldown
            page.goto(base_url + '?ads=1', wait_until='domcontentloaded')
            wait_boot(page)
            page.evaluate("() => { window.__SH_V2__.startNewAuctionInChapter(0); window.__SH_V2__.switchActScreen('act1'); }")
            page.wait_for_timeout(140)
            click_hit(page, 'btn_act1_scan', use_mouse=True)
            page.wait_for_timeout(140)
            assert 'rewarded' in page.evaluate("() => window.__cgCalls.adsRequested"), "?ads=1 scan rewarded ad did not fire"

            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.episode.workshop.scratches = 2;
              s.gameState.episode.workshop.polishPct = 40;
              s.gameState.episode.workshop.adScratchFixed = false;
              s.switchActScreen('act2');
            }""")
            page.wait_for_timeout(160)
            click_hit(page, 'btn_act2_repair_ad', use_mouse=True)
            page.wait_for_timeout(140)
            w_fixed = page.evaluate("() => window.__SH_V2__.gameState.episode.workshop")
            assert w_fixed['scratches'] == 0 and w_fixed['polishPct'] == 100, f"Scratch repair ad failed: {w_fixed}"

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
            }""")
            page.wait_for_timeout(120)
            click_hit(page, 'btn_act3_rescue', use_mouse=True)
            page.wait_for_timeout(140)
            rescued_b = page.evaluate("() => { const c = window.__SH_V2__.gameState.episode.counter; return c.buyers[c.selectedBuyer]; }")
            assert rescued_b['walked'] is False and rescued_b['patience'] >= 2, f"Buyer rescue ad failed: {rescued_b}"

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
            page.wait_for_timeout(120)
            click_hit(page, 'btn_act3_waive_fine', use_mouse=True)
            page.wait_for_timeout(140)
            waived = page.evaluate("() => ({ cash: window.__SH_V2__.gameState.cash, xp: window.__SH_V2__.gameState.reputationXp, c: window.__SH_V2__.gameState.episode.counter })")
            assert waived['cash'] == 1120 and waived['xp'] == 245 and waived['c']['fraudWaived'] is True, f"Fraud waiver ad failed: {waived}"

            page.evaluate("() => { window.__SH_V2__.gameState.ext.ticketBoxCash = 200; window.__SH_V2__.saveStateNow(); }")
            click_hit(page, 'btn_hud_gallery', use_mouse=True)
            page.wait_for_timeout(120)
            cash_pre_vault = page.evaluate("() => window.__SH_V2__.gameState.cash")
            click_hit(page, 'btn_claim_tickets_ad', use_mouse=True)
            page.wait_for_timeout(140)
            post_vault = page.evaluate("() => ({ cash: window.__SH_V2__.gameState.cash, box: window.__SH_V2__.gameState.ext.ticketBoxCash })")
            assert post_vault['cash'] == cash_pre_vault + 400 and post_vault['box'] == 0, f"Ticket vault 2x failed: {post_vault}"
            click_hit(page, 'btn_modal_close', use_mouse=True)

            page.evaluate("() => { window.__SH_V2__.gameState.totalEpisodes = 5; }")
            assert page.evaluate("() => window.__SH_V2__.crazyBridge.canShowMidgameAd(5)") is False
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.crazyBridge._lastMidgameTs = Date.now() - 200000;
              s.crazyBridge._episodesSinceMidgame = 2;
              s.proceedAfterCounterRecap();
            }""")
            page.wait_for_timeout(160)
            assert 'midgame' in page.evaluate("() => window.__cgCalls.adsRequested"), "Midgame ad failed to fire when eligible"
            print("[Check 4 PASS] Act 3 buyers, chips, haggle, zero-spoiler counterfeit, enshrine, receipt, reload & ?ads=1")

            # =========================================================
            # CHECK 5: 7 Viewports x 3 Languages — Zero CJK in EN/ES, Zero Out-of-Bounds Hits
            # =========================================================
            page.goto(base_url, wait_until='domcontentloaded')
            wait_boot(page)
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.totalEpisodes = 3;
              s.gameState.tutorialDone = true;
              s.gameState.cash = 8000;
              s.rollNewEpisode(0, 'mechanic', 'authentic');
              s.gameState.episode.workshop.grimeCleared = 100;
              s.gameState.episode.workshop.patinaCleared = 100;
              s.gameState.episode.workshop.polishPct = 100;
              s.gameState.episode.workshop.playerStamp = 'genuine';
            }""")

            for vw, vh in VIEWPORTS:
                page.set_viewport_size({'width': vw, 'height': vh})
                page.wait_for_timeout(80)
                for act_name in ('act1', 'act2', 'act3'):
                    page.evaluate(f"() => window.__SH_V2__.switchActScreen('{act_name}')")
                    page.wait_for_timeout(80)
                    for lang in ('en', 'es', 'zh'):
                        page.evaluate(f"() => window.__SH_V2__.applyLanguage('{lang}')")
                        page.wait_for_timeout(45)
                        snap = get_snap(page)
                        assert_hits_in_bounds(snap, vw, vh, f"{act_name}/{lang}")
                        if lang in ('en', 'es'):
                            txt = snap.get('text', '')
                            m = CJK_RE.search(txt)
                            assert not m, (
                                f"CJK leak in {lang} ({act_name}) at {vw}x{vh}: "
                                f"{txt[max(0, m.start() - 20):m.end() + 20]!r}"
                            )
                        if act_name == 'act2' and lang == 'en' and (vw, vh) == (360, 540):
                            page.screenshot(path=str(SHOT_DIR / 'v3-mobile-360x540.png'))
                        if act_name == 'act1' and lang == 'en' and (vw, vh) == (390, 844):
                            page.wait_for_timeout(450)
                            page.screenshot(path=str(SHOT_DIR / 'v3-mobile-390x844.png'))

                # Check modals fit in bounds on each viewport (EN)
                page.evaluate("() => window.__SH_V2__.applyLanguage('en')")
                page.wait_for_timeout(40)
                for modal_btn in ('btn_hud_contracts', 'btn_hud_gallery'):
                    click_hit(page, modal_btn, use_mouse=True)
                    page.wait_for_timeout(60)
                    assert_hits_in_bounds(get_snap(page), vw, vh, f"modal:{modal_btn}")
                    click_hit(page, 'btn_modal_close', use_mouse=True)

            print("[Check 5 PASS] 7 Viewports x 3 Languages (Act 1/2/3 + modals), 0 CJK leaks, 0 out-of-bounds hits")

            # =========================================================
            # CHECK 6: 60 Relics, 102/102 AI Assets, Gallery Promenade + Scrollable Fixed Close, Mutators, Prestige, Expansion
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

            # Safe replacements scrub cleanly via 3D raycast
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
                page.wait_for_timeout(220)
                drag_act2(page, [(140, 240), (560, 240)], steps=5)
                drag_act2(page, [(140, 340), (560, 340)], steps=5)
                sc_b = page.evaluate("() => window.__SH_V2__.gameState.episode.workshop")
                assert sc_b['grimeCleared'] > 5, f"Safe replacement {sample_key} scrub failed: {sc_b}"

            # Gallery promenade walking + showcase synergy + fixed Close button while scrolling
            page.evaluate("""() => {
              const s = window.__SH_V2__;
              s.gameState.totalEpisodes = 4;
              s.gameState.tutorialDone = true;
              s.gameState.gallery = {
                mechanic: { grade: 'S', certified: true, value: 900, varianceTag: 'standard' },
                pinball_glass: { grade: 'A', certified: true, value: 1100, varianceTag: 'standard' },
                folk_guitar: { grade: 'A', certified: true, value: 950, varianceTag: 'standard' }
              };
              s.gameState.curatedShowcase = [];
              s.saveStateNow();
            }""")
            page.wait_for_timeout(80)
            click_hit(page, 'btn_hud_gallery', use_mouse=True)
            page.wait_for_timeout(200)
            # Scroll down slightly if needed or click gallery feat buttons
            click_hit(page, 'btn_gallery_feat_mechanic', use_mouse=True)
            click_hit(page, 'btn_gallery_feat_pinball_glass', use_mouse=True)
            syn = page.evaluate("() => window.__SH_V2__.getShowcaseSynergy()")
            assert syn['bonusPct'] >= 12, f"Curated Showcase Synergy failed: {syn}"
            click_hit(page, 'btn_empty_pedestal_2', use_mouse=True)
            assert 'folk_guitar' in page.evaluate("() => window.__SH_V2__.gameState.curatedShowcase")

            page.wait_for_timeout(600)
            prom_state = page.evaluate("() => window.__SH_V2__.getGalleryPromenadeDebugState()")
            assert prom_state['active'] is True and prom_state['loadedCount'] == 8 and prom_state['visitorCount'] == 4, (
                f"Unexpected promenade state: {prom_state}"
            )
            assert prom_state['totalWalkDistance'] > 0, f"Gallery visitors did not walk: {prom_state}"
            page.screenshot(path=str(SHOT_DIR / 'v3-gallery-1280x720.png'))

            close_before = wait_hit(page, 'btn_modal_close')
            page.mouse.move(640, 380)
            page.mouse.wheel(0, 420)
            page.wait_for_timeout(120)
            snap_scrolled = get_snap(page)
            assert snap_scrolled['modalScrollY'] > 0, f"Gallery modal did not scroll: {snap_scrolled}"
            close_after = find_hit(snap_scrolled, 'btn_modal_close')
            assert close_after and abs(close_after['y'] - close_before['y']) <= 1.0, (
                f"Gallery Close button moved during scroll! before={close_before}, after={close_after}"
            )
            click_hit(page, 'btn_modal_close', use_mouse=True)
            assert page.evaluate("() => window.__SH_V2__.getGalleryPromenadeDebugState().active") is False

            # Auction Mutators: blackout rebate & double_haul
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
            page.wait_for_timeout(180)
            click_hit(page, 'btn_act1_buyout', use_mouse=True)
            wait_hit(page, 'btn_pull_tarp', require_enabled=True)
            assert page.evaluate("() => window.__SH_V2__.gameState.episode.bountyEarned") > 0, "Blackout rebate missing!"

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
            page.wait_for_timeout(180)
            click_hit(page, 'btn_act1_buyout', use_mouse=True)
            click_hit(page, 'btn_pull_tarp', use_mouse=True)
            wait_hit(page, 'btn_proceed_act1', require_enabled=True)
            assert page.evaluate("() => window.__SH_V2__.gameState.episode.doubleHaulBonus") > 0, "Double-haul bonus missing!"

            # Master Charter prestige persistence
            page.evaluate("() => { window.__SH_V2__.gameState.cash = 250000; window.__SH_V2__.saveStateNow(); }")
            click_hit(page, 'btn_hud_contracts', use_mouse=True)
            page.wait_for_timeout(100)
            # Scroll down inside contracts modal if charter button is below fold
            if find_hit(get_snap(page), 'btn_buy_prestige_charter') is None:
                page.mouse.move(640, 380)
                page.mouse.wheel(0, 300)
                page.wait_for_timeout(100)
            click_hit(page, 'btn_buy_prestige_charter', use_mouse=True)
            click_hit(page, 'btn_modal_close', use_mouse=True)
            assert page.evaluate("() => window.__SH_V2__.gameState.ext.prestigeTier") == 1

            page.reload(wait_until='domcontentloaded')
            wait_boot(page)
            assert page.evaluate("() => window.__SH_V2__.gameState.ext.prestigeTier") == 1, "Prestige tier did not persist!"

            # registerExpansionPack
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

            # 102/102 AI assets verification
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
            print("[Check 6 PASS] 60 relics, 102/102 AI assets, gallery promenade + fixed Close, mutators, prestige & expansion!")
            browser.close()
    finally:
        server.shutdown()


if __name__ == '__main__':
    main()
