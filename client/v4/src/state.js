import { crazyBridge, SAVE_STORAGE_KEY } from './sdk.js';
import {
  V4_DISTRICTS,
  V4_RELICS,
  V4_RELIC_KEYS,
  BUYER_PROFILES,
  UPGRADE_DEFS,
  PROVENANCE_AFFIXES,
  HIDDEN_CACHES,
  AUCTION_MUTATORS,
  COMMISSION_TEMPLATES,
  getRelic
} from './catalog_v4.js';
import { getLang, setLang } from './i18n.js';

export const SAVE_SCHEMA_VERSION = 1;
export const UPGRADE_MAX_LEVEL = 5;
export const STARTING_CASH = 600;
export const RANK_XP_THRESHOLDS = [0, 100, 260, 520, 900, 1450, 2150, 3000, 4100, 5500];

export const UPGRADE_COSTS = {
  radius: UPGRADE_DEFS.radius.costs,
  power: UPGRADE_DEFS.power.costs,
  patience: UPGRADE_DEFS.patience.costs,
  gallery: UPGRADE_DEFS.gallery.costs
};

function makeStarterEpisode() {
  const relic = getRelic('gramophone');
  return {
    id: 1,
    relicKey: 'gramophone',
    districtIdx: 0,
    isStarter: true,
    outcome: 'authentic',
    mutatorId: 'standard',
    provenanceId: 'standard_issue',
    hiddenCacheId: null,
    cacheFound: false,
    cacheBonus: 0,
    inspected: false,
    xrayUsed: false,
    xraySignal: 'intact',
    playerStamp: 'genuine',
    flawSpot: { nx: 0.5, ny: 0.5 },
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
      patience: 1,
      gallery: 1
    },
    collection: {},
    gallery: {},
    curatedShowcase: [],
    ticketBoxCash: 0,
    reputationXp: 0,
    reputationLv: 1,
    prestigeTier: 0,
    orthodoxPts: 0,
    syndicatePts: 0,
    rivalGrudges: { joe: 0, tex: 0 },
    stats: { scamsWon: 0, scamsCaught: 0, trapsSprung: 0, honestReplicas: 0, cachesFound: 0 },
    commissions: [],
    selectedDistrictIdx: 0,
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
  for (const id of ['radius', 'power', 'patience', 'gallery']) {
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

export function getPrestigeMultiplier() {
  const tier = Math.max(0, Math.round(Number(gameState.prestigeTier) || 0));
  return 1 + tier * 0.18;
}

export function getPrestigeCost() {
  const tier = Math.max(0, Math.round(Number(gameState.prestigeTier) || 0));
  return Math.round((25000 * Math.pow(1.65, tier)) / 100) * 100;
}

export function canTriggerPrestige() {
  return (gameState.cash || 0) >= getPrestigeCost() || getGalleryCount() >= 12;
}

export function triggerPrestigeCharter() {
  if (!canTriggerPrestige()) return { ok: false };
  gameState.prestigeTier = Math.min(99, Math.max(0, Math.round((gameState.prestigeTier || 0) + 1)));
  gameState.cash = STARTING_CASH;
  gameState.selectedDistrictIdx = 0;
  saveStateNow();
  return { ok: true, tier: gameState.prestigeTier, mult: getPrestigeMultiplier() };
}

export function ensureActiveCommissions() {
  if (!Array.isArray(gameState.commissions)) gameState.commissions = [];
  const validIds = new Set(COMMISSION_TEMPLATES.map((t) => t.id));
  gameState.commissions = gameState.commissions.filter((c) => c && validIds.has(c.id)).slice(0, 3);
  const used = new Set(gameState.commissions.map((c) => c.id));
  for (const tpl of COMMISSION_TEMPLATES) {
    if (gameState.commissions.length >= 3) break;
    if (used.has(tpl.id)) continue;
    gameState.commissions.push({
      id: tpl.id,
      progress: 0,
      target: tpl.target,
      rewardCash: tpl.rewardCash
    });
    used.add(tpl.id);
  }
  return gameState.commissions;
}

export function evaluateCommissions(event = {}) {
  const kind = event?.kind;
  if (!kind) return [];
  ensureActiveCommissions();
  const tplMap = Object.fromEntries(COMMISSION_TEMPLATES.map((t) => [t.id, t]));
  const completed = [];
  let dirty = false;

  for (let i = 0; i < gameState.commissions.length; i++) {
    const slot = gameState.commissions[i];
    const tpl = tplMap[slot.id];
    if (!tpl || tpl.kind !== kind) continue;
    slot.progress = Math.min(tpl.target, (slot.progress || 0) + 1);
    dirty = true;

    if (slot.progress >= tpl.target) {
      gameState.cash = Math.round((gameState.cash || 0) + tpl.rewardCash);
      addReputationXp(40);
      completed.push({ id: tpl.id, title: tpl.title, rewardCash: tpl.rewardCash });

      const activeIds = new Set(gameState.commissions.map((x) => x.id));
      const nextTpl = COMMISSION_TEMPLATES.find((t) => !activeIds.has(t.id) && t.id !== tpl.id)
        || COMMISSION_TEMPLATES.find((t) => t.id !== tpl.id)
        || tpl;
      gameState.commissions[i] = {
        id: nextTpl.id,
        progress: 0,
        target: nextTpl.target,
        rewardCash: nextTpl.rewardCash
      };
    }
  }
  if (dirty) scheduleSave();
  return completed;
}

export function computeAppraisedValue(relicKey, grade = 'A', cleanRatio = 1, playerStamp = 'genuine', ep = null) {
  const relic = getRelic(relicKey);
  const prestigeMult = getPrestigeMultiplier();
  if (playerStamp === 'replica') {
    return Math.max(45, Math.round((relic.baseValue * 0.36 * prestigeMult) / 5) * 5);
  }
  const gradeMult = grade === 'S' ? 1.32 : (grade === 'A' ? 1.12 : (grade === 'B' ? 0.92 : 0.72));
  const cleanFactor = 0.85 + 0.15 * Math.max(0, Math.min(1, cleanRatio));
  const targetEp = ep || gameState.episode;
  const affixMult = (targetEp && targetEp.inspected && targetEp.outcome === 'authentic' && targetEp.provenanceId)
    ? (PROVENANCE_AFFIXES[targetEp.provenanceId]?.mult || 1.0)
    : 1.0;
  const raw = relic.baseValue * gradeMult * cleanFactor * affixMult * prestigeMult;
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

export function getGalleryCount() {
  return Object.keys(gameState.gallery || {}).length;
}

export function getTotalRelicCount() {
  return V4_RELIC_KEYS.length;
}

export function isDistrictUnlocked(idx) {
  if (idx <= 0) return true;
  const d = V4_DISTRICTS[idx];
  if (!d) return false;
  const epReq = d.unlockEpisodes ?? idx * 2;
  const cashReq = d.unlockCash ?? idx * 900;
  const galReq = d.unlockGallery ?? idx * 2;
  return (
    (gameState.episodesCompleted || 0) >= epReq ||
    (gameState.cash || 0) >= cashReq ||
    getGalleryCount() >= galReq
  );
}

export function getUnlockedDistrictIndices() {
  const out = [];
  for (let i = 0; i < V4_DISTRICTS.length; i++) {
    if (isDistrictUnlocked(i)) out.push(i);
  }
  return out.length ? out : [0];
}

export function setSelectedDistrict(idx) {
  if (!V4_DISTRICTS[idx] || !isDistrictUnlocked(idx)) return false;
  gameState.selectedDistrictIdx = idx;
  scheduleSave();
  return true;
}

export function addReputationXp(amount) {
  const delta = Math.round(Number(amount) || 0);
  gameState.reputationXp = Math.max(0, Math.round((gameState.reputationXp || 0) + delta));
  let lv = 1;
  for (let i = 0; i < RANK_XP_THRESHOLDS.length; i++) {
    if (gameState.reputationXp >= RANK_XP_THRESHOLDS[i]) lv = i + 1;
  }
  const leveledUp = lv > (gameState.reputationLv || 1);
  gameState.reputationLv = lv;
  return leveledUp;
}

export function addAlignmentPoints(kind, pts = 10) {
  const delta = Math.max(0, Math.round(Number(pts) || 0));
  if (delta <= 0) return;
  if (kind === 'syndicate') {
    gameState.syndicatePts = Math.max(0, Math.round((gameState.syndicatePts || 0) + delta));
  } else {
    gameState.orthodoxPts = Math.max(0, Math.round((gameState.orthodoxPts || 0) + delta));
  }
}

export function getAlignmentSummary() {
  const orthodox = Math.max(0, Math.round(gameState.orthodoxPts || 0));
  const syndicate = Math.max(0, Math.round(gameState.syndicatePts || 0));
  const total = orthodox + syndicate;
  const diff = orthodox - syndicate;
  let stance = 'neutral';
  if (total >= 20) {
    if (diff >= 15) stance = 'orthodox';
    else if (diff <= -15) stance = 'syndicate';
  }
  return {
    orthodox,
    syndicate,
    orthodoxPct: total > 0 ? Math.round((orthodox / total) * 100) : 50,
    syndicatePct: total > 0 ? Math.round((syndicate / total) * 100) : 50,
    stance
  };
}

export function recordRivalGrudge(rivalId, delta = 2) {
  if (!gameState.rivalGrudges || typeof gameState.rivalGrudges !== 'object') {
    gameState.rivalGrudges = { joe: 0, tex: 0 };
  }
  if (rivalId !== 'joe' && rivalId !== 'tex') return 0;
  const cur = Number(gameState.rivalGrudges[rivalId]) || 0;
  const next = Math.max(0, Math.min(6, Math.round(cur + delta)));
  gameState.rivalGrudges[rivalId] = next;
  return next;
}

export function decayRivalGrudges() {
  if (!gameState.rivalGrudges || typeof gameState.rivalGrudges !== 'object') {
    gameState.rivalGrudges = { joe: 0, tex: 0 };
    return;
  }
  for (const id of ['joe', 'tex']) {
    const cur = Number(gameState.rivalGrudges[id]) || 0;
    gameState.rivalGrudges[id] = Math.max(0, Math.round(cur - 1));
  }
}

export function recordTrickStat(key) {
  if (!gameState.stats || typeof gameState.stats !== 'object') {
    gameState.stats = { scamsWon: 0, scamsCaught: 0, trapsSprung: 0, honestReplicas: 0, cachesFound: 0 };
  }
  if (!['scamsWon', 'scamsCaught', 'trapsSprung', 'honestReplicas', 'cachesFound'].includes(key)) return 0;
  gameState.stats[key] = Math.max(0, Math.round((gameState.stats[key] || 0) + 1));
  return gameState.stats[key];
}

export function pruneCuratedShowcase() {
  if (!Array.isArray(gameState.curatedShowcase)) {
    gameState.curatedShowcase = [];
    return;
  }
  const seen = new Set();
  gameState.curatedShowcase = gameState.curatedShowcase
    .filter((rk) => Boolean(gameState.gallery?.[rk]) && !seen.has(rk) && (seen.add(rk), true))
    .slice(0, 3);
}

export function toggleShowcaseRelic(relicKey) {
  if (!gameState.gallery?.[relicKey]) return false;
  pruneCuratedShowcase();
  const idx = gameState.curatedShowcase.indexOf(relicKey);
  if (idx >= 0) {
    gameState.curatedShowcase.splice(idx, 1);
    scheduleSave();
    return false;
  }
  if (gameState.curatedShowcase.length >= 3) {
    gameState.curatedShowcase.shift();
  }
  gameState.curatedShowcase.push(relicKey);
  scheduleSave();
  return true;
}

export function getShowcaseSynergy() {
  pruneCuratedShowcase();
  const keys = gameState.curatedShowcase;
  if (keys.length < 2) {
    return { count: keys.length, priceMult: 1.0, bonusPct: 0 };
  }
  const distCounts = {};
  for (const rk of keys) {
    const r = V4_RELICS[rk];
    if (!r) continue;
    distCounts[r.districtIdx] = (distCounts[r.districtIdx] || 0) + 1;
  }
  const maxSameDist = Math.max(0, ...Object.values(distCounts));
  let bonus = 0;
  if (maxSameDist >= 3) bonus = 0.20;
  else if (maxSameDist >= 2) bonus = 0.12;
  else if (keys.length >= 3) bonus = 0.08;
  return {
    count: keys.length,
    priceMult: 1 + bonus,
    bonusPct: Math.round(bonus * 100)
  };
}

export function getRelicRoyalty(relicKey) {
  const entry = gameState.gallery?.[relicKey];
  if (!entry) return 0;
  const mult = getUpgradeEffect('gallery') || 1.0;
  const isFeatured = Array.isArray(gameState.curatedShowcase) && gameState.curatedShowcase.includes(relicKey);
  const featMult = isFeatured ? 1.5 : 1.0;
  return Math.max(15, Math.round((entry.value * 0.05 * mult * featMult) / 5) * 5);
}

export function getTotalGalleryRoyaltyPerRound() {
  const keys = Object.keys(gameState.gallery || {});
  if (keys.length === 0) return 0;
  const base = keys.reduce((acc, k) => acc + getRelicRoyalty(k), 0);
  const syn = getShowcaseSynergy();
  return Math.round((base * syn.priceMult) / 5) * 5;
}

export function enshrineRelic(relicKey, grade = 'A', appraisedValue = null) {
  const relic = V4_RELICS[relicKey];
  if (!relic) return { ok: false };
  if (!gameState.gallery || typeof gameState.gallery !== 'object') gameState.gallery = {};
  const val = Math.max(50, Math.round(Number(appraisedValue) || relic.baseValue));
  const prev = gameState.gallery[relicKey];
  const rankMap = { S: 4, A: 3, B: 2, C: 1 };
  const keepGrade = prev && (rankMap[prev.grade] || 0) > (rankMap[grade] || 0) ? prev.grade : grade;
  const keepVal = prev ? Math.max(prev.value || 0, val) : val;

  gameState.gallery[relicKey] = {
    grade: ['S', 'A', 'B', 'C'].includes(keepGrade) ? keepGrade : 'A',
    value: keepVal,
    districtIdx: relic.districtIdx,
    acquiredAt: prev?.acquiredAt || Date.now()
  };

  if (keepGrade === 'S' || keepGrade === 'A') {
    recordCollection(relicKey, keepGrade);
  }

  pruneCuratedShowcase();
  if (gameState.curatedShowcase.length < 3 && !gameState.curatedShowcase.includes(relicKey)) {
    gameState.curatedShowcase.push(relicKey);
  }

  addReputationXp(45 + (keepGrade === 'S' ? 30 : keepGrade === 'A' ? 15 : 5));
  saveStateNow();
  return { ok: true, entry: gameState.gallery[relicKey] };
}

export function sellGalleryRelic(relicKey) {
  const entry = gameState.gallery?.[relicKey];
  if (!entry) return { ok: false, cash: 0 };
  const sellVal = Math.max(40, Math.round(((entry.value || 200) * 0.85) / 5) * 5);
  delete gameState.gallery[relicKey];
  pruneCuratedShowcase();
  gameState.cash = Math.round((gameState.cash || 0) + sellVal);
  saveStateNow();
  return { ok: true, cash: sellVal };
}

export function collectGalleryRoundIncome() {
  const royalty = getTotalGalleryRoyaltyPerRound();
  if (royalty <= 0) return { royalty: 0, tipsAdded: 0 };
  const tip = Math.max(15, Math.round((royalty * 0.45) / 5) * 5);
  const cap = Math.max(500, royalty * 12);
  gameState.cash = Math.round((gameState.cash || 0) + royalty);
  gameState.ticketBoxCash = Math.min(cap, Math.round((gameState.ticketBoxCash || 0) + tip));
  saveStateNow();
  return { royalty, tipsAdded: tip };
}

export function claimTicketVault() {
  const amt = Math.max(0, Math.round(gameState.ticketBoxCash || 0));
  if (amt <= 0) return 0;
  gameState.ticketBoxCash = 0;
  gameState.cash = Math.round((gameState.cash || 0) + amt);
  saveStateNow();
  return amt;
}

function pickWeightedKey(dict, overrideId = null, filterFn = null) {
  if (overrideId && dict[overrideId]) return overrideId;
  const entries = Object.values(dict).filter((x) => (filterFn ? filterFn(x) : true));
  if (!entries.length) return Object.keys(dict)[0];
  const totalW = entries.reduce((acc, x) => acc + Math.max(0.01, Number(x.weight) || 1), 0);
  let r = Math.random() * totalW;
  for (const item of entries) {
    r -= Math.max(0.01, Number(item.weight) || 1);
    if (r <= 0) return item.id;
  }
  return entries[0].id;
}

export function rollXraySignal(outcome, hiddenCacheId = null, forceXraySignal = null) {
  if (forceXraySignal && ['dud', 'intact', 'seam'].includes(forceXraySignal)) {
    return forceXraySignal;
  }
  if (outcome === 'empty_junk') return 'dud';
  if (outcome === 'authentic') {
    if (hiddenCacheId) return Math.random() < 0.80 ? 'seam' : 'intact';
    return Math.random() < 0.90 ? 'intact' : 'seam';
  }
  // counterfeit: ~35% master forgery blends into 'intact', ~65% reveals internal splice 'seam'
  return Math.random() < 0.35 ? 'intact' : 'seam';
}

export function rollNewEpisode({
  forceRelicKey = null,
  districtIdx = null,
  act = 'auction',
  forceOutcome = null,
  forceMutator = null,
  forceAffix = null,
  forceCache = null,
  forceXraySignal = null
} = {}) {
  const prevKey = gameState.episode?.relicKey || gameState.lastRelicKey || null;
  let chosenKey = forceRelicKey && V4_RELICS[forceRelicKey] ? forceRelicKey : null;

  if (!chosenKey) {
    const unlocked = getUnlockedDistrictIndices();
    const preferredIdx =
      districtIdx !== null && isDistrictUnlocked(districtIdx)
        ? districtIdx
        : isDistrictUnlocked(gameState.selectedDistrictIdx)
          ? gameState.selectedDistrictIdx
          : unlocked[unlocked.length - 1];

    let pool = [...(V4_DISTRICTS[preferredIdx]?.relicKeys || V4_DISTRICTS[0].relicKeys)];
    if (districtIdx === null && preferredIdx === 0 && unlocked.length > 1 && Math.random() < 0.25) {
      const alt = unlocked[Math.floor(Math.random() * unlocked.length)];
      if (V4_DISTRICTS[alt]) pool = [...V4_DISTRICTS[alt].relicKeys];
    }

    // Prefer uncollected/ungalleried relics and avoid immediate repeat
    const nonRepeat = pool.filter((k) => k !== prevKey);
    const candidates = nonRepeat.length > 0 ? nonRepeat : pool;
    const unowned = candidates.filter((k) => !gameState.gallery?.[k] && !gameState.collection?.[k]);
    const finalPool = (unowned.length > 0 && Math.random() < 0.72) ? unowned : candidates;
    chosenKey = finalPool[Math.floor(Math.random() * finalPool.length)] || 'mechanic';
  }

  const relic = getRelic(chosenKey);
  const buyer = BUYER_PROFILES[Math.floor(Math.random() * BUYER_PROFILES.length)] || BUYER_PROFILES[0];
  const nextId = (gameState.episode?.id || 0) + 1;
  const rOut = Math.random();
  const validForce = ['authentic', 'counterfeit', 'empty_junk'].includes(forceOutcome) ? forceOutcome : null;
  const outcome = validForce || (rOut < 0.58 ? 'authentic' : (rOut < 0.90 ? 'counterfeit' : 'empty_junk'));
  const mutatorId = pickWeightedKey(AUCTION_MUTATORS, forceMutator);
  const provenanceId = outcome === 'authentic'
    ? pickWeightedKey(PROVENANCE_AFFIXES, forceAffix, mutatorId === 'estate_sealed' ? (a) => a.mult >= 1.38 : null)
    : 'standard_issue';
  const cacheKeys = Object.keys(HIDDEN_CACHES);
  const hiddenCacheId = (forceCache && HIDDEN_CACHES[forceCache])
    ? forceCache
    : (outcome !== 'empty_junk' && Math.random() < 0.38 ? cacheKeys[Math.floor(Math.random() * cacheKeys.length)] : null);
  const xraySignal = rollXraySignal(outcome, hiddenCacheId, forceXraySignal);

  gameState.lastRelicKey = chosenKey;
  gameState.act = act;
  gameState.episode = {
    id: nextId,
    relicKey: chosenKey,
    districtIdx: relic.districtIdx,
    isStarter: false,
    outcome,
    mutatorId,
    provenanceId,
    hiddenCacheId,
    cacheFound: false,
    cacheBonus: 0,
    inspected: false,
    xrayUsed: false,
    xraySignal,
    playerStamp: null,
    flawSpot: {
      nx: 0.36 + ((nextId * 37) % 29) / 100,
      ny: 0.36 + ((nextId * 53) % 29) / 100
    },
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
  ensureActiveCommissions();
  return gameState.episode;
}

export function serializeState() {
  pruneCuratedShowcase();
  return JSON.stringify({
    version: SAVE_SCHEMA_VERSION,
    cash: Math.max(0, Math.round(gameState.cash)),
    upgrades: {
      radius: Math.max(1, Math.min(UPGRADE_MAX_LEVEL, gameState.upgrades.radius || 1)),
      power: Math.max(1, Math.min(UPGRADE_MAX_LEVEL, gameState.upgrades.power || 1)),
      patience: Math.max(1, Math.min(UPGRADE_MAX_LEVEL, gameState.upgrades.patience || 1)),
      gallery: Math.max(1, Math.min(UPGRADE_MAX_LEVEL, gameState.upgrades.gallery || 1))
    },
    collection: { ...gameState.collection },
    gallery: { ...(gameState.gallery || {}) },
    curatedShowcase: [...(gameState.curatedShowcase || [])],
    ticketBoxCash: Math.max(0, Math.round(gameState.ticketBoxCash || 0)),
    reputationXp: Math.max(0, Math.round(gameState.reputationXp || 0)),
    reputationLv: Math.max(1, Math.min(RANK_XP_THRESHOLDS.length, gameState.reputationLv || 1)),
    prestigeTier: Math.max(0, Math.round(gameState.prestigeTier || 0)),
    orthodoxPts: Math.max(0, Math.round(gameState.orthodoxPts || 0)),
    syndicatePts: Math.max(0, Math.round(gameState.syndicatePts || 0)),
    rivalGrudges: {
      joe: Math.max(0, Math.min(6, Math.round(gameState.rivalGrudges?.joe || 0))),
      tex: Math.max(0, Math.min(6, Math.round(gameState.rivalGrudges?.tex || 0)))
    },
    stats: {
      scamsWon: Math.max(0, Math.round(gameState.stats?.scamsWon || 0)),
      scamsCaught: Math.max(0, Math.round(gameState.stats?.scamsCaught || 0)),
      trapsSprung: Math.max(0, Math.round(gameState.stats?.trapsSprung || 0)),
      honestReplicas: Math.max(0, Math.round(gameState.stats?.honestReplicas || 0)),
      cachesFound: Math.max(0, Math.round(gameState.stats?.cachesFound || 0))
    },
    commissions: ensureActiveCommissions(),
    selectedDistrictIdx: Math.max(0, Math.min(V4_DISTRICTS.length - 1, gameState.selectedDistrictIdx || 0)),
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
      patience: Math.max(1, Math.min(UPGRADE_MAX_LEVEL, Math.floor(Number(u.patience) || 1))),
      gallery: Math.max(1, Math.min(UPGRADE_MAX_LEVEL, Math.floor(Number(u.gallery) || 1)))
    };

    const col = {};
    if (parsed.collection && typeof parsed.collection === 'object') {
      for (const [k, v] of Object.entries(parsed.collection)) {
        if (V4_RELICS[k] && (v === 'S' || v === 'A')) col[k] = v;
      }
    }
    gameState.collection = col;

    const gal = {};
    if (parsed.gallery && typeof parsed.gallery === 'object') {
      for (const [k, entry] of Object.entries(parsed.gallery)) {
        if (V4_RELICS[k] && entry && typeof entry === 'object') {
          gal[k] = {
            grade: ['S', 'A', 'B', 'C'].includes(entry.grade) ? entry.grade : 'A',
            value: Math.max(50, Math.round(Number(entry.value) || V4_RELICS[k].baseValue)),
            districtIdx: V4_RELICS[k].districtIdx,
            acquiredAt: Number(entry.acquiredAt) || Date.now()
          };
        }
      }
    }
    gameState.gallery = gal;
    gameState.curatedShowcase = Array.isArray(parsed.curatedShowcase) ? parsed.curatedShowcase : [];
    pruneCuratedShowcase();
    gameState.ticketBoxCash = Math.max(0, Math.round(Number(parsed.ticketBoxCash) || 0));
    gameState.reputationXp = Math.max(0, Math.round(Number(parsed.reputationXp) || 0));
    addReputationXp(0);
    gameState.prestigeTier = Math.max(0, Math.min(99, Math.round(Number(parsed.prestigeTier) || 0)));
    gameState.orthodoxPts = Math.max(0, Math.round(Number(parsed.orthodoxPts) || 0));
    gameState.syndicatePts = Math.max(0, Math.round(Number(parsed.syndicatePts) || 0));
    gameState.rivalGrudges = {
      joe: Math.max(0, Math.min(6, Math.round(Number(parsed.rivalGrudges?.joe) || 0))),
      tex: Math.max(0, Math.min(6, Math.round(Number(parsed.rivalGrudges?.tex) || 0)))
    };
    gameState.stats = {
      scamsWon: Math.max(0, Math.round(Number(parsed.stats?.scamsWon) || 0)),
      scamsCaught: Math.max(0, Math.round(Number(parsed.stats?.scamsCaught) || 0)),
      trapsSprung: Math.max(0, Math.round(Number(parsed.stats?.trapsSprung) || 0)),
      honestReplicas: Math.max(0, Math.round(Number(parsed.stats?.honestReplicas) || 0)),
      cachesFound: Math.max(0, Math.round(Number(parsed.stats?.cachesFound) || 0))
    };
    gameState.commissions = Array.isArray(parsed.commissions) ? parsed.commissions.map((c) => ({
      id: String(c?.id || ''),
      progress: Math.max(0, Math.round(Number(c?.progress) || 0)),
      target: Math.max(1, Math.round(Number(c?.target) || 1)),
      rewardCash: Math.max(50, Math.round(Number(c?.rewardCash) || 300))
    })) : [];
    ensureActiveCommissions();
    gameState.selectedDistrictIdx = Math.max(0, Math.min(V4_DISTRICTS.length - 1, Math.floor(Number(parsed.selectedDistrictIdx) || 0)));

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
      const safeOutcome = ['authentic', 'counterfeit', 'empty_junk'].includes(ep.outcome) ? ep.outcome : 'authentic';
      const safeStamp = ep.playerStamp === 'genuine' || ep.playerStamp === 'replica'
        ? ep.playerStamp
        : (ep.isStarter ? 'genuine' : null);
      gameState.episode = {
        id: Math.max(1, Math.floor(Number(ep.id) || 1)),
        relicKey: ep.relicKey,
        districtIdx: relic.districtIdx,
        isStarter: !!ep.isStarter,
        outcome: safeOutcome,
        mutatorId: AUCTION_MUTATORS[ep.mutatorId] ? ep.mutatorId : 'standard',
        provenanceId: PROVENANCE_AFFIXES[ep.provenanceId] ? ep.provenanceId : 'standard_issue',
        hiddenCacheId: HIDDEN_CACHES[ep.hiddenCacheId] ? ep.hiddenCacheId : null,
        cacheFound: !!ep.cacheFound,
        cacheBonus: Math.max(0, Math.round(Number(ep.cacheBonus) || 0)),
        inspected: !!ep.inspected,
        xrayUsed: !!ep.xrayUsed,
        xraySignal: ['dud', 'intact', 'seam'].includes(ep.xraySignal)
          ? ep.xraySignal
          : (safeOutcome === 'empty_junk' ? 'dud' : (HIDDEN_CACHES[ep.hiddenCacheId] ? 'seam' : 'intact')),
        playerStamp: safeStamp,
        flawSpot: {
          nx: Math.max(0.25, Math.min(0.75, Number(ep.flawSpot?.nx) || 0.5)),
          ny: Math.max(0.25, Math.min(0.75, Number(ep.flawSpot?.ny) || 0.5))
        },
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
