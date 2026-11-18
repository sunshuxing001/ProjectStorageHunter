"""Regression coverage for the 2026-11-18 independent review's concrete defects."""
from pathlib import Path

def check_review_fixes(page, url, out=None):
    page.goto(url);page.wait_for_function('progressReady');page.wait_for_timeout(400)
    initial=page.evaluate("({assets:Art.images.size,bytes:[...Art.images.keys()].reduce((n,k)=>n+GENERATED_ART[k].size[0]*GENERATED_ART[k].size[1]*4,0)})")
    assert initial['assets']<110,initial
    assert not page.evaluate("Art.images.has('relic.euv_wafer.mud')")
    page.evaluate("tutorialCompleted=true;tutorialDismissed=true;syncTutorialUI();clearInterval(auctionInterval)")
    # Price before input is exactly the cash charged, in every locale.
    for lang in ['en','es','zh']:
        page.evaluate("lang=>{document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));playerCash=10000;setAppLanguage(lang);startAuctionPhase('mechanic');clearInterval(auctionInterval)}",lang)
        before=page.evaluate('playerCash');quote=page.evaluate('getBuyoutQuote()')
        assert f'{quote:,}' in page.locator('#btn-bid-buyout').inner_text()
        # A rival's new bid must update both the visible price and the keyboard action.
        page.evaluate('currentAuctionBid+=60;updateAuctionControlsUI()')
        quote=page.evaluate('getBuyoutQuote()')
        assert f'{quote:,}' in page.locator('#btn-bid-buyout').inner_text()
        page.evaluate('playerCash=getBuyoutQuote()-1;updateAuctionControlsUI()')
        assert page.locator('#btn-bid-buyout').is_disabled()
        page.keyboard.press('b');assert page.evaluate('playerCash')==quote-1
        page.evaluate('playerCash=10000;updateAuctionControlsUI()')
        if lang=='es':page.keyboard.press('b')
        else:page.locator('#btn-bid-buyout').click()
        page.wait_for_function("highestBidder==='settled'")
        assert page.evaluate('playerCash')==before-quote
    def workshop(key='mechanic',certified=True):
        page.evaluate("""async ({key,certified})=>{
            document.querySelectorAll('.modal-mask,.counter-ledger').forEach(e=>e.classList.remove('active'));
            clearInterval(auctionInterval);playerRank=1;playerCash=10000;setAppLanguage('en');selectedUnitKey=key;
            currentLockerOutcome='authentic';await Art.surfaces(key);goToWorkshop();await workshopSurfacesPromise;
            quickCleanCheat();stampDiscovered=certified;openAppraisalModal();
        }""",dict(key=key,certified=certified))
        page.wait_for_timeout(350)
    def deal():return page.evaluate('({base:baseAppraisalValuation,amount:finalValuation,patience:buyerPatience,rounds:haggleRounds,buyer:selectedBuyerKey,outcome:haggleOutcome,attempted:haggleAttempted,terms:buyerTerms})')
    # Repair can improve an unnegotiated quote; opening/closing alone cannot reset a negotiation.
    workshop()
    page.evaluate('closeTradingCounter();mudRemaining=.7;rustRemaining=.7;lusterAchieved=0;stampDiscovered=false;openAppraisalModal()')
    dirty_quote=deal()['base']
    page.evaluate('closeTradingCounter();quickCleanCheat();openAppraisalModal()')
    assert deal()['base']>dirty_quote
    workshop()
    assert page.evaluate('crazyGames.playing')
    page.locator('#haggle-offer-slider').fill('135')
    for _ in range(3):page.locator('#btn-buyer-haggle').click()
    failed=deal();assert failed['patience']==0 and failed['amount']==round(failed['base']*.84),failed
    page.locator('#btn-counter-exit').click();page.locator('#btn-to-appraisal').click();assert deal()==failed
    page.evaluate('closeTradingCounter();quickCleanCheat();openAppraisalModal()');assert deal()==failed
    # Closed counter snapshot, refresh -> continue -> reopen, preserves the failed deal.
    page.locator('#btn-counter-exit').click();page.evaluate('saveProgress()');page.reload();page.wait_for_function('progressReady')
    page.locator('#btn-resume').click();page.wait_for_function('progressReady && workshopSurfacesReady')
    page.locator('#btn-to-appraisal').click();assert deal()==failed,(deal(),failed)
    if out:page.screenshot(path=str(Path(out)/'failed-deal-retained.png'))
    # Partial negotiation survives lobby/resume too.
    workshop();page.locator('#haggle-offer-slider').fill('135');page.locator('#btn-buyer-haggle').click();partial=deal()
    page.locator('#btn-counter-exit').click();page.locator('#btn-home').click();page.locator('#btn-resume').click();page.wait_for_function('progressReady')
    page.locator('#btn-to-appraisal').click();assert deal()==partial
    # Each buyer is best in a concrete, visible condition. No random dice rolls.
    buyer_cases=[]
    for key,certified,winner in [('mechanic',False,'pawn'),('water_lilies',True,'gallery'),('mechanic',True,'vip')]:
        workshop(key,certified);terms=page.evaluate('buyerTerms');assert max(terms,key=lambda k:terms[k]['cap'])==winner,terms
        page.locator('#buyer-card-'+winner).click();assert page.locator('#buyer-terms-hint').inner_text()
        page.locator('#haggle-offer-slider').fill(str(terms[winner]['cap']));page.locator('#btn-buyer-haggle').click();accepted=deal()
        assert accepted['outcome']=='win';page.locator('#btn-counter-exit').click();page.locator('#btn-to-appraisal').click();assert deal()==accepted
        page.evaluate('saveProgress()');page.reload();page.wait_for_function('progressReady');page.locator('#btn-resume').click();page.wait_for_function('progressReady')
        assert deal()==accepted,(deal(),accepted)
        page.wait_for_function('crazyGames.playing')
        cash=page.evaluate('playerCash');page.locator('#btn-sell-relic').click();assert not page.evaluate('crazyGames.playing')
        page.locator('.btn-recap-claim').click();page.evaluate('claimEpisodeAndReturn()')
        assert page.evaluate('playerCash')==cash+accepted['amount']+page.evaluate('currentMuseumDividend')
        buyer_cases.append(dict(key=key,certified=certified,winner=winner,amount=accepted['amount']))
    workshop();page.locator('#btn-counter-exit').click()
    # No platform stop solely for browser visibility; local mute still follows visibility.
    page.evaluate("events.length=0;Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
    assert page.evaluate("events.length===0 && audio.isMuted")
    page.evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))")
    assert page.evaluate('events.length===0')
    page.locator('#game-menu summary').click();page.wait_for_function('!crazyGames.playing');page.keyboard.press('Escape');page.wait_for_function('crazyGames.playing')
    clues=page.evaluate("['authentic','counterfeit','empty_junk'].map(getAuctionEvidence)")
    assert len(set(clues))==3 and all('Elena' not in x for x in clues)
    # Actual new object activation decodes only its surfaces and evicts the old ones.
    page.evaluate("selectedUnitKey='euv_wafer';goToWorkshop()")
    page.wait_for_function("workshopSurfacesReady && Art.images.has('relic.euv_wafer.mud')")
    assert not page.evaluate("Art.images.has('relic.mechanic.mud')")
    # Core controls and canvas must coexist on short portrait screens.
    layouts=[]
    for w,h in [(360,540),(390,664),(390,844),(907,510),(844,390)]:
        page.set_viewport_size({'width':w,'height':h})
        page.evaluate("document.getElementById('ws-options').open=false;document.querySelectorAll('.screen').forEach(e=>e.scrollTop=0);window.scrollTo(0,0)")
        page.wait_for_timeout(250)
        if out:page.screenshot(path=str(Path(out)/f'workshop-{w}x{h}.png'))
        nodes=['#canvas-mud','.tool-card[data-tool="sponge"]','.tool-card[data-tool="wirebrush"]','.tool-card[data-tool="polish"]','#btn-to-appraisal']
        bounds={sel:page.locator(sel).bounding_box() for sel in nodes}
        for sel,r in bounds.items():
            assert r and r['x']>=-1 and r['y']>=0 and r['x']+r['width']<=w+1 and r['y']+r['height']<=h+1,(w,h,sel,r)
        for sel in nodes[1:]:
            assert page.locator(sel).evaluate('e=>{let r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}'),(w,h,sel,'covered')
        assert page.locator('#btn-to-appraisal').evaluate('e=>parseFloat(getComputedStyle(e).fontSize)')>=14
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        layouts.append({'viewport':[w,h],'bounds':bounds})
    # Short-screen primary trading decisions remain readable and reachable in all languages.
    page.set_viewport_size({'width':360,'height':540});workshop()
    for lang in ('en','es','zh'):
        page.evaluate('lang=>setAppLanguage(lang)',lang)
        for selector in ('#btn-buyer-haggle','#btn-sell-relic','#btn-keep-museum'):
            button=page.locator(selector);button.scroll_into_view_if_needed()
            assert button.evaluate('e=>{const r=e.getBoundingClientRect();return r.height>=44&&parseFloat(getComputedStyle(e).fontSize)>=14&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}'),(lang,selector)
    return dict(boot=initial,buyers=buyer_cases,layouts=layouts)

if __name__=='__main__':
    import json,threading
    from functools import partial
    from http.server import ThreadingHTTPServer
    from playwright.sync_api import sync_playwright
    import test_crazygames as reg
    out=Path(__file__).resolve().parents[2]/'docs/overhaul/review-fixes-2026-11-18';out.mkdir(parents=True,exist_ok=True)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(reg.QuietHandler,directory=str(reg.ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as pw:
        b=pw.chromium.launch(headless=True,executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');ctx=b.new_context(locale='en-US',viewport={'width':907,'height':510});ctx.route('https://sdk.crazygames.com/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=reg.SDK));p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        result=check_review_fixes(p,f'http://127.0.0.1:{server.server_port}/crazygames_build/index.html',out)
        assert not errors,errors
        (out/'validation.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));b.close()
    server.shutdown()
