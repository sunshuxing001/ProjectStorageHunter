"""Record ~16.5-second, 30 FPS silent MP4 previews from actual rendered game frames.
Requires Playwright and installed Chrome. Does not request or record live ads.
"""
import base64
import os
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FPS = 30
DURATION_S = 16.5


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def record(browser, base_url, portrait):
    if portrait:
        vp_w, vp_h, dpr = 360, 540, 3
        out_w, out_h = 1080, 1620
    else:
        vp_w, vp_h, dpr = 1920, 1080, 1
        out_w, out_h = 1920, 1080

    # Portrait uses 360x540 @ 3x DPR so mobile responsive layout renders crisply at 1080x1620.
    context = browser.new_context(
        viewport={'width': vp_w, 'height': vp_h},
        device_scale_factor=dpr,
    )
    context.route('https://sdk.crazygames.com/**', lambda route: route.abort())

    game = context.new_page()
    game.goto(base_url)
    game.wait_for_function('progressReady')
    game.evaluate("""() => {
        setAppLanguage('en');
        playerCash = 12500;
        workshopToolTier = 2;
        lockerOutcomes['mechanic'] = 'authentic';
        hasSeenOnboarding = true;
        if (typeof updateHUD === 'function') updateHUD();
        if (typeof enterHubScreen === 'function') enterHubScreen();
        else if (typeof switchScreen === 'function') switchScreen('screen-warehouse');
    }""")

    encoder = context.new_page()
    encoder.goto('about:blank')
    cover = ROOT / 'submission' / ('cover_portrait_800x1200.png' if portrait else 'cover_landscape_1920x1080.png')
    cover_data = base64.b64encode(cover.read_bytes()).decode()

    encoder.evaluate('''async ({width, height, cover, fps}) => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        document.body.appendChild(canvas);
        window.ctx = canvas.getContext('2d');
        window.latestImg = null;

        const image = new Image();
        image.src = 'data:image/png;base64,' + cover;
        await image.decode();
        window.latestImg = image;
        window.ctx.drawImage(image, 0, 0, width, height);

        // Redraw at target 30 FPS so captureStream(30) emits a steady 30 FPS H.264 stream.
        window._drawTimer = setInterval(() => {
            if (window.latestImg) {
                window.ctx.drawImage(window.latestImg, 0, 0, width, height);
            }
        }, 1000 / fps);

        const stream = canvas.captureStream(fps);
        window.recorder = new MediaRecorder(stream, {
            mimeType: 'video/mp4;codecs=avc1.42E01E',
            videoBitsPerSecond: 6000000
        });
        window.chunks = [];
        window.recorder.ondataavailable = e => {
            if (e.data.size) window.chunks.push(e.data);
        };
        window.encoded = new Promise(resolve => {
            window.recorder.onstop = async () => {
                clearInterval(window._drawTimer);
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result.split(',')[1]);
                reader.readAsDataURL(new Blob(window.chunks, {type: 'video/mp4'}));
            };
        });
        window.recorder.start();
    }''', {'width': out_w, 'height': out_h, 'cover': cover_data, 'fps': FPS})

    started = time.monotonic()
    phase = 'hub'
    debris_cleared = 0
    claimed_0 = False
    claimed_1 = False
    bid_clicked = False
    buyout_clicked = False
    polish_selected = False
    sample = 0
    button_down = False

    while True:
        t = time.monotonic() - started
        if t >= DURATION_S:
            break

        # 0.0 - 1.8s: Hub / Warehouse Lobby (24-relic v1.1 UI)
        if t >= 1.8 and phase == 'hub':
            game.evaluate("startAuctionPhase('mechanic')")
            phase = 'auction'

        # 1.8 - 4.6s: Live Auction (bid + instant buyout)
        elif phase == 'auction':
            if t >= 2.8 and not bid_clicked:
                bid_clicked = True
                game.evaluate("document.getElementById('btn-bid-100')?.click()")
            if t >= 3.8 and not buyout_clicked:
                buyout_clicked = True
                game.evaluate("document.getElementById('btn-bid-buyout')?.click()")
            if t >= 4.6:
                is_unboxing = game.evaluate("document.getElementById('screen-unboxing')?.classList.contains('active')")
                if not is_unboxing:
                    game.evaluate("enterUnboxingPhase(true)")
                phase = 'unboxing'

        # 4.6 - 8.2s: Multi-crate Unboxing
        elif phase == 'unboxing':
            if t >= 5.2 and debris_cleared == 0:
                debris_cleared = 1
                game.evaluate("const d = document.querySelectorAll('.debris-box'); if (d[0]) clearDebris(d[0]);")
            elif t >= 5.7 and debris_cleared == 1:
                debris_cleared = 2
                game.evaluate("const d = document.querySelectorAll('.debris-box'); d.forEach(clearDebris);")
            elif t >= 6.3 and not claimed_0:
                claimed_0 = True
                game.evaluate("liquidateBulkScrap(); claimSecondaryItem(0);")
            elif t >= 7.0 and not claimed_1:
                claimed_1 = True
                game.evaluate("claimSecondaryItem(1);")
            elif t >= 8.0:
                game.evaluate("goToWorkshop(); selectTool('ultrasonic');")
                phase = 'workshop'

        # 8.2 - 14.0s: Workshop Scrubbing + Hotspot Discovery + Polish
        elif phase == 'workshop':
            if t < 13.8:
                box = game.locator('#workbench-box canvas').first.bounding_box()
                if box:
                    if not button_down:
                        game.mouse.move(box['x'] + box['width'] * 0.15, box['y'] + box['height'] * 0.25)
                        game.mouse.down()
                        button_down = True
                    for _ in range(3):
                        row = (sample // 12) % 12
                        col = sample % 12
                        if row % 2:
                            col = 11 - col
                        game.mouse.move(
                            box['x'] + box['width'] * (0.08 + 0.84 * col / 11),
                            box['y'] + box['height'] * (0.08 + 0.84 * row / 11),
                        )
                        sample += 1
                    if t >= 11.8 and not polish_selected:
                        polish_selected = True
                        game.evaluate("selectTool('polish')")
            else:
                if button_down:
                    game.mouse.up()
                    button_down = False
                game.locator('#btn-to-appraisal').click()
                phase = 'appraisal'

        # Capture game frame after initial 0.3s cover frame
        if t >= 0.3:
            data = base64.b64encode(game.screenshot(type='jpeg', quality=75)).decode()
            encoder.evaluate('''async data => {
                const image = new Image();
                image.src = 'data:image/jpeg;base64,' + data;
                await image.decode();
                window.latestImg = image;
            }''', data)

    encoder.evaluate('window.recorder.stop()')
    encoded = encoder.evaluate('window.encoded')
    path = ROOT / 'submission' / ('preview_portrait_1080x1620.mp4' if portrait else 'preview_landscape_1920x1080.mp4')
    raw_bytes = base64.b64decode(encoded)
    path.write_bytes(raw_bytes)
    (ROOT / 'crazygames_build' / path.name).write_bytes(raw_bytes)
    print(path.name, path.stat().st_size, flush=True)
    context.close()


def main():
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT / 'crazygames_build')))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                executable_path=os.environ.get(
                    'PLAYWRIGHT_CHROMIUM_EXECUTABLE',
                    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
                ),
            )
            for portrait in [False, True]:
                record(browser, f'http://127.0.0.1:{server.server_port}/', portrait)
            browser.close()
    finally:
        server.shutdown()


if __name__ == '__main__':
    main()
