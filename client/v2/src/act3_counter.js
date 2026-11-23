import { CATALOG_V2 } from './catalog_data.js';
import { getAssetUrlByKey, getRelicImageUrl, isRelicSidewaysFlatlay } from './assets.js';
import { iconSvg } from './icons.js';
import { t, pickText } from './i18n.js';
import { audioEngine } from './audio.js';
import { crazyBridge } from './sdk.js';
import { recordEpisodePerformance } from './extensions.js';
import {
  gameState,
  STATE_TOOL_UPGRADE_COSTS,
  STATE_SHOP_UPGRADE_COSTS,
  addReputationXp,
  getGalleryCount,
  isChapterUnlocked,
  getTotalGalleryRoyaltyPerRound,
  depositGalleryVisitorTips,
  evaluateCommissions,
  decrementRivalGrudges,
  getShowcaseSynergy,
  pruneCuratedShowcase,
  getPrestigeValuationFactor,
  saveStateNow,
  scheduleSave
} from './state.js';
import { showNotice, spawnMoneyFloat, isAnyModalOpen, openGalleryModal } from './modals.js';

let act3Hooks = {
  onHudUpdate: () => {},
  onNextEpisode: () => {}
};

export function configureAct3Hooks(hooks) {
  act3Hooks = { ...act3Hooks, ...hooks };
}

function triggerAct3Reaction(kind) {
  const stage = document.getElementById('act3-buyer-stage');
  if (stage) {
    stage.classList.remove('react-happy', 'react-tense');
    void stage.offsetWidth;
    stage.classList.add(kind === 'happy' ? 'react-happy' : 'react-tense');
  }
  if (kind === 'happy') {
    const offerEl = document.getElementById('act3-offer-val');
    if (offerEl) {
      offerEl.classList.remove('offer-bump');
      void offerEl.offsetWidth;
      offerEl.classList.add('offer-bump');
    }
  }
}

const BUYER_PROFILES = {
  marcus: {
    id: 'marcus',
    favors: ['electronics', 'mechanical'],
    favChips: ['clean', 'cache'],
    detectChance: 0.50,
    basePatience: 3,
    anchorMult: 0.86,
    capMult: 1.15
  },
  victoria: {
    id: 'victoria',
    favors: ['canvas_wood', 'ceramic_jade'],
    favChips: ['clean', 'affix'],
    detectChance: 0.85,
    basePatience: 3,
    anchorMult: 1.04,
    capMult: 1.42
  },
  arthur: {
    id: 'arthur',
    favors: ['electronics', 'mechanical'],
    favChips: ['surgery', 'provenance'],
    detectChance: 0.62,
    basePatience: 4,
    anchorMult: 1.02,
    capMult: 1.38
  },
  helena: {
    id: 'helena',
    favors: ['ceramic_jade', 'canvas_wood', 'mechanical', 'electronics'],
    favChips: ['provenance', 'affix', 'surgery'],
    detectChance: 0.95,
    basePatience: 2,
    anchorMult: 1.10,
    capMult: 1.56
  },
  raven: {
    id: 'raven',
    favors: ['electronics', 'mechanical', 'ceramic_jade', 'canvas_wood'],
    favChips: ['cache', 'affix', 'synergy'],
    detectChance: 0.35,
    basePatience: 3,
    anchorMult: 0.98,
    capMult: 1.50
  }
};

function computeBaseAnchorValue(ep) {
  const relic = CATALOG_V2.relics[ep.relicKey];
  const vScale = ep.valuationScale || 1.0;
  const prestigeFactor = getPrestigeValuationFactor();
  if (ep.workshop.playerStamp === 'replica') {
    const honestBase = Math.max(relic.fakeVal * vScale * 1.85, (ep.startBid || relic.startBid * vScale || 200) * 0.58);
    return Math.max(45, Math.round((honestBase * prestigeFactor) / 5) * 5);
  }
  const affix = CATALOG_V2.provenanceAffixes?.[ep.provenanceId];
  const affixMult = !affix
    ? 1.0
    : ep.provenanceId === 'amateur_patch' && ep.workshop.surgeryDone
      ? affix.fixedMult || 1.34
      : affix.mult || 1.0;
  const showcaseBuff = getShowcaseSynergy().priceMult || 1.0;
  const gradeMult = { S: 1.32, A: 1.05, B: 0.78, C: 0.52, D: 0.28 }[ep.workshop.grade] || 0.5;
  const scratchPenalty = Math.max(0.55, 1 - ep.workshop.scratches * 0.06);
  const prestigeMult = 1 + (gameState.shopTier - 1) * 0.08 + (gameState.reputationLv - 1) * 0.04;
  return Math.max(
    40,
    Math.round(
      (relic.baseAppraised * vScale * ep.varianceMult * gradeMult * scratchPenalty * prestigeMult * affixMult * showcaseBuff * prestigeFactor) / 5
    ) * 5
  );
}

