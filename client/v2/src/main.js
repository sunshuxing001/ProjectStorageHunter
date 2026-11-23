import { CATALOG_V2 } from './catalog_data.js';
import {
  V2_ART_OVERRIDES,
  getAssetUrlByKey,
  getRelicImageUrl,
  getCacheImageUrl,
  getWorkshopToolImageUrl,
  isRelicSidewaysFlatlay,
  getLoadedImage,
  preloadBootAssets
} from './assets.js';
import { iconSvg } from './icons.js';
import { detectInitialLang, getLang, setLang, t, pickText } from './i18n.js';
import { crazyBridge, RELEASE_MODE } from './sdk.js';
import { audioEngine } from './audio.js';
import { registerExpansionPack, getRegisteredExpansions, recordEpisodePerformance, getPlayerHeatProfile } from './extensions.js';
import { getGalleryPromenadeDebugState } from './gallery_visitors.js';
import {
  gameState,
  STATE_RANK_XP,
  getNextRankXpTarget,
  getGalleryCount,
  getTotalRelicCount,
  getShowcaseSynergy,
  loadSavedState,
  rollNewEpisode,
  saveStateNow,
  scheduleSave,
  resetAllProgress
} from './state.js';
import {
  configureModalHooks,
  clearTransientFeedback,
  showNotice,
  isAnyModalOpen,
  closeAllModals,
  openGalleryModal,
  openShopModal,
  openContractsModal,
  claimBailout,
  claimBailoutAd,
  claimTicketVault,
  syncCoachDock,
  renderGalleryModal,
  renderShopModal,
  renderContractsModal
} from './modals.js';
import {
  configureAct1Hooks,
  getAct1Runtime,
  initAct1Stage,
  renderAct1UI,
  playerBid,
  playerBuyout,
  playerPass,
  triggerXrayScan,
  requestEmptyLockerRefundAd,
  startNewAuctionInChapter,
  handleAct1Keydown
} from './act1_auction.js';
import {
  configureAct2Hooks,
  initAct2Stage,
  renderAct2UI,
  scrubSurfaceAt,
  selectWorkshopTool,
  requestWorkshopScratchRepairAd,
  stampRelicDecision,
  completeWorkshopToCounter,
  toggleFieldGuide,
  triggerSurgeryFinalAction,
  getWorkshopSurgeryTargets,
  isPointOnRelic,
  handleAct2Keydown
} from './act2_workshop.js';
import {
  configureAct3Hooks,
  initAct3Stage,
  renderAct3UI,
  selectCounterBuyer,
  playBargainingChip,
  submitCounterAsk,
  requestCuratorAdBoost,
  requestBuyerRescueAd,
  requestFraudWaiverAd,
  finalizeCounterSale,
  finalizeCounterEnshrine,
  proceedAfterCounterRecap,
  handleAct3Keydown
} from './act3_counter.js';

let lastRenderedRankLv = 1;
let resetConfirmArmed = false;
let resetConfirmTimer = null;

function disarmResetConfirm() {
  resetConfirmArmed = false;
  if (resetConfirmTimer) {
    clearTimeout(resetConfirmTimer);
    resetConfirmTimer = null;
  }
  const btn = document.getElementById('btn-menu-reset');
  if (btn) {
    btn.textContent = t('menu.reset');
    btn.classList.remove('armed');
  }
}

function syncGameplayState() {
  const locked = isAnyModalOpen() || crazyBridge.adPending;
  if (locked) {
    crazyBridge.gameplayStop();
  } else {
    crazyBridge.gameplayStart();
  }
}

