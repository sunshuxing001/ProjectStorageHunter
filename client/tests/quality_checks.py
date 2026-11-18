"""Regressions for the observed quality defects; exercise the shipped bundle."""

def check_quality(page, built_url):
    page.goto(built_url)
    page.wait_for_function('progressReady')
    page.evaluate("""() => {
        document.querySelectorAll('.modal-mask,.counter-ledger').forEach(e=>e.classList.remove('active'));
        tutorialCompleted=true;tutorialDismissed=true;tutorialBonusClaimed=true;hasSeenOnboarding=true;
        syncTutorialUI();playerCash=100000;playerRank=1;workshopToolTier=2;
        startAuctionPhase('mechanic');clearInterval(auctionInterval);document.activeElement.blur();
    }""")
    page.wait_for_timeout(500)
    before=page.evaluate('[playerCash,currentAuctionBid,auctionClosing,document.querySelector(".screen.active").id]')
    for key in ('Control+p','Meta+b','Control+b','Alt+b','Control+1','Meta+2'):
        page.keyboard.press(key)
        assert page.evaluate('[playerCash,currentAuctionBid,auctionClosing,document.querySelector(".screen.active").id]')==before,key
    page.evaluate("document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyB',repeat:true,bubbles:true}))")
    assert page.evaluate('[playerCash,currentAuctionBid,auctionClosing,document.querySelector(".screen.active").id]')==before
    # Menu is operable, pauses gameplay/hotkeys, and dismisses with Escape.
    page.locator('#game-menu summary').click()
    page.wait_for_function('!crazyGames.playing')
    page.keyboard.press('b')
    assert page.evaluate('[playerCash,currentAuctionBid,auctionClosing,document.querySelector(".screen.active").id]')==before
    page.keyboard.press('Escape')
    page.wait_for_function('crazyGames.playing && !document.getElementById("game-menu").open')

    # Feedback, selected buyer, actual amount and locks agree for all locales and outcomes.
    for lang in ('en','es','zh'):
        page.evaluate("""lang=>{
            document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));
            setAppLanguage(lang);selectedUnitKey='mechanic';currentLockerOutcome='authentic';goToWorkshop();
            quickCleanCheat();openAppraisalModal();
        }""",lang)
        for buyer,pct,rank in [('pawn',101,1),('gallery',105,1),('vip',118,1),('vip',130,8),('gallery',135,1)]:
            page.evaluate("""({buyer,pct,rank})=>{
                playerRank=rank;stampDiscovered=true;counterSettlementReady=false;initBuyerHaggleDesk(1031,'A',false);
                selectBuyerOffer(buyer);document.getElementById('haggle-offer-slider').value=pct;
                if(pct===135) {while(!haggleAttempted)submitSliderCounterOffer();}else submitSliderCounterOffer();
            }""",dict(buyer=buyer,pct=pct,rank=rank))
            deal=page.evaluate("""() => ({amount:finalValuation,premium:dealPremium(),name:buyerName(selectedBuyerKey),
                quote:document.getElementById('buyer-quote-text').textContent,action:document.getElementById('btn-buyer-haggle').textContent,
                buyer:selectedBuyerKey,cash:playerCash})""")
            expected=round(1031*(.84 if pct==135 else pct/100))
            assert deal['amount']==expected,(lang,buyer,pct,deal)
            assert deal['name'] in deal['quote'] and deal['premium'] in deal['quote'] and deal['premium'] in deal['action'],deal
            assert f"{expected:,}" in deal['quote'],deal
            page.evaluate("selectBuyerOffer(selectedBuyerKey==='vip'?'gallery':'vip');submitSliderCounterOffer()")
            assert page.evaluate('[selectedBuyerKey,finalValuation,playerCash]')==[buyer,expected,deal['cash']]
        assert page.locator('#btn-slider-offer').count()==0
    # The accepted gallery buyer and amount persist through the existing v1 save path.
    page.evaluate("playerRank=1;initBuyerHaggleDesk(1031,'A',false);selectBuyerOffer('gallery');document.getElementById('haggle-offer-slider').value=105;submitSliderCounterOffer();saveProgress()")
    page.reload();page.wait_for_function('progressReady')
    if page.locator('#btn-resume').is_visible():page.locator('#btn-resume').click()
    page.wait_for_function("document.getElementById('modal-appraisal').classList.contains('active')")
    assert page.evaluate("selectedBuyerKey==='gallery' && finalValuation===1083 && document.getElementById('buyer-quote-text').textContent.includes('+5%')")

    # Same real pointer path at different input sample counts: no frame-count advantage.
    page.set_viewport_size({'width':907,'height':510})
    states=[]
    for count in (12,60,144):
        page.evaluate("""() => {
            document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));
            setAppLanguage('en');selectedUnitKey='mechanic';currentLockerOutcome='authentic';playerRank=1;workshopToolTier=2;
            goToWorkshop();selectTool('ultrasonic');
        }""")
        page.wait_for_function('objectAlphaPixels && currentRelicImg')
        box=page.locator('#canvas-mud').bounding_box()
        def xy(x,y):return (box['x']+x*box['width']/500,box['y']+y*box['height']/500)
        page.mouse.move(*xy(110,260));page.mouse.down()
        page.mouse.move(*xy(390,260),steps=count-1);page.mouse.up()
        states.append(page.evaluate('[...mudGrid,...rustGrid]'))
    sample_difference=max(abs(a-b) for state in states[1:] for a,b in zip(states[0],state))
    assert sample_difference<.005
    assert any(v<.9 for v in states[0]),'Pointer must actually clean the object'

    # SDK safe-area injection moves interactive content within all four boundaries.
    page.set_viewport_size({'width':844,'height':390})
    page.evaluate("""() => {
        for(const [side,value] of Object.entries({top:32,right:44,bottom:24,left:44}))
            document.documentElement.style.setProperty('--safe-area-inset-'+side,value+'px');
    }""")
    page.locator('#btn-to-appraisal').scroll_into_view_if_needed()
    bounds=page.evaluate("""() => ({sound:document.getElementById('btn-bgm-toggle').getBoundingClientRect().toJSON(),
        appraise:document.getElementById('btn-to-appraisal').getBoundingClientRect().toJSON()})""")
    assert bounds['sound']['top']>=32,bounds
    assert bounds['appraise']['left']>=44 and bounds['appraise']['right']<=800 and bounds['appraise']['bottom']<=367,bounds
    page.evaluate("tutorialCompleted=false;tutorialDismissed=false;switchScreen('screen-warehouse');renderWarehouseWave();syncTutorialUI()")
    page.wait_for_timeout(300)
    coach=page.locator('#tutorial-coach-dock').bounding_box()
    assert coach and coach['x']>=44 and coach['x']+coach['width']<=800 and coach['y']>=32 and coach['y']+coach['height']<=366,coach
    page.evaluate("tutorialCompleted=true;tutorialDismissed=true;syncTutorialUI();selectedUnitKey='mechanic';goToWorkshop()")
    page.evaluate("for(const side of ['top','right','bottom','left'])document.documentElement.style.removeProperty('--safe-area-inset-'+side)")

    # Short screens may scroll; primary actions must have full-sized hit areas and be reachable.
    for width,height in [(907,510),(800,450),(844,390),(390,844),(360,540)]:
        page.set_viewport_size({'width':width,'height':height})
        for selector in ('#btn-tool-loupe','#btn-tool-uv','#btn-to-appraisal'):
            node=page.locator(selector);node.scroll_into_view_if_needed();r=node.bounding_box()
            assert r['height']>=40 and r['y']>=0 and r['y']+r['height']<=height+1,(width,height,selector,r)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.set_viewport_size({'width':907,'height':510})
    return {'localizedDealCases':15,'pointerSamples':[12,60,144],'maxCellDifference':sample_difference,
            'safeAreaBounds':bounds,'safeAreaCoach':coach,'touchViewports':[[907,510],[800,450],[844,390],[390,844],[360,540]]}
