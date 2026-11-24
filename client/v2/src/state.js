import { CATALOG_V2 } from './catalog_data.js';
import { crazyBridge } from './sdk.js';
import {
  createDefaultExtensionState,
  normalizeExtensionState,
  getPrestigeValuationMultiplier,
  getPrestigeCharterCost,
  getPlayerHeatProfile
} from './extensions.js';

export const STATE_RANK_XP = [
  0, 120, 300, 620, 1100, 1800, 2750, 4000, 5600, 7600, 10200, 13500
];
export const STATE_TOOL_UPGRADE_COSTS = { 1: 450, 2: 1600, 3: 5800, 4: 22000, 5: 72000 };
export const STATE_SHOP_UPGRADE_COSTS = { 1: 650, 2: 2800, 3: 12500, 4: 48000, 5: 155000 };

export const STATE_VARIANCE_TABLE = [
  { id: 'standard', mult: 1.0, weight: 0.60 },
  { id: 'sleeper', mult: 1.65, weight: 0.25 },
  { id: 'mythic', mult: 2.80, weight: 0.15 }
];

const GRADE_ORDER = { D: 0, C: 1, B: 2, A: 3, S: 4 };

export const ALL_RIVAL_IDS = ['joe', 'elena', 'tex', 'baron', 'viper', 'milo'];

function createEmptyRivalGrudges() {
  return { joe: 0, elena: 0, tex: 0, baron: 0, viper: 0, milo: 0 };
}

export const gameState = {
  cash: 1200,
  reputationXp: 0,
  reputationLv: 1,
  toolTier: 1,
  shopTier: 1,
  currentChapter: 0,
  totalEpisodes: 0,
  tutorialDone: false,
  tutorialStep: 1,
  guildSeals: 0,
  gallery: {},
  curatedShowcase: [],
  commissions: [],
  rivalGrudges: createEmptyRivalGrudges(),
  ext: createDefaultExtensionState(),
  episode: null,
  act: 'act1',
  pendingRoyalties: 0,
  _saveTimer: null
};

export function getTotalRelicCount() {
  return Object.keys(CATALOG_V2.relics).length;
}

export function getUnlockStage() {
  if (gameState.tutorialDone || (gameState.totalEpisodes || 0) >= 2) return 2;
  if ((gameState.totalEpisodes || 0) === 1) return 1;
  return 0;
}

export function getGalleryCount() {
  return Object.keys(gameState.gallery).length;
}

export function isChapterUnlocked(chapterIdx) {
  if (chapterIdx <= 0) return true;
  const dist = CATALOG_V2.districts[chapterIdx];
  if (!dist) return false;
  const rule = dist.unlockRule || { rank: chapterIdx + 1, gallery: chapterIdx * 3 };
  return gameState.reputationLv >= rule.rank || getGalleryCount() >= rule.gallery;
}

export function getHighestUnlockedChapterIdx() {
  let highest = 0;
  for (let i = 0; i < CATALOG_V2.districts.length; i++) {
    if (isChapterUnlocked(i)) highest = i;
  }
  return highest;
}

export function getCompletedWingIds() {
  return CATALOG_V2.districts
    .filter((d) => Array.isArray(d.relicKeys) && d.relicKeys.length > 0 && d.relicKeys.every((k) => !!gameState.gallery[k]))
    .map((d) => d.id);
}

export function getRelicRoyalty(relicKey) {
  const entry = gameState.gallery[relicKey];
  if (!entry) return 0;
  const rate = 0.04 + (gameState.shopTier - 1) * 0.015;
  const isFeatured = Array.isArray(gameState.curatedShowcase) && gameState.curatedShowcase.includes(relicKey);
  const featMult = isFeatured ? 1.5 : 1.0;
  return Math.max(25, Math.round((entry.value * rate * featMult) / 5) * 5);
}

