"""Independent current-build audit: all walkers, feet, phase timing and state transitions."""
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

ROOT=Path(__file__).resolve().parents[3]
OUT=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('reg',ROOT/'client/tests/test_crazygames.py')
reg=importlib.util.module_from_spec(spec);spec.loader.exec_module(reg)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(reg.QuietHandler,directory=str(ROOT/'client/crazygames_build')))
threading.Thread(target=server.serve_forever,daemon=True).start()
SAMPLE='''() => museumVisitors.slice(0,4).map((v,i)=>{
 const el=document.querySelector(`[data-visitor="${i}"]`),b=el.querySelector('.visitor-body'),r=b.getBoundingClientRect();
 return {x:v.x,distance:v.walkDistance,facing:v.facing,wait:v.wait,art:b.dataset.art,frame:Number(b.dataset.frame),height:r.height,
 foot:r.top+r.height*getMuseumVisitorFoot(b.dataset.art,Number(b.dataset.frame)),anchor:el.getBoundingClientRect().bottom,
 transform:b.style.transform,t:performance.now()};})'''
errors=[];cases=[]
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
  for w,h in [(1280,720),(1920,1080),(907,510),(800,450),(390,844),(844,390),(360,540),(2560,1440)]:
   c=browser.new_context(viewport={'width':w,'height':h})
   c.route('https://sdk.crazygames.com/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=reg.SDK))
   p=c.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.goto(f'http://127.0.0.1:{server.server_port}/')
   p.wait_for_function('progressReady && Art.ready');p.wait_for_load_state('networkidle')
   p.evaluate('tutorialCompleted=true;tutorialDismissed=true;syncTutorialUI();openMuseumScreen()')
   p.wait_for_timeout(1100)  # Let the shutter transition finish before visual evidence.
   p.locator('#museum-gallery-world').scroll_into_view_if_needed()
   p.evaluate('museumVisitors.forEach((v,i)=>{v.x=180+i*250;v.target=v.x+170;v.wait=0;v.walkDistance=0;v.photo=false})')
   p.wait_for_timeout(60)
   Image.open(BytesIO(p.screenshot())).save(OUT/f'museum-{w}x{h}.webp',quality=92)
   snaps=[]
   for _ in range(16):
    snaps.append(p.evaluate(SAMPLE));p.wait_for_timeout(130)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,h)
   for i,key in enumerate(('ochre','teal','plum','sand')):
    assert len({s[i]['frame'] for s in snaps})>=6,(w,h,i,snaps)
    assert all(s[i]['art']==f'visitor.{key}.walk' for s in snaps)
    assert max(abs(s[i]['foot']-s[i]['anchor']) for s in snaps)<1
   p.evaluate("document.getElementById('game-menu').open=true")
   before=p.evaluate(SAMPLE);p.wait_for_timeout(250);after=p.evaluate(SAMPLE)
   assert [(s['x'],s['distance'],s['frame']) for s in before]==[(s['x'],s['distance'],s['frame']) for s in after]
   p.evaluate("document.getElementById('game-menu').open=false;museumVisitors.forEach((v,i)=>{v.x=300+i*250;v.target=v.x-100;v.wait=0})")
   p.wait_for_timeout(100);left=p.evaluate(SAMPLE)
   assert all(s['facing']==-1 and s['transform']=='scaleX(-1)' for s in left)
   p.evaluate('museumVisitors.forEach(v=>{v.target=v.x;v.wait=1;v.photo=false})')
   p.wait_for_timeout(90);idle=p.evaluate(SAMPLE)
   assert all(s['art']==f'visitor.{key}' and s['frame']>=4 for s,key in zip(idle,('ochre','teal','plum','sand')))
   assert all(s['facing']==-1 for s in idle)
   p.evaluate('crazyGames.adPending=true')
   before=p.evaluate(SAMPLE);p.wait_for_timeout(200);after=p.evaluate(SAMPLE)
   assert [(s['x'],s['distance'],s['frame']) for s in before]==[(s['x'],s['distance'],s['frame']) for s in after]
   p.evaluate('crazyGames.adPending=false')
   cases.append({'viewport':[w,h],'samples':snaps,'pause':True,'adPause':True,'facingAndIdle':True})
   if w==1280:
    p.evaluate('museumVisitors.forEach((v,i)=>{v.x=200+i*250;v.target=v.x+500;v.wait=0;v.walkDistance=0;v.photo=false})')
    world=p.locator('#museum-gallery-world').bounding_box()
    clip={'x':world['x']+140,'y':world['y']+world['height']-165,'width':1000,'height':165}
    frames=[];timings=[]
    for _ in range(40):
     timings.append(p.evaluate('performance.now()'))
     frames.append(Image.open(BytesIO(p.screenshot(clip=clip))).convert('RGB'));p.wait_for_timeout(50)
    duration=[round(b-a) for a,b in zip(timings,timings[1:])]+[90]
    frames[0].save(OUT/'actual-all-walkers.gif',save_all=True,append_images=frames[1:],duration=duration,loop=0)
   c.close()
  browser.close()
finally:server.shutdown()
assert not errors,errors
(OUT/'browser-validation.json').write_text(json.dumps({'bundleSha256':hashlib.sha256((ROOT/'client/crazygames_build/index.html').read_bytes()).hexdigest(),'cases':cases,'errors':errors},indent=2)+'\n')
print(json.dumps({'viewports':len(cases),'allFourWalkers':True,'errors':errors}))