function buildEarnedChips(ep) {
  const w = ep.workshop;
  const avgClean = (w.grimeCleared + w.patinaCleared) * 0.5;
  const chips = [];
  if (avgClean >= 88 && w.polishPct >= 45) {
    chips.push({ id: 'clean', labelKey: 'act3.chip_clean', boost: 0.18, played: false });
  }
  if (w.surgeryDone) {
    chips.push({ id: 'surgery', labelKey: 'act3.chip_surgery', boost: 0.22, played: false });
  }
  if (w.playerStamp === 'genuine') {
    chips.push({ id: 'provenance', labelKey: 'act3.chip_provenance', boost: 0.32, played: false });
  }
  if (w.inspected && ep.provenanceId && ep.provenanceId !== 'standard_issue') {
    chips.push({ id: 'affix', labelKey: 'act3.chip_affix', boost: 0.20, played: false });
  }
  if (w.cacheFound) {
    chips.push({ id: 'cache', labelKey: 'act3.chip_cache', boost: 0.24, played: false });
  }
  if (gameState.shopTier >= 2 || ep.varianceMult > 1.0) {
    chips.push({ id: 'synergy', labelKey: 'act3.chip_synergy', boost: 0.14, played: false });
  }
  return chips;
}

export function initAct3Stage() {
  const ep = gameState.episode;
  if (!ep) return;
  audioEngine.startBgm('salon');

  if (!ep.counter) {
    const relic = CATALOG_V2.relics[ep.relicKey];
    const baseAnchor = computeBaseAnchorValue(ep);
    const isReplicaStamped = ep.workshop.playerStamp === 'replica';
    const extraPatience = gameState.shopTier >= 3 ? 1 : 0;
    const affix = CATALOG_V2.provenanceAffixes?.[ep.provenanceId];
    const allowRaven =
      gameState.reputationLv >= 4 || ep.provenanceId === 'grey_provenance' || isReplicaStamped;

    const buyers = {};
    for (const [bId, prof] of Object.entries(BUYER_PROFILES)) {
      if (bId === 'raven' && !allowRaven) continue;
      const likesMat = prof.favors.includes(relic.materialFamily);
      const isHelenaBlocked = bId === 'helena' && !['S', 'A'].includes(ep.workshop.grade) && !isReplicaStamped;
      const favBoost = likesMat ? 1.12 : 0.94;
      let provFactor = affix?.buyerBias === bId ? 1.12 : 1.0;
      if (ep.provenanceId === 'grey_provenance') {
        if (bId === 'helena') provFactor = 0.82;
        else if (bId === 'raven') provFactor = 1.52;
      }

      const anchor = isReplicaStamped
        ? Math.round((baseAnchor * (bId === 'marcus' ? 1.2 : bId === 'raven' ? 1.12 : 0.55)) / 5) * 5
        : Math.round((baseAnchor * prof.anchorMult * favBoost * provFactor) / 5) * 5;
      const cap = isReplicaStamped
        ? Math.round((anchor * 1.25) / 5) * 5
        : Math.round((anchor * (prof.capMult / prof.anchorMult) * (isHelenaBlocked ? 0.85 : 1.0)) / 5) * 5;

      buyers[bId] = {
        id: bId,
        offer: Math.max(25, anchor),
        cap: Math.max(30, cap),
        patience: prof.basePatience + extraPatience,
        maxPatience: prof.basePatience + extraPatience,
        mood: isReplicaStamped && bId !== 'marcus' && bId !== 'raven' ? 'cold' : likesMat || bId === 'raven' ? 'curious' : 'cold',
        walked: false,
        adBoosted: false
      };
    }

    const defaultBuyer =
      ep.provenanceId === 'grey_provenance' && buyers.raven
        ? 'raven'
        : isReplicaStamped
          ? 'marcus'
          : ['S', 'A'].includes(ep.workshop.grade)
            ? 'helena'
            : relic.materialFamily === 'canvas_wood' || relic.materialFamily === 'ceramic_jade'
              ? 'victoria'
              : 'arthur';

    ep.counter = {
      baseAnchor,
      selectedBuyer: defaultBuyer,
      chips: buildEarnedChips(ep),
      chipsPlayedCount: 0,
      maxChips: gameState.shopTier >= 4 ? 3 : 2,
      buyers,
      settled: false,
      disposition: null,
      saleAmount: 0,
      royaltyEarned: 0,
      commissionEarned: 0,
      fraudMsg: ''
    };
  } else {
    if (!Number.isFinite(ep.counter.chipsPlayedCount)) {
      ep.counter.chipsPlayedCount = (ep.counter.chips || []).filter((x) => x.played).length;
    }
    if (!Number.isFinite(ep.counter.maxChips)) {
      ep.counter.maxChips = gameState.shopTier >= 4 ? 3 : 2;
    }
  }

  renderAct3UI();
  scheduleSave();
}

export function selectCounterBuyer(buyerId) {
  const ep = gameState.episode;
  if (!ep || !ep.counter || ep.counter.settled) return;
  if (!ep.counter.buyers[buyerId]) return;
  ep.counter.selectedBuyer = buyerId;
  audioEngine.playTone(620, 0.06, 'sine', 0.12);
  renderAct3UI();
  scheduleSave();
}

