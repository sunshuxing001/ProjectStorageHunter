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
import { detectInitialLang, getLang, setLang, t } from './i18n.js';
import { crazyBridge, RELEASE_MODE } from './sdk.js';
import { audioEngine } from './audio.js';
import {
  registerExpansionPack,
  getRegisteredExpansions,
  recordEpisodePerformance,
  getPlayerHeatProfile
} from './extensions.js';
import { getGalleryPromenadeDebugState } from './gallery_visitors.js';
import {
  gameState,
  getUnlockStage,
  getGalleryCount,
  getCheapestUnlockedStartBid,
  getShowcaseSynergy,
  loadSavedState,
  rollNewEpisode,
  saveStateNow,
  scheduleSave,
  resetAllProgress
} from './state.js';
import { Engine3D } from './engine_3d.js';
import { UIRenderer } from './ui_renderer.js';
import {
  act1Runtime,
  configureAct1Hooks,
  getAct1Runtime,
  startNewAuctionInChapter,
  playerBid,
  playerBuyout,
  playerPass,
  triggerXrayScan,
  pullTarpOpen,
  requestEmptyLockerRefundAd,
  proceedFromAct1,
  handleAct1Keydown
} from './logic_act1.js';
import { SceneAct1 } from './scene_act1.js';
import {
  act2State,
  configureAct2Hooks,
  scrubSurfaceAt,
  handleAct2ActionAt,
  selectWorkshopTool,
  requestWorkshopScratchRepairAd,
  stampRelicDecision,
  completeWorkshopToCounter,
  toggleFieldGuide,
  triggerSurgeryFinalAction,
  getWorkshopSurgeryTargets,
  isPointOnRelic
} from './logic_act2.js';
import { SceneAct2 } from './scene_act2.js';
import {
  configureAct3Hooks,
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
} from './logic_act3.js';
import { SceneAct3 } from './scene_act3.js';

let engine = null;
let ui = null;
let sceneAct1 = null;
let sceneAct2 = null;
let sceneAct3 = null;
let activeScene = null;
let sceneSwitchToken = 0;

let lastRenderedRankLv = 1;
let adLocked = false;
let ptrNormX = 0.5;
let ptrNormY = 0.5;
let scenePointerActive = false;
let rafId = null;
let lastFrameTs = 0;

function checkRankUp() {
  const lv = gameState.reputationLv || 1;
  if (lv > lastRenderedRankLv) {
    lastRenderedRankLv = lv;
    if (ui) ui.showNotice(t('hud.rank_up', { lv, title: t(`rank.${lv}`) }), 'success');
    audioEngine.playFanfare();
    crazyBridge.happytime();
  } else {
    lastRenderedRankLv = lv;
  }
}

function syncGameplayState() {
  const locked = (ui ? ui.isAnyModalOpen() : false) || crazyBridge.adPending || adLocked;
  if (locked) {
    crazyBridge.gameplayStop();
  } else {
    crazyBridge.gameplayStart();
  }
}

function checkAndShowBailout() {
  if (!ui) return false;
  if (gameState.act !== 'act1') return false;
  if (act1Runtime.stageOverlay !== 'none') return false;
  if (gameState.episode && gameState.episode.winningCost > 0) return false;
  if (gameState.cash >= getCheapestUnlockedStartBid()) return false;
  if (getGalleryCount() > 0) {
    if (ui.activeModal !== 'gallery') ui.openModal('gallery');
    return true;
  }
  if (ui.activeModal !== 'bailout') ui.openModal('bailout');
  return true;
}

function claimBailout() {
  gameState.cash += 450;
  audioEngine.playCoin();
  if (ui) {
    ui.spawnMoneyFloat(450, ui.getHitRect('hud_cash'));
    ui.closeModal();
  }
  scheduleSave();
  checkRankUp();
}

function claimBailoutAd() {
  if (crazyBridge.adsDisabled) return;
  crazyBridge.requestRewardedAd({
    onFinished: () => {
      gameState.cash += 1600;
      audioEngine.playCoin();
      if (ui) {
        ui.spawnMoneyFloat(1600, ui.getHitRect('hud_cash'));
        ui.closeModal();
      }
      scheduleSave();
      checkRankUp();
    }
  });
}

