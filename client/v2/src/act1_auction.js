import { CATALOG_V2 } from './catalog_data.js';
import { getAssetUrlByKey, getRelicImageUrl, isRelicSidewaysFlatlay, getLoadedImage, loadImage } from './assets.js';
import { iconSvg } from './icons.js';
import { t, pickText, getLang } from './i18n.js';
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
import { showNotice, spawnMoneyFloat, isAnyModalOpen, checkAndShowBailout } from './modals.js';

const ACT1_W = 760;
const ACT1_H = 360;

let act1Hooks = {
  onHudUpdate: () => {},
  onEnterWorkshop: () => {},
  onSyncGameplay: () => {}
};

export function configureAct1Hooks(hooks) {
  act1Hooks = { ...act1Hooks, ...hooks };
}

export function getAct1Runtime() {
  return act1Runtime;
}

const act1Runtime = {
  canvas: null,
  ctx: null,
  rafId: null,
  lastTs: 0,
  shutterAnim: 0,
  beamX: ACT1_W * 0.5,
  beamY: ACT1_H * 0.52,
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
    joe: { cap: 0, folded: false, mood: 'calm', line: '' },
    elena: { cap: 0, folded: false, mood: 'calm', line: '' },
    tex: { cap: 0, folded: false, mood: 'calm', line: '', aggressive: false }
  },
  stageOverlay: 'none' // 'none' | 'won_tarp' | 'tarp_revealed' | 'lost'
};

function isTutorialAuction() {
  return (
    gameState.totalEpisodes === 0 &&
    !gameState.tutorialDone &&
    gameState.episode &&
    gameState.episode.relicKey === 'mechanic'
  );
}

function renderChapterStrip() {
  const strip = document.getElementById('act1-chapter-strip');
  if (!strip) return;
  const ep = gameState.episode;
  const total = CATALOG_V2.districts.length;
  const activeIdx = Math.max(0, Math.min(total - 1, ep?.chapterIndex || 0));
  const curDist = CATALOG_V2.districts[activeIdx];
  const unlockedCnt = CATALOG_V2.districts.filter((_, idx) => isChapterUnlocked(idx)).length;

  const badgeEl = document.getElementById('act1-ch-badge');
  const nameEl = document.getElementById('act1-ch-name');
  const metaEl = document.getElementById('act1-ch-unlocks');
  const drawerBtn = document.getElementById('btn-chapter-drawer');
  const prevBtn = document.getElementById('btn-chapter-prev');
  const nextBtn = document.getElementById('btn-chapter-next');

  if (badgeEl) badgeEl.textContent = `${activeIdx + 1}/${total}`;
  if (nameEl && curDist) nameEl.textContent = pickText(curDist.wingMeta);
  const highestUnlocked = getHighestUnlockedChapterIdx();
  const hasHigherUnlocked = highestUnlocked > activeIdx;
  if (metaEl) {
    metaEl.textContent = hasHigherUnlocked
      ? t('act1.chapter_switcher_new', { unlocked: unlockedCnt, total })
      : t('act1.chapter_switcher', { unlocked: unlockedCnt, total });
    metaEl.classList.toggle('has-new', hasHigherUnlocked);
  }
  if (drawerBtn && curDist) drawerBtn.style.setProperty('--ch-accent', curDist.accent);
  if (prevBtn) prevBtn.setAttribute('aria-label', t('act1.chapter_prev'));
  if (nextBtn) {
    nextBtn.setAttribute('aria-label', t('act1.chapter_next'));
    nextBtn.classList.toggle('has-next-unlock', hasHigherUnlocked);
  }

  const closeDrawer = () => {
    strip.hidden = true;
    drawerBtn?.setAttribute('aria-expanded', 'false');
  };

  const trySwitchChapter = (idx) => {
    if (!isChapterUnlocked(idx)) {
      const d = CATALOG_V2.districts[idx];
      showNotice(
        t('act1.chapter_lock', { rank: d.unlockRule.rank, gal: d.unlockRule.gallery }),
        'warn'
      );
      return;
    }
    if (act1Runtime.stageOverlay !== 'none' && act1Runtime.stageOverlay !== 'lost') return;
    closeDrawer();
    startNewAuctionInChapter(idx);
  };

  if (drawerBtn && drawerBtn.dataset.bound !== '1') {
    drawerBtn.dataset.bound = '1';
    drawerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = strip.hidden;
      strip.hidden = !willOpen;
      drawerBtn.setAttribute('aria-expanded', String(willOpen));
    });
    prevBtn?.addEventListener('click', () => {
      const cur = gameState.episode?.chapterIndex || 0;
      trySwitchChapter((cur - 1 + total) % total);
    });
    nextBtn?.addEventListener('click', () => {
      const cur = gameState.episode?.chapterIndex || 0;
      trySwitchChapter((cur + 1) % total);
    });
    document.addEventListener('click', (e) => {
      if (!strip.hidden && !strip.contains(e.target) && !drawerBtn.contains(e.target)) {
        closeDrawer();
      }
    });
  }

  strip.innerHTML = CATALOG_V2.districts
    .map((d, idx) => {
      const unlocked = isChapterUnlocked(idx);
      const active = ep && ep.chapterIndex === idx;
      const lockTxt = t('act1.chapter_lock', {
        rank: d.unlockRule.rank,
        gal: d.unlockRule.gallery
      });
      return `
        <button type="button"
          class="chapter-chip ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}"
          data-chapter-idx="${idx}"
          ${unlocked ? '' : `title="${lockTxt}"`}
          style="--ch-accent:${d.accent}">
          <span class="ch-num">${idx + 1}</span>
          <span class="ch-name">${pickText(d.wingMeta)}</span>
          ${unlocked ? '' : `<span class="ch-lock">${iconSvg('lock')}</span>`}
        </button>
      `;
    })
    .join('');

  strip.querySelectorAll('[data-chapter-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      trySwitchChapter(Number(btn.getAttribute('data-chapter-idx')));
    });
  });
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
  initAct1Stage();
  scheduleSave();
}

