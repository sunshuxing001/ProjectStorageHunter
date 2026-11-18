"""Behavioral checks for the CrazyGames scene overhaul; called by test_crazygames.py."""

def check_counter(page):
    for branch in ('exit','sell','museum'):
        page.evaluate("""() => {
            document.querySelectorAll('.modal-mask,.counter-ledger').forEach(e=>e.classList.remove('active'));
            tutorialCompleted=true;tutorialBonusClaimed=true;totalEpisodesCompleted=3;
            playerCash=10000;playerRank=4;pendingMuseumTickets=0;
            Object.keys(unlockedRelics).forEach(k=>delete unlockedRelics[k]);
            selectedUnitKey='mechanic';currentLockerOutcome='authentic';currentLockerCost=280;episodeEarnings=0;
            goToWorkshop();quickCleanCheat();openAppraisalModal();
        }""")
        cash=page.evaluate('playerCash')
        if branch=='exit':
            page.locator('#btn-counter-exit').click()
            assert page.evaluate(f"playerCash==={cash} && !document.getElementById('modal-appraisal').classList.contains('active') && !unlockedRelics.mechanic")
            continue
        # Aggressive quote costs patience, then a reasonable quote can succeed without a dice roll.
        page.evaluate("document.getElementById('haggle-offer-slider').value=135;submitSliderCounterOffer()")
        assert page.evaluate('buyerPatience===2 && haggleRounds===1 && !haggleAttempted')
        page.evaluate("document.getElementById('haggle-offer-slider').value=105;submitSliderCounterOffer()")
        assert page.evaluate("haggleOutcome==='win' && finalValuation===Math.round(baseAppraisalValuation*1.05) && haggleRounds===2")
        value=page.evaluate('finalValuation')
        page.evaluate(f"chooseRelicDisposition('{branch}')")
        tickets=page.evaluate('pendingMuseumTickets')
        page.evaluate(f"chooseRelicDisposition('{branch}')")
        assert page.evaluate(f"pendingMuseumTickets==={tickets} && playerCash==={cash}")
        assert page.locator('#modal-appraisal.active #modal-tv-recap.active').is_visible()
        # Snapshot/restore the committed ledger before its only cash transaction.
        page.evaluate('saveProgress()')
        page.reload();page.wait_for_function('progressReady')
        page.locator('#btn-resume').click();page.wait_for_function('progressReady')
        assert page.evaluate(f"playerCash==={cash} && pendingMuseumTickets==={tickets}")
        page.evaluate('claimEpisodeAndReturn();claimEpisodeAndReturn();saveProgress()')
        expected=cash+(value if branch=='sell' else 0)
        assert page.evaluate(f"playerCash==={expected} && !document.getElementById('modal-appraisal').classList.contains('active')")
        page.reload();page.wait_for_function('progressReady')
        assert page.evaluate(f'playerCash==={expected}')
    # Replicas on the mistake shelf never add cash or museum artifacts and survive refresh.
    page.evaluate("async()=>{selectedUnitKey='arcade';currentLockerOutcome='counterfeit';await Art.surfaces('arcade');goToWorkshop();await workshopSurfacesPromise;openAppraisalModal();keepOnMistakeShelf();saveProgress()}")
    assert page.evaluate("mistakeShelfRelics.arcade===1 && finalValuation===0 && !unlockedRelics.arcade")
    page.reload();page.wait_for_function('progressReady')
    assert page.evaluate('mistakeShelfRelics.arcade===1')


