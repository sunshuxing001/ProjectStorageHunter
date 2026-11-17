"""Check the museum floor, visible foot pivots, walk states and pause behavior."""
import hashlib
import importlib.util
import json
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('regression', ROOT/'client/tests/test_crazygames.py')
reg = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reg)

def shot(page, name):
    Image.open(BytesIO(page.screenshot())).save(OUT/name, quality=90)

with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True, executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    cases, errors = [], []
    for w,h in [(1280,720),(1920,1080),(907,510),(800,450),(390,844),(844,390),(360,540),(2560,1440)]:
        context = browser.new_context(viewport={'width':w,'height':h})
        context.route('https://sdk.crazygames.com/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=reg.SDK))
        page = context.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:8000/')
        page.wait_for_function('progressReady && Art.ready')
        page.wait_for_load_state('networkidle')
        page.evaluate('tutorialCompleted=true;tutorialDismissed=true;syncTutorialUI();openMuseumScreen()')
        page.locator('#museum-gallery-world').scroll_into_view_if_needed()
        page.wait_for_timeout(250)
        shot(page,f'empty-{w}x{h}.webp')
        layout=page.evaluate('''() => {
            const world=document.getElementById('museum-gallery-world'),r=world.getBoundingClientRect();
            const feet=[...document.querySelectorAll('.museum-visitor')].map(el=>{
                const body=el.querySelector('.visitor-body'),b=body.getBoundingClientRect();
                return {foot:b.top+b.height*getMuseumVisitorFoot(body.dataset.art,Number(body.dataset.frame))-r.top,
                    anchor:el.getBoundingClientRect().bottom-r.top,shadow:!!el.querySelector('.visitor-ground-shadow')};
            });
            return {height:r.height,floorHeight:parseFloat(getComputedStyle(world,'::before').height),feet,
                overflow:document.documentElement.scrollWidth>innerWidth,
                unusedCorridor:document.getElementById('museum-corridor').clientWidth-world.clientWidth};
        }''')
        assert not layout['overflow'] and layout['unusedCorridor'] <= 1,(w,h,layout)
        for foot in layout['feet']:
            assert abs(foot['foot']-foot['anchor'])<1,(w,h,foot)
            assert layout['height']-layout['floorHeight']<foot['foot']<layout['height'],(w,h,foot)
            assert foot['shadow']
        samples=[]
        for step in range(9):
            samples.append(page.evaluate('''() => museumVisitors.map((v,i)=>({x:v.x,distance:v.walkDistance,
                frame:Number(document.querySelector(`[data-visitor="${i}"] .visitor-body`).dataset.frame)}))'''))
            if w==907 and step<4:
                # Capture a moving sprite without waiting for locator actionability/stability.
                page.screenshot(path=str(OUT/f'walk-sample-{step}.png'),clip=page.locator('.museum-visitor').first.bounding_box())
            page.wait_for_timeout(180)
        assert len({s[0]['frame'] for s in samples if s[0]['frame']<4})>=3,(w,h,samples)
        assert samples[-1][0]['x']>samples[0][0]['x']
        for i in range(1,4):
            assert max(s[i]['x'] for s in samples)-min(s[i]['x'] for s in samples)<.1
            assert all(s[i]['frame']>=4 for s in samples)
        page.evaluate("document.getElementById('game-menu').open=true")
        paused=page.evaluate('museumVisitors.map(v=>[v.x,v.walkDistance])')
        page.wait_for_timeout(350)
        assert page.evaluate('museumVisitors.map(v=>[v.x,v.walkDistance])')==paused
        page.evaluate("document.getElementById('game-menu').open=false;museumVisitors[0].x=400;museumVisitors[0].target=300;museumVisitors[0].wait=0")
        page.wait_for_timeout(200)
        assert page.evaluate('museumVisitors[0].x<400 && museumVisitors[0].facing===-1')
        page.evaluate('museumVisitors[0].target=museumVisitors[0].x;museumVisitors[0].wait=0')
        page.wait_for_timeout(100)
        assert page.evaluate('museumVisitors[0].wait>0 && museumVisitors[0].facing===-1')
        page.evaluate("unlockedRelics.mechanic=true;relicRecords.mechanic={grade:'S',stamp:true,bestVal:1500};pendingMuseumTickets=280;renderMuseumGallery()")
        page.locator('.gallery-case.occupied').first.click()
        page.wait_for_timeout(200)
        shot(page,f'featured-{w}x{h}.webp')
        assert page.locator('.museum-visitor').count()==6
        cases.append({'viewport':[w,h],'layout':layout,'walkFrames':sorted({s[0]['frame'] for s in samples}),
            'distance':samples[-1][0]['distance']-samples[0][0]['distance'],'stationaryFallback':True,'pauseAndFacing':True})
        context.close()
    assert not errors,errors
    browser.close()
report={'bundleSha256':hashlib.sha256((ROOT/'client/crazygames_build/index.html').read_bytes()).hexdigest(),'cases':cases,'errors':errors}
(OUT/'validation.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'viewports':len(cases),'errors':errors}))