export function getTotalGalleryRoyaltyPerRound() {
  const keys = Object.keys(gameState.gallery);
  if (keys.length === 0) return 0;
  const base = keys.reduce((acc, k) => acc + getRelicRoyalty(k), 0);
  const completedWings = getCompletedWingIds().length;
  const bonusMult = 1 + completedWings * 0.25;
  return Math.round((base * bonusMult) / 5) * 5;
}

export function pruneCuratedShowcase() {
  if (!Array.isArray(gameState.curatedShowcase)) {
    gameState.curatedShowcase = [];
    return;
  }
  const seen = new Set();
  gameState.curatedShowcase = gameState.curatedShowcase
    .filter((rk) => !!gameState.gallery[rk] && !seen.has(rk) && (seen.add(rk), true))
    .slice(0, 3);
}

export function toggleShowcaseRelic(relicKey) {
  if (!gameState.gallery[relicKey]) return false;
  pruneCuratedShowcase();
  const idx = gameState.curatedShowcase.indexOf(relicKey);
  if (idx >= 0) {
    gameState.curatedShowcase.splice(idx, 1);
    return false;
  }
  if (gameState.curatedShowcase.length >= 3) {
    gameState.curatedShowcase.shift();
  }
  gameState.curatedShowcase.push(relicKey);
  return true;
}

export function getShowcaseSynergy() {
  pruneCuratedShowcase();
  const keys = gameState.curatedShowcase;
  if (keys.length < 2) {
    return { count: keys.length, priceMult: 1.0, bonusPct: 0, kind: 'none' };
  }
  const famCounts = {};
  const wingCounts = {};
  for (const rk of keys) {
    const r = CATALOG_V2.relics[rk];
    if (!r) continue;
    famCounts[r.materialFamily] = (famCounts[r.materialFamily] || 0) + 1;
    wingCounts[r.chapterIndex] = (wingCounts[r.chapterIndex] || 0) + 1;
  }
  const maxFam = Math.max(0, ...Object.values(famCounts));
  const maxWing = Math.max(0, ...Object.values(wingCounts));
  let bonus = 0;
  let kind = 'none';
  if (maxWing >= 3) {
    bonus = 0.16;
    kind = 'wing_trio';
  } else if (maxFam >= 3) {
    bonus = 0.14;
    kind = 'family_trio';
  } else if (maxWing >= 2) {
    bonus = 0.12;
    kind = 'wing_pair';
  } else if (maxFam >= 2) {
    bonus = 0.10;
    kind = 'family_pair';
  }
  return {
    count: keys.length,
    priceMult: 1 + bonus,
    bonusPct: Math.round(bonus * 100),
    kind
  };
}

export function addReputationXp(amount) {
  gameState.reputationXp = Math.max(0, gameState.reputationXp + Math.round(amount));
  let lv = 1;
  for (let i = 0; i < STATE_RANK_XP.length; i++) {
    if (gameState.reputationXp >= STATE_RANK_XP[i]) lv = i + 1;
  }
  const leveledUp = lv > gameState.reputationLv;
  gameState.reputationLv = lv;
  return leveledUp;
}

export function getNextRankXpTarget() {
  if (gameState.reputationLv >= STATE_RANK_XP.length) return null;
  return STATE_RANK_XP[gameState.reputationLv];
}

export function getEffectiveStartBid(relicKey) {
  const relic = CATALOG_V2.relics[relicKey];
  if (!relic) return 220;
  return relic.startBid;
}

export function getCheapestUnlockedStartBid() {
  let minBid = Infinity;
  for (let i = 0; i < CATALOG_V2.districts.length; i++) {
    if (!isChapterUnlocked(i)) continue;
    for (const rk of CATALOG_V2.districts[i].relicKeys) {
      minBid = Math.min(minBid, getEffectiveStartBid(rk));
    }
  }
  return Number.isFinite(minBid) ? minBid : 220;
}

function getAverageStartBidForChapter(chIdx) {
  const dist = CATALOG_V2.districts[chIdx] || CATALOG_V2.districts[0];
  if (!dist || !dist.relicKeys.length) return 280;
  const sum = dist.relicKeys.reduce((acc, rk) => acc + (CATALOG_V2.relics[rk]?.startBid || 280), 0);
  return Math.round(sum / dist.relicKeys.length);
}

