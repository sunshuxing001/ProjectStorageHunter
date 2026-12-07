import {
  V4_IMAGES,
  V4_AUDIO,
  preloadPriorityAssets,
  preloadSecondaryAssets
} from './assets_manifest.js';
import {
  V4_RELICS,
  V4_DISTRICTS,
  UPGRADE_DEFS,
  PROVENANCE_AFFIXES,
  HIDDEN_CACHES,
  AUCTION_MUTATORS,
  COMMISSION_TEMPLATES
} from './catalog_v4.js';
import {
  detectInitialLang,
  getLang,
  setLang,
  t
} from './i18n.js';
import { crazyBridge, RELEASE_MODE } from './sdk.js';
import { audioEngine } from './audio.js';
import {
  gameState,
  loadSavedState,
  saveStateNow,
  scheduleSave,
  resetAllProgress,
  rollNewEpisode,
  startStarterEpisode,
  ensureAuctionBailout,
  getCheapestStartBid,
  canAffordAnyUpgrade,
  enshrineRelic,
  claimTicketVault,
  getGalleryCount,
  getAlignmentSummary,
  triggerPrestigeCharter,
  evaluateCommissions,
  ensureActiveCommissions
} from './state.js';
import { StageEngine } from './stage_engine.js';
import { ShellUI } from './ui_modals.js';
import { SceneWorkshop } from './scene_workshop.js';
import { SceneAuction } from './scene_auction.js';
import { SceneCounter } from './scene_counter.js';

let engine = null;
let shell = null;
let scenes = {
  workshop: null,
  counter: null,
  auction: null
};
let activeSceneName = 'workshop';
let adLocked = false;
let audioUnlocked = false;

const SCENE_ORDER = { workshop: 0, counter: 1, auction: 2 };

function syncGameplayState() {
  const modalOpen = Boolean(shell && shell.isAnyModalOpen());
  const hidden = typeof document !== 'undefined' && document.hidden;
  const locked = modalOpen || crazyBridge.adPending || adLocked || hidden;
  if (engine) engine.setPaused(locked);
  if (locked) {
    crazyBridge.gameplayStop();
  } else {
    crazyBridge.gameplayStart();
  }
}

function unlockAudioOnGesture() {
  if (!audioUnlocked) {
    audioUnlocked = true;
    audioEngine.init();
    audioEngine.setExternalMuted(crazyBridge.isEffectivelyMuted());
    audioEngine.startBgm(activeSceneName);
  } else {
    audioEngine.init();
  }
}

function applyLanguage(lang) {
  const next = setLang(lang);
  gameState.lang = next;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = next;
  }
  shell?.refreshLocale();
  const curScene = scenes[activeSceneName];
  if (curScene) {
    if (typeof curScene.refreshLocale === 'function') {
      curScene.refreshLocale();
    } else if (typeof curScene.resize === 'function' && engine) {
      curScene.resize(engine.getLayout());
    }
  }
  scheduleSave();
  return next;
}

function switchScene(nextName, opts = {}) {
  const validName = ['workshop', 'counter', 'auction'].includes(nextName) ? nextName : 'workshop';
  const prevIdx = SCENE_ORDER[activeSceneName] ?? 0;
  const nextIdx = SCENE_ORDER[validName] ?? 0;
  const defaultDir = nextIdx === prevIdx ? 1 : ((nextIdx - prevIdx + 3) % 3 === 1 ? 1 : -1);

  audioEngine.stopScrub();
  shell?.closeModal();

  // Bailout safety: ensure player can never soft-lock upon entering Auction
  if (validName === 'auction') {
    if (!gameState.episode || gameState.episode.soldPrice > 0 || gameState.episode.isStarter) {
      rollNewEpisode({ act: 'auction' });
    }
    const bonus = ensureAuctionBailout();
    if (bonus > 0) {
      shell?.syncCash(true);
      shell?.spawnCashFloat(bonus);
      shell?.showToast(t('toast.bailout'), 'success', 2.4);
    }
  }

  gameState.act = validName;
  activeSceneName = validName;

  const targetScene = scenes[validName];
  if (engine && targetScene) {
    engine.transitionTo(targetScene, {
      name: validName,
      instant: Boolean(opts.instant),
      direction: opts.direction != null ? opts.direction : defaultDir,
      duration: opts.duration != null ? opts.duration : 0.45
    });
  }

  if (audioUnlocked) {
    audioEngine.startBgm(validName);
  }
  shell?.syncCash(false);
  syncGameplayState();
  scheduleSave();
  return validName;
}

