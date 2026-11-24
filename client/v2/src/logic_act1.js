// Pure Act 1 Auction Logic: 6-NPC Rotating Poker AI, Normalized 3D Flashlight Dwell, Bluff-Trap & 3-Container Haul
import { CATALOG_V2 } from './catalog_data.js';
import { getRelicImageUrl, loadImage } from './assets.js';
import { t, pickText } from './i18n.js';
import { audioEngine } from './audio.js';
import { crazyBridge } from './sdk.js';
import { getPlayerHeatProfile, recordEpisodePerformance } from './extensions.js';
import {
  ALL_RIVAL_IDS,
  gameState,
  isChapterUnlocked,
  getHighestUnlockedChapterIdx,
  getPrestigeValuationFactor,
  rollNewEpisode,
  addReputationXp,
  evaluateCommissions,
  decrementRivalGrudges,
  ensureCommissionsPopulated,
  scheduleSave
} from './state.js';

let act1Hooks = {
  onHudUpdate: () => {},
  onEnterWorkshop: () => {},
  onNotice: () => {},
  onMoneyFloat: () => {},
  onGavelSlam: () => {},
  onCheckBailout: () => {}
};

export function configureAct1Hooks(hooks) {
  act1Hooks = { ...act1Hooks, ...hooks };
}

export const act1Runtime = {
  shutterAnim: 0,
  gavelAnim: 0,
  bidFlash: 0,
  chapterDrawerOpen: false,

  // Normalized 0..1 flashlight beam coordinates on the locker plane
  beamX: 0.5,
  beamY: 0.54,
  userMovedBeam: false,
  dwellTimes: [0, 0, 0],
  activeHotspot: -1,

  // Auction round state
  inProgress: false,
  closing: false,
  currentBid: 220,
  stepAmt: 25,
  leader: 'none', // 'none' | 'player' | active rival id
  timerSec: 15,
  startTimerSec: 15,
  timerAcc: 0,
  roundCount: 0,
  bidCooldown: 0,
  seatIds: ['joe', 'elena', 'tex'],
  lastRosterKey: '',
  heatProfile: null,
  rivals: {
    joe: { id: 'joe', cap: 0, folded: false, mood: 'calm', line: '', bidPop: 0 },
    elena: { id: 'elena', cap: 0, folded: false, mood: 'calm', line: '', bidPop: 0 },
    tex: { id: 'tex', cap: 0, folded: false, mood: 'calm', line: '', aggressive: false, bidPop: 0 }
  },
  stageOverlay: 'none', // 'none' | 'won_tarp' | 'tarp_revealed' | 'lost'
  lostBanner: null // { title, body, isTrap, soldPrice, summary } | null
};

export function getAct1Runtime() {
  return act1Runtime;
}

export function isTutorialAuction() {
  return (
    gameState.totalEpisodes <= 1 &&
    !gameState.tutorialDone &&
    gameState.episode &&
    gameState.episode.chapterIndex === 0
  );
}

const RIVAL_OPENERS = {
  joe: {
    en: 'Checking crate weight...',
    es: 'Calculando peso...',
    zh: '先估一下铁料重量……'
  },
  elena: {
    en: 'Inspecting finish...',
    es: 'Revisando acabado...',
    zh: '看看成色……'
  },
  tex: {
    en: 'Eyeing this bay. Show me what you got.',
    es: 'Midamos este lote. A ver quién puja.',
    zh: '这间看着有意思，谁先叫？'
  },
  baron: {
    en: 'I rarely rush. Let the crowd warm it up.',
    es: 'Nunca me apuro. Que caliente la sala.',
    zh: '不急，你们先喊着。'
  },
  viper: {
    en: 'Just watching the clock...',
    es: 'Solo miro el reloj...',
    zh: '你们先喊，我盯着倒计时。'
  },
  milo: {
    en: 'Chat, should we bid on this unit?',
    es: 'Chat, ¿entramos en este lote?',
    zh: '直播间兄弟们，这间值不值得冲？'
  }
};

const RIVAL_HOT_OPENERS = {
  joe: {
    en: "Been cashing big lately, huh? Don't expect a giveaway.",
    es: 'Llevas buena racha, ¿eh? Hoy no habrá gangas.',
    zh: '听说你最近顺得很？今天底价可没那么好捡。'
  },
  elena: {
    en: 'Your winning streak draws tough eyes. Stay keen today.',
    es: 'Tu racha atrae miradas duras. Ojo hoy.',
    zh: '最近风光得很嘛，这轮可别看走眼了。'
  },
  tex: {
    en: "Word says you can't lose. Let's test your nerve!",
    es: 'Dicen que no pierdes una. ¡Probemos tu temple!',
    zh: '听说你最近手气旺？今天碰一碰！'
  },
  baron: {
    en: "Heard you've been cleaning up. Show me real pockets.",
    es: 'Oí que arrasas últimamente. A ver cuánto aguantas.',
    zh: '听说你连捡好几回漏，看看你本钱够不够厚。'
  },
  viper: {
    en: 'Hot hand on the floor... makes the ambush sweeter.',
    es: 'Buena racha en sala... más dulce la emboscada.',
    zh: '高手在场才带劲……最后几秒再见分晓。'
  },
  milo: {
    en: 'Chat! The hot-streak hunter is here — match every bid!',
    es: '¡Chat! ¡Llegó el cazador en racha, a seguirle el paso!',
    zh: '家人们，对面是连胜大佬，今天必须硬刚！'
  }
};

const TEX_PRESSURE_LINES = [
  (amt) => ({
    en: `$${amt}! Step aside or bring real cash!`,
    es: `¡$${amt}! ¡Apártense si no traen efectivo!`,
    zh: `我叫 $${amt}！没胆加码就让开！`
  }),
  (amt) => ({
    en: `$${amt} — nobody touches my bay today!`,
    es: `¡$${amt}! ¡Nadie se lleva este lote hoy!`,
    zh: `$${amt}！今天这间仓我要定了，谁跟？`
  }),
  (amt) => ({
    en: `Doubling down at $${amt}. Your move!`,
    es: `Subo a $${amt}. ¡Te toca mover!`,
    zh: `直接顶到 $${amt}！敢不敢继续压？`
  })
];

