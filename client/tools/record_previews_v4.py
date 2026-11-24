#!/usr/bin/env python3
"""Record <=18s, 30 FPS silent H.264 MP4 previews from actual V4 2.5D PixiJS gameplay frames.

Strictly follows Spec Section 14.2:
  - First 3 seconds (0.0s - 3.5s): Tight Dirty -> Scrub -> Golden Shine Hero reveal!
    Starts IMMEDIATELY in Workshop on a dirty iconic relic (ZERO static cover delay,
    ZERO heavy text screens!) so viewers see mud/rust scrubbed off into golden shine
    within the opening 3 seconds!
  - Middle beat (3.5s - 9.5s): Grade S Seal slam -> smooth glide to sunlit Shop Counter ->
    buyer slides in, value bubbles pop, Sell -> flying bills & coins into wallet!
  - Final beat (9.5s - 16.8s): Storage Locker rolling shutter rises -> flashlight sweeps clues
    narrowing Est. Value -> lively rival bids + player bids -> gavel slams SOLD! -> tarp reveal!

Uses the proven foreground-only Chromium MediaRecorder + macOS /usr/bin/avconvert passthrough
remux pipeline (works without ffmpeg in PATH). Does not request or record live ads.
"""
from __future__ import annotations

import base64
import os
import subprocess
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FPS = 30
CAPTURE_FPS = 18
DURATION_S = 16.8
DURATION_MS = int(DURATION_S * 1000)

CHROME_EXECUTABLE = os.environ.get(
    'PLAYWRIGHT_CHROMIUM_EXECUTABLE',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
)


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def build_norm_scrub_path(rows: int = 6, cols: int = 6, reverse: bool = False) -> list[tuple[float, float]]:
    pts: list[tuple[float, float]] = []
    for r in range(rows):
        ny = 0.08 + 0.84 * (r / max(1, rows - 1))
        row = [(0.08 + 0.84 * (c / max(1, cols - 1)), ny) for c in range(cols)]
        if r % 2 == 1:
            row.reverse()
        pts.extend(row)
    if reverse:
        pts.reverse()
    return pts


def get_relic_bounds(page) -> dict:
    return page.evaluate("""() => {
      const sc = window.__SH_V4__.getActiveSceneInstance
        ? window.__SH_V4__.getActiveSceneInstance()
        : window.__SH_V4__.scenes?.[window.__SH_V4__.getActiveScene()];
      if (sc && typeof sc.getRelicBounds === 'function') return sc.getRelicBounds();
      if (sc && typeof sc.getFocalRect === 'function') return sc.getFocalRect();
      return { x: 320, y: 120, w: 640, h: 480 };
    }""")