def check_auction(page):
    page.evaluate("document.querySelectorAll('.modal-mask,.counter-ledger').forEach(e=>e.classList.remove('active'));tutorialCompleted=true;tutorialBonusClaimed=true;totalEpisodesCompleted=3;playerRank=8;playerCash=100000;suspendedEpisode=null")
    budgets=[];props=[]
    for outcome in ('authentic','counterfeit','empty_junk'):
        state=page.evaluate("""outcome => {
            const random=Math.random;Math.random=()=>.5;
            try {
                lockerOutcomes.arcade=outcome;startAuctionPhase('arcade');clearInterval(auctionInterval);
                return {budget:JSON.stringify(botMaxBids),props:document.getElementById('auction-interior-clutter').innerHTML,
                        clue:getTrapClue(outcome,'door','arcade')};
            } finally {Math.random=random;}
        }""",outcome)
        budgets.append(state['budget']);props.append(state['props'])
        assert not any(term in state['clue'].lower() for term in ('fake','counterfeit','empty','reproduction'))
    assert len(set(budgets))==1,'AI budgets must not read hidden authenticity'
    assert len(set(props))==3,'Each outcome must have different physical evidence'
    page.evaluate("lockerOutcomes.arcade='authentic';startAuctionPhase('arcade');clearInterval(auctionInterval);document.activeElement.blur()")
    page.keyboard.press('1')
    assert page.evaluate("highestBidder==='Dennis' && document.getElementById('card-bidder-player').classList.contains('raising')")
    page.evaluate("highestBidder='Duke';window.keyboardBid=currentAuctionBid")
    page.keyboard.press('2')
    assert page.evaluate('currentAuctionBid===keyboardBid+60')
    # A focused input and an open modal must block the same hotkeys.
    page.evaluate("highestBidder='Duke';window.keyboardBid=currentAuctionBid;const probe=document.createElement('input');probe.id='keyboard-probe';document.getElementById('screen-auction').appendChild(probe);probe.focus()")
    page.keyboard.press('Space')
    assert page.evaluate('currentAuctionBid===keyboardBid')
    page.evaluate("document.getElementById('keyboard-probe').remove();document.getElementById('modal-museum').classList.add('active')")
    page.keyboard.press('b')
    assert page.evaluate('currentAuctionBid===keyboardBid')
    page.evaluate("document.getElementById('modal-museum').classList.remove('active');highestBidder='Dennis';currentAuctionBid=Math.max(...Object.values(botMaxBids))+60;syncBotFoldStates(currentAuctionBid+30)")
    page.wait_for_timeout(650)
    assert page.locator('#modal-auction-won.active').is_visible()
    page.evaluate("document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));switchScreen('screen-warehouse')")