function pickAuctionSeatRoster(ep, heatProf) {
  if (isTutorialAuction()) return ['joe', 'elena', 'tex'];
  const lastSet = new Set(act1Runtime.lastRosterKey ? act1Runtime.lastRosterKey.split(',') : []);
  const mutId = ep?.mutatorId || 'standard';
  const chIdx = ep?.chapterIndex || 0;
  const tier = heatProf?.tier || 'neutral';

  const sampleThree = () => {
    const pool = ALL_RIVAL_IDS.map((id) => {
      let w = 1.0;
      if ((gameState.rivalGrudges?.[id] || 0) > 0) w *= 2.2;
      if (id === 'baron' && (mutId === 'estate_sealed' || chIdx >= 2)) w *= 1.45;
      if ((id === 'viper' || id === 'tex') && mutId === 'fast_gavel') w *= 1.4;
      if (tier === 'hot') {
        if (id === 'baron') w *= 1.45;
        else if (id === 'viper') w *= 1.40;
        else if (id === 'tex') w *= 1.25;
        else if (id === 'joe') w *= 0.78;
      } else if (tier === 'cold') {
        if (id === 'joe') w *= 1.35;
        else if (id === 'elena') w *= 1.35;
        else if (id === 'milo') w *= 1.40;
        else if (id === 'baron' || id === 'viper') w *= 0.70;
      }
      if (lastSet.has(id)) w *= 0.55;
      return { id, w };
    });
    const picked = [];
    while (picked.length < 3 && pool.length > 0) {
      const sum = pool.reduce((acc, x) => acc + x.w, 0);
      let roll = Math.random() * sum;
      let idx = 0;
      for (let i = 0; i < pool.length; i++) {
        roll -= pool[i].w;
        if (roll <= 0) {
          idx = i;
          break;
        }
      }
      picked.push(pool.splice(idx, 1)[0].id);
    }
    return picked;
  };

  let chosen = sampleThree();
  for (let attempt = 0; attempt < 2; attempt++) {
    const key = [...chosen].sort().join(',');
    if (key !== act1Runtime.lastRosterKey) break;
    chosen = sampleThree();
  }
  act1Runtime.lastRosterKey = [...chosen].sort().join(',');
  return chosen;
}

function hypeMilo(ep) {
  const milo = act1Runtime.rivals.milo;
  if (!milo || milo.folded || milo.hype >= 2) return;
  const boostAmt = Math.max(act1Runtime.stepAmt * 2, Math.round((ep.startBid * 0.25) / 5) * 5);
  milo.cap += boostAmt;
  milo.hype += 1;
  milo.skeptical = false;
  milo.mood = 'hype';
  milo.bidPop = 1.0;
  milo.line = {
    en: 'A jump bid?! Chat says SEND IT!',
    es: '¿Subida fuerte? ¡El chat dice vamos!',
    zh: '强压跳价？直播间刷屏让我跟了！'
  };
}

function buildRivalBrain(id, ep, ctx) {
  const { base, isTutorial, isAuth, isFake, isEmpty, varBoost, estateBoost, minStepRatio, heatProf } = ctx;
  const grudge = (gameState.rivalGrudges?.[id] || 0) > 0 ? 1.15 : 1.0;
  const capFactor = isTutorial ? 1.0 : (heatProf?.capFactor || 1.0);
  const mixedShift = isTutorial ? 0 : (heatProf?.mixedPlayShift || 0);
  let mult = 1.05;
  let mood = 'calm';
  let skeptical = false;
  const extra = {};

  if (id === 'joe') {
    const spottedEmpty = isEmpty && Math.random() < 0.75;
    const falseLight = isAuth && ep.varianceId === 'standard' && Math.random() < 0.14;
    skeptical = !isTutorial && (spottedEmpty || falseLight);
    mult = skeptical
      ? 0.95
      : Math.max(minStepRatio + 0.04, (1.16 + Math.random() * 0.18) * estateBoost * grudge * capFactor);
  } else if (id === 'elena') {
    const spottedFake = isFake && Math.random() < 0.78;
    const falseDoubt = isAuth && ep.varianceId === 'standard' && Math.random() < 0.16;
    skeptical = !isTutorial && (spottedFake || falseDoubt);
    if (isTutorial) {
      mult = 0.9;
    } else if (skeptical) {
      mult = 1.02 + Math.random() * 0.08;
    } else if (isEmpty) {
      mult = 0.98;
    } else if (isFake) {
      mult = Math.max(minStepRatio + 0.06, (1.32 + Math.random() * 0.26) * estateBoost * grudge * capFactor);
    } else {
      mult = Math.max(minStepRatio + 0.10, (1.46 + Math.random() * 0.38 + varBoost) * estateBoost * grudge * capFactor);
    }
  } else if (id === 'tex') {
    const texAuthRate = Math.max(0.35, Math.min(0.78, (ep.varianceId !== 'standard' ? 0.65 : 0.48) + mixedShift));
    const aggressive = !isTutorial && (
      isAuth ? Math.random() < texAuthRate : isFake ? Math.random() < 0.60 : Math.random() < 0.42
    );
    extra.aggressive = aggressive;
    if (isTutorial) {
      mult = 0.9;
    } else if (aggressive) {
      mult = Math.max(
        minStepRatio + 0.18,
        (1.48 + Math.random() * 0.40 + (isAuth ? varBoost * 0.55 : 0)) * estateBoost * grudge * capFactor
      );
    } else {
      mult = Math.max(minStepRatio + 0.05, (1.22 + Math.random() * 0.24) * estateBoost * grudge * capFactor);
    }
  } else if (id === 'baron') {
    const baronGemRate = Math.max(0.25, Math.min(0.82, (ep.varianceId !== 'standard' ? 0.72 : 0.35) + mixedShift));
    const sensedGem = isAuth && Math.random() < baronGemRate;
    const baitedFake = isFake && Math.random() < 0.35;
    if (isEmpty) {
      mult = 0.96;
    } else if (sensedGem) {
      mult = Math.max(minStepRatio + 0.24, (1.72 + Math.random() * 0.42 + varBoost * 0.4) * estateBoost * grudge * capFactor);
    } else if (baitedFake) {
      mult = Math.max(minStepRatio + 0.08, (1.36 + Math.random() * 0.30) * estateBoost * grudge * capFactor);
    } else if (isAuth) {
      mult = Math.max(minStepRatio + 0.08, (1.36 + Math.random() * 0.30) * estateBoost * grudge * capFactor);
    } else {
      mult = (1.06 + Math.random() * 0.18) * capFactor;
    }
  } else if (id === 'viper') {
    const avoidedEmpty = isEmpty && Math.random() < 0.72;
    const avoidedFake = isFake && Math.random() < 0.58;
    skeptical = avoidedEmpty || avoidedFake;
    mood = 'lurk';
    extra.lurking = true;
    extra.sniped = false;
    if (skeptical) {
      mult = 0.96;
    } else if (isAuth) {
      mult = Math.max(minStepRatio + 0.12, (1.44 + Math.random() * 0.38 + varBoost * 0.6) * estateBoost * grudge * capFactor);
    } else {
      mult = Math.max(minStepRatio + 0.06, (1.28 + Math.random() * 0.28) * estateBoost * grudge * capFactor);
    }
  } else if (id === 'milo') {
    const spottedFake = isFake && Math.random() < 0.25;
    skeptical = spottedFake;
    extra.hype = 0;
    if (spottedFake) {
      mult = 1.02 + Math.random() * 0.08;
    } else if (isEmpty) {
      mult = (1.04 + Math.random() * 0.18) * estateBoost * grudge * capFactor;
    } else {
      mult = Math.max(minStepRatio + 0.04, (1.14 + Math.random() * 0.20) * estateBoost * grudge * capFactor);
    }
  }

  return {
    id,
    cap: Math.round((base * mult) / 5) * 5,
    folded: false,
    mood,
    skeptical,
    bidPop: 0,
    line: RIVAL_OPENERS[id] || RIVAL_OPENERS.joe,
    ...extra
  };
}