function updateHud() {
  document.getElementById('hud-brand-title').textContent = t('app.title');
  document.getElementById('hud-brand-sub').textContent = t('app.subtitle');
  const loadStatus = document.getElementById('loading-status-txt');
  if (loadStatus) loadStatus.textContent = t('app.loading');
  document.getElementById('hud-cash-val').textContent = `$${gameState.cash.toLocaleString()}`;
  const rankPill = document.getElementById('hud-rank-pill');
  const lv = gameState.reputationLv || 1;
  const curFloor = STATE_RANK_XP[lv - 1] || 0;
  const nextXp = getNextRankXpTarget();
  const xpPct = nextXp ? Math.max(4, Math.min(100, Math.round(((gameState.reputationXp - curFloor) / Math.max(1, nextXp - curFloor)) * 100))) : 100;
  rankPill.style.setProperty('--rank-pct', `${xpPct}%`);
  rankPill.title = nextXp ? `${gameState.reputationXp}/${nextXp} XP` : `${gameState.reputationXp} XP (MAX)`;
  rankPill.innerHTML =
    `<span class="rank-lv">${t('hud.rank', { lv })}</span><span class="rank-sep"> · </span><span class="rank-name">${t(`rank.${lv}`)}</span>`;

  if (lv > lastRenderedRankLv) {
    lastRenderedRankLv = lv;
    showNotice(t('hud.rank_up', { lv, title: t(`rank.${lv}`) }), 'success');
    audioEngine.playFanfare();
    crazyBridge.happytime();
  } else {
    lastRenderedRankLv = lv;
  }

  document.getElementById('btn-hud-contracts').innerHTML =
    `${iconSvg('scroll')} <span>${t('hud.contracts')}</span><em class="hud-count-badge">${gameState.commissions.length}</em>`;
  document.getElementById('btn-hud-shop').innerHTML = `${iconSvg('shop')} <span>${t('hud.shop')}</span>`;
  const galBtn = document.getElementById('btn-hud-gallery');
  galBtn.innerHTML = `${iconSvg('vault')} <span>${t('hud.gallery')}</span><em class="hud-count-badge">${getGalleryCount()}/${getTotalRelicCount()}</em>`;
  galBtn.classList.toggle('has-vault', (gameState.ext?.ticketBoxCash || 0) >= 50);

  const muteBtn = document.getElementById('btn-hud-mute');
  if (muteBtn) {
    muteBtn.innerHTML = iconSvg(audioEngine.userMuted ? 'sound_off' : 'sound_on');
    muteBtn.setAttribute('aria-pressed', String(audioEngine.userMuted));
  }

  document.getElementById('hud-menu-summary').textContent = t('hud.menu');
  document.getElementById('menu-lang-label').textContent = t('menu.lang');
  document.getElementById('btn-menu-bgm').textContent =
    `${t('menu.bgm')}: ${audioEngine.bgmEnabled ? t('menu.on') : t('menu.off')}`;
  document.getElementById('btn-menu-tutorial').textContent = t('menu.tutorial');
  const resetBtn = document.getElementById('btn-menu-reset');
  if (resetBtn) {
    resetBtn.textContent = resetConfirmArmed ? t('menu.reset_confirm') : t('menu.reset');
    resetBtn.classList.toggle('armed', resetConfirmArmed);
  }

  document.querySelectorAll('[data-set-lang]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-set-lang') === getLang());
  });
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.textContent = t('modal.close');
  });

  syncCoachDock();
}

function switchActScreen(actName) {
  gameState.act = actName;
  clearTransientFeedback();
  document.querySelectorAll('.act-screen').forEach((sec) => {
    sec.classList.toggle('active', sec.id === `screen-${actName}`);
  });
  audioEngine.stopScrub();
  updateHud();
  syncGameplayState();

  if (actName === 'act1') {
    initAct1Stage();
  } else if (actName === 'act2') {
    initAct2Stage();
  } else if (actName === 'act3') {
    initAct3Stage();
  }
  scheduleSave();
}

function applyLanguage(lang) {
  setLang(lang);
  document.documentElement.lang = lang;
  clearTransientFeedback();
  updateHud();
  if (gameState.act === 'act1') renderAct1UI();
  else if (gameState.act === 'act2') renderAct2UI();
  else if (gameState.act === 'act3') renderAct3UI();
  if (document.getElementById('modal-gallery')?.classList.contains('active')) renderGalleryModal();
  if (document.getElementById('modal-shop')?.classList.contains('active')) renderShopModal();
  if (document.getElementById('modal-contracts')?.classList.contains('active')) renderContractsModal();
}

