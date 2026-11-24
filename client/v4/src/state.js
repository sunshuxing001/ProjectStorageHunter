import { crazyBridge, SAVE_STORAGE_KEY } from './sdk.js';
import {
  V4_DISTRICTS,
  V4_RELICS,
  V4_RELIC_KEYS,
  BUYER_PROFILES,
  UPGRADE_DEFS,
  getRelic
} from './catalog_v4.js';
import { getLang, setLang } from './i18n.js';

export const SAVE_SCHEMA_VERSION = 1;
export const UPGRADE_MAX_LEVEL = 5;
export const STARTING_CASH = 600;

export const UPGRADE_COSTS = {
  radius: UPGRADE_DEFS.radius.costs,
  power: UPGRADE_DEFS.power.costs,
  patience: UPGRADE_DEFS.patience.costs
};

function makeStarterEpisode() {
  const relic = getRelic('gramophone');
  return {
    id: 1,
    relicKey: 'gramophone',
    districtIdx: 0,
    isStarter: true,
    purchasePrice: 0,
    cleanLayers: { grime: 0, rust: 0, polish: 0 },
    scratches: 0,
    grade: null,
    appraisedValue: relic.baseValue,
    soldPrice: 0,
    auctionWon: true,
    buyerId: 'arthur'
  };
}

function createDefaultState() {
  return {
    version: SAVE_SCHEMA_VERSION,
    cash: STARTING_CASH,
    upgrades: {
      radius: 1,
      power: 1,
      patience: 1
    },
    collection: {},
    episodesCompleted: 0,
    tutorialDone: false,
    act: 'workshop',
    lang: getLang(),
    lastRelicKey: 'gramophone',
    episode: makeStarterEpisode()
  };
}

export const gameState = createDefaultState();

let _saveTimer = null;

export function getUpgradeCost(id, currentLevel = null) {
  const def = UPGRADE_DEFS[id];
  if (!def) return null;
  const lv = currentLevel == null ? (gameState.upgrades[id] || 1) : currentLevel;
  if (lv >= def.maxLevel) return null;
  return def.costs[lv] ?? null;
}

export function getUpgradeEffect(id, level = null) {
  const def = UPGRADE_DEFS[id];
  if (!def) return 1;
  const lv = Math.max(1, Math.min(def.maxLevel, level == null ? (gameState.upgrades[id] || 1) : level));
  return def.values[lv - 1];
}

export function getPatienceCapBonus(level = null) {
  const def = UPGRADE_DEFS.patience;
  const lv = Math.max(1, Math.min(def.maxLevel, level == null ? (gameState.upgrades.patience || 1) : level));
  return def.capBonus[lv - 1] || 0;
}

export function canAffordAnyUpgrade() {
  for (const id of ['radius', 'power', 'patience']) {
    const cost = getUpgradeCost(id);
    if (cost !== null && gameState.cash >= cost) return true;
  }
  return false;
}

export function buyUpgrade(id) {
  const cost = getUpgradeCost(id);
  if (cost === null) return { ok: false, reason: 'max' };
  if (gameState.cash < cost) return { ok: false, reason: 'no_cash', cost };
  gameState.cash = Math.round(gameState.cash - cost);
  gameState.upgrades[id] = Math.min(UPGRADE_MAX_LEVEL, (gameState.upgrades[id] || 1) + 1);
  saveStateNow();
  return { ok: true, level: gameState.upgrades[id], cost };
}

export function computeGrade(cleanRatio = 1, scratches = 0) {
  const c = Math.max(0, Math.min(1, Number(cleanRatio) || 0));
  const s = Math.max(0, Math.floor(Number(scratches) || 0));
  if (c >= 0.94 && s <= 1) return 'S';
  if (c >= 0.85 && s <= 3) return 'A';
  if (c >= 0.70 && s <= 6) return 'B';
  return 'C';
}

export function computeAppraisedValue(relicKey, grade = 'A', cleanRatio = 1) {
  const relic = getRelic(relicKey);
  const gradeMult = grade === 'S' ? 1.32 : (grade === 'A' ? 1.12 : (grade === 'B' ? 0.92 : 0.72));
  const cleanFactor = 0.85 + 0.15 * Math.max(0, Math.min(1, cleanRatio));
  const raw = relic.baseValue * gradeMult * cleanFactor;
  return Math.max(50, Math.round(raw / 10) * 10);
}