def check_phase4(page, built_url):
    # Verify the shipped single-file bundle, not just loose development assets.
    page.goto(built_url);page.wait_for_function('progressReady')
    page.evaluate("document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));tutorialCompleted=true;tutorialBonusClaimed=true;hasSeenOnboarding=true;syncTutorialUI();clearInterval(auctionInterval);switchScreen('screen-warehouse');playerCash=100000;workshopToolTier=2;playerRank=1")
    decoded=page.evaluate("""async () => {
        const keys=Object.keys(REPOSITORIES);
        for(const key of keys){
            const im=new Image();im.src=RELIC_TEXTURE_MAP[key];await im.decode();
            const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
            const ctx=c.getContext('2d');ctx.drawImage(im,0,0);const px=ctx.getImageData(0,0,c.width,c.height).data;
            if(!px.some((v,i)=>i%4===3&&v===0)||!px.some((v,i)=>i%4===3&&v>32))throw Error('Missing alpha: '+key);
        }
        return keys;
    }""")
    assert len(decoded)==24
    kinds=set()
    for key in decoded:
        page.evaluate("""key=>{document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));selectedUnitKey=key;currentLockerOutcome='authentic';goToWorkshop();}""",key)
        page.wait_for_function("workshopSurfacesReady && currentRelicImg && objectAlphaPixels && (restorationProcess.kind==='basic'||restorationProcess.points.length>0)")
        kind=page.evaluate('restorationProcess.kind');kinds.add(kind)
        assert page.evaluate('restorationProcess.points.every(p=>isPointOnObject(p.x,p.y))'),key
        if kind=='fasteners':
            for i in range(page.locator('.process-screw').count()):page.locator('.process-screw').nth(i).click()
        # All progress below passes through the real tool physics; never fill condition grids.
        page.evaluate("""() => {
            selectTool('sponge');
            window.surfacePoints=[];
            for(let y=48;y<457;y+=25)for(let x=48;x<457;x+=25)if(isPointOnObject(x,y))surfacePoints.push([x,y]);
            for(let pass=0;pass<5;pass++)for(const [x,y] of surfacePoints)scrubAt(x,y);
        }""")
        page.wait_for_function('Array.from(mudGrid).every((v,i)=>!validObjectCells[i]||v<.45)')
        page.evaluate("""() => {
            for(const tool of ['wirebrush','polish']){selectTool(tool);for(let pass=0;pass<3;pass++)for(const [x,y] of surfacePoints)scrubAt(x,y);}
        }""")
        if kind in ('kintsugi','precision'):
            assert page.evaluate("lastGrade!=='S'"),key+' must finish its repair'
            tool='kintsugi' if kind=='kintsugi' else 'air'
            page.locator(f'.process-tool[data-tool="{tool}"]').click()
            points=page.evaluate('restorationProcess.points')
            box=page.locator('#canvas-mud').bounding_box()
            for pt in points:
                page.mouse.move(box['x']+pt['x']*box['width']/500,box['y']+pt['y']*box['height']/500)
                page.mouse.down();page.mouse.up()
            if kind=='precision':page.locator('#btn-process-power').click()
        assert page.evaluate('isRestorationProcessComplete()'),(key,kind,page.evaluate('restorationProcess'))
        assert page.evaluate("lastGrade==='S' && scratchDamage===0"),(key,page.evaluate('[mudRemaining,rustRemaining,lusterAchieved,lastGrade,scratchDamage]'))
        page.evaluate('openAppraisalModal()')
        assert page.evaluate("lastAppraisedGrade==='S' && Number.isFinite(finalValuation)"),key
    assert kinds=={'basic','fasteners','kintsugi','precision'}

    # Partial special processes survive refresh; v1 saves lacking new fields and using 8x8 grids recover.
    special=page.evaluate("Object.keys(REPOSITORIES).find(k=>REPOSITORIES[k].restorationProcess==='precision')")
    page.evaluate("""key=>{document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));selectedUnitKey=key;currentLockerOutcome='authentic';goToWorkshop();}""",special)
    page.wait_for_function('restorationProcess.points.length===3')
    page.evaluate("selectTool('air');scrubAt(restorationProcess.points[0].x,restorationProcess.points[0].y);saveProgress()")
    page.reload();page.wait_for_function('progressReady');page.locator('#btn-resume').click()
    page.wait_for_function('restorationProcess.points.length===3')
    assert page.evaluate('restorationProcess.done[0] && !restorationProcess.done[1] && !restorationProcess.powered')
    page.evaluate("""async () => {
        const old=saveProgress();for(const k of ['restorationProcess','featuredRelicKey','mistakeShelfRelics','counterSettlementReady','buyerPatience','haggleRounds','workshopToolTier','currentLockerCost'])delete old[k];
        old.mudGrid=Array(64).fill(.7);old.rustGrid=Array(64).fill(.5);old.polishGrid=Array(64).fill(.2);
        old.mudRemaining=.7;old.rustRemaining=.5;old.lusterAchieved=.2;old.activeTool='obsolete';old.modal=null;
        await restoreProgress(old,true);
    }""")
    assert page.evaluate("workshopToolTier===1 && currentLockerCost===0 && activeTool==='sponge' && mudGrid.length===256 && [...mudGrid,...rustGrid,...polishGrid,mudRemaining,rustRemaining,lusterAchieved].every(Number.isFinite)")
    page.evaluate('playerCash=10000;workshopToolTier=1;upgradeWorkshopTools();upgradeWorkshopTools();upgradeWorkshopTools();upgradeWorkshopTools();upgradeWorkshopTools()')
    assert page.evaluate('workshopToolTier===5 && playerCash===2500 && document.getElementById("btn-upgrade-tools").disabled')
    page.evaluate("playerRank=6;window.normalReserve=getEffectiveStartBid('arcade');playerRank=7")
    assert page.evaluate("getEffectiveStartBid('arcade')===Math.round(normalReserve*.92)")

    # Feature attraction and visitor frames; ticket bubbles spend the existing ledger exactly once.
    page.evaluate("""() => {
        document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));
        WAVE_CONFIGS.forEach(keys=>{unlockedRelics[keys[0]]=true;relicRecords[keys[0]]={grade:'S',stamp:true,bestVal:1500};});
        playerRank=8;pendingMuseumTickets=280;openMuseumScreen();
    }""")
    assert page.locator('.gallery-case').count()==8 and page.locator('.museum-visitor').count()==4
    page.locator('.gallery-case.occupied').first.click()
    assert page.locator('.museum-visitor').count()==8
    feature=page.evaluate('featuredRelicKey');page.evaluate('saveProgress()')
    before=page.locator('.museum-visitor').first.get_attribute('style');page.wait_for_timeout(250)
    assert page.locator('.museum-visitor').first.get_attribute('style')!=before
    # All 4 visitors use 8-frame .walk atlases while moving, advance >=4 frames, pause with menu, and revert to idle/photo atlas when stopped.
    page.evaluate("museumVisitors.slice(0,4).forEach((v,i)=>{v.wait=0;v.photo=false;v.x=150+i*120;v.target=320+i*120;})")
    start_xs=page.evaluate('museumVisitors.slice(0,4).map(v=>v.x)')
    gaits=[[] for _ in range(4)]
    arts=[None]*4
    for _ in range(8):
        snap=page.evaluate('[0,1,2,3].map(i=>{const b=document.querySelector(`[data-visitor="${i}"] .visitor-body`);return {art:b.dataset.art,frame:b.dataset.frame};})')
        for i,s in enumerate(snap):
            gaits[i].append(s['frame'])
            arts[i]=s['art']
        page.wait_for_timeout(180)
    end_xs=page.evaluate('museumVisitors.slice(0,4).map(v=>v.x)')
    for i in range(4):
        assert end_xs[i]>start_xs[i]+20,(i,start_xs[i],end_xs[i])
        assert arts[i]==f'visitor.{["ochre","teal","plum","sand"][i]}.walk',(i,arts[i])
        assert len(set(gaits[i]))>=4,(i,gaits[i])
    page.evaluate("museumVisitors[1].x=museumVisitors[1].target=285;museumVisitors[1].wait=1.6;museumVisitors[1].photo=false")
    page.wait_for_timeout(80)
    assert page.evaluate("(() => {const b=document.querySelector('[data-visitor=\"1\"] .visitor-body'); return b.dataset.art==='visitor.teal' && (b.dataset.frame==='4'||b.dataset.frame==='5');})()")
    page.evaluate("document.getElementById('game-menu').open=true")
    paused=page.evaluate('museumVisitors.map(v=>[v.x,v.walkDistance])')
    page.wait_for_timeout(250)
    assert page.evaluate('museumVisitors.map(v=>[v.x,v.walkDistance])')==paused
    page.evaluate("document.getElementById('game-menu').open=false")
    # Set a visitor at a case to make arrival deterministic without adding any tickets.
    page.evaluate("museumVisitors[0].x=museumVisitors[0].target=95;museumVisitors[0].wait=0")
    page.wait_for_timeout(80)
    assert page.locator('.museum-visitor.photographing').count()>0
    page.wait_for_function("document.querySelector('.visitor-ticket:not([hidden])')",timeout=26000)
    cash=page.evaluate('playerCash');page.locator('.visitor-ticket:not([hidden])').first.click()
    assert page.evaluate(f'playerCash==={cash+280} && pendingMuseumTickets===0')
    page.evaluate('collectMuseumTickets();saveProgress()')
    assert page.evaluate(f'playerCash==={cash+280}')
    page.reload();page.wait_for_function('progressReady')
    assert page.evaluate('featuredRelicKey')==feature
    page.evaluate('openMuseumScreen();sellMuseumRelic(featuredRelicKey)')
    assert page.evaluate('featuredRelicKey===null')
    page.evaluate("switchScreen('screen-warehouse')")
    assert page.evaluate('museumAnimationFrame===null')

    check_phase4_layout(page)