function setupRivalBrains(ep) {
  const isTutorial = isTutorialAuction();
  const heatProf = getPlayerHeatProfile(gameState.ext, gameState.totalEpisodes);
  act1Runtime.heatProfile = isTutorial ? null : heatProf;

  const seatIds = pickAuctionSeatRoster(ep, heatProf);
  act1Runtime.seatIds = seatIds;

  const base = ep.startBid;
  const isAuth = ep.outcome === 'authentic';
  const isFake = ep.outcome === 'counterfeit';
  const isEmpty = ep.outcome === 'empty_junk';
  const varBoost = isAuth ? (ep.varianceId === 'mythic' ? 0.35 : ep.varianceId === 'sleeper' ? 0.18 : 0) : 0;
  const estateBoost = ep.mutatorId === 'estate_sealed' ? 1.18 : 1.0;
  const minStepRatio = (base + act1Runtime.stepAmt) / Math.max(1, base);
  const ctx = { base, isTutorial, isAuth, isFake, isEmpty, varBoost, estateBoost, minStepRatio, heatProf };

  const rivals = {};
  for (const id of seatIds) {
    rivals[id] = buildRivalBrain(id, ep, ctx);
  }
  if (!isTutorial && heatProf.tier === 'hot') {
    const hotSpeaker = ['baron', 'viper', 'tex', 'elena', 'milo', 'joe'].find((id) => rivals[id]);
    if (hotSpeaker && RIVAL_HOT_OPENERS[hotSpeaker]) {
      rivals[hotSpeaker].line = RIVAL_HOT_OPENERS[hotSpeaker];
    }
  }
  act1Runtime.rivals = rivals;
}

export function startNewAuctionInChapter(chapterIdx = gameState.currentChapter) {
  rollNewEpisode(chapterIdx);
  initAct1Logic();
  scheduleSave();
}

export function trySwitchChapter(idx) {
  const total = CATALOG_V2.districts.length;
  if (idx < 0 || idx >= total) return false;
  if (!isChapterUnlocked(idx)) {
    const d = CATALOG_V2.districts[idx];
    act1Hooks.onNotice(
      t('act1.chapter_lock', { rank: d.unlockRule.rank, gal: d.unlockRule.gallery }),
      'warn'
    );
    return false;
  }
  if (act1Runtime.stageOverlay !== 'none' && act1Runtime.stageOverlay !== 'lost') return false;
  act1Runtime.chapterDrawerOpen = false;
  startNewAuctionInChapter(idx);
  return true;
}

export function initAct1Logic() {
  if (!gameState.episode) rollNewEpisode(gameState.currentChapter);
  const ep = gameState.episode;
  if (ep.relicKey) loadImage(getRelicImageUrl(ep.relicKey));

  ensureCommissionsPopulated();

  act1Runtime.shutterAnim = 0;
  act1Runtime.gavelAnim = 0;
  act1Runtime.bidFlash = 0;
  act1Runtime.chapterDrawerOpen = false;
  act1Runtime.beamX = 0.5;
  act1Runtime.beamY = 0.54;
  act1Runtime.userMovedBeam = false;
  act1Runtime.dwellTimes = [0, 0, 0];
  act1Runtime.activeHotspot = -1;
  act1Runtime.inProgress = true;
  act1Runtime.closing = false;
  act1Runtime.currentBid = ep.startBid;
  act1Runtime.stepAmt = Math.max(20, Math.round((ep.startBid * 0.12) / 5) * 5);
  act1Runtime.leader = 'none';
  act1Runtime.timerSec = ep.mutatorId === 'fast_gavel' ? 9 : 15;
  act1Runtime.startTimerSec = act1Runtime.timerSec;
  act1Runtime.timerAcc = 0;
  act1Runtime.roundCount = 0;
  act1Runtime.bidCooldown = 0;
  act1Runtime.stageOverlay = ep.winningCost > 0 ? 'won_tarp' : 'none';
  act1Runtime.lostBanner = null;

  setupRivalBrains(ep);
  audioEngine.playShutter();
  audioEngine.startBgm('auction');

  const highestUnlocked = getHighestUnlockedChapterIdx();
  if (
    highestUnlocked > (gameState.ext?.highestSeenChapter || 0) &&
    gameState.totalEpisodes > 0 &&
    act1Runtime.stageOverlay === 'none'
  ) {
    if (gameState.ext) gameState.ext.highestSeenChapter = highestUnlocked;
    const distUnlocked = CATALOG_V2.districts[highestUnlocked];
    if (distUnlocked) {
      act1Hooks.onNotice(
        t('act1.chapter_unlocked_toast', { name: pickText(distUnlocked.wingMeta) }),
        'success'
      );
    }
    scheduleSave();
  }

  act1Hooks.onHudUpdate();
  act1Hooks.onCheckBailout();
}