export function recordCollection(relicKey, grade) {
  if (!V4_RELICS[relicKey]) return false;
  if (grade !== 'S' && grade !== 'A') return false;
  const prev = gameState.collection[relicKey];
  if (prev === 'S') return false;
  if (prev === 'A' && grade === 'A') return false;
  gameState.collection[relicKey] = grade;
  scheduleSave();
  return true;
}

export function getCheapestStartBid() {
  let min = Infinity;
  for (const key of V4_RELIC_KEYS) {
    const r = V4_RELICS[key];
    if (r.startBid < min) min = r.startBid;
  }
  return Number.isFinite(min) ? min : 180;
}

export function ensureAuctionBailout() {
  const minBid = getCheapestStartBid();
  if (gameState.cash < minBid + 20) {
    gameState.cash += 250;
    saveStateNow();
    return 250;
  }
  return 0;
}

export function rollNewEpisode({ forceRelicKey = null, districtIdx = null, act = 'auction' } = {}) {
  const prevKey = gameState.episode?.relicKey || gameState.lastRelicKey || null;
  let chosenKey = forceRelicKey && V4_RELICS[forceRelicKey] ? forceRelicKey : null;

  if (!chosenKey) {
    // Unlock Seaport naturally once player has completed >= 2 episodes or has >= $900 cash
    const canUseSeaport = gameState.episodesCompleted >= 2 || gameState.cash >= 900;
    let pool = [];

    if (districtIdx !== null && V4_DISTRICTS[districtIdx]) {
      pool = [...V4_DISTRICTS[districtIdx].relicKeys];
    } else if (!canUseSeaport) {
      pool = [...V4_DISTRICTS[0].relicKeys];
    } else {
      // Weight affordable relics while mixing Suburban & Seaport
      const affordable = V4_RELIC_KEYS.filter((k) => V4_RELICS[k].startBid <= Math.max(320, gameState.cash * 0.72));
      pool = affordable.length >= 3 ? affordable : [...V4_DISTRICTS[0].relicKeys];
    }

    // Prefer uncollected relics and avoid immediate repeat
    const nonRepeat = pool.filter((k) => k !== prevKey);
    const candidates = nonRepeat.length > 0 ? nonRepeat : pool;
    const uncollected = candidates.filter((k) => !gameState.collection[k]);
    const finalPool = (uncollected.length > 0 && Math.random() < 0.72) ? uncollected : candidates;
    chosenKey = finalPool[Math.floor(Math.random() * finalPool.length)] || 'mechanic';
  }

  const relic = getRelic(chosenKey);
  const buyer = BUYER_PROFILES[Math.floor(Math.random() * BUYER_PROFILES.length)] || BUYER_PROFILES[0];
  const nextId = (gameState.episode?.id || 0) + 1;

  gameState.lastRelicKey = chosenKey;
  gameState.act = act;
  gameState.episode = {
    id: nextId,
    relicKey: chosenKey,
    districtIdx: relic.districtIdx,
    isStarter: false,
    purchasePrice: 0,
    cleanLayers: { grime: 0, rust: 0, polish: 0 },
    scratches: 0,
    grade: null,
    appraisedValue: relic.baseValue,
    soldPrice: 0,
    auctionWon: false,
    buyerId: buyer.id
  };

  scheduleSave();
  return gameState.episode;
}

export function startStarterEpisode() {
  gameState.act = 'workshop';
  gameState.episode = makeStarterEpisode();
  gameState.lastRelicKey = 'gramophone';
  return gameState.episode;
}

export function serializeState() {
  return JSON.stringify({
    version: SAVE_SCHEMA_VERSION,
    cash: Math.max(0, Math.round(gameState.cash)),
    upgrades: {
      radius: Math.max(1, Math.min(UPGRADE_MAX_LEVEL, gameState.upgrades.radius || 1)),
      power: Math.max(1, Math.min(UPGRADE_MAX_LEVEL, gameState.upgrades.power || 1)),
      patience: Math.max(1, Math.min(UPGRADE_MAX_LEVEL, gameState.upgrades.patience || 1))
    },
    collection: { ...gameState.collection },
    episodesCompleted: Math.max(0, Math.floor(gameState.episodesCompleted || 0)),
    tutorialDone: !!gameState.tutorialDone,
    act: ['workshop', 'counter', 'auction'].includes(gameState.act) ? gameState.act : 'workshop',
    lang: getLang(),
    lastRelicKey: gameState.lastRelicKey || 'gramophone',
    episode: gameState.episode
  });
}