export function getTodayDateKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function depositGalleryVisitorTips(roundRoyalties) {
  if (!roundRoyalties || roundRoyalties <= 0 || !gameState.ext) return 0;
  const tip = Math.max(15, Math.round((roundRoyalties * 0.35) / 5) * 5);
  const cap = Math.max(600, roundRoyalties * 18);
  const prev = gameState.ext.ticketBoxCash || 0;
  gameState.ext.ticketBoxCash = Math.min(cap, prev + tip);
  return gameState.ext.ticketBoxCash - prev;
}

function createCommissionFromTemplate(tpl, refChIdx, isDaily = false) {
  const baseRef = getAverageStartBidForChapter(refChIdx);
  const baseCash = Math.max(250, Math.round((baseRef * (tpl.rewardCashMult || 1.4)) / 5) * 5);
  const rewardCash = isDaily ? Math.round((baseCash * 2) / 5) * 5 : baseCash;
  const rewardSeals = (tpl.rewardSeals || 1) + (isDaily ? 1 : 0);
  return {
    uid: `ctr_${tpl.id}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    templateId: tpl.id,
    progress: 0,
    targetCount: tpl.targetCount || 1,
    rewardCash,
    rewardSeals,
    isDaily: !!isDaily
  };
}

export function ensureCommissionsPopulated() {
  const templates = CATALOG_V2.commissionTemplates || [];
  if (templates.length === 0) {
    gameState.commissions = [];
    return gameState.commissions;
  }
  const tplIds = new Set(templates.map((x) => x.id));
  if (!Array.isArray(gameState.commissions)) gameState.commissions = [];
  gameState.commissions = gameState.commissions.filter((c) => c && tplIds.has(c.templateId));

  const maxCh = getHighestUnlockedChapterIdx();
  const eligible = templates.filter((tpl) => (tpl.minChapter || 0) <= maxCh);
  const pool = eligible.length ? eligible : templates;

  while (gameState.commissions.length < 2) {
    const activeIds = new Set(gameState.commissions.map((c) => c.templateId));
    const candidates = pool.filter((tpl) => !activeIds.has(tpl.id));
    const pickFrom = candidates.length ? candidates : pool;
    const picked = pickFrom[Math.floor(Math.random() * pickFrom.length)];
    gameState.commissions.push(createCommissionFromTemplate(picked, maxCh, false));
  }

  const today = getTodayDateKey();
  if (gameState.ext && gameState.ext.dailyBountyDate !== today && gameState.commissions.length > 0) {
    const first = gameState.commissions[0];
    if (!first.isDaily) {
      first.rewardCash = Math.round(((first.rewardCash || 300) * 2) / 5) * 5;
      first.rewardSeals = (first.rewardSeals || 1) + 1;
      first.isDaily = true;
    }
    gameState.ext.dailyBountyDate = today;
  }
  return gameState.commissions;
}

export function getContractSwapCost() {
  const maxCh = getHighestUnlockedChapterIdx();
  return Math.max(75, Math.round((getAverageStartBidForChapter(maxCh) * 0.25) / 5) * 5);
}

export function refreshCommissionSlot(slotIdx) {
  ensureCommissionsPopulated();
  const templates = CATALOG_V2.commissionTemplates || [];
  if (!templates.length || slotIdx < 0 || slotIdx >= gameState.commissions.length) return false;
  const maxCh = getHighestUnlockedChapterIdx();
  const currentIds = new Set(gameState.commissions.map((c) => c.templateId));
  const pool = templates.filter((tpl) => (tpl.minChapter || 0) <= maxCh && !currentIds.has(tpl.id));
  const pickFrom = pool.length ? pool : templates;
  const picked = pickFrom[Math.floor(Math.random() * pickFrom.length)];
  gameState.commissions[slotIdx] = createCommissionFromTemplate(picked, maxCh);
  return true;
}

export function evaluateCommissions({ kind, ep = null, relic = null }) {
  ensureCommissionsPopulated();
  const templates = CATALOG_V2.commissionTemplates || [];
  const byId = Object.fromEntries(templates.map((t) => [t.id, t]));
  const completed = [];
  const kept = [];

  for (const c of gameState.commissions) {
    const tpl = byId[c.templateId];
    if (!tpl) continue;

    let match = false;
    const gRank = ep ? (GRADE_ORDER[ep.workshop?.grade] ?? 0) : 0;
    const minRank = GRADE_ORDER[tpl.minGrade || 'D'] ?? 0;

    if (tpl.kind === 'material_sale' && (kind === 'sale' || kind === 'gallery') && ep && relic) {
      match =
        ep.outcome !== 'counterfeit' &&
        ep.workshop?.playerStamp === 'genuine' &&
        relic.materialFamily === tpl.targetFamily &&
        gRank >= minRank;
    } else if (tpl.kind === 'zero_scratch' && (kind === 'sale' || kind === 'gallery') && ep) {
      match =
        ep.outcome !== 'counterfeit' &&
        ep.workshop?.playerStamp === 'genuine' &&
        (ep.workshop?.scratches || 0) === 0 &&
        gRank >= minRank;
    } else if (tpl.kind === 'honest_replica' && kind === 'sale' && ep) {
      match = ep.outcome === 'counterfeit' && ep.workshop?.playerStamp === 'replica';
    } else if (tpl.kind === 'bluff_trap' && kind === 'bluff_trap') {
      match = true;
    }

    if (match) {
      c.progress += 1;
    }

    if (c.progress >= c.targetCount) {
      const cashGain = c.rewardCash || 300;
      const sealGain = c.rewardSeals || 1;
      gameState.cash += cashGain;
      gameState.guildSeals += sealGain;
      addReputationXp(60 * sealGain);
      completed.push({ title: tpl.title, cash: cashGain, seals: sealGain });
    } else {
      kept.push(c);
    }
  }

  gameState.commissions = kept;
  ensureCommissionsPopulated();
  return completed;
}

export function decrementRivalGrudges() {
  for (const id of ALL_RIVAL_IDS) {
    if ((gameState.rivalGrudges[id] || 0) > 0) {
      gameState.rivalGrudges[id] = Math.max(0, gameState.rivalGrudges[id] - 1);
    }
  }
}

function pickWeightedFromDict(dict, chIdx, fallbackKey) {
  const entries = Object.values(dict || {}).filter((x) => (x.minChapter || 0) <= chIdx);
  if (!entries.length) return fallbackKey;
  const totalW = entries.reduce((acc, x) => acc + (x.weight || 1), 0);
  let r = Math.random() * totalW;
  for (const entry of entries) {
    r -= entry.weight || 1;
    if (r <= 0) return entry.id;
  }
  return entries[0].id;
}

function pickRandomKey(obj) {
  const keys = Object.keys(obj || {});
  if (!keys.length) return null;
  return keys[Math.floor(Math.random() * keys.length)];
}

export function getPrestigeValuationFactor() {
  return getPrestigeValuationMultiplier(gameState.ext);
}

export function getCharterCost() {
  return getPrestigeCharterCost(gameState.ext?.prestigeTier || 0);
}

export function rollNewEpisode(chapterIdx = gameState.currentChapter, forcedRelicKey = null, forcedOutcome = null) {
  const chIdx = isChapterUnlocked(chapterIdx) ? chapterIdx : 0;
  gameState.currentChapter = chIdx;
  const dist = CATALOG_V2.districts[chIdx];
  const pool = dist.relicKeys;

  const isFirstTutorial = gameState.totalEpisodes === 0 && !gameState.tutorialDone && !forcedRelicKey;
  let relicKey;
  if (forcedRelicKey && CATALOG_V2.relics[forcedRelicKey]) {
    relicKey = forcedRelicKey;
  } else if (isFirstTutorial) {
    relicKey = 'gramophone';
  } else {
    const recentList = Array.isArray(gameState.ext?.recentRelics) ? [...gameState.ext.recentRelics] : [];
    if (gameState.episode?.relicKey && recentList[recentList.length - 1] !== gameState.episode.relicKey) {
      recentList.push(gameState.episode.relicKey);
    }
    const recentSet = new Set(recentList.slice(-12));
    const chapterSet = new Set(pool);
    const freshChapter = pool.filter((k) => !recentSet.has(k));
    const allKeys = Object.keys(CATALOG_V2.relics);
    const freshCross = allKeys.filter((k) => !chapterSet.has(k) && !recentSet.has(k));

    let candidates;
    if (freshChapter.length > 0 && (freshCross.length === 0 || Math.random() < 0.45)) {
      candidates = freshChapter;
    } else if (freshCross.length > 0) {
      candidates = freshCross;
    } else {
      candidates = allKeys.filter((k) => k !== gameState.episode?.relicKey);
      if (candidates.length === 0) candidates = pool;
    }

    const weights = candidates.map((k) => {
      const meta = CATALOG_V2.relics[k];
      let w = gameState.gallery?.[k] ? 1.0 : 2.6;
      if (meta && isChapterUnlocked(meta.chapterIndex)) w *= 1.4;
      return w;
    });
    const totalWeight = weights.reduce((acc, w) => acc + w, 0);
    let pickRoll = Math.random() * totalWeight;
    relicKey = candidates[0];
    for (let i = 0; i < candidates.length; i++) {
      pickRoll -= weights[i];
      if (pickRoll <= 0) {
        relicKey = candidates[i];
        break;
      }
    }
  }
  if (gameState.ext) {
    const prevRecent = Array.isArray(gameState.ext.recentRelics) ? gameState.ext.recentRelics : [];
    gameState.ext.recentRelics = [...prevRecent.filter((k) => k !== relicKey), relicKey].slice(-12);
  }

  let outcome = forcedOutcome;
  if (!outcome) {
    if (isFirstTutorial) {
      outcome = 'authentic';
    } else {
      const r = Math.random();
      outcome = r < 0.58 ? 'authentic' : r < 0.85 ? 'counterfeit' : 'empty_junk';
    }
  }

  const mutatorId = isFirstTutorial
    ? 'standard'
    : pickWeightedFromDict(CATALOG_V2.auctionMutators, chIdx, 'standard');

  let variance = isFirstTutorial ? STATE_VARIANCE_TABLE[1] : STATE_VARIANCE_TABLE[0];
  if (outcome === 'authentic' && !isFirstTutorial) {
    if (mutatorId === 'estate_sealed') {
      variance = Math.random() < 0.6 ? STATE_VARIANCE_TABLE[1] : STATE_VARIANCE_TABLE[2];
    } else {
      const heatProf = getPlayerHeatProfile(gameState.ext, gameState.totalEpisodes);
      const stdCut = Math.max(0.50, 0.60 - heatProf.sleeperBoost);
      const sleepCut = Math.max(0.79, 0.85 - heatProf.sleeperBoost * 0.65);
      const vr = Math.random();
      if (vr < stdCut) variance = STATE_VARIANCE_TABLE[0];
      else if (vr < sleepCut) variance = STATE_VARIANCE_TABLE[1];
      else variance = STATE_VARIANCE_TABLE[2];
    }
  }

  const provenanceId =
    isFirstTutorial || outcome === 'empty_junk'
      ? 'standard_issue'
      : pickWeightedFromDict(CATALOG_V2.provenanceAffixes, chIdx, 'standard_issue');

  const hiddenCacheId =
    !isFirstTutorial && outcome !== 'empty_junk' && Math.random() < 0.28
      ? pickRandomKey(CATALOG_V2.hiddenCaches)
      : null;

  const relic = CATALOG_V2.relics[relicKey];
  const chapterAvgBid = getAverageStartBidForChapter(chIdx);
  const maxStartForYard = Math.max(chapterAvgBid * 1.45, 360);
  const valuationScale =
    forcedRelicKey || isFirstTutorial
      ? 1.0
      : relic.chapterIndex > chIdx && relic.startBid > maxStartForYard
        ? Math.max(0.0005, Math.min(1, chapterAvgBid / relic.startBid))
        : 1.0;
  const scaledStartBid = Math.max(40, Math.round((relic.startBid * valuationScale) / 5) * 5);
  const unitNumber = 101 + (gameState.totalEpisodes * 7 + Math.floor(Math.random() * 89)) % 890;

  ensureCommissionsPopulated();

  gameState.episode = {
    id: `ep_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    chapterIndex: chIdx,
    unitNumber,
    relicKey,
    outcome,
    varianceId: variance.id,
    varianceMult: variance.mult,
    mutatorId,
    provenanceId,
    hiddenCacheId,
    startBid: scaledStartBid,
    valuationScale,
    winningCost: 0,
    scrapEarned: 0,
    bountyEarned: 0,
    doubleHaulBonus: 0,
    doubleHaulTitle: null,
    cluesDiscovered: [false, false, false],
    scanned: false,
    seed: Math.floor(Math.random() * 999999) + 1,
    workshop: {
      grimeCleared: 0,
      patinaCleared: 0,
      polishPct: 0,
      scratches: 0,
      surgeryDone: false,
      surgerySteps: [],
      cacheFound: false,
      cacheBonus: 0,
      inspected: false,
      playerStamp: null, // 'genuine' | 'replica' | null
      grade: 'D',
      autoFinished: false,
      polishAutoFinished: false
    },
    counter: null
  };
  return gameState.episode;
}