function resetCareerFlow() {
  resetAllProgress();
  startStarterEpisode();
  shell?.clearTransient();
  shell?.snapCashNow();
  switchScene('workshop', { instant: false, direction: 1 });
  saveStateNow();
}

function bindGlobalListeners() {
  window.addEventListener('pointerdown', unlockAudioOnGesture, { passive: true });
  window.addEventListener('keydown', (e) => {
    unlockAudioOnGesture();
    if (adLocked) return;
    if (e.code === 'Escape' && shell && shell.isAnyModalOpen()) {
      e.preventDefault();
      shell.closeModal();
    }
  });

  document.addEventListener('visibilitychange', () => {
    audioEngine.setExternalMuted(crazyBridge.isEffectivelyMuted());
    if (document.hidden) {
      audioEngine.stopScrub();
      saveStateNow();
    }
    syncGameplayState();
  });

  window.addEventListener('blur', () => {
    audioEngine.stopScrub();
  });

  window.addEventListener('focus', () => {
    audioEngine.setExternalMuted(crazyBridge.isEffectivelyMuted());
    syncGameplayState();
  });

  window.addEventListener('pagehide', () => {
    saveStateNow();
  });
}

async function bootstrap() {
  const initialLang = detectInitialLang();
  setLang(initialLang);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = getLang();
  }

  engine = new StageEngine();
  await engine.init(document.getElementById('stage-root'));

  shell = new ShellUI(engine, audioEngine, {
    onModalChange: () => syncGameplayState(),
    onLanguageChange: (lang) => applyLanguage(lang),
    onUpgradesChanged: (id, level) => {
      const cur = scenes[activeSceneName];
      cur?.onUpgradesChanged?.(id, level);
    },
    onPrestigeCharter: () => {
      if (activeSceneName === 'auction') {
        rollNewEpisode({ districtIdx: 0, act: 'auction' });
        switchScene('auction', { instant: true });
      } else {
        shell?.syncCash(true);
      }
    },
    onResetCareer: () => resetCareerFlow()
  });
  shell.setLoadingProgress(0.12, false);

  crazyBridge.bindListeners({
    onMuteChange: (muted) => {
      audioEngine.setExternalMuted(muted);
      shell?.syncMuteButton();
    },
    onGameLock: (locked) => {
      adLocked = !!locked;
      if (adLocked) audioEngine.stopScrub();
      syncGameplayState();
    }
  });

  const sceneHooks = {
    switchScene: (name, opts) => switchScene(name, opts),
    openUpgradeModal: () => shell?.openUpgradeModal(),
    openMenuModal: () => shell?.openMenuModal(),
    openGalleryModal: () => shell?.openGalleryModal(),
    closeModal: () => shell?.closeModal(),
    showToast: (msg, kind, dur) => shell?.showToast(msg, kind, dur),
    spawnCashFloat: (delta) => shell?.spawnCashFloat(delta),
    syncCash: (pop) => shell?.syncCash(pop),
    getCashPillRect: () => shell?.getCashPillRect() || { x: 12, y: 6, w: 148, h: 44, cx: 86, cy: 28 }
  };

  scenes.workshop = new SceneWorkshop(engine, audioEngine, sceneHooks);
  scenes.counter = new SceneCounter(engine, audioEngine, sceneHooks);
  scenes.auction = new SceneAuction(engine, audioEngine, sceneHooks);
  for (const sc of Object.values(scenes)) {
    sc?.setHooks?.(sceneHooks);
  }

  bindGlobalListeners();

  // Parallel SDK init + Stage-0 priority asset preload (< 5 MB budget)
  await Promise.all([
    crazyBridge.init().then(() => {
      if (crazyBridge.sdkLocale) {
        const hasUrlOrStoredLang = (() => {
          try {
            if (new URLSearchParams(location.search).get('lang')) return true;
            if (localStorage.getItem('sh_v4_lang')) return true;
          } catch (_) {}
          return false;
        })();
        if (!hasUrlOrStoredLang) {
          setLang(detectInitialLang(crazyBridge.sdkLocale));
          if (typeof document !== 'undefined') document.documentElement.lang = getLang();
        }
      }
      audioEngine.setExternalMuted(crazyBridge.isEffectivelyMuted());
      shell?.syncMuteButton();
    }),
    preloadPriorityAssets((ratio) => {
      shell?.setLoadingProgress(0.12 + ratio * 0.84, false);
    })
  ]);

  // Load saved progress or boot directly into Stage-0 Gramophone Workshop (zero title screen!)
  const restored = loadSavedState();
  if (!restored || !gameState.episode) {
    startStarterEpisode();
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = getLang();
  }

  // Ensure initial scene relic image is warm before first paint
  const startRelicKey = gameState.episode?.relicKey || 'gramophone';
  if (startRelicKey !== 'gramophone') {
    await engine.ensureTexture(`relic_${startRelicKey}`);
  }

  shell.snapCashNow();
  shell.refreshLocale();

  const initialAct = ['workshop', 'counter', 'auction'].includes(gameState.act)
    ? gameState.act
    : 'workshop';
  switchScene(initialAct, { instant: true });

  shell.setLoadingProgress(1, true);
  crazyBridge.loadingStop();
  crazyBridge.gameplayStart();

  // Stream remaining V4 assets in gentle background batches
  preloadSecondaryAssets().catch(() => {});
}