export function initAct1Stage() {
  if (!gameState.episode) rollNewEpisode(gameState.currentChapter);
  const ep = gameState.episode;
  if (ep.relicKey) loadImage(getRelicImageUrl(ep.relicKey));
  act1Runtime.canvas = document.getElementById('act1-canvas');
  act1Runtime.ctx = act1Runtime.canvas ? act1Runtime.canvas.getContext('2d') : null;
  if (act1Runtime.canvas) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    act1Runtime.canvas.width = ACT1_W * dpr;
    act1Runtime.canvas.height = ACT1_H * dpr;
    act1Runtime.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bindAct1PointerEvents();
  }

  act1Runtime.shutterAnim = 0;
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

  setupRivalBrains(ep);
  audioEngine.playShutter();
  audioEngine.startBgm('auction');

  renderChapterStrip();
  renderAct1UI();
  updateAct1ClueList();
  startAct1Loop();

  const highestUnlocked = getHighestUnlockedChapterIdx();
  if (
    highestUnlocked > (gameState.ext?.highestSeenChapter || 0) &&
    gameState.totalEpisodes > 0 &&
    act1Runtime.stageOverlay === 'none'
  ) {
    if (gameState.ext) gameState.ext.highestSeenChapter = highestUnlocked;
    const distUnlocked = CATALOG_V2.districts[highestUnlocked];
    if (distUnlocked) {
      showNotice(t('act1.chapter_unlocked_toast', { name: pickText(distUnlocked.wingMeta) }), 'success');
    }
    scheduleSave();
  }

  checkAndShowBailout();
}

function bindAct1PointerEvents() {
  const cvs = act1Runtime.canvas;
  if (!cvs || cvs.dataset.bound === '1') return;
  cvs.dataset.bound = '1';

  const updatePos = (clientX, clientY) => {
    const r = cvs.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    act1Runtime.userMovedBeam = true;
    act1Runtime.beamX = Math.max(30, Math.min(ACT1_W - 30, ((clientX - r.left) / r.width) * ACT1_W));
    act1Runtime.beamY = Math.max(30, Math.min(ACT1_H - 30, ((clientY - r.top) / r.height) * ACT1_H));
  };

  cvs.addEventListener('pointermove', (e) => updatePos(e.clientX, e.clientY));
  cvs.addEventListener('pointerdown', (e) => {
    audioEngine.init();
    updatePos(e.clientX, e.clientY);
  });
}

function startAct1Loop() {
  if (act1Runtime.rafId) cancelAnimationFrame(act1Runtime.rafId);
  act1Runtime.lastTs = performance.now();

  const tick = (now) => {
    if (gameState.act !== 'act1') {
      act1Runtime.rafId = null;
      return;
    }
    const paused = isAnyModalOpen() || crazyBridge.adPending || document.hidden;
    const dt = paused ? 0 : Math.min(0.05, Math.max(0, (now - act1Runtime.lastTs) / 1000));
    act1Runtime.lastTs = now;

    if (dt > 0) {
      if (act1Runtime.shutterAnim < 1) {
        act1Runtime.shutterAnim = Math.min(1, act1Runtime.shutterAnim + dt * 2.1);
      }
      if (!act1Runtime.userMovedBeam) {
        const sec = now * 0.0014;
        act1Runtime.beamX = ACT1_W * 0.5 + Math.sin(sec) * 185;
        act1Runtime.beamY = ACT1_H * 0.52 + Math.cos(sec * 1.3) * 65;
      }
      updateHotspotDwell(dt);
      updateAuctionClock(dt);
    }

    drawAct1Canvas(now);
    act1Runtime.rafId = requestAnimationFrame(tick);
  };
  act1Runtime.rafId = requestAnimationFrame(tick);
}

function updateHotspotDwell(dt) {
  const ep = gameState.episode;
  if (!ep || act1Runtime.stageOverlay !== 'none') return;
  const relic = CATALOG_V2.relics[ep.relicKey];
  const hotspots = relic.auctionClues.hotspots;
  let foundIdx = -1;

  for (let i = 0; i < hotspots.length; i++) {
    if (ep.cluesDiscovered[i]) continue;
    const hx = hotspots[i].x * ACT1_W;
    const hy = hotspots[i].y * ACT1_H;
    const dist = Math.hypot(act1Runtime.beamX - hx, act1Runtime.beamY - hy);
    if (dist <= 68) {
      foundIdx = i;
      act1Runtime.dwellTimes[i] = Math.min(0.9, act1Runtime.dwellTimes[i] + dt);
      if (act1Runtime.dwellTimes[i] >= 0.9) {
        ep.cluesDiscovered[i] = true;
        audioEngine.playLoupeReveal(0.94 + i * 0.06);
        updateAct1ClueList();
        scheduleSave();
      }
      break;
    } else {
      act1Runtime.dwellTimes[i] = Math.max(0, act1Runtime.dwellTimes[i] - dt * 0.6);
    }
  }
  act1Runtime.activeHotspot = foundIdx;
}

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

  renderAuctionTimerOnly();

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
  renderRivalCards();
}