export function serializeState() {
  if (gameState.ext) gameState.ext.lastActiveTs = Date.now();
  return JSON.stringify({
    v: 2,
    cash: gameState.cash,
    reputationXp: gameState.reputationXp,
    reputationLv: gameState.reputationLv,
    toolTier: gameState.toolTier,
    shopTier: gameState.shopTier,
    currentChapter: gameState.currentChapter,
    totalEpisodes: gameState.totalEpisodes,
    tutorialDone: gameState.tutorialDone,
    tutorialStep: gameState.tutorialStep,
    guildSeals: gameState.guildSeals,
    gallery: gameState.gallery,
    curatedShowcase: gameState.curatedShowcase,
    commissions: gameState.commissions,
    rivalGrudges: gameState.rivalGrudges,
    ext: gameState.ext,
    act: gameState.act,
    episode: gameState.episode
  });
}

export function saveStateNow() {
  if (gameState._saveTimer) {
    clearTimeout(gameState._saveTimer);
    gameState._saveTimer = null;
  }
  crazyBridge.saveData(serializeState());
}

export function scheduleSave() {
  if (gameState._saveTimer) clearTimeout(gameState._saveTimer);
  gameState._saveTimer = setTimeout(() => {
    gameState._saveTimer = null;
    crazyBridge.saveData(serializeState());
  }, 180);
}

