import { THEME } from './stage_engine.js';
import { loadImage } from './assets_manifest.js';
import {
  gameState,
  rollNewEpisode,
  ensureAuctionBailout,
  getUnlockedDistrictIndices,
  setSelectedDistrict,
  addReputationXp,
  addAlignmentPoints,
  recordRivalGrudge,
  decayRivalGrudges,
  recordTrickStat,
  evaluateCommissions,
  saveStateNow
} from './state.js';
import { V4_DISTRICTS, getRelic, getRelicTitle, getDistrictName, RIVAL_PROFILES, AUCTION_MUTATORS } from './catalog_v4.js';
import { t, getLang, formatMoney } from './i18n.js';
import { crazyBridge } from './sdk.js';

const SHUTTER_DURATION = 1.0;
const PEEK_DURATION = 3.0;
const BID_DURATION = 15.0;
const GAVEL_DURATION = 0.55;
const WON_REVEAL_DURATION = 1.35;
const LOST_AUTO_NEXT_DURATION = 3.6;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function easeOutCubic(tVal) {
  const k = 1 - clamp(tVal, 0, 1);
  return 1 - k * k * k;
}

function easeOutBack(tVal) {
  const x = clamp(tVal, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function roundToStep(val, step = 10) {
  return Math.max(step, Math.round(val / step) * step);
}

function makeRadialGradientTexture(PIXI, size, stops) {
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext('2d');
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return PIXI.Texture.from(cvs);
}

function makeSoftConeTexture(PIXI, w, h) {
  const cvs = document.createElement('canvas');
  cvs.width = w;
  cvs.height = h;
  const ctx = cvs.getContext('2d');
  // Soft tapered vertical cone fading smoothly at sides and both ends
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.44, h);
  ctx.lineTo(w * 0.04, h * 0.08);
  ctx.quadraticCurveTo(w * 0.5, -h * 0.04, w * 0.96, h * 0.08);
  ctx.lineTo(w * 0.56, h);
  ctx.closePath();
  ctx.clip();

  const vGrad = ctx.createLinearGradient(0, h, 0, 0);
  vGrad.addColorStop(0.0, 'rgba(255, 224, 154, 0.0)');
  vGrad.addColorStop(0.22, 'rgba(255, 226, 158, 0.14)');
  vGrad.addColorStop(0.72, 'rgba(255, 236, 182, 0.18)');
  vGrad.addColorStop(1.0, 'rgba(255, 246, 212, 0.0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  // Horizontal feather mask so cone edges are never sharp lines
  ctx.globalCompositeOperation = 'destination-in';
  const hGrad = ctx.createLinearGradient(0, 0, w, 0);
  hGrad.addColorStop(0.0, 'rgba(255,255,255,0)');
  hGrad.addColorStop(0.24, 'rgba(255,255,255,0.85)');
  hGrad.addColorStop(0.50, 'rgba(255,255,255,1)');
  hGrad.addColorStop(0.76, 'rgba(255,255,255,0.85)');
  hGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  return PIXI.Texture.from(cvs);
}

export class SceneAuction {
  constructor(engine, audio, hooks = {}) {
    this.engine = engine;
    this.audio = audio;
    this.hooks = hooks || {};

    this.root = null;
    this.mounted = false;
    this.layout = engine.getLayout();

    // Display layers
    this.bgLayer = null;
    this.bayLayer = null;
    this.peekLayer = null;
    this.shutterLayer = null;
    this.charLayer = null;
    this.fxLayer = null;
    this.uiLayer = null;

    // Sprites & graphics
    this.bgSprite = null;
    this.bayGlowSprite = null;
    this.crateSprite = null;
    this.caseSprite = null;
    this.crateShadow = null;
    this.caseShadow = null;
    this.relicShadow = null;
    this.relicHaloSprite = null;
    this.mutatorPill = null;
    this.mutatorBg = null;
    this.mutatorTxt = null;
    this._paddleTextMaxW = 48;
    this.relicSprite = null;
    this.tarpSprite = null;
    this.shutterSprite = null;
    this.shutterMask = null;
    this.peekShadowSprite = null;
    this.flashConeSprite = null;
    this.flashSpotSprite = null;
    this._ownedTextures = [];
    this._dirtyRelicKey = null;
    this._dirtyRelicTex = null;
    this._dirtyRelicCanvas = null;
    this.beaconNodes = [];
    this.sparkles = [];

    // Characters
    this.rivalViews = [];
    this.hankSprite = null;

    // Finale visuals
    this.gavelSprite = null;
    this.soldBadge = null;
    this.soldText = null;
    this.resultPanel = null;
    this.resultTitle = null;
    this.resultSub = null;

    // UI widgets
    this.estPlaque = null;
    this.bidPlaque = null;
    this.timerContainer = null;
    this.timerGlowGfx = null;
    this.timerBgGfx = null;
    this.timerText = null;
    this.bidBtn = null;
    this.passBtn = null;
    this.nextBtn = null;
    this.districtBtn = null;
    this.xrayBtn = null;
    this.peekAdBtn = null;
    this.playerPaddle = null;
    this.playerPaddleText = null;

    // Base layout coordinates (for parallax + animations)
    this._base = {
      bayX: 640,
      bayY: 360,
      bayW: 600,
      bayH: 380,
      relicX: 640,
      relicY: 420,
      relicSize: 220,
      tarpX: 640,
      tarpY: 448,
      tarpW: 260,
      tarpH: 200,
      shutterX: 640,
      shutterTopY: 120,
      shutterW: 540,
      shutterH: 420,
      crateX: 430,
      crateY: 480,
      caseX: 850,
      caseY: 486,
      hankX: 1180,
      hankY: 710,
      hankH: 200,
      rivalH: 280,
      rivalLeftX: 170,
      rivalRightX: 1110,
      rivalY: 700
    };
    this._focalRect = { x: 340, y: 180, w: 600, h: 360 };

    // Auction simulation state
    this.phase = 'shutter';
    this.phaseTime = 0;
    this.relic = null;
    this.startBid = 200;
    this.bidStep = 20;
    this.currentBid = 200;
    this.leader = null; // null | 'player' | 'joe' | 'tex'
    this.timeLeft = BID_DURATION;
    this.lastHeartbeatSec = 4;
    this.shutterProgress = 0;
    this.tarpProgress = 0;
    this.gavelProgress = 0;
    this.soldPopTimer = 0;
    this.playerPaddleTimer = 0;
    this.nextPreRevealAll = false;
    this.playerBidCount = 0;
    this._bluffTrapHit = false;
    this._resultMode = 'none';
    this._trapBonus = 0;
    this._dudSalvage = 0;

    // Flashlight & 3 clues state
    this.beamNx = 0.22;
    this.beamNy = 0.56;
    this.userDraggingBeam = false;
    this.clues = [];
    this.cluesRevealed = 0;
    this.estRanges = [];
    this.estLow = 180;
    this.estHigh = 900;

    // Rivals state
    this.rivals = [];

    // Pointer listeners cleanup
    this._stageMoveBound = null;
    this._stageUpBound = null;
    this._aliveToken = 0;
  }

  setHooks(hooks = {}) {
    this.hooks = { ...this.hooks, ...hooks };
  }

  _notifyCashChange(delta) {
    this.hooks.syncCash?.(delta > 0);
    if (delta) this.hooks.spawnCashFloat?.(delta);
    this.hooks.onCashChanged?.(delta);
  }

  _notifyToast(msg, kind = 'info') {
    if (typeof this.hooks.showToast === 'function') {
      this.hooks.showToast(msg, kind);
    } else {
      this.hooks.onToast?.(msg);
    }
  }

  mount(container) {
    this.unmount();
    this.mounted = true;
    this._aliveToken += 1;
    const token = this._aliveToken;

    const PIXI = this.engine.PIXI;
    this.root = new PIXI.Container();
    container.addChild(this.root);

    // Ensure player is never soft-locked entering auction
    const bailout = ensureAuctionBailout();
    if (bailout > 0) {
      this._notifyCashChange(bailout);
      this._notifyToast(t('toast.bailout'), 'info');
    }

    if (!gameState.episode || gameState.episode.auctionWon || gameState.episode.soldPrice > 0) {
      rollNewEpisode({ act: 'auction' });
    } else {
      gameState.act = 'auction';
    }

    // Build layered 2.5D scene graph
    this.bgLayer = new PIXI.Container();
    this.bayLayer = new PIXI.Container();
    this.peekLayer = new PIXI.Container();
    this.shutterLayer = new PIXI.Container();
    this.charLayer = new PIXI.Container();
    this.fxLayer = new PIXI.Container();
    this.uiLayer = new PIXI.Container();

    this.root.addChild(
      this.bgLayer,
      this.bayLayer,
      this.peekLayer,
      this.shutterLayer,
      this.charLayer,
      this.fxLayer,
      this.uiLayer
    );

    // 1. Background
    this.bgSprite = new PIXI.Sprite(this.engine.getTexture('scene_locker'));
    this.bgLayer.addChild(this.bgSprite);

    // 2. Locker interior props (zero 3D boxes — pure illustrated cutouts + smooth radial gradients!)
    const bayGlowTex = makeRadialGradientTexture(PIXI, 256, [
      [0.0, 'rgba(255, 224, 150, 0.28)'],
      [0.45, 'rgba(255, 200, 110, 0.13)'],
      [0.78, 'rgba(255, 185, 90, 0.04)'],
      [1.0, 'rgba(255, 180, 80, 0.0)']
    ]);
    const relicHaloTex = makeRadialGradientTexture(PIXI, 256, [
      [0.0, 'rgba(255, 245, 200, 0.42)'],
      [0.42, 'rgba(255, 214, 110, 0.22)'],
      [0.75, 'rgba(255, 196, 80, 0.06)'],
      [1.0, 'rgba(255, 190, 70, 0.0)']
    ]);
    const peekShadeTex = makeRadialGradientTexture(PIXI, 256, [
      [0.0, 'rgba(12, 8, 5, 0.24)'],
      [0.52, 'rgba(12, 8, 5, 0.16)'],
      [0.82, 'rgba(12, 8, 5, 0.05)'],
      [1.0, 'rgba(12, 8, 5, 0.0)']
    ]);
    const flashSpotTex = makeRadialGradientTexture(PIXI, 256, [
      [0.0, 'rgba(255, 250, 224, 0.42)'],
      [0.34, 'rgba(255, 236, 178, 0.26)'],
      [0.68, 'rgba(255, 212, 128, 0.10)'],
      [1.0, 'rgba(255, 196, 96, 0.0)']
    ]);
    const flashConeTex = makeSoftConeTexture(PIXI, 256, 256);
    const propShadowTex = makeRadialGradientTexture(PIXI, 128, [
      [0.0, 'rgba(8, 5, 2, 0.56)'],
      [0.52, 'rgba(8, 5, 2, 0.28)'],
      [0.84, 'rgba(8, 5, 2, 0.08)'],
      [1.0, 'rgba(8, 5, 2, 0.0)']
    ]);
    this._ownedTextures = [bayGlowTex, relicHaloTex, peekShadeTex, flashSpotTex, flashConeTex, propShadowTex];

    this.bayGlowSprite = new PIXI.Sprite(bayGlowTex);
    this.bayGlowSprite.anchor.set(0.5);
    this.bayLayer.addChild(this.bayGlowSprite);

    this.crateShadow = new PIXI.Sprite(propShadowTex);
    this.crateShadow.anchor.set(0.5);
    this.caseShadow = new PIXI.Sprite(propShadowTex);
    this.caseShadow.anchor.set(0.5);
    this.relicShadow = new PIXI.Sprite(propShadowTex);
    this.relicShadow.anchor.set(0.5);
    this.bayLayer.addChild(this.crateShadow, this.caseShadow, this.relicShadow);

    this.crateSprite = new PIXI.Sprite(this.engine.getTexture('prop_crate'));
    this.crateSprite.anchor.set(0.5, 1.0);
    this.bayLayer.addChild(this.crateSprite);

    this.caseSprite = new PIXI.Sprite(this.engine.getTexture('prop_case'));
    this.caseSprite.anchor.set(0.5, 1.0);
    this.bayLayer.addChild(this.caseSprite);

    this.relicHaloSprite = new PIXI.Sprite(relicHaloTex);
    this.relicHaloSprite.anchor.set(0.5);
    this.relicHaloSprite.visible = false;
    this.bayLayer.addChild(this.relicHaloSprite);

    this.relicSprite = new PIXI.Sprite(PIXI.Texture.EMPTY);
    this.relicSprite.anchor.set(0.5, 0.5);
    this.bayLayer.addChild(this.relicSprite);

    this.tarpSprite = new PIXI.Sprite(this.engine.getTexture('prop_tarp'));
    this.tarpSprite.anchor.set(0.5, 0.55);
    this.bayLayer.addChild(this.tarpSprite);

    // 3. Soft feathered flashlight peek overlay (zero hard rectangle seam, never darkens >20%)
    this.peekShadowSprite = new PIXI.Sprite(peekShadeTex);
    this.peekShadowSprite.anchor.set(0.5);
    this.peekShadowSprite.visible = false;

    this.flashConeSprite = new PIXI.Sprite(flashConeTex);
    this.flashConeSprite.anchor.set(0.5, 1.0);
    this.flashConeSprite.visible = false;

    this.flashSpotSprite = new PIXI.Sprite(flashSpotTex);
    this.flashSpotSprite.anchor.set(0.5);
    this.flashSpotSprite.visible = false;

    this.peekLayer.addChild(this.peekShadowSprite, this.flashConeSprite, this.flashSpotSprite);

    this.beaconNodes = [];
    for (let i = 0; i < 3; i++) {
      const bCont = new PIXI.Container();
      const ring = new PIXI.Graphics();
      bCont.addChild(ring);
      bCont._ring = ring;
      this.peekLayer.addChild(bCont);
      this.beaconNodes.push(bCont);
    }

    // 4. Rolling corrugated steel shutter with bay mask
    this.shutterMask = new PIXI.Graphics();
    this.shutterSprite = new PIXI.Sprite(this.engine.getTexture('setpiece_shutter'));
    this.shutterSprite.anchor.set(0.5, 0);
    this.shutterSprite.mask = this.shutterMask;
    this.shutterLayer.addChild(this.shutterMask, this.shutterSprite);

    // 5. Cutout Rivals (left & right) + Auctioneer Hank (foreground corner)
    this.rivalViews = RIVAL_PROFILES.map((profile, idx) => {
      const side = idx === 0 ? 'left' : 'right';
      const holder = new PIXI.Container();
      const bust = new PIXI.Sprite(this.engine.getTexture(profile.sprites.neutral));
      bust.anchor.set(0.5, 1.0);
      holder.addChild(bust);

      // Illustrated wooden bid paddle + price label
      const paddleCont = new PIXI.Container();
      paddleCont.visible = false;
      const paddleSpr = new PIXI.Sprite(this.engine.getTexture('prop_paddle'));
      paddleSpr.anchor.set(0.5, 1.0);
      paddleCont.addChild(paddleSpr);

      const paddlePrice = this.engine.createLabel(
        `auction_paddle_${profile.id}`,
        '$0',
        { fontSize: 15, fontWeight: '900', fill: THEME.inkDark, dropShadow: false },
        68
      );
      paddlePrice.anchor.set(0.5);
      paddleCont.addChild(paddlePrice);
      holder.addChild(paddleCont);

      // Compact speech bubble (<= 5 words)
      const bubble = this.engine.createSpeechBubble({
        id: `auction_bubble_${profile.id}`,
        text: '',
        maxW: 156,
        fontSize: 14,
        tailSide: 'bottom'
      });
      bubble.visible = false;
      holder.addChild(bubble);

      this.charLayer.addChild(holder);
      return {
        profile,
        side,
        holder,
        bust,
        paddleCont,
        paddleSpr,
        paddlePrice,
        bubble
      };
    });

    this.hankSprite = new PIXI.Sprite(this.engine.getTexture('char_hank_neutral'));
    this.hankSprite.anchor.set(0.5, 1.0);
    this.charLayer.addChild(this.hankSprite);

    // 6. FX Layer: player paddle pop, gavel slam, SOLD! stamp, result card
    this.playerPaddle = new PIXI.Container();
    this.playerPaddle.visible = false;
    const pPaddleSpr = new PIXI.Sprite(this.engine.getTexture('prop_paddle'));
    pPaddleSpr.anchor.set(0.5, 1.0);
    this.playerPaddle._spr = pPaddleSpr;
    this.playerPaddle.addChild(pPaddleSpr);
    this.playerPaddleText = this.engine.createLabel(
      'auction_player_paddle_val',
      '$0',
      { fontSize: 16, fontWeight: '900', fill: THEME.inkDark, dropShadow: false },
      74
    );
    this.playerPaddleText.anchor.set(0.5);
    this.playerPaddle.addChild(this.playerPaddleText);
    this.fxLayer.addChild(this.playerPaddle);

    this.gavelSprite = new PIXI.Sprite(this.engine.getTexture('prop_gavel'));
    this.gavelSprite.anchor.set(0.18, 0.85);
    this.gavelSprite.visible = false;
    this.fxLayer.addChild(this.gavelSprite);

    this.soldBadge = new PIXI.Container();
    this.soldBadge.visible = false;
    const soldBg = new PIXI.Graphics();
    this.soldBadge._bg = soldBg;
    this.soldBadge.addChild(soldBg);
    this.soldText = this.engine.createLabel(
      'auction_sold_stamp',
      t('auction.sold'),
      { fontSize: 32, fontWeight: '900', fill: THEME.goldText, serif: true },
      220
    );
    this.soldText.anchor.set(0.5);
    this.soldBadge.addChild(this.soldText);
    this.soldBadge.rotation = -0.14;
    this.fxLayer.addChild(this.soldBadge);

    // Compact reveal card (shown on rival win or player win summary)
    this.resultPanel = new PIXI.Container();
    this.resultPanel.visible = false;
    const rCard = this.engine.createPanel({
      w: 280,
      h: 72,
      radius: 14,
      fill: THEME.walnutDark,
      alpha: 0.94,
      borderColor: THEME.brass
    });
    this.resultPanel._card = rCard;
    this.resultPanel.addChild(rCard);

    this.resultTitle = this.engine.createLabel(
      'auction_res_title',
      '',
      { fontSize: 17, fontWeight: '900', fill: THEME.goldText, serif: true },
      248
    );
    this.resultTitle.anchor.set(0.5);
    this.resultPanel.addChild(this.resultTitle);

    this.resultSub = this.engine.createLabel(
      'auction_res_sub',
      '',
      { fontSize: 14, fontWeight: '700', fill: THEME.textLight },
      248
    );
    this.resultSub.anchor.set(0.5);
    this.resultPanel.addChild(this.resultSub);
    this.fxLayer.addChild(this.resultPanel);

    // 7. UI Layer: Top Est. Value plaque + Current Bid plaque + Countdown + Single Bid Button
    this.estPlaque = this.engine.createPricePlaque({
      id: 'auction_est',
      label: t('auction.est_label'),
      valueText: '$200-$900',
      w: 172,
      h: 48,
      accent: 'brass',
      valueFontSize: 22
    });
    this.uiLayer.addChild(this.estPlaque);

    this.bidPlaque = this.engine.createPricePlaque({
      id: 'auction_bid',
      label: '',
      valueText: '$200',
      w: 128,
      h: 48,
      accent: 'emerald',
      valueFontSize: 24
    });
    this.uiLayer.addChild(this.bidPlaque);

    this.timerContainer = new PIXI.Container();
    this.timerGlowGfx = new PIXI.Graphics();
    this.timerBgGfx = new PIXI.Graphics();
    this.timerText = this.engine.createLabel(
      'auction_timer',
      '15s',
      { fontSize: 22, fontWeight: '900', fill: THEME.textLight },
      66
    );
    this.timerText.anchor.set(0.5);
    this.timerContainer.addChild(this.timerGlowGfx, this.timerBgGfx, this.timerText);
    this.uiLayer.addChild(this.timerContainer);

    // Primary & Tactical Bluff-Pass buttons during auction
    this.bidBtn = this.engine.createButton({
      id: 'btn_auction_bid',
      label: t('auction.bid_btn', { step: formatMoney(this.bidStep) }),
      w: 196,
      h: 54,
      variant: 'emerald',
      fontSize: 18,
      isMain: true,
      audio: this.audio,
      onClick: () => this.playerBid()
    });
    this.uiLayer.addChild(this.bidBtn);

    this.passBtn = this.engine.createButton({
      id: 'btn_auction_pass',
      label: t('auction.pass_btn'),
      w: 146,
      h: 54,
      variant: 'brass',
      fontSize: 16,
      isMain: true,
      audio: this.audio,
      onClick: () => this.playerPass()
    });
    this.uiLayer.addChild(this.passBtn);

    // Shown ONLY after rival wins
    this.nextBtn = this.engine.createButton({
      id: 'btn_auction_next',
      label: t('auction.next_btn'),
      w: 186,
      h: 50,
      variant: 'emerald',
      fontSize: 17,
      isMain: true,
      audio: this.audio,
      onClick: () => this._advanceAfterLoss()
    });
    this.nextBtn.visible = false;
    this.uiLayer.addChild(this.nextBtn);

    // District Selector pill button (cycles unlocked districts)
    this.districtBtn = this.engine.createButton({
      id: 'btn_auction_district',
      label: t('auction.district_btn', { name: getDistrictName(gameState.episode?.districtIdx || 0, getLang()) }),
      w: 176,
      h: 44,
      variant: 'slate',
      fontSize: 13,
      isMain: false,
      audio: this.audio,
      onClick: () => this._cycleDistrict()
    });
    this.uiLayer.addChild(this.districtBtn);

    // X-Ray Scanner pill button (reveals all clues + outcome signal)
    this.xrayBtn = this.engine.createButton({
      id: 'btn_auction_xray',
      label: t('auction.xray_btn', { cost: formatMoney(30) }),
      w: 152,
      h: 44,
      variant: 'brass',
      fontSize: 13,
      isMain: false,
      audio: this.audio,
      onClick: () => this.triggerXrayScan()
    });
    this.uiLayer.addChild(this.xrayBtn);

    // Compact Mutator Pill inside upper locker bay header
    this.mutatorPill = new PIXI.Container();
    this.mutatorPill.visible = false;
    this.mutatorBg = new PIXI.Graphics();
    this.mutatorTxt = this.engine.createLabel(
      'auction_mutator_lbl',
      '',
      { fontSize: 12, fontWeight: '800', fill: THEME.goldText },
      210
    );
    this.mutatorTxt.anchor.set(0.5);
    this.mutatorPill.addChild(this.mutatorBg, this.mutatorTxt);
    this.uiLayer.addChild(this.mutatorPill);

    // Full ads mode ONLY optional rewarded ad button on loss
    if (!crazyBridge.adsDisabled) {
      this.peekAdBtn = this.engine.createButton({
        id: 'btn_auction_peek',
        label: t('auction.peek_btn'),
        w: 162,
        h: 48,
        variant: 'brass',
        fontSize: 16,
        isMain: true,
        audio: this.audio,
        onClick: () => this._requestPeekAgainAd()
      });
      this.peekAdBtn.visible = false;
      this.uiLayer.addChild(this.peekAdBtn);
    }

    // Direct pointer dragging for the flashlight during peek phase
    this.bgLayer.eventMode = 'static';
    this.bgLayer.on('pointerdown', (e) => {
      if (this.phase !== 'peek') return;
      this.userDraggingBeam = true;
      this._updateBeamFromGlobal(e.global.x, e.global.y);
    });

    this._stageMoveBound = (e) => {
      if (!this.mounted || this.phase !== 'peek') return;
      if (this.userDraggingBeam || (e.buttons & 1)) {
        this._updateBeamFromGlobal(e.global.x, e.global.y);
      }
    };
    this._stageUpBound = () => {
      this.userDraggingBeam = false;
    };
    this.engine.app.stage.on('globalpointermove', this._stageMoveBound);
    this.engine.app.stage.on('pointerup', this._stageUpBound);
    this.engine.app.stage.on('pointerupoutside', this._stageUpBound);

    // Start the auction lot
    this._freeDistrictSwitchesUsed = 0;
    this._setupLot(this.nextPreRevealAll);
    this.nextPreRevealAll = false;

    // Ensure all secondary textures are loaded & bound
    this._ensureSceneTextures(token);

    this.audio?.startBgm?.('auction');
    this.resize(this.engine.getLayout());
  }

  _scheduleProgressiveTexApply(token) {
    if (this._texApplyScheduled) return;
    this._texApplyScheduled = true;
    Promise.resolve().then(() => {
      this._texApplyScheduled = false;
      if (!this.mounted || token !== this._aliveToken) return;
      this._applyTextures();
      this.resize(this.engine.getLayout());
    });
  }

  _ensureSceneTextures(token) {
    const keys = [
      'scene_locker',
      'setpiece_shutter',
      'prop_crate',
      'prop_case',
      'prop_tarp',
      'prop_gavel',
      'prop_paddle',
      'char_hank_neutral',
      'char_hank_gavel',
      'rival_joe_neutral',
      'rival_joe_bid',
      'rival_joe_fold',
      'rival_tex_neutral',
      'rival_tex_bid',
      'rival_tex_fold',
      'fx_polish'
    ];
    if (this.relic?.imageKey) keys.push(this.relic.imageKey);

    this._applyTextures();
    for (const k of keys) {
      this.engine.ensureTexture(k).then(() => {
        if (!this.mounted || token !== this._aliveToken) return;
        this._scheduleProgressiveTexApply(token);
      });
    }
  }

  _applyTextures() {
    if (!this.mounted) return;
    const setTex = (spr, key) => {
      if (!spr || !key) return;
      const tex = this.engine.getTexture(key);
      if (tex && tex !== this.engine.PIXI.Texture.EMPTY) {
        spr.texture = tex;
      }
    };
    setTex(this.bgSprite, 'scene_locker');
    setTex(this.crateSprite, 'prop_crate');
    setTex(this.caseSprite, 'prop_case');
    setTex(this.tarpSprite, 'prop_tarp');
    setTex(this.shutterSprite, 'setpiece_shutter');
    setTex(this.gavelSprite, 'prop_gavel');
    setTex(this.playerPaddle?._spr, 'prop_paddle');
    setTex(this.hankSprite, this.phase === 'gavel' || this.phase === 'won_reveal' || this.phase === 'lost_reveal'
      ? 'char_hank_gavel'
      : 'char_hank_neutral');

    if (this.relic?.imageKey) {
      this._updateDirtyRelicPreview(this.relic.imageKey);
    }

    for (let i = 0; i < this.rivalViews.length; i++) {
      const rv = this.rivalViews[i];
      const st = this.rivals[i];
      const pose = st ? st.pose : 'neutral';
      setTex(rv.bust, rv.profile.sprites[pose] || rv.profile.sprites.neutral);
      setTex(rv.paddleSpr, 'prop_paddle');
    }
  }

  async _updateDirtyRelicPreview(imageKey) {
    if (!this.mounted || !this.relicSprite || !imageKey) return;
    if (this._dirtyRelicKey === imageKey && this._dirtyRelicTex) {
      this.relicSprite.texture = this._dirtyRelicTex;
      return;
    }
    const token = this._aliveToken;
    const [relicImg, grimeImg, rustImg] = await Promise.all([
      loadImage(imageKey),
      loadImage('tex_grime_mud'),
      loadImage('tex_oxidation_patina')
    ]);
    if (!this.mounted || token !== this._aliveToken || !relicImg || this.relic?.imageKey !== imageKey) return;

    const S = 320;
    if (!this._dirtyRelicCanvas) {
      this._dirtyRelicCanvas = document.createElement('canvas');
      this._dirtyRelicCanvas.width = S;
      this._dirtyRelicCanvas.height = S;
    }
    const ctx = this._dirtyRelicCanvas.getContext('2d');
    ctx.clearRect(0, 0, S, S);
    const pad = 12;
    const maxDim = S - pad * 2;
    const scale = Math.min(maxDim / Math.max(1, relicImg.width), maxDim / Math.max(1, relicImg.height));
    const dw = relicImg.width * scale;
    const dh = relicImg.height * scale;
    const dx = (S - dw) * 0.5;
    const dy = (S - dh) * 0.5;

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(relicImg, dx, dy, dw, dh);

    ctx.globalCompositeOperation = 'source-atop';
    if (rustImg) {
      ctx.globalAlpha = 0.78;
      ctx.drawImage(rustImg, 0, 0, S, S);
    }
    if (grimeImg) {
      ctx.globalAlpha = 0.90;
      ctx.drawImage(grimeImg, 0, 0, S, S);
    }
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = '#261a0f';
    ctx.fillRect(0, 0, S, S);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    if (!this._dirtyRelicTex) {
      this._dirtyRelicTex = this.engine.PIXI.Texture.from(this._dirtyRelicCanvas);
    } else if (this._dirtyRelicTex.source) {
      this._dirtyRelicTex.source.update();
    }
    this._dirtyRelicKey = imageKey;
    if (this.relicSprite && !this.relicSprite.destroyed) {
      this.relicSprite.texture = this._dirtyRelicTex;
    }
  }

  _setupLot(preRevealAll = false) {
    let ep = gameState.episode;
    let relic = getRelic(ep.relicKey);
    if (gameState.cash < relic.startBid) {
      ensureAuctionBailout();
      if (gameState.cash < relic.startBid) {
        const unlocked = getUnlockedDistrictIndices();
        let safeIdx = 0;
        for (let i = unlocked.length - 1; i >= 0; i--) {
          const dIdx = unlocked[i];
          const minInDist = Math.min(...(V4_DISTRICTS[dIdx]?.relicKeys || ['gramophone']).map((k) => getRelic(k).startBid));
          if (gameState.cash >= minInDist) {
            safeIdx = dIdx;
            break;
          }
        }
        const affordableKeys = (V4_DISTRICTS[safeIdx]?.relicKeys || ['gramophone']).filter((k) => getRelic(k).startBid <= gameState.cash);
        const picked = affordableKeys.length ? affordableKeys[Math.floor(Math.random() * affordableKeys.length)] : 'gramophone';
        setSelectedDistrict(safeIdx);
        rollNewEpisode({ forceRelicKey: picked, districtIdx: safeIdx, act: 'auction' });
        ep = gameState.episode;
        relic = getRelic(ep.relicKey);
      }
    }
    this.relic = relic;
    this.startBid = this.relic.startBid;
    this.bidStep = roundToStep(Math.max(20, this.startBid * 0.1), 10);
    this.currentBid = this.startBid;
    this.leader = null;
    this.timeLeft = ep.mutatorId === 'fast_gavel' ? 9.0 : BID_DURATION;
    this.lastHeartbeatSec = 4;
    this.phase = 'shutter';
    this.phaseTime = 0;
    this.shutterProgress = 0;
    this.tarpProgress = 0;
    this.gavelProgress = 0;
    this.soldPopTimer = 0;
    this.playerPaddleTimer = 0;
    this.playerBidCount = 0;
    this._bluffTrapHit = false;
    this._resultMode = 'none';
    this._trapBonus = 0;
    this._dudSalvage = 0;
    this.userDraggingBeam = false;
    this.beamNx = 0.18;
    this.beamNy = 0.62;

    // 3 Clue beacons inside the locker bay (normalized within bay rect)
    this.clues = [
      { nx: 0.28, ny: 0.66, revealed: false, revealAnim: 0 },
      { nx: 0.50, ny: 0.44, revealed: false, revealAnim: 0 },
      { nx: 0.72, ny: 0.64, revealed: false, revealAnim: 0 }
    ];
    this.cluesRevealed = 0;

    // Progressive Est. Value narrowing steps (4 stages: initial wide -> 3 narrowed steps)
    const bv = this.relic.baseValue;
    this.estRanges = [
      [roundToStep(bv * 0.45, 20), roundToStep(bv * 1.48, 20)],
      [roundToStep(bv * 0.64, 20), roundToStep(bv * 1.32, 20)],
      [roundToStep(bv * 0.78, 20), roundToStep(bv * 1.18, 20)],
      [roundToStep(bv * 0.88, 10), roundToStep(bv * 1.10, 10)]
    ];

    // 2 Fixed Rivals with simple hidden cap: realValue * (0.7..1.1) * grudgeMult
    const isTutorial = gameState.episodesCompleted <= 1;
    const expectedAuctionVal = Math.round(bv * 0.56);
    const maxSafeTutorialCap = Math.max(
      this.startBid + this.bidStep,
      Math.min(gameState.cash - this.bidStep * 2, this.startBid + this.bidStep * 2)
    );

    this.rivals = RIVAL_PROFILES.map((profile, idx) => {
      const mult = 0.7 + Math.random() * 0.4;
      const grudgeCount = Number(gameState.rivalGrudges?.[profile.id]) || 0;
      const grudgeMult = grudgeCount > 0 ? 1.15 : 1.0;
      const mutMult = ep.mutatorId === 'estate_sealed' ? 1.16 : 1.0;
      let cap = roundToStep(expectedAuctionVal * mult * grudgeMult * mutMult, this.bidStep);
      cap = Math.max(this.startBid + this.bidStep, cap);
      if (isTutorial) {
        cap = Math.min(cap, maxSafeTutorialCap);
      }
      // Slight stagger so rivals don't bid at the exact same instant
      const nextThink = 1.5 + idx * 0.9 + Math.random() * 1.0;
      return {
        id: profile.id,
        cap,
        grudgeCount,
        grudgeBarked: false,
        folded: false,
        pose: 'neutral',
        nextThink,
        bubbleTimer: 0,
        bubbleKey: '',
        paddleTimer: 0,
        paddlePrice: 0,
        shakeTimer: 0,
        popTimer: 0
      };
    });

    // Reset visuals
    this.relicSprite.tint = 0xa89b8d;
    this.relicSprite.alpha = 0.86;
    this.relicHaloSprite.visible = false;
    this.peekShadowSprite.visible = false;
    this.flashConeSprite.visible = false;
    this.flashSpotSprite.visible = false;
    this.tarpSprite.visible = true;
    this.tarpSprite.alpha = 1;
    this.tarpSprite.rotation = 0;
    this.shutterSprite.visible = true;
    this.gavelSprite.visible = false;
    this.soldBadge.visible = false;
    this.resultPanel.visible = false;
    this.playerPaddle.visible = false;
    this.nextBtn.visible = false;
    if (this.peekAdBtn) this.peekAdBtn.visible = false;

    this.bidBtn.visible = true;
    if (this.passBtn) this.passBtn.visible = true;
    if (this.xrayBtn) this.xrayBtn.visible = true;
    if (this.districtBtn) this.districtBtn.visible = true;

    for (const rv of this.rivalViews) {
      rv.bust.alpha = 1;
      rv.paddleCont.visible = false;
      rv.bubble.visible = false;
    }

    if (preRevealAll || ep.xrayUsed) {
      for (let i = 0; i < this.clues.length; i++) {
        this.clues[i].revealed = true;
        this.clues[i].revealAnim = 1;
      }
      this.cluesRevealed = 3;
    }

    this._syncEstRange();
    this._syncDistrictLabel();
    this._syncXrayLabel();
    this._syncMutatorPill();
    this._refreshBidUi();

    this._applyTextures();
    this.audio?.playShutter?.();
  }

  _isXrayJammed(ep = gameState.episode) {
    return Boolean(ep && ep.mutatorId === 'blackout' && (ep.districtIdx || 0) >= 2);
  }

  _getXraySignal(ep = gameState.episode) {
    if (!ep) return 'intact';
    if (ep.outcome === 'empty_junk' || ep.xraySignal === 'dud') return 'dud';
    if (ep.xraySignal === 'seam' || ep.xraySignal === 'intact') return ep.xraySignal;
    return ep.hiddenCacheId ? 'seam' : 'intact';
  }

  _syncEstRange() {
    const idx = clamp(this.cluesRevealed, 0, this.estRanges.length - 1);
    const [lo, hi] = this.estRanges[idx];
    this.estLow = lo;
    this.estHigh = hi;
    if (this.estPlaque) {
      const ep = gameState.episode;
      if (ep?.xrayUsed) {
        const sig = this._getXraySignal(ep);
        if (sig === 'dud') {
          this.estPlaque.setLabel(t('auction.signal_dud'));
          this.estPlaque.setAccent('crimson');
        } else if (sig === 'seam') {
          this.estPlaque.setLabel(t('auction.signal_suspect'));
          this.estPlaque.setAccent('brass');
        } else {
          this.estPlaque.setLabel(t('auction.signal_solid'));
          this.estPlaque.setAccent('emerald');
        }
      } else {
        this.estPlaque.setLabel(t('auction.est_label'));
        this.estPlaque.setAccent('brass');
      }
      this.estPlaque.setValue(`${formatMoney(lo)}-${formatMoney(hi)}`, THEME.goldText);
    }
  }

  _syncXrayLabel() {
    if (!this.xrayBtn) return;
    const ep = gameState.episode;
    const cost = Math.max(30, roundToStep(this.startBid * 0.12, 5));
    const isActivePhase = this.phase === 'peek' || this.phase === 'bidding';
    if (this._isXrayJammed(ep)) {
      this.xrayBtn.setLabel(t('auction.xray_jammed'));
      this.xrayBtn.setVariant('slate');
      this.xrayBtn.setEnabled(isActivePhase);
    } else if (ep?.xrayUsed) {
      this.xrayBtn.setLabel(t('auction.xray_done'));
      this.xrayBtn.setVariant('emerald');
      this.xrayBtn.setEnabled(false);
    } else {
      this.xrayBtn.setLabel(t('auction.xray_btn', { cost: formatMoney(cost) }));
      this.xrayBtn.setVariant(gameState.cash >= cost ? 'brass' : 'slate');
      this.xrayBtn.setEnabled(isActivePhase);
    }
  }

  _refreshBidUi() {
    if (!this.bidPlaque || !this.bidBtn) return;
    this.bidPlaque.setValue(formatMoney(this.currentBid), this.leader === 'player' ? THEME.emeraldBright : THEME.goldText);
    this.bidPlaque.setAccent(this.leader === 'player' ? 'emerald' : 'brass');

    const nextBid = this.leader === null ? this.startBid : this.currentBid + this.bidStep;
    const canAfford = gameState.cash >= nextBid;
    const isActivePhase = this.phase === 'bidding' || this.phase === 'peek';

    if (this.leader === 'player') {
      this.bidBtn.setLabel(t('auction.you_lead'));
      this.bidBtn.setVariant('brass');
      this.bidBtn.setEnabled(false);
    } else {
      const stepAmt = this.leader === null ? this.startBid : this.bidStep;
      const lbl = this.leader === null
        ? t('auction.bid_btn', { step: formatMoney(this.bidStep) })
        : t('auction.bid_btn', { step: formatMoney(stepAmt) });
      this.bidBtn.setLabel(lbl);
      this.bidBtn.setVariant(canAfford ? 'emerald' : 'ghost');
      this.bidBtn.setEnabled(isActivePhase && canAfford);
    }

    if (this.passBtn) {
      const canPass = (this.phase === 'peek' || this.phase === 'bidding') && this.leader !== 'player';
      this.passBtn.setLabel(t('auction.pass_btn'));
      this.passBtn.setVariant(canPass ? 'brass' : 'ghost');
      this.passBtn.setEnabled(canPass);
    }
    this._syncXrayLabel();
  }

  _updateBeamFromGlobal(gx, gy) {
    const b = this._base;
    const left = b.bayX - b.bayW * 0.5;
    const top = b.bayY - b.bayH * 0.5;
    this.beamNx = clamp((gx - left) / Math.max(1, b.bayW), 0.06, 0.94);
    this.beamNy = clamp((gy - top) / Math.max(1, b.bayH), 0.12, 0.92);
  }

  setFlashlightNorm(nx, ny) {
    this.userDraggingBeam = true;
    this.beamNx = clamp(Number(nx) || 0.5, 0.05, 0.95);
    this.beamNy = clamp(Number(ny) || 0.5, 0.05, 0.95);
    this._checkClueProximity();
  }

  revealNextClue() {
    for (let i = 0; i < this.clues.length; i++) {
      if (!this.clues[i].revealed) {
        this._revealClue(i);
        return true;
      }
    }
    return false;
  }

  _revealClue(idx) {
    const clue = this.clues[idx];
    if (!clue || clue.revealed) return;
    clue.revealed = true;
    clue.revealAnim = 0.01;
    this.cluesRevealed += 1;
    this._syncEstRange();
    this.estPlaque?.bounce?.(1.08, 0.24);
    this.audio?.playQuarterDing?.(this.cluesRevealed);

    // Spawn sparkle burst at beacon screen position
    const b = this._base;
    const bx = b.bayX - b.bayW * 0.5 + clue.nx * b.bayW;
    const by = b.bayY - b.bayH * 0.5 + clue.ny * b.bayH;
    this._spawnSparkles(bx, by, 8, THEME.brassBright);
  }

  _checkClueProximity() {
    for (let i = 0; i < this.clues.length; i++) {
      const c = this.clues[i];
      if (c.revealed) continue;
      const dx = this.beamNx - c.nx;
      const dy = this.beamNy - c.ny;
      if (Math.hypot(dx, dy) <= 0.145) {
        this._revealClue(i);
      }
    }
  }

  _spawnSparkles(x, y, count = 8, tint = 0xffe499) {
    const PIXI = this.engine.PIXI;
    const tex = this.engine.getTexture('fx_polish');
    const useSprite = tex && tex !== PIXI.Texture.EMPTY;

    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 48 + Math.random() * 84;
      let node;
      if (useSprite) {
        node = new PIXI.Sprite(tex);
        node.anchor.set(0.5);
        node.scale.set(0.12 + Math.random() * 0.14);
        node.tint = tint;
      } else {
        node = new PIXI.Graphics();
        node.circle(0, 0, 3.5 + Math.random() * 2.5).fill({ color: tint, alpha: 0.95 });
      }
      node.position.set(x, y);
      this.fxLayer.addChild(node);
      this.sparkles.push({
        node,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.25
      });
    }
  }

  playerBid() {
    if (this.phase === 'peek') {
      // Allow eager players to jump straight into bidding during peek
      while (this.cluesRevealed < 3) this.revealNextClue();
      this._enterBiddingPhase();
    }
    if (this.phase !== 'bidding') return false;
    if (this.leader === 'player') return false;

    const nextBid = this.leader === null ? this.startBid : this.currentBid + this.bidStep;
    if (gameState.cash < nextBid) {
      this._notifyToast(t('toast.no_cash'), 'warn');
      return false;
    }

    this.currentBid = nextBid;
    this.leader = 'player';
    this.playerBidCount += 1;
    if (this.timeLeft < 4.5) {
      this.timeLeft = 4.5;
      this.lastHeartbeatSec = 4;
    }

    // Pop player paddle & price plaque
    this.playerPaddleTimer = 0.65;
    this.playerPaddle.visible = true;
    this.playerPaddleText.text = formatMoney(this.currentBid);
    this.engine.fitTextToWidth(this.playerPaddleText, Math.max(42, this._paddleTextMaxW + 4), 9);
    this.bidPlaque?.bounce?.(1.10, 0.24);
    this.audio?.playPaddleRaise?.();

    // Prompt rivals to react cleanly within 1.5..2.5s
    for (let i = 0; i < this.rivals.length; i++) {
      const r = this.rivals[i];
      if (!r.folded) {
        r.nextThink = Math.min(r.nextThink, 1.5 + i * 0.65 + Math.random() * 0.65);
      }
    }

    this._refreshBidUi();
    return true;
  }

  playerPass() {
    if ((this.phase !== 'peek' && this.phase !== 'bidding') || this.leader === 'player') return false;
    if (this.phase === 'peek') {
      while (this.cluesRevealed < 3) this.revealNextClue();
      this._enterBiddingPhase();
    }
    if (this.leader === null) {
      this.leader = this.rivals[0]?.id || 'joe';
      this.currentBid = this.startBid;
    }
    this._triggerGavelFinale();
    return true;
  }

  triggerXrayScan() {
    const ep = gameState.episode;
    if (!ep || ep.xrayUsed) return false;
    if (this.phase !== 'peek' && this.phase !== 'bidding') return false;
    if (this._isXrayJammed(ep)) {
      this._notifyToast(t('toast.xray_jammed'), 'warn');
      return false;
    }
    const cost = Math.max(30, roundToStep(this.startBid * 0.12, 5));
    if (gameState.cash < cost) {
      this._notifyToast(t('toast.no_cash'), 'warn');
      return false;
    }
    gameState.cash = Math.round(gameState.cash - cost);
    ep.xrayUsed = true;
    while (this.cluesRevealed < 3) this.revealNextClue();
    this._syncEstRange();
    this._syncXrayLabel();
    this._refreshBidUi();
    this.estPlaque?.bounce?.(1.12, 0.24);
    this.audio?.playLoupeReveal?.(1.12);
    this._notifyCashChange(-cost);
    const sig = this._getXraySignal(ep);
    const toastKey = sig === 'dud' ? 'toast.xray_dud' : (sig === 'seam' ? 'toast.xray_seam' : 'toast.xray_intact');
    this._notifyToast(t(toastKey), sig === 'dud' ? 'warn' : 'info');
    saveStateNow();
    return true;
  }

  _enterBiddingPhase() {
    if (this.phase === 'bidding') return;
    this.phase = 'bidding';
    this.phaseTime = 0;
    this.timeLeft = gameState.episode?.mutatorId === 'fast_gavel' ? 9.0 : BID_DURATION;
    this.lastHeartbeatSec = 4;
    this.peekShadowSprite.visible = false;
    this.flashConeSprite.visible = false;
    this.flashSpotSprite.visible = false;
    for (const b of this.beaconNodes) b.visible = false;
    this._refreshBidUi();
  }

  _rivalBid(idx) {
    const r = this.rivals[idx];
    const rv = this.rivalViews[idx];
    if (!r || !rv || r.folded) return;

    const nextBid = this.leader === null ? this.startBid : this.currentBid + this.bidStep;
    if (nextBid > r.cap) {
      this._rivalFold(idx);
      return;
    }

    this.currentBid = nextBid;
    this.leader = r.id;
    r.pose = 'bid';
    r.popTimer = 0.36;
    r.paddleTimer = 1.75;
    r.paddlePrice = nextBid;
    r.bubbleTimer = 1.85;
    const bidKeys = ['auction.bubble.bid_1', 'auction.bubble.bid_2', 'auction.bubble.bid_3'];
    if (r.grudgeCount > 0 && !r.grudgeBarked) {
      r.grudgeBarked = true;
      r.bubbleKey = 'auction.bubble.grudge';
    } else {
      r.bubbleKey = bidKeys[Math.floor(Math.random() * bidKeys.length)];
    }

    const bidTex = this.engine.getTexture(rv.profile.sprites.bid);
    if (bidTex && bidTex !== this.engine.PIXI.Texture.EMPTY) {
      rv.bust.texture = bidTex;
      if (this._base.rivalH) this._fitSpriteToHeight(rv.bust, this._base.rivalH);
    }

    rv.paddleCont.visible = true;
    rv.paddlePrice.text = formatMoney(nextBid);
    this.engine.fitTextToWidth(rv.paddlePrice, this._paddleTextMaxW || 46, 9);

    rv.bubble.setText(t(r.bubbleKey));
    rv.bubble.visible = true;

    if (this.timeLeft < 4.5) {
      this.timeLeft = 4.5;
      this.lastHeartbeatSec = 4;
    }

    this.bidPlaque?.bounce?.(1.08, 0.22);
    this.audio?.playPaddleRaise?.();
    this._refreshBidUi();
  }

  _rivalFold(idx) {
    const r = this.rivals[idx];
    const rv = this.rivalViews[idx];
    if (!r || !rv || r.folded) return;

    r.folded = true;
    r.pose = 'fold';
    r.shakeTimer = 0.45;
    r.paddleTimer = 0;
    r.bubbleTimer = 2.0;
    const foldKeys = ['auction.bubble.fold_1', 'auction.bubble.fold_2', 'auction.bubble.fold_3'];
    r.bubbleKey = foldKeys[Math.floor(Math.random() * foldKeys.length)];

    const foldTex = this.engine.getTexture(rv.profile.sprites.fold);
    if (foldTex && foldTex !== this.engine.PIXI.Texture.EMPTY) {
      rv.bust.texture = foldTex;
      if (this._base.rivalH) this._fitSpriteToHeight(rv.bust, this._base.rivalH);
    }

    rv.paddleCont.visible = false;
    rv.bust.alpha = 0.58;
    rv.bubble.setText(t(r.bubbleKey));
    rv.bubble.visible = true;

    // If BOTH rivals have folded and player leads, fast-forward remaining countdown!
    if (this.leader === 'player' && this.rivals.every((x) => x.folded)) {
      this.timeLeft = Math.min(this.timeLeft, 1.05);
    }
  }

  _triggerGavelFinale() {
    this.phase = 'gavel';
    this.phaseTime = 0;
    this.gavelProgress = 0;
    this.soldPopTimer = 0;

    // If nobody bid at all, first rival takes opening bid cleanly
    if (this.leader === null) {
      this.leader = this.rivals[0]?.id || 'joe';
    }

    this.bidBtn.visible = false;
    if (this.passBtn) this.passBtn.visible = false;
    if (this.xrayBtn) this.xrayBtn.visible = false;
    if (this.districtBtn) this.districtBtn.visible = false;
    this.gavelSprite.visible = true;
    const hankGavelTex = this.engine.getTexture('char_hank_gavel');
    if (hankGavelTex && hankGavelTex !== this.engine.PIXI.Texture.EMPTY) {
      this.hankSprite.texture = hankGavelTex;
      if (this._base.hankH) this._fitSpriteToHeight(this.hankSprite, this._base.hankH);
    }
  }

  _finishGavelImpact() {
    this.engine.addShake(0.5);
    this.audio?.playGavel?.();
    this.soldBadge.visible = true;
    this.soldPopTimer = 0.01;
    this._redrawSoldBadge();
  }

  _enterOutcomeReveal() {
    this.gavelSprite.visible = false;
    const ep = gameState.episode;
    const lang = getLang();
    const relicName = getRelicTitle(this.relic.key, lang);

    this.audio?.playTarpOpen?.();
    this.relicHaloSprite.visible = true;
    this.relicSprite.tint = 0xffffff;
    this.relicSprite.alpha = 1;
    this._spawnSparkles(this._base.relicX, this._base.relicY, 14, THEME.brassBright);

    if (this.leader === 'player') {
      const paid = Math.min(gameState.cash, this.currentBid);
      gameState.cash = Math.max(0, Math.round(gameState.cash - paid));
      this._notifyCashChange(-paid);

      if (ep.outcome === 'empty_junk') {
        ep.purchasePrice = paid;
        ep.auctionWon = false;
        const fastMult = ep.mutatorId === 'fast_gavel' ? 1.5 : 1.0;
        const salvage = Math.max(35, roundToStep(this.relic.startBid * 0.30 * fastMult, 5));
        gameState.cash = Math.round(gameState.cash + salvage);
        gameState.episodesCompleted = (gameState.episodesCompleted || 0) + 1;
        decayRivalGrudges();
        saveStateNow();
        this._notifyCashChange(salvage);

        this.phase = 'lost_reveal';
        this.phaseTime = 0;
        this._resultMode = 'dud';
        this._dudSalvage = salvage;
        this.relicHaloSprite.visible = false;
        this.relicSprite.tint = 0x5d5248;
        this.resultTitle.text = t('auction.dud_won_title');
        this.resultSub.text = t('auction.dud_won_sub', { cash: formatMoney(salvage) });
        this._layoutResultPanel();
        this.resultPanel.visible = true;
        this.nextBtn.visible = true;
        if (this.peekAdBtn && !crazyBridge.adsDisabled) {
          this.peekAdBtn.visible = true;
        }
        this.resize(this.engine.getLayout());
        return;
      }

      if (ep.mutatorId === 'blackout') {
        const rebate = Math.max(15, roundToStep(paid * 0.12, 5));
        gameState.cash = Math.round(gameState.cash + rebate);
        this._notifyCashChange(rebate);
        this._notifyToast(t('toast.blackout_rebate', { cash: formatMoney(rebate) }), 'info');
      } else if (ep.mutatorId === 'double_haul') {
        const crateBonus = Math.max(40, roundToStep(this.relic.startBid * 0.32, 5));
        gameState.cash = Math.round(gameState.cash + crateBonus);
        this._notifyCashChange(crateBonus);
        this._spawnSparkles(this._base.caseX, this._base.caseY - 28, 12, THEME.emeraldBright);
        this._notifyToast(t('toast.double_haul', { cash: formatMoney(crateBonus) }), 'success');
      }

      this.phase = 'won_reveal';
      this.phaseTime = 0;
      this._resultMode = 'won';
      ep.purchasePrice = paid;
      ep.auctionWon = true;
      saveStateNow();

      this.resultTitle.text = t('auction.you_won');
      this.resultSub.text = `${relicName} (${formatMoney(paid)})`;
      this._layoutResultPanel();
      this.resultPanel.visible = true;
    } else {
      this.phase = 'lost_reveal';
      this.phaseTime = 0;
      const wIdx = this.rivals.findIndex((x) => x.id === this.leader);
      const winnerProfile = RIVAL_PROFILES.find((p) => p.id === this.leader) || RIVAL_PROFILES[0];
      const winnerName = winnerProfile.name[lang] || winnerProfile.name.en;

      if (ep.outcome === 'counterfeit' || ep.outcome === 'empty_junk') {
        this._bluffTrapHit = true;
        this._resultMode = 'trap';
        const fastMult = ep.mutatorId === 'fast_gavel' ? 1.5 : 1.0;
        const rawBonus = this.playerBidCount > 0 ? this.currentBid * 0.24 : this.startBid * 0.15;
        const bonus = Math.max(45, roundToStep(rawBonus * fastMult, 5));
        this._trapBonus = bonus;
        gameState.cash = Math.round(gameState.cash + bonus);
        addReputationXp(35);
        addAlignmentPoints('syndicate', 14);
        recordRivalGrudge(this.leader, 2);
        recordTrickStat('trapsSprung');
        const doneContracts = evaluateCommissions({ kind: 'bluff_trap', ep });
        for (const ct of doneContracts) {
          this._notifyCashChange(ct.rewardCash);
          this._notifyToast(t('toast.contract_done', { cash: formatMoney(ct.rewardCash) }), 'success');
        }
        saveStateNow();

        const winR = wIdx >= 0 ? this.rivals[wIdx] : null;
        const winRv = wIdx >= 0 ? this.rivalViews[wIdx] : null;
        if (winR && winRv) {
          winR.pose = 'fold';
          winR.shakeTimer = 0.8;
          winR.bubbleTimer = 3.2;
          winR.bubbleKey = Math.random() < 0.5 ? 'auction.bubble.trapped_1' : 'auction.bubble.trapped_2';
          const foldTex = this.engine.getTexture(winRv.profile.sprites.fold);
          if (foldTex && foldTex !== this.engine.PIXI.Texture.EMPTY) {
            winRv.bust.texture = foldTex;
            if (this._base.rivalH) this._fitSpriteToHeight(winRv.bust, this._base.rivalH);
          }
          winRv.paddleCont.visible = false;
          winRv.bubble.setText(t(winR.bubbleKey));
          winRv.bubble.visible = true;
        }

        this.audio?.playFanfare?.();
        this._notifyCashChange(bonus);
        this._notifyToast(t('toast.bluff_trap', { cash: formatMoney(bonus) }), 'success');
        this.resultTitle.text = t('auction.bluff_trap_title');
        this.resultSub.text = t('auction.bluff_trap_sub', { name: winnerName, bonus: formatMoney(bonus) });
      } else {
        this._resultMode = 'lost';
        decayRivalGrudges();
        saveStateNow();
        this.resultTitle.text = `${t('auction.rival_won')} (${winnerName})`;
        this.resultSub.text = `${relicName} - ${formatMoney(this.currentBid)}`;
      }
      this._layoutResultPanel();
      this.resultPanel.visible = true;

      this.nextBtn.visible = true;
      if (this.peekAdBtn && !crazyBridge.adsDisabled) {
        this.peekAdBtn.visible = true;
      }
      this.resize(this.engine.getLayout());
    }
  }

  _advanceAfterLoss() {
    if (!this.mounted) return;
    this._freeDistrictSwitchesUsed = 0;
    if (typeof this.hooks.onNeedNextLocker === 'function') {
      this.hooks.onNeedNextLocker();
      return;
    }
    const bailout = ensureAuctionBailout();
    if (bailout > 0) {
      this._notifyCashChange(bailout);
      this._notifyToast(t('toast.bailout'), 'info');
    }
    rollNewEpisode({ act: 'auction' });
    this._setupLot(this.nextPreRevealAll);
    this.nextPreRevealAll = false;
    this._ensureSceneTextures(this._aliveToken);
    this.resize(this.engine.getLayout());
  }

  _cycleDistrict() {
    if (!this.mounted) return;
    if (this.phase !== 'peek' && this.phase !== 'bidding') return;
    if (this.playerBidCount > 0 || this.leader === 'player') {
      this._notifyToast(t('toast.district_locked_bid'), 'warn');
      return;
    }
    const unlocked = getUnlockedDistrictIndices();
    if (unlocked.length <= 1) {
      const nextDist = V4_DISTRICTS[1] || V4_DISTRICTS[0];
      this._notifyToast(
        t('toast.district_unlock_hint', {
          name: getDistrictName(1, getLang()),
          cash: formatMoney(nextDist.unlockCash || 900),
          eps: nextDist.unlockEpisodes || 2,
          gal: nextDist.unlockGallery || 2
        }),
        'info'
      );
      return;
    }
    const curIdx = gameState.episode?.districtIdx ?? gameState.selectedDistrictIdx ?? 0;
    const pos = unlocked.indexOf(curIdx);
    const nextIdx = unlocked[(pos + 1) % unlocked.length];

    // Prevent infinite free mutator/relic rerolling: first 2 switches per round are free, then $15 scout fee
    const switchesUsed = this._freeDistrictSwitchesUsed || 0;
    if (switchesUsed >= 2) {
      const scoutFee = 15;
      if (gameState.cash < 200) {
        this._notifyToast(t('toast.no_cash'), 'warn');
        return;
      }
      gameState.cash = Math.round(gameState.cash - scoutFee);
      this._notifyCashChange(-scoutFee);
      this._freeDistrictSwitchesUsed = switchesUsed + 1;
      setSelectedDistrict(nextIdx);
      rollNewEpisode({ districtIdx: nextIdx, act: 'auction' });
      this._setupLot(false);
      this._ensureSceneTextures(this._aliveToken);
      this._syncDistrictLabel();
      this._notifyToast(t('toast.district_travel_fee', { cash: formatMoney(scoutFee), name: getDistrictName(nextIdx, getLang()) }), 'info');
      this.resize(this.engine.getLayout());
      return;
    }
    this._freeDistrictSwitchesUsed = switchesUsed + 1;

    setSelectedDistrict(nextIdx);
    rollNewEpisode({ districtIdx: nextIdx, act: 'auction' });
    this._setupLot(false);
    this._ensureSceneTextures(this._aliveToken);
    this._syncDistrictLabel();
    this._notifyToast(t('toast.district_switched', { name: getDistrictName(nextIdx, getLang()) }), 'info');
    this.resize(this.engine.getLayout());
  }

  _syncDistrictLabel() {
    if (!this.districtBtn) return;
    const idx = gameState.episode?.districtIdx ?? gameState.selectedDistrictIdx ?? 0;
    this.districtBtn.setLabel(t('auction.district_btn', { name: getDistrictName(idx, getLang()) }));
  }

  _syncMutatorPill() {
    if (!this.mutatorPill || !this.mutatorTxt || !this.mutatorBg) return;
    const mutId = gameState.episode?.mutatorId || 'standard';
    if (mutId === 'standard' || !AUCTION_MUTATORS[mutId]) {
      this.mutatorPill.visible = false;
      return;
    }
    this.mutatorPill.visible = true;
    const lang = getLang();
    const lbl = AUCTION_MUTATORS[mutId].label[lang] || AUCTION_MUTATORS[mutId].label.en;
    this.mutatorTxt.text = lbl;
    const maxW = Math.min(220, this.layout.w - 48);
    this.engine.fitTextToWidth(this.mutatorTxt, maxW - 20, 10);
    const pw = Math.max(108, Math.ceil(this.mutatorTxt.width + 22));
    const ph = 24;
    this.mutatorBg.clear();
    this.mutatorBg.roundRect(-pw * 0.5, -ph * 0.5 + 2, pw, ph, 12).fill({ color: 0x090502, alpha: 0.45 });
    this.mutatorBg.roundRect(-pw * 0.5, -ph * 0.5, pw, ph, 12)
      .fill({ color: THEME.walnutDark, alpha: 0.90 })
      .stroke({ color: THEME.brassBright, width: 1.4, alpha: 0.92 });
  }

  _requestPeekAgainAd() {
    if (crazyBridge.adsDisabled) return;
    crazyBridge.requestRewardedAd({
      onFinished: () => {
        if (!this.mounted) return;
        this.nextPreRevealAll = true;
        this._advanceAfterLoss();
      }
    });
  }

  _redrawSoldBadge() {
    if (!this.soldBadge || !this.soldText) return;
    this.soldText.text = t('auction.sold');
    const maxW = Math.min(220, this.layout.w * 0.56);
    this.engine.fitTextToWidth(this.soldText, maxW - 28, 18);
    const bw = Math.max(132, Math.ceil(this.soldText.width + 38));
    const bh = Math.max(48, Math.ceil(this.soldText.height + 20));
    const g = this.soldBadge._bg;
    g.clear();
    g.roundRect(-bw * 0.5, -bh * 0.5 + 4, bw, bh, 12).fill({ color: 0x090502, alpha: 0.55 });
    g.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 12)
      .fill({ color: THEME.crimson, alpha: 0.96 })
      .stroke({ color: THEME.brassBright, width: 3.5, alpha: 1 });
    g.roundRect(-bw * 0.5 + 5, -bh * 0.5 + 5, bw - 10, bh - 10, 8)
      .stroke({ color: THEME.goldText, width: 1.2, alpha: 0.55 });
  }

  _layoutResultPanel() {
    if (!this.resultPanel) return;
    const pw = Math.min(310, this.layout.w - 32);
    const ph = 66;
    this.resultPanel._card.resizePanel(pw, ph);
    this.engine.fitTextToWidth(this.resultTitle, pw - 24, 13);
    this.engine.fitTextToWidth(this.resultSub, pw - 24, 13);
    this.resultTitle.position.set(pw * 0.5, 21);
    this.resultSub.position.set(pw * 0.5, 46);
    this.resultPanel.pivot.set(pw * 0.5, ph * 0.5);
  }

  _redrawTimer(urgent, pulse01) {
    const sec = Math.max(0, Math.ceil(this.timeLeft));
    this.timerText.text = `${sec}s`;
    this.timerText.style.fill = urgent ? 0xffd2cc : THEME.textLight;
    this.engine.fitTextToWidth(this.timerText, 56, 15);

    const w = 74;
    const h = 46;
    const g = this.timerBgGfx;
    g.clear();
    g.roundRect(-w * 0.5, -h * 0.5 + 3, w, h, 12).fill({ color: 0x090502, alpha: 0.45 });
    g.roundRect(-w * 0.5, -h * 0.5, w, h, 12)
      .fill({ color: urgent ? THEME.crimson : THEME.walnutDark, alpha: 0.94 })
      .stroke({ color: urgent ? THEME.crimsonBright : THEME.brass, width: 2.2, alpha: 0.96 });

    const glow = this.timerGlowGfx;
    glow.clear();
    if (urgent) {
      const expand = 4 + pulse01 * 7;
      glow.roundRect(-w * 0.5 - expand, -h * 0.5 - expand, w + expand * 2, h + expand * 2, 16)
        .fill({ color: THEME.crimsonBright, alpha: 0.22 + pulse01 * 0.25 });
    }
    // Keep text scale subtle so audit width never overflows maxW
    this.timerContainer.scale.set(urgent ? 1 + pulse01 * 0.05 : 1);
  }

  _drawFlashlightAndBeacons(now) {
    const b = this._base;
    const left = b.bayX - b.bayW * 0.5;
    const top = b.bayY - b.bayH * 0.5;
    const fx = left + this.beamNx * b.bayW;
    const fy = top + this.beamNy * b.bayH;

    // Soft feathered radial interior dim (zero hard grey rectangle seam, <20% total darkening)
    this.peekShadowSprite.visible = true;
    this.peekShadowSprite.position.set(b.bayX, b.bayY);
    this.peekShadowSprite.width = b.bayW * 1.18;
    this.peekShadowSprite.height = b.bayH * 1.15;

    // Smooth radial-gradient flashlight beam & feathered warm hotspot (zero concentric rings!)
    const originX = b.bayX;
    const originY = top + b.bayH * 1.08;
    const blackMult = gameState.episode?.mutatorId === 'blackout' ? 0.72 : 1.0;
    const radius = Math.min(b.bayW, b.bayH) * 0.34 * blackMult;
    const dx = fx - originX;
    const dy = fy - originY;
    const len = Math.max(40, Math.hypot(dx, dy));

    this.flashConeSprite.visible = true;
    this.flashConeSprite.position.set(originX, originY);
    this.flashConeSprite.width = radius * 2.1;
    this.flashConeSprite.height = len + radius * 0.35;
    this.flashConeSprite.rotation = Math.atan2(dy, dx) + Math.PI * 0.5;

    this.flashSpotSprite.visible = true;
    this.flashSpotSprite.position.set(fx, fy);
    this.flashSpotSprite.width = radius * 2.4;
    this.flashSpotSprite.height = radius * 2.4;

    // 3 glowing clue beacons
    for (let i = 0; i < this.clues.length; i++) {
      const c = this.clues[i];
      const node = this.beaconNodes[i];
      if (!node) continue;
      node.visible = true;
      const bx = left + c.nx * b.bayW;
      const by = top + c.ny * b.bayH;
      node.position.set(bx, by);
      const rg = node._ring;
      rg.clear();

      const pulse = 0.5 + 0.5 * Math.sin(now * 5.2 + i * 1.7);
      if (c.revealed) {
        const r = 13 + pulse * 2;
        rg.circle(0, 0, r + 5).fill({ color: THEME.emeraldBright, alpha: 0.22 });
        rg.circle(0, 0, r).fill({ color: THEME.emerald, alpha: 0.85 })
          .stroke({ color: THEME.brassBright, width: 2.2, alpha: 1 });
        // Checkmark stroke inside revealed beacon
        rg.moveTo(-5, 0).lineTo(-1, 4).lineTo(6, -4)
          .stroke({ color: THEME.textLight, width: 2.5, cap: 'round', join: 'round' });
      } else {
        const r = 12 + pulse * 5;
        rg.circle(0, 0, r + 6).fill({ color: THEME.brassBright, alpha: 0.18 + pulse * 0.12 });
        rg.circle(0, 0, r).stroke({ color: THEME.brassBright, width: 2.5, alpha: 0.85 });
        rg.circle(0, 0, 4.5).fill({ color: 0xfff6d4, alpha: 0.95 });
      }
    }
  }

  refreshLocale() {
    this.refreshLanguage();
  }

  onUpgradesChanged() {
    // Auction has no upgrade-dependent UI
  }

  refreshLanguage() {
    if (!this.mounted) return;
    this._syncEstRange();
    this._syncDistrictLabel();
    this._syncMutatorPill();
    this._refreshBidUi();
    this.nextBtn?.setLabel?.(t('auction.next_btn'));
    this.peekAdBtn?.setLabel?.(t('auction.peek_btn'));
    this._redrawSoldBadge();

    for (let i = 0; i < this.rivalViews.length; i++) {
      const r = this.rivals[i];
      const rv = this.rivalViews[i];
      if (r && rv && r.bubbleTimer > 0 && r.bubbleKey) {
        rv.bubble.setText(t(r.bubbleKey));
      }
    }

    if (this.phase === 'won_reveal' || this.phase === 'lost_reveal') {
      const lang = getLang();
      const relicName = getRelicTitle(this.relic.key, lang);
      const winnerProfile = RIVAL_PROFILES.find((p) => p.id === this.leader) || RIVAL_PROFILES[0];
      const winnerName = winnerProfile.name[lang] || winnerProfile.name.en;
      if (this.phase === 'won_reveal') {
        this.resultTitle.text = t('auction.you_won');
        this.resultSub.text = `${relicName} (${formatMoney(this.currentBid)})`;
      } else if (this._resultMode === 'trap') {
        this.resultTitle.text = t('auction.bluff_trap_title');
        this.resultSub.text = t('auction.bluff_trap_sub', { name: winnerName, bonus: formatMoney(this._trapBonus) });
      } else if (this._resultMode === 'dud') {
        this.resultTitle.text = t('auction.dud_won_title');
        this.resultSub.text = t('auction.dud_won_sub', { cash: formatMoney(this._dudSalvage) });
      } else {
        this.resultTitle.text = `${t('auction.rival_won')} (${winnerName})`;
        this.resultSub.text = `${relicName} - ${formatMoney(this.currentBid)}`;
      }
      this._layoutResultPanel();
    }
  }

  resize(layout) {
    if (!this.mounted || !layout) return;
    this.layout = layout;
    const { w, h, portrait, landscapeMobile, safeTop, safeBottom } = layout;

    // 1. Background fit-cover with subtle parallax bleed
    this.engine.fitBackgroundSprite(this.bgSprite, w, h, 1.05);

    // 2. Top Auction Ticker (Est. Value + Current Bid + Countdown)
    // Landscape (w >= 650): fits cleanly in open top-center gap between Cash pill & Right HUD icons!
    // Portrait / narrow (< 650): stacks cleanly below HUD bar with District + X-Ray row underneath!
    const tickerInTopBar = !portrait && w >= 650;
    const narrowTop = !portrait && w < 760;
    const tickerH = landscapeMobile || narrowTop ? 44 : 48;
    const estW = portrait ? Math.min(154, Math.floor((w - 28) * 0.45)) : (narrowTop ? 138 : (landscapeMobile ? 156 : 178));
    const bidW = portrait ? Math.min(102, Math.floor((w - 28) * 0.30)) : (narrowTop ? 96 : (landscapeMobile ? 110 : 126));
    const timerW = narrowTop ? 62 : 74;
    const gap = portrait || narrowTop ? 6 : 10;
    const totalTickerW = estW + bidW + timerW + gap * 2;
    let tickerStartX = (w - totalTickerW) * 0.5;
    if (tickerInTopBar) {
      const safeHudLeft = 152;
      const safeHudRight = w - 158;
      if (safeHudRight - safeHudLeft >= totalTickerW) {
        tickerStartX = clamp(tickerStartX, safeHudLeft, safeHudRight - totalTickerW);
      }
    }
    const tickerY = tickerInTopBar ? 28 : (safeTop + (portrait ? 52 : 44) + tickerH * 0.5);

    this.estPlaque.setSize(estW, tickerH);
    this.estPlaque.position.set(tickerStartX + estW * 0.5, tickerY);

    this.bidPlaque.setSize(bidW, tickerH);
    this.bidPlaque.position.set(tickerStartX + estW + gap + bidW * 0.5, tickerY);

    this.timerContainer.position.set(tickerStartX + estW + gap + bidW + gap + timerW * 0.5, tickerY);

    // 2b. District Selector & X-Ray Scanner Pills (zero overlap on ALL widths including 600x450 & 667x375!)
    const stackPillsBelowTicker = portrait || !tickerInTopBar;
    const distW = stackPillsBelowTicker ? Math.min(182, Math.floor((w - 28) * 0.54)) : (landscapeMobile ? 156 : 176);
    const xrayW = stackPillsBelowTicker ? Math.min(144, Math.floor((w - 28) * 0.43)) : (landscapeMobile ? 144 : 164);
    const pillH = 44;
    let stackedPillsBottomY = tickerY + tickerH * 0.5;
    if (stackPillsBelowTicker) {
      const pillGap = 8;
      const totP = distW + xrayW + pillGap;
      const sxP = (w - totP) * 0.5;
      const pillY = tickerY + tickerH * 0.5 + (portrait ? 8 : 6) + pillH * 0.5;
      stackedPillsBottomY = pillY + pillH * 0.5;
      if (this.districtBtn) {
        this.districtBtn.setSize(distW, pillH);
        this.districtBtn.position.set(sxP + distW * 0.5, pillY);
      }
      if (this.xrayBtn) {
        this.xrayBtn.setSize(xrayW, pillH);
        this.xrayBtn.position.set(sxP + distW + pillGap + xrayW * 0.5, pillY);
      }
    } else {
      if (this.districtBtn) {
        this.districtBtn.setSize(distW, pillH);
        this.districtBtn.position.set(layout.safeLeft + distW * 0.5, safeTop + 6 + pillH * 0.5);
      }
      if (this.xrayBtn) {
        this.xrayBtn.setSize(xrayW, pillH);
        this.xrayBtn.position.set(layout.safeLeft + xrayW * 0.5, safeTop + 6 + pillH + 6 + pillH * 0.5);
      }
    }

    // 3. Bottom Action Dock (strictly above safeBottom, >= 44px tall)
    const btnH = landscapeMobile ? 46 : 54;
    const btnY = h - safeBottom - btnH * 0.5 - 4;
    const dockGap = portrait ? 8 : 12;
    const bidBtnW = portrait ? Math.min(182, Math.floor((w - 30) * 0.54)) : Math.min(204, Math.floor(w * 0.22));
    const passBtnW = portrait ? Math.min(144, Math.floor((w - 30) * 0.43)) : Math.min(156, Math.floor(w * 0.16));
    const totDockW = bidBtnW + dockGap + passBtnW;
    const dockStartX = (w - totDockW) * 0.5;
    this.bidBtn.setSize(bidBtnW, btnH);
    this.bidBtn.position.set(dockStartX + bidBtnW * 0.5, btnY);
    if (this.passBtn) {
      this.passBtn.setSize(passBtnW, btnH);
      this.passBtn.position.set(dockStartX + bidBtnW + dockGap + passBtnW * 0.5, btnY);
    }

    const hasPeekAd = Boolean(this.peekAdBtn && this.peekAdBtn.visible);
    if (hasPeekAd) {
      const pairGap = 12;
      const w1 = portrait ? Math.min(162, Math.floor((w - 36) * 0.5)) : 184;
      const w2 = portrait ? Math.min(154, Math.floor((w - 36) * 0.46)) : 168;
      const tot = w1 + w2 + pairGap;
      this.nextBtn.setSize(w1, btnH);
      this.nextBtn.position.set((w - tot) * 0.5 + w1 * 0.5, btnY);
      this.peekAdBtn.setSize(w2, btnH);
      this.peekAdBtn.position.set((w - tot) * 0.5 + w1 + pairGap + w2 * 0.5, btnY);
    } else {
      this.nextBtn.setSize(Math.min(210, w - 40), btnH);
      this.nextBtn.position.set(w * 0.5, btnY);
    }

    // 4. Central Locker Bay metrics (kept strictly below Toast/Pills band & above bottom buttons!)
    const bayTop = Math.max(
      tickerInTopBar ? safeTop + (landscapeMobile ? 18 : 56) : stackedPillsBottomY + (portrait ? 8 : 10),
      safeTop + (landscapeMobile ? 16 : 54)
    );
    const bayBottom = btnY - btnH * 0.5 - (portrait ? 12 : 16);
    const bayH = Math.max(140, bayBottom - bayTop);
    const bayW = portrait ? Math.min(w * 0.88, 336) : Math.min(w * 0.54, bayH * 1.48);
    const bayX = w * 0.5;
    const bayY = bayTop + bayH * 0.5;

    this._base.bayX = bayX;
    this._base.bayY = bayY;
    this._base.bayW = bayW;
    this._base.bayH = bayH;

    // Focal rect for Section 12.1 #4 overlap checks (strictly below Toast band!)
    this._focalRect = {
      x: Math.round(bayX - bayW * 0.46),
      y: Math.round(bayTop),
      w: Math.round(bayW * 0.92),
      h: Math.round(bayH * 0.92)
    };

    // Smooth radial warm floor lighting inside locker bay (feathers to alpha 0!)
    this.bayGlowSprite.position.set(bayX, bayTop + bayH * 0.85);
    this.bayGlowSprite.width = bayW * 1.18;
    this.bayGlowSprite.height = bayH * 0.44;

    // Clutter Crate (left) & Travel Case (right) + Soft Ground Contact Shadows
    const propScaleBase = Math.min(bayW / 540, bayH / 340);
    this._fitSpriteToHeight(this.crateSprite, Math.max(66, 152 * propScaleBase));
    this._base.crateX = bayX - bayW * 0.30;
    this._base.crateY = bayTop + bayH * 0.92;
    this.crateSprite.position.set(this._base.crateX, this._base.crateY);
    if (this.crateShadow) {
      this.crateShadow.width = Math.max(70, this.crateSprite.width * 1.12);
      this.crateShadow.height = Math.max(22, this.crateSprite.height * 0.28);
      this.crateShadow.position.set(this._base.crateX, this._base.crateY - 4);
    }

    this._fitSpriteToHeight(this.caseSprite, Math.max(62, 134 * propScaleBase));
    this._base.caseX = bayX + bayW * 0.30;
    this._base.caseY = bayTop + bayH * 0.93;
    this.caseSprite.position.set(this._base.caseX, this._base.caseY);
    if (this.caseShadow) {
      this.caseShadow.width = Math.max(66, this.caseSprite.width * 1.12);
      this.caseShadow.height = Math.max(20, this.caseSprite.height * 0.28);
      this.caseShadow.position.set(this._base.caseX, this._base.caseY - 4);
    }

    // Center Relic & Draped Tarp
    const relicSize = Math.max(96, Math.min(bayW * 0.44, bayH * 0.62));
    this._base.relicX = bayX;
    this._base.relicY = bayTop + bayH * 0.56;
    this._base.relicSize = relicSize;
    this._fitSpriteToBox(this.relicSprite, relicSize, relicSize);
    this.relicSprite.position.set(this._base.relicX, this._base.relicY);
    if (this.relicShadow) {
      this.relicShadow.width = Math.max(92, relicSize * 1.32);
      this.relicShadow.height = Math.max(26, relicSize * 0.32);
      this.relicShadow.position.set(this._base.relicX, bayTop + bayH * 0.85);
    }
    if (this.mutatorPill) {
      this._syncMutatorPill();
      this.mutatorPill.position.set(bayX, bayTop + 16);
    }

    this._base.haloSize = relicSize * 1.55;
    this.relicHaloSprite.width = this._base.haloSize;
    this.relicHaloSprite.height = this._base.haloSize;
    this.relicHaloSprite.position.set(this._base.relicX, this._base.relicY);

    this._base.tarpX = bayX;
    this._base.tarpY = bayTop + bayH * 0.66;
    this._fitSpriteToBox(this.tarpSprite, relicSize * 1.32, relicSize * 1.05);
    this.tarpSprite.position.set(this._base.tarpX, this._base.tarpY);

    // Rolling shutter covering the bay opening
    this._base.shutterX = bayX;
    this._base.shutterTopY = bayTop - 6;
    this._base.shutterW = bayW * 1.04;
    this._base.shutterH = bayH + 14;
    if (this.shutterSprite.texture && this.shutterSprite.texture.width > 0) {
      this.shutterSprite.width = this._base.shutterW;
      this.shutterSprite.height = this._base.shutterH;
    }
    this.shutterMask.clear();
    this.shutterMask.rect(
      bayX - this._base.shutterW * 0.5,
      this._base.shutterTopY,
      this._base.shutterW,
      this._base.shutterH
    ).fill({ color: 0xffffff, alpha: 1 });
    this._applyShutterPosition();

    // 5. Left & Right Transparent Cutout Rivals + Foreground Hank (ALL anchored flush to bottom edge y = h + 4!)
    const rivalH = portrait
      ? Math.min(186, h * 0.29)
      : (landscapeMobile ? Math.min(184, h * 0.47) : Math.min(288, h * 0.42));
    const rivalBottomY = h + 4;
    const rivalLeftX = portrait ? Math.max(64, w * 0.18) : Math.max(106, w * 0.125);
    const rivalRightX = portrait ? Math.min(w - 64, w * 0.82) : Math.min(w - 106, w * 0.875);

    this._base.rivalH = rivalH;
    this._base.rivalLeftX = rivalLeftX;
    this._base.rivalRightX = rivalRightX;
    this._base.rivalY = rivalBottomY;

    this._base.rivalH = rivalH;
    let maxPaddleW = 48;
    for (let i = 0; i < this.rivalViews.length; i++) {
      const rv = this.rivalViews[i];
      this._fitSpriteToHeight(rv.bust, rivalH);
      const rx = i === 0 ? rivalLeftX : rivalRightX;
      rv.holder.position.set(rx, rivalBottomY);

      // Paddle sits beside the rival's inward shoulder (text fitted strictly inside paddle face width!)
      const paddleH = Math.max(64, rivalH * 0.44);
      this._fitSpriteToHeight(rv.paddleSpr, paddleH);
      const texRatio = rv.paddleSpr.texture && rv.paddleSpr.texture.height > 0
        ? (rv.paddleSpr.texture.width / rv.paddleSpr.texture.height)
        : 0.62;
      maxPaddleW = Math.max(36, Math.round(paddleH * texRatio * 0.72));
      const inwardDir = i === 0 ? 1 : -1;
      rv.paddleCont.position.set(
        inwardDir * rivalH * (portrait ? 0.24 : 0.34),
        -rivalH * (portrait ? 0.68 : 0.46)
      );
      rv.paddlePrice.position.set(0, -paddleH * 0.63);
      this.engine.fitTextToWidth(rv.paddlePrice, maxPaddleW, 9);

      // Speech bubble sits cleanly above rival's head, clamped inside viewport!
      const maxBubbleW = portrait ? Math.min(142, w * 0.42) : 164;
      rv.bubble.setText(rv.bubble.visible && this.rivals[i]?.bubbleKey ? t(this.rivals[i].bubbleKey) : '', maxBubbleW);
      const halfBw = (rv.bubble.__bubbleWidth || 120) * 0.5;
      let localBx = inwardDir * (portrait ? 14 : 18);
      const minLocalX = 10 + halfBw - rx;
      const maxLocalX = (w - 10 - halfBw) - rx;
      localBx = clamp(localBx, minLocalX, maxLocalX);
      rv.bubble.position.set(localBx, -rivalH - 18);
    }

    // Auctioneer Hank: balanced scale & cleanly separated between Bid CTA and Tex (flush to bottom edge!)
    const hankH = portrait
      ? Math.min(120, h * 0.18)
      : (landscapeMobile ? Math.min(154, h * 0.39) : Math.min(234, h * 0.33));
    this._base.hankH = hankH;
    this._fitSpriteToHeight(this.hankSprite, hankH);
    const dockRightEdge = w * 0.5 + totDockW * 0.5;
    const texApproxLeft = rivalRightX - rivalH * 0.34;
    const hankIdealX = (dockRightEdge + texApproxLeft) * 0.5;
    this._base.hankX = portrait ? w * 0.5 : clamp(hankIdealX, dockRightEdge + 64, texApproxLeft - 64);
    this._base.hankY = portrait ? bayTop + hankH * 0.92 : h + 4;
    this.hankSprite.visible = w >= 820 || this.phase === 'gavel';
    this.hankSprite.position.set(this._base.hankX, this._base.hankY);

    this._paddleTextMaxW = maxPaddleW;

    // Player paddle popup position (centered above buttons on portrait so it never collides with rival paddles)
    const pPaddleH = portrait ? 70 : 92;
    this._fitSpriteToHeight(this.playerPaddle._spr, pPaddleH);
    this.playerPaddleText.position.set(0, -pPaddleH * 0.63);
    this.engine.fitTextToWidth(this.playerPaddleText, Math.max(42, maxPaddleW + 4), 9);
    this.playerPaddle.position.set(
      portrait ? w * 0.5 : (this.bidBtn.x + bidBtnW * 0.25),
      btnY - btnH * 0.5 - (portrait ? 10 : 6)
    );

    // Gavel & SOLD! stamp & Result card
    this._fitSpriteToHeight(this.gavelSprite, Math.min(138, bayH * 0.44));
    this.gavelSprite.position.set(bayX + 26, bayY - 12);

    this._redrawSoldBadge();
    this.soldBadge.position.set(bayX, bayTop + Math.min(64, bayH * 0.24));

    this._layoutResultPanel();
    this.resultPanel.position.set(bayX, bayBottom - 38);

    this._redrawTimer(this.phase === 'bidding' && this.timeLeft <= 3.0, 0);
  }

  _applyShutterPosition() {
    if (!this.shutterSprite) return;
    const lift = easeOutCubic(this.shutterProgress) * (this._base.shutterH + 10);
    this.shutterSprite.position.set(this._base.shutterX, this._base.shutterTopY - lift);
    this.shutterSprite.visible = this.shutterProgress < 0.995;
  }

  _fitSpriteToHeight(spr, targetH) {
    if (!spr || !spr.texture || !spr.texture.height) return;
    const s = targetH / spr.texture.height;
    spr.scale.set(s);
  }

  _fitSpriteToBox(spr, maxW, maxH) {
    if (!spr || !spr.texture || !spr.texture.width || !spr.texture.height) return;
    const s = Math.min(maxW / spr.texture.width, maxH / spr.texture.height);
    spr.scale.set(s);
  }

  update(dt, now) {
    if (!this.mounted) return;

    // 1. Apply <=1.5% 2.5D parallax to background & bay props
    const b = this._base;
    this.engine.applyParallax(this.bgSprite, 0.30, this.layout.w * 0.5, this.layout.h * 0.5);
    this.engine.applyParallax(this.crateSprite, 0.55, b.crateX, b.crateY);
    this.engine.applyParallax(this.caseSprite, 0.55, b.caseX, b.caseY);
    this.engine.applyParallax(this.relicSprite, 0.62, b.relicX, b.relicY);
    this.engine.applyParallax(this.relicHaloSprite, 0.62, b.relicX, b.relicY);
    if (this.crateShadow) this.engine.applyParallax(this.crateShadow, 0.52, b.crateX, b.crateY - 4);
    if (this.caseShadow) this.engine.applyParallax(this.caseShadow, 0.52, b.caseX, b.caseY - 4);
    if (this.relicShadow) this.engine.applyParallax(this.relicShadow, 0.58, b.relicX, b.relicY + (b.relicSize || 160) * 0.42);

    if (this.tarpSprite.visible) {
      const pull = easeOutCubic(this.tarpProgress);
      const off = this.engine.getParallaxOffset(0.70);
      this.tarpSprite.position.set(b.tarpX + off.x + pull * b.bayW * 0.44, b.tarpY + off.y + pull * 28);
      this.tarpSprite.rotation = pull * 0.28;
      this.tarpSprite.alpha = Math.max(0, 1 - pull * 1.15);
      if (this.tarpProgress >= 1) this.tarpSprite.visible = false;
    }

    // Subtle golden halo breathe when relic is revealed
    if (this.relicHaloSprite.visible) {
      const sz = (b.haloSize || 240) * (1 + 0.06 * Math.sin(now * 3.6));
      this.relicHaloSprite.width = sz;
      this.relicHaloSprite.height = sz;
    }

    // 2. Phase state machine
    this.phaseTime += dt;

    if (this.phase === 'shutter') {
      this.shutterProgress = clamp(this.phaseTime / SHUTTER_DURATION, 0, 1);
      this._applyShutterPosition();
      if (this.shutterProgress >= 1) {
        this.phase = 'peek';
        this.phaseTime = 0;
        this._refreshBidUi();
      }
    } else if (this.phase === 'peek') {
      // Smooth 3-second auto-sweep across the 3 beacons unless player drags directly
      if (!this.userDraggingBeam) {
        const p = clamp(this.phaseTime / PEEK_DURATION, 0, 1);
        let tx = 0.5;
        let ty = 0.5;
        if (p < 0.34) {
          const k = easeOutCubic(p / 0.34);
          tx = 0.16 + (this.clues[0].nx - 0.16) * k;
          ty = 0.72 + (this.clues[0].ny - 0.72) * k;
        } else if (p < 0.67) {
          const k = easeOutCubic((p - 0.34) / 0.33);
          tx = this.clues[0].nx + (this.clues[1].nx - this.clues[0].nx) * k;
          ty = this.clues[0].ny + (this.clues[1].ny - this.clues[0].ny) * k;
        } else {
          const k = easeOutCubic((p - 0.67) / 0.33);
          tx = this.clues[1].nx + (this.clues[2].nx - this.clues[1].nx) * k;
          ty = this.clues[1].ny + (this.clues[2].ny - this.clues[1].ny) * k;
        }
        this.beamNx += (tx - this.beamNx) * Math.min(1, dt * 12);
        this.beamNy += (ty - this.beamNy) * Math.min(1, dt * 12);
      }

      this._checkClueProximity();
      this._drawFlashlightAndBeacons(now);

      if (this.phaseTime >= PEEK_DURATION) {
        while (this.cluesRevealed < 3) this.revealNextClue();
        this._enterBiddingPhase();
      }
    } else if (this.phase === 'bidding') {
      this.timeLeft = Math.max(0, this.timeLeft - dt);

      // Final 3s red pulse + heartbeat SFX
      const urgent = this.timeLeft <= 3.0 && this.timeLeft > 0;
      if (urgent) {
        const secCeil = Math.ceil(this.timeLeft);
        if (secCeil < this.lastHeartbeatSec) {
          this.lastHeartbeatSec = secCeil;
          this.audio?.playHeartbeat?.();
        }
      }
      const pulse01 = urgent ? Math.max(0, Math.sin((this.timeLeft % 1) * Math.PI)) : 0;
      this._redrawTimer(urgent, pulse01);

      // Update Rival AI timers
      for (let i = 0; i < this.rivals.length; i++) {
        const r = this.rivals[i];
        if (r.folded || this.leader === r.id) continue;
        r.nextThink -= dt;
        if (r.nextThink <= 0) {
          r.nextThink = 1.5 + Math.random() * 1.45;
          this._rivalBid(i);
          break; // at most one rival acts per frame
        }
      }

      if (this.timeLeft <= 0) {
        this._triggerGavelFinale();
      }
    } else if (this.phase === 'gavel') {
      const prev = this.gavelProgress;
      this.gavelProgress = clamp(this.phaseTime / GAVEL_DURATION, 0, 1);

      // Gavel wind-up (0..0.38) -> crisp slam down (0.38..0.62) -> settle
      if (this.gavelProgress < 0.38) {
        const k = this.gavelProgress / 0.38;
        this.gavelSprite.rotation = 0.2 - k * 0.72;
      } else if (this.gavelProgress < 0.62) {
        const k = (this.gavelProgress - 0.38) / 0.24;
        this.gavelSprite.rotation = -0.52 + easeOutCubic(k) * 1.15;
      } else {
        const k = (this.gavelProgress - 0.62) / 0.38;
        this.gavelSprite.rotation = 0.63 - Math.sin(k * Math.PI) * 0.14;
      }

      if (prev < 0.56 && this.gavelProgress >= 0.56) {
        this._finishGavelImpact();
      }

      if (this.gavelProgress >= 1) {
        this._enterOutcomeReveal();
      }
    } else if (this.phase === 'won_reveal') {
      this.tarpProgress = clamp(this.phaseTime / 0.65, 0, 1);
      if (this.phaseTime >= WON_REVEAL_DURATION) {
        this.phase = 'transitioning';
        if (typeof this.hooks.onWonLocker === 'function') {
          this.hooks.onWonLocker();
        } else {
          this.hooks.switchScene?.('workshop', { direction: 1 });
        }
      }
    } else if (this.phase === 'lost_reveal') {
      this.tarpProgress = clamp(this.phaseTime / 0.65, 0, 1);
      if (this.phaseTime >= LOST_AUTO_NEXT_DURATION) {
        this._advanceAfterLoss();
      }
    }

    // 3. Animate SOLD! stamp overshoot pop
    if (this.soldPopTimer > 0 && this.soldBadge.visible) {
      this.soldPopTimer = Math.min(1, this.soldPopTimer + dt * 3.8);
      const s = 0.55 + 0.45 * easeOutBack(this.soldPopTimer);
      this.soldBadge.scale.set(Math.min(1.06, s));
    }

    // 4. Animate player paddle pop
    if (this.playerPaddleTimer > 0) {
      this.playerPaddleTimer = Math.max(0, this.playerPaddleTimer - dt);
      const p = 1 - this.playerPaddleTimer / 0.65;
      const lift = p < 0.35 ? easeOutBack(p / 0.35) : Math.max(0, 1 - (p - 0.35) / 0.65);
      this.playerPaddle.alpha = clamp(lift * 1.2, 0, 1);
      this.playerPaddle.scale.set(0.85 + 0.15 * lift);
      this.playerPaddle.rotation = -0.1 + 0.14 * Math.sin(p * Math.PI);
      if (this.playerPaddleTimer <= 0) this.playerPaddle.visible = false;
    }

    // 5. Animate Rivals (breathing bob, bid pop, paddle raise, fold head-shake, bubble timer)
    for (let i = 0; i < this.rivalViews.length; i++) {
      const rv = this.rivalViews[i];
      const r = this.rivals[i];
      if (!rv || !r) continue;

      const baseX = i === 0 ? b.rivalLeftX : b.rivalRightX;
      const baseY = b.rivalY;
      const off = this.engine.getParallaxOffset(0.85);
      const breatheY = r.folded ? 0 : Math.sin(now * 2.1 + i * 1.9) * 3.0;

      let shakeX = 0;
      if (r.shakeTimer > 0) {
        r.shakeTimer = Math.max(0, r.shakeTimer - dt);
        shakeX = Math.sin(r.shakeTimer * 36) * 9 * (r.shakeTimer / 0.45);
      }

      let popY = 0;
      if (r.popTimer > 0) {
        r.popTimer = Math.max(0, r.popTimer - dt);
        popY = -Math.sin((r.popTimer / 0.36) * Math.PI) * 14;
      }

      rv.holder.position.set(baseX + off.x + shakeX, baseY + off.y + breatheY + popY);

      if (r.paddleTimer > 0) {
        r.paddleTimer = Math.max(0, r.paddleTimer - dt);
        const rise = Math.min(1, (1.75 - r.paddleTimer) / 0.22);
        rv.paddleCont.visible = true;
        rv.paddleCont.scale.set(0.75 + 0.25 * easeOutBack(rise));
        rv.paddleCont.rotation = (i === 0 ? 0.14 : -0.14) * Math.sin(now * 5 + i);
        if (r.paddleTimer <= 0) {
          rv.paddleCont.visible = false;
          if (!r.folded) {
            r.pose = 'neutral';
            const nTex = this.engine.getTexture(rv.profile.sprites.neutral);
            if (nTex && nTex !== this.engine.PIXI.Texture.EMPTY) rv.bust.texture = nTex;
          }
        }
      }

      if (r.bubbleTimer > 0) {
        r.bubbleTimer = Math.max(0, r.bubbleTimer - dt);
        rv.bubble.visible = r.bubbleTimer > 0;
        rv.bubble.alpha = r.bubbleTimer < 0.25 ? r.bubbleTimer / 0.25 : 1;
      }
    }

    // Hank subtle idle breathing
    if (this.hankSprite && this.hankSprite.visible) {
      const off = this.engine.getParallaxOffset(0.95);
      this.hankSprite.position.set(b.hankX + off.x, b.hankY + off.y + Math.sin(now * 1.9) * 2.5);
    }

    // 5b. Golden cue pulse on Trap Pass when suspect/dud lot has a rival leading
    if (this.passBtn && this.passBtn.visible) {
      const epCur = gameState.episode;
      const trapReady = this.phase === 'bidding' &&
        this.leader &&
        this.leader !== 'player' &&
        (epCur?.xrayUsed || this.cluesRevealed >= 3) &&
        (epCur?.outcome === 'counterfeit' || epCur?.outcome === 'empty_junk');
      this.passBtn.setBaseScale(trapReady ? (1 + 0.04 * Math.sin(now * 6.5)) : 1);
    }

    // 6. Update sparkles
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        if (sp.node.parent) sp.node.parent.removeChild(sp.node);
        try { sp.node.destroy(); } catch (_) {}
        this.sparkles.splice(i, 1);
        continue;
      }
      const p = sp.life / sp.maxLife;
      sp.node.x += sp.vx * dt;
      sp.node.y += sp.vy * dt;
      sp.vy += 90 * dt;
      sp.node.alpha = 1 - p;
    }
  }

  getFocalRect() {
    return { ...this._focalRect };
  }

  getDebugState() {
    return {
      phase: this.phase,
      relicKey: this.relic?.key || null,
      outcome: gameState.episode?.outcome || 'authentic',
      xrayUsed: !!gameState.episode?.xrayUsed,
      playerBidCount: this.playerBidCount,
      bluffTrapHit: this._bluffTrapHit,
      currentBid: this.currentBid,
      startBid: this.startBid,
      bidStep: this.bidStep,
      leader: this.leader,
      timeLeft: Math.round(this.timeLeft * 100) / 100,
      cluesRevealed: this.cluesRevealed,
      estLow: this.estLow,
      estHigh: this.estHigh,
      shutterProgress: Math.round(this.shutterProgress * 100) / 100,
      tarpProgress: Math.round(this.tarpProgress * 100) / 100,
      rivals: this.rivals.map((r) => ({
        id: r.id,
        cap: r.cap,
        grudgeCount: r.grudgeCount || 0,
        folded: r.folded,
        pose: r.pose
      }))
    };
  }

  unmount() {
    this.mounted = false;
    this._aliveToken += 1;

    if (this.engine.app && this.engine.app.stage) {
      if (this._stageMoveBound) this.engine.app.stage.off('globalpointermove', this._stageMoveBound);
      if (this._stageUpBound) {
        this.engine.app.stage.off('pointerup', this._stageUpBound);
        this.engine.app.stage.off('pointerupoutside', this._stageUpBound);
      }
    }
    this._stageMoveBound = null;
    this._stageUpBound = null;

    // Cleanly unregister all widgets & texts
    this.estPlaque?.destroyWidget?.();
    this.bidPlaque?.destroyWidget?.();
    this.bidBtn?.destroyWidget?.();
    this.passBtn?.destroyWidget?.();
    this.nextBtn?.destroyWidget?.();
    this.districtBtn?.destroyWidget?.();
    this.xrayBtn?.destroyWidget?.();
    this.peekAdBtn?.destroyWidget?.();

    for (const rv of this.rivalViews) {
      rv.bubble?.destroyWidget?.();
      this.engine.unregisterText(`auction_paddle_${rv.profile.id}`);
    }
    this.engine.unregisterText('auction_player_paddle_val');
    this.engine.unregisterText('auction_sold_stamp');
    this.engine.unregisterText('auction_res_title');
    this.engine.unregisterText('auction_res_sub');
    this.engine.unregisterText('auction_timer');
    this.engine.unregisterText('auction_mutator_lbl');

    for (const sp of this.sparkles) {
      try { sp.node.destroy(); } catch (_) {}
    }
    this.sparkles = [];
    for (const tex of this._ownedTextures) {
      try { tex.destroy(true); } catch (_) {}
    }
    this._ownedTextures = [];
    if (this._dirtyRelicTex) {
      try { this._dirtyRelicTex.destroy(true); } catch (_) {}
      this._dirtyRelicTex = null;
    }
    if (this._dirtyRelicCanvas) {
      this._dirtyRelicCanvas.width = 0;
      this._dirtyRelicCanvas.height = 0;
      this._dirtyRelicCanvas = null;
    }
    this._dirtyRelicKey = null;
    this.rivalViews = [];
    this.beaconNodes = [];

    this.estPlaque = null;
    this.bidPlaque = null;
    this.bidBtn = null;
    this.passBtn = null;
    this.nextBtn = null;
    this.districtBtn = null;
    this.xrayBtn = null;
    this.mutatorPill = null;
    this.mutatorBg = null;
    this.mutatorTxt = null;
    this.crateShadow = null;
    this.caseShadow = null;
    this.relicShadow = null;
    this.peekAdBtn = null;
    this.root = null;
  }
}