function triggerBidValuePulse() {
  const el = document.getElementById('act1-bid-val');
  if (!el) return;
  el.classList.remove('bid-flash');
  void el.offsetWidth;
  el.classList.add('bid-flash');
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
  renderAct1UI();
  triggerBidValuePulse();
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
    showNotice(pickText({ en: 'Not enough cash for that bid.', es: 'Efectivo insuficiente para esa puja.', zh: '手头现金不足以跟这口价。' }), 'warn');
    return;
  }

  audioEngine.init();
  audioEngine.playBidTick(true);
  act1Runtime.currentBid = target;
  act1Runtime.leader = 'player';
  act1Runtime.roundCount += 1;
  act1Runtime.bidCooldown = 1;
  act1Runtime.timerSec = Math.max(act1Runtime.timerSec, 6);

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
  renderAct1UI();
  triggerBidValuePulse();
}

export function getBuyoutPrice() {
  return Math.round((act1Runtime.currentBid * 1.75) / 5) * 5;
}

export function playerBuyout() {
  if (crazyBridge.adPending || !act1Runtime.inProgress || act1Runtime.closing || act1Runtime.stageOverlay !== 'none') return;
  const price = getBuyoutPrice();
  if (price > gameState.cash) {
    showNotice(pickText({ en: 'Not enough cash for Buyout.', es: 'Efectivo insuficiente para la compra directa.', zh: '现金不足，无法买断。' }), 'warn');
    return;
  }
  audioEngine.init();
  act1Runtime.currentBid = price;
  act1Runtime.leader = 'player';
  settleAuctionHammer();
}

export function playerPass() {
  if (crazyBridge.adPending || !act1Runtime.inProgress || act1Runtime.closing || act1Runtime.stageOverlay !== 'none') return;
  if (act1Runtime.leader === 'player') return;
  audioEngine.init();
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
      showNotice(t('modal.contract_complete', { title: pickText(ct.title), cash: ct.cash.toLocaleString(), seals: ct.seals }), 'success');
    }
    audioEngine.playFanfare();
    spawnMoneyFloat(bonus, document.getElementById('hud-cash-pill'));
    act1Runtime.stageOverlay = 'lost';
    renderAct1LostBanner(
      t('act1.bluff_trap_title'),
      t('act1.bluff_trap_body', { name: rivalName, bonus: bonus.toLocaleString() }),
      true,
      soldPrice
    );
  } else {
    const passSummary = computeLockerAppraisalSummary(ep, soldPrice);
    if (ep.outcome === 'authentic' && passSummary && passSummary.rivalDelta > 0) {
      recordEpisodePerformance(gameState.ext, false);
    }
    decrementRivalGrudges();
    act1Runtime.stageOverlay = 'lost';
    renderAct1LostBanner(
      t('act1.auctioneer_sold_rival', { name: rivalName, amt: act1Runtime.currentBid.toLocaleString() }),
      t('act1.rival_won_body', { name: rivalName }),
      false,
      soldPrice
    );
  }
  act1Hooks.onHudUpdate();
  scheduleSave();
}

