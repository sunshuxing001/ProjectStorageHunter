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
window.adMode = 'pending';
window.settingsListener = null;
window.CrazyGames = {SDK: {
  environment: 'crazygames', init: async () => {},
  user: {systemInfo: {locale: 'en-US'}},
  data: {setItem: (k,v) => localStorage.setItem(k,v), getItem: k => localStorage.getItem(k)},
  game: {settings: {muteAudio: false},
    addSettingsChangeListener(fn) { window.settingsListener = fn; },
    gameplayStart() {events.push('start');}, gameplayStop() {events.push('stop');}, happytime() {}},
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
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(ROOT / 'crazygames_build')))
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
            page.on('pageerror', lambda error: errors.append(str(error)))
            url = f'http://127.0.0.1:{server.server_port}/'
            html = (ROOT / 'crazygames_build' / 'index.html').read_text().replace("const RELEASE_MODE = 'basic';", "const RELEASE_MODE = 'full';")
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
            page.evaluate("startAuctionPhase('mechanic');clearInterval(auctionInterval);finishAuction();liquidateBulkScrap();claimSecondaryItem(0)")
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
            page.locator('.btn-coin-scan').first.click()
            assert page.evaluate('playerCash') == paused_cash - 40
            page.locator('#btn-resume').click();page.wait_for_function('progressReady')
            assert page.evaluate('playerCash') == paused_cash - 40
            assert page.evaluate('mudRemaining') == .02
            assert page.evaluate('cMud.toDataURL()') == original_mask
            results.append('Home button suspends an episode; refresh preserves the Continue action without losing progress')

            for width, height in [(907,510),(1216,684),(1077,606),(821,462),(1366,768),(1920,1080),(1536,864),(1280,720),(800,450),(1080,607),(390,844)]:
                page.set_viewport_size({'width':width, 'height':height})
                page.locator('#btn-to-appraisal').scroll_into_view_if_needed()
                page.locator('#btn-to-appraisal').click()
                assert page.locator('#modal-appraisal').is_visible()
                page.evaluate("document.getElementById('modal-appraisal').classList.remove('active');syncGameplay()")
                mat = page.locator('#workbench-box').bounding_box()
                assert abs(mat['width']-mat['height']) < 2, (width,height,mat)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (width,height)
            results.append('Appraisal reachable at all ten official sizes plus mobile portrait; square canvas preserved')

            page.evaluate('openAppraisalModal();openTvRecapModal();saveProgress()')
            assert not page.evaluate('crazyGames.playing')
            base = page.evaluate('finalValuation')
            page.evaluate("adMode='pending';crazyGames.adsDisabled=false;onAdDoubleCrownRelic();adCallbacks.adStarted();adCallbacks.adFinished();saveProgress()")
            assert page.evaluate('finalValuation') == base * 2
            reload_and_continue()
            assert page.evaluate('rewardDoubled && finalValuation') == base * 2
            assert page.locator('#btn-recap-double').is_disabled()
            cash = page.evaluate('playerCash')
            page.evaluate('claimEpisodeAndReturn();claimEpisodeAndReturn();saveProgress()')
            assert page.evaluate('playerCash') == cash + base * 2
            reload_and_continue()
            assert page.evaluate('playerCash') == cash + base * 2
            assert page.evaluate("document.querySelector('.screen.active').id") == 'screen-warehouse'
            results.append('Reward and settlement persist across reload; claiming twice cannot duplicate cash')

            page.evaluate("startAuctionPhase('mechanic');clearInterval(auctionInterval);finishAuction()")
            assert page.evaluate("document.getElementById('debris-count').innerText") == '6'
            for debris in page.locator('.debris-box').all():
                debris.click()
            assert page.locator('#btn-enter-workshop').is_visible()
            page.locator('#btn-enter-workshop').click()
            assert page.evaluate("document.querySelector('.screen.active').id") == 'screen-workshop'
            results.append('A second auction/unboxing round still exposes the workshop button and remains playable')

            basic = browser.new_context(viewport={'width':907, 'height':510})
            basic.route('https://sdk.crazygames.com/**', lambda route: route.fulfill(status=200, content_type='application/javascript', body=SDK))
            basic_page = basic.new_page(); basic_page.goto(url); basic_page.wait_for_function('progressReady')
            assert basic_page.evaluate("RELEASE_MODE === 'basic' && crazyGames.adsDisabled")
            assert basic_page.locator('.btn-xray:not(.btn-coin-scan):visible').count() == 0
            assert basic_page.locator('.btn-coin-scan:visible').count() == 3
            basic_page.locator('.btn-coin-scan').first.click()
            assert basic_page.evaluate('playerCash') == 1210
            # Verify Warehouse 4-district rotation & 11-relic Museum Vault
            basic_page.locator('#btn-rotate-wave').click()
            assert basic_page.evaluate("currentWaveIdx === 1 && document.getElementById('title-unit-sextant') !== null")
            basic_page.locator('#btn-rotate-wave').click()
            assert basic_page.evaluate("currentWaveIdx === 2 && document.getElementById('title-unit-sabre') !== null")
            basic_page.locator('#btn-rotate-wave').click()
            assert basic_page.evaluate("currentWaveIdx === 3 && document.getElementById('title-unit-apollo') !== null")
            basic_page.locator('#btn-rotate-wave').click()
            assert basic_page.evaluate("currentWaveIdx === 0 && document.getElementById('title-unit-arcade') !== null")
            basic_page.locator('#btn-museum').click()
            assert basic_page.locator('#modal-museum .museum-item').count() == 11
            basic_page.evaluate("document.getElementById('modal-museum').classList.remove('active')")

            basic_page.evaluate("startAuctionPhase('collector');clearInterval(auctionInterval);finishAuction()")
            basic_page.wait_for_timeout(1500)
            assert basic_page.evaluate("!events.includes('midgame') && !events.includes('rewarded') && !crazyGames.adPending")
            # Verify Guild Master Pass opens Mystery Safe for free at 100% Mint in Basic Mode
            cash_before_safe = basic_page.evaluate('playerCash')
            basic_page.evaluate("crackSafe('ad')")
            assert basic_page.evaluate('currentSafeClaimed')
            assert basic_page.evaluate('playerCash') > cash_before_safe
            # Verify Locker #3 (collector / militaria) tools scrub mud & rust and onboarding hides on pointerdown
            basic_page.evaluate('goToWorkshop()')
            assert basic_page.locator('#ws-onboarding-guide').is_visible()
            wb = basic_page.locator('#workbench-box').bounding_box()
            basic_page.mouse.move(wb['x'] + wb['width'] * 0.5, wb['y'] + wb['height'] * 0.5)
            basic_page.mouse.down()
            basic_page.mouse.move(wb['x'] + wb['width'] * 0.6, wb['y'] + wb['height'] * 0.6)
            basic_page.mouse.up()
            assert not basic_page.locator('#ws-onboarding-guide').is_visible()
            assert basic_page.evaluate("mudRemaining < 1.0")
            basic_page.evaluate("selectTool('wirebrush');scrubAt(250,250);selectTool('ultrasonic');scrubAt(250,250)")
            assert basic_page.evaluate("rustRemaining < 1.0")
            basic_page.evaluate('quickCleanCheat();openAppraisalModal();openTvRecapModal()')
            assert basic_page.evaluate("document.getElementById('cert-grade-char').innerText === 'S' && unlockedRelics.collector === true")
            assert not basic_page.locator('#btn-recap-double').is_visible()
            assert basic_page.locator('#btn-coin-double').is_visible()
            # Test 14: Loading overlay clears cleanly, ROI feedback popup displays %, candidate lockers refresh after auctions, Master mute works, Dud locker settles with comfort popup
            basic_page.evaluate('claimEpisodeAndReturn()')
            assert basic_page.evaluate("document.getElementById('loading-overlay').classList.contains('done')")
            assert basic_page.evaluate("activeWaveLockers.length === 3 && !activeWaveLockers.includes('collector')")
            assert basic_page.locator('#deal-feedback-popup.active').is_visible()
            assert '%' in basic_page.locator('#deal-roi-badge').inner_text()
            basic_page.locator('#deal-feedback-btn').click()
            assert not basic_page.locator('#deal-feedback-popup.active').is_visible()
            basic_page.locator('#btn-bgm-toggle').click()
            assert basic_page.evaluate("audio.userMuted && audio.isMuted && (!audio.masterGain || audio.masterGain.gain.value === 0)")
            basic_page.locator('#btn-bgm-toggle').click()
            assert basic_page.evaluate("!audio.userMuted && !audio.isMuted")
            basic_page.evaluate("startAuctionPhase('mechanic');playerPass()")
            basic_page.wait_for_timeout(750)
            assert basic_page.evaluate("!activeWaveLockers.includes('mechanic')")
            basic_page.evaluate("lockerOutcomes.gramophone='empty_junk';startAuctionPhase('gramophone');clearInterval(auctionInterval);finishAuction()")
            basic_page.evaluate("document.querySelectorAll('.debris-box').forEach(el=>clearDebris(el))")
            assert basic_page.locator('#buried-container.dud-trap').is_visible()
            basic_page.evaluate("settleDudLocker()")
            assert basic_page.evaluate("!unlockedRelics.gramophone && finalValuation === 20")
            basic_page.evaluate('claimEpisodeAndReturn()')
            assert basic_page.evaluate("!activeWaveLockers.includes('gramophone')")
            assert basic_page.locator('#deal-feedback-popup.is-loss.active').is_visible()
            assert '-' in basic_page.locator('#deal-roi-badge').inner_text()
            basic.close()
            results.append('Production Basic Launch hides ads, permits coin rewards, verifies 11-relic vault, 4 themed districts, auto-refreshing crates, loading overlay, ROI feedback popup, master mute, and dud traps')
            assert not errors, errors
            browser.close()
    finally:
        server.shutdown()
    print(json.dumps({'passed': results}, ensure_ascii=False, indent=2))

if __name__ == '__main__':
    run()