export function setFlashlightNorm(nx, ny, userDriven = true) {
  if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
  act1Runtime.beamX = Math.max(0.02, Math.min(0.98, nx));
  act1Runtime.beamY = Math.max(0.02, Math.min(0.98, ny));
  if (userDriven) act1Runtime.userMovedBeam = true;
}

export function tickAct1Logic(dt, now = performance.now(), paused = false) {
  if (gameState.act !== 'act1' || paused || dt <= 0) return;

  if (act1Runtime.shutterAnim < 1) {
    act1Runtime.shutterAnim = Math.min(1, act1Runtime.shutterAnim + dt * 1.75);
  }
  if (act1Runtime.gavelAnim > 0) {
    act1Runtime.gavelAnim = Math.max(0, act1Runtime.gavelAnim - dt * 1.5);
  }
  if (act1Runtime.bidFlash > 0) {
    act1Runtime.bidFlash = Math.max(0, act1Runtime.bidFlash - dt * 2.4);
  }
  for (const id of act1Runtime.seatIds) {
    const r = act1Runtime.rivals[id];
    if (r && r.bidPop > 0) r.bidPop = Math.max(0, r.bidPop - dt * 2.6);
  }

  if (!act1Runtime.userMovedBeam) {
    const sec = now * 0.0014;
    act1Runtime.beamX = 0.5 + Math.sin(sec) * 0.24;
    act1Runtime.beamY = 0.54 + Math.cos(sec * 1.3) * 0.14;
  }

  updateHotspotDwell(dt);
  updateAuctionClock(dt);
}

function updateHotspotDwell(dt) {
  const ep = gameState.episode;
  if (!ep || act1Runtime.stageOverlay !== 'none') return;
  const relic = CATALOG_V2.relics[ep.relicKey];
  const hotspots = relic?.auctionClues?.hotspots || [];
  let foundIdx = -1;

  for (let i = 0; i < hotspots.length; i++) {
    if (ep.cluesDiscovered[i]) continue;
    const dist = Math.hypot(act1Runtime.beamX - hotspots[i].x, act1Runtime.beamY - hotspots[i].y);
    if (foundIdx === -1 && dist <= 0.105) {
      foundIdx = i;
      act1Runtime.dwellTimes[i] = Math.min(0.9, act1Runtime.dwellTimes[i] + dt);
      if (act1Runtime.dwellTimes[i] >= 0.9) {
        ep.cluesDiscovered[i] = true;
        audioEngine.playLoupeReveal(0.94 + i * 0.06);
        scheduleSave();
      }
    } else {
      act1Runtime.dwellTimes[i] = Math.max(0, act1Runtime.dwellTimes[i] - dt * 0.6);
    }
  }
  act1Runtime.activeHotspot = foundIdx;
}

function updateAuctionClock(dt) {
  if (!act1Runtime.inProgress || act1Runtime.closing || act1Runtime.stageOverlay !== 'none') return;
  if (isTutorialAuction() && act1Runtime.leader === 'none') return;

  act1Runtime.timerAcc += dt;
  if (act1Runtime.timerAcc < 1.0) return;
  act1Runtime.timerAcc -= 1.0;

  act1Runtime.timerSec = Math.max(0, act1Runtime.timerSec - 1);
  if (act1Runtime.bidCooldown > 0) act1Runtime.bidCooldown -= 1;

  const openingTick = Math.max(5, act1Runtime.startTimerSec - 3);
  const viper = act1Runtime.rivals.viper;
  const viperReady =
    viper &&
    !viper.folded &&
    act1Runtime.leader !== 'none' &&
    act1Runtime.leader !== 'viper' &&
    (act1Runtime.timerSec === 3 || act1Runtime.timerSec === 2) &&
    viper.cap >= act1Runtime.currentBid + act1Runtime.stepAmt;

  if (act1Runtime.timerSec === openingTick && act1Runtime.leader === 'none') {
    triggerRivalBid(true);
  } else if (viperReady) {
    triggerRivalBid(false, 'viper');
  } else if (
    act1Runtime.leader !== 'none' &&
    act1Runtime.timerSec > 1 &&
    act1Runtime.bidCooldown <= 0
  ) {
    if (act1Runtime.leader === 'player' || Math.random() < 0.58) {
      triggerRivalBid(false);
    }
  }

  if (act1Runtime.timerSec <= 3 && act1Runtime.timerSec > 0 && act1Runtime.leader !== 'none') {
    audioEngine.playTone(680 + (4 - act1Runtime.timerSec) * 120, 0.07, 'triangle', 0.14);
  }

  if (act1Runtime.timerSec <= 0) {
    settleAuctionHammer();
  }
}

function syncRivalFolds(nextBid) {
  let allFolded = true;
  for (const id of act1Runtime.seatIds) {
    const r = act1Runtime.rivals[id];
    if (!r) continue;
    if (act1Runtime.leader === id) {
      allFolded = false;
      continue;
    }
    const earlyElenaFold = id === 'elena' && r.skeptical && act1Runtime.roundCount >= 1;
    if (!r.folded && (r.cap < nextBid || earlyElenaFold)) {
      r.folded = true;
      if (id === 'elena' && r.skeptical) {
        r.mood = 'skeptical';
        r.line = {
          en: "Finish looks off... I'm out.",
          es: 'El acabado no cuadra... paso.',
          zh: '这件边缘反光不对劲……我退出了。'
        };
      } else if (id === 'joe' && r.skeptical) {
        r.mood = 'skeptical';
        r.line = {
          en: 'Too light for salvage. Pass.',
          es: 'Poco peso de chatarra. Paso.',
          zh: '分量太轻不抵废铁价，我弃。'
        };
      } else if (id === 'viper' && r.skeptical) {
        r.mood = 'skeptical';
        r.line = {
          en: "Not worth a late ambush. I'm out.",
          es: 'No vale una emboscada. Paso.',
          zh: '不值得压哨出手，撤了。'
        };
      } else if (id === 'milo' && r.skeptical) {
        r.mood = 'skeptical';
        r.line = {
          en: 'Chat is spamming red flags. Pass!',
          es: 'El chat ve humo. Mejor paso.',
          zh: '弹幕说这仓不太妙，溜了溜了！'
        };
      } else {
        r.mood = 'folded';
        r.line = {
          en: "Past my margin. I'm out.",
          es: 'Supera mi margen. Paso.',
          zh: '超预算了，不跟。'
        };
      }
    }
    if (!r.folded) allFolded = false;
  }

  if (act1Runtime.leader === 'player' && allFolded && !act1Runtime.closing) {
    act1Runtime.timerSec = Math.min(act1Runtime.timerSec, 1);
  }
}

