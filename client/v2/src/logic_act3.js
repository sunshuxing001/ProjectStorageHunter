// Pure Act 3 Front Counter Negotiation, Buyer AI, Bargaining Chips & Settlement Logic (Zero DOM)
import { CATALOG_V2 } from './catalog_data.js';
import { t, pickText } from './i18n.js';
import { audioEngine } from './audio.js';
import { crazyBridge } from './sdk.js';
import { recordEpisodePerformance } from './extensions.js';
import {
  gameState,
  getUnlockStage,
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

export const act3State = {
  reaction: 'idle',
  reactionTimer: 0,
  offerPopTimer: 0,
  saleAnimTimer: 0
};

let act3Hooks = {
  onHudUpdate: () => {},
  onNextEpisode: () => {},
  onNotice: () => {},
  onMoneyFloat: () => {},
  onCashBurst: () => {},
  onCashFountain: () => {},
  onReaction: () => {},
  onOpenGallery: () => {}
};

export function configureAct3Hooks(hooks) {
  act3Hooks = { ...act3Hooks, ...hooks };
}

function triggerAct3Reaction(kind) {
  act3State.reaction = kind === 'happy' ? 'happy' : 'tense';
  act3State.reactionTimer = kind === 'happy' ? 0.85 : 0.72;
  if (kind === 'happy') {
    act3State.offerPopTimer = 0.55;
  }
  act3Hooks.onReaction(act3State.reaction);
}

export const BUYER_PROFILES = {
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

export function initAct3Logic() {
  const ep = gameState.episode;
  if (!ep) return;

  act3State.reaction = 'idle';
  act3State.reactionTimer = 0;
  act3State.offerPopTimer = 0;
  act3State.saleAnimTimer = 0;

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
      getUnlockStage() === 0
        ? 'arthur'
        : ep.provenanceId === 'grey_provenance' && buyers.raven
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
      fraudMsg: '',
      fraudCaughtFine: 0,
      fraudWaived: false,
      galleryRejected: false
    };
  } else {
    if (!Number.isFinite(ep.counter.chipsPlayedCount)) {
      ep.counter.chipsPlayedCount = (ep.counter.chips || []).filter((x) => x.played).length;
    }
    if (!Number.isFinite(ep.counter.maxChips)) {
      ep.counter.maxChips = gameState.shopTier >= 4 ? 3 : 2;
    }
  }

  scheduleSave();
}

export function selectCounterBuyer(buyerId) {
  const ep = gameState.episode;
  if (!ep || !ep.counter || ep.counter.settled) return;
  if (!ep.counter.buyers[buyerId]) return;
  ep.counter.selectedBuyer = buyerId;
  act3State.reaction = 'idle';
  act3State.reactionTimer = 0;
  audioEngine.playTone(620, 0.06, 'sine', 0.12);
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
    act3Hooks.onNotice(t('act3.chips_max_reached', { max: maxChips }), 'warn');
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
  act3Hooks.onMoneyFloat(addOffer);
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
  const prevOffer = buyer.offer;
  const askPrice = Math.round((prevOffer * mult) / 5) * 5;
  const patienceHit = isBold ? 2 : 1;
  let reaction = 'tense';

  if (askPrice <= buyer.cap) {
    buyer.offer = askPrice;
    buyer.mood = askPrice >= buyer.cap * 0.92 ? 'maxed' : 'eager';
    reaction = 'happy';
    audioEngine.playChipSlide(isBold ? 1.14 : 1.04);
    act3Hooks.onMoneyFloat(Math.max(5, askPrice - prevOffer));
  } else {
    buyer.patience = Math.max(0, buyer.patience - patienceHit);
    audioEngine.playScratchWarn();
    if (buyer.patience <= 0) {
      buyer.walked = true;
      buyer.mood = 'walked';
      act3Hooks.onNotice(t('act3.walkout', { name: t(`buyer.${buyer.id}.name`) }), 'warn');
    } else {
      buyer.mood = 'cold';
      act3Hooks.onNotice(t('act3.pushback', { name: t(`buyer.${buyer.id}.name`) }), 'warn');
    }
  }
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
      act3Hooks.onMoneyFloat(boost);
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
      act3Hooks.onNotice(t('act3.rescue_success', { name: t(`buyer.${buyer.id}.name`) }), 'success');
      triggerAct3Reaction('happy');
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
      act3Hooks.onMoneyFloat(fine);
      act3Hooks.onNotice(c.fraudMsg, 'success');
      act3Hooks.onHudUpdate();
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
      act3Hooks.onNotice(fraudMsg, 'warn');
    } else {
      fraudMsg = t('act3.fraud_bluff_win', { name: t(`buyer.${buyer.id}.name`) });
      audioEngine.playCoin();
      act3Hooks.onNotice(fraudMsg, 'success');
    }
  } else if (ep.outcome === 'counterfeit' && ep.workshop.playerStamp === 'replica') {
    xpGain += 65;
    fraudMsg = t('act3.honest_replica_win');
    audioEngine.playCoin();
    act3Hooks.onNotice(fraudMsg, 'success');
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
    act3Hooks.onNotice(
      t('modal.contract_complete', {
        title: pickText(ct.title),
        cash: ct.cash.toLocaleString(),
        seals: ct.seals
      }),
      'success'
    );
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
  if (!gameState.tutorialDone && gameState.totalEpisodes >= 2) gameState.tutorialDone = true;
  decrementRivalGrudges();

  if (saleAmount >= (ep.winningCost || 0) * 1.6) {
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
    act3Hooks.onMoneyFloat(totalCashDelta);
    if (totalCashDelta > 0) {
      act3State.saleAnimTimer = 1.25;
      act3Hooks.onCashBurst(totalCashDelta);
      act3Hooks.onCashFountain(totalCashDelta);
    }
  }
  triggerAct3Reaction(fraudCaughtFine > 0 ? 'tense' : 'happy');
  act3Hooks.onHudUpdate();
  saveStateNow();
}