export function saveStateNow() {
  if (_saveTimer) {
    clearTimeout(_saveTimer);
    _saveTimer = null;
  }
  try {
    crazyBridge.saveData(serializeState(), SAVE_STORAGE_KEY);
  } catch (_) {}
}

export function scheduleSave(delayMs = 300) {
  if (_saveTimer) clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    _saveTimer = null;
    saveStateNow();
  }, delayMs);
}

export function loadSavedState() {
  try {
    const raw = crazyBridge.loadData(SAVE_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return false;

    const defaults = createDefaultState();
    gameState.version = SAVE_SCHEMA_VERSION;
    gameState.cash = Number.isFinite(Number(parsed.cash)) ? Math.max(0, Math.round(Number(parsed.cash))) : defaults.cash;

    const u = parsed.upgrades || {};
    gameState.upgrades = {
      radius: Math.max(1, Math.min(UPGRADE_MAX_LEVEL, Math.floor(Number(u.radius) || 1))),
      power: Math.max(1, Math.min(UPGRADE_MAX_LEVEL, Math.floor(Number(u.power) || 1))),
      patience: Math.max(1, Math.min(UPGRADE_MAX_LEVEL, Math.floor(Number(u.patience) || 1)))
    };

    const col = {};
    if (parsed.collection && typeof parsed.collection === 'object') {
      for (const [k, v] of Object.entries(parsed.collection)) {
        if (V4_RELICS[k] && (v === 'S' || v === 'A')) col[k] = v;
      }
    }
    gameState.collection = col;
    gameState.episodesCompleted = Math.max(0, Math.floor(Number(parsed.episodesCompleted) || 0));
    gameState.tutorialDone = !!parsed.tutorialDone;
    gameState.act = ['workshop', 'counter', 'auction'].includes(parsed.act) ? parsed.act : 'workshop';
    gameState.lastRelicKey = V4_RELICS[parsed.lastRelicKey] ? parsed.lastRelicKey : 'gramophone';

    if (parsed.lang) {
      setLang(parsed.lang);
      gameState.lang = getLang();
    }

    if (parsed.episode && typeof parsed.episode === 'object' && V4_RELICS[parsed.episode.relicKey]) {
      const ep = parsed.episode;
      const relic = getRelic(ep.relicKey);
      gameState.episode = {
        id: Math.max(1, Math.floor(Number(ep.id) || 1)),
        relicKey: ep.relicKey,
        districtIdx: relic.districtIdx,
        isStarter: !!ep.isStarter,
        purchasePrice: Math.max(0, Math.round(Number(ep.purchasePrice) || 0)),
        cleanLayers: {
          grime: Math.max(0, Math.min(1, Number(ep.cleanLayers?.grime) || 0)),
          rust: Math.max(0, Math.min(1, Number(ep.cleanLayers?.rust) || 0)),
          polish: Math.max(0, Math.min(1, Number(ep.cleanLayers?.polish) || 0))
        },
        scratches: Math.max(0, Math.floor(Number(ep.scratches) || 0)),
        grade: ['S', 'A', 'B', 'C'].includes(ep.grade) ? ep.grade : null,
        appraisedValue: Math.max(50, Math.round(Number(ep.appraisedValue) || relic.baseValue)),
        soldPrice: Math.max(0, Math.round(Number(ep.soldPrice) || 0)),
        auctionWon: !!ep.auctionWon,
        buyerId: BUYER_PROFILES.some((b) => b.id === ep.buyerId) ? ep.buyerId : 'arthur'
      };
    } else {
      gameState.episode = makeStarterEpisode();
    }

    return true;
  } catch (_) {
    return false;
  }
}

export function resetAllProgress() {
  if (_saveTimer) {
    clearTimeout(_saveTimer);
    _saveTimer = null;
  }
  crazyBridge.removeData(SAVE_STORAGE_KEY);
  const fresh = createDefaultState();
  Object.assign(gameState, fresh);
  saveStateNow();
  return gameState;
}
