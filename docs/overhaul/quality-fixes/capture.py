import importlib.util,json,time,sys,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]
OUT=ROOT/'docs/overhaul/quality-fixes/visuals';OUT.mkdir(parents=True,exist_ok=True)
spec=importlib.util.spec_from_file_location('regression',ROOT/'client/tests/test_crazygames.py');reg=importlib.util.module_from_spec(spec);spec.loader.exec_module(reg)
URL='http://127.0.0.1:8000/?quality-audit=20261117'
results={'bundleSha256':hashlib.sha256((ROOT/'client/crazygames_build/index.html').read_bytes()).hexdigest(),'scenes':[],'errors':[]}
scene_js={
 'workshop':"selectedUnitKey='mechanic';currentLockerOutcome='authentic';goToWorkshop()",
 'unboxing':"selectedUnitKey='mechanic';currentLockerOutcome='authentic';enterUnboxingPhase(true)",
 'counter':"selectedUnitKey='mechanic';currentLockerOutcome='authentic';goToWorkshop();quickCleanCheat();openAppraisalModal()",
 'warehouse':"switchScreen('screen-warehouse');renderWarehouseWave()",
 'museum':"unlockedRelics.mechanic=true;relicRecords.mechanic={grade:'S',bestVal:800,stamp:true};openMuseumScreen()",
 'kintsugi':"selectedUnitKey='water_lilies';currentLockerOutcome='authentic';goToWorkshop();quickCleanCheat();renderRestorationProcess()"
}
measure="""() => {
const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&s.opacity!=='0';};
const describe=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {id:e.id,cls:typeof e.className==='string'?e.className:'',text:(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,95),width:+r.width.toFixed(1),height:+r.height.toFixed(1),top:+r.top.toFixed(1),font:+parseFloat(s.fontSize).toFixed(1),inViewport:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth,disabled:!!e.disabled};};
const buttons=[...document.querySelectorAll('.screen.active button,.modal-mask.active button,#btn-tutorial-skip')].filter(visible).map(describe);
const texts=[...document.querySelectorAll('.screen.active *, .modal-mask.active *')].filter(e=>e.childElementCount===0&&e.textContent.trim()&&visible(e)).map(describe);
return {screen:document.querySelector('.screen.active')?.id,viewport:[innerWidth,innerHeight],scrollWidth:document.documentElement.scrollWidth,buttons,smallText:texts.filter(e=>e.font<12),bodyUserSelect:getComputedStyle(document.body).userSelect,headerHeight:document.querySelector('header')?.getBoundingClientRect().height,canvas:document.querySelector('#canvas-mud')?.getBoundingClientRect().toJSON()};
}"""
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
 def new(w=907,h=510,dpr=1,touch=False,locale='en-US'):
  context=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,has_touch=touch,is_mobile=touch,locale=locale)
  context.route('https://sdk.crazygames.com/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=reg.SDK))
  page=context.new_page();page.on('pageerror',lambda e:results['errors'].append(str(e)))
  start=time.monotonic();page.goto(URL);page.wait_for_function("progressReady && document.querySelector('#loading-overlay').classList.contains('done')");page.wait_for_load_state('networkidle');page.wait_for_timeout(950)
  return context,page,round(time.monotonic()-start,3)
 if '--deposits-check' in sys.argv:
  samples=[]
  for width,height in [(907,510),(390,844)]:
   ctx,page,_=new(width,height,touch=width<500)
   page.evaluate("tutorialCompleted=true;tutorialDismissed=true;tutorialBonusClaimed=true;syncTutorialUI();clearInterval(auctionInterval);workshopToolTier=2")
   for key in ['mechanic','diving','ming_vase']:
    page.evaluate("key=>{selectedUnitKey=key;currentLockerOutcome='authentic';goToWorkshop();selectTool('ultrasonic')}",key)
    page.wait_for_function('currentRelicImg===relicImageCache[RELIC_TEXTURE_MAP[selectedUnitKey]] && objectAlphaPixels')
    page.wait_for_timeout(350)
    canvas=page.locator('#workbench-box');canvas.scroll_into_view_if_needed()
    def stats():
     return page.evaluate("""() => {
      const m=ctxMud.getImageData(0,0,500,500).data,r=ctxRust.getImageData(0,0,500,500).data;
      let ink=0,leaks=0;for(let i=3;i<m.length;i+=4){ink+=m[i]+r[i];if(!objectAlphaPixels[i]&&(m[i]||r[i]))leaks++;}
      return {ink,leaks,revision:getSurfaceArtRevision()};
     }""")
    before=stats();canvas.screenshot(path=str(OUT/f'deposit-{key}-dirty-{width}x{height}.png'))
    b=page.locator('#canvas-mud').bounding_box()
    page.mouse.move(b['x']+b['width']*.16,b['y']+b['height']*.16);page.mouse.down()
    for cycle in range(2):
     for row in range(12):
      page.mouse.move(b['x']+b['width']*(.16 if row%2 else .46),b['y']+b['height']*(.16+.68*row/11),steps=2)
    page.mouse.up();page.wait_for_timeout(400)
    after=stats();assert after['ink']<before['ink']*.95 and after['ink']>before['ink']*.03 and after['leaks']==0,(key,before,after)
    canvas.screenshot(path=str(OUT/f'deposit-{key}-pointer-{width}x{height}.png'))
    page.evaluate('quickCleanCheat();wsParticles=[];wsPointer.inside=false')
    page.wait_for_timeout(350)
    canvas.screenshot(path=str(OUT/f'deposit-{key}-clean-{width}x{height}.png'))
    samples.append({'key':key,'viewport':[width,height],'before':before,'afterRealPointer':after,'cleanScreenshot':'QA checkpoint'})
   ctx.close()
  assert not results['errors'],results['errors']
  (OUT/'deposit-integration.json').write_text(json.dumps({'bundleSha256':results['bundleSha256'],'samples':samples,'errors':results['errors']},indent=2)+'\n')
  print(json.dumps({'realPointerChecks':len(samples),'errors':results['errors']}))
  browser.close();sys.exit(0)
 if '--diagnose-onboarding' in sys.argv:
  ctx,page,_=new(800,450)
  page.evaluate("tutorialCompleted=false;tutorialDismissed=false;startAuctionPhase('mechanic');clearInterval(auctionInterval);auctionUserMovedBeam=false;syncTutorialUI()")
  page.wait_for_timeout(850)
  print(json.dumps(page.evaluate("""() => Object.fromEntries(['#top-nav','#auction-viewport','.bidders-stage','.auction-action-bar','#tutorial-spotlight-tag','#tutorial-hand-pointer','#tutorial-coach-dock'].map(s=>{const e=document.querySelector(s);return [s,{r:e.getBoundingClientRect().toJSON(),text:e.textContent.trim().slice(0,150),style:getComputedStyle(e).display}]}))""")))
  page.screenshot(path=str(OUT/'onboarding-800x450.png'))
  browser.close();sys.exit(0)
 for w,h in [(907,510),(390,844),(360,540),(844,390)]:
  ctx,page,boot=new(w,h,touch=w<500)
  results['scenes'].append({'scene':'fresh','bootLocalSeconds':boot,**page.evaluate(measure)})
  page.screenshot(path=str(OUT/f'fresh-{w}x{h}.png'))
  skip=page.locator('#btn-tutorial-skip')
  if skip.is_visible():
   skip.click();results.setdefault('skip',[]).append({'viewport':[w,h],'dismissed':page.evaluate('tutorialDismissed'),'dockHidden':page.locator('#tutorial-coach-dock').is_hidden()})
  # QA checkpoints below are labelled and do not represent the unassisted first-user journey.
  page.evaluate("document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));tutorialCompleted=true;tutorialBonusClaimed=true;hasSeenOnboarding=true;clearInterval(auctionInterval);playerCash=100000;playerRank=8;syncTutorialUI()")
  for name,js in scene_js.items():
   page.evaluate("document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));"+js)
   page.wait_for_timeout(950)
   page.evaluate('window.scrollTo(0,0)')
   results['scenes'].append({'scene':name,**page.evaluate(measure)})
   page.screenshot(path=str(OUT/f'{name}-{w}x{h}.png'))
  ctx.close()
 browser.close()
(OUT/'observations.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'errors':results['errors'],'snapshots':len(results['scenes'])}))
