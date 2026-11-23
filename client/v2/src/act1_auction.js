import { CATALOG_V2 } from './catalog_data.js';
import { getAssetUrlByKey, getRelicImageUrl, isRelicSidewaysFlatlay, getLoadedImage, loadImage } from './assets.js';
import { iconSvg } from './icons.js';
import { t, pickText, getLang } from './i18n.js';
import { audioEngine } from './audio.js';
import { crazyBridge } from './sdk.js';
import {
  gameState,
  isChapterUnlocked,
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
  leader: 'none', // 'none' | 'player' | 'joe' | 'elena' | 'tex'
  timerSec: 15,
  timerAcc: 0,
  roundCount: 0,
  rivals: {
    joe: { cap: 0, folded: false, mood: 'calm', line: '' },
    elena: { cap: 0, folded: false, mood: 'calm', line: '' },
    tex: { cap: 0, folded: false, mood: 'calm', line: '', bluffing: false }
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
  if (metaEl) metaEl.textContent = t('act1.chapter_switcher', { unlocked: unlockedCnt, total });
  if (drawerBtn && curDist) drawerBtn.style.setProperty('--ch-accent', curDist.accent);
  if (prevBtn) prevBtn.setAttribute('aria-label', t('act1.chapter_prev'));
  if (nextBtn) nextBtn.setAttribute('aria-label', t('act1.chapter_next'));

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

function setupRivalBrains(ep) {
  const base = ep.startBid;
  const isAuth = ep.outcome === 'authentic';
  const isFake = ep.outcome === 'counterfeit';
  const isEmpty = ep.outcome === 'empty_junk';
  const varBoost = isAuth ? (ep.varianceId === 'mythic' ? 0.35 : ep.varianceId === 'sleeper' ? 0.18 : 0) : 0;
  const estateBoost = ep.mutatorId === 'estate_sealed' ? 1.18 : 1.0;

  // Joe: Scrapper floor gauge
  const joeGrudge = (gameState.rivalGrudges?.joe || 0) > 0 ? 1.15 : 1.0;
  const joeMult = (isEmpty ? 0.95 : 1.12 + Math.random() * 0.16) * estateBoost * joeGrudge;
  // Elena: Expert — spots counterfeits early! High ceiling on real treasures.
  const elenaGrudge = (gameState.rivalGrudges?.elena || 0) > 0 ? 1.15 : 1.0;
  let elenaMult = 1.05;
  if (isFake) elenaMult = 1.02 + Math.random() * 0.08;
  else if (isEmpty) elenaMult = 0.98;
  else elenaMult = (1.48 + Math.random() * 0.38 + varBoost) * estateBoost * elenaGrudge;

  // Tex: Wildcard — 35% chance to bluff aggressively on counterfeit/mediocre units
  const texGrudge = (gameState.rivalGrudges?.tex || 0) > 0 ? 1.15 : 1.0;
  const texBluffing = !isTutorialAuction() && (isFake || Math.random() < 0.35);
  let texMult = (texBluffing ? 1.48 + Math.random() * 0.42 : 1.18 + Math.random() * 0.25) * estateBoost * texGrudge;
  if (isTutorialAuction()) {
    texMult = 0.9;
    elenaMult = 0.9;
  }

  act1Runtime.rivals = {
    joe: {
      cap: Math.round((base * joeMult) / 5) * 5,
      folded: false,
      mood: 'calm',
      line: {
        en: 'Checking crate weight...',
        es: 'Calculando peso...',
        zh: '先估一下铁料重量……'
      }
    },
    elena: {
      cap: Math.round((base * elenaMult) / 5) * 5,
      folded: false,
      mood: 'calm',
      line: {
        en: 'Inspecting finish...',
        es: 'Revisando acabado...',
        zh: '打量品相细节中……'
      }
    },
    tex: {
      cap: Math.round((base * texMult) / 5) * 5,
      folded: false,
      mood: texBluffing ? 'sweat' : 'calm',
      bluffing: texBluffing,
      line: texBluffing
        ? {
            en: 'I feel lucky on this bay!',
            es: '¡Hoy tengo suerte!',
            zh: '这间我看上了，谁来碰一碰？'
          }
        : {
            en: 'Waiting on your move.',
            es: 'Espero tu jugada.',
            zh: '看你们怎么叫价。'
          }
    }
  };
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
  act1Runtime.timerAcc = 0;
  act1Runtime.roundCount = 0;
  act1Runtime.stageOverlay = ep.winningCost > 0 ? 'won_tarp' : 'none';

  setupRivalBrains(ep);
  audioEngine.playShutter();
  audioEngine.startBgm('auction');

  renderChapterStrip();
  renderAct1UI();
  updateAct1ClueList();
  startAct1Loop();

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

function updateAuctionClock(dt) {
  if (!act1Runtime.inProgress || act1Runtime.closing || act1Runtime.stageOverlay !== 'none') return;
  if (isTutorialAuction() && act1Runtime.leader === 'none') return;

  act1Runtime.timerAcc += dt;
  if (act1Runtime.timerAcc < 1.0) return;
  act1Runtime.timerAcc -= 1.0;

  act1Runtime.timerSec = Math.max(0, act1Runtime.timerSec - 1);

  // 3-second opening rule or rival counter-bid
  if (act1Runtime.timerSec === 12 && act1Runtime.leader === 'none') {
    triggerRivalBid(true);
  } else if (
    act1Runtime.leader !== 'none' &&
    act1Runtime.timerSec > 1 &&
    (act1Runtime.timerSec === 10 || act1Runtime.timerSec === 6 || act1Runtime.timerSec === 3)
  ) {
    if (act1Runtime.leader === 'player' || Math.random() < 0.6) {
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
  const ep = gameState.episode;
  let allFolded = true;
  for (const id of ['joe', 'elena', 'tex']) {
    const r = act1Runtime.rivals[id];
    if (act1Runtime.leader === id) {
      allFolded = false;
      continue;
    }
    if (!r.folded && (r.cap < nextBid || (id === 'elena' && ep.outcome === 'counterfeit' && act1Runtime.roundCount >= 1))) {
      r.folded = true;
      if (id === 'elena' && ep.outcome === 'counterfeit') {
        r.mood = 'skeptical';
        r.line = {
          en: "Finish looks off... I'm out.",
          es: 'El acabado no cuadra... paso.',
          zh: '这件边缘反光不对劲……我退出了。'
        };
      } else if (id === 'joe' && ep.outcome === 'empty_junk') {
        r.mood = 'skeptical';
        r.line = {
          en: 'Too light for salvage. Pass.',
          es: 'Poco peso de chatarra. Paso.',
          zh: '分量太轻不抵废铁价，我弃。'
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

function triggerRivalBid(isOpening) {
  if (!act1Runtime.inProgress || act1Runtime.closing) return;
  const nextMin = isOpening ? act1Runtime.currentBid : act1Runtime.currentBid + act1Runtime.stepAmt;
  const eligible = ['joe', 'elena', 'tex'].filter((id) => {
    const r = act1Runtime.rivals[id];
    return !r.folded && act1Runtime.leader !== id && r.cap >= nextMin;
  });

  if (eligible.length === 0) {
    syncRivalFolds(nextMin);
    return;
  }

  const pickedId = eligible[Math.floor(Math.random() * eligible.length)];
  const r = act1Runtime.rivals[pickedId];
  const jump = !isOpening && Math.random() < 0.25 && r.cap >= nextMin + act1Runtime.stepAmt ? act1Runtime.stepAmt * 2 : isOpening ? 0 : act1Runtime.stepAmt;
  act1Runtime.currentBid += jump;
  act1Runtime.leader = pickedId;
  act1Runtime.roundCount += 1;
  act1Runtime.timerSec = Math.max(act1Runtime.timerSec, 7);

  if (pickedId === 'tex' && r.bluffing) {
    r.mood = 'sweat';
    r.line = {
      en: `$${act1Runtime.currentBid.toLocaleString()}! Who dares top me?!`,
      es: `¡$${act1Runtime.currentBid.toLocaleString()}! ¿Quién da más?`,
      zh: `我叫 $${act1Runtime.currentBid.toLocaleString()}！有胆跟上来！`
    };
  } else {
    r.mood = 'excited';
    r.line = {
      en: `I'll take it at $${act1Runtime.currentBid.toLocaleString()}.`,
      es: `Voy con $${act1Runtime.currentBid.toLocaleString()}.`,
      zh: `我出 $${act1Runtime.currentBid.toLocaleString()}。`
    };
  }

  audioEngine.playBidTick(false);
  syncRivalFolds(act1Runtime.currentBid + act1Runtime.stepAmt);
  renderAct1UI();
  triggerBidValuePulse();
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
  act1Runtime.timerSec = Math.max(act1Runtime.timerSec, 6);

  if (isTutorialAuction()) {
    settleAuctionHammer();
    return;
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
  const rivalId = act1Runtime.leader === 'none' ? 'tex' : act1Runtime.leader;
  const rivalName = t(`rival.${rivalId}.name`);

  // Smart Fold Bluff-Trap: Passing while a rival (especially Tex) is leading on a counterfeit or empty unit
  const isTrapHit =
    act1Runtime.leader !== 'none' &&
    (ep.outcome === 'counterfeit' || ep.outcome === 'empty_junk' || (rivalId === 'tex' && act1Runtime.rivals.tex.bluffing));

  if (isTrapHit) {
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
      true
    );
  } else {
    decrementRivalGrudges();
    act1Runtime.stageOverlay = 'lost';
    renderAct1LostBanner(
      t('act1.auctioneer_sold_rival', { name: rivalName, amt: act1Runtime.currentBid.toLocaleString() }),
      t('act1.rival_won_body', { name: rivalName }),
      false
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
    decrementRivalGrudges();
    const rivalId = act1Runtime.leader === 'none' ? 'joe' : act1Runtime.leader;
    const rivalName = t(`rival.${rivalId}.name`);
    act1Runtime.stageOverlay = 'lost';
    renderAct1LostBanner(
      t('act1.auctioneer_sold_rival', { name: rivalName, amt: act1Runtime.currentBid.toLocaleString() }),
      t('act1.rival_won_body', { name: rivalName }),
      false
    );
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
  const scrapMult = ep.mutatorId === 'fast_gavel' ? 1.8 : 1.0;
  const baseScrap = ep.outcome === 'empty_junk' ? Math.round(relic.salvage.val * 0.85) : relic.salvage.val;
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
    const caseVal = Math.max(20, Math.round((sec.val * mult) / 5) * 5);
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

function renderAct1LostBanner(title, body, isTrap) {
  renderAct1UI();
  const overlay = document.getElementById('act1-stage-overlay');
  if (!overlay) return;
  overlay.hidden = false;
  overlay.innerHTML = `
    <div class="tarp-card ${isTrap ? 'trap-win' : ''}">
      <div class="tarp-badge">${isTrap ? iconSvg('check') : iconSvg('warn')} ${title}</div>
      <p class="tarp-desc">${body}</p>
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

function renderRivalCards() {
  for (const id of ['joe', 'elena', 'tex']) {
    const card = document.getElementById(`rival-card-${id}`);
    if (!card) continue;
    const r = act1Runtime.rivals[id];
    const grudge = gameState.rivalGrudges?.[id] || 0;
    const wasLeading = card.classList.contains('leading');
    const isLeading = act1Runtime.leader === id;
    card.classList.toggle('leading', isLeading);
    card.classList.toggle('folded', r.folded);
    card.classList.toggle('tell-sweat', r.mood === 'sweat' && !r.folded);
    card.classList.toggle('tell-skeptical', r.mood === 'skeptical');
    card.classList.toggle('vendetta', grudge > 0);
    if (isLeading && !wasLeading) {
      card.classList.remove('bid-pop');
      void card.offsetWidth;
      card.classList.add('bid-pop');
    }

    const img = card.querySelector('.rival-avatar');
    if (img && !img.src) img.src = getAssetUrlByKey(`rival_${id}`);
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
      } else if (r.mood === 'sweat') {
        tagText = t('act1.tag_sweat');
        tagKind = 'sweat';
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

  // 2. Partial hidden relic silhouette behind crate/tarp (only 25% peeking!)
  const relic = CATALOG_V2.relics[ep.relicKey];
  const centerImg = ep.outcome === 'empty_junk'
    ? getLoadedImage(getAssetUrlByKey('prop_salvage'))
    : getLoadedImage(getRelicImageUrl(ep.relicKey));

  if (centerImg) {
    ctx.save();
    ctx.globalAlpha = 0.88;
    const size = 185;
    const rx = ACT1_W * 0.52 - size * 0.5;
    const ry = ACT1_H * 0.54 - size * 0.5;
    // Slight dark warehouse tint
    ctx.filter = ep.outcome === 'counterfeit' ? 'brightness(0.76) contrast(1.08)' : 'brightness(0.72)';
    if (ep.outcome !== 'empty_junk' && isRelicSidewaysFlatlay(ep.relicKey)) {
      ctx.translate(rx + size * 0.5, ry + size * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.drawImage(centerImg, -size * 0.5, -size * 0.5, size, size);
    } else {
      ctx.drawImage(centerImg, rx, ry, size, size);
    }
    ctx.restore();
  }

  // Occluding tarp & crates in front so only ~25-35% of the object peeks out
  const tarpImg = getLoadedImage(getAssetUrlByKey('prop_tarp'));
  const crateImg = getLoadedImage(getAssetUrlByKey('prop_crate'));
  const caseImg = getLoadedImage(getAssetUrlByKey('prop_case'));
  if (tarpImg) ctx.drawImage(tarpImg, ACT1_W * 0.34, ACT1_H * 0.44, 175, 165);
  if (crateImg) ctx.drawImage(crateImg, ACT1_W * 0.14, ACT1_H * 0.48, 150, 150);
  if (caseImg) ctx.drawImage(caseImg, ACT1_W * 0.62, ACT1_H * 0.51, 145, 145);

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