function getEligibleBidders(isOpening, nextMin, forcedId = null) {
  if (forcedId) {
    const fr = act1Runtime.rivals[forcedId];
    return fr && !fr.folded && act1Runtime.leader !== forcedId && fr.cap >= nextMin ? [forcedId] : [];
  }
  const active = act1Runtime.seatIds.filter((id) => {
    const r = act1Runtime.rivals[id];
    if (!r || r.folded || act1Runtime.leader === id || r.cap < nextMin) return false;
    if (id === 'viper' && r.lurking && act1Runtime.timerSec > 4) return false;
    return true;
  });
  if (isOpening && active.length > 1) {
    const early = active.filter((id) => id !== 'baron');
    if (early.length > 0) return early;
  }
  return active;
}

function applyRivalBidSpeech(pickedId, r, ep) {
  const amtStr = act1Runtime.currentBid.toLocaleString();
  if (pickedId === 'viper') {
    r.lurking = false;
    r.sniped = true;
    r.mood = 'snipe';
    r.line = {
      en: `Right at the bell — $${amtStr}!`,
      es: `¡Al límite del timbre: $${amtStr}!`,
      zh: `压哨偷鸡，$${amtStr}！想低价捡漏没门！`
    };
  } else if (pickedId === 'tex' && r.aggressive) {
    r.mood = 'sweat';
    const lineFn = TEX_PRESSURE_LINES[act1Runtime.roundCount % TEX_PRESSURE_LINES.length];
    r.line = lineFn(amtStr);
  } else if (pickedId === 'baron' && act1Runtime.currentBid >= (ep?.startBid || 200) * 1.32) {
    r.mood = 'whale';
    r.line = {
      en: `$${amtStr}. Pocket change — carry on.`,
      es: `$${amtStr}. Poca cosa para mi cartera.`,
      zh: `$${amtStr}，九牛一毛，请继续。`
    };
  } else if (pickedId === 'milo' && r.hype > 0) {
    r.mood = 'hype';
    r.line = {
      en: `LIVE CHAT WENT WILD! $${amtStr}!`,
      es: `¡EL CHAT ESTÁ LOCO! ¡$${amtStr}!`,
      zh: `直播间沸腾了！我顶到 $${amtStr}！`
    };
  } else if (pickedId === 'elena') {
    r.mood = 'excited';
    r.line = {
      en: `Solid provenance — $${amtStr}.`,
      es: `Buena pieza: $${amtStr}.`,
      zh: `成色扎实，我出 $${amtStr}。`
    };
  } else if (pickedId === 'baron') {
    r.mood = 'excited';
    r.line = {
      en: `Worth stepping in at $${amtStr}.`,
      es: `Me uno con $${amtStr}.`,
      zh: `终于有点看头了，我出 $${amtStr}。`
    };
  } else {
    r.mood = 'excited';
    r.line = {
      en: `I'll take it at $${amtStr}.`,
      es: `Voy con $${amtStr}.`,
      zh: `我出 $${amtStr}。`
    };
  }
}

function triggerRivalBid(isOpening, forcedId = null) {
  if (!act1Runtime.inProgress || act1Runtime.closing) return;
  const nextMin = isOpening ? act1Runtime.currentBid : act1Runtime.currentBid + act1Runtime.stepAmt;
  const eligible = getEligibleBidders(isOpening, nextMin, forcedId);

  if (eligible.length === 0) {
    syncRivalFolds(nextMin);
    return;
  }

  const pickedId = eligible[Math.floor(Math.random() * eligible.length)];
  const r = act1Runtime.rivals[pickedId];
  const jumpChance =
    pickedId === 'tex' && r.aggressive
      ? 0.42
      : pickedId === 'milo' && r.hype > 0
        ? 0.40
        : pickedId === 'baron'
          ? 0.30
          : 0.18;
  const canJump = !isOpening && r.cap >= nextMin + act1Runtime.stepAmt && Math.random() < jumpChance;
  const jump = isOpening ? 0 : canJump ? act1Runtime.stepAmt * 2 : act1Runtime.stepAmt;
  act1Runtime.currentBid += jump;
  act1Runtime.leader = pickedId;
  act1Runtime.roundCount += 1;
  act1Runtime.bidCooldown = 2;
  act1Runtime.timerSec = Math.max(act1Runtime.timerSec, pickedId === 'viper' ? 5 : 7);
  act1Runtime.bidFlash = 1.0;
  r.bidPop = 1.0;

  const ep = gameState.episode;
  applyRivalBidSpeech(pickedId, r, ep);
  if (
    jump >= act1Runtime.stepAmt * 2 &&
    pickedId !== 'milo' &&
    act1Runtime.rivals.milo &&
    !act1Runtime.rivals.milo.folded &&
    act1Runtime.rivals.milo.hype < 2 &&
    Math.random() < 0.65
  ) {
    hypeMilo(ep);
  }

  audioEngine.playBidTick(false);
  syncRivalFolds(act1Runtime.currentBid + act1Runtime.stepAmt);
}

