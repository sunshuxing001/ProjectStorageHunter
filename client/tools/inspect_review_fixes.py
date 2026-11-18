"""Capture review-fix evidence and three cold loads of the standalone bundle."""
import json
import statistics
import sys
import threading
import time
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tests'))
import test_crazygames as regression


def main():
    out = ROOT.parent / 'docs/overhaul/review-fixes-2026-11-18'
    out.mkdir(parents=True, exist_ok=True)
    stats = {}
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(regression.QuietHandler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/crazygames_build/index.html'
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, executable_path=regression.os.environ.get(
                'PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'))

            def context(**kwargs):
                ctx = browser.new_context(**kwargs)
                ctx.route('https://sdk.crazygames.com/**', lambda r: r.fulfill(
                    status=200, content_type='application/javascript', body=regression.SDK))
                return ctx

            for w, h in [(360, 540), (390, 844), (907, 510)]:
                ctx = context(viewport={'width': w, 'height': h}, locale='en-US')
                page = ctx.new_page()
                page.goto(url)
                page.wait_for_function('progressReady')
                page.wait_for_timeout(1000)
                page.screenshot(path=str(out / f'fresh-{w}x{h}.png'))
                stats[f'coach-{w}'] = page.evaluate("""({
                    coach:document.querySelector('#tutorial-coach-dock').getBoundingClientRect().toJSON(),
                    scene:document.querySelector('#auction-viewport').getBoundingClientRect().toJSON(),
                    buy:document.querySelector('#btn-bid-buyout').getBoundingClientRect().toJSON()
                })""")
                page.locator('#btn-bid-low').click()
                page.locator('#btn-enter-won-locker').click()
                for debris in page.locator('.debris-box').all():
                    debris.click()
                page.locator('#btn-enter-workshop').click()
                page.wait_for_function('workshopSurfacesReady')
                page.wait_for_timeout(400)
                page.screenshot(path=str(out / f'tutorial-workshop-{w}x{h}.png'))
                # Later views are explicit QA checkpoints, not a natural-speed player session.
                page.evaluate('tutorialCompleted=true;tutorialDismissed=true;syncTutorialUI();quickCleanCheat();openAppraisalModal()')
                page.wait_for_timeout(400)
                page.screenshot(path=str(out / f'counter-{w}x{h}.png'))
                page.evaluate("document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));unlockedRelics.mechanic=true;relicRecords.mechanic={grade:'S',bestVal:800,stamp:true};openMuseumScreen()")
                page.wait_for_timeout(500)
                page.screenshot(path=str(out / f'museum-{w}x{h}.png'))
                ctx.close()

            samples = []
            for _ in range(3):
                ctx = context(viewport={'width': 907, 'height': 510}, locale='zh-CN')
                page = ctx.new_page()
                cdp = ctx.new_cdp_session(page)
                cdp.send('Network.enable')
                cdp.send('Network.emulateNetworkConditions', {
                    'offline': False, 'latency': 80,
                    'downloadThroughput': 1250000, 'uploadThroughput': 1250000,
                })
                started = time.monotonic()
                page.goto(url)
                page.wait_for_function("progressReady && document.querySelector('#loading-overlay').classList.contains('done')")
                samples.append(time.monotonic() - started)
                stats['locale'] = page.evaluate("({browser:navigator.language,game:currentLang,title:document.querySelector('#loading-title-text').textContent})")
                stats['navigation'] = page.evaluate("({encoded:performance.getEntriesByType('navigation')[0].encodedBodySize,decoded:performance.getEntriesByType('navigation')[0].decodedBodySize})")
                ctx.close()
            stats['coldLoad'] = dict(downloadMbps=10, latencyMs=80, samplesSeconds=samples,
                                     medianSeconds=statistics.median(samples), sdk='stub', compression=False)
            browser.close()
    finally:
        server.shutdown()
    (out / 'visual-validation.json').write_text(json.dumps(stats, indent=2) + '\n')
    print(json.dumps(stats, indent=2))


if __name__ == '__main__':
    main()