export function playBargainingChip(chipId) {
  const ep = gameState.episode;
  if (!ep || !ep.counter || ep.counter.settled) return;
  const c = ep.counter;
  const buyer = c.buyers[c.selectedBuyer];
  if (!buyer || buyer.walked) return;

  const maxChips = c.maxChips || 2;
  const used = c.chipsPlayedCount || 0;
  if (used >= maxChips) {
    showNotice(t('act3.chips_max_reached', { max: maxChips }), 'warn');
    return;
  }

  const chip = c.chips.find((x) => x.id === chipId);
  if (!chip || chip.played) return;
  chip.played = true;
  c.chipsPlayedCount = used + 1;

  const isFav = BUYER_PROFILES[buyer.id]?.favChips?.includes(chip.id);
  const effBoost = isFav ? chip.boost * 1.25 : chip.boost;
  const addOffer = Math.max(15, Math.round((buyer.offer * effBoost) / 5) * 5);
  buyer.offer += addOffer;
  buyer.cap += Math.round(addOffer * 1.15);
  if (buyer.mood === 'cold') buyer.mood = 'curious';
  else if (buyer.mood === 'curious') buyer.mood = 'eager';

  audioEngine.playChipSlide(isFav ? 1.08 : 1.0);
  spawnMoneyFloat(addOffer, document.getElementById('act3-offer-val'));
  renderAct3UI();
  triggerAct3Reaction('happy');
  scheduleSave();
}

export function submitCounterAsk(isBold = false) {
  const ep = gameState.episode;
  if (!ep || !ep.counter || ep.counter.settled) return;
  const c = ep.counter;
  const buyer = c.buyers[c.selectedBuyer];
  if (!buyer || buyer.walked || buyer.patience <= 0) return;

  const mult = isBold ? 1.26 : 1.12;
  const askPrice = Math.round((buyer.offer * mult) / 5) * 5;
  const patienceHit = isBold ? 2 : 1;
  let reaction = 'tense';

  if (askPrice <= buyer.cap) {
    buyer.offer = askPrice;
    buyer.mood = askPrice >= buyer.cap * 0.92 ? 'maxed' : 'eager';
    reaction = 'happy';
    audioEngine.playChipSlide(isBold ? 1.14 : 1.04);
    spawnMoneyFloat(askPrice - Math.round(askPrice / mult), document.getElementById('act3-offer-val'));
  } else {
    buyer.patience = Math.max(0, buyer.patience - patienceHit);
    audioEngine.playScratchWarn();
    if (buyer.patience <= 0) {
      buyer.walked = true;
      buyer.mood = 'walked';
      showNotice(t('act3.walkout', { name: t(`buyer.${buyer.id}.name`) }), 'warn');
    } else {
      buyer.mood = 'cold';
      showNotice(t('act3.pushback', { name: t(`buyer.${buyer.id}.name`) }), 'warn');
    }
  }
  renderAct3UI();
  triggerAct3Reaction(reaction);
  scheduleSave();
}

export function requestCuratorAdBoost() {
  const ep = gameState.episode;
  if (!ep || !ep.counter || ep.counter.settled || crazyBridge.adsDisabled) return;
  const buyer = ep.counter.buyers[ep.counter.selectedBuyer];
  if (!buyer || buyer.walked || buyer.adBoosted) return;

  crazyBridge.requestRewardedAd({
    onFinished: () => {
      buyer.adBoosted = true;
      const boost = Math.max(25, Math.round((buyer.offer * 0.25) / 5) * 5);
      buyer.offer += boost;
      buyer.cap += boost;
      buyer.mood = 'eager';
      audioEngine.playCoin();
      spawnMoneyFloat(boost, document.getElementById('act3-offer-val'));
      renderAct3UI();
      triggerAct3Reaction('happy');
      scheduleSave();
    }
  });
}

export function requestBuyerRescueAd() {
  const ep = gameState.episode;
  if (!ep || !ep.counter || ep.counter.settled || crazyBridge.adsDisabled) return;
  const buyer = ep.counter.buyers[ep.counter.selectedBuyer];
  if (!buyer || !buyer.walked || buyer.rescuedByAd) return;

  crazyBridge.requestRewardedAd({
    onFinished: () => {
      buyer.walked = false;
      buyer.rescuedByAd = true;
      buyer.patience = Math.min(buyer.maxPatience || 3, 2);
      buyer.mood = 'curious';
      audioEngine.playLoupeReveal(1.08);
      showNotice(t('act3.rescue_success', { name: t(`buyer.${buyer.id}.name`) }), 'success');
      renderAct3UI();
      scheduleSave();
    }
  });
}

export function requestFraudWaiverAd() {
  const ep = gameState.episode;
  const c = ep?.counter;
  if (!c || !c.settled || !c.fraudCaughtFine || c.fraudWaived || crazyBridge.adsDisabled) return;

  crazyBridge.requestRewardedAd({
    onFinished: () => {
      const fine = c.fraudCaughtFine;
      c.fraudWaived = true;
      c.saleAmount = 0;
      gameState.cash += fine;
      addReputationXp(45);
      c.fraudMsg = t('act3.fraud_waived_note');
      audioEngine.playCoin();
      spawnMoneyFloat(fine, document.getElementById('hud-cash-pill'));
      showNotice(c.fraudMsg, 'success');
      act3Hooks.onHudUpdate();
      renderAct3UI();
      saveStateNow();
    }
  });
}