function maybeTriggerJumpIntimidation(target, ep) {
  const shift = act1Runtime.heatProfile?.intimidationShift || 0;
  const joeChance = Math.max(0.35, Math.min(0.75, 0.55 + shift));
  const joe = act1Runtime.rivals.joe;
  if (joe && !joe.folded && target >= joe.cap * 0.8 && Math.random() < joeChance) {
    joe.folded = true;
    joe.mood = 'folded';
    joe.line = {
      en: "Whoa, too rich for scrap! I'm out.",
      es: '¡Subida muy brusca para chatarra! Paso.',
      zh: '一口气强压这么狠？废铁价兜不住，我撤！'
    };
  }
  const elena = act1Runtime.rivals.elena;
  const elenaChance = Math.max(0.10, Math.min(0.36, 0.22 + shift * 0.6));
  if (
    elena &&
    !elena.folded &&
    ep?.varianceId === 'standard' &&
    target >= elena.cap * 0.9 &&
    Math.random() < elenaChance
  ) {
    elena.folded = true;
    elena.mood = 'folded';
    elena.line = {
      en: "Too aggressive for this tier. I'm passing.",
      es: 'Puja muy agresiva para este nivel. Paso.',
      zh: '叫得太凶了，这档货我先退一步。'
    };
  }
}

export function playerBid(steps = 1) {
  if (crazyBridge.adPending || !act1Runtime.inProgress || act1Runtime.closing || act1Runtime.stageOverlay !== 'none') return;
  if (act1Runtime.leader === 'player') return;

  const isOpening = act1Runtime.leader === 'none';
  const add = isOpening ? (steps > 1 ? act1Runtime.stepAmt : 0) : act1Runtime.stepAmt * steps;
  const target = act1Runtime.currentBid + add;

  if (target > gameState.cash) {
    act1Hooks.onNotice(
      pickText({
        en: 'Not enough cash for that bid.',
        es: 'Efectivo insuficiente para esa puja.',
        zh: '手头现金不足以跟这口价。'
      }),
      'warn'
    );
    return;
  }

  audioEngine.init();
  audioEngine.playBidTick(true);
  act1Runtime.chapterDrawerOpen = false;
  act1Runtime.currentBid = target;
  act1Runtime.leader = 'player';
  act1Runtime.roundCount += 1;
  act1Runtime.bidCooldown = 1;
  act1Runtime.timerSec = Math.max(act1Runtime.timerSec, 6);
  act1Runtime.bidFlash = 1.0;

  if (isTutorialAuction()) {
    settleAuctionHammer();
    return;
  }

  if (steps >= 2) {
    const ep = gameState.episode;
    if (act1Runtime.rivals.milo && !act1Runtime.rivals.milo.folded && act1Runtime.rivals.milo.hype < 2) {
      hypeMilo(ep);
    }
    maybeTriggerJumpIntimidation(target, ep);
  }

  syncRivalFolds(act1Runtime.currentBid + act1Runtime.stepAmt);
}

export function getBuyoutPrice() {
  return Math.round((act1Runtime.currentBid * 1.75) / 5) * 5;
}

export function playerBuyout() {
  if (crazyBridge.adPending || !act1Runtime.inProgress || act1Runtime.closing || act1Runtime.stageOverlay !== 'none') return;
  const price = getBuyoutPrice();
  if (price > gameState.cash) {
    act1Hooks.onNotice(
      pickText({
        en: 'Not enough cash for Buyout.',
        es: 'Efectivo insuficiente para la compra directa.',
        zh: '现金不足，无法买断。'
      }),
      'warn'
    );
    return;
  }
  audioEngine.init();
  act1Runtime.chapterDrawerOpen = false;
  act1Runtime.currentBid = price;
  act1Runtime.leader = 'player';
  act1Runtime.bidFlash = 1.0;
  settleAuctionHammer();
}

export function playerPass() {
  if (crazyBridge.adPending || !act1Runtime.inProgress || act1Runtime.closing || act1Runtime.stageOverlay !== 'none') return;
  if (act1Runtime.leader === 'player') return;
  audioEngine.init();
  act1Runtime.chapterDrawerOpen = false;
  act1Runtime.closing = true;
  act1Runtime.inProgress = false;

  const ep = gameState.episode;
  const soldPrice = act1Runtime.leader === 'none' ? 0 : act1Runtime.currentBid;
  const rivalId = act1Runtime.leader === 'none' ? (act1Runtime.seatIds[0] || 'tex') : act1Runtime.leader;
  const rivalName = t(`rival.${rivalId}.name`);

  // Smart Fold Bluff-Trap: only fires when a rival genuinely overpaid on a counterfeit or empty unit
  const isTrapHit =
    act1Runtime.leader !== 'none' &&
    (ep.outcome === 'counterfeit' || ep.outcome === 'empty_junk');

  const summary = computeLockerAppraisalSummary(ep, soldPrice);

  if (isTrapHit) {
    recordEpisodePerformance(gameState.ext, true);
    const bonus = Math.max(35, Math.round((ep.startBid * 0.15) / 5) * 5);
    gameState.cash += bonus;
    ep.bountyEarned += bonus;
    addReputationXp(35);
    if (act1Runtime.leader && gameState.rivalGrudges[act1Runtime.leader] !== undefined) {
      gameState.rivalGrudges[act1Runtime.leader] = Math.min(6, (gameState.rivalGrudges[act1Runtime.leader] || 0) + 2);
    }
    const doneContracts = evaluateCommissions({ kind: 'bluff_trap', ep });
    for (const ct of doneContracts) {
      act1Hooks.onNotice(
        t('modal.contract_complete', {
          title: pickText(ct.title),
          cash: ct.cash.toLocaleString(),
          seals: ct.seals
        }),
        'success'
      );
    }
    audioEngine.playFanfare();
    act1Hooks.onMoneyFloat(bonus);
    act1Runtime.stageOverlay = 'lost';
    act1Runtime.lostBanner = {
      title: t('act1.bluff_trap_title'),
      body: t('act1.bluff_trap_body', { name: rivalName, bonus: bonus.toLocaleString() }),
      isTrap: true,
      soldPrice,
      summary
    };
  } else {
    if (ep.outcome === 'authentic' && summary && summary.rivalDelta > 0) {
      recordEpisodePerformance(gameState.ext, false);
    }
    decrementRivalGrudges();
    act1Runtime.stageOverlay = 'lost';
    act1Runtime.lostBanner = {
      title: t('act1.auctioneer_sold_rival', { name: rivalName, amt: act1Runtime.currentBid.toLocaleString() }),
      body: t('act1.rival_won_body', { name: rivalName }),
      isTrap: false,
      soldPrice,
      summary
    };
  }
  act1Hooks.onHudUpdate();
  scheduleSave();
}