function bindGlobalEvents() {
  // Top HUD
  document.getElementById('btn-hud-contracts')?.addEventListener('click', openContractsModal);
  document.getElementById('act1-contract-bar')?.addEventListener('click', openContractsModal);
  document.getElementById('btn-hud-shop')?.addEventListener('click', openShopModal);
  document.getElementById('btn-hud-gallery')?.addEventListener('click', openGalleryModal);
  document.getElementById('btn-hud-mute')?.addEventListener('click', () => {
    audioEngine.toggleUserMute();
    updateHud();
  });

  // Menu items
  document.getElementById('hud-menu-details')?.addEventListener('toggle', (e) => {
    if (!e.currentTarget.open && resetConfirmArmed) disarmResetConfirm();
    syncGameplayState();
  });
  document.addEventListener('click', (e) => {
    const detailsEl = document.getElementById('hud-menu-details');
    if (detailsEl && detailsEl.hasAttribute('open') && !detailsEl.contains(e.target)) {
      detailsEl.removeAttribute('open');
      syncGameplayState();
    }
  });
  document.querySelectorAll('[data-set-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyLanguage(btn.getAttribute('data-set-lang'));
      document.getElementById('hud-menu-details')?.removeAttribute('open');
      syncGameplayState();
    });
  });
  document.getElementById('btn-menu-bgm')?.addEventListener('click', () => {
    audioEngine.toggleBgm();
    updateHud();
  });
  document.getElementById('btn-menu-tutorial')?.addEventListener('click', () => {
    gameState.tutorialDone = false;
    closeAllModals();
    updateHud();
    scheduleSave();
  });
  document.getElementById('btn-menu-reset')?.addEventListener('click', () => {
    if (!resetConfirmArmed) {
      resetConfirmArmed = true;
      const btn = document.getElementById('btn-menu-reset');
      if (btn) {
        btn.textContent = t('menu.reset_confirm');
        btn.classList.add('armed');
      }
      showNotice(t('menu.reset_hint'), 'warn');
      if (resetConfirmTimer) clearTimeout(resetConfirmTimer);
      resetConfirmTimer = setTimeout(disarmResetConfirm, 5000);
      return;
    }
    disarmResetConfirm();
    resetAllProgress();
    closeAllModals();
    startNewAuctionInChapter(0);
    switchActScreen('act1');
  });

  // Modals & Coach
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeAllModals);
  });
  document.querySelectorAll('.modal-backdrop').forEach((bg) => {
    bg.addEventListener('click', (e) => {
      if (e.target === bg && bg.id !== 'modal-bailout') closeAllModals();
    });
  });
  document.getElementById('btn-claim-bailout')?.addEventListener('click', claimBailout);
  document.getElementById('btn-claim-bailout-ad')?.addEventListener('click', claimBailoutAd);
  document.getElementById('btn-coach-skip')?.addEventListener('click', () => {
    gameState.tutorialDone = true;
    syncCoachDock();
    scheduleSave();
  });

  // Act 1 buttons
  document.getElementById('btn-act1-bid1')?.addEventListener('click', () => playerBid(1));
  document.getElementById('btn-act1-bid2')?.addEventListener('click', () => playerBid(2));
  document.getElementById('btn-act1-buyout')?.addEventListener('click', playerBuyout);
  document.getElementById('btn-act1-pass')?.addEventListener('click', playerPass);
  document.getElementById('btn-act1-scan')?.addEventListener('click', triggerXrayScan);

  // Act 2 buttons
  document.getElementById('btn-act2-guide-toggle')?.addEventListener('click', toggleFieldGuide);
  document.getElementById('btn-act2-repair-ad')?.addEventListener('click', requestWorkshopScratchRepairAd);
  document.getElementById('btn-stamp-genuine')?.addEventListener('click', () => stampRelicDecision('genuine'));
  document.getElementById('btn-stamp-replica')?.addEventListener('click', () => stampRelicDecision('replica'));
  document.getElementById('btn-act2-counter')?.addEventListener('click', completeWorkshopToCounter);

  // Act 3 buttons
  document.getElementById('btn-act3-steady')?.addEventListener('click', () => submitCounterAsk(false));
  document.getElementById('btn-act3-bold')?.addEventListener('click', () => submitCounterAsk(true));
  document.getElementById('btn-act3-ad')?.addEventListener('click', requestCuratorAdBoost);
  document.getElementById('btn-act3-rescue')?.addEventListener('click', requestBuyerRescueAd);
  document.getElementById('btn-act3-sell')?.addEventListener('click', finalizeCounterSale);
  document.getElementById('btn-act3-keep')?.addEventListener('click', finalizeCounterEnshrine);

  // Keyboard shortcuts & contextmenu guard
  document.addEventListener('contextmenu', (e) => {
    const tag = e.target?.tagName;
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && !e.target?.isContentEditable) e.preventDefault();
  });
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && isAnyModalOpen()) {
      closeAllModals();
      return;
    }
    handleAct1Keydown(e) || handleAct2Keydown(e) || handleAct3Keydown(e);
  });

  document.addEventListener('visibilitychange', () => {
    audioEngine.setExternalMuted(crazyBridge.isEffectivelyMuted());
    if (document.hidden) audioEngine.stopScrub();
  });
  window.addEventListener('blur', () => {
    audioEngine.stopScrub();
  });
  window.addEventListener('pagehide', saveStateNow);
  window.addEventListener('focus', syncGameplayState);
}