def check_phase4_layout(page):
    special=page.evaluate("Object.keys(REPOSITORIES).find(k=>REPOSITORIES[k].restorationProcess==='precision')")
    page.evaluate("tutorialCompleted=true;tutorialBonusClaimed=true;hasSeenOnboarding=true;unlockedRelics.mechanic=true;syncTutorialUI();document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'))")
    # Every primary path remains scrollable and hittable at all seven mandated sizes.
    for w,h in [(1280,720),(1920,1080),(907,510),(800,450),(390,844),(844,390),(360,540)]:
        page.set_viewport_size({'width':w,'height':h})
        for setup,buttons in [
            ("pendingMuseumTickets=80;openMuseumScreen()",['#btn-museum-exit','#btn-collect-museum-tickets','#museum-catalog-summary']),
            (f"selectedUnitKey='{special}';currentLockerOutcome='authentic';goToWorkshop();selectTool('air');restorationProcess.points.forEach(p=>scrubAt(p.x,p.y))",['.process-tool[data-tool="air"]','#btn-to-appraisal','#btn-process-power']),
        ]:
            page.evaluate(setup);page.wait_for_timeout(100)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,h,setup)
            for selector in buttons:
                el=page.locator(selector);el.scroll_into_view_if_needed()
                assert el.is_visible(),(w,h,selector)
                assert el.evaluate("e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1}"),(w,h,selector,'clipped')
                hit=el.evaluate("e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {ok:hit===e||e.contains(hit),rect:r.toJSON(),hit:hit?.outerHTML.slice(0,600),disabled:e.disabled}}")
                if not hit['ok']:page.screenshot(path='/tmp/phase4-layout-failure.png')
                assert hit['ok'],(w,h,selector,hit)
    check_workshop_metrics(page)
    for lang in ('en','es'):
        page.evaluate(f"setAppLanguage('{lang}');openMuseumScreen()")
        assert not page.locator('#museum-feature-banner').evaluate("e=>/[\\u4e00-\\u9fff]/.test(e.textContent)")