window.__SH_V4__ = {
  RELEASE_MODE,
  V4_IMAGES,
  V4_AUDIO,
  V4_RELICS,
  V4_DISTRICTS,
  UPGRADE_DEFS,
  PROVENANCE_AFFIXES,
  HIDDEN_CACHES,
  AUCTION_MUTATORS,
  COMMISSION_TEMPLATES,
  gameState,
  get engine() {
    return engine;
  },
  get audio() {
    return audioEngine;
  },
  get audioEngine() {
    return audioEngine;
  },
  get sdk() {
    return crazyBridge;
  },
  get crazyBridge() {
    return crazyBridge;
  },
  get shell() {
    return shell;
  },
  get scenes() {
    return scenes;
  },
  switchScene,
  applyLanguage,
  openUpgradeModal: () => shell?.openUpgradeModal(),
  openMenuModal: () => shell?.openMenuModal(),
  openGalleryModal: () => shell?.openGalleryModal(),
  closeModal: () => shell?.closeModal(),
  enshrineRelic,
  claimTicketVault,
  getGalleryCount,
  rollNewEpisode,
  getAlignmentSummary,
  triggerPrestigeCharter,
  evaluateCommissions,
  ensureActiveCommissions,
  showToast: (msg, kind, dur) => shell?.showToast(msg, kind, dur),
  spawnCashFloat: (delta) => shell?.spawnCashFloat(delta),
  getAuditReport: () => (engine ? engine.getAuditReport() : null),
  clickUi: (id) => (engine ? engine.clickInteractive(id) : false),
  getActiveScene: () => activeSceneName,
  getActiveSceneInstance: () => (engine ? engine.activeScene : null),
  getCheapestStartBid,
  canAffordAnyUpgrade,
  resetAllProgress: () => resetCareerFlow(),
  saveStateNow
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    bootstrap().catch((err) => console.error('V4 bootstrap error:', err));
  });
} else {
  bootstrap().catch((err) => console.error('V4 bootstrap error:', err));
}