async function bootstrap() {
  setLang(detectInitialLang());
  document.documentElement.lang = getLang();

  const emblemUrl = getAssetUrlByKey('emblem');
  const loadEmblem = document.getElementById('loading-emblem');
  if (loadEmblem) loadEmblem.src = emblemUrl;
  const appFav = document.getElementById('app-favicon');
  if (appFav && emblemUrl) appFav.href = emblemUrl;
  document.getElementById('loading-status-txt').textContent = t('app.loading');

  configureModalHooks({
    onHudUpdate: updateHud,
    onSyncGameplay: syncGameplayState
  });
  configureAct1Hooks({
    onHudUpdate: updateHud,
    onEnterWorkshop: () => switchActScreen('act2'),
    onSyncGameplay: syncGameplayState
  });
  configureAct2Hooks({
    onHudUpdate: updateHud,
    onEnterCounter: () => switchActScreen('act3')
  });
  configureAct3Hooks({
    onHudUpdate: updateHud,
    onNextEpisode: () => {
      startNewAuctionInChapter(gameState.currentChapter);
      switchActScreen('act1');
    }
  });

  crazyBridge.bindListeners({
    onMuteChange: (muted) => audioEngine.setExternalMuted(muted),
    onGameLock: (locked) => {
      document.body.classList.toggle('ad-locked', !!locked);
      syncGameplayState();
    }
  });

  const bar = document.getElementById('loading-bar-fill');
  await Promise.all([
    crazyBridge.init().then(() => {
      if (crazyBridge.sdkLocale) {
        setLang(detectInitialLang(crazyBridge.sdkLocale));
        document.documentElement.lang = getLang();
        const st = document.getElementById('loading-status-txt');
        if (st) st.textContent = t('app.loading');
      }
    }),
    preloadBootAssets((ratio) => {
      if (bar) bar.style.width = `${Math.round(15 + ratio * 80)}%`;
    })
  ]);
  if (bar) bar.style.width = '100%';

  const restored = loadSavedState();
  if (!restored || !gameState.episode) {
    rollNewEpisode(0);
    gameState.act = 'act1';
  }
  lastRenderedRankLv = gameState.reputationLv || 1;

  bindGlobalEvents();
  switchActScreen(gameState.act);

  crazyBridge.loadingStop();
  const overlay = document.getElementById('loading-screen');
  if (overlay) {
    overlay.classList.add('done');
    setTimeout(() => {
      overlay.hidden = true;
    }, 260);
  }
}

window.__SH_V2__ = {
  RELEASE_MODE,
  CATALOG_V2,
  V2_ART_OVERRIDES,
  getAssetUrlByKey,
  getRelicImageUrl,
  getCacheImageUrl,
  getWorkshopToolImageUrl,
  isRelicSidewaysFlatlay,
  getLoadedImage,
  gameState,
  crazyBridge,
  audioEngine,
  applyLanguage,
  switchActScreen,
  rollNewEpisode,
  startNewAuctionInChapter,
  getAct1Runtime,
  playerBid,
  playerBuyout,
  playerPass,
  requestEmptyLockerRefundAd,
  selectWorkshopTool,
  scrubSurfaceAt,
  isPointOnRelic,
  requestWorkshopScratchRepairAd,
  triggerSurgeryFinalAction,
  getWorkshopSurgeryTargets,
  stampRelicDecision,
  completeWorkshopToCounter,
  selectCounterBuyer,
  playBargainingChip,
  submitCounterAsk,
  requestBuyerRescueAd,
  requestFraudWaiverAd,
  finalizeCounterSale,
  finalizeCounterEnshrine,
  proceedAfterCounterRecap,
  claimTicketVault,
  openGalleryModal,
  openShopModal,
  openContractsModal,
  closeAllModals,
  getShowcaseSynergy,
  getGalleryPromenadeDebugState,
  registerExpansionPack,
  getRegisteredExpansions,
  recordEpisodePerformance,
  getPlayerHeatProfile,
  saveStateNow,
  resetAllProgress
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