function claimTicketVault(useAd = false) {
  const raw = gameState.ext?.ticketBoxCash || 0;
  if (raw <= 0) return;
  const applyClaim = (mult) => {
    const gain = Math.round(raw * mult);
    gameState.ext.ticketBoxCash = 0;
    gameState.cash += gain;
    audioEngine.playCoin();
    if (ui) {
      ui.spawnMoneyFloat(gain, ui.getHitRect('hud_cash'));
      ui.spawnCashBurst(gain);
    }
    saveStateNow();
    checkRankUp();
  };
  if (useAd && !crazyBridge.adsDisabled) {
    crazyBridge.requestRewardedAd({ onFinished: () => applyClaim(2) });
  } else {
    applyClaim(1);
  }
}

function applyLanguage(lang) {
  setLang(lang);
  document.documentElement.lang = getLang();
  if (ui) ui.clearTransient();
}

function switchActScreen(actName) {
  const nextAct = ['act1', 'act2', 'act3'].includes(actName) ? actName : 'act1';
  gameState.act = nextAct;
  if (ui) ui.clearTransient();
  audioEngine.stopScrub();
  scenePointerActive = false;

  if (activeScene && typeof activeScene.leave === 'function') {
    activeScene.leave();
  }
  activeScene = nextAct === 'act1' ? sceneAct1 : nextAct === 'act2' ? sceneAct2 : sceneAct3;

  checkRankUp();
  syncGameplayState();

  const token = ++sceneSwitchToken;
  const enterRes = activeScene && typeof activeScene.enter === 'function' ? activeScene.enter() : null;
  if (enterRes && typeof enterRes.then === 'function') {
    enterRes.then(() => {
      if (token !== sceneSwitchToken) return;
      checkRankUp();
      if (nextAct === 'act1') checkAndShowBailout();
    });
  } else if (nextAct === 'act1') {
    checkAndShowBailout();
  }
  scheduleSave();
  return enterRes;
}

function handleAct2Keydown(e) {
  if (gameState.act !== 'act2' || (ui && ui.isAnyModalOpen())) return false;
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return false;
  const toolMap = {
    Digit1: 'sponge',
    Digit2: 'deep',
    Digit3: 'polish',
    Digit4: 'surgery',
    Digit5: 'loupe',
    Digit6: 'uv'
  };
  if (toolMap[e.code]) {
    e.preventDefault();
    selectWorkshopTool(toolMap[e.code]);
    return true;
  }
  if (e.code === 'KeyF') {
    e.preventDefault();
    toggleFieldGuide();
    return true;
  }
  if (e.code === 'KeyG') {
    e.preventDefault();
    stampRelicDecision('genuine');
    return true;
  }
  if (e.code === 'KeyR') {
    e.preventDefault();
    stampRelicDecision('replica');
    return true;
  }
  if (e.code === 'Space' || e.code === 'Enter') {
    const ep = gameState.episode;
    if (!ep) return false;
    const allPtsDone = act2State.surgeryDoneFlags.length > 0 && act2State.surgeryDoneFlags.every(Boolean);
    if (!ep.workshop.surgeryDone && allPtsDone) {
      e.preventDefault();
      triggerSurgeryFinalAction();
      return true;
    }
    if (ep.workshop.playerStamp) {
      e.preventDefault();
      completeWorkshopToCounter();
      return true;
    }
  }
  return false;
}

