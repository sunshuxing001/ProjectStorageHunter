"""Capture the locker floor and exercise actual pointer removal at every target viewport."""
import hashlib
from io import BytesIO
import importlib.util
import json
import sys
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('regression', ROOT / 'client/tests/test_crazygames.py')
reg = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reg)

def screenshot(page, name):
    image = Image.open(BytesIO(page.screenshot()))
    image.save(OUT / name, quality=90)


with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True, executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    errors, cases = [], []
    viewports = [(1280,720),(1920,1080),(907,510),(800,450),(390,844),(844,390),(360,540),(2560,1440)]
    if '--quick' in sys.argv:
        viewports = [(1920,1080),(390,844)]
    for w, h in viewports:
        context = browser.new_context(viewport={'width':w,'height':h}, has_touch=w<500)
        context.route('https://sdk.crazygames.com/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=reg.SDK))
        page = context.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:8000/')
        page.wait_for_function('progressReady && Art.ready')
        page.wait_for_load_state('networkidle')
        page.evaluate("tutorialCompleted=true;tutorialDismissed=true;tutorialBonusClaimed=true;syncTutorialUI();clearInterval(auctionInterval);selectedUnitKey='mechanic';currentLockerOutcome='authentic';enterUnboxingPhase(true)")
        page.wait_for_timeout(950)
        if h < 580:
            page.locator('#unboxing-stage-box').scroll_into_view_if_needed()
        screenshot(page, f'initial-{w}x{h}.webp')
        # Verify the projected shadows actually darken visible floor pixels.
        # Counting shadow nodes alone did not catch the previous invisible result.
        lit = Image.open(BytesIO(page.screenshot(animations='disabled'))).convert('RGB')
        page.locator('#locker-floor-shadows').evaluate("el=>el.style.visibility='hidden'")
        unshadowed = Image.open(BytesIO(page.screenshot(animations='disabled'))).convert('RGB')
        page.locator('#locker-floor-shadows').evaluate("el=>el.style.visibility=''")
        difference = ImageChops.subtract(unshadowed, lit).convert('L')
        darkened = sum(count for value,count in enumerate(difference.histogram()) if value >= 12)
        assert darkened >= 150, (w,h,'no visible floor projection',darkened)
        if w == 907:
            unshadowed.save(OUT/'without-projection.webp',quality=90)
        initial = page.evaluate("""() => {
            const scene=document.getElementById('unboxing-scene-stage').getBoundingClientRect();
            const props=[...document.querySelectorAll('.debris-box')].map(e=>({rect:e.getBoundingClientRect().toJSON(),transform:getComputedStyle(e).transform,shadow:!!e.querySelector('.debris-ground-shadow')}));
            return {scene:scene.toJSON(),props,overflow:document.documentElement.scrollWidth>innerWidth};
        }""")
        # The props' feet must stay in the lower floor band, even on tall displays.
        feet = [(p['rect']['bottom']-initial['scene']['top'])/initial['scene']['height'] for p in initial['props']]
        assert all(.65 <= foot <= .95 for foot in feet), (w, h, feet)
        clicks = []
        for step, debris in enumerate(page.locator('.debris-box').all()):
            debris.scroll_into_view_if_needed()
            rect = debris.bounding_box()
            point = {'x': rect['x']+rect['width']/2, 'y': rect['y']+rect['height']/2}
            debris.click()
            page.wait_for_timeout(450)
            assert page.locator('.debris-box.cleared').count()==step+1,(w,h,step,point)
            assert page.locator('#locker-floor-shadows [data-source^="debris-"]:not(.is-cleared)').count()==3-step
            clicks.append(point)
            if step==1:
                screenshot(page, f'partial-{w}x{h}.webp')
        screenshot(page, f'cleared-{w}x{h}.webp')
        page.locator('#btn-enter-workshop').scroll_into_view_if_needed()
        page.locator('#btn-enter-workshop').click()
        assert page.locator('#screen-workshop').is_visible()
        assert not initial['overflow'] and all(p['shadow'] and p['transform']=='none' for p in initial['props'])
        cases.append({'viewport':[w,h],'initial':initial,'visibleShadowPixels':darkened,'actualClicks':clicks,'workshopReached':True})
        context.close()
    assert not errors,errors
    browser.close()
report={'bundleSha256':hashlib.sha256((ROOT/'client/crazygames_build/index.html').read_bytes()).hexdigest(),'cases':cases,'errors':errors}
(OUT/('quick.json' if '--quick' in sys.argv else 'validation.json')).write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'viewports':len(cases),'actualDebrisClicks':sum(len(c['actualClicks']) for c in cases),'errors':errors}))