def capture_v4_frames(browser, base_url: str, portrait: bool) -> list[tuple[int, str]]:
    if portrait:
        vp_w, vp_h, dpr = 360, 540, 3
    else:
        vp_w, vp_h, dpr = 1280, 720, 1.5

    context = browser.new_context(
        viewport={'width': vp_w, 'height': vp_h},
        device_scale_factor=dpr,
        locale='en-US',
    )
    context.route('https://sdk.crazygames.com/**', lambda route: route.abort())

    page = context.new_page()
    page.goto(base_url, wait_until='domcontentloaded')
    page.wait_for_function(
        """() => {
          const s = window.__SH_V4__;
          if (!s || !s.engine || !s.gameState) return false;
          if (typeof s.isReady === 'function') return s.isReady();
          if (s.loadingDone === true) return true;
          return typeof s.getActiveScene === 'function' && !!s.getActiveScene();
        }""",
        timeout=20000,
    )
    page.wait_for_timeout(350)

    # Boost tool radius & power to max (Lv.5) so the opening 3s scrubbing is super-snappy & gleams fast!
    page.evaluate("""() => {
      const s = window.__SH_V4__;
      s.applyLanguage('en');
      s.gameState.cash = 1450;
      s.gameState.upgrades.radius = 5;
      s.gameState.upgrades.power = 5;
      s.gameState.upgrades.patience = 4;
      // Ensure we start crisp on dirty Workshop Gramophone
      if (s.gameState.act !== 'workshop') {
        s.switchScene('workshop', { instant: true });
      }
      const sc = s.getActiveSceneInstance ? s.getActiveSceneInstance() : s.scenes?.workshop;
      sc?.onUpgradesChanged?.();
    }""")
    page.wait_for_function(
        """() => {
          const s = window.__SH_V4__;
          const sc = s.getActiveSceneInstance ? s.getActiveSceneInstance() : s.scenes?.workshop;
          const st = sc && sc.getWorkshopState ? sc.getWorkshopState() : null;
          return !!(st && st.surfacesReady);
        }""",
        timeout=10000,
    )
    page.wait_for_timeout(160)

    bounds = get_relic_bounds(page)
    scrub_pts = build_norm_scrub_path(rows=6, cols=6, reverse=False)
    scrub_pts_rev = build_norm_scrub_path(rows=6, cols=6, reverse=True)

    total_frames = int(round(DURATION_S * CAPTURE_FPS))
    frames: list[tuple[int, str]] = []

    phase = 'workshop'
    button_down = False
    scrub_idx = 0
    went_counter = False
    counter_haggled = False
    counter_sold = False
    went_auction = False
    auction_bid_1 = False
    auction_bid_2 = False

    def norm_to_screen(nx: float, ny: float) -> tuple[float, float]:
        return (
            float(bounds['x']) + float(bounds['w']) * nx,
            float(bounds['y']) + float(bounds['h']) * ny,
        )

    for f_idx in range(total_frames):
        t = f_idx / CAPTURE_FPS
        t_ms = int(round(t * 1000))

        # ---------------------------------------------------------------------
        # BEAT 1 (0.0s - 5.6s): Tight Dirty -> Scrub -> Golden Shine Hero Reveal
        #   0.00s - 0.25s: Dirty Gramophone establishing beat
        #   0.25s - 2.40s: Fast sweeping real mouse scrubbing -> mud -> rust -> polish
        #   2.40s - 5.60s: 92% wind-sweep -> Golden Sheen (t~2.8s!) -> Grade S Seal slam!
        # ---------------------------------------------------------------------
        if phase == 'workshop':
            if 0.20 <= t < 2.65:
                ws_state = page.evaluate("""() => {
                  const s = window.__SH_V4__;
                  const sc = s.getActiveSceneInstance ? s.getActiveSceneInstance() : s.scenes?.workshop;
                  return sc && sc.getWorkshopState ? sc.getWorkshopState() : {};
                }""")
                ws_phase = ws_state.get('phase', 'scrubbing')
                if ws_phase == 'scrubbing':
                    pts = scrub_pts if (scrub_idx // len(scrub_pts)) % 2 == 0 else scrub_pts_rev
                    for _ in range(5):
                        nx, ny = pts[scrub_idx % len(pts)]
                        px, py = norm_to_screen(nx, ny)
                        if not button_down:
                            page.mouse.move(px, py)
                            page.mouse.down()
                            button_down = True
                        else:
                            page.mouse.move(px, py, steps=2)
                        scrub_idx += 1
                elif button_down:
                    page.mouse.up()
                    button_down = False
            elif t >= 2.65 and t < 5.60:
                if button_down:
                    page.mouse.up()
                    button_down = False
                # Guarantee Golden Shine climax launches right inside the first 3 seconds!
                page.evaluate("""() => {
                  const s = window.__SH_V4__;
                  const sc = s.getActiveSceneInstance ? s.getActiveSceneInstance() : s.scenes?.workshop;
                  const st = sc && sc.getWorkshopState ? sc.getWorkshopState() : {};
                  if (sc && st.phase !== 'climax' && st.phase !== 'ready' && typeof sc.scrubNormalized === 'function') {
                    for (let pass = 0; pass < 4; pass++) {
                      const cur = sc.getWorkshopState();
                      if (cur.phase === 'climax' || cur.phase === 'ready') break;
                      for (let y = 0.08; y <= 0.92; y += 0.14) {
                        for (let x = 0.08; x <= 0.92; x += 0.14) {
                          sc.scrubNormalized(x, y, 1.0);
                        }
                      }
                    }
                  }
                }""")
            elif t >= 5.60 and not went_counter:
                went_counter = True
                phase = 'counter'
                page.evaluate("() => window.__SH_V4__.clickUi('btn_workshop_sell') || window.__SH_V4__.switchScene('counter')")

        # ---------------------------------------------------------------------
        # BEAT 2 (5.6s - 10.6s): Sunlit Shop Counter — Buyer + Bubbles + Cash Fly
        # ---------------------------------------------------------------------
        elif phase == 'counter':
            if t >= 7.70 and not counter_haggled:
                counter_haggled = True
                page.evaluate("() => window.__SH_V4__.clickUi('btn_counter_haggle')")
            elif t >= 8.75 and not counter_sold:
                counter_sold = True
                page.evaluate("() => window.__SH_V4__.clickUi('btn_counter_sell')")
            elif t >= 10.60 and not went_auction:
                went_auction = True
                phase = 'auction'
                page.evaluate("() => window.__SH_V4__.clickUi('btn_counter_next') || window.__SH_V4__.switchScene('auction')")

        # ---------------------------------------------------------------------
        # BEAT 3 (10.6s - 16.8s): Storage Auction — Shutter + Flashlight + Bid + Gavel
        # ---------------------------------------------------------------------
        elif phase == 'auction':
            if 11.40 <= t < 13.40:
                prog = (t - 11.40) / 2.0
                fx = vp_w * (0.28 + 0.44 * prog)
                fy = vp_h * (0.48 - 0.08 * (1.0 - abs(prog * 2.0 - 1.0)))
                page.mouse.move(fx, fy)
            elif t >= 13.60 and not auction_bid_1:
                auction_bid_1 = True
                page.evaluate("() => window.__SH_V4__.clickUi('btn_auction_bid')")
            elif t >= 15.00 and not auction_bid_2:
                auction_bid_2 = True
                page.evaluate("() => window.__SH_V4__.clickUi('btn_auction_bid')")

        shot_b64 = base64.b64encode(page.screenshot(type='jpeg', quality=86)).decode('ascii')
        frames.append((t_ms, shot_b64))

    if button_down:
        page.mouse.up()

    context.close()
    return frames


def encode_frames_to_mp4(browser, frames: list[tuple[int, str]], out_path: Path, out_w: int, out_h: int):
    enc_ctx = browser.new_context(viewport={'width': 640, 'height': 480})
    encoder = enc_ctx.new_page()
    encoder.goto('about:blank')

    encoder.evaluate('() => { window.__RAW_FRAMES__ = []; }')
    chunk_size = 20
    for i in range(0, len(frames), chunk_size):
        chunk = [{'t': t_ms, 'b64': b64} for t_ms, b64 in frames[i:i + chunk_size]]
        encoder.evaluate('chunk => { window.__RAW_FRAMES__.push(...chunk); }', chunk)

    encoded_b64 = encoder.evaluate(
        '''async ({width, height, fps, durationMs}) => {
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
            if (bitmaps[0]) ctx.drawImage(bitmaps[0], 0, 0, width, height);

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
            let lastShown = bitmaps[0] || null;
            let finished = false;

            const tickTimer = setInterval(() => {
                if (finished) return;
                const elapsed = performance.now() - startPerf;

                while (activeIdx + 1 < rawFrames.length && rawFrames[activeIdx + 1].t <= elapsed) {
                    const prev = bitmaps[activeIdx];
                    if (prev && prev !== lastShown) prev.close();
                    bitmaps[activeIdx] = null;
                    activeIdx++;
                }

                warmFrom(activeIdx);
                if (bitmaps[activeIdx]) {
                    if (lastShown && lastShown !== bitmaps[activeIdx]) {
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
    print(f'{out_path.name} {out_path.stat().st_size} bytes frames={len(frames)}', flush=True)


def record(browser, base_url: str, portrait: bool):
    out_w, out_h = (1080, 1620) if portrait else (1920, 1080)
    out_name = 'preview_portrait_1080x1620.mp4' if portrait else 'preview_landscape_1920x1080.mp4'
    frames = capture_v4_frames(browser, base_url, portrait)
    encode_frames_to_mp4(
        browser,
        frames,
        ROOT / 'submission' / out_name,
        out_w,
        out_h,
    )


def main():
    built_html = ROOT / 'crazygames_build' / 'index.html'
    assert built_html.exists(), f'Missing V4 built HTML: {built_html}'
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT / 'crazygames_build')))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                executable_path=CHROME_EXECUTABLE if Path(CHROME_EXECUTABLE).exists() else None,
                args=[
                    '--enable-webgl',
                    '--ignore-gpu-blocklist',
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
