#!/usr/bin/env python3
"""Record 17-second, 30 FPS silent MP4 previews from actual V2 rendered game frames.

Two-phase foreground-only pipeline:
  Phase A: Drive a scripted Act 1 -> Act 2 -> Act 3 playthrough in a sole foreground
           game tab while capturing JPEG frames at uniform target timestamps.
  Phase B: Close the game context, open a sole foreground encoder tab, stream the
           captured frames onto a 1920x1080 or 1080x1620 canvas, record H.264 via
           MediaRecorder, and remux with macOS /usr/bin/avconvert.

Does not request or record live ads.
"""
from __future__ import annotations

import base64
import math
import os
import subprocess
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FPS = 30
CAPTURE_FPS = 18
COVER_MS = 850
DURATION_S = 17.0
DURATION_MS = int(DURATION_S * 1000)


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def canvas_pt(box: dict, x720: float, y720: float) -> tuple[float, float]:
    return (
        box['x'] + (x720 / 720.0) * box['width'],
        box['y'] + (y720 / 720.0) * box['height'],
    )


def build_scrub_path(reverse: bool = False) -> list[tuple[float, float]]:
    pts: list[tuple[float, float]] = []
    for idx, y in enumerate(range(170, 560, 42)):
        row = [(130, y), (250, y), (360, y), (480, y), (590, y)]
        if idx % 2 == 1:
            row.reverse()
        pts.extend(row)
    if reverse:
        pts.reverse()
    return pts