export function finalizeCounterSale() {
  const ep = gameState.episode;
  if (!ep || !ep.counter || ep.counter.settled) return;
  const c = ep.counter;
  const relic = CATALOG_V2.relics[ep.relicKey];
  const allWalked = Object.values(c.buyers).every((b) => b.walked);
  const buyer = c.buyers[c.selectedBuyer];
  if ((!buyer || buyer.walked) && !allWalked) return;

  const vScale = ep.valuationScale || 1.0;
  let saleAmount = allWalked ? Math.max(15, Math.round(relic.fakeVal * vScale * 0.75)) : buyer.offer;
  let fraudMsg = '';
  let fraudCaughtFine = 0;
  let xpGain = allWalked ? 10 : ep.workshop.grade === 'S' ? 85 : ep.workshop.grade === 'A' ? 60 : 35;

  // Fraud check if counterfeit was stamped genuine
  if (!allWalked && ep.outcome === 'counterfeit' && ep.workshop.playerStamp === 'genuine') {
    const prof = BUYER_PROFILES[buyer.id];
    const caught = Math.random() < prof.detectChance;
    if (caught) {
      const penaltyBase = Math.max(ep.startBid || 0, ep.winningCost || 0);
      const fine = Math.max(80, Math.round((penaltyBase * 0.45) / 5) * 5);
      saleAmount = -fine;
      fraudCaughtFine = fine;
      xpGain = -45;
      fraudMsg = t('act3.fraud_caught', {
        name: t(`buyer.${buyer.id}.name`),
        fine: `$${fine.toLocaleString()}`
      });
      audioEngine.playScratchWarn();
      showNotice(fraudMsg, 'warn');
    } else {
      fraudMsg = t('act3.fraud_bluff_win', { name: t(`buyer.${buyer.id}.name`) });
      audioEngine.playCoin();
      showNotice(fraudMsg, 'success');
    }
  } else if (ep.outcome === 'counterfeit' && ep.workshop.playerStamp === 'replica') {
    xpGain += 65;
    fraudMsg = t('act3.honest_replica_win');
    audioEngine.playCoin();
    showNotice(fraudMsg, 'success');
  } else {
    if (ep.workshop.grade === 'S' || ep.varianceMult >= 2.0) {
      audioEngine.playFanfare();
    } else {
      audioEngine.playCoin();
    }
  }

  const royalties = getTotalGalleryRoyaltyPerRound();
  if (royalties > 0) depositGalleryVisitorTips(royalties);
  gameState.cash = Math.max(0, gameState.cash + saleAmount + royalties);

  if (ep.outcome !== 'counterfeit' && ep.workshop.inspected) {
    xpGain += CATALOG_V2.provenanceAffixes?.[ep.provenanceId]?.xpBonus || 0;
  }

  if (!allWalked && buyer) {
    if ((ep.outcome === 'counterfeit' && ep.workshop.playerStamp === 'genuine') || buyer.id === 'raven') {
      gameState.ext.syndicatePts += 15;
    } else if (ep.outcome === 'counterfeit' && ep.workshop.playerStamp === 'replica') {
      gameState.ext.orthodoxPts += 20;
    } else {
      gameState.ext.orthodoxPts += 10;
    }
  }

  const doneContracts = evaluateCommissions({ kind: 'sale', ep, relic });
  const commissionBonus = doneContracts.reduce((acc, item) => acc + item.cash, 0);
  for (const ct of doneContracts) {
    showNotice(t('modal.contract_complete', { title: pickText(ct.title), cash: ct.cash.toLocaleString(), seals: ct.seals }), 'success');
  }

  addReputationXp(xpGain);
  gameState.totalEpisodes += 1;
  const netProfit =
    saleAmount +
    (ep.scrapEarned || 0) +
    (ep.sideCaseVal || 0) +
    (ep.workshop.cacheBonus || 0) -
    (ep.winningCost || 0);
  recordEpisodePerformance(gameState.ext, !fraudCaughtFine && netProfit >= 0);
  if (!gameState.tutorialDone) gameState.tutorialDone = true;
  decrementRivalGrudges();

  if (saleAmount >= ep.winningCost * 1.6) {
    crazyBridge.happytime();
  }

  c.settled = true;
  c.disposition = 'sell';
  c.saleAmount = saleAmount;
  c.royaltyEarned = royalties;
  c.commissionEarned = commissionBonus;
  c.fraudMsg = fraudMsg;
  c.fraudCaughtFine = fraudCaughtFine;
  c.fraudWaived = false;

  const totalCashDelta = saleAmount + royalties + commissionBonus;
  if (totalCashDelta !== 0) {
    spawnMoneyFloat(totalCashDelta, document.getElementById('hud-cash-pill'));
  }
  act3Hooks.onHudUpdate();
  renderAct3UI();
  saveStateNow();
}