def check_workshop_metrics(page, screenshot_dir=None):
    page.wait_for_function("document.getElementById('loading-overlay').classList.contains('done')")
    if screenshot_dir:
        page.wait_for_timeout(700)
    page.evaluate("document.querySelectorAll('.modal-mask').forEach(e=>e.classList.remove('active'));tutorialCompleted=true;tutorialBonusClaimed=true;hasSeenOnboarding=true;clearInterval(auctionInterval);switchScreen('screen-warehouse');syncTutorialUI()")
    for w,h in [(1280,720),(1920,1080),(907,510),(800,450),(390,844),(844,390),(360,540)]:
        page.set_viewport_size({'width':w,'height':h})
        for lang in ('en','es','zh'):
            page.evaluate("lang=>{setAppLanguage(lang);selectedUnitKey='mechanic';currentLockerOutcome='authentic';goToWorkshop();}",lang)
            page.wait_for_function('currentRelicImg && objectAlphaPixels')
            for polished in (False,True):
                page.evaluate("polished=>{mudRemaining=0;rustRemaining=polished?0:1;lusterAchieved=polished?1:0;scratchDamage=0;updateConditionUI()}",polished)
                check=page.evaluate("""() => {
                    const rect=e=>e.getBoundingClientRect();
                    const overlap=(a,b)=>a.left<b.right-.5&&a.right>b.left+.5&&a.top<b.bottom-.5&&a.bottom>b.top+.5;
                    const panel=rect(document.querySelector('#screen-workshop .condition-meter'));
                    const badge=rect(document.getElementById('badge-grade-char'));
                    const errors=[];
                    for(const row of document.querySelectorAll('#screen-workshop .meter-row')){
                        const label=rect(row.firstElementChild),value=rect(row.lastElementChild);
                        if(overlap(label,value))errors.push('label/value');
                        if(overlap(value,badge)||overlap(label,badge))errors.push('grade overlap');
                        if(value.left<panel.left||value.right>panel.right||value.top<panel.top||value.bottom>panel.bottom)errors.push('clipped value');
                    }
                    if(badge.left<panel.left||badge.right>panel.right||badge.top<panel.top||badge.bottom>panel.bottom)errors.push('clipped grade');
                    if(document.documentElement.scrollWidth>innerWidth)errors.push('page overflow');
                    return errors;
                }""")
                if screenshot_dir and lang=='en' and not polished:
                    page.screenshot(path=str(screenshot_dir/f'metrics-{w}x{h}.png'))
                assert not check,(w,h,lang,polished,check)