function bindGlobalEvents(uiCanvas) {
  const toLocal = (e) => {
    const rect = uiCanvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    ptrNormX = Math.max(0, Math.min(1, x / w));
    ptrNormY = Math.max(0, Math.min(1, y / h));
    return { x, y };
  };

  uiCanvas.addEventListener('pointerdown', (e) => {
    audioEngine.init();
    if (adLocked) return;
    const { x, y } = toLocal(e);
    const res = ui.handlePointerDown(x, y);
    if (res.consumed || ui.isAnyModalOpen()) {
      scenePointerActive = false;
      return;
    }
    scenePointerActive = true;
    try {
      uiCanvas.setPointerCapture(e.pointerId);
    } catch (_) {}
    if (activeScene && typeof activeScene.handlePointerDown === 'function') {
      activeScene.handlePointerDown(e.clientX, e.clientY);
    }
  });

  uiCanvas.addEventListener('pointermove', (e) => {
    const { x, y } = toLocal(e);
    if (adLocked) return;
    const consumed = ui.handlePointerMove(x, y);
    if (ui.isAnyModalOpen()) return;
    if (scenePointerActive || !consumed) {
      if (activeScene && typeof activeScene.handlePointerMove === 'function') {
        activeScene.handlePointerMove(e.clientX, e.clientY);
      }
    }
  });

  const endPointer = (e) => {
    const { x, y } = toLocal(e);
    ui.handlePointerUp(x, y);
    if (scenePointerActive) {
      scenePointerActive = false;
      if (activeScene && typeof activeScene.handlePointerUp === 'function') {
        activeScene.handlePointerUp(e.clientX, e.clientY);
      }
    }
  };
  uiCanvas.addEventListener('pointerup', endPointer);
  uiCanvas.addEventListener('pointercancel', endPointer);

  uiCanvas.addEventListener(
    'wheel',
    (e) => {
      const { x, y } = toLocal(e);
      if (ui.handleWheel(x, y, e.deltaY)) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  uiCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('resize', () => {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    if (engine) engine.resize(w, h);
    if (ui) ui.resize(w, h);
  });

  window.addEventListener('keydown', (e) => {
    if (adLocked) return;
    if (e.code === 'Escape' && ui && ui.isAnyModalOpen()) {
      if (ui.activeModal !== 'bailout') {
        e.preventDefault();
        ui.closeModal();
      }
      return;
    }
    if (ui && ui.isAnyModalOpen()) return;
    handleAct1Keydown(e) || handleAct2Keydown(e) || handleAct3Keydown(e);
  });

  document.addEventListener('visibilitychange', () => {
    audioEngine.setExternalMuted(crazyBridge.isEffectivelyMuted());
    if (document.hidden) audioEngine.stopScrub();
  });
  window.addEventListener('blur', () => {
    audioEngine.stopScrub();
    if (scenePointerActive) {
      scenePointerActive = false;
      activeScene?.handlePointerUp?.();
    }
  });
  window.addEventListener('pagehide', saveStateNow);
  window.addEventListener('focus', syncGameplayState);
}

function startMainLoop() {
  if (rafId) cancelAnimationFrame(rafId);
  lastFrameTs = performance.now();

  const frame = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - lastFrameTs) / 1000));
    lastFrameTs = now;
    const paused = document.hidden || adLocked || (ui ? ui.isAnyModalOpen() : false);

    checkRankUp();

    if (activeScene && typeof activeScene.update === 'function') {
      activeScene.update(dt, now, paused);
    }
    if (engine) {
      engine.updateCamera(dt, ptrNormX, ptrNormY);
      engine.render();
    }
    if (ui) {
      ui.beginFrame(dt);
      ui.renderGlobalChrome(
        dt,
        activeScene && typeof activeScene.renderUI === 'function'
          ? (u, ctx, w, h, d) => activeScene.renderUI(u, ctx, w, h, d)
          : null
      );
    }
    rafId = requestAnimationFrame(frame);
  };
  rafId = requestAnimationFrame(frame);
}