export function finalizeCounterEnshrine() {
  const ep = gameState.episode;
  if (!ep || !ep.counter || ep.counter.settled) return;
  if (ep.workshop.playerStamp === 'replica') {
    audioEngine.playScratchWarn();
    showNotice(t('act3.keep_rejected_replica'), 'warn');
    return;
  }
  if (ep.outcome === 'counterfeit') {
    ep.counter.galleryRejected = true;
    audioEngine.playScratchWarn();
    showNotice(t('act3.keep_rejected_fake'), 'warn');
    renderAct3UI();
    scheduleSave();
    return;
  }

  const c = ep.counter;
  const relic = CATALOG_V2.relics[ep.relicKey];
  const prevRoyalties = getTotalGalleryRoyaltyPerRound();
  const isFirstUnlock = !gameState.gallery[ep.relicKey];

  const storeVal = Math.max(c.baseAnchor, c.buyers[c.selectedBuyer]?.offer || c.baseAnchor);
  const existing = gameState.gallery[ep.relicKey];
  const gradeOrder = { D: 0, C: 1, B: 2, A: 3, S: 4 };
  const newRank = gradeOrder[ep.workshop.grade] ?? 0;
  const oldRank = gradeOrder[existing?.grade] ?? -1;
  if (!existing || storeVal > existing.value || newRank > oldRank) {
    gameState.gallery[ep.relicKey] = {
      grade: newRank >= oldRank ? ep.workshop.grade : existing.grade,
      certified: true,
      value: Math.max(existing?.value || 0, storeVal),
      varianceTag: ep.varianceId
    };
  }

  pruneCuratedShowcase();
  let autoFeatured = false;
  if (!gameState.curatedShowcase.includes(ep.relicKey) && gameState.curatedShowcase.length < 3) {
    gameState.curatedShowcase.push(ep.relicKey);
    autoFeatured = true;
  }

  if (prevRoyalties > 0) {
    depositGalleryVisitorTips(prevRoyalties);
    gameState.cash += prevRoyalties;
    spawnMoneyFloat(prevRoyalties, document.getElementById('hud-cash-pill'));
  }

  gameState.ext.orthodoxPts += 15;
  const affixXp = ep.workshop.inspected ? CATALOG_V2.provenanceAffixes?.[ep.provenanceId]?.xpBonus || 0 : 0;
  const doneContracts = evaluateCommissions({ kind: 'gallery', ep, relic });
  const commissionBonus = doneContracts.reduce((acc, item) => acc + item.cash, 0);
  for (const ct of doneContracts) {
    showNotice(t('modal.contract_complete', { title: pickText(ct.title), cash: ct.cash.toLocaleString(), seals: ct.seals }), 'success');
  }
  if (doneContracts.length === 0) {
    showNotice(
      t(autoFeatured ? 'act3.keep_success_featured' : isFirstUnlock ? 'act3.keep_success_gallery' : 'act3.keep_updated_gallery'),
      'success'
    );
  }

  addReputationXp(95 + affixXp);
  gameState.totalEpisodes += 1;
  recordEpisodePerformance(gameState.ext, true);
  if (!gameState.tutorialDone) gameState.tutorialDone = true;
  decrementRivalGrudges();
  if (isFirstUnlock) crazyBridge.happytime();
  audioEngine.playFanfare();

  c.settled = true;
  c.disposition = 'gallery';
  c.saleAmount = 0;
  c.royaltyEarned = prevRoyalties;
  c.commissionEarned = commissionBonus;

  act3Hooks.onHudUpdate();
  renderAct3UI();
  saveStateNow();
}

export function proceedAfterCounterRecap() {
  crazyBridge.notifyEpisodeCompleted();
  if (crazyBridge.canShowMidgameAd(gameState.totalEpisodes)) {
    crazyBridge.requestMidgameAd({ onFinished: () => act3Hooks.onNextEpisode() });
  } else {
    act3Hooks.onNextEpisode();
  }
}

function buildRecapGoalHtml() {
  const toolCost = STATE_TOOL_UPGRADE_COSTS[gameState.toolTier];
  const shopCost = STATE_SHOP_UPGRADE_COSTS[gameState.shopTier];
  const nextTool = toolCost ? { cost: toolCost, target: t('modal.tool_tier', { lv: gameState.toolTier + 1 }) } : null;
  const nextShop = shopCost ? { cost: shopCost, target: t('modal.shop_tier', { lv: gameState.shopTier + 1 }) } : null;
  const picked = nextTool && nextShop
    ? (nextTool.cost <= nextShop.cost ? nextTool : nextShop)
    : (nextTool || nextShop);

  if (picked) {
    const pct = Math.max(4, Math.min(100, Math.round((gameState.cash / Math.max(1, picked.cost)) * 100)));
    const left = Math.max(0, picked.cost - gameState.cash);
    const label = left === 0
      ? t('act3.goal_upgrade_ready', { target: picked.target })
      : t('act3.goal_upgrade_left', { target: picked.target, left: left.toLocaleString(), pct });
    return `<div class="recap-goal-box"><div>${iconSvg('star')} ${label}</div><div class="recap-goal-bar"><div class="recap-goal-fill" style="width:${pct}%"></div></div></div>`;
  }

  for (let i = 0; i < CATALOG_V2.districts.length; i++) {
    if (!isChapterUnlocked(i)) {
      const dist = CATALOG_V2.districts[i];
      const rule = dist.unlockRule || { rank: i + 1, gallery: i * 3 };
      const leftGal = Math.max(1, rule.gallery - getGalleryCount());
      const pct = Math.max(4, Math.min(100, Math.round((getGalleryCount() / Math.max(1, rule.gallery)) * 100)));
      const label = t('act3.goal_chapter_left', { name: pickText(dist.wingMeta), left: leftGal, rank: rule.rank });
      return `<div class="recap-goal-box"><div>${iconSvg('star')} ${label}</div><div class="recap-goal-bar"><div class="recap-goal-fill" style="width:${pct}%"></div></div></div>`;
    }
  }
  return '';
}