function settleAuctionHammer() {
  if (act1Runtime.closing) return;
  act1Runtime.closing = true;
  act1Runtime.inProgress = false;
  audioEngine.playGavel();

  const ep = gameState.episode;
  if (act1Runtime.leader === 'player') {
    if (act1Runtime.currentBid > gameState.cash) {
      act1Runtime.currentBid = gameState.cash;
    }
    gameState.cash -= act1Runtime.currentBid;
    ep.winningCost = act1Runtime.currentBid;
    spawnMoneyFloat(-ep.winningCost, document.getElementById('hud-cash-pill'));
    if (ep.mutatorId === 'blackout') {
      const rebate = Math.max(15, Math.round((ep.winningCost * 0.12) / 5) * 5);
      gameState.cash += rebate;
      ep.bountyEarned += rebate;
      showNotice(t('act1.rebate_notice', { amt: rebate.toLocaleString() }), 'success');
    }
    act1Runtime.stageOverlay = 'won_tarp';
    renderAct1UI();
    act1Hooks.onHudUpdate();
    scheduleSave();
  } else {
    const soldPrice = act1Runtime.leader === 'none' ? 0 : act1Runtime.currentBid;
    const lostSummary = computeLockerAppraisalSummary(ep, soldPrice);
    if ((ep.outcome === 'counterfeit' || ep.outcome === 'empty_junk') && soldPrice > 0) {
      recordEpisodePerformance(gameState.ext, true);
    } else if (ep.outcome === 'authentic' && lostSummary && lostSummary.rivalDelta > 0) {
      recordEpisodePerformance(gameState.ext, false);
    }
    decrementRivalGrudges();
    const rivalId = act1Runtime.leader === 'none' ? (act1Runtime.seatIds[0] || 'joe') : act1Runtime.leader;
    const rivalName = t(`rival.${rivalId}.name`);
    act1Runtime.stageOverlay = 'lost';
    renderAct1LostBanner(
      t('act1.auctioneer_sold_rival', { name: rivalName, amt: act1Runtime.currentBid.toLocaleString() }),
      t('act1.rival_won_body', { name: rivalName }),
      false,
      soldPrice
    );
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
    // Unlock one undiscovered hotspot
    const nextIdx = ep.cluesDiscovered.findIndex((v) => !v);
    if (nextIdx >= 0) ep.cluesDiscovered[nextIdx] = true;
    audioEngine.playLoupeReveal(1.12);
    updateAct1ClueList();
    renderAct1UI();
    scheduleSave();
  };

  if (useAd) {
    crazyBridge.requestRewardedAd({
      onFinished: applyScan,
      onError: () => showNotice(pickText({ en: 'Ad unavailable.', es: 'Anuncio no disponible.', zh: '广告暂不可用。' }), 'warn')
    });
  } else {
    if (gameState.cash < cost) {
      showNotice(pickText({ en: 'Insufficient cash for scan.', es: 'Efectivo insuficiente para escanear.', zh: '现金不足，无法扫描。' }), 'warn');
      return;
    }
    gameState.cash -= cost;
    spawnMoneyFloat(-cost, document.getElementById('btn-act1-scan'));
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
    spawnMoneyFloat(instantTotal, document.getElementById('act1-stage-overlay'));
  }

  act1Runtime.stageOverlay = 'tarp_revealed';
  if (ep.outcome === 'empty_junk') {
    gameState.totalEpisodes += 1;
    recordEpisodePerformance(gameState.ext, false);
    addReputationXp(20);
    decrementRivalGrudges();
  }
  act1Hooks.onHudUpdate();
  renderAct1UI();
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
      spawnMoneyFloat(refundAmt, document.getElementById('hud-cash-pill'));
      showNotice(t('act1.empty_refund_done', { amt: refundAmt.toLocaleString() }), 'success');
      act1Hooks.onHudUpdate();
      renderAct1UI();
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

function computeLockerAppraisalSummary(ep, soldPrice) {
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

function renderAct1LostBanner(title, body, isTrap, soldPrice = 0) {
  renderAct1UI();
  const overlay = document.getElementById('act1-stage-overlay');
  if (!overlay) return;
  const summary = computeLockerAppraisalSummary(gameState.episode, soldPrice);
  const verdictHtml = summary && summary.rivalDelta !== null
    ? `<span class="lost-verdict ${summary.rivalDelta < 0 ? 'dodged' : 'missed'}">${
        summary.rivalDelta < 0
          ? t('act1.lost_rival_loss', { amt: Math.abs(summary.rivalDelta).toLocaleString() })
          : t('act1.lost_rival_gain', { amt: Math.abs(summary.rivalDelta).toLocaleString() })
      }</span>`
    : '';
  const appHtml = summary
    ? `<div class="lost-appraisal-box">
         <div class="lost-app-row">
           <span class="lost-app-lbl">${t('act1.lost_total_val')}</span>
           <strong class="lost-app-total">$${summary.totalVal.toLocaleString()}</strong>
         </div>
         <div class="lost-app-sub">
           <span class="lost-kind-tag ${summary.outcomeClass}">${summary.kindLabel}</span>
           <span class="lost-item-name">${summary.itemName}</span>
           ${verdictHtml}
         </div>
       </div>`
    : '';

  overlay.hidden = false;
  overlay.innerHTML = `
    <div class="tarp-card lost-card ${isTrap ? 'trap-win' : ''}">
      <div class="tarp-badge">${isTrap ? iconSvg('check') : iconSvg('warn')} ${title}</div>
      <p class="tarp-desc">${body}</p>
      ${appHtml}
      <button type="button" id="btn-act1-next-lot" class="btn-primary-brass">${iconSvg('arrow_right')} ${t('act1.next_unit')}</button>
    </div>
  `;
  document.getElementById('btn-act1-next-lot')?.addEventListener('click', () => {
    startNewAuctionInChapter(gameState.currentChapter);
  });
}

function renderAuctionTimerOnly() {
  const timerEl = document.getElementById('act1-timer-val');
  if (!timerEl) return;
  if (isTutorialAuction() && act1Runtime.leader === 'none') {
    timerEl.textContent = t('act1.status_wait');
    timerEl.classList.remove('urgent');
  } else {
    timerEl.textContent = `00:${String(act1Runtime.timerSec).padStart(2, '0')}`;
    timerEl.classList.toggle('urgent', act1Runtime.timerSec > 0 && act1Runtime.timerSec <= 3);
  }
}

const RIVAL_MOOD_TAG_MAP = {
  skeptical: ['act1.tag_skeptic', 'skeptic'],
  snipe: ['act1.tag_snipe', 'snipe'],
  hype: ['act1.tag_hype', 'hype'],
  sweat: ['act1.tag_sweat', 'sweat'],
  whale: ['act1.tag_whale', 'whale'],
  lurk: ['act1.tag_lurk', 'lurk']
};

function renderRivalCards() {
  for (let slotIdx = 0; slotIdx < 3; slotIdx++) {
    const id = act1Runtime.seatIds[slotIdx];
    const card = document.getElementById(`rival-seat-${slotIdx}`);
    const r = id ? act1Runtime.rivals[id] : null;
    if (!card || !r) continue;
    const grudge = gameState.rivalGrudges?.[id] || 0;
    const wasLeading = card.classList.contains('leading');
    const isLeading = act1Runtime.leader === id;
    card.dataset.rivalId = id;
    card.classList.toggle('leading', isLeading);
    card.classList.toggle('folded', r.folded);
    card.classList.toggle('tell-sweat', r.mood === 'sweat' && !r.folded);
    card.classList.toggle('tell-skeptical', r.mood === 'skeptical');
    card.classList.toggle('tell-snipe', r.mood === 'snipe' && !r.folded);
    card.classList.toggle('tell-hype', r.mood === 'hype' && !r.folded);
    card.classList.toggle('tell-whale', r.mood === 'whale' && !r.folded);
    card.classList.toggle('vendetta', grudge > 0);
    if (isLeading && !wasLeading) {
      card.classList.remove('bid-pop');
      void card.offsetWidth;
      card.classList.add('bid-pop');
    }

    const img = card.querySelector('.rival-avatar');
    if (img && img.dataset.rivalId !== id) {
      img.dataset.rivalId = id;
      img.src = getAssetUrlByKey(`rival_${id}`);
      img.alt = t(`rival.${id}.name`);
    }
    const nameEl = card.querySelector('.rival-name');
    if (nameEl) nameEl.textContent = t(`rival.${id}.name`);
    const tagEl = card.querySelector('.rival-status-tag');
    if (tagEl) {
      let tagText = '';
      let tagKind = '';
      if (isLeading) {
        tagText = t('act1.tag_lead');
        tagKind = 'lead';
      } else if (r.mood === 'skeptical') {
        tagText = t('act1.tag_skeptic');
        tagKind = 'skeptic';
      } else if (r.folded) {
        tagText = t('act1.tag_fold');
        tagKind = 'fold';
      } else if (RIVAL_MOOD_TAG_MAP[r.mood]) {
        const [i18nKey, cls] = RIVAL_MOOD_TAG_MAP[r.mood];
        tagText = t(i18nKey);
        tagKind = cls;
      }
      tagEl.hidden = !tagText;
      tagEl.textContent = tagText;
      tagEl.className = `rival-status-tag ${tagKind}`;
    }
    const roleEl = card.querySelector('.rival-role');
    if (roleEl) {
      roleEl.textContent = grudge > 0
        ? `${t(`rival.${id}.role`)} · ${t('act1.vendetta_badge', { n: grudge })}`
        : t(`rival.${id}.role`);
    }
    const speechEl = card.querySelector('.rival-speech');
    if (speechEl) speechEl.textContent = pickText(r.line);
  }
}

function updateAct1ClueList() {
  const ep = gameState.episode;
  if (!ep) return;
  const relic = CATALOG_V2.relics[ep.relicKey];
  const clues = relic.auctionClues[ep.outcome] || relic.auctionClues.authentic;
  const count = ep.cluesDiscovered.filter(Boolean).length;

  const badge = document.getElementById('act1-clues-count');
  if (badge) badge.textContent = t('act1.clues_found', { n: count });

  const list = document.getElementById('act1-clues-list');
  if (list) {
    const items = clues.map((c, idx) => {
      const found = ep.cluesDiscovered[idx];
      return `<div class="clue-pill ${found ? 'revealed' : 'hidden'}">${
        found ? `${iconSvg('loupe')} ${pickText(c)}` : `${iconSvg('flashlight')} ???`
      }</div>`;
    });
    if (ep.scanned) {
      const scanText =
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
      items.push(`<div class="clue-pill scanned">${iconSvg('radar')} ${scanText}</div>`);
    }
    list.innerHTML = items.join('');
  }
}

export function renderAct1UI() {
  const ep = gameState.episode;
  if (!ep) return;
  const dist = CATALOG_V2.districts[ep.chapterIndex];
  const relic = CATALOG_V2.relics[ep.relicKey];

  renderChapterStrip();
  updateAct1ClueList();

  const lotBadge = document.getElementById('act1-lot-badge');
  if (lotBadge) {
    lotBadge.textContent = `${pickText(dist.badge)} · ${t('act1.lot_badge', { num: ep.unitNumber })}`;
    lotBadge.style.borderColor = dist.accent;
  }

  const mutPill = document.getElementById('act1-mutator-pill');
  if (mutPill) {
    const mut = CATALOG_V2.auctionMutators?.[ep.mutatorId];
    if (mut && ep.mutatorId !== 'standard') {
      mutPill.hidden = false;
      mutPill.textContent = pickText(mut.label);
      mutPill.title = pickText(mut.desc);
    } else {
      mutPill.hidden = true;
    }
  }

  const heatPill = document.getElementById('act1-heat-pill');
  if (heatPill) {
    const isHot = !isTutorialAuction() && act1Runtime.heatProfile?.tier === 'hot';
    if (isHot) {
      heatPill.hidden = false;
      heatPill.textContent = t('act1.heat_hot_pill');
      heatPill.title = t('act1.heat_hot_tip');
    } else {
      heatPill.hidden = true;
    }
  }

  const contractBar = document.getElementById('act1-contract-bar');
  if (contractBar) {
    ensureCommissionsPopulated();
    const firstCtr = gameState.commissions[0];
    const tpl = firstCtr && (CATALOG_V2.commissionTemplates || []).find((x) => x.id === firstCtr.templateId);
    if (firstCtr && tpl) {
      const dailyBadge = firstCtr.isDaily ? `<span class="daily-bounty-pill">${t('act1.daily_tag')}</span> ` : '';
      contractBar.innerHTML = `${iconSvg('scroll')} ${dailyBadge}<span>${t('act1.contract_strip', {
        title: pickText(tpl.title),
        cur: firstCtr.progress,
        tgt: firstCtr.targetCount
      })}</span>`;
    } else {
      contractBar.innerHTML = `${iconSvg('scroll')} <span>${t('act1.contract_none')}</span>`;
    }
  }

  document.getElementById('act1-bid-label').textContent =
    act1Runtime.leader === 'none' ? t('act1.reserve') : t('act1.highest');
  document.getElementById('act1-bid-val').textContent = `$${act1Runtime.currentBid.toLocaleString()}`;

  const leaderLabel =
    act1Runtime.leader === 'none'
      ? t('act1.leader_none')
      : act1Runtime.leader === 'player'
        ? t('act1.leader_you')
        : t(`rival.${act1Runtime.leader}.name`);
  document.getElementById('act1-leader-pill').textContent = leaderLabel;
  document.getElementById('act1-hint-text').textContent = t('act1.flashlight_hint');

  const speechEl = document.getElementById('act1-auctioneer-line');
  if (speechEl) {
    if (act1Runtime.stageOverlay === 'won_tarp' || act1Runtime.stageOverlay === 'tarp_revealed') {
      speechEl.textContent = t('act1.auctioneer_sold_you', { amt: ep.winningCost.toLocaleString() });
    } else {
      speechEl.textContent = t('act1.auctioneer_intro');
    }
  }
  const aucImg = document.getElementById('act1-auctioneer-img');
  if (aucImg && !aucImg.src) aucImg.src = getAssetUrlByKey('char_auctioneer');

  renderAuctionTimerOnly();
  renderRivalCards();

  // Buttons
  const isOpening = act1Runtime.leader === 'none';
  const isLeading = act1Runtime.leader === 'player';
  const locked = !act1Runtime.inProgress || act1Runtime.closing || act1Runtime.stageOverlay !== 'none';

  const btn1 = document.getElementById('btn-act1-bid1');
  const btn2 = document.getElementById('btn-act1-bid2');
  const btnBuy = document.getElementById('btn-act1-buyout');
  const btnPass = document.getElementById('btn-act1-pass');
  const btnScan = document.getElementById('btn-act1-scan');

  const next1 = isOpening ? act1Runtime.currentBid : act1Runtime.currentBid + act1Runtime.stepAmt;
  const next2 = isOpening ? act1Runtime.currentBid + act1Runtime.stepAmt : act1Runtime.currentBid + act1Runtime.stepAmt * 2;
  const buyoutQuote = getBuyoutPrice();

  if (btn1) {
    btn1.innerHTML = `${iconSvg('gavel')} ${
      isOpening
        ? t('act1.btn_bid1', { amt: next1.toLocaleString() })
        : t('act1.btn_step1', { step: act1Runtime.stepAmt, amt: next1.toLocaleString() })
    }`;
    btn1.disabled = locked || isLeading || next1 > gameState.cash;
  }
  if (btn2) {
    btn2.innerHTML = `${iconSvg('gavel')} ${t('act1.btn_step2', {
      step: isOpening ? act1Runtime.stepAmt : act1Runtime.stepAmt * 2,
      amt: next2.toLocaleString()
    })}`;
    btn2.disabled = locked || isLeading || next2 > gameState.cash;
  }
  if (btnBuy) {
    btnBuy.textContent = t('act1.btn_buyout', { amt: buyoutQuote.toLocaleString() });
    btnBuy.disabled = locked || buyoutQuote > gameState.cash;
  }
  if (btnPass) {
    btnPass.textContent = t('act1.btn_pass');
    btnPass.disabled = locked || isLeading;
  }
  if (btnScan) {
    const scanCost = Math.max(40, Math.round((ep.startBid * 0.12) / 5) * 5);
    btnScan.innerHTML = ep.scanned
      ? `${iconSvg('check')} ${t('act1.scan_done')}`
      : !crazyBridge.adsDisabled
        ? `${iconSvg('video')} ${t('act1.scan_ad')}`
        : `${iconSvg('radar')} ${t('act1.scan_cash', { cost: scanCost.toLocaleString() })}`;
    btnScan.disabled = locked || ep.scanned || (crazyBridge.adsDisabled && gameState.cash < scanCost);
  }

  // Stage overlay (Won tarp / Revealed)
  const overlay = document.getElementById('act1-stage-overlay');
  if (overlay) {
    if (act1Runtime.stageOverlay === 'won_tarp') {
      overlay.hidden = false;
      overlay.innerHTML = `
        <div class="tarp-card">
          <div class="tarp-badge">${iconSvg('gavel')} ${t('act1.tarp_title')}</div>
          <p class="tarp-desc">${t('act1.tarp_won_sub')}</p>
          <button type="button" id="btn-pull-tarp" class="btn-primary-brass">${iconSvg('arrow_right')} ${t('act1.tarp_btn')}</button>
        </div>
      `;
      document.getElementById('btn-pull-tarp')?.addEventListener('click', pullTarpOpen);
    } else if (act1Runtime.stageOverlay === 'tarp_revealed') {
      overlay.hidden = false;
      if (ep.outcome === 'empty_junk') {
        const showEmptyAd = !crazyBridge.adsDisabled && !ep.emptyRefunded && ep.winningCost > 0;
        const refundAmt = showEmptyAd ? Math.max(40, Math.round((ep.winningCost * 0.80) / 5) * 5) : 0;
        overlay.innerHTML = `
          <div class="tarp-card">
            <div class="tarp-badge">${iconSvg('warn')} ${t('act1.tarp_empty_title')}</div>
            <p class="tarp-desc">${t('act1.tarp_empty_body', { scrap: ep.scrapEarned.toLocaleString() })}</p>
            ${showEmptyAd ? `<button type="button" id="btn-act1-empty-refund" class="btn-primary-indigo">${iconSvg('video')} ${t('act1.btn_empty_refund_ad', { amt: refundAmt.toLocaleString() })}</button>` : ''}
            <button type="button" id="btn-proceed-act1" class="btn-primary-brass">${iconSvg('arrow_right')} ${t('act1.next_unit')}</button>
          </div>
        `;
        document.getElementById('btn-act1-empty-refund')?.addEventListener('click', requestEmptyLockerRefundAd);
      } else {
        const varLabel = t(`act1.variance.${ep.varianceId}`);
        const rotCls = isRelicSidewaysFlatlay(ep.relicKey) ? 'relic-upright-rot' : '';
        const fallbackSec = relic.secondaryItems?.[0];
        const caseTitle = ep.sideCaseTitle || fallbackSec?.name || relic.salvage.name;
        const caseVal = ep.sideCaseVal || fallbackSec?.val || 0;
        const caseTag = ep.doubleHaulBonus > 0 ? t('act1.haul_bonus') : t('act1.haul_case');
        overlay.innerHTML = `
          <div class="tarp-card tarp-haul-card reveal-pop">
            <div class="tarp-badge">${iconSvg('check')} ${varLabel}</div>
            <div class="tarp-haul-grid">
              <div class="haul-slot side">
                <span class="haul-tag">${t('act1.haul_crate')}</span>
                <img class="haul-thumb" src="${getAssetUrlByKey('prop_crate')}" alt="" />
                <div class="haul-name">${pickText(relic.salvage.name)}</div>
                <div class="haul-val">+$${ep.scrapEarned.toLocaleString()}</div>
              </div>
              <div class="haul-slot main">
                <span class="haul-tag main">${t('act1.haul_main')}</span>
                <img class="haul-thumb main ${rotCls}" src="${getRelicImageUrl(ep.relicKey)}" alt="${pickText(relic.titles)}" />
                <div class="haul-name main">${pickText(relic.titles)}</div>
              </div>
              <div class="haul-slot side">
                <span class="haul-tag">${caseTag}</span>
                <img class="haul-thumb" src="${getAssetUrlByKey('prop_case')}" alt="" />
                <div class="haul-name">${pickText(caseTitle)}</div>
                <div class="haul-val">+$${caseVal.toLocaleString()}</div>
              </div>
            </div>
            <button type="button" id="btn-proceed-act1" class="btn-primary-emerald">${iconSvg('arrow_right')} ${t('act1.to_workshop')}</button>
          </div>
        `;
      }
      document.getElementById('btn-proceed-act1')?.addEventListener('click', proceedFromAct1);
    } else if (act1Runtime.stageOverlay === 'none') {
      overlay.hidden = true;
      overlay.innerHTML = '';
    }
  }
}

function drawAct1Canvas(now) {
  const ctx = act1Runtime.ctx;
  const ep = gameState.episode;
  if (!ctx || !ep) return;

  ctx.clearRect(0, 0, ACT1_W, ACT1_H);

  // 1. Storage bay background
  const bgImg = getLoadedImage(getAssetUrlByKey('scene_locker'));
  if (bgImg) {
    const scale = Math.max(ACT1_W / bgImg.width, ACT1_H / bgImg.height);
    const dw = bgImg.width * scale;
    const dh = bgImg.height * scale;
    ctx.drawImage(bgImg, (ACT1_W - dw) * 0.5, ACT1_H - dh, dw, dh);
  } else {
    ctx.fillStyle = '#14110f';
    ctx.fillRect(0, 0, ACT1_W, ACT1_H);
  }

  // 2. Partial hidden relic silhouette behind varied crate/tarp layouts (40-50% peeking)
  const ACT1_LOCKER_LAYOUTS = [
    {
      relX: 0.52,
      relY: 0.50,
      props: [
        { key: 'prop_tarp', x: 0.34, y: 0.48, w: 168, h: 155, flip: false },
        { key: 'prop_crate', x: 0.13, y: 0.49, w: 148, h: 148, flip: false },
        { key: 'prop_case', x: 0.64, y: 0.52, w: 142, h: 142, flip: false }
      ]
    },
    {
      relX: 0.46,
      relY: 0.48,
      props: [
        { key: 'prop_crate', x: 0.62, y: 0.47, w: 154, h: 150, flip: true },
        { key: 'prop_case', x: 0.15, y: 0.52, w: 146, h: 142, flip: false },
        { key: 'prop_tarp', x: 0.36, y: 0.53, w: 166, h: 150, flip: false }
      ]
    },
    {
      relX: 0.54,
      relY: 0.47,
      props: [
        { key: 'prop_salvage', x: 0.12, y: 0.50, w: 128, h: 128, flip: false },
        { key: 'prop_crate', x: 0.26, y: 0.54, w: 144, h: 140, flip: false },
        { key: 'prop_tarp', x: 0.50, y: 0.52, w: 162, h: 148, flip: true },
        { key: 'prop_case', x: 0.70, y: 0.50, w: 138, h: 138, flip: false }
      ]
    },
    {
      relX: 0.48,
      relY: 0.46,
      props: [
        { key: 'prop_case', x: 0.16, y: 0.49, w: 150, h: 144, flip: true },
        { key: 'prop_tarp', x: 0.28, y: 0.55, w: 170, h: 146, flip: false },
        { key: 'prop_crate', x: 0.60, y: 0.48, w: 152, h: 148, flip: false }
      ]
    }
  ];
  const layoutIdx = isTutorialAuction() ? 0 : (ep.seed >>> 0) % ACT1_LOCKER_LAYOUTS.length;
  const layout = ACT1_LOCKER_LAYOUTS[layoutIdx];
  const relic = CATALOG_V2.relics[ep.relicKey];
  const centerImg = ep.outcome === 'empty_junk'
    ? getLoadedImage(getAssetUrlByKey('prop_salvage'))
    : getLoadedImage(getRelicImageUrl(ep.relicKey));

  if (centerImg) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    const size = 200;
    const rx = ACT1_W * layout.relX - size * 0.5;
    const ry = ACT1_H * layout.relY - size * 0.5;
    // Slight warehouse shade preserving silhouette detail under the beam
    ctx.filter = ep.outcome === 'counterfeit' ? 'brightness(0.86) contrast(1.08)' : 'brightness(0.84)';
    if (ep.outcome !== 'empty_junk' && isRelicSidewaysFlatlay(ep.relicKey)) {
      ctx.translate(rx + size * 0.5, ry + size * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.drawImage(centerImg, -size * 0.5, -size * 0.5, size, size);
    } else {
      ctx.drawImage(centerImg, rx, ry, size, size);
    }
    ctx.restore();
  }

  for (const p of layout.props) {
    const pImg = getLoadedImage(getAssetUrlByKey(p.key));
    if (!pImg) continue;
    const px = ACT1_W * p.x;
    const py = ACT1_H * p.y;
    if (p.flip) {
      ctx.save();
      ctx.translate(px + p.w, py);
      ctx.scale(-1, 1);
      ctx.drawImage(pImg, 0, 0, p.w, p.h);
      ctx.restore();
    } else {
      ctx.drawImage(pImg, px, py, p.w, p.h);
    }
  }

  // 3. Darkness mask punched with soft flashlight cone
  ctx.save();
  const isBlackout = ep.mutatorId === 'blackout';
  const beamInner = isBlackout ? 16 : 24;
  const beamOuter = isBlackout ? 95 : 155;
  const darkGrad = ctx.createRadialGradient(
    act1Runtime.beamX,
    act1Runtime.beamY,
    beamInner,
    act1Runtime.beamX,
    act1Runtime.beamY,
    beamOuter
  );
  darkGrad.addColorStop(0, 'rgba(10, 8, 6, 0.04)');
  darkGrad.addColorStop(0.55, 'rgba(10, 8, 6, 0.48)');
  darkGrad.addColorStop(1, 'rgba(8, 6, 5, 0.93)');
  ctx.fillStyle = darkGrad;
  ctx.fillRect(0, 0, ACT1_W, ACT1_H);

  // Warm tungsten beam glow
  const beamGlow = ctx.createRadialGradient(
    act1Runtime.beamX,
    act1Runtime.beamY,
    8,
    act1Runtime.beamX,
    act1Runtime.beamY,
    130
  );
  beamGlow.addColorStop(0, 'rgba(255, 224, 150, 0.20)');
  beamGlow.addColorStop(1, 'rgba(255, 210, 120, 0)');
  ctx.fillStyle = beamGlow;
  ctx.fillRect(0, 0, ACT1_W, ACT1_H);

  // Floating warehouse dust motes caught softly inside the flashlight cone
  for (let m = 0; m < 18; m++) {
    const mx = ((m * 173 + now * (0.012 + (m % 3) * 0.004)) % (ACT1_W - 40)) + 20;
    const my = ((m * 97 + Math.sin(now * 0.001 + m) * 14 + ACT1_H) % (ACT1_H - 30)) + 15;
    const dm = Math.hypot(mx - act1Runtime.beamX, my - act1Runtime.beamY);
    if (dm < beamOuter * 0.92) {
      const a = (1 - dm / (beamOuter * 0.92)) * 0.36;
      ctx.fillStyle = `rgba(255, 232, 175, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m % 2 === 0 ? 1.5 : 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 4. Inspection hotspot markers & optical reveal progress (pure raster sprites)
  const hotspots = relic.auctionClues.hotspots;
  const pinImg = getLoadedImage(getAssetUrlByKey('ui_target_pin'));
  const revealImg = getLoadedImage(getAssetUrlByKey('fx_reveal'));
  const contactImg = getLoadedImage(getAssetUrlByKey('fx_power_contact'));

  for (let i = 0; i < hotspots.length; i++) {
    const hx = hotspots[i].x * ACT1_W;
    const hy = hotspots[i].y * ACT1_H;
    const discovered = ep.cluesDiscovered[i];
    const dist = Math.hypot(act1Runtime.beamX - hx, act1Runtime.beamY - hy);
    const near = dist <= 135;
    if (!near && !discovered) continue;

    ctx.save();
    if (discovered) {
      if (contactImg) {
        ctx.drawImage(contactImg, 768, 0, 256, 256, hx - 22, hy - 22, 44, 44);
      }
      if (revealImg) {
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.52;
        ctx.drawImage(revealImg, 512, 0, 256, 256, hx - 24, hy - 24, 48, 48);
      }
    } else {
      const pulse = 1 + Math.sin(now * 0.006 + i) * 0.06;
      const pinSz = 38 * pulse;
      if (pinImg) {
        ctx.globalAlpha = 0.94;
        ctx.drawImage(pinImg, hx - pinSz * 0.5, hy - pinSz * 0.5, pinSz, pinSz);
      }
      if (act1Runtime.dwellTimes[i] > 0) {
        const pct = Math.min(1, act1Runtime.dwellTimes[i] / 0.9);
        ctx.beginPath();
        ctx.arc(hx, hy, 24, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
        ctx.strokeStyle = 'rgba(247, 217, 139, 0.95)';
        ctx.lineWidth = 3;
        ctx.stroke();
        if (revealImg) {
          const rSz = 26 + pct * 34;
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = 0.45 + pct * 0.55;
          ctx.drawImage(revealImg, 256, 0, 256, 256, hx - rSz * 0.5, hy - rSz * 0.5, rSz, rSz);
        }
      }
    }
    ctx.restore();
  }

  // 5. Real painted corrugated shutter roll-up curtain during opening animation
  if (act1Runtime.shutterAnim < 1) {
    const shutH = Math.round(ACT1_H * (1 - act1Runtime.shutterAnim));
    const shutImg = getLoadedImage(getAssetUrlByKey('setpiece_shutter'));
    if (shutImg && shutH > 0) {
      const totalH = 712;
      const srcH = Math.max(2, Math.round(totalH * (shutH / ACT1_H)));
      const srcY = 28 + totalH - srcH;
      ctx.drawImage(shutImg, 56, srcY, 400, srcH, 0, 0, ACT1_W, shutH);
    }
  }
}

export function handleAct1Keydown(e) {
  if (gameState.act !== 'act1' || isAnyModalOpen()) return false;
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return false;
  const tag = e.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return false;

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
