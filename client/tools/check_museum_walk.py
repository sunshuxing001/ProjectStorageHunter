"""Check the current bundled museum: registration, gait, arrival, pause and eight viewports."""
import argparse
import hashlib
import importlib.util
import json
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('regression', ROOT / 'client/tests/test_crazygames.py')
reg = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reg)
VIEWPORTS = [(1280,720),(1920,1080),(907,510),(800,450),(390,844),(844,390),(360,540),(2560,1440)]
SNAPSHOT = '''() => museumVisitors.slice(0,4).map((v,i)=>{
 const el=document.querySelector(`[data-visitor="${i}"]`),b=el.querySelector('.visitor-body'),r=b.getBoundingClientRect();
 return {x:v.x,distance:v.walkDistance,speed:v.speed,phase:v.gaitPhase,settle:v.settle,wait:v.wait,
  facing:v.facing,art:b.dataset.art,frame:Number(b.dataset.frame),height:r.height,
  visibleHeight:r.height*getMuseumVisitorBounds(b.dataset.art,Number(b.dataset.frame)).height,
  foot:r.top+r.height*getMuseumVisitorFoot(b.dataset.art,Number(b.dataset.frame)),
  anchor:el.getBoundingClientRect().bottom,transform:b.style.transform,routeTime:v.route?.elapsed,
  shadow:!!el.querySelector('.visitor-ground-shadow'),t:performance.now()};})'''
RESET = '''museumVisitors.slice(0,4).forEach((v,i)=>{
 v.x=180+i*250;v.target=v.x+500;v.wait=0;v.photo=false;v.walkDistance=0;
 v.route=null;v.speed=0;v.settle=0;v.gaitPhase=2;})'''


def check_registration(samples):
    for sample in samples:
        assert abs(sample['foot'] - sample['anchor']) < 1, sample
        assert sample['shadow'], sample