function settleAuctionHammer() {
  if (act1Runtime.closing) return;
  act1Runtime.closing = true;
  act1Runtime.inProgress = false;
  act1Runtime.chapterDrawerOpen = false;
  act1Runtime.gavelAnim = 1.0;
  audioEngine.playGavel();
  act1Hooks.onGavelSlam();

  const ep = gameState.episode;
  if (act1Runtime.leader === 'player') {
    if (act1Runtime.currentBid > gameState.cash) {
      act1Runtime.currentBid = gameState.cash;
    }
    gameState.cash -= act1Runtime.currentBid;
    ep.winningCost = act1Runtime.currentBid;
    act1Hooks.onMoneyFloat(-ep.winningCost);
    if (ep.mutatorId === 'blackout') {
      const rebate = Math.max(15, Math.round((ep.winningCost * 0.12) / 5) * 5);
      gameState.cash += rebate;
      ep.bountyEarned += rebate;
      act1Hooks.onNotice(t('act1.rebate_notice', { amt: rebate.toLocaleString() }), 'success');
    }
    act1Runtime.stageOverlay = 'won_tarp';
    act1Hooks.onHudUpdate();
    scheduleSave();
  } else {
    const soldPrice = act1Runtime.leader === 'none' ? 0 : act1Runtime.currentBid;
    const summary = computeLockerAppraisalSummary(ep, soldPrice);
    if ((ep.outcome === 'counterfeit' || ep.outcome === 'empty_junk') && soldPrice > 0) {
      recordEpisodePerformance(gameState.ext, true);
    } else if (ep.outcome === 'authentic' && summary && summary.rivalDelta > 0) {
      recordEpisodePerformance(gameState.ext, false);
    }
    decrementRivalGrudges();
    const rivalId = act1Runtime.leader === 'none' ? (act1Runtime.seatIds[0] || 'joe') : act1Runtime.leader;
    const rivalName = t(`rival.${rivalId}.name`);
    act1Runtime.stageOverlay = 'lost';
    act1Runtime.lostBanner = {
      title: t('act1.auctioneer_sold_rival', { name: rivalName, amt: act1Runtime.currentBid.toLocaleString() }),
      body: t('act1.rival_won_body', { name: rivalName }),
      isTrap: false,
      soldPrice,
      summary
    };
    act1Hooks.onHudUpdate();
    scheduleSave();
  }
}

export function triggerXrayScan() {
  const ep = gameState.episode;
  if (!ep || ep.scanned || act1Runtime.stageOverlay !== 'none') return;
  const useAd = !crazyBridge.adsDisabled;
  const cost = Math.max(40, Math.round((ep.startBid * 0.12) / 5) * 5);

  const applyScan = () => {
    ep.scanned = true;
    const nextIdx = ep.cluesDiscovered.findIndex((v) => !v);
    if (nextIdx >= 0) ep.cluesDiscovered[nextIdx] = true;
    audioEngine.playLoupeReveal(1.12);
    act1Hooks.onHudUpdate();
    scheduleSave();
  };

  if (useAd) {
    crazyBridge.requestRewardedAd({
      onFinished: applyScan,
      onError: () =>
        act1Hooks.onNotice(
          pickText({ en: 'Ad unavailable.', es: 'Anuncio no disponible.', zh: '广告暂不可用。' }),
          'warn'
        )
    });
  } else {
    if (gameState.cash < cost) {
      act1Hooks.onNotice(
        pickText({
          en: 'Insufficient cash for scan.',
          es: 'Efectivo insuficiente para escanear.',
          zh: '现金不足，无法扫描。'
        }),
        'warn'
      );
      return;
    }
    gameState.cash -= cost;
    act1Hooks.onMoneyFloat(-cost);
    act1Hooks.onHudUpdate();
    applyScan();
  }
}

export function pullTarpOpen() {
  const ep = gameState.episode;
  if (!ep || act1Runtime.stageOverlay !== 'won_tarp') return;
  audioEngine.playTarpOpen();

  const relic = CATALOG_V2.relics[ep.relicKey];
  const vScale = ep.valuationScale || 1.0;
  const scrapMult = ep.mutatorId === 'fast_gavel' ? 1.8 : 1.0;
  const baseScrap = (ep.outcome === 'empty_junk' ? Math.round(relic.salvage.val * 0.85) : relic.salvage.val) * vScale;
  const scrapGain = Math.max(25, Math.round((baseScrap * scrapMult) / 5) * 5);

  let instantTotal = 0;
  if (ep.scrapEarned === 0) {
    ep.scrapEarned = scrapGain;
    gameState.cash += scrapGain;
    instantTotal += scrapGain;
  }

  // Always open & cash out the right-side case so all 3 locker containers visibly pay out
  if (
    ep.outcome !== 'empty_junk' &&
    !ep.sideCaseVal &&
    Array.isArray(relic.secondaryItems) &&
    relic.secondaryItems.length > 0
  ) {
    const isDouble = ep.mutatorId === 'double_haul';
    const sec = relic.secondaryItems[isDouble && relic.secondaryItems.length > 1 ? 1 : 0];
    const mult = isDouble ? 1.65 : 1.0;
    const caseVal = Math.max(20, Math.round((sec.val * vScale * mult) / 5) * 5);
    ep.sideCaseVal = caseVal;
    ep.sideCaseTitle = sec.name;
    ep.doubleHaulBonus = isDouble ? caseVal : 0;
    ep.doubleHaulTitle = isDouble ? sec.name : null;
    ep.bountyEarned = (ep.bountyEarned || 0) + caseVal;
    gameState.cash += caseVal;
    instantTotal += caseVal;
  }

  if (instantTotal > 0) {
    audioEngine.playCoin();
    act1Hooks.onMoneyFloat(instantTotal);
  }

  act1Runtime.stageOverlay = 'tarp_revealed';
  if (ep.outcome === 'empty_junk') {
    gameState.totalEpisodes += 1;
    recordEpisodePerformance(gameState.ext, false);
    addReputationXp(20);
    decrementRivalGrudges();
  }
  act1Hooks.onHudUpdate();
  scheduleSave();
}

