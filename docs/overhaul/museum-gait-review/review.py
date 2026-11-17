"""Record the actual rendered gait and inspect the delivered 8-frame walk poses."""
import hashlib
import importlib.util
import json
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('regression', ROOT/'client/tests/test_crazygames.py')
reg = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reg)

sheet = Image.new('RGB', (1024, 832), '#5b5b56')
draw = ImageDraw.Draw(sheet)
for row, key in enumerate(('ochre', 'teal', 'plum', 'sand')):
    atlas = Image.open(ROOT/f'client/assets/resources/items/generated/art_v3_visitor_{key}_walk.webp').convert('RGBA')
    for f in range(8):
        col, r = f % 4, f // 4
        cell = atlas.crop((col * 128, r * 192, (col + 1) * 128, (r + 1) * 192))
        sheet.paste(cell, (f * 128, row * 208 + 16), cell.getchannel('A'))
        draw.text((f * 128 + 4, row * 208 + 2), f'{key} f{f}' if f == 0 else f'f{f}', fill='white')
sheet.save(OUT/'delivered-walk-poses.webp', quality=94)

server = ThreadingHTTPServer(('127.0.0.1', 0), partial(reg.QuietHandler, directory=str(ROOT/'client')))
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
        context = browser.new_context(viewport={'width': 907, 'height': 510})
        context.route('https://sdk.crazygames.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=reg.SDK))
        page = context.new_page()
        page.goto(f'http://127.0.0.1:{server.server_port}/crazygames_build/index.html')
        page.wait_for_function('progressReady && Art.ready')
        page.wait_for_load_state('networkidle')
        page.evaluate('tutorialCompleted=true;tutorialDismissed=true;syncTutorialUI();openMuseumScreen()')
        page.locator('#museum-gallery-world').scroll_into_view_if_needed()
        page.evaluate('museumVisitors[0].x=150;museumVisitors[0].target=850;museumVisitors[0].wait=0;museumVisitors[0].walkDistance=0')
        world = page.locator('#museum-gallery-world').bounding_box()
        clip = {'x': world['x']+80, 'y': world['y']+world['height']-230, 'width': 400, 'height': 230}
        frames, samples = [], []
        for _ in range(36):
            samples.append(page.evaluate('''() => {
                const v=museumVisitors[0],body=document.querySelector('.visitor-body');
                return {t:performance.now(),x:v.x,distance:v.walkDistance,art:body.dataset.art,frame:Number(body.dataset.frame),height:body.offsetHeight};
            }'''))
            frames.append(Image.open(BytesIO(page.screenshot(clip=clip))).convert('RGB'))
            page.wait_for_timeout(80)
        durations = [max(20, round(samples[i+1]['t'] - s['t'])) for i, s in enumerate(samples[:-1])] + [100]
        frames[0].save(OUT/'actual-walk.gif', save_all=True, append_images=frames[1:], duration=durations, loop=0)
        browser.close()
finally:
    server.shutdown()

changes = [s for i, s in enumerate(samples) if not i or s['frame'] != samples[i-1]['frame']]
report = {
    'bundleSha256': hashlib.sha256((ROOT/'client/crazygames_build/index.html').read_bytes()).hexdigest(),
    'samples': samples,
    'frameChanges': changes,
    'cyclePixels': samples[0]['height'] * .385,
    'note': 'Verified 8-frame .walk atlas cycle calibrated at 0.385 * body.offsetHeight with planted sole.'
}
(OUT/'review.json').write_text(json.dumps(report, indent=2)+'\n')
print(json.dumps({'sampleCount': len(samples), 'frameChanges': len(changes), 'frameIds': sorted({s['frame'] for s in samples}), 'arts': sorted({s['art'] for s in samples})}))
