import importlib.util,json
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3];OUT=ROOT/'docs/overhaul/quality-audit-2026-11-17'
spec=importlib.util.spec_from_file_location('reg',ROOT/'client/tests/test_crazygames.py');r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');ctx=b.new_context(viewport={'width':907,'height':510});ctx.route('https://sdk.crazygames.com/**',lambda route:route.fulfill(status=200,content_type='application/javascript',body=r.SDK));p=ctx.new_page();p.goto('http://127.0.0.1:8000/?counter-quality');p.wait_for_function('progressReady');p.wait_for_timeout(1500)
 p.evaluate("tutorialCompleted=true;tutorialBonusClaimed=true;hasSeenOnboarding=true;syncTutorialUI();clearInterval(auctionInterval);selectedUnitKey='mechanic';currentLockerOutcome='authentic';goToWorkshop();quickCleanCheat();openAppraisalModal()")
 p.evaluate("document.getElementById('haggle-offer-slider').value=105;previewSliderOffer(105)")
 p.locator('#btn-slider-offer').click();p.wait_for_timeout(120)
 d=p.evaluate("({buyer:selectedBuyerKey,base:baseAppraisalValuation,actual:finalValuation,actualPercent:Math.round((finalValuation/baseAppraisalValuation-1)*100),button:document.getElementById('btn-buyer-haggle').innerText,quote:document.getElementById('buyer-quote-text').innerText,offerButton:document.getElementById('btn-slider-offer').innerText})")
 p.screenshot(path=str(OUT/'counter-false-premium-907x510.png'));(OUT/'counter-observation.json').write_text(json.dumps(d,indent=2)+'\n');print(json.dumps(d,indent=2));b.close()
