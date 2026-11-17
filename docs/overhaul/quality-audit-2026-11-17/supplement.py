from pathlib import Path
import importlib.util,json,time,statistics
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3];OUT=ROOT/'docs/overhaul/quality-audit-2026-11-17'
spec=importlib.util.spec_from_file_location('r',ROOT/'client/tests/test_crazygames.py');reg=importlib.util.module_from_spec(spec);spec.loader.exec_module(reg)
result={'method':'Isolated desktop Chrome, local HTTP, official SDK stub. Throttled transfer is diagnostic and does not emulate CrazyGames CDN compression. CPU throttling is not a physical low-end-device test.'}
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
 ctx=b.new_context(viewport={'width':844,'height':390});ctx.route('https://sdk.crazygames.com/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=reg.SDK));p=ctx.new_page()
 p.goto('http://127.0.0.1:8000/?safe-area-probe');p.wait_for_function('progressReady');p.wait_for_timeout(1600)
 p.evaluate("tutorialCompleted=true;hasSeenOnboarding=true;syncTutorialUI();selectedUnitKey='mechanic';currentLockerOutcome='authentic';goToWorkshop()")
 geometry="""() => Object.fromEntries(['top-nav','btn-to-appraisal','btn-bgm-toggle','btn-groove-toggle','workbench-box'].map(id=>{const r=document.getElementById(id)?.getBoundingClientRect();return [id,r?{x:r.x,y:r.y,width:r.width,height:r.height}:null]}))"""
 before=p.evaluate(geometry)
 p.evaluate("const s=document.documentElement.style;s.setProperty('--safe-area-inset-top','32px');s.setProperty('--safe-area-inset-right','44px');s.setProperty('--safe-area-inset-bottom','24px');s.setProperty('--safe-area-inset-left','44px')")
 p.wait_for_timeout(100);after=p.evaluate(geometry);result['safeArea']={'simulatedInsets':{'top':32,'right':44,'bottom':24,'left':44},'before':before,'after':after,'layoutResponded':before!=after}
 p.screenshot(path=str(OUT/'safe-area-844x390.png'))
 # QA checkpoint annotation is deliberately outside the game UI implementation.
 p.evaluate("""() => {for(const [side,px] of Object.entries({top:32,right:44,bottom:24,left:44})){const e=document.createElement('div');e.setAttribute('style',`position:fixed;${side}:0;${['left','right'].includes(side)?'top:0;bottom:0;width:'+px+'px':'left:0;right:0;height:'+px+'px'};background:#ff003355;pointer-events:none;z-index:999999`);document.body.appendChild(e)}}""")
 p.screenshot(path=str(OUT/'safe-area-overlay-844x390.png'));ctx.close()
 # Boot at a controlled transfer speed, with a cold context and cache disabled.
 ctx=b.new_context(viewport={'width':907,'height':510});ctx.route('https://sdk.crazygames.com/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=reg.SDK));p=ctx.new_page();cdp=ctx.new_cdp_session(p)
 cdp.send('Network.enable');cdp.send('Network.setCacheDisabled',{'cacheDisabled':True});cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':80,'downloadThroughput':10_000_000/8,'uploadThroughput':1_000_000/8,'connectionType':'cellular4g'})
 t=time.monotonic();p.goto('http://127.0.0.1:8000/?throttle10mbps',timeout=90000);p.wait_for_function('progressReady',timeout=90000)
 result['coldBoot10Mbps']={'secondsToProgressReady':round(time.monotonic()-t,3),'latencyMs':80,'downloadMbps':10,**p.evaluate("""() => {const n=performance.getEntriesByType('navigation')[0];return {encodedBodySize:n.encodedBodySize,decodedBodySize:n.decodedBodySize,transferSize:n.transferSize,responseEndMs:n.responseEnd,domContentLoadedMs:n.domContentLoadedEventEnd}}""")}
 cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':0,'downloadThroughput':-1,'uploadThroughput':-1,'connectionType':'ethernet'})
 p.evaluate("tutorialCompleted=true;tutorialBonusClaimed=true;hasSeenOnboarding=true;syncTutorialUI();clearInterval(auctionInterval);selectedUnitKey='mechanic';currentLockerOutcome='authentic';goToWorkshop()")
 cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
 # Drive frame-paced strokes; timer is rAF-based and each frame goes through the pointer handler.
 result['workshopCpu4x']=p.evaluate("""() => new Promise(resolve=>{
 const start=performance.now(),times=[],durations=[];let last=start;
 const rect=cMud.getBoundingClientRect(),mat=document.getElementById('workbench-box');
 const tick=now=>{times.push(now-last);last=now;const t=(now-start)/1000;
 const x=110+(t%1)*280,y=100+Math.floor(t%4)*85;
 const a=performance.now();selectTool(t<1.5?'sponge':t<3?'wirebrush':'polish');scrubAt(x,y);durations.push(performance.now()-a);
 if(now-start<5000)requestAnimationFrame(tick);else{
 times.shift();times.sort((a,b)=>a-b);durations.sort((a,b)=>a-b);
 resolve({frames:times.length,elapsedMs:now-start,meanFrameMs:times.reduce((a,b)=>a+b,0)/times.length,p95FrameMs:times[Math.floor(times.length*.95)],framesOver50ms:times.filter(x=>x>50).length,p95ScrubCallMs:durations[Math.floor(durations.length*.95)]});}}
 requestAnimationFrame(tick);
})""")
 cdp.send('Emulation.setCPUThrottlingRate',{'rate':1});ctx.close();b.close()
(OUT/'supplement.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