async function bootstrap() {
  setLang(detectInitialLang());
  document.documentElement.lang = getLang();

  const glCanvas = document.getElementById('gl-canvas');
  const uiCanvas = document.getElementById('ui-canvas');
  engine = new Engine3D(glCanvas);
  ui = new UIRenderer(uiCanvas);
  ui.setLoadingProgress(0.15, false);

  sceneAct1 = new SceneAct1(engine);
  sceneAct2 = new SceneAct2(engine);
  sceneAct3 = new SceneAct3(engine);

  ui.configureHooks({
    onModalChange: syncGameplayState,
    onLanguageChange: applyLanguage,
    onReplayGuide: () => {
      gameState.tutorialDone = false;
      scheduleSave();
    },
    onResetCareer: () => {
      resetAllProgress();
      rollNewEpisode(0);
      switchActScreen('act2');
    },
    onRefreshHud: checkRankUp,
    onClaimBailout: (useAd) => (useAd ? claimBailoutAd() : claimBailout()),
    onClaimTickets: (useAd) => claimTicketVault(!!useAd)
  });

  configureAct1Hooks({
    onHudUpdate: checkRankUp,
    onEnterWorkshop: () => switchActScreen('act2'),
    onNotice: (msg, kind) => ui.showNotice(msg, kind),
    onMoneyFloat: (delta, rect) => ui.spawnMoneyFloat(delta, rect || ui.getHitRect('hud_cash')),
    onGavelSlam: () => sceneAct1.triggerGavelSlam(),
    onCheckBailout: checkAndShowBailout
  });

  configureAct2Hooks({
    onHudUpdate: checkRankUp,
    onEnterCounter: () => switchActScreen('act3'),
    onNotice: (msg, kind) => ui.showNotice(msg, kind),
    onMoneyFloat: (delta, rect) => ui.spawnMoneyFloat(delta, rect || ui.getHitRect('hud_cash')),
    onParticles: (kind, x720, y720, count) => sceneAct2.spawnWorkshopParticles(kind, x720, y720, count),
    onShake: (amt) => engine.addShake(amt),
    onGradeUp: () => {},
    onStampSlam: () => {}
  });

  configureAct3Hooks({
    onHudUpdate: checkRankUp,
    onNextEpisode: () => {
      startNewAuctionInChapter(gameState.currentChapter);
      switchActScreen('act1');
    },
    onNotice: (msg, kind) => ui.showNotice(msg, kind),
    onMoneyFloat: (delta, rect) => ui.spawnMoneyFloat(delta, rect || ui.getHitRect('hud_cash')),
    onCashBurst: (amount, fromRect) => ui.spawnCashBurst(amount, fromRect),
    onCashFountain: () => sceneAct3.spawnCashFountain(),
    onReaction: (kind) => {
      if (kind === 'tense') engine.addShake(0.28);
    },
    onOpenGallery: () => ui.openModal('gallery')
  });

  crazyBridge.bindListeners({
    onMuteChange: (muted) => audioEngine.setExternalMuted(muted),
    onGameLock: (locked) => {
      adLocked = !!locked;
      if (adLocked) audioEngine.stopScrub();
      syncGameplayState();
    }
  });

  bindGlobalEvents(uiCanvas);
  startMainLoop();

  await Promise.all([
    crazyBridge.init().then(() => {
      if (crazyBridge.sdkLocale) {
        setLang(detectInitialLang(crazyBridge.sdkLocale));
        document.documentElement.lang = getLang();
      }
    }),
    preloadBootAssets((ratio) => {
      ui.setLoadingProgress(0.15 + ratio * 0.8, false);
    })
  ]);

  const restored = loadSavedState();
  if (!restored || !gameState.episode) {
    rollNewEpisode(0);
    gameState.act = getUnlockStage() === 0 ? 'act2' : 'act1';
  }
  lastRenderedRankLv = gameState.reputationLv || 1;

  await switchActScreen(gameState.act);

  crazyBridge.loadingStop();
  ui.setLoadingProgress(1, true);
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
  getUnlockStage,
  crazyBridge,
  audioEngine,
  get engine() {
    return engine;
  },
  get ui() {
    return ui;
  },
  getUiSnapshot: () => (ui ? ui.getRenderedSnapshot() : null),
  clickUi: (id) => (ui ? ui.clickHitById(id) : false),
  projectAct1Hotspot: (idx) => {
    if (!sceneAct1 || !engine) return null;
    engine.camera.updateMatrixWorld();
    return sceneAct1.projectHotspotToScreen(idx);
  },
  projectAct2Point: (x720, y720) => {
    if (!sceneAct2 || !engine || !ui) return null;
    engine.camera.updateMatrixWorld();
    const wp = sceneAct2.uvToWorld(x720, y720);
    return sceneAct2._worldProjectToScreen(wp.x, wp.y, wp.z, ui.width, ui.height);
  },
  applyLanguage,
  switchActScreen,
  rollNewEpisode,
  startNewAuctionInChapter,
  getAct1Runtime,
  playerBid,
  playerBuyout,
  playerPass,
  triggerXrayScan,
  pullTarpOpen,
  proceedFromAct1,
  requestEmptyLockerRefundAd,
  selectWorkshopTool,
  scrubSurfaceAt: (x, y, arg3 = 160, arg4 = 260) =>
    typeof arg3 === 'string'
      ? scrubSurfaceAt(x, y, arg3, arg4)
      : handleAct2ActionAt(x, y, Number.isFinite(arg3) ? arg3 : 160),
  isPointOnRelic,
  requestWorkshopScratchRepairAd,
  triggerSurgeryFinalAction,
  getWorkshopSurgeryTargets,
  toggleFieldGuide,
  stampRelicDecision,
  completeWorkshopToCounter,
  selectCounterBuyer,
  playBargainingChip,
  submitCounterAsk,
  requestCuratorAdBoost,
  requestBuyerRescueAd,
  requestFraudWaiverAd,
  finalizeCounterSale,
  finalizeCounterEnshrine,
  proceedAfterCounterRecap,
  claimBailout,
  claimBailoutAd,
  claimTicketVault,
  openGalleryModal: () => ui?.openModal('gallery'),
  openShopModal: () => ui?.openModal('shop'),
  openContractsModal: () => ui?.openModal('contracts'),
  closeAllModals: () => ui?.closeModal(),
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