export function loadSavedState() {
  const raw = crazyBridge.loadData();
  if (!raw) return false;
  try {
    const data = JSON.parse(raw);
    if (!data || data.v !== 2) return false;
    if (Number.isFinite(data.cash)) gameState.cash = Math.max(0, Math.round(data.cash));
    if (Number.isFinite(data.reputationXp)) gameState.reputationXp = Math.max(0, Math.round(data.reputationXp));
    if (Number.isFinite(data.reputationLv)) gameState.reputationLv = Math.max(1, Math.min(12, data.reputationLv));
    if (Number.isFinite(data.toolTier)) gameState.toolTier = Math.max(1, Math.min(6, data.toolTier));
    if (Number.isFinite(data.shopTier)) gameState.shopTier = Math.max(1, Math.min(6, data.shopTier));
    if (Number.isFinite(data.currentChapter)) {
      gameState.currentChapter = Math.max(0, Math.min(Math.max(0, CATALOG_V2.districts.length - 1), data.currentChapter));
    }
    if (Number.isFinite(data.totalEpisodes)) gameState.totalEpisodes = Math.max(0, Math.round(data.totalEpisodes));
    if (Number.isFinite(data.guildSeals)) gameState.guildSeals = Math.max(0, Math.round(data.guildSeals));
    gameState.tutorialDone = !!data.tutorialDone;
    gameState.tutorialStep = Number.isFinite(data.tutorialStep) ? data.tutorialStep : 1;
    if (data.gallery && typeof data.gallery === 'object') {
      gameState.gallery = data.gallery;
    }
    gameState.curatedShowcase = Array.isArray(data.curatedShowcase) ? data.curatedShowcase : [];
    pruneCuratedShowcase();
    gameState.commissions = Array.isArray(data.commissions) ? data.commissions : [];
    ensureCommissionsPopulated();
    if (data.rivalGrudges && typeof data.rivalGrudges === 'object') {
      const nextGrudges = createEmptyRivalGrudges();
      for (const id of ALL_RIVAL_IDS) {
        nextGrudges[id] = Math.max(0, Number(data.rivalGrudges[id]) || 0);
      }
      gameState.rivalGrudges = nextGrudges;
    } else {
      gameState.rivalGrudges = createEmptyRivalGrudges();
    }
    gameState.ext = normalizeExtensionState(data.ext);

    if (getGalleryCount() > 0 && gameState.ext.lastActiveTs > 0) {
      const elapsedSec = (Date.now() - gameState.ext.lastActiveTs) / 1000;
      if (elapsedSec >= 300) {
        const hrs = Math.min(4, elapsedSec / 3600);
        const perRound = getTotalGalleryRoyaltyPerRound();
        const offlineCash = Math.max(30, Math.round((perRound * hrs * 3.5) / 5) * 5);
        const cap = Math.max(600, perRound * 18);
        gameState.ext.ticketBoxCash = Math.min(cap, (gameState.ext.ticketBoxCash || 0) + offlineCash);
      }
    }
    gameState.ext.lastActiveTs = Date.now();

    if (data.episode && data.episode.relicKey && CATALOG_V2.relics[data.episode.relicKey]) {
      const ep = data.episode;
      if (!ep.mutatorId) ep.mutatorId = 'standard';
      if (!ep.provenanceId) ep.provenanceId = 'standard_issue';
      if (ep.hiddenCacheId === undefined) ep.hiddenCacheId = null;
      if (!Number.isFinite(ep.valuationScale) || ep.valuationScale <= 0) ep.valuationScale = 1.0;
      if (!ep.workshop) ep.workshop = {};
      if (ep.workshop.cacheFound === undefined) ep.workshop.cacheFound = false;
      if (ep.workshop.cacheBonus === undefined) ep.workshop.cacheBonus = 0;
      if (ep.workshop.polishAutoFinished === undefined) {
        ep.workshop.polishAutoFinished = (ep.workshop.polishPct || 0) >= 95;
      }
      gameState.episode = ep;
      gameState.act = ['act1', 'act2', 'act3'].includes(data.act) ? data.act : 'act1';
    } else {
      gameState.episode = null;
      gameState.act = !data.tutorialDone && (data.totalEpisodes || 0) === 0 ? 'act2' : 'act1';
    }
    return true;
  } catch (_) {
    return false;
  }
}

export function resetAllProgress() {
  gameState.cash = 1200;
  gameState.reputationXp = 0;
  gameState.reputationLv = 1;
  gameState.toolTier = 1;
  gameState.shopTier = 1;
  gameState.currentChapter = 0;
  gameState.totalEpisodes = 0;
  gameState.tutorialDone = false;
  gameState.tutorialStep = 1;
  gameState.guildSeals = 0;
  gameState.gallery = {};
  gameState.curatedShowcase = [];
  gameState.commissions = [];
  gameState.rivalGrudges = createEmptyRivalGrudges();
  gameState.ext = createDefaultExtensionState();
  gameState.episode = null;
  gameState.act = 'act2';
  ensureCommissionsPopulated();
  saveStateNow();
}
