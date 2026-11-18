"""Review evidence: isolated SDK stub; QA scenes explicitly distinguished from fresh UI journey."""
import importlib.util,json,time,threading,hashlib
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]; OUT=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('reg',ROOT/'client/tests/test_crazygames.py');reg=importlib.util.module_from_spec(spec);spec.loader.exec_module(reg)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(reg.QuietHandler,directory=str(ROOT/'client')));threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/crazygames_build/index.html'
results={'bundleBytes':(ROOT/'client/crazygames_build/index.html').stat().st_size,'sha256':hashlib.sha256((ROOT/'client/crazygames_build/index.html').read_bytes()).hexdigest(),'scenes':[],'errors':[],'journey':[]}
measure="""() => {const visible=e=>{let r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&s.opacity!=='0'};const describe=e=>{let r=e.getBoundingClientRect(),s=getComputedStyle(e);return {id:e.id,text:(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,120),width:r.width,height:r.height,top:r.top,font:parseFloat(s.fontSize),inViewport:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth,disabled:!!e.disabled}};return {screen:document.querySelector('.screen.active')?.id,viewport:[innerWidth,innerHeight],scrollWidth:document.documentElement.scrollWidth,buttons:[...document.querySelectorAll('.screen.active button,.modal-mask.active button,#btn-tutorial-skip')].filter(visible).map(describe),smallText:[...document.querySelectorAll('.screen.active *, .modal-mask.active *')].filter(e=>e.childElementCount===0&&e.textContent.trim()&&visible(e)).map(describe).filter(e=>e.font<12),canvas:document.querySelector('#canvas-mud')?.getBoundingClientRect().toJSON()}}"""
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
 def new(w,h,slow=False):
  ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,locale='en-US')
  ctx.route('https://sdk.crazygames.com/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=reg.SDK))
  page=ctx.new_page();page.on('pageerror',lambda e:results['errors'].append(str(e)))
  if slow:
   cdp=ctx.new_cdp_session(page);cdp.send('Network.enable');cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':80,'downloadThroughput':1250000,'uploadThroughput':1250000})
  t=time.monotonic();page.goto(url);page.wait_for_function("progressReady && document.querySelector('#loading-overlay').classList.contains('done')");elapsed=time.monotonic()-t;page.wait_for_load_state('networkidle');page.wait_for_timeout(1000);return ctx,page,elapsed
 def snap(page,name):
  page.screenshot(path=str(OUT/f'{name}.png'));results['scenes'].append({'name':name,**page.evaluate(measure)})
 ctx,page,elapsed=new(907,510);results['localBootSeconds']=elapsed;snap(page,'fresh-907x510')
 t=time.monotonic()
 def record(label):
  results['journey'].append({'label':label,'secondsSinceInputStart':round(time.monotonic()-t,2),'text':page.locator('body').inner_text()[-9000:],'state':page.evaluate("({cash:playerCash,screen:document.querySelector('.screen.active')?.id,modal:document.querySelector('.modal-mask.active')?.id})")});print(label,flush=True)
 record('fresh')
 # Real UI path: buyout is a real player choice; no cash, grade or timer changes.
 page.locator('#btn-bid-buyout').click();page.locator('#btn-enter-won-locker').click();record('entered-locker');snap(page,'journey-unboxing')
 for debris in page.locator('.debris-box').all():debris.click()
 page.locator('#btn-enter-workshop').click();record('first-workshop');snap(page,'journey-dirty')
 box=page.locator('#canvas-mud').bounding_box()
 for tool in ['sponge','wirebrush','polish']:
  page.locator(f'.tool-card[data-tool="{tool}"]').click()
  for sweep in range(2):
   for row in range(10):
    xs=list(range(10));xs=xs if row%2==0 else xs[::-1]
    for col in xs:
     page.mouse.move(box['x']+box['width']*(.08+.84*col/9),box['y']+box['height']*(.08+.84*row/9))
     if row==0 and col==0:page.mouse.down()
    page.wait_for_timeout(20)
   page.mouse.up()
  page.wait_for_timeout(400)
 results['cleaning']=page.evaluate('({mud:mudRemaining,rust:rustRemaining,luster:lusterAchieved,grade:lastGrade,integrity:itemIntegrity})') if page.evaluate("typeof itemIntegrity!=='undefined'") else page.evaluate('({mud:mudRemaining,rust:rustRemaining,luster:lusterAchieved,grade:lastGrade})')
 record('after-real-strokes');snap(page,'journey-cleaned')
 page.locator('#btn-to-appraisal').click();record('appraisal');snap(page,'journey-counter')
 results['counterButtons']=page.locator('.modal-mask.active button').evaluate_all('(es)=>es.map(e=>({id:e.id,text:e.innerText,visible:!!e.offsetWidth}))')
 ctx.close()
 scenes={'workshop':"selectedUnitKey='mechanic';currentLockerOutcome='authentic';goToWorkshop()",'unboxing':"selectedUnitKey='mechanic';currentLockerOutcome='authentic';enterUnboxingPhase(true)",'counter':"selectedUnitKey='mechanic';currentLockerOutcome='authentic';goToWorkshop();quickCleanCheat();openAppraisalModal()",'warehouse':"switchScreen('screen-warehouse');renderWarehouseWave()",'museum':"unlockedRelics.mechanic=true;relicRecords.mechanic={grade:'S',bestVal:800,stamp:true};openMuseumScreen()"}
 for w,h in [(390,844),(360,540),(907,510),(1280,720),(844,390)]:
  ctx,page,_=new(w,h);snap(page,f'fresh-{w}x{h}')
  page.locator('#btn-tutorial-skip').click()
  page.evaluate("tutorialCompleted=true;tutorialBonusClaimed=true;hasSeenOnboarding=true;clearInterval(auctionInterval);playerCash=100000;playerRank=8;syncTutorialUI()")
  for name,js in scenes.items():
   page.evaluate("document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));"+js);page.wait_for_timeout(600);snap(page,f'qa-{name}-{w}x{h}')
  results['imageMemory']=page.evaluate("({assets:Object.keys(GENERATED_ART).length,rawRGBABytes:Object.values(GENERATED_ART).reduce((a,v)=>a+v.size[0]*v.size[1]*4,0)})")
  results['progression']=page.evaluate('({districts:WAREHOUSE_THEMES,items:Object.keys(REPOSITORIES).length})')
  ctx.close()
 ctx,page,elapsed=new(907,510,True);results['boot10Mbps80msSeconds']=elapsed;ctx.close();browser.close()
server.shutdown();(OUT/'observations.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print(json.dumps({k:v for k,v in results.items() if k not in ['scenes','journey','progression']},indent=2))
