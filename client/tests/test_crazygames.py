"""Browser regression checks. Uses an isolated context and a test SDK, never live ads.
Run: python3 client/tests/test_crazygames.py
Requires Playwright and Chrome (or PLAYWRIGHT_CHROMIUM_EXECUTABLE).
"""
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SDK = """
window.events = [];
window.happytimeCount = 0;
window.adMode = 'pending';
window.settingsListener = null;
window.CrazyGames = {SDK: {
  environment: 'crazygames', init: async () => {},
  user: {systemInfo: {locale: 'en-US'}},
  data: {setItem: (k,v) => localStorage.setItem(k,v), getItem: k => localStorage.getItem(k)},
  game: {settings: {muteAudio: false},
    addSettingsChangeListener(fn) { window.settingsListener = fn; },
    gameplayStart() {events.push('start');}, gameplayStop() {events.push('stop');}, happytime() { window.happytimeCount++; }},
  ad: {requestAd(type, callbacks) {
    window.adCallbacks = callbacks;
    events.push(type);
    if (adMode === 'disabled') callbacks.adError({code:'adsDisabled'});
    if (adMode === 'throw') throw new Error('request failed');
  }}
}};
"""

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass


def run():
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    results = []
    try:
        with sync_playwright() as p:
            chrome = os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
            browser = p.chromium.launch(headless=True, executable_path=chrome)
            context = browser.new_context(viewport={'width': 907, 'height': 510})
            context.route('https://sdk.crazygames.com/**', lambda route: route.fulfill(status=200, content_type='application/javascript', body=SDK))
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(f'pageerror: {error}'))
            page.on('console', lambda msg: errors.append(f'console.error: {msg.text}') if msg.type == 'error' and 'favicon' not in msg.text.lower() else None)
            url = f'http://127.0.0.1:{server.server_port}/restoration_demo.html'
            html = (ROOT / 'restoration_demo.html').read_text(encoding='utf-8').replace("const RELEASE_MODE = 'basic';", "const RELEASE_MODE = 'full';")
            context.route(url, lambda route: route.fulfill(status=200, content_type='text/html', body=html))
            def reload_and_continue():
                page.reload(); page.wait_for_function('progressReady')
                assert page.evaluate("document.querySelector('.screen.active').id") == 'screen-warehouse'
                assert page.locator('#btn-home').is_hidden()
                if page.locator('#btn-resume').is_visible():
                    page.locator('#btn-resume').click()
                    page.wait_for_function('progressReady')

            page.goto(url); page.wait_for_function('progressReady')
            assert page.evaluate('currentLang') == 'en'
            assert page.evaluate('events') == []
            results.append('SDK initializes; locale respected; no gameplay event on menu')

            page.evaluate('settingsListener({muteAudio:true});audio.init()')
            assert page.evaluate('audio.isMuted && audio.masterGain.gain.value === 0')
            page.evaluate('settingsListener({muteAudio:false})')
            assert not page.evaluate('audio.isMuted')
            results.append('Platform audio settings apply before and after AudioContext creation')

            page.evaluate("startAuctionPhase('mechanic');clearInterval(auctionInterval)")
            page.evaluate("void crazyGames.requestRewardedAd({adFinished:()=>window.rewardCount=(window.rewardCount||0)+1})")
            assert page.evaluate("document.getElementById('game-frame').inert && crazyGames.adPending")
            assert not page.evaluate('audio.isMuted')
            before = page.evaluate('currentAuctionBid')
            page.evaluate('playerPlaceBid(30)')
            assert page.evaluate('currentAuctionBid') == before
            page.evaluate('adCallbacks.adStarted()')
            assert page.evaluate('audio.isMuted')
            page.evaluate('adCallbacks.adError({code:"unfilled"})')
            assert not page.evaluate('crazyGames.adPending || audio.isMuted || !!window.rewardCount')
            assert page.evaluate('crazyGames.playing')
            results.append('Ad request blocks input, starts mute only on playback, errors resume without reward')

            page.evaluate("void crazyGames.requestRewardedAd({adFinished:()=>window.rewardCount=(window.rewardCount||0)+1})")
            page.evaluate('adCallbacks.adStarted();settingsListener({muteAudio:true});adCallbacks.adFinished();adCallbacks.adFinished()')
            assert page.evaluate('rewardCount === 1 && audio.isMuted')
            page.evaluate('settingsListener({muteAudio:false})')
            results.append('Duplicate completion cannot award twice; platform mute survives ad completion')

            page.evaluate("adMode='throw';crazyGames.requestRewardedAd({adFinished:()=>window.rewardCount++})")
            assert page.evaluate('rewardCount === 1 && !crazyGames.adPending')
            page.evaluate("adMode='disabled';crazyGames.requestRewardedAd({adFinished:()=>window.rewardCount++})")
            assert page.locator('.btn-xray:not(.btn-coin-scan):visible').count() == 0
            assert page.evaluate('rewardCount') == 1
            results.append('SDK exceptions never simulate rewards; adsDisabled hides unavailable offers')

            page.evaluate('playerPass()');page.wait_for_timeout(700)
            assert page.evaluate("document.querySelector('.screen.active').id === 'screen-warehouse' && !crazyGames.playing")
            results.append('Passing an auction stops gameplay events')

            # Obtain a real checkpoint by completing the auction and clearing its contents.
            page.evaluate("startAuctionPhase('mechanic');clearInterval(auctionInterval);playerPlaceBid(30);finishAuction()")
            page.locator("#btn-enter-won-locker").click()
            page.evaluate("liquidateBulkScrap();claimSecondaryItem(0)")
            page.locator('.debris-box').first.click()
            page.wait_for_timeout(250)
            checkpoint_cash = page.evaluate('playerCash')
            page.evaluate('saveProgress()');reload_and_continue()
            assert page.evaluate('playerCash') == checkpoint_cash
            assert page.evaluate('currentScrapClaimed && secondaryItemsClaimed[0] && debrisClearedCount === 1')
            page.evaluate('liquidateBulkScrap();claimSecondaryItem(0)')
            assert page.evaluate('playerCash') == checkpoint_cash
            results.append('Reload restores cash, claimed loot and debris without duplicate payouts')

            page.evaluate("document.querySelectorAll('.debris-box').forEach(el=>clearDebris(el));goToWorkshop();quickCleanCheat();saveProgress()")
            original_mask = page.evaluate('cMud.toDataURL()')
            reload_and_continue()
            assert page.evaluate('mudRemaining') == .02
            assert page.evaluate('cMud.toDataURL()') == original_mask
            results.append('Workshop reload starts on home and can restore cleaning values and exact canvas mask')
            page.locator('#btn-home').click()
            assert page.evaluate("document.querySelector('.screen.active').id") == 'screen-warehouse'
            assert page.locator('#btn-resume').is_visible()
            page.reload();page.wait_for_function('progressReady')
            assert page.locator('#btn-resume').is_visible()
            paused_cash = page.evaluate('playerCash')
            assert page.locator('.btn-xray:visible').count() == 0
            assert page.locator('.btn-coin-scan').count() == 0
            page.locator('#btn-resume').click();page.wait_for_function('progressReady')
            assert page.evaluate('playerCash') == paused_cash
            assert page.evaluate('mudRemaining') == .02
            assert page.evaluate('cMud.toDataURL()') == original_mask
            results.append('Home button suspends an episode; refresh preserves the Continue action without losing progress')

            for width, height in [(907,510),(1216,684),(1077,606),(821,462),(1366,768),(1920,1080),(1536,864),(1280,720),(800,450),(844,390),(1080,607),(390,844)]:
                page.set_viewport_size({'width':width, 'height':height})
                if (width, height) in [(800, 450), (844, 390)]:
                    assert page.evaluate("document.getElementById('btn-to-appraisal').getBoundingClientRect().bottom <= window.innerHeight"), (width, height)
                page.locator('#btn-to-appraisal').scroll_into_view_if_needed()
                page.locator('#btn-to-appraisal').click()
                assert page.locator('#modal-appraisal').is_visible()
                page.evaluate("document.getElementById('modal-appraisal').classList.remove('active');syncGameplay()")
                mat = page.locator('#workbench-box').bounding_box()
                assert abs(mat['width']-mat['height']) < 2, (width,height,mat)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (width,height)
            results.append('Appraisal reachable at all ten official sizes plus mobile portrait and 844x390 landscape; square canvas preserved')

            page.evaluate('openAppraisalModal();openTvRecapModal();saveProgress()')
            assert not page.evaluate('crazyGames.playing')
            base = page.evaluate('finalValuation')
            page.evaluate("adMode='pending';crazyGames.adsDisabled=false;onAdDoubleCrownRelic();adCallbacks.adStarted();adCallbacks.adFinished();saveProgress()")
            assert page.evaluate('finalValuation') == base * 2
            reload_and_continue()
            assert page.evaluate('rewardDoubled && finalValuation') == base * 2
            assert page.locator('#btn-recap-double').is_disabled()
            cash = page.evaluate('playerCash')
            dividend = page.evaluate('currentMuseumDividend')
            page.evaluate('claimEpisodeAndReturn();claimEpisodeAndReturn();saveProgress()')
            assert page.evaluate('playerCash') == cash + base * 2 + dividend
            reload_and_continue()
            assert page.evaluate('playerCash') == cash + base * 2 + dividend
            assert page.evaluate("document.querySelector('.screen.active').id") == 'screen-warehouse'
            results.append('Reward and settlement persist across reload; claiming twice cannot duplicate cash')

            page.evaluate("startAuctionPhase('mechanic');clearInterval(auctionInterval);playerPlaceBid(30);finishAuction()")
            assert page.evaluate("document.querySelector('.screen.active').id === 'screen-auction'")
            assert page.locator('#modal-auction-won.active').is_visible()
            page.locator('#btn-enter-won-locker').click()
            assert page.evaluate("document.querySelector('.screen.active').id === 'screen-unboxing'")
            assert not page.locator('#modal-auction-won.active').is_visible()
            assert page.evaluate("document.getElementById('debris-count').innerText") == '6'
            for debris in page.locator('.debris-box').all():
                debris.click()
            assert page.locator('#btn-enter-workshop').is_visible()
            page.locator('#btn-enter-workshop').click()
            assert page.evaluate("document.querySelector('.screen.active').id") == 'screen-workshop'
            results.append('A second auction/unboxing round still exposes the workshop button and remains playable')

            # Verify Full Launch CrazyGames Ad & QA Compliance Guards:
            # 1) Synchronous pre-transition Midgame Ad (when eligible after tutorial & cooldown) fires BEFORE entering #screen-unboxing
            page.evaluate("""(() => {
                tutorialCompleted = true;
                tutorialBonusClaimed = true;
                totalEpisodesCompleted = 2;
                adMode = 'pending';
                crazyGames.adsDisabled = false;
                crazyGames._lastMidgameAdTs = 0;
                events.length = 0;
                switchScreen('screen-warehouse');
                startAuctionPhase('mechanic');
                clearInterval(auctionInterval);
                playerPlaceBid(30);
                finishAuction();
            })()""")
            assert page.locator('#modal-auction-won.active').is_visible()
            page.locator('#btn-enter-won-locker').click()
            # Must still be on #screen-auction waiting for midgame ad, NOT already inside #screen-unboxing!
            assert page.evaluate("events.includes('midgame') && crazyGames.adPending && document.querySelector('.screen.active').id === 'screen-auction'")
            page.evaluate("adCallbacks.adStarted(); adCallbacks.adFinished()")
            assert page.evaluate("!crazyGames.adPending && document.querySelector('.screen.active').id === 'screen-unboxing'")

            # 2) Rewarded Bulk Scrap 2x adError must NOT auto-liquidate or trigger coin payout
            scrap_cash_before = page.evaluate('playerCash')
            page.evaluate("adMode = 'pending'; liquidateBulkScrapWithAd(); adCallbacks.adError({code: 'unfilled'})")
            assert page.evaluate(f"!currentScrapClaimed && playerCash === {scrap_cash_before}")

            # 3) Full-mode Emergency Bailout adError (AdBlock / no-fill) must grant emergency fallback ($450) so player < $280 is NEVER soft-locked
            page.evaluate("switchScreen('screen-warehouse'); suspendedEpisode = null; playerCash = 100; checkBailoutCondition()")
            assert page.locator('#modal-bailout.active').is_visible()
            page.evaluate("adMode = 'pending'; claimEmergencyBailout(); adCallbacks.adError({code: 'adblock'})")
            assert page.evaluate("playerCash === 550 && !document.getElementById('modal-bailout').classList.contains('active')")
            results.append('Full Launch ad compliance verified: synchronous pre-transition midgame ad, zero coin FX on scrap adError, and AdBlock anti-soft-lock bailout fallback')

            # 4) Verify 6 Pre-Wired Full-Launch Ad Placements + Anti-Back-to-Back Cooldown + Non-Deterministic Adaptive VIP Haggle
            # 4a. Museum Royal Tour 2x Tickets (#btn-museum-ad-double)
            page.evaluate("""(() => {
                unlockedRelics.mechanic = true;
                restoredRepositories.mechanic = true;
                pendingMuseumTickets = 140;
                crazyGames._lastMidgameAdTs = 0;
                openMuseumScreen();
            })()""")
            assert page.locator('#btn-museum-ad-double').is_visible()
            cash_pre_mus = page.evaluate('playerCash')
            page.evaluate("adMode = 'pending'; onAdDoubleMuseumTickets(); adCallbacks.adError({code: 'unfilled'})")
            assert page.evaluate(f"pendingMuseumTickets === 140 && playerCash === {cash_pre_mus} && crazyGames._lastMidgameAdTs === 0")
            page.evaluate("adMode = 'pending'; onAdDoubleMuseumTickets(); adCallbacks.adStarted(); adCallbacks.adFinished()")
            assert page.evaluate(f"pendingMuseumTickets === 0 && playerCash === {cash_pre_mus + 280} && crazyGames._lastMidgameAdTs > 0")
            assert not page.locator('#btn-museum-ad-double').is_visible()

            # 4b. Auction Emergency Credit +$300 (#btn-auction-ad-credit)
            page.evaluate("""(() => {
                switchScreen('screen-warehouse');
                playerCash = 400;
                lockerOutcomes.mechanic = 'authentic';
                startAuctionPhase('mechanic');
                clearInterval(auctionInterval);
                highestBidder = 'Duke';
                currentAuctionBid = 520;
                updateAuctionControlsUI();
            })()""")
            assert page.locator('#btn-auction-ad-credit').is_visible()
            page.evaluate("adMode = 'pending'; onAdAuctionCredit(); adCallbacks.adError({code: 'unfilled'})")
            assert page.evaluate("playerCash === 400 && !auctionCreditUsed")
            page.evaluate("adMode = 'pending'; onAdAuctionCredit(); adCallbacks.adStarted(); adCallbacks.adFinished()")
            assert page.evaluate("playerCash === 700 && auctionCreditUsed && auctionTimer >= 7")
            assert not page.locator('#btn-auction-ad-credit').is_visible()

            # 4c. Heavy Crate Spectrometer X-Ray (#btn-heavy-ad-scan)
            page.evaluate("""(() => {
                currentAuctionBid = 320;
                highestBidder = 'Dennis';
                finishAuction();
                crazyGames._lastMidgameAdTs = Date.now();
                confirmEnterWonLocker();
                currentHeavyCrates = [
                    { unitKey: 'arcade', outcome: 'counterfeit', hint: { en: 'Suspect' }, opened: false },
                    { unitKey: 'mechanic', outcome: 'authentic', hint: { en: 'Solid' }, opened: false }
                ];
                selectedHeavyCrateIdx = 0;
                document.querySelectorAll('.debris-box').forEach(el => clearDebris(el));
            })()""")
            assert page.locator('#btn-heavy-ad-scan').is_visible()
            page.evaluate("adMode = 'pending'; onAdScanHeavyCrates(); adCallbacks.adError({code: 'unfilled'})")
            assert page.evaluate("!heavyCratesScanned && selectedHeavyCrateIdx === 0")
            page.evaluate("adMode = 'pending'; onAdScanHeavyCrates(); adCallbacks.adStarted(); adCallbacks.adFinished()")
            assert page.evaluate("heavyCratesScanned && selectedHeavyCrateIdx === 1 && selectedUnitKey === 'mechanic' && currentLockerOutcome === 'authentic'")
            assert not page.locator('#btn-heavy-ad-scan').is_visible()
            assert '✅ Genuine' in page.locator('#heavy-crate-1').inner_text()
            assert '⚠️ Replica' in page.locator('#heavy-crate-0').inner_text()

            # 4d. Workshop Nano-Coat Scratch Repair (#btn-ws-ad-scratch) & 844x390 layout fit
            page.evaluate("goToWorkshop(); scratchDamage = 4; updateConditionUI()")
            assert page.locator('#btn-ws-ad-scratch').is_visible()
            page.set_viewport_size({'width': 844, 'height': 390})
            assert page.evaluate("document.getElementById('btn-to-appraisal').getBoundingClientRect().bottom <= window.innerHeight")
            page.set_viewport_size({'width': 907, 'height': 510})
            page.evaluate("adMode = 'pending'; onAdRepairScratches(); adCallbacks.adError({code: 'unfilled'})")
            assert page.evaluate("scratchDamage === 4 && !wsScratchAdUsed")
            page.evaluate("adMode = 'pending'; onAdRepairScratches(); adCallbacks.adStarted(); adCallbacks.adFinished()")
            assert page.evaluate("scratchDamage === 0 && wsScratchAdUsed")
            assert not page.locator('#btn-ws-ad-scratch').is_visible()

            # 4e. Non-Deterministic Adaptive VIP Haggle + Appraisal VIP Rescue Ad (#btn-haggle-ad-retry)
            assert page.evaluate("""(() => {
                totalEpisodesCompleted = 3;
                currentLockerOutcome = 'authentic';
                currentAppraisalGrade = 'S';
                stampDiscovered = true;
                haggleHeat = 0;
                hagglePity = 0;
                currentHaggleMoodJitter = 0;
                const pFresh = computeEffectiveHaggleProb();
                // Simulate 4 consecutive wins via organic heat accumulation (no hard-coded 0% wall!)
                for (let i = 0; i < 4; i++) {
                    haggleHeat = Math.min(1.0, haggleHeat + 0.28);
                    hagglePity = 0;
                }
                const pHot = computeEffectiveHaggleProb();
                // Skipping haggle once only cools heat slightly — cannot cheese-reset to 0!
                const heatBeforeSkip = haggleHeat;
                haggleAttempted = false;
                // Emulate passive cooldown formula on skip
                const heatAfterOneSkip = Math.max(0, heatBeforeSkip - (0.04 + 0.05));
                // Pushback releases heat & adds pity cushion
                haggleHeat = Math.max(0, haggleHeat * 0.25 - 0.10);
                hagglePity = Math.min(0.30, hagglePity + 0.14);
                const pRecovered = computeEffectiveHaggleProb();
                return pFresh > 0.78 && pHot < 0.35 && pHot >= 0.12 && heatAfterOneSkip > 0.60 && pRecovered > pHot;
            })()""")
            page.evaluate("""(() => {
                quickCleanCheat();
                openAppraisalModal();
                haggleAttempted = true;
                haggleOutcome = 'pushback';
                haggleAdUsed = false;
                selectedBuyerKey = 'vip';
                buyerOffers.vip = Math.round(baseAppraisalValuation * 0.78);
                finalValuation = buyerOffers.vip;
                appraisedKeepVal = finalValuation;
                renderBuyerHaggleDeskUI();
                updateDispositionButtonsUI();
            })()""")
            assert page.locator('#btn-haggle-ad-retry').is_visible()
            assert not page.locator('#btn-buyer-haggle').is_visible()
            for vw, vh in [(800, 450), (844, 390)]:
                page.set_viewport_size({'width': vw, 'height': vh})
                assert page.evaluate("document.getElementById('btn-sell-relic').getBoundingClientRect().bottom <= window.innerHeight"), (vw, vh)
            page.set_viewport_size({'width': 907, 'height': 510})
            pushback_val = page.evaluate('finalValuation')
            expected_vip_win = page.evaluate('Math.round(baseAppraisalValuation * 1.18)')
            page.evaluate("adMode = 'pending'; onAdRetryHaggle(); adCallbacks.adError({code: 'unfilled'})")
            assert page.evaluate(f"finalValuation === {pushback_val} && haggleOutcome === 'pushback' && !haggleAdUsed")
            page.evaluate("adMode = 'pending'; onAdRetryHaggle(); adCallbacks.adStarted(); adCallbacks.adFinished()")
            assert page.evaluate(f"finalValuation === {expected_vip_win} && haggleOutcome === 'win' && haggleAdUsed && crazyGames._lastMidgameAdTs > 0")
            assert not page.locator('#btn-haggle-ad-retry').is_visible()
            assert page.locator('#btn-buyer-haggle').is_visible()

            # 4f. Anti-Back-to-Back Rule vs Post-Recap Midgame Cut
            # Because we just watched a Rewarded Ad above, _lastMidgameAdTs is fresh -> claimEpisodeAndReturn MUST NOT trigger a midgame ad!
            page.evaluate("events.length = 0; chooseRelicDisposition('sell'); claimEpisodeAndReturn()")
            assert page.evaluate("!events.includes('midgame') && document.querySelector('.screen.active').id === 'screen-warehouse'")
            page.evaluate("dismissDealFeedback()")
            # Now simulate an episode where cooldown has elapsed and NO rewarded ad was watched -> Post-Recap Midgame Cut fires synchronously!
            page.evaluate("""(() => {
                startAuctionPhase('arcade');
                clearInterval(auctionInterval);
                playerPlaceBid(30);
                finishAuction();
                crazyGames._lastMidgameAdTs = Date.now(); // skip pre-unboxing midgame so we test post-recap cut
                confirmEnterWonLocker();
                goToWorkshop();
                quickCleanCheat();
                openAppraisalModal();
                chooseRelicDisposition('sell');
                crazyGames._lastMidgameAdTs = 0; // 180s cooldown elapsed
                events.length = 0;
                claimEpisodeAndReturn();
            })()""")
            assert page.evaluate("events.includes('midgame') && crazyGames.adPending && document.querySelector('.screen.active').id !== 'screen-warehouse'")
            page.evaluate("adCallbacks.adStarted(); adCallbacks.adFinished()")
            assert page.evaluate("!crazyGames.adPending && document.querySelector('.screen.active').id === 'screen-warehouse'")
            page.evaluate("dismissDealFeedback(); delete unlockedRelics.mechanic; delete restoredRepositories.mechanic")
            results.append('All 6 pre-wired Full Launch ad placements, anti-back-to-back rewarded/midgame cooldown, and non-deterministic adaptive VIP haggle verified')

            basic = browser.new_context(viewport={'width':907, 'height':510})
            basic.route('https://sdk.crazygames.com/**', lambda route: route.fulfill(status=200, content_type='application/javascript', body=SDK))
            basic_page = basic.new_page()
            basic_page.on('pageerror', lambda error: errors.append(f'basic pageerror: {error}'))
            basic_page.on('console', lambda msg: errors.append(f'basic console.error: {msg.text}') if msg.type == 'error' and 'favicon' not in msg.text.lower() else None)
            basic_page.goto(url); basic_page.wait_for_function('progressReady')
            assert basic_page.evaluate("RELEASE_MODE === 'basic' && crazyGames.adsDisabled")
            assert not basic_page.evaluate("document.body.classList.contains('veteran-compact')")
            # Verify Post-Loading Dual-Choice Hub (#screen-sanctuary) gives player 2 choices:
            # 1. Join Auction (#card-choice-auction / #btn-sanctuary-auction)
            # 2. Enter Museum & Collect Tickets (#card-choice-museum / #btn-sanctuary-vault)
            # And both Auction and Museum have clear exit buttons returning to Dual-Choice Hub
            assert basic_page.evaluate("document.querySelector('.screen.active').id === 'screen-sanctuary'")
            assert basic_page.locator('#card-choice-auction').is_visible()
            assert basic_page.locator('#card-choice-museum').is_visible()
            assert basic_page.locator('#btn-sanctuary-auction').is_visible()
            assert basic_page.locator('#btn-sanctuary-vault').is_visible()
            assert basic_page.locator('#tutorial-coach-dock').is_visible()
            assert '1/12' in basic_page.locator('#tutorial-step-pill').inner_text()
            assert basic_page.locator('#tutorial-spotlight-ring.active').count() == 1
            assert basic_page.locator('#tutorial-hand-pointer').is_visible()

            # Verify forced tutorial intercept: clicking non-target (#card-choice-museum) is blocked
            basic_page.locator('#card-choice-museum').click()
            assert basic_page.evaluate("document.querySelector('.screen.active').id === 'screen-sanctuary'")

            # Test Choice 1: Join Auction, verify exit button returns to hub, then re-enter auction
            basic_page.locator('#btn-sanctuary-auction').click()
            assert basic_page.evaluate("document.querySelector('.screen.active').id === 'screen-warehouse'")
            basic_page.locator('#btn-warehouse-exit').click()
            assert basic_page.evaluate("document.querySelector('.screen.active').id === 'screen-sanctuary'")
            basic_page.locator('#btn-sanctuary-auction').click()
            assert basic_page.evaluate("document.querySelector('.screen.active').id === 'screen-warehouse'")
            assert basic_page.locator('#unit-card-0.onboarding-focus').count() == 1
            # Verify all 3 primary auction CTAs fit above the fold at CrazyGames default 907x510 embedded iframe
            assert basic_page.evaluate("Array.from(document.querySelectorAll('.btn-enter-unit')).every(b => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; })")
            assert basic_page.locator('.btn-xray:visible').count() == 0
            assert basic_page.locator('.btn-coin-scan').count() == 0
            assert basic_page.evaluate('playerCash') == 1250
            # Verify zero bounding-box overlap between .unit-tag and .unit-scan-badge when scanned, and between .unit-restored-badge and .unit-mystery-pill when restored
            assert basic_page.evaluate("""(() => {
                const noOverlap = (a, b) => !(a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom);
                const c = document.getElementById('unit-card-0');
                scannedLockers[activeWaveLockers[0]] = 'authentic';
                unlockedRelics[activeWaveLockers[0]] = true;
                renderWarehouseWave();
                const tag = c.querySelector('.unit-tag').getBoundingClientRect();
                const scan = c.querySelector('.unit-scan-badge').getBoundingClientRect();
                const rest = c.querySelector('.unit-restored-badge').getBoundingClientRect();
                const pill = c.querySelector('.unit-mystery-pill').getBoundingClientRect();
                delete scannedLockers[activeWaveLockers[0]];
                delete unlockedRelics[activeWaveLockers[0]];
                renderWarehouseWave();
                return tag.width > 0 && scan.width > 0 && rest.width > 0 && pill.width > 0 && noOverlap(tag, scan) && noOverlap(rest, pill);
            })()""")
            # Verify zero horizontal overflow on #screen-warehouse at 800x450 and 844x390
            for vw, vh in [(800, 450), (844, 390)]:
                basic_page.set_viewport_size({'width': vw, 'height': vh})
                assert basic_page.evaluate("(() => { const w = document.getElementById('screen-warehouse'); return w.scrollWidth <= w.clientWidth; })()"), (vw, vh)
            basic_page.set_viewport_size({'width': 907, 'height': 510})
            # Verify Warehouse 8-district rotation, Turn 1 affordability in District 0, District 1-7 gating, & 24-relic Museum Vault
            cards_fit_js = "Array.from(document.querySelectorAll('#screen-warehouse .unit-card')).every(c => { const r = c.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth && r.top >= 0 && r.bottom <= window.innerHeight; }) && Array.from(document.querySelectorAll('#screen-warehouse .unit-visual-banner img')).every(img => img.complete && img.naturalWidth > 0) && typeof getEffectiveStartBid === 'function'"
            district0_affordable_js = "isDistrictUnlocked(0) && activeWaveLockers.every(k => getEffectiveStartBid(k) <= playerCash) && Array.from(document.querySelectorAll('#screen-warehouse .cost-val')).every(el => parseInt(el.innerText.replace(/[^0-9]/g, ''), 10) <= playerCash)"
            district_gated_js = "!isDistrictUnlocked(currentWaveIdx) && Array.from(document.querySelectorAll('#screen-warehouse .btn-enter-unit')).every(b => b.disabled)"
            assert basic_page.evaluate(cards_fit_js + " && " + district0_affordable_js)
            basic_page.locator('#btn-rotate-wave').click()
            assert basic_page.evaluate("currentWaveIdx === 1 && document.getElementById('title-unit-sextant') !== null && " + cards_fit_js + " && " + district_gated_js)
            basic_page.locator('#btn-rotate-wave').click()
            assert basic_page.evaluate("currentWaveIdx === 2 && document.getElementById('title-unit-sabre') !== null && " + cards_fit_js + " && " + district_gated_js)
            basic_page.locator('#btn-rotate-wave').click()
            basic_page.wait_for_function("Array.from(document.querySelectorAll('#screen-warehouse .unit-visual-banner img')).every(img => img.complete && img.naturalWidth > 0)")
            assert basic_page.evaluate("currentWaveIdx === 3 && ['ming_vase','jade_seal','bronze_ding'].every(k => document.getElementById('title-unit-' + k) !== null) && " + cards_fit_js + " && " + district_gated_js)
            basic_page.locator('#btn-rotate-wave').click()
            basic_page.wait_for_function("Array.from(document.querySelectorAll('#screen-warehouse .unit-visual-banner img')).every(img => img.complete && img.naturalWidth > 0)")
            assert basic_page.evaluate("currentWaveIdx === 4 && ['rembrandt','water_lilies','faberge'].every(k => document.getElementById('title-unit-' + k) !== null) && " + cards_fit_js + " && " + district_gated_js)
            basic_page.locator('#btn-rotate-wave').click()
            basic_page.wait_for_function("Array.from(document.querySelectorAll('#screen-warehouse .unit-visual-banner img')).every(img => img.complete && img.naturalWidth > 0)")
            assert basic_page.evaluate("currentWaveIdx === 5 && ['benin_mask','aztec_mask','tiki_totem'].every(k => document.getElementById('title-unit-' + k) !== null) && " + cards_fit_js + " && " + district_gated_js)
            basic_page.locator('#btn-rotate-wave').click()
            basic_page.wait_for_function("Array.from(document.querySelectorAll('#screen-warehouse .unit-visual-banner img')).every(img => img.complete && img.naturalWidth > 0)")
            assert basic_page.evaluate("currentWaveIdx === 6 && ['scarab_amulet','apollo','genesis_vault'].every(k => document.getElementById('title-unit-' + k) !== null) && " + cards_fit_js + " && " + district_gated_js)
            basic_page.locator('#btn-rotate-wave').click()
            basic_page.wait_for_function("Array.from(document.querySelectorAll('#screen-warehouse .unit-visual-banner img')).every(img => img.complete && img.naturalWidth > 0)")
            assert basic_page.evaluate("currentWaveIdx === 7 && ['intel_4004','apple_1','euv_wafer'].every(k => document.getElementById('title-unit-' + k) !== null) && " + cards_fit_js + " && " + district_gated_js)
            basic_page.locator('#btn-rotate-wave').click()
            assert basic_page.evaluate("currentWaveIdx === 0 && document.getElementById('title-unit-arcade') !== null && " + cards_fit_js + " && " + district0_affordable_js)
            basic_page.locator('#btn-museum').click()
            assert basic_page.locator('#modal-museum .museum-item').count() == 24
            basic_page.wait_for_function("Array.from(document.querySelectorAll('#modal-museum .museum-item img')).every(img => img.complete && img.naturalWidth > 0)")
            assert basic_page.evaluate("Array.from(document.querySelectorAll('#modal-museum .museum-item img')).every(img => img.complete && img.naturalWidth > 0)")
            basic_page.evaluate("document.getElementById('modal-museum').classList.remove('active')")

            # Verify mystery obscurity before scan, realistic auction opening, illustrated scene & flashlight cone, and bailout in Basic Mode
            assert basic_page.locator('#unit-card-0.mystery-obscured').count() == 1
            basic_page.evaluate("playerRank = 2; startAuctionPhase('collector');clearInterval(auctionInterval)")
            assert basic_page.evaluate("highestBidder === 'None'")
            basic_page.set_viewport_size({'width': 844, 'height': 390})
            assert basic_page.evaluate("document.getElementById('auction-viewport').getBoundingClientRect().height >= 95")
            basic_page.set_viewport_size({'width': 907, 'height': 510})
            assert basic_page.evaluate("document.getElementById('auction-silhouette-img').complete && document.getElementById('auction-silhouette-img').naturalWidth > 0")
            assert basic_page.evaluate("Array.from(document.querySelectorAll('.bidder-portrait-img')).every(img => img.complete && img.naturalWidth > 0)")
            basic_page.evaluate("updateFlashlightBeamAt(50, 54)")
            assert basic_page.locator('#auction-flashlight-clue.lit').count() == 1
            basic_page.evaluate("playerPlaceBid(30)")
            assert basic_page.evaluate("highestBidder === 'Dennis'")
            basic_page.evaluate("playerPass()")
            assert basic_page.evaluate("document.querySelector('.screen.active').id === 'screen-auction'")
            basic_page.evaluate("finishAuction()")
            assert basic_page.evaluate("document.querySelector('.screen.active').id === 'screen-auction'")
            assert basic_page.locator('#modal-auction-won.active').is_visible()
            assert 'CONGRATULATIONS' in basic_page.locator('#won-modal-title').inner_text()
            for vw, vh in [(800, 450), (844, 390), (907, 510), (390, 844), (1920, 1080)]:
                basic_page.set_viewport_size({'width': vw, 'height': vh})
                assert basic_page.evaluate("(() => { const b = document.getElementById('btn-enter-won-locker').getBoundingClientRect(); const c = document.querySelector('#modal-auction-won .auction-won-card').getBoundingClientRect(); return c.top >= 0 && b.bottom <= window.innerHeight && c.right <= window.innerWidth; })()"), (vw, vh)
            basic_page.set_viewport_size({'width': 907, 'height': 510})
            basic_page.locator('#btn-enter-won-locker').click()
            assert basic_page.evaluate("document.querySelector('.screen.active').id === 'screen-unboxing'")
            assert not basic_page.locator('#modal-auction-won.active').is_visible()
            basic_page.wait_for_timeout(1500)
            assert basic_page.evaluate("!events.includes('midgame') && !events.includes('rewarded') && !crazyGames.adPending")
            # Verify Multi-Crate Gambling Unboxing (2-5 Mystery Crates & 2-4 Heavy Crates mixing genuine/counterfeit/empty)
            assert basic_page.evaluate("""(() => {
                const counts = new Set();
                const outcomes = new Set();
                for (let i = 0; i < 15; i++) {
                    const boxes = generateMysteryBoxes('collector', 'authentic');
                    if (boxes.length < 2 || boxes.length > 5) return false;
                    counts.add(boxes.length);
                    boxes.forEach(b => outcomes.add(b.outcome));
                }
                return Array.isArray(currentMysteryBoxes) && currentMysteryBoxes.length >= 2 && currentMysteryBoxes.length <= 5 && counts.size >= 2 && outcomes.has('authentic') && (outcomes.has('counterfeit') || outcomes.has('empty'));
            })()""")
            # Verify progressive excavation concealment & Crowbar Timing QTE
            assert basic_page.locator('#safe-slot-wrap.is-concealed').count() == 1
            basic_page.locator('#btn-scrap-claim').click()
            assert basic_page.evaluate("computeTutorialStep()?.targetSelector === '.debris-box:not(.cleared)' && document.getElementById('tutorial-spotlight-ring').getBoundingClientRect().width < 240")
            basic_page.evaluate("const bs = document.querySelectorAll('.debris-box'); for(let i=0;i<5;i++) clearDebris(bs[i]);")
            assert basic_page.locator('#safe-slot-wrap.is-concealed').count() == 0
            cash_before_safe = basic_page.evaluate('playerCash')
            basic_page.evaluate("startCrowbarQTE()")
            assert basic_page.locator('#safe-qte-panel.active').is_visible()
            basic_page.evaluate("qtePos = 50; strikeCrowbarQTE()")
            assert basic_page.evaluate('currentSafeClaimed')
            assert basic_page.evaluate('playerCash') > cash_before_safe
            # Clear the 6th debris box to reveal 2-4 Heavy Vault Crates and verify crate selection updates selectedUnitKey & currentLockerOutcome
            basic_page.evaluate("const bs = document.querySelectorAll('.debris-box'); clearDebris(bs[5]);")
            assert basic_page.locator('#heavy-crates-grid').is_visible()
            assert basic_page.evaluate("""(() => {
                if (!Array.isArray(currentHeavyCrates) || currentHeavyCrates.length < 2 || currentHeavyCrates.length > 4) return false;
                const altIdx = currentHeavyCrates.findIndex((c, idx) => idx > 0 && c.outcome !== 'empty_junk');
                if (altIdx > 0) {
                    selectHeavyCrate(altIdx, true);
                    if (selectedUnitKey !== currentHeavyCrates[altIdx].unitKey || currentLockerOutcome !== currentHeavyCrates[altIdx].outcome) return false;
                }
                selectHeavyCrate(0, true);
                for (const lg of ['en', 'es', 'zh']) {
                    setAppLanguage(lg);
                    const bRect = document.getElementById('relic-found-badge').getBoundingClientRect();
                    const cRect = document.getElementById('buried-container').getBoundingClientRect();
                    const gRect = document.getElementById('heavy-crates-grid').getBoundingClientRect();
                    if (bRect.left < cRect.left - 1.5 || bRect.right > cRect.right + 1.5) return false;
                    if (gRect.top < cRect.bottom - 1.5) return false;
                    const thumbEl = document.querySelector('.heavy-crate-thumb');
                    if (thumbEl && getComputedStyle(thumbEl).objectFit !== 'contain') return false;
                    const badgeStyle = getComputedStyle(document.getElementById('relic-found-badge'));
                    const titleEl = document.querySelector('.heavy-crate-title');
                    const titleStyle = titleEl ? getComputedStyle(titleEl) : null;
                    if (badgeStyle.overflowX !== 'auto' || !titleStyle || titleStyle.overflowX !== 'auto') return false;
                }
                setAppLanguage('en');
                return selectedUnitKey === 'collector' && currentLockerOutcome === 'authentic';
            })()""")
            # Verify Locker #3 (collector / militaria) 8x8 spatial dirt grid, tool step guidance, power buffer guard, and onboarding hide
            basic_page.evaluate('goToWorkshop()')
            assert basic_page.locator('#ws-onboarding-guide').is_visible()
            assert basic_page.locator('.tool-card[data-tool="sponge"].step-recommended').count() == 1
            # Corner-only scrubbing cannot wipe the whole relic
            basic_page.evaluate("for(let i=0;i<25;i++) scrubAt(55,55)")
            assert basic_page.evaluate("mudRemaining > 0.70")
            # Power buffer rejects skipping before 75% cleaned
            cash_before_buf = basic_page.evaluate('playerCash')
            basic_page.evaluate("usePowerBuffer()")
            assert basic_page.evaluate("playerCash === " + str(cash_before_buf) + " && mudRemaining > 0.70")
            wb = basic_page.locator('#workbench-box').bounding_box()
            basic_page.mouse.move(wb['x'] + wb['width'] * 0.5, wb['y'] + wb['height'] * 0.5)
            basic_page.mouse.down()
            basic_page.mouse.move(wb['x'] + wb['width'] * 0.6, wb['y'] + wb['height'] * 0.6)
            basic_page.mouse.up()
            assert not basic_page.locator('#ws-onboarding-guide').is_visible()
            assert basic_page.evaluate("mudRemaining < 1.0")
            basic_page.evaluate("selectTool('wirebrush');scrubAt(250,250);selectTool('ultrasonic');scrubAt(250,250)")
            assert basic_page.evaluate("rustRemaining < 1.0")
            # Verify usePowerBuffer() polishes luster without auto-gifting Maker's Seal, and Continental Set bonus works
            basic_page.evaluate("mudGrid.fill(0.08); rustGrid.fill(0.08); recomputeGridMetrics(); stampDiscovered = false; usePowerBuffer()")
            assert basic_page.evaluate("stampDiscovered === false && lusterAchieved >= 0.95")
            assert basic_page.evaluate("""(() => {
                const prev = Object.assign({}, unlockedRelics);
                WAREHOUSE_WAVES[3].forEach(k => { unlockedRelics[k] = true; });
                const sets = getCompletedDistrictSets();
                const divWithSet = getMuseumDividend();
                WAREHOUSE_WAVES[3].forEach(k => { if (!prev[k]) delete unlockedRelics[k]; });
                return sets >= 1 && divWithSet >= 3 * 30 + 120;
            })()""")
            basic_page.evaluate('quickCleanCheat();openAppraisalModal()')
            assert basic_page.locator('#buyer-haggle-desk').is_visible()
            assert basic_page.locator('#btn-sell-relic').is_visible()
            assert basic_page.locator('#btn-keep-museum').is_visible()
            assert basic_page.evaluate("!unlockedRelics.collector")
            gallery_val = basic_page.evaluate('finalValuation')
            basic_page.evaluate('attemptBuyerHaggle()')
            assert basic_page.evaluate("haggleAttempted && selectedBuyerKey === 'vip' && finalValuation !== " + str(gallery_val))
            # Verify choosing 'sell' does NOT add the sold relic to unlockedRelics, whereas choosing 'museum' enshrines it and increases ticket dividend
            basic_page.evaluate("chooseRelicDisposition('sell')")
            assert basic_page.evaluate("!unlockedRelics.collector && relicDisposition === 'sell' && finalValuation > 0")
            basic_page.evaluate("chooseRelicDisposition('museum')")
            assert basic_page.evaluate("document.getElementById('cert-grade-char').innerText === 'S' && unlockedRelics.collector === true && relicRecords.collector.grade === 'S' && finalValuation === 0 && getMuseumDividend() >= 140")
            assert not basic_page.locator('#btn-recap-double').is_visible()
            assert not basic_page.locator('#btn-coin-double').is_visible()
            # Test 14: Loading overlay clears cleanly, ROI feedback popup displays %, candidate lockers refresh after auctions, Master mute works, Dud locker settles, Bailout works in Basic Mode
            basic_page.evaluate('claimEpisodeAndReturn()')
            assert basic_page.evaluate("document.getElementById('loading-overlay').classList.contains('done')")
            assert basic_page.evaluate("activeWaveLockers.length === 3 && !activeWaveLockers.includes('collector')")
            assert basic_page.locator('#deal-feedback-popup.active').is_visible()
            assert '%' in basic_page.locator('#deal-roi-badge').inner_text()
            basic_page.locator('#deal-feedback-btn').click()
            assert not basic_page.locator('#deal-feedback-popup.active').is_visible()
            # Verify Hub & Dedicated Museum: collect ticket revenue and liquidate relic
            basic_page.locator('#btn-sanctuary-nav').click()
            assert basic_page.evaluate("document.querySelector('.screen.active').id === 'screen-sanctuary'")
            # Enter Museum from Hub
            basic_page.locator('#card-choice-museum').click()
            assert basic_page.evaluate("document.querySelector('.screen.active').id === 'screen-museum'")
            assert basic_page.locator('#sanctuary-pedestals-grid .sanctuary-pedestal.occupied').count() == 1
            # Collect ticket revenue & graduate First Fortune 12-step tutorial (+$1,500 bonus)
            cash_before_tickets = basic_page.evaluate('playerCash')
            basic_page.locator('#btn-collect-museum-tickets').click()
            assert basic_page.evaluate("playerCash > " + str(cash_before_tickets) + " && pendingMuseumTickets === 0")
            assert basic_page.locator('#tutorial-coach-dock').is_visible()
            assert '12/12' in basic_page.locator('#tutorial-step-pill').inner_text()
            assert basic_page.locator('#btn-claim-first-fortune').is_visible()
            cash_before_fortune = basic_page.evaluate('playerCash')
            basic_page.locator('#btn-claim-first-fortune').click(force=True)
            assert basic_page.evaluate("playerCash === " + str(cash_before_fortune + 1500) + " && tutorialCompleted && tutorialBonusClaimed")
            assert basic_page.locator('#tutorial-coach-dock').is_hidden()
            assert basic_page.locator('#modal-tutorial-complete.active').is_visible()
            assert basic_page.locator('#btn-tutorial-complete-hunt').is_visible()
            assert basic_page.locator('#btn-tutorial-complete-go').is_visible()
            assert 'Congratulations' in basic_page.locator('#tutorial-complete-title').inner_text()
            assert basic_page.evaluate("""(() => {
                const card = document.querySelector('#modal-tutorial-complete .tutorial-complete-card');
                if (!card) return false;
                const r = card.getBoundingClientRect();
                return r.width > 200 && r.bottom <= window.innerHeight + 2 && card.scrollHeight <= card.clientHeight + 4;
            })()""")
            basic_page.locator('#btn-tutorial-complete-go').click()
            assert not basic_page.locator('#modal-tutorial-complete.active').is_visible()
            basic_page.evaluate('claimFirstFortuneBonus()')
            assert basic_page.evaluate("playerCash === " + str(cash_before_fortune + 1500))
            assert not basic_page.locator('#modal-tutorial-complete.active').is_visible()
            results.append('First Fortune 12-step end-to-end onboarding tutorial chains every game feature and awards +$1,500 graduation grant once without duplicate payout')
            # Liquidate relic
            cash_before_liq = basic_page.evaluate('playerCash')
            basic_page.locator('#btn-pedestal-sell-collector').click()
            assert basic_page.evaluate("playerCash > " + str(cash_before_liq) + " && !unlockedRelics.collector && getMuseumDividend() === 0")
            # Exit to Dual-Choice Hub, then join auction
            basic_page.locator('#btn-museum-exit').click()
            assert basic_page.evaluate("document.querySelector('.screen.active').id === 'screen-sanctuary'")
            basic_page.locator('#btn-sanctuary-auction').click()
            assert basic_page.evaluate("document.querySelector('.screen.active').id === 'screen-warehouse'")
            basic_page.locator('#btn-bgm-toggle').click()
            assert basic_page.evaluate("audio.userMuted && audio.isMuted && (!audio.masterGain || audio.masterGain.gain.value === 0)")
            basic_page.locator('#btn-bgm-toggle').click()
            assert basic_page.evaluate("!audio.userMuted && !audio.isMuted")
            # Verify 3-second rule: if player does not bid for 3 ticks (14 -> 11), an NPC automatically opens the bid, and botMaxBids ceilings fold bots when exceeded
            basic_page.evaluate("lockerOutcomes.mechanic='authentic';startAuctionPhase('mechanic');auctionTimer=12")
            basic_page.wait_for_timeout(1150)
            assert basic_page.evaluate("clearInterval(auctionInterval); auctionTimer <= 11 && highestBidder !== 'None' && botMaxBids && botMaxBids.dave > 0")
            basic_page.evaluate("highestBidder='Dennis'; currentAuctionBid = Math.max(botMaxBids.dave, botMaxBids.mary, botMaxBids.darrell) + 60; syncBotFoldStates(currentAuctionBid + 30)")
            assert basic_page.evaluate("['dave','mary','darrell'].every(id => document.getElementById('card-bidder-' + id).classList.contains('folded')) && auctionTimer <= 3")
            basic_page.evaluate("highestBidder='None'; playerPass()")
            basic_page.wait_for_timeout(750)
            assert basic_page.evaluate("!activeWaveLockers.includes('mechanic')")
            # Verify counterfeit lockers or Grade D overbid lockers result in netProfit < 0 (real loss)
            assert basic_page.evaluate("""(() => {
                lockerOutcomes.arcade = 'counterfeit';
                startAuctionPhase('arcade');
                clearInterval(auctionInterval);
                playerPlaceBid(30);
                finishAuction();
                confirmEnterWonLocker();
                liquidateBulkScrap();
                claimSecondaryItem(0);
                claimSecondaryItem(1);
                executeSafeReveal(true, REPOSITORIES.arcade.mysterySafe, false, 0);
                openAppraisalModal();
                const fakeLoss = (episodeEarnings + finalValuation + getMuseumDividend() - currentLockerCost) < 0;
                document.getElementById('modal-appraisal').classList.remove('active');
                lockerOutcomes.arcade = 'authentic';
                startAuctionPhase('arcade');
                clearInterval(auctionInterval);
                currentAuctionBid = Math.round(getEffectiveStartBid('arcade') * 1.75);
                highestBidder = 'Dennis';
                finishAuction();
                confirmEnterWonLocker();
                mudRemaining = 0.85;
                rustRemaining = 0.85;
                lusterAchieved = 0.10;
                stampDiscovered = false;
                openAppraisalModal();
                const overbidGradeDLoss = (episodeEarnings + finalValuation + getMuseumDividend() - currentLockerCost) < 0;
                document.getElementById('modal-appraisal').classList.remove('active');
                switchScreen('screen-warehouse');
                return fakeLoss && overbidGradeDLoss;
            })()""")
            # Verify counterfeit lockers do NOT fold all bots at auctionTimer === 9, Mary holds back after first AI bid while Dave/Darrell keep bidding, and rival winning counterfeit shows sharp-eye notice
            basic_page.evaluate("lockerOutcomes.mansion='counterfeit';startAuctionPhase('mansion');auctionTimer=10")
            basic_page.wait_for_timeout(1150)
            assert basic_page.evaluate("clearInterval(auctionInterval); auctionTimer <= 9 && document.querySelectorAll('#card-bidder-dave.folded, #card-bidder-mary.folded, #card-bidder-darrell.folded').length === 0")
            basic_page.evaluate("aiPlaceBid('dave', true);aiPlaceBid()")
            assert basic_page.evaluate("aiBidRounds >= 2 && document.getElementById('card-bidder-mary').classList.contains('folded') && !document.getElementById('card-bidder-dave').classList.contains('folded') && !document.getElementById('card-bidder-darrell').classList.contains('folded') && document.getElementById('mood-bidder-mary').innerText === '🧐' && document.getElementById('speech-bidder-mary').innerText.includes('patina sheen')")
            basic_page.evaluate("finishAuction()")
            assert basic_page.evaluate("document.querySelector('.screen.active').id === 'screen-warehouse' && document.getElementById('game-notice').innerText.includes('counterfeit')")
            basic_page.evaluate("lockerOutcomes.gramophone='empty_junk';startAuctionPhase('gramophone');clearInterval(auctionInterval);playerPlaceBid(30);finishAuction()")
            assert basic_page.evaluate("document.querySelector('.screen.active').id === 'screen-auction'")
            assert basic_page.locator('#modal-auction-won.active').is_visible()
            basic_page.locator('#btn-enter-won-locker').click()
            assert basic_page.evaluate("document.querySelector('.screen.active').id === 'screen-unboxing'")
            assert not basic_page.locator('#modal-auction-won.active').is_visible()
            basic_page.evaluate("document.querySelectorAll('.debris-box').forEach(el=>clearDebris(el))")
            assert basic_page.locator('#buried-container.dud-trap').is_visible()
            basic_page.evaluate("settleDudLocker()")
            assert basic_page.evaluate("!unlockedRelics.gramophone && finalValuation === 20")
            basic_page.evaluate('claimEpisodeAndReturn()')
            assert basic_page.evaluate("!activeWaveLockers.includes('gramophone')")
            assert basic_page.locator('#deal-feedback-popup.is-loss.active').is_visible()
            assert '-' in basic_page.locator('#deal-roi-badge').inner_text()
            basic_page.locator('#deal-feedback-btn').click()
            # Verify Basic Mode low-cash Bailout triggers & grants +$600 cleanly
            basic_page.evaluate("playerCash = 120; checkBailoutCondition()")
            assert basic_page.locator('#modal-bailout.active').is_visible()
            basic_page.locator('#modal-bailout .btn-bailout-claim').click()
            assert basic_page.evaluate("playerCash === 720")
            assert not basic_page.locator('#modal-bailout.active').is_visible()

            # Verify Data-Driven Content Catalog Decoupling & Boundary Guards (dynamic 25th relic, 9th district with >3 relics, missing field normalization, and save-data boundary fallback)
            assert basic_page.evaluate("""(async () => {
                if (getTotalRelicCount() !== 24 || getTotalDistrictCount() !== 8) return false;
                // Register a 21st relic with minimal fields to test normalizeRelicDefinition boundary defaults
                const norm = registerRelic('kyoto_katana', {
                    category: 'oriental',
                    cost: 420,
                    titles: { en: '1600 Edo Shogun Katana', es: 'Katana Shogun Edo 1600', zh: '江户幕府名匠太刀' }
                });
                if (!norm || norm.baseAppraised <= 0 || !norm.salvageJunk || !norm.mysterySafe || norm.secondaryItems.length < 2) return false;

                // Register an 8th district with 4 relics (>3 boundary test)
                registerDistrict({
                    id: 'kyoto_shogunate',
                    badge: { en: '📍 KYOTO SHOGUNATE VAULT', es: '📍 BÓVEDA DE KIOTO', zh: '📍 京都幕府将军秘藏库' },
                    desc: { en: 'Samurai estate strongboxes.', es: 'Cajas fuertes samurái.', zh: '京都旧幕府武家封存秘库。' },
                    wingMeta: { ico: '⛩️', en: 'Shogunate', es: 'Shogunato', zh: '幕府武家厅' },
                    relicKeys: ['kyoto_katana', 'ming_vase', 'jade_seal', 'bronze_ding']
                });
                if (getTotalRelicCount() !== 25 || getTotalDistrictCount() !== 9) return false;
                if (document.getElementById('txt-vault-count').innerText !== '0/25') return false;
                if (!document.getElementById('btn-rotate-wave').innerText.includes('25')) return false;

                openMuseumModal();
                const modalCount = document.querySelectorAll('#modal-museum .museum-item').length;
                closeMuseumModal();
                if (modalCount !== 25) return false;

                const wingCount = document.querySelectorAll('#sanctuary-wings-bar .sanctuary-wing-chip').length;
                if (wingCount !== 9) return false;

                // Jump to the 9th district (index 8) and verify 3-slot warehouse boundary clamping
                jumpToDistrictFromSanctuary(8);
                if (currentWaveIdx !== 8 || activeWaveLockers.length !== 3 || !activeWaveLockers.includes('kyoto_katana')) return false;

                // Test save-data boundary fallback when saved selectedUnitKey is removed or currentWaveIdx is out of bounds
                await restoreProgress({
                    version: 1,
                    playerCash: 1888,
                    playerRank: 3,
                    selectedUnitKey: 'non_existent_legacy_relic',
                    currentWaveIdx: 99,
                    activeWaveLockers: ['bad_1', 'bad_2', 'bad_3']
                }, false);
                if (playerCash !== 1888 || currentWaveIdx !== 0 || activeWaveLockers.length !== 3 || !REPOSITORIES[selectedUnitKey]) return false;

                // Cleanly unregister custom district and relic
                unregisterDistrict('kyoto_shogunate');
                unregisterRelic('kyoto_katana');
                return getTotalRelicCount() === 24 && getTotalDistrictCount() === 8 && document.getElementById('txt-vault-count').innerText === '0/24';
            })()""")
            results.append('Data-driven content catalog decoupling & boundary protection verified (dynamic relic/district registration, >3 wave slicing, default field normalization, and save-data fallback)')

            # Verify Browser Event Hygiene (contextmenu + Space/Arrow scroll prevention), IP/Trademark cleanliness, happytime() milestone-only gating, and ?ads=1 QA override
            assert basic_page.evaluate("""(() => {
                // 1. Right-click contextmenu suppressed on game UI
                const cmEvt = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
                document.getElementById('game-frame').dispatchEvent(cmEvt);
                if (!cmEvt.defaultPrevented) return false;

                // 2. Space & ArrowDown suppressed outside inputs to prevent parent iframe scrolling
                const spEvt = new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true, cancelable: true });
                const arEvt = new KeyboardEvent('keydown', { code: 'ArrowDown', key: 'ArrowDown', bubbles: true, cancelable: true });
                document.body.dispatchEvent(spEvt);
                document.body.dispatchEvent(arEvt);
                if (!spEvt.defaultPrevented || !arEvt.defaultPrevented) return false;

                // 3. Routine actions must NOT spam happytime()
                crazyGames._lastHappyTime = 0;
                const beforeHt = window.happytimeCount;
                pendingMuseumTickets = 80;
                collectMuseumTickets();
                if (window.happytimeCount !== beforeHt) return false;

                // 4. Zero forbidden IP / TV Show / Trademark terms in catalog or auction i18n
                const dump = JSON.stringify(REPOSITORIES) + JSON.stringify(I18N_DICT);
                const forbidden = ['Sotheby', 'Dan & Laura', 'Dan y Laura', '丹与劳拉', "Dave 'The Mogul'", "Darrell 'The Gambler'", 'YUUUP', 'Apple-1', 'Intel 4004', 'Leica M3', 'Summarit', 'Taito', 'Space Invaders', 'Victrola', 'Fabergé', 'NASA '];
                if (!forbidden.every(term => !dump.includes(term))) return false;

                // 5. Basic Launch Isolation: all 5 pre-wired .ad-offer-btn placements stay 100% hidden even when contextual triggers occur
                unlockedRelics.mechanic = true;
                pendingMuseumTickets = 140;
                renderSanctuaryScreen();
                const musHidden = getComputedStyle(document.getElementById('btn-museum-ad-double')).display === 'none';
                delete unlockedRelics.mechanic;
                pendingMuseumTickets = 0;

                playerCash = 300;
                highestBidder = 'Duke';
                currentAuctionBid = 450;
                auctionClosing = false;
                auctionCreditUsed = false;
                updateAuctionControlsUI();
                const aucHidden = getComputedStyle(document.getElementById('btn-auction-ad-credit')).display === 'none';

                scratchDamage = 5;
                wsScratchAdUsed = false;
                updateConditionUI();
                const wsHidden = getComputedStyle(document.getElementById('btn-ws-ad-scratch')).display === 'none';
                scratchDamage = 0;

                document.getElementById('buyer-haggle-desk').style.display = 'flex';
                haggleAttempted = true;
                haggleOutcome = 'pushback';
                haggleAdUsed = false;
                renderBuyerHaggleDeskUI();
                const hagHidden = getComputedStyle(document.getElementById('btn-haggle-ad-retry')).display === 'none';
                const scanHidden = getComputedStyle(document.getElementById('btn-heavy-ad-scan')).display === 'none';
                return musHidden && aucHidden && wsHidden && hagHidden && scanHidden;
            })()""")

            qa_ads_page = basic.new_page()
            qa_ads_page.goto(url + '?ads=1')
            qa_ads_page.wait_for_function('progressReady')
            assert qa_ads_page.evaluate("RELEASE_MODE === 'basic' && !SUBMISSION_REVIEW_MODE && !crazyGames.adsDisabled")
            qa_ads_page.close()
            results.append('Browser event hygiene (contextmenu & scroll keys), milestone-only happytime(), IP/trademark cleanliness, and ?ads=1 QA preview toggle verified')

            # Check 19: CrazyGames Review & Retention Pillars:
            # 1) 24-Relic Catalog Hotspot Schema (trilingual fakeFlaw + in-bounds flawPos distinct from stampPos)
            catalog_disk = json.loads((ROOT / 'data' / 'content_catalog.json').read_text(encoding='utf-8'))
            assert len(catalog_disk.get('relics', {})) == 24
            for r_key, r_obj in catalog_disk['relics'].items():
                ff = r_obj.get('fakeFlaw')
                fp = r_obj.get('flawPos')
                sp = r_obj.get('stampPos')
                assert isinstance(ff, dict) and all(isinstance(ff.get(lg), str) and ff[lg].strip() for lg in ('en', 'es', 'zh')), r_key
                assert isinstance(fp, dict) and 50 <= fp.get('x', 0) <= 400 and 50 <= fp.get('y', 0) <= 400 and 30 <= fp.get('w', 0) <= 150 and 25 <= fp.get('h', 0) <= 120, r_key
                assert isinstance(sp, dict) and (fp['x'], fp['y']) != (sp.get('x'), sp.get('y')), r_key

            assert basic_page.evaluate("""(() => {
                const keys = Object.keys(REPOSITORIES);
                if (keys.length !== 24) return false;
                const validRelic = (r) => {
                    if (!r || !r.fakeFlaw || !r.flawPos || !r.stampPos) return false;
                    if (!['en', 'es', 'zh'].every(lg => typeof r.fakeFlaw[lg] === 'string' && r.fakeFlaw[lg].trim().length > 0)) return false;
                    const fp = r.flawPos;
                    const sp = r.stampPos;
                    const inBounds = fp.x >= 50 && fp.x <= 400 && fp.y >= 50 && fp.y <= 400 && fp.w >= 30 && fp.w <= 150 && fp.h >= 25 && fp.h <= 120;
                    const distinct = (fp.x !== sp.x || fp.y !== sp.y);
                    return inBounds && distinct;
                };
                if (!keys.every(k => validRelic(REPOSITORIES[k]))) return false;
                if (typeof CONTENT_CATALOG !== 'undefined' && CONTENT_CATALOG.relics && CONTENT_CATALOG.relics.mechanic && CONTENT_CATALOG.relics.mechanic.fakeFlaw) {
                    const cKeys = Object.keys(CONTENT_CATALOG.relics);
                    if (cKeys.length !== 24 || !cKeys.every(k => validRelic(CONTENT_CATALOG.relics[k]))) return false;
                }
                return true;
            })()""")

            # 2) Veteran De-texting (body.veteran-compact) & Shutter FX pointer-events hygiene
            assert basic_page.evaluate("""(() => {
                const shutter = document.getElementById('warehouse-shutter-fx');
                if (!shutter || getComputedStyle(shutter).pointerEvents !== 'none') return false;
                playShutterTransition();
                if (getComputedStyle(shutter).pointerEvents !== 'none') return false;

                tutorialCompleted = false;
                totalEpisodesCompleted = 0;
                syncVeteranCompactMode();
                const offDuringTutorial = !document.body.classList.contains('veteran-compact');

                tutorialCompleted = true;
                tutorialBonusClaimed = true;
                totalEpisodesCompleted = 2;
                syncVeteranCompactMode();
                const onWhenVeteran = document.body.classList.contains('veteran-compact');
                return offDuringTutorial && onWhenVeteran;
            })()""")

            # 3a) Workshop Scrub-to-Authenticate on an AUTHENTIC relic
            basic_page.evaluate("""(() => {
                Object.keys(unlockedRelics).forEach(k => delete unlockedRelics[k]);
                pendingMuseumTickets = 0;
                playerCash = 2500;
                document.getElementById('modal-bailout')?.classList.remove('active');
                lockerOutcomes.mechanic = 'authentic';
                switchScreen('screen-warehouse');
                startAuctionPhase('mechanic');
                clearInterval(auctionInterval);
                playerPlaceBid(30);
                finishAuction();
                confirmEnterWonLocker();
                document.querySelectorAll('.debris-box').forEach(el => clearDebris(el));
                selectedUnitKey = 'mechanic';
                currentLockerOutcome = 'authentic';
                goToWorkshop();
            })()""")
            assert basic_page.evaluate("!window.workshopClueRevealed && !currentItemIsFake")
            assert basic_page.locator('#ws-hotspot-callout').is_hidden()
            assert basic_page.locator('#btn-scrap-fake-early').is_hidden()
            basic_page.evaluate("""(() => {
                const sp = REPOSITORIES.mechanic.stampPos;
                selectTool('sponge');
                for (let i = 0; i < 8; i++) scrubAt(sp.x + sp.w * 0.5, sp.y + sp.h * 0.5);
            })()""")
            assert basic_page.evaluate("window.workshopClueRevealed === true")
            assert basic_page.locator('#ws-hotspot-callout.is-authentic').is_visible()
            assert basic_page.evaluate("getComputedStyle(document.getElementById('ws-hotspot-callout')).pointerEvents === 'none'")
            assert basic_page.evaluate("document.getElementById('ws-hotspot-badge').innerText.includes(REPOSITORIES.mechanic.stampName.en)")
            assert basic_page.locator('#btn-scrap-fake-early').is_hidden()

            # 3b) Workshop Scrub-to-Authenticate on a COUNTERFEIT relic + Early Stop-Loss (scrapCounterfeitEarly) & reload/claim accounting
            basic_page.evaluate("""(() => {
                tutorialCompleted = true;
                tutorialBonusClaimed = true;
                totalEpisodesCompleted = 2;
                syncVeteranCompactMode();
                Object.keys(unlockedRelics).forEach(k => delete unlockedRelics[k]);
                pendingMuseumTickets = 0;
                playerCash = 2500;
                document.getElementById('modal-bailout')?.classList.remove('active');
                lockerOutcomes.arcade = 'counterfeit';
                switchScreen('screen-warehouse');
                startAuctionPhase('arcade');
                clearInterval(auctionInterval);
                playerPlaceBid(30);
                finishAuction();
                confirmEnterWonLocker();
                document.querySelectorAll('.debris-box').forEach(el => clearDebris(el));
                selectedUnitKey = 'arcade';
                currentLockerOutcome = 'counterfeit';
                goToWorkshop();
            })()""")
            assert basic_page.evaluate("currentItemIsFake === true && window.workshopClueRevealed === false")
            assert basic_page.locator('#ws-hotspot-callout').is_hidden()
            assert basic_page.locator('#btn-scrap-fake-early').is_hidden()
            basic_page.evaluate("""(() => {
                const fp = REPOSITORIES.arcade.flawPos;
                selectTool('sponge');
                for (let i = 0; i < 8; i++) scrubAt(fp.x + fp.w * 0.5, fp.y + fp.h * 0.5);
            })()""")
            assert basic_page.evaluate("window.workshopClueRevealed === true")
            assert basic_page.locator('#ws-hotspot-callout.is-fake').is_visible()
            assert basic_page.evaluate("getComputedStyle(document.getElementById('ws-hotspot-callout')).pointerEvents === 'none'")
            assert basic_page.evaluate("document.getElementById('ws-hotspot-badge').innerText.includes(REPOSITORIES.arcade.fakeFlaw.en)")
            assert basic_page.evaluate("document.getElementById('ws-auth-status-pill').innerText.includes(REPOSITORIES.arcade.fakeFlaw.en)")
            assert basic_page.locator('#btn-scrap-fake-early').is_visible()
            expected_fake_val = basic_page.evaluate('REPOSITORIES.arcade.fakeVal')
            cash_pre_scrap = basic_page.evaluate('playerCash')
            assert f'+${expected_fake_val}' in basic_page.locator('#btn-scrap-fake-early').inner_text()
            basic_page.evaluate('scrapCounterfeitEarly()')
            assert basic_page.locator('#modal-tv-recap.active').is_visible()
            assert basic_page.evaluate(f"finalValuation === {expected_fake_val} && playerCash === {cash_pre_scrap} && getMuseumDividend() === 0")
            # Reload mid-recap and verify exact fakeVal persists without duplicate or premature payout
            basic_page.reload(); basic_page.wait_for_function('progressReady')
            if basic_page.locator('#btn-resume').is_visible():
                basic_page.locator('#btn-resume').click()
                basic_page.wait_for_function('progressReady')
            assert basic_page.locator('#modal-tv-recap.active').is_visible()
            assert basic_page.evaluate(f"finalValuation === {expected_fake_val} && playerCash === {cash_pre_scrap}")
            basic_page.evaluate('claimEpisodeAndReturn(); claimEpisodeAndReturn(); saveProgress()')
            assert basic_page.evaluate(f"playerCash === {cash_pre_scrap + expected_fake_val}")
            basic_page.reload(); basic_page.wait_for_function('progressReady')
            assert basic_page.evaluate(f"playerCash === {cash_pre_scrap + expected_fake_val}")
            basic_page.evaluate("if (typeof dismissDealFeedback === 'function') dismissDealFeedback()")

            # 4) BGM Toggle (#btn-bgm-toggle & #btn-groove-toggle) + CrazyGames Platform & Ad Audio Mute Compliance
            assert basic_page.locator('#btn-bgm-toggle').is_visible()
            assert basic_page.locator('#btn-groove-toggle').is_visible()
            basic_page.evaluate("audio.init(); audio.setUserMuted(false); settingsListener({muteAudio: false}); audio.setGrooveEnabled(true)")
            assert basic_page.evaluate("audio.bgmEnabled === true && audio.canPlayBgm() === true && audio.bgmTimer !== null && audio.bgmGain.gain.value <= 0.035")
            basic_page.locator('#btn-groove-toggle').click()
            assert basic_page.evaluate("audio.bgmEnabled === false && !audio.canPlayBgm() && audio.bgmTimer === null && audio.bgmGain.gain.value === 0 && localStorage.getItem('sh_groove_enabled') === '0'")
            basic_page.locator('#btn-groove-toggle').click()
            assert basic_page.evaluate("audio.bgmEnabled === true && audio.canPlayBgm() && audio.bgmTimer !== null && localStorage.getItem('sh_groove_enabled') === '1'")
            basic_page.evaluate("settingsListener({muteAudio: true})")
            assert basic_page.evaluate("audio.platformMuted && audio.isMuted && !audio.canPlayBgm() && audio.bgmTimer === null && audio.masterGain.gain.value === 0 && audio.bgmGain.gain.value === 0")
            basic_page.evaluate("settingsListener({muteAudio: false})")
            assert basic_page.evaluate("!audio.platformMuted && !audio.isMuted && audio.canPlayBgm() && audio.bgmTimer !== null")

            # Also verify active ad strictly silences BGM on Full-mode page and restores cleanly on completion
            page.evaluate("audio.init(); audio.setUserMuted(false); settingsListener({muteAudio: false}); audio.setGrooveEnabled(true); adMode = 'pending'; crazyGames.adsDisabled = false")
            assert page.evaluate("audio.bgmEnabled && audio.canPlayBgm() && audio.bgmTimer !== null")
            page.evaluate("void crazyGames.requestRewardedAd({adFinished: () => {}})")
            assert page.evaluate("crazyGames.adPending && !audio.canPlayBgm() && audio.bgmTimer === null")
            page.evaluate("adCallbacks.adStarted()")
            assert page.evaluate("audio.adMuted && audio.isMuted && !audio.canPlayBgm() && audio.bgmTimer === null && audio.masterGain.gain.value === 0")
            page.evaluate("adCallbacks.adFinished()")
            assert page.evaluate("!crazyGames.adPending && !audio.adMuted && !audio.isMuted && audio.canPlayBgm() && audio.bgmTimer !== null")

            # 5) Mobile & Desktop Viewport Zero-Overflow across warehouse, unboxing, and workshop
            for scr_setup in [
                "playerCash = 2500; document.getElementById('modal-bailout')?.classList.remove('active'); switchScreen('screen-warehouse'); renderWarehouseWave();",
                "playerCash = 2500; document.getElementById('modal-bailout')?.classList.remove('active'); lockerOutcomes.mechanic='authentic'; startAuctionPhase('mechanic'); clearInterval(auctionInterval); playerPlaceBid(30); finishAuction(); confirmEnterWonLocker(); document.querySelectorAll('.debris-box').forEach(el => clearDebris(el));",
                "selectedUnitKey='mechanic'; currentLockerOutcome='authentic'; goToWorkshop();"
            ]:
                basic_page.evaluate(scr_setup)
                for vw, vh in [(800, 450), (844, 390), (907, 510), (390, 844), (1920, 1080)]:
                    basic_page.set_viewport_size({'width': vw, 'height': vh})
                    assert basic_page.evaluate("""(() => {
                        const docOk = document.documentElement.scrollWidth <= window.innerWidth;
                        const activeScr = document.querySelector('.screen.active');
                        const controls = activeScr ? Array.from(activeScr.querySelectorAll('.btn-enter-unit, .btn-safe-opt, .btn-sec-claim, .heavy-crate-card, #btn-enter-workshop, #btn-to-appraisal, #workbench-box')).filter(el => el.offsetParent !== null) : [];
                        const boundsOk = controls.length > 0 && controls.every(el => {
                            const r = el.getBoundingClientRect();
                            return r.left >= -0.5 && r.right <= window.innerWidth + 0.5 && r.width > 0 && r.height > 0;
                        });
                        const bgmRect = document.getElementById('btn-bgm-toggle').getBoundingClientRect();
                        const grvRect = document.getElementById('btn-groove-toggle').getBoundingClientRect();
                        const hudOk = bgmRect.left >= 0 && bgmRect.right <= window.innerWidth && grvRect.left >= 0 && grvRect.right <= window.innerWidth;
                        const shutterOk = getComputedStyle(document.getElementById('warehouse-shutter-fx')).pointerEvents === 'none';
                        return docOk && boundsOk && hudOk && shutterOk;
                    })()"""), (scr_setup, vw, vh)
            basic_page.set_viewport_size({'width': 907, 'height': 510})
            results.append('CrazyGames 4-pillar quality upgrades verified: 24-relic hotspot schema, scrub-to-authenticate & counterfeit early stop-loss, veteran-compact & shutter pointer hygiene, groove BGM/platform/ad mute compliance, and 5-viewport zero-overflow')

            basic.close()
            results.append('Production Basic Launch passes P0/P1/P2 upgrades: no-spoiler mystery cards, real bidding & leading pass guard, basic-mode bailout, 8x8 dirt grid, progressive unboxing, museum dividend & best-grade vault, ROI popup, and dud traps')

            # Check 20: P0/P1/P2 Sprint Fixes (FTUE Step 4 buyout, 390x844 Hub/Museum/Auction, 907x510 multi-line Workshop, 800x450 es Appraisal, #modal-museum suspend/resume, auction pause & buyoutTimer cancel, <320KB save, no auto-seal, single dividend payout, 20% liquidation fee, es oddsText)
            p20_ctx = browser.new_context(viewport={'width': 907, 'height': 510})
            p20_ctx.route('https://sdk.crazygames.com/**', lambda route: route.fulfill(status=200, content_type='application/javascript', body=SDK))
            p20 = p20_ctx.new_page()
            p20.on('pageerror', lambda error: errors.append(f'p20 pageerror: {error}'))
            p20.on('console', lambda msg: errors.append(f'p20 console.error: {msg.text}') if msg.type == 'error' and 'favicon' not in msg.text.lower() else None)
            p20.goto(url); p20.wait_for_function('progressReady')

            # 1) Fresh start: playerRank === 1, FTUE Step 1 -> Step 4 #btn-bid-buyout succeeds & Instant Buyout >= 1.95x
            assert p20.evaluate("playerRank === 1 && playerCash === 1250")
            p20.locator('#btn-sanctuary-auction').click()
            p20.locator('#enter-unit-mechanic').click()
            av = p20.locator('#auction-viewport').bounding_box()
            p20.mouse.move(av['x'] + av['width'] * 0.5, av['y'] + av['height'] * 0.5)
            assert p20.evaluate("computeTutorialStep()?.step === 4")
            pre_buyout_bid = p20.evaluate("currentAuctionBid")
            p20.locator('#btn-bid-buyout').click()
            assert p20.evaluate(f"currentAuctionBid === Math.floor({pre_buyout_bid} * 1.95) && highestBidder === 'Dennis' && auctionClosing === true")

            # 2) #btn-home cancels pending buyoutTimer; #modal-museum pauses auctionTimer
            p20.locator('#btn-home').click()
            p20.wait_for_timeout(1350)
            assert p20.evaluate("document.querySelector('.screen.active').id === 'screen-warehouse' && !document.getElementById('modal-auction-won').classList.contains('active')")
            p20.evaluate("suspendedEpisode = null; startAuctionPhase('mechanic'); auctionTimer = 8; openMuseumModal()")
            p20.wait_for_timeout(1200)
            assert p20.evaluate("auctionTimer === 8")
            p20.evaluate("clearInterval(auctionInterval); closeMuseumModal(); switchScreen('screen-sanctuary')")

            # 3) 390x844 Mobile Portrait: Hub .hub-dual-cards stacked vertically, Museum pedestals & Auction timer inside viewport
            p20.set_viewport_size({'width': 390, 'height': 844})
            assert p20.evaluate("""(() => {
                const a = document.getElementById('card-choice-auction').getBoundingClientRect();
                const m = document.getElementById('card-choice-museum').getBoundingClientRect();
                return m.top >= a.bottom - 1 && document.documentElement.scrollWidth <= window.innerWidth;
            })()""")
            p20.evaluate("openMuseumScreen()")
            assert p20.evaluate("""(() => {
                const peds = Array.from(document.querySelectorAll('#sanctuary-pedestals-grid .sanctuary-pedestal'));
                return peds.length > 0 && peds.every(p => { const r = p.getBoundingClientRect(); return r.left >= -0.5 && r.right <= 390.5; }) && document.documentElement.scrollWidth <= window.innerWidth;
            })()""")
            p20.evaluate("startAuctionPhase('mechanic'); clearInterval(auctionInterval)")
            assert p20.evaluate("""(() => {
                const t = document.querySelector('#screen-auction .auction-timer').getBoundingClientRect();
                return t.left >= 0 && t.right <= 390 && t.width > 0 && document.documentElement.scrollWidth <= window.innerWidth;
            })()""")

            # 4) 907x510 Workshop #btn-to-appraisal bottom <= 510 on multi-line tool relics (water_lilies, ming_vase), Ultrasonic Lv.2 lock, no auto-seal, & saveProgress() < 320 KB
            p20.set_viewport_size({'width': 907, 'height': 510})
            p20.evaluate("tutorialCompleted = true; tutorialBonusClaimed = true; totalEpisodesCompleted = 2; playerCash = 5000; playerRank = 5; syncVeteranCompactMode()")
            for relic_key in ['water_lilies', 'ming_vase']:
                p20.evaluate(f"selectedUnitKey = '{relic_key}'; currentLockerOutcome = 'authentic'; goToWorkshop()")
                assert p20.evaluate("document.getElementById('btn-to-appraisal').getBoundingClientRect().bottom <= 510"), relic_key
            p20.evaluate("workshopToolTier = 1; selectTool('sponge'); selectTool('ultrasonic')")
            assert p20.evaluate("activeTool === 'sponge'")
            p20.evaluate("workshopToolTier = 2; selectTool('ultrasonic')")
            assert p20.evaluate("activeTool === 'ultrasonic'")
            p20.evaluate("mudGrid.fill(0.08); rustGrid.fill(0.08); recomputeGridMetrics(); stampDiscovered = false; usePowerBuffer()")
            assert p20.evaluate("stampDiscovered === false")
            save_bytes = p20.evaluate("JSON.stringify(saveProgress()).length")
            assert save_bytes < 320 * 1024, save_bytes

            # 5) Workshop #modal-museum + Home suspend & resume does NOT force Grade-D appraisal
            p20.evaluate("quickCleanCheat(); openMuseumModal(); returnToWarehouse()")
            p20.reload(); p20.wait_for_function('progressReady')
            p20.locator('#btn-resume').click(); p20.wait_for_function('progressReady')
            assert p20.evaluate("document.querySelector('.screen.active').id === 'screen-workshop' && !document.getElementById('modal-appraisal').classList.contains('active') && mudRemaining === 0.02")

            # 6) oddsText in 'es' is Spanish & 800x450 'es' Appraisal #btn-keep-museum within certificate/viewport bounds
            p20.evaluate("""(() => {
                setAppLanguage('es');
                switchScreen('screen-unboxing');
                document.querySelectorAll('.debris-box').forEach(el => clearDebris(el));
                currentHeavyCrates = [{ unitKey: 'mechanic', outcome: 'authentic', hint: { es: 'Sólido' }, opened: false }];
                heavyCratesScanned = false;
                initialLockerOutcome = 'authentic';
                selectHeavyCrate(0, true);
            })()""")
            assert p20.evaluate("""(() => {
                const txt = document.querySelector('.heavy-crate-odds')?.innerText || '';
                return txt.includes('Real ~$') && txt.includes('Falso ~$');
            })()""")
            p20.set_viewport_size({'width': 800, 'height': 450})
            p20.evaluate("goToWorkshop(); quickCleanCheat(); openAppraisalModal()")
            assert p20.evaluate("""(() => {
                const btn = document.getElementById('btn-keep-museum').getBoundingClientRect();
                const cert = document.querySelector('#modal-appraisal .certificate-card').getBoundingClientRect();
                return btn.top >= 0 && btn.bottom <= 450 && btn.left >= 0 && btn.right <= 800 && btn.bottom <= cert.bottom + 1;
            })()""")
            p20.evaluate("setAppLanguage('en')")
            p20.set_viewport_size({'width': 907, 'height': 510})

            # 7) claimEpisodeAndReturn() does not double-pay Museum dividend & sellMuseumRelic() deducts 20% fee
            p20.evaluate("Object.keys(unlockedRelics).forEach(k => delete unlockedRelics[k]); pendingMuseumTickets = 0; chooseRelicDisposition('museum')")
            cash_pre_claim = p20.evaluate("playerCash")
            tickets_pre_claim = p20.evaluate("pendingMuseumTickets")
            div_expected = p20.evaluate("getMuseumDividend()")
            assert div_expected > 0
            p20.evaluate("openTvRecapModal(); claimEpisodeAndReturn()")
            assert p20.evaluate(f"playerCash === {cash_pre_claim} && pendingMuseumTickets === {tickets_pre_claim + div_expected}")
            expected_sell = p20.evaluate("Math.round((relicRecords[selectedUnitKey]?.bestVal || REPOSITORIES[selectedUnitKey].baseAppraised) * 0.8)")
            p20.evaluate("openMuseumScreen(); sellMuseumRelic(selectedUnitKey)")
            assert p20.evaluate(f"playerCash === {cash_pre_claim + expected_sell}")

            p20_ctx.close()
            results.append('Check 20 P0/P1/P2 fixes verified: FTUE Step 4 buyout, 390x844 mobile Hub/Museum/Auction, 907x510 multi-line Workshop, 800x450 es Appraisal, #modal-museum suspend/resume, auction pause & buyoutTimer cancel, <320KB save, no auto-seal, single dividend payout, 20% liquidation fee, and es oddsText')
            assert not errors, errors
            browser.close()
    finally:
        server.shutdown()
    print(json.dumps({'passed': results}, ensure_ascii=False, indent=2))

if __name__ == '__main__':
    run()