def capture_gameplay_frames(browser, base_url: str, portrait: bool) -> list[tuple[int, str]]:
    if portrait:
        vp_w, vp_h, dpr = 360, 540, 3
    else:
        vp_w, vp_h, dpr = 1280, 720, 1.5

    context = browser.new_context(
        viewport={'width': vp_w, 'height': vp_h},
        device_scale_factor=dpr,
    )
    context.route('https://sdk.crazygames.com/**', lambda route: route.abort())

    game = context.new_page()
    game.goto(base_url, wait_until='domcontentloaded')
    game.wait_for_function(
        "() => window.__SH_V2__ && document.getElementById('loading-screen').classList.contains('done')",
        timeout=15000,
    )

    game.evaluate("""() => {
        const s = window.__SH_V2__;
        s.applyLanguage('en');
        s.gameState.cash = 36000;
        s.gameState.reputationLv = 6;
        s.gameState.reputationXp = 2200;
        s.gameState.toolTier = 3;
        s.gameState.shopTier = 2;
        s.gameState.tutorialDone = true;
        s.gameState.totalEpisodes = 6;
        s.gameState.episode = {
            id: 'ep_trailer_v2',
            chapterIndex: 4,
            unitNumber: 408,
            relicKey: 'faberge',
            outcome: 'authentic',
            varianceId: 'mythic',
            varianceMult: 2.80,
            mutatorId: 'standard',
            provenanceId: 'estate_crest',
            hiddenCacheId: null,
            startBid: 14000,
            valuationScale: 1.0,
            winningCost: 0,
            scrapEarned: 0,
            bountyEarned: 0,
            doubleHaulBonus: 0,
            doubleHaulTitle: null,
            cluesDiscovered: [false, false, false],
            scanned: false,
            seed: 4242,
            workshop: {
                grimeCleared: 0, patinaCleared: 0, polishPct: 0, scratches: 0,
                surgeryDone: false, surgerySteps: [], cacheFound: false, cacheBonus: 0,
                inspected: false, playerStamp: null, grade: 'D', autoFinished: false,
                polishAutoFinished: false
            },
            counter: null
        };
        s.switchActScreen('act1');
    }""")
    game.wait_for_timeout(650)

    scrub_path = build_scrub_path(reverse=False)
    scrub_path_deep = build_scrub_path(reverse=True)
    auction_box = game.locator('#act1-canvas').bounding_box()

    bought = False
    tarp_pulled = False
    entered_act2 = False
    ws_stage = ''
    ws_box = None
    button_down = False
    scrub_idx = 0
    kintsugi_pts: list[list[float]] = []
    kintsugi_idx = 0
    stamped = False
    entered_act3 = False
    buyer_picked = False
    chip_played = False
    haggled = False
    sold = False

    total_frames = int(round((DURATION_S - COVER_MS / 1000.0) * CAPTURE_FPS))
    frames: list[tuple[int, str]] = []

    for f_idx in range(total_frames):
        t = (COVER_MS / 1000.0) + (f_idx / CAPTURE_FPS)
        t_ms = int(round(t * 1000))

        # ACT 1 (0.85s - 3.90s): Flashlight inspection -> Buyout -> Pull tarp reveal
        if not entered_act2:
            if t < 2.20 and auction_box:
                prog = max(0.0, min(1.0, (t - 0.85) / 1.35))
                fx = 0.25 + 0.30 * prog
                fy = 0.62 - 0.14 * math.sin(prog * math.pi)
                game.mouse.move(
                    auction_box['x'] + auction_box['width'] * fx,
                    auction_box['y'] + auction_box['height'] * fy,
                )
            elif t >= 2.25 and not bought:
                bought = True
                game.evaluate('window.__SH_V2__.playerBuyout()')
                game.wait_for_timeout(45)
            elif t >= 2.85 and not tarp_pulled:
                tarp_pulled = True
                game.click('#btn-pull-tarp')
                game.wait_for_timeout(45)
            elif t >= 3.90:
                entered_act2 = True
                game.click('#btn-proceed-act1')
                game.wait_for_timeout(160)
                game.locator('#act2-canvas-fx').scroll_into_view_if_needed()
                ws_box = game.locator('#act2-canvas-fx').bounding_box()
                kintsugi_pts = game.evaluate(
                    '() => window.__SH_V2__.getWorkshopSurgeryTargets().map(p => [p.x, p.y])'
                )

        # ACT 2 (3.90s - 12.85s): Sponge -> Micro Scalpel -> Polish -> Kintsugi -> Loupe -> Seal
        elif not entered_act3:
            if t < 6.45 and ws_box:
                if ws_stage != 'sponge':
                    ws_stage = 'sponge'
                    scrub_idx = 0
                    game.locator('#act2-canvas-fx').scroll_into_view_if_needed()
                    ws_box = game.locator('#act2-canvas-fx').bounding_box()
                for _ in range(2):
                    pt = scrub_path[scrub_idx % len(scrub_path)]
                    px, py = canvas_pt(ws_box, pt[0], pt[1])
                    if not button_down:
                        game.mouse.move(px, py)
                        game.mouse.down()
                        button_down = True
                    else:
                        game.mouse.move(px, py, steps=3)
                    scrub_idx += 1

            elif t < 8.85 and ws_box:
                if ws_stage != 'deep':
                    if button_down:
                        game.mouse.up()
                        button_down = False
                    ws_stage = 'deep'
                    scrub_idx = 0
                    game.click('[data-ws-tool="deep"]')
                    game.locator('#act2-canvas-fx').scroll_into_view_if_needed()
                    ws_box = game.locator('#act2-canvas-fx').bounding_box()
                for _ in range(2):
                    pt = scrub_path_deep[scrub_idx % len(scrub_path_deep)]
                    px, py = canvas_pt(ws_box, pt[0], pt[1])
                    if not button_down:
                        game.mouse.move(px, py)
                        game.mouse.down()
                        button_down = True
                    else:
                        game.mouse.move(px, py, steps=3)
                    scrub_idx += 1

            elif t < 9.75 and ws_box:
                if ws_stage != 'polish':
                    if button_down:
                        game.mouse.up()
                        button_down = False
                    ws_stage = 'polish'
                    game.click('[data-ws-tool="polish"]')
                    game.locator('#act2-canvas-fx').scroll_into_view_if_needed()
                    ws_box = game.locator('#act2-canvas-fx').bounding_box()
                pt = scrub_path[(scrub_idx * 2) % len(scrub_path)]
                px, py = canvas_pt(ws_box, pt[0], pt[1])
                if not button_down:
                    game.mouse.move(px, py)
                    game.mouse.down()
                    button_down = True
                else:
                    game.mouse.move(px, py, steps=4)
                scrub_idx += 1

            elif t < 11.15 and ws_box:
                if ws_stage != 'surgery':
                    if button_down:
                        game.mouse.up()
                        button_down = False
                    ws_stage = 'surgery'
                    kintsugi_idx = 0
                    game.evaluate("""() => {
                        const s = window.__SH_V2__;
                        if (s.gameState.episode.workshop.grimeCleared < 95) {
                            s.gameState.episode.workshop.grimeCleared = 100;
                            s.gameState.episode.workshop.patinaCleared = 100;
                            s.gameState.episode.workshop.autoFinished = true;
                        }
                        s.selectWorkshopTool('surgery');
                    }""")
                    game.locator('#act2-canvas-fx').scroll_into_view_if_needed()
                    ws_box = game.locator('#act2-canvas-fx').bounding_box()
                if kintsugi_pts:
                    kp = kintsugi_pts[min(kintsugi_idx, len(kintsugi_pts) - 1)]
                    px, py = canvas_pt(ws_box, kp[0], kp[1])
                    if not button_down:
                        game.mouse.move(px, py)
                        game.mouse.down()
                        button_down = True
                    else:
                        game.mouse.move(px, py, steps=4)
                    if kintsugi_idx < len(kintsugi_pts) - 1:
                        kintsugi_idx += 1

            elif t < 12.25 and ws_box:
                if ws_stage != 'loupe':
                    if button_down:
                        game.mouse.up()
                        button_down = False
                    ws_stage = 'loupe'
                    game.click('[data-ws-tool="loupe"]')
                    game.locator('#act2-canvas-fx').scroll_into_view_if_needed()
                    ws_box = game.locator('#act2-canvas-fx').bounding_box()
                px, py = canvas_pt(ws_box, 360, 148)
                game.mouse.move(px, py, steps=3)

            elif t < 12.85:
                if not stamped:
                    stamped = True
                    game.click('#btn-stamp-genuine')
                    game.wait_for_timeout(45)

            else:
                entered_act3 = True
                game.click('#btn-act2-counter')
                game.wait_for_timeout(140)

        # ACT 3 (12.85s - 17.00s): Preferred Buyer -> Chip -> Ask -> Sell Ledger
        else:
            if t >= 13.20 and not buyer_picked:
                buyer_picked = True
                helena = game.locator('[data-buyer-id="helena"]')
                if helena.count() > 0:
                    helena.click()
                    game.wait_for_timeout(45)
            elif t >= 13.85 and not chip_played:
                chip_played = True
                chip = game.locator('.bargain-chip:not(.played)')
                if chip.count() > 0:
                    chip.first.click()
                    game.wait_for_timeout(45)
            elif t >= 14.60 and not haggled:
                haggled = True
                game.click('#btn-act3-steady')
                game.wait_for_timeout(45)
            elif t >= 15.50 and not sold:
                sold = True
                game.click('#btn-act3-sell')
                game.wait_for_timeout(60)

        shot_b64 = base64.b64encode(game.screenshot(type='jpeg', quality=82)).decode('ascii')
        frames.append((t_ms, shot_b64))

    if button_down:
        game.mouse.up()

    context.close()
    return frames