export function requestEmptyLockerRefundAd() {
  const ep = gameState.episode;
  if (!ep || ep.outcome !== 'empty_junk' || ep.emptyRefunded || !ep.winningCost || crazyBridge.adsDisabled) return;
  const refundAmt = Math.max(40, Math.round((ep.winningCost * 0.80) / 5) * 5);
  crazyBridge.requestRewardedAd({
    onFinished: () => {
      ep.emptyRefunded = true;
      ep.bountyEarned = (ep.bountyEarned || 0) + refundAmt;
      gameState.cash += refundAmt;
      audioEngine.playCoin();
      act1Hooks.onMoneyFloat(refundAmt);
      act1Hooks.onNotice(t('act1.empty_refund_done', { amt: refundAmt.toLocaleString() }), 'success');
      act1Hooks.onHudUpdate();
      scheduleSave();
    }
  });
}

export function proceedFromAct1() {
  const ep = gameState.episode;
  if (!ep) return;
  if (ep.outcome === 'empty_junk' || act1Runtime.stageOverlay === 'lost') {
    if (ep.outcome === 'empty_junk') crazyBridge.notifyEpisodeCompleted();
    if (crazyBridge.canShowMidgameAd(gameState.totalEpisodes)) {
      crazyBridge.requestMidgameAd({
        onFinished: () => startNewAuctionInChapter(gameState.currentChapter)
      });
    } else {
      startNewAuctionInChapter(gameState.currentChapter);
    }
    return;
  }
  act1Hooks.onEnterWorkshop();
}

export function computeLockerAppraisalSummary(ep, soldPrice) {
  if (!ep) return null;
  const relic = CATALOG_V2.relics[ep.relicKey];
  if (!relic) return null;
  const vScale = ep.valuationScale || 1.0;
  const prestigeFactor = getPrestigeValuationFactor();
  const scrapMult = ep.mutatorId === 'fast_gavel' ? 1.8 : 1.0;
  const baseScrap = (ep.outcome === 'empty_junk' ? Math.round(relic.salvage.val * 0.85) : relic.salvage.val) * vScale;
  const scrapVal = Math.max(25, Math.round((baseScrap * scrapMult) / 5) * 5);

  let caseVal = 0;
  if (ep.outcome !== 'empty_junk' && Array.isArray(relic.secondaryItems) && relic.secondaryItems.length > 0) {
    const isDouble = ep.mutatorId === 'double_haul';
    const sec = relic.secondaryItems[isDouble && relic.secondaryItems.length > 1 ? 1 : 0];
    caseVal = Math.max(20, Math.round((sec.val * vScale * (isDouble ? 1.65 : 1.0)) / 5) * 5);
  }

  let mainVal = 0;
  let outcomeClass = 'empty';
  let kindLabel = t('act1.lost_kind_empty');
  let itemName = t('act1.lost_empty_item');

  if (ep.outcome === 'counterfeit') {
    const honestBase = Math.max(relic.fakeVal * vScale * 1.85, (ep.startBid || relic.startBid * vScale || 200) * 0.58);
    mainVal = Math.max(45, Math.round((honestBase * prestigeFactor) / 5) * 5);
    outcomeClass = 'fake';
    kindLabel = t('act1.lost_kind_fake');
    itemName = pickText(relic.titles);
  } else if (ep.outcome === 'authentic') {
    const affix = CATALOG_V2.provenanceAffixes?.[ep.provenanceId];
    const affixMult = !affix
      ? 1.0
      : ep.provenanceId === 'amateur_patch'
        ? affix.fixedMult || 1.34
        : affix.mult || 1.0;
    const prestigeMult = 1 + (gameState.shopTier - 1) * 0.08 + (gameState.reputationLv - 1) * 0.04;
    mainVal = Math.max(
      40,
      Math.round((relic.baseAppraised * vScale * (ep.varianceMult || 1) * 1.05 * prestigeMult * affixMult * prestigeFactor) / 5) * 5
    );
    outcomeClass = 'real';
    kindLabel = t('act1.lost_kind_real');
    itemName = pickText(relic.titles);
  }

  const totalVal = scrapVal + caseVal + mainVal;
  const rivalDelta = soldPrice > 0 ? totalVal - soldPrice : null;
  return { totalVal, outcomeClass, kindLabel, itemName, rivalDelta };
}

export function getAct1CluesInfo() {
  const ep = gameState.episode;
  if (!ep) return { count: 0, total: 3, items: [], scanText: null };
  const relic = CATALOG_V2.relics[ep.relicKey];
  const clues = relic?.auctionClues?.[ep.outcome] || relic?.auctionClues?.authentic || [];
  const items = clues.map((c, idx) => ({
    index: idx,
    discovered: !!ep.cluesDiscovered?.[idx],
    text: ep.cluesDiscovered?.[idx] ? pickText(c) : '???'
  }));
  let scanText = null;
  if (ep.scanned) {
    scanText =
      ep.outcome === 'authentic'
        ? pickText({
            en: 'X-Ray: Dense solid core with intact aged frame.',
            es: 'Rayos X: Núcleo denso sólido y marco intacto.',
            zh: 'X光透视：内部结构致密厚实，未见现代空腔。'
          })
        : ep.outcome === 'counterfeit'
          ? pickText({
              en: 'X-Ray: Uneven density with synthetic resin filler seams.',
              es: 'Rayos X: Densidad irregular con juntas sintéticas.',
              zh: 'X光透视：密度不均，内部有现代合成树脂填充层。'
            })
          : pickText({
              en: 'X-Ray: Mostly hollow air pockets & loose scrap.',
              es: 'Rayos X: Mayormente hueco y chatarra suelta.',
              zh: 'X光透视：箱内大面积空洞，仅边缘有零散杂物。'
            });
  }
  return {
    count: ep.cluesDiscovered ? ep.cluesDiscovered.filter(Boolean).length : 0,
    total: clues.length || 3,
    items,
    scanText
  };
}

export function handleAct1Keydown(e, isModalOpen = false) {
  if (gameState.act !== 'act1' || isModalOpen) return false;
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return false;

  if (e.code === 'Digit1' || e.code === 'Space') {
    e.preventDefault();
    playerBid(1);
    return true;
  }
  if (e.code === 'Digit2') {
    e.preventDefault();
    playerBid(2);
    return true;
  }
  if (e.code === 'KeyB') {
    e.preventDefault();
    playerBuyout();
    return true;
  }
  if (e.code === 'KeyP') {
    e.preventDefault();
    playerPass();
    return true;
  }
  return false;
}
