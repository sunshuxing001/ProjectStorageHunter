"""Record ~17-second, 30 FPS silent MP4 previews from actual rendered game frames.
Requires Playwright, installed Chrome, and macOS /usr/bin/avconvert.
Does not request or record live ads.
"""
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
DURATION_S = 17.0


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
        playerCash = 1250;
        workshopToolTier = 2;
        lockerOutcomes['mechanic'] = 'authentic';
        hasSeenOnboarding = true;
        tutorialDismissed = true;
        tutorialCompleted = true;
        tutorialBonusClaimed = true;
        if (typeof syncTutorialUI === 'function') syncTutorialUI();
        if (typeof updateHud === 'function') updateHud();
        startAuctionPhase('mechanic');
        if (typeof auctionInterval !== 'undefined' && auctionInterval) clearInterval(auctionInterval);
        auctionTimer = 12;
        if (typeof updateAuctionTimerDisplay === 'function') updateAuctionTimerDisplay();
    }""")
    # Let shutter-door opening and transition strip settle cleanly before live frames start at t=0.8s.
    game.wait_for_timeout(950)
    game.evaluate("""() => {
        const fx = document.getElementById('warehouse-shutter-fx');
        if (fx) fx.classList.remove('rolling');
        const shutter = document.getElementById('auction-shutter-door');
        if (shutter) shutter.classList.add('open');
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
    phase = 'cover'
    bid_clicked = False
    won_shown = False
    entered_locker = False
    debris_cleared = 0
    scrap_claimed = False
    qte_started = False
    qte_struck = False
    ws_tool_stage = 'sponge'
    ws_buff_checked = False
    haggle_clicked = False
    sample = 0
    button_down = False
    auction_box = game.locator('#auction-viewport').bounding_box()
    ws_box = None

    while True:
        t = time.monotonic() - started
        if t >= DURATION_S:
            break

        # 0.0 - 0.8s: Crisp new cover image on encoder
        if t < 0.8:
            time.sleep(0.025)
            continue

        if phase == 'cover':
            phase = 'auction'

        # Live flashlight sweep and the actual buyout action.
        if phase == 'auction':
            if t < 2.3 and auction_box:
                prog = max(0.0, min(1.0, (t - 0.8) / 1.5))
                fx = 0.24 + 0.52 * prog
                fy = 0.52 + 0.14 * math.sin(prog * math.pi * 2.0)
                game.mouse.move(
                    auction_box['x'] + auction_box['width'] * fx,
                    auction_box['y'] + auction_box['height'] * fy,
                )
            if t >= 2.35 and not bid_clicked:
                bid_clicked = True
                game.evaluate("playerBuyout()")
            if t >= 3.80 and not entered_locker:
                entered_locker = True
                game.evaluate("confirmEnterWonLocker()")
            if t >= 4.20:
                game.evaluate("""() => {
                    const fx = document.getElementById('warehouse-shutter-fx');
                    if (fx) fx.classList.remove('rolling');
                    const isUnbox = document.getElementById('screen-unboxing')?.classList.contains('active');
                    if (!isUnbox) throw new Error("Locker transition did not finish");
                }""")
                phase = 'unboxing'
                if portrait:
                    game.locator('#unboxing-stage-box').scroll_into_view_if_needed()

        # Spatial excavation and the real moving safe torque needle.
        elif phase == 'unboxing':
            if t >= 4.35 and debris_cleared == 0:
                debris_cleared = 1
                game.evaluate("const d = document.querySelectorAll('.debris-box'); if (d[0]) clearDebris(d[0]);")
            elif t >= 4.60 and debris_cleared == 1:
                debris_cleared = 2
                game.evaluate("const d = document.querySelectorAll('.debris-box'); if (d[1]) clearDebris(d[1]);")
            elif t >= 4.85 and debris_cleared == 2:
                debris_cleared = 3
                game.evaluate("const d = document.querySelectorAll('.debris-box'); if (d[2]) clearDebris(d[2]);")
            elif t >= 5.10 and debris_cleared == 3:
                debris_cleared = 4
                game.evaluate("""() => {
                    const d = document.querySelectorAll('.debris-box');
                    d.forEach(clearDebris);
                    if (Array.isArray(currentHeavyCrates)) {
                        const idx = currentHeavyCrates.findIndex(c => c.unitKey === 'mechanic' && c.outcome === 'authentic');
                        const fallback = currentHeavyCrates.findIndex(c => c.outcome === 'authentic');
                        const target = idx >= 0 ? idx : fallback;
                        if (target >= 0) selectHeavyCrate(target, true);
                    }
                }""")
            elif t >= 5.50 and not scrap_claimed:
                scrap_claimed = True
                game.evaluate("liquidateBulkScrap(); if (Array.isArray(currentMysteryBoxes) && currentMysteryBoxes.length) claimSecondaryItem(0);")
            elif t >= 5.95 and not qte_started:
                qte_started = True
                game.evaluate("startCrowbarQTE()")
                if portrait:
                    try:
                        game.locator('#safe-qte-panel').scroll_into_view_if_needed()
                    except Exception:
                        pass
            elif t >= 6.55 and not qte_struck:
                qte_struck = True
                game.evaluate("if(qtePos >= 42 && qtePos <= 58) strikeCrowbarQTE();")
            elif t >= 7.35:
                game.evaluate("goToWorkshop(); selectTool('sponge');")
                if portrait:
                    try:
                        game.locator('#workbench-box').scroll_into_view_if_needed()
                    except Exception:
                        pass
                ws_box = game.locator('#workbench-box canvas').first.bounding_box()
                phase = 'workshop'

        # Actual pointer strokes only: the preview shows the achieved grade, with no grid or seal overrides.
        elif phase == 'workshop':
            if t < 14.2:
                if not ws_box:
                    ws_box = game.locator('#canvas-mud').bounding_box()
                next_tool = 'sponge' if t < 9.3 else 'ultrasonic' if t < 11.6 else 'polish'
                if next_tool != ws_tool_stage:
                    if button_down:
                        game.mouse.up(); button_down = False
                    ws_tool_stage = next_tool
                    game.evaluate('tool => selectTool(tool)', next_tool)
                    sample = 0
                if ws_box:
                    for _ in range(5):
                        row = (sample // 10) % 10
                        col = sample % 10
                        if row % 2:
                            col = 9 - col
                        x = ws_box['x'] + ws_box['width'] * (0.14 + .72 * col / 9)
                        y = ws_box['y'] + ws_box['height'] * (0.14 + .72 * row / 9)
                        game.mouse.move(x, y)
                        if not button_down:
                            game.mouse.down(); button_down = True
                        sample += 1
            else:
                if button_down:
                    game.mouse.up(); button_down = False
                game.evaluate('openAppraisalModal()')
                phase = 'appraisal'

        elif phase == 'appraisal':
            if t >= 15.25 and not haggle_clicked:
                haggle_clicked = True
                # The unsealed practical find suits the pawn buyer. Use the visible
                # controls so the slider text and submitted asking price agree.
                game.locator('#buyer-card-pawn').click()
                game.locator('#haggle-offer-slider').fill('118')
                game.locator('#btn-buyer-haggle').click()
                if portrait:
                    game.locator('#btn-sell-relic').scroll_into_view_if_needed()

        data = base64.b64encode(game.screenshot(type='jpeg', quality=78)).decode()
        encoder.evaluate('''async data => {
            const image = new Image();
            image.src = 'data:image/jpeg;base64,' + data;
            await image.decode();
            window.latestImg = image;
        }''', data)

    encoder.evaluate('window.recorder.stop()')
    encoded = encoder.evaluate('window.encoded')
    path = ROOT / 'submission' / ('preview_portrait_1080x1620.mp4' if portrait else 'preview_landscape_1920x1080.mp4')
    raw_path = path.with_suffix('.raw.mp4')
    raw_bytes = base64.b64decode(encoded)
    raw_path.write_bytes(raw_bytes)
    subprocess.run(
        [
            '/usr/bin/avconvert',
            '--preset', 'PresetPassthrough',
            '--source', str(raw_path),
            '--output', str(path),
            '--replace',
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )
    raw_path.unlink(missing_ok=True)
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
