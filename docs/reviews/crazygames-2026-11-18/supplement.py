"""Targeted QA state setup followed by real UI to reproduce negotiation reset and pricing."""
import importlib.util,json,threading,time
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3];OUT=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('reg',ROOT/'client/tests/test_crazygames.py');reg=importlib.util.module_from_spec(spec);spec.loader.exec_module(reg)
s=ThreadingHTTPServer(('127.0.0.1',0),partial(reg.QuietHandler,directory=str(ROOT/'client')));threading.Thread(target=s.serve_forever,daemon=True).start();results={}
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');ctx=b.new_context(viewport={'width':907,'height':510},locale='en-US');ctx.route('https://sdk.crazygames.com/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=reg.SDK));p=ctx.new_page();p.goto(f'http://127.0.0.1:{s.server_port}/crazygames_build/index.html');p.wait_for_function('progressReady');p.wait_for_timeout(1000)
 results['buyout']=p.evaluate("({cash:playerCash,currentBid:currentAuctionBid,button:document.querySelector('#btn-bid-buyout').outerHTML,computedPrice:Math.floor(currentAuctionBid*1.75)})")
 p.locator('#btn-bid-buyout').click();p.locator('#btn-enter-won-locker').click()
 results['buyout']['after']=p.evaluate('({cash:playerCash,cost:currentLockerCost})')
 p.evaluate("tutorialCompleted=true;tutorialDismissed=true;syncTutorialUI();clearInterval(auctionInterval);playerRank=1;selectedUnitKey='mechanic';currentLockerOutcome='authentic';goToWorkshop();quickCleanCheat();")
 p.locator('#btn-to-appraisal').click();p.wait_for_timeout(700)
 def state():return p.evaluate('({base:baseAppraisalValuation,value:finalValuation,patience:buyerPatience,rounds:haggleRounds,attempted:haggleAttempted,outcome:haggleOutcome,buyer:selectedBuyerKey,playing:crazyGames.playing,events:events.slice(-8),cash:playerCash})')
 results['counterInitial']=state()
 p.locator('#haggle-offer-slider').fill('135')
 for i in range(3):p.locator('#btn-buyer-haggle').click()
 results['failed']=state();p.screenshot(path=str(OUT/'negotiation-failed.png'))
 p.locator('#btn-counter-exit').click();p.locator('#btn-to-appraisal').click();p.wait_for_timeout(700);results['reopened']=state();p.screenshot(path=str(OUT/'negotiation-reset.png'))
 p.locator('#buyer-card-vip').click();p.locator('#haggle-offer-slider').fill('118');p.locator('#btn-buyer-haggle').click();results['vip118']=state();p.screenshot(path=str(OUT/'negotiation-vip118.png'))
 p.locator('#btn-sell-relic').click();p.wait_for_timeout(400);p.screenshot(path=str(OUT/'settlement.png'));p.locator('.btn-recap-claim').click();p.wait_for_timeout(700);results['claimed']=state();results['claimed']['episodes']=p.evaluate('totalEpisodesCompleted')
 results['processCounts']=p.evaluate("Object.values(REPOSITORIES).reduce((a,r)=>{let k=r.restorationProcess||'basic';a[k]=(a[k]||0)+1;return a},{})")
 results['clueInvariant']=p.evaluate("['authentic','counterfeit','empty_junk'].map(o=>({outcome:o,door:getTrapClue(o,'door','mechanic'),tag:getTrapClue(o,'tag','mechanic')}))")
 # Current scene CPU throttling diagnostic, not hardware benchmark.
 p.evaluate("selectedUnitKey='mechanic';currentLockerOutcome='authentic';goToWorkshop()")
 cdp=ctx.new_cdp_session(p);cdp.send('Emulation.setCPUThrottlingRate',{'rate':4});
 results['frames4xCPU']=p.evaluate("""()=>new Promise(resolve=>{let ts=[],start=performance.now(),last=start;function f(t){ts.push(t-last);last=t;if(t-start<3000)requestAnimationFrame(f);else {ts.sort((a,b)=>a-b);resolve({frames:ts.length,p95:ts[Math.floor(ts.length*.95)],over50:ts.filter(t=>t>50).length})}}requestAnimationFrame(f)})""")
 ctx.close();ctx=b.new_context(viewport={'width':907,'height':510},locale='zh-CN');ctx.route('https://sdk.crazygames.com/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=reg.SDK));p=ctx.new_page();p.goto(f'http://127.0.0.1:{s.server_port}/crazygames_build/index.html');p.wait_for_function('progressReady');results['languageMismatch']=p.evaluate("({browser:navigator.language,sdk:CrazyGames.SDK.user.systemInfo.locale,current:currentLang,loadingTitle:document.querySelector('#loading-title-text').textContent,loadingStatus:document.querySelector('#loading-status-text').textContent})");ctx.close();b.close()
s.shutdown();(OUT/'supplement.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print(json.dumps(results,ensure_ascii=False,indent=2))