export function finalizeCounterEnshrine() {
  const ep = gameState.episode;
  if (!ep || !ep.counter || ep.counter.settled) return;
  if (ep.workshop.playerStamp === 'replica') {
    audioEngine.playScratchWarn();
    act3Hooks.onNotice(t('act3.keep_rejected_replica'), 'warn');
    triggerAct3Reaction('tense');
    return;
  }
  // Zero-spoiler rule: counterfeit stamped genuine is only discovered when player clicks Keep
  if (ep.outcome === 'counterfeit') {
    ep.counter.galleryRejected = true;
    audioEngine.playScratchWarn();
    act3Hooks.onNotice(t('act3.keep_rejected_fake'), 'warn');
    triggerAct3Reaction('tense');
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
    act3Hooks.onMoneyFloat(prevRoyalties);
  }

  gameState.ext.orthodoxPts += 15;
  const affixXp = ep.workshop.inspected ? CATALOG_V2.provenanceAffixes?.[ep.provenanceId]?.xpBonus || 0 : 0;
  const doneContracts = evaluateCommissions({ kind: 'gallery', ep, relic });
  const commissionBonus = doneContracts.reduce((acc, item) => acc + item.cash, 0);
  for (const ct of doneContracts) {
    act3Hooks.onNotice(
      t('modal.contract_complete', {
        title: pickText(ct.title),
        cash: ct.cash.toLocaleString(),
        seals: ct.seals
      }),
      'success'
    );
  }
  if (doneContracts.length === 0) {
    act3Hooks.onNotice(
      t(autoFeatured ? 'act3.keep_success_featured' : isFirstUnlock ? 'act3.keep_success_gallery' : 'act3.keep_updated_gallery'),
      'success'
    );
  }

  addReputationXp(95 + affixXp);
  gameState.totalEpisodes += 1;
  recordEpisodePerformance(gameState.ext, true);
  if (!gameState.tutorialDone && gameState.totalEpisodes >= 2) gameState.tutorialDone = true;
  decrementRivalGrudges();
  if (isFirstUnlock) crazyBridge.happytime();
  audioEngine.playFanfare();

  c.settled = true;
  c.disposition = 'gallery';
  c.saleAmount = 0;
  c.royaltyEarned = prevRoyalties;
  c.commissionEarned = commissionBonus;

  act3State.saleAnimTimer = 1.1;
  triggerAct3Reaction('happy');
  act3Hooks.onHudUpdate();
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

export function getNextRecapGoal() {
  const toolCost = STATE_TOOL_UPGRADE_COSTS[gameState.toolTier];
  const shopCost = STATE_SHOP_UPGRADE_COSTS[gameState.shopTier];
  const nextTool = toolCost ? { cost: toolCost, target: t('modal.tool_tier', { lv: gameState.toolTier + 1 }) } : null;
  const nextShop = shopCost ? { cost: shopCost, target: t('modal.shop_tier', { lv: gameState.shopTier + 1 }) } : null;
  const picked =
    nextTool && nextShop
      ? nextTool.cost <= nextShop.cost
        ? nextTool
        : nextShop
      : nextTool || nextShop;

  if (picked) {
    const pct = Math.max(4, Math.min(100, Math.round((gameState.cash / Math.max(1, picked.cost)) * 100)));
    const left = Math.max(0, picked.cost - gameState.cash);
    const label =
      left === 0
        ? t('act3.goal_upgrade_ready', { target: picked.target })
        : t('act3.goal_upgrade_left', { target: picked.target, left: left.toLocaleString(), pct });
    return { label, pct };
  }

  for (let i = 0; i < CATALOG_V2.districts.length; i++) {
    if (!isChapterUnlocked(i)) {
      const dist = CATALOG_V2.districts[i];
      const rule = dist.unlockRule || { rank: i + 1, gallery: i * 3 };
      const leftGal = Math.max(1, rule.gallery - getGalleryCount());
      const pct = Math.max(4, Math.min(100, Math.round((getGalleryCount() / Math.max(1, rule.gallery)) * 100)));
      const label = t('act3.goal_chapter_left', { name: pickText(dist.wingMeta), left: leftGal, rank: rule.rank });
      return { label, pct };
    }
  }
  return null;
}

export function handleAct3Keydown(e, modalOpen = false) {
  if (gameState.act !== 'act3' || modalOpen) return false;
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

  const chipIdxMap = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5 };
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