def pause_state(samples):
    keys = ('x','distance','speed','phase','settle','frame','art','routeTime')
    return [[sample.get(key) for key in keys] for sample in samples]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', default='docs/overhaul/museum-walk-fixes')
    args = parser.parse_args()
    dest = Path(args.out)
    dest.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1',0), partial(reg.QuietHandler, directory=str(ROOT / 'client/crazygames_build')))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    errors, cases = [], []
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, executable_path=reg.os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'))
            for w,h in VIEWPORTS:
                context = browser.new_context(viewport={'width':w,'height':h})
                context.route('https://sdk.crazygames.com/**', lambda route: route.fulfill(status=200, content_type='application/javascript', body=reg.SDK))
                page = context.new_page()
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.goto(f'http://127.0.0.1:{server.server_port}/')
                page.wait_for_function('progressReady && Art.ready')
                page.wait_for_load_state('networkidle')
                page.evaluate('tutorialCompleted=true;tutorialDismissed=true;syncTutorialUI();openMuseumScreen()')
                page.wait_for_timeout(1100)
                page.locator('#museum-gallery-world').scroll_into_view_if_needed()
                page.evaluate(RESET)
                page.wait_for_timeout(55)
                accelerating = page.evaluate(SNAPSHOT)
                assert all(0 < sample['speed'] < 83.16 for sample in accelerating), accelerating
                samples = []
                for _ in range(16):
                    samples.append(page.evaluate(SNAPSHOT))
                    page.wait_for_timeout(100)
                for i,key in enumerate(('ochre','teal','plum','sand')):
                    assert len({sample[i]['frame'] for sample in samples}) >= 7, (w,h,i,samples)
                    assert all(sample[i]['art'] == f'visitor.{key}.walk' for sample in samples)
                    assert samples[-1][i]['x'] > samples[0][i]['x'] + 80
                    assert max(sample[i]['speed'] for sample in samples) > 75
                for sample in samples:
                    check_registration(sample)
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (w,h)
                floor = page.evaluate('''() => {
                    const world=document.getElementById('museum-gallery-world'),r=world.getBoundingClientRect();
                    return {top:r.bottom-parseFloat(getComputedStyle(world,'::before').height),bottom:r.bottom,
                            unusedCorridor:document.getElementById('museum-corridor').clientWidth-world.clientWidth};
                }''')
                assert floor['unusedCorridor'] <= 1, (w,h,floor)
                assert all(floor['top'] < visitor['foot'] < floor['bottom'] for sample in samples for visitor in sample), (w,h,floor)
                Image.open(BytesIO(page.screenshot())).save(dest / f'museum-{w}x{h}.webp', quality=92)
                for toggle in ("document.getElementById('game-menu').open", 'crazyGames.adPending'):
                    page.evaluate(f'{toggle}=true')
                    before = page.evaluate(SNAPSHOT)
                    page.wait_for_timeout(200)
                    assert pause_state(before) == pause_state(page.evaluate(SNAPSHOT)), (w,h,toggle)
                    page.evaluate(f'{toggle}=false')
                page.evaluate('museumVisitors.slice(0,4).forEach(v=>{v.target=v.x-140;v.wait=0})')
                page.wait_for_timeout(100)
                left = page.evaluate(SNAPSHOT)
                assert all(sample['facing'] == -1 and sample['transform'] == 'scaleX(-1)' for sample in left)
                targets = page.evaluate('museumVisitors.slice(0,4).map(v=>{v.target=v.x-65;return v.target})')
                page.wait_for_function('museumVisitors.slice(0,4).every(v=>v.settle>0 && v.speed===0)')
                landing = page.evaluate(SNAPSHOT)
                assert all(abs(sample['x']-target)<.01 and sample['frame'] in (2,6) for sample,target in zip(landing,targets)), landing
                check_registration(landing)
                page.wait_for_timeout(220)
                idle = page.evaluate(SNAPSHOT)
                reference_heights = page.evaluate('MUSEUM_VISITOR_ART.map(p=>216*getMuseumVisitorBounds(p.walkId,0).height)')
                for i,sample in enumerate(idle):
                    assert sample['art'] == f'visitor.{("ochre","teal","plum","sand")[i]}' and sample['frame'] == 4
                    assert abs(sample['visibleHeight']-reference_heights[i]) < .1, sample
                    assert sample['facing'] == -1
                check_registration(idle)
                page.evaluate('museumVisitors.slice(0,4).forEach(v=>{v.photo=true;v.wait=2;v.settle=0})')
                page.wait_for_timeout(50)
                photo = page.evaluate(SNAPSHOT)
                assert all(sample['frame'] == 6 and not sample['art'].endswith('.walk') for sample in photo)
                check_registration(photo)
                if w == 1280:
                    # Numerical boundary tests supplement actual RAF playback: short/long
                    # routes, both directions and several update rates must stop exactly.
                    routes = page.evaluate('''() => {
                        const checks=[];
                        for(const distance of [.1,5,65,190,1330])for(const direction of [-1,1]){
                            const r=createMuseumVisitorRoute({x:500,target:500+direction*distance,gaitPhase:2},216);
                            const start=sampleMuseumVisitorRoute(r,0),end=sampleMuseumVisitorRoute(r,r.duration);
                            if(start.speed!==0||end.speed!==0||Math.abs(end.distance-distance)>1e-8)throw Error('route endpoints');
                            for(const hz of [30,60,144]){
                                let previous=0;
                                for(let t=0;t<r.duration;t+=1/hz){
                                    const s=sampleMuseumVisitorRoute(r,t);
                                    if(s.distance<previous-1e-8||s.distance>distance+1e-8||s.speed<0)throw Error('route overshoot');
                                    previous=s.distance;
                                }
                            }
                            checks.push({distance,direction,duration:r.duration,peakSpeed:r.speed});
                        }
                        return checks;
                    }''')
                    (dest / 'route-validation.json').write_text(json.dumps(routes, indent=2)+'\n')
                    page.evaluate(RESET)
                    world = page.locator('#museum-gallery-world').bounding_box()
                    clip = {'x':world['x']+140,'y':world['y']+world['height']-165,'width':1000,'height':165}
                    frames, times = [], []
                    for _ in range(40):
                        times.append(page.evaluate('performance.now()'))
                        frames.append(Image.open(BytesIO(page.screenshot(clip=clip))).convert('RGB'))
                        page.wait_for_timeout(40)
                    durations = [round(b-a) for a,b in zip(times,times[1:])]+[80]
                    frames[0].save(dest / 'actual-all-walkers.gif',save_all=True,append_images=frames[1:],duration=durations,loop=0)
                    page.evaluate(RESET + ';museumVisitors[0].target=museumVisitors[0].x+120')
                    clip['width'] = 360
                    frames, times = [], []
                    for _ in range(40):
                        times.append(page.evaluate('performance.now()'))
                        frames.append(Image.open(BytesIO(page.screenshot(clip=clip))).convert('RGB'))
                        page.wait_for_timeout(40)
                    durations = [round(b-a) for a,b in zip(times,times[1:])]+[80]
                    frames[0].save(dest / 'start-stop.gif',save_all=True,append_images=frames[1:],duration=durations,loop=0)
                cases.append({'viewport':[w,h],'accelerating':accelerating,'samples':samples,'landing':landing,'idle':idle,
                              'floor':floor,'menuPause':True,'adPause':True,'facingAndPhoto':True,'overflow':False})
                context.close()
            browser.close()
    finally:
        server.shutdown()
    assert not errors, errors
    report = {'bundleSha256':hashlib.sha256((ROOT / 'client/crazygames_build/index.html').read_bytes()).hexdigest(),'cases':cases,'errors':errors}
    (dest / 'validation.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({'viewports':len(cases),'allFourWalkers':True,'errors':errors}))


if __name__ == '__main__':
    main()