export function renderAct3UI() {
  const ep = gameState.episode;
  if (!ep || !ep.counter) return;
  const c = ep.counter;
  const relic = CATALOG_V2.relics[ep.relicKey];
  const buyer = c.buyers[c.selectedBuyer];

  const act3Screen = document.getElementById('screen-act3');
  const counterBg = getAssetUrlByKey('scene_counter');
  if (act3Screen && counterBg) {
    act3Screen.style.backgroundImage = `linear-gradient(180deg, rgba(16, 12, 9, 0.62), rgba(14, 10, 8, 0.88)), url("${counterBg}")`;
  }

  document.getElementById('act3-title').textContent = t('act3.title');
  const imgEl = document.getElementById('act3-relic-img');
  if (imgEl) {
    imgEl.src = getRelicImageUrl(ep.relicKey);
    imgEl.classList.toggle('relic-upright-rot', isRelicSidewaysFlatlay(ep.relicKey));
  }
  document.getElementById('act3-relic-name').textContent = pickText(relic.titles);

  const gBadge = document.getElementById('act3-grade-badge');
  if (gBadge) {
    gBadge.textContent = ep.workshop.grade;
    gBadge.className = `grade-badge g-${ep.workshop.grade.toLowerCase()}`;
  }

  const stampTag = document.getElementById('act3-stamp-tag');
  if (stampTag) {
    const isGen = ep.workshop.playerStamp === 'genuine';
    stampTag.className = `stamp-pill ${isGen ? 'genuine' : 'replica'}`;
    stampTag.textContent = isGen ? t('act2.stamp_real') : t('act2.stamp_fake');
  }

  const relicCard = document.querySelector('.act3-relic-card');
  if (relicCard) {
    relicCard.classList.toggle('grade-glow', ['S', 'A'].includes(ep.workshop.grade));
  }
  const marginPill = document.getElementById('act3-margin-pill');
  if (marginPill) {
    if (!c.settled && buyer && !buyer.walked && ep.winningCost > 0) {
      const estNet = buyer.offer - ep.winningCost;
      marginPill.hidden = false;
      marginPill.textContent = t('act3.margin_paid', {
        cost: ep.winningCost.toLocaleString(),
        sign: estNet >= 0 ? '+' : '-',
        net: Math.abs(estNet).toLocaleString()
      });
      marginPill.classList.toggle('pos', estNet >= 0);
      marginPill.classList.toggle('neg', estNet < 0);
    } else {
      marginPill.hidden = true;
    }
  }

  // Buyer selector cards — ZERO percentage range spoilers!
  const buyersWrap = document.getElementById('act3-buyers-list');
  if (buyersWrap) {
    buyersWrap.innerHTML = Object.keys(c.buyers)
      .map((bId) => {
        const b = c.buyers[bId];
        const sel = c.selectedBuyer === bId;
        const isReplicaStamped = ep.workshop.playerStamp === 'replica';
        const isPref = isReplicaStamped
          ? bId === 'marcus' || bId === 'raven'
          : BUYER_PROFILES[bId]?.favors.includes(relic.materialFamily) || (ep.provenanceId === 'grey_provenance' && bId === 'raven');
        return `
          <button type="button"
            class="buyer-card ${sel ? 'selected' : ''} ${b.walked ? 'walked' : ''} ${isPref ? 'preferred' : ''}"
            data-buyer-id="${bId}"
            ${c.settled ? 'disabled' : ''}>
            <img class="buyer-portrait" src="${getAssetUrlByKey(`buyer_${bId}`)}" alt="${t(`buyer.${bId}.name`)}" />
            <div class="buyer-meta">
              <div class="buyer-name-row">
                <span class="buyer-name">${t(`buyer.${bId}.name`)}</span>
                ${isPref ? `<span class="buyer-match-pill">${iconSvg('star')} ${t('act3.buyer_match')}</span>` : ''}
              </div>
              <div class="buyer-tag">${t(`buyer.${bId}.tag`)}</div>
              <div class="buyer-offer-line">${b.walked ? t('act3.mood_walked') : `$${b.offer.toLocaleString()}`}</div>
            </div>
          </button>
        `;
      })
      .join('');

    buyersWrap.querySelectorAll('[data-buyer-id]').forEach((btn) => {
      btn.addEventListener('click', () => selectCounterBuyer(btn.getAttribute('data-buyer-id')));
    });
  }

  // Active Desk vs Settled Ledger
  const deskPanel = document.getElementById('act3-negotiate-desk');
  const recapPanel = document.getElementById('act3-recap-ledger');
  if (c.settled) {
    deskPanel.hidden = true;
    recapPanel.hidden = false;
    const commEarned = c.commissionEarned || 0;
    const net = ep.scrapEarned + ep.bountyEarned + c.saleAmount + c.royaltyEarned + commEarned - ep.winningCost;
    const nextRoyalty = getTotalGalleryRoyaltyPerRound();
    const canWaive = c.fraudCaughtFine > 0 && !c.fraudWaived && !crazyBridge.adsDisabled;
    recapPanel.innerHTML = `
      <div class="recap-head">${iconSvg('coin')} ${t('act3.recap_title')}</div>
      ${c.fraudMsg ? `<div class="recap-fraud">${c.fraudMsg}</div>` : ''}
      ${canWaive ? `<button type="button" id="btn-act3-waive-fine" class="btn-primary-indigo">${iconSvg('video')} ${t('act3.btn_waive_fine_ad', { fine: c.fraudCaughtFine.toLocaleString() })}</button>` : ''}
      <div class="recap-rows">
        <div class="recap-row"><span>${t('act3.recap_cost')}</span><strong class="neg">-$${ep.winningCost.toLocaleString()}</strong></div>
        <div class="recap-row"><span>${t('act3.recap_scrap')}</span><strong class="pos">+$${(ep.scrapEarned + ep.bountyEarned).toLocaleString()}</strong></div>
        <div class="recap-row"><span>${t('act3.recap_sale')}</span><strong class="${c.disposition === 'gallery' || c.saleAmount >= 0 ? 'pos' : 'neg'}">${c.disposition === 'gallery' ? t('hud.gallery') : c.saleAmount >= 0 ? `+$${c.saleAmount.toLocaleString()}` : `-$${Math.abs(c.saleAmount).toLocaleString()}`}</strong></div>
        <div class="recap-row"><span>${t('act3.recap_royalty')}</span><strong class="pos">+$${c.royaltyEarned.toLocaleString()} (${nextRoyalty > 0 ? `$${nextRoyalty}${t('common.per_lot')}` : '$0'})</strong></div>
        ${commEarned > 0 ? `<div class="recap-row"><span>${t('act3.recap_commission')}</span><strong class="pos">+$${commEarned.toLocaleString()}</strong></div>` : ''}
        <div class="recap-row total"><span>${t('act3.recap_net')}</span><strong class="${net >= 0 ? 'pos' : 'neg'}">${net >= 0 ? '+' : '-'}$${Math.abs(net).toLocaleString()}</strong></div>
      </div>
      ${buildRecapGoalHtml()}
      ${c.disposition === 'gallery'
        ? `<div class="recap-actions">
             <button type="button" id="btn-act3-view-gallery" class="btn-secondary-slate">${iconSvg('vault')} ${t('act3.recap_open_gallery')}</button>
             <button type="button" id="btn-act3-next-ep" class="btn-primary-emerald">${iconSvg('arrow_right')} ${t('act3.recap_next')}</button>
           </div>`
        : `<button type="button" id="btn-act3-next-ep" class="btn-primary-emerald">${iconSvg('arrow_right')} ${t('act3.recap_next')}</button>`}
    `;
    document.getElementById('btn-act3-waive-fine')?.addEventListener('click', requestFraudWaiverAd);
    document.getElementById('btn-act3-view-gallery')?.addEventListener('click', openGalleryModal);
    document.getElementById('btn-act3-next-ep')?.addEventListener('click', proceedAfterCounterRecap);
    return;
  }

  deskPanel.hidden = false;
  recapPanel.hidden = true;

  // Buyer Hero Stage (large portrait + live reaction quote)
  const heroStage = document.getElementById('act3-buyer-stage');
  const heroImg = document.getElementById('act3-hero-portrait');
  const heroName = document.getElementById('act3-hero-name');
  const heroQuote = document.getElementById('act3-hero-quote');
  if (heroStage) {
    heroStage.className = `buyer-hero-stage mood-${buyer.mood}`;
  }
  if (heroImg) {
    heroImg.src = getAssetUrlByKey(`buyer_${buyer.id}`);
    heroImg.alt = t(`buyer.${buyer.id}.name`);
  }
  if (heroName) heroName.textContent = `${t(`buyer.${buyer.id}.name`)} · ${t(`buyer.${buyer.id}.tag`)}`;
  if (heroQuote) heroQuote.textContent = t(`buyer.${buyer.id}.line_${buyer.mood}`);

  // Active Buyer Thermometer & Patience
  document.getElementById('act3-offer-label').textContent = t('act3.current_offer');
  document.getElementById('act3-offer-val').textContent = buyer.walked ? '—' : `$${buyer.offer.toLocaleString()}`;
  const moodLabel = document.getElementById('act3-mood-pill');
  if (moodLabel) {
    moodLabel.textContent = t(`act3.mood_${buyer.mood}`);
    moodLabel.className = `mood-pill mood-${buyer.mood}`;
  }
  const thermoFill = document.getElementById('act3-thermo-fill');
  if (thermoFill) {
    const pctMap = { cold: 28, curious: 55, eager: 82, maxed: 100, walked: 0 };
    thermoFill.style.width = `${pctMap[buyer.mood] ?? 40}%`;
  }

  const pipsEl = document.getElementById('act3-patience-pips');
  if (pipsEl) {
    pipsEl.innerHTML = Array.from({ length: buyer.maxPatience }, (_, i) =>
      `<span class="p-pip ${i < buyer.patience ? 'on' : 'off'}"></span>`
    ).join('');
  }

  // Bargaining Chips (tactical limited slots + buyer taste match)
  const usedChips = c.chipsPlayedCount || 0;
  const maxChips = c.maxChips || 2;
  const slotsFull = usedChips >= maxChips;
  const buyerFavs = BUYER_PROFILES[buyer.id]?.favChips || [];
  document.getElementById('act3-chips-title').textContent = t('act3.chips_limit_title', {
    used: usedChips,
    max: maxChips
  });
  const chipsWrap = document.getElementById('act3-chips-tray');
  if (chipsWrap) {
    if (c.chips.length === 0) {
      chipsWrap.innerHTML = '<div class="chips-empty">—</div>';
    } else {
      chipsWrap.innerHTML = c.chips
        .map((ch) => {
          const isFav = buyerFavs.includes(ch.id);
          const effBoost = isFav ? ch.boost * 1.25 : ch.boost;
          const disabled = ch.played || buyer.walked || slotsFull;
          return `
          <button type="button"
            class="bargain-chip ${ch.played ? 'played' : ''} ${isFav && !ch.played ? 'fav-match' : ''}"
            data-chip-id="${ch.id}"
            ${isFav ? `title="${t('act3.chip_fav_hint')}"` : ''}
            ${disabled ? 'disabled' : ''}>
            ${iconSvg(isFav && !ch.played ? 'star' : 'chip')} ${t(ch.labelKey)} (+${Math.round(effBoost * 100)}%)
          </button>
        `;
        })
        .join('');
      chipsWrap.querySelectorAll('[data-chip-id]').forEach((btn) => {
        btn.addEventListener('click', () => playBargainingChip(btn.getAttribute('data-chip-id')));
      });
    }
  }

  // Action buttons
  const btnSteady = document.getElementById('btn-act3-steady');
  const btnBold = document.getElementById('btn-act3-bold');
  const btnAd = document.getElementById('btn-act3-ad');
  const btnRescue = document.getElementById('btn-act3-rescue');
  const btnSell = document.getElementById('btn-act3-sell');
  const btnKeep = document.getElementById('btn-act3-keep');

  if (btnSteady) {
    btnSteady.textContent = t('act3.btn_steady');
    btnSteady.disabled = buyer.walked || buyer.patience <= 0;
  }
  if (btnBold) {
    btnBold.textContent = t('act3.btn_bold');
    btnBold.disabled = buyer.walked || buyer.patience <= 0;
  }
  if (btnAd) {
    const showAd = !crazyBridge.adsDisabled && !buyer.adBoosted && !buyer.walked;
    btnAd.hidden = !showAd;
    btnAd.innerHTML = `${iconSvg('video')} ${t('act3.btn_curator_ad')}`;
  }
  if (btnRescue) {
    const showRescue = !crazyBridge.adsDisabled && buyer.walked && !buyer.rescuedByAd;
    btnRescue.hidden = !showRescue;
    btnRescue.innerHTML = `${iconSvg('video')} ${t('act3.btn_rescue_ad', { name: t(`buyer.${buyer.id}.name`) })}`;
  }
  if (btnSell) {
    const allWalked = Object.values(c.buyers).every((b) => b.walked);
    const fallbackScrap = Math.max(15, Math.round(relic.fakeVal * (ep.valuationScale || 1.0) * 0.75));
    const sellAmt = allWalked ? fallbackScrap : buyer.offer;
    btnSell.innerHTML = `${iconSvg('coin')} ${t('act3.btn_sell', { amt: sellAmt.toLocaleString() })}`;
    btnSell.disabled = buyer.walked && !allWalked;
  }
  if (btnKeep) {
    const estVal = Math.max(c.baseAnchor, buyer.offer);
    const estRoyalty = Math.max(25, Math.round((estVal * (0.04 + (gameState.shopTier - 1) * 0.015)) / 5) * 5);
    btnKeep.disabled = false;
    if (ep.workshop.playerStamp === 'replica') {
      btnKeep.classList.add('is-blocked');
      btnKeep.innerHTML = `${iconSvg('vault')} ${t('act3.btn_keep_replica_blocked')}`;
    } else if (c.galleryRejected) {
      btnKeep.classList.add('is-blocked');
      btnKeep.innerHTML = `${iconSvg('warn')} ${t('act3.btn_keep_fake_blocked')}`;
    } else {
      btnKeep.classList.remove('is-blocked');
      btnKeep.innerHTML = `${iconSvg('vault')} ${t('act3.btn_keep', { royalty: estRoyalty.toLocaleString() })}`;
    }
  }
}

export function handleAct3Keydown(e) {
  if (gameState.act !== 'act3' || isAnyModalOpen()) return false;
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return false;
  const tag = e.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return false;

  const ep = gameState.episode;
  if (!ep || !ep.counter) return false;
  if (ep.counter.settled) {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      proceedAfterCounterRecap();
      return true;
    }
    return false;
  }

  const chipIdxMap = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
  if (chipIdxMap[e.code] !== undefined) {
    const ch = ep.counter.chips[chipIdxMap[e.code]];
    if (ch && !ch.played) {
      e.preventDefault();
      playBargainingChip(ch.id);
      return true;
    }
  }
  if (e.code === 'KeyQ') {
    e.preventDefault();
    submitCounterAsk(false);
    return true;
  }
  if (e.code === 'KeyE') {
    e.preventDefault();
    submitCounterAsk(true);
    return true;
  }
  if (e.code === 'KeyS') {
    e.preventDefault();
    finalizeCounterSale();
    return true;
  }
  if (e.code === 'KeyK') {
    e.preventDefault();
    finalizeCounterEnshrine();
    return true;
  }
  return false;
}
