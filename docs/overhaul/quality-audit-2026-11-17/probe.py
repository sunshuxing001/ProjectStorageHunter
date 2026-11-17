import importlib.util,json,time,sys,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]
OUT=ROOT/'docs/overhaul/quality-audit-2026-11-17';OUT.mkdir(parents=True,exist_ok=True)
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
  start=time.monotonic();page.goto(URL);page.wait_for_function("progressReady && document.querySelector('#loading-overlay').classList.contains('done')");page.wait_for_load_state('networkidle');page.wait_for_timeout(350)
  return context,page,round(time.monotonic()-start,3)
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
   page.wait_for_timeout(300)
   page.evaluate('window.scrollTo(0,0)')
   results['scenes'].append({'scene':name,**page.evaluate(measure)})
   page.screenshot(path=str(OUT/f'{name}-{w}x{h}.png'))
  ctx.close()
 ctx,page,_=new()
 # Modifier shortcuts must not accidentally buy or pass a locker.
 page.evaluate("tutorialCompleted=true;tutorialDismissed=true;playerCash=100000;startAuctionPhase('mechanic');clearInterval(auctionInterval)")
 before=page.evaluate("({cash:playerCash,screen:document.querySelector('.screen.active').id,closing:auctionClosing})")
 page.keyboard.press('Control+p');page.wait_for_timeout(750)
 results['ctrlP']={'before':before,'after':page.evaluate("({cash:playerCash,screen:document.querySelector('.screen.active').id,closing:auctionClosing})")}
 page.evaluate("document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));startAuctionPhase('mechanic');clearInterval(auctionInterval)")
 before=page.evaluate("({cash:playerCash,bid:currentAuctionBid,buyout:getBuyoutCost()})") if page.evaluate("typeof getBuyoutCost==='function'") else page.evaluate("({cash:playerCash,bid:currentAuctionBid})")
 page.keyboard.press('Meta+b');page.wait_for_timeout(750)
 results['cmdB']={'before':before,'after':page.evaluate("({cash:playerCash,screen:document.querySelector('.screen.active').id,modal:document.querySelector('.modal-mask.active')?.id})")}
 # Registered-cell coverage and memory estimate. This is raw pixel storage, not process RSS.
 results['imageMemory']=page.evaluate("""() => {let bytes=0;const sizes=Object.values(GENERATED_ART);for(const a of sizes)bytes+=a.size[0]*a.size[1]*4;return {assets:sizes.length,rawPixelBytes:bytes,rawPixelMiB:bytes/1024/1024};}""")
 # The same diagnostic path with different event counts reveals input-sample dependence.
 results['scrubSamples']=[]
 for count in (12,60,144):
  page.evaluate("document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));selectedUnitKey='mechanic';currentLockerOutcome='authentic';playerRank=1;workshopToolTier=1;goToWorkshop();selectTool('sponge')")
  state=page.evaluate("""n=>{let accepted=0;for(let i=0;i<n;i++){const x=110+i/(n-1)*280,y=260;if(isPointOnObject(x,y)){scrubAt(x,y,true);accepted++;}}return {events:n,accepted,mudRemoved:1-mudRemaining};}""",count)
  results['scrubSamples'].append(state)
 # Atlas displays need adequate pixels in a scene and consistency with tool labels.
 page.evaluate("selectedUnitKey='collector';currentLockerOutcome='authentic';goToWorkshop()")
 results['toolLabels']=page.locator('.tool-card:not([hidden])').all_inner_texts()
 ctx.close()
 # Real DPR/touch contexts: graphics resampling and atlas text at native sizes.
 ctx,page,_=new(390,844,2,True)
 page.evaluate("tutorialCompleted=true;tutorialBonusClaimed=true;hasSeenOnboarding=true;syncTutorialUI();selectedUnitKey='mechanic';currentLockerOutcome='authentic';goToWorkshop()")
 page.wait_for_timeout(350);page.screenshot(path=str(OUT/'workshop-390x844-dpr2.png'))
 results['mobileDpr2']=page.evaluate("({dpr:devicePixelRatio,wsDpr:WS_DPR,canvasPixels:[cMud.width,cMud.height],rect:cMud.getBoundingClientRect().toJSON()})")
 ctx.close();browser.close()
(OUT/'observations.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in results.items() if k!='scenes'},ensure_ascii=False,indent=2))
print('sceneSnapshots',len(results['scenes']))