def check_generated_art(page, built_url):
    """Exercise the packed raster pipeline and surface persistence through real brushing."""
    page.goto(built_url);page.wait_for_function('progressReady && Art.ready')
    page.evaluate('Art.preload()')
    decoded=page.evaluate("""() => Object.entries(GENERATED_ART).map(([id,a])=>{
        const im=Art.images.get(id),atlas=a.atlas;
        return {id,ok:im?.complete&&im.naturalWidth===a.size[0]&&im.naturalHeight===a.size[1]
            &&(!atlas||(im.naturalWidth%atlas.columns===0&&im.naturalHeight%atlas.rows===0&&atlas.count<=atlas.columns*atlas.rows))};
    })""")
    assert len(decoded)==143 and all(a['ok'] for a in decoded),decoded
    page.set_viewport_size({'width':1280,'height':720})
    page.evaluate("""() => {
        document.querySelectorAll('.modal-mask,.counter-ledger').forEach(e=>e.classList.remove('active'));
        tutorialCompleted=true;tutorialBonusClaimed=true;hasSeenOnboarding=true;syncTutorialUI();
        selectedUnitKey='mechanic';currentLockerOutcome='authentic';workshopToolTier=1;goToWorkshop();
        window.surfaceStats=()=>{
            const pixels=ctxMud.getImageData(0,0,500,500).data;
            let ink=0,left=0,right=0,leaks=0,red=0;
            for(let y=0;y<500;y++)for(let x=0;x<500;x++){
                const i=(y*500+x)*4,a=pixels[i+3];ink+=a;
                if(x<240)left+=a;if(x>260)right+=a;
                if(!objectAlphaPixels[i+3]&&a)leaks++;
                if(a>100&&pixels[i]>245&&pixels[i+1]<10&&pixels[i+2]<10)red++;
            }
            return {ink,left,right,leaks,red};
        };
    }""")
    page.wait_for_function('currentRelicImg && objectAlphaPixels')
    initial=page.evaluate('surfaceStats()')
    assert initial['ink']>100000 and initial['leaks']==0,initial
    point=page.evaluate("""() => {
        const px=ctxMud.getImageData(0,0,500,500).data;
        let best={x:250,y:250,score:0};
        for(let y=100;y<400;y+=10)for(let x=100;x<400;x+=10){
            const i=(y*500+x)*4,score=px[i+3]*(objectAlphaPixels[i+3]===255?1:0);
            if(score>best.score)best={x,y,score};
        }
        return best;
    }""")
    assert point['score']>100
    box=page.locator('#canvas-mud').bounding_box()
    x=box['x']+point['x']/500*box['width'];y=box['y']+point['y']/500*box['height']
    page.evaluate("selectTool('sponge')")
    page.mouse.move(x,y);page.mouse.down()
    for i in range(12):
        page.mouse.move(x+(8 if i%2 else -8),y,steps=3)
        page.wait_for_timeout(70)
    page.mouse.up();page.wait_for_timeout(450)
    cleaned=page.evaluate('surfaceStats()')
    assert cleaned['ink']<initial['ink']*.99 and cleaned['leaks']==0,(initial,cleaned)
    assert page.evaluate('mudRemaining<1 && mudRemaining>0')
    grids=page.evaluate('[...mudGrid]')
    page.evaluate('saveProgress()')
    page.reload();page.wait_for_function('progressReady')
    page.locator('#btn-resume').click();page.wait_for_function('progressReady')
    # surfaceStats was a transient test helper; reconstruct it after reload.
    resumed=page.evaluate("""() => {
        const px=ctxMud.getImageData(0,0,500,500).data;let ink=0,leaks=0;
        for(let i=3;i<px.length;i+=4){ink+=px[i];if(!objectAlphaPixels[i]&&px[i])leaks++;}
        return {ink,leaks,grids:[...mudGrid]};
    }""")
    assert resumed['grids']==grids and resumed['leaks']==0,resumed
    assert abs(resumed['ink']-cleaned['ink'])/cleaned['ink']<.05,(resumed['ink'],cleaned['ink'])
    # An old opaque red bitmap must be discarded, while its progress and cash survive.
    migrated=page.evaluate("""async () => {
        const old=saveProgress();delete old.artRevision;
        const c=document.createElement('canvas');c.width=c.height=250;
        const ctx=c.getContext('2d');ctx.fillStyle='#ff0000';ctx.fillRect(0,0,250,250);
        old.mud=old.rust=c.toDataURL();old.mudGrid=Array.from({length:256},(_,i)=>i%16<8?0:1);
        old.mudRemaining=.5;old.modal=null;
        const cash=playerCash;await restoreProgress(old,true);
        // Previous generated-v3 bitmap saves must also migrate for the revised relic.
        old.artRevision='generated-v3';await restoreProgress(old,true);
        const px=ctxMud.getImageData(0,0,500,500).data;
        let left=0,right=0,leaks=0,red=0;
        for(let y=0;y<500;y++)for(let x=0;x<500;x++){
            const i=(y*500+x)*4,a=px[i+3];if(x<230)left+=a;if(x>270)right+=a;
            if(!objectAlphaPixels[i+3]&&a)leaks++;
            if(a>100&&px[i]>245&&px[i+1]<10&&px[i+2]<10)red++;
        }
        return {left,right,leaks,red,cash:playerCash===cash,grid:[...mudGrid]};
    }""")
    assert migrated['leaks']==0 and migrated['red']==0 and migrated['cash'],migrated
    assert migrated['left']==0 and migrated['right']>100000,migrated
    assert migrated['grid']==[0 if i%16<8 else 1 for i in range(256)]