def encode_frames_to_mp4(browser, cover_path: Path, frames: list[tuple[int, str]], out_path: Path, out_w: int, out_h: int):
    enc_ctx = browser.new_context(viewport={'width': 640, 'height': 480})
    encoder = enc_ctx.new_page()
    encoder.goto('about:blank')

    cover_b64 = base64.b64encode(cover_path.read_bytes()).decode('ascii')
    encoder.evaluate(
        '({coverB64}) => { window.__COVER_B64__ = coverB64; window.__RAW_FRAMES__ = []; }',
        {'coverB64': cover_b64},
    )

    chunk_size = 20
    for i in range(0, len(frames), chunk_size):
        chunk = [{'t': t_ms, 'b64': b64} for t_ms, b64 in frames[i:i + chunk_size]]
        encoder.evaluate('chunk => { window.__RAW_FRAMES__.push(...chunk); }', chunk)

    encoded_b64 = encoder.evaluate(
        '''async ({width, height, fps, coverMs, durationMs}) => {
            document.body.style.margin = '0';
            document.body.style.background = '#000';
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            canvas.style.width = '100vw';
            canvas.style.height = '100vh';
            canvas.style.objectFit = 'contain';
            canvas.style.display = 'block';
            document.body.appendChild(canvas);

            const ctx = canvas.getContext('2d', { alpha: false });
            const rawFrames = window.__RAW_FRAMES__ || [];
            const bitmaps = new Array(rawFrames.length).fill(null);
            const decoding = new Array(rawFrames.length).fill(false);

            async function b64ToBitmap(mime, b64) {
                const bin = atob(b64);
                const bytes = new Uint8Array(bin.length);
                for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                const blob = new Blob([bytes], { type: mime });
                return createImageBitmap(blob);
            }

            const coverBmp = await b64ToBitmap('image/png', window.__COVER_B64__);
            const PREDECODE_AHEAD = 24;
            async function warmFrom(startIdx) {
                const end = Math.min(rawFrames.length, startIdx + PREDECODE_AHEAD);
                const tasks = [];
                for (let i = startIdx; i < end; i++) {
                    if (!bitmaps[i] && !decoding[i]) {
                        decoding[i] = true;
                        tasks.push(
                            b64ToBitmap('image/jpeg', rawFrames[i].b64).then(bmp => {
                                bitmaps[i] = bmp;
                            })
                        );
                    }
                }
                if (tasks.length) await Promise.all(tasks);
            }

            await warmFrom(0);
            ctx.drawImage(coverBmp, 0, 0, width, height);

            const stream = canvas.captureStream(fps);
            const candidates = [
                'video/mp4;codecs=avc1.42E01E',
                'video/mp4',
                'video/webm;codecs=vp9',
                'video/webm',
            ];
            const mime = candidates.find(m => MediaRecorder.isTypeSupported(m)) || '';
            const opts = mime
                ? { mimeType: mime, videoBitsPerSecond: 8000000 }
                : { videoBitsPerSecond: 8000000 };
            const recorder = new MediaRecorder(stream, opts);
            const chunks = [];
            recorder.ondataavailable = e => {
                if (e.data && e.data.size > 0) chunks.push(e.data);
            };

            const done = new Promise(resolve => {
                recorder.onstop = async () => {
                    coverBmp.close();
                    for (const bmp of bitmaps) {
                        if (bmp) bmp.close();
                    }
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result.split(',')[1]);
                    reader.readAsDataURL(new Blob(chunks, { type: mime || 'video/mp4' }));
                };
            });

            recorder.start(250);
            const startPerf = performance.now();
            let activeIdx = 0;
            let lastShown = coverBmp;
            let finished = false;

            const tickTimer = setInterval(() => {
                if (finished) return;
                const elapsed = performance.now() - startPerf;

                if (elapsed < coverMs) {
                    ctx.drawImage(coverBmp, 0, 0, width, height);
                    return;
                }

                while (activeIdx + 1 < rawFrames.length && rawFrames[activeIdx + 1].t <= elapsed) {
                    const prev = bitmaps[activeIdx];
                    if (prev && prev !== lastShown) prev.close();
                    bitmaps[activeIdx] = null;
                    activeIdx++;
                }

                warmFrom(activeIdx);
                if (bitmaps[activeIdx]) {
                    if (lastShown && lastShown !== coverBmp && lastShown !== bitmaps[activeIdx]) {
                        lastShown.close();
                    }
                    lastShown = bitmaps[activeIdx];
                }
                if (lastShown) {
                    ctx.drawImage(lastShown, 0, 0, width, height);
                }

                if (elapsed >= durationMs) {
                    finished = true;
                    clearInterval(tickTimer);
                    setTimeout(() => {
                        if (recorder.state !== 'inactive') recorder.stop();
                    }, 60);
                }
            }, 1000 / fps);

            return done;
        }''',
        {
            'width': out_w,
            'height': out_h,
            'fps': FPS,
            'coverMs': COVER_MS,
            'durationMs': DURATION_MS,
        },
    )

    raw_path = out_path.with_suffix('.raw.mp4')
    raw_path.write_bytes(base64.b64decode(encoded_b64))
    subprocess.run(
        [
            '/usr/bin/avconvert',
            '--preset', 'PresetPassthrough',
            '--source', str(raw_path),
            '--output', str(out_path),
            '--replace',
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )
    raw_path.unlink(missing_ok=True)
    enc_ctx.close()
    print(f'{out_path.name} {out_path.stat().st_size} frames={len(frames)}', flush=True)


def record(browser, base_url: str, portrait: bool):
    out_w, out_h = (1080, 1620) if portrait else (1920, 1080)
    cover_name = 'cover_portrait_800x1200.png' if portrait else 'cover_landscape_1920x1080.png'
    out_name = 'preview_portrait_1080x1620.mp4' if portrait else 'preview_landscape_1920x1080.mp4'
    frames = capture_gameplay_frames(browser, base_url, portrait)
    encode_frames_to_mp4(
        browser,
        ROOT / 'submission' / cover_name,
        frames,
        ROOT / 'submission' / out_name,
        out_w,
        out_h,
    )


def main():
    built_html = ROOT / 'crazygames_build' / 'index.html'
    assert built_html.exists(), f'Missing built HTML: {built_html}'
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT / 'crazygames_build')))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            chrome = os.environ.get(
                'PLAYWRIGHT_CHROMIUM_EXECUTABLE',
                '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
            )
            browser = p.chromium.launch(
                headless=True,
                executable_path=chrome if Path(chrome).exists() else None,
                args=[
                    '--disable-background-timer-throttling',
                    '--disable-renderer-backgrounding',
                    '--disable-backgrounding-occluded-windows',
                ],
            )
            for portrait in [False, True]:
                record(browser, f'http://127.0.0.1:{server.server_port}/index.html', portrait)
            browser.close()
    finally:
        server.shutdown()


if __name__ == '__main__':
    main()
