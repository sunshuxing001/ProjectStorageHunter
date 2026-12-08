import { THEME } from './stage_engine.js';
import {
  gameState,
  getUpgradeEffect,
  getPatienceCapBonus,
  canAffordAnyUpgrade,
  recordCollection,
  computeAppraisedValue,
  getShowcaseSynergy,
  enshrineRelic,
  collectGalleryRoundIncome,
  addReputationXp,
  addAlignmentPoints,
  decayRivalGrudges,
  recordTrickStat,
  evaluateCommissions,
  getGalleryCount,
  getTotalRelicCount,
  ensureAuctionBailout,
  rollNewEpisode,
  saveStateNow
} from './state.js';
import { V4_RELIC_KEYS, V4_DISTRICTS, BUYER_PROFILES, PROVENANCE_AFFIXES, getRelic, getRelicTitle, getReplicaBaseValue } from './catalog_v4.js';
import { t, getLang, formatMoney } from './i18n.js';
import { crazyBridge } from './sdk.js';

const BUYER_SLIDE_DUR = 0.55;
const PERK_INTERVAL = 0.32;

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

function roundToFive(v) {
  return Math.max(10, Math.round(v / 5) * 5);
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

export class SceneCounter {
  constructor(engine, audio, hooks = {}) {
    this.engine = engine;
    this.audio = audio;
    this.hooks = hooks || {};

    this.root = null;
    this.mounted = false;
    this.layout = engine.getLayout();

    // Display layers
    this.bgLayer = null;
    this.shelfLayer = null;
    this.buyerLayer = null;
    this.counterLayer = null;
    this.fxLayer = null;
    this.uiLayer = null;

    // Background & buyer
    this.bgSprite = null;
    this.buyerMask = null;
    this.buyerHolder = null;
    this.buyerSprite = null;
    this.buyerTagCont = null;
    this.buyerNameBg = null;
    this.buyerNameTxt = null;
    this.patienceCont = null;
    this.patiencePips = [];

    // Right-side integrated Collection Shelf (pure visual progression on shop wall!)
    this.shelfCont = null;
    this.shelfBg = null;
    this.shelfLabel = null;
    this.shelfSlots = [];

    // Counter showcase: brass pedestal + restored relic + rotating golden sheen + grade seal
    this.pedestalShadow = null;
    this.pedestalSprite = null;
    this.sheenContainer = null;
    this.sheenGlowSprite = null;
    this.sheenRays = null;
    this._ownedTextures = [];
    this.relicSprite = null;
    this.gradeStamp = null;
    this.relicTitlePill = null;
    this.relicTitleBg = null;
    this.relicTitleTxt = null;

    // Automatic Value Bubbles (1-3 icons + 1 word, ZERO manual chips!)
    this.perkNodes = [];

    // Offer plaque & action buttons
    this.offerPlaque = null;
    this.sellBtn = null;
    this.haggleBtn = null;
    this.keepBtn = null;
    this.bluffBtn = null;
    this.switchBuyerBtn = null;
    this.adBoostBtn = null;
    this.nextBtn = null;
    this.upgradeBtn = null;
    this.upgradeGlowGfx = null;

    // Celebratory SOLD stamp & particles (flying bills, coins, shattered patience shards)
    this.soldStamp = null;
    this.soldStampTxt = null;
    this.flyingCash = [];
    this.shards = [];

    // Base layout coordinates
    this._base = {
      horizonY: 385,
      buyerX: 640,
      buyerY: 390,
      buyerH: 300,
      pedestalX: 600,
      pedestalY: 500,
      relicX: 600,
      relicY: 430,
      relicSize: 175
    };
    this._focalRect = { x: 340, y: 150, w: 600, h: 420 };

    // Counter negotiation state
    this.phase = 'enter'; // 'enter' | 'perks' | 'negotiate' | 'buyer_exit' | 'sold'
    this.phaseTime = 0;
    this.relic = null;
    this.grade = 'A';
    this.buyerProfile = BUYER_PROFILES[0];
    this.buyerMood = 'neutral'; // 'neutral' | 'happy' | 'annoyed'
    this.buyerSlide = 0;
    this.buyerJoyTimer = 0;
    this.buyerRecoilTimer = 0;
    this.buyerAttemptIdx = 0;

    this.maxPatience = 3;
    this.patience = 3;
    this.openingOffer = 600;
    this.baseBeforePerks = 480;
    this.currentOffer = 480;
    this.displayOffer = 480;
    this.buyerCap = 720;
    this.adBoostUsed = false;

    this.perks = [];
    this.perksShown = 0;
    this.perkTimer = 0;
    this.soldPopTimer = 0;
    this.lastCoinTickAt = 0;
    this.newlyCollectedKey = null;
    this._saleOutcome = 'none';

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

  _getWalletPoint() {
    if (typeof this.hooks.getCashPillRect === 'function') {
      const r = this.hooks.getCashPillRect();
      if (r && Number.isFinite(r.x) && Number.isFinite(r.y)) {
        return { x: r.x + (r.w || 100) * 0.5, y: r.y + (r.h || 40) * 0.5 };
      }
    }
    if (typeof this.hooks.getWalletTarget === 'function') {
      const p = this.hooks.getWalletTarget();
      if (p) return p;
    }
    return { x: 88, y: 28 };
  }

  _goNextLocker() {
    const proceed = () => {
      if (typeof this.hooks.onNextLocker === 'function') {
        this.hooks.onNextLocker();
        return;
      }
      const bailout = ensureAuctionBailout();
      if (bailout > 0) {
        this._notifyCashChange(bailout);
        this._notifyToast(t('toast.bailout'), 'info');
      }
      rollNewEpisode({ act: 'auction' });
      this.hooks.switchScene?.('auction', { direction: 1 });
    };
    if (crazyBridge.canShowMidgameAd(gameState.episodesCompleted || 0)) {
      crazyBridge.requestMidgameAd({ onFinished: proceed });
    } else {
      proceed();
    }
  }

  _openUpgrades() {
    if (typeof this.hooks.openUpgradeModal === 'function') {
      this.hooks.openUpgradeModal();
    } else {
      this.hooks.onOpenUpgrade?.();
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

    gameState.act = 'counter';
    const ep = gameState.episode;
    this.relic = getRelic(ep.relicKey);
    this.grade = ep.grade || 'A';

    // Ensure appraisedValue is solid
    const cleanAvg = (
      (ep.cleanLayers?.grime || 1) +
      (ep.cleanLayers?.rust || 1) +
      (ep.cleanLayers?.polish || 1)
    ) / 3;
    if (!ep.appraisedValue || ep.appraisedValue < 50) {
      ep.appraisedValue = computeAppraisedValue(this.relic.key, this.grade, cleanAvg, ep.playerStamp || 'genuine', ep);
    }

    // Record to Collection Shelf if Grade A or S
    this.newlyCollectedKey = null;
    if (this.grade === 'S' || this.grade === 'A') {
      if (recordCollection(this.relic.key, this.grade)) {
        this.newlyCollectedKey = this.relic.key;
      }
    }

    // Build 2.5D sunlit parlor layers (ZERO second green mat, ZERO dark veil!)
    this.bgLayer = new PIXI.Container();
    this.shelfLayer = new PIXI.Container();
    this.buyerLayer = new PIXI.Container();
    this.counterLayer = new PIXI.Container();
    this.fxLayer = new PIXI.Container();
    this.uiLayer = new PIXI.Container();

    this.root.addChild(
      this.bgLayer,
      this.shelfLayer,
      this.buyerLayer,
      this.counterLayer,
      this.fxLayer,
      this.uiLayer
    );

    // 1. Full sunlit parlor backdrop UNMODIFIED
    this.bgSprite = new PIXI.Sprite(this.engine.getTexture('scene_counter'));
    this.bgLayer.addChild(this.bgSprite);

    // 2. Integrated Right-Side Collection Shelf (nested on wooden parlor wall)
    this._buildCollectionShelf();

    // 3. Half-body cutout Buyer standing BEHIND counter edge (NO picture frame!)
    this.buyerMask = new PIXI.Graphics();
    this.buyerHolder = new PIXI.Container();
    this.buyerHolder.mask = this.buyerMask;
    this.buyerSprite = new PIXI.Sprite(PIXI.Texture.EMPTY);
    this.buyerSprite.anchor.set(0.5, 1.0);
    this.buyerHolder.addChild(this.buyerSprite);
    this.buyerLayer.addChild(this.buyerMask, this.buyerHolder);

    // Patience pips above buyer
    this.patienceCont = new PIXI.Container();
    this.uiLayer.addChild(this.patienceCont);

    // Compact Buyer name + detection-skill badge
    this.buyerTagCont = new PIXI.Container();
    this.buyerNameBg = new PIXI.Graphics();
    this.buyerNameTxt = this.engine.createLabel(
      'counter_buyer_tag',
      '',
      { fontSize: 12, fontWeight: '800', fill: THEME.goldText },
      176
    );
    this.buyerNameTxt.anchor.set(0.5);
    this.buyerTagCont.addChild(this.buyerNameBg, this.buyerNameTxt);
    this.uiLayer.addChild(this.buyerTagCont);

    // 4. Counter Showcase: Brass pedestal + golden sheen + restored relic + grade wax seal
    const shadowTex = makeRadialGradientTexture(PIXI, 256, [
      [0.0, 'rgba(10, 5, 2, 0.55)'],
      [0.52, 'rgba(10, 5, 2, 0.28)'],
      [0.82, 'rgba(10, 5, 2, 0.08)'],
      [1.0, 'rgba(10, 5, 2, 0.0)']
    ]);
    const sheenGlowTex = makeRadialGradientTexture(PIXI, 256, [
      [0.0, 'rgba(255, 240, 178, 0.34)'],
      [0.44, 'rgba(255, 214, 112, 0.16)'],
      [0.78, 'rgba(255, 198, 90, 0.04)'],
      [1.0, 'rgba(255, 190, 70, 0.0)']
    ]);
    this._ownedTextures = [shadowTex, sheenGlowTex];

    this.pedestalShadow = new PIXI.Sprite(shadowTex);
    this.pedestalShadow.anchor.set(0.5);
    this.counterLayer.addChild(this.pedestalShadow);

    this.pedestalSprite = new PIXI.Sprite(this.engine.getTexture('prop_pedestal'));
    this.pedestalSprite.anchor.set(0.5, 0.55);
    this.counterLayer.addChild(this.pedestalSprite);

    this.sheenContainer = new PIXI.Container();
    this.sheenGlowSprite = new PIXI.Sprite(sheenGlowTex);
    this.sheenGlowSprite.anchor.set(0.5);
    this.sheenRays = new PIXI.Graphics();
    this.sheenContainer.addChild(this.sheenGlowSprite, this.sheenRays);
    this.counterLayer.addChild(this.sheenContainer);

    this.relicSprite = new PIXI.Sprite(this.engine.getTexture(this.relic.imageKey));
    this.relicSprite.anchor.set(0.5, 0.5);
    this.counterLayer.addChild(this.relicSprite);

    const stampKey = `stamp_grade_${String(this.grade || 'a').toLowerCase()}`;
    this.gradeStamp = new PIXI.Sprite(this.engine.getTexture(stampKey));
    this.gradeStamp.anchor.set(0.5, 0.5);
    this.counterLayer.addChild(this.gradeStamp);

    // Compact relic name plate under pedestal
    this.relicTitlePill = new PIXI.Container();
    this.relicTitleBg = new PIXI.Graphics();
    this.relicTitleTxt = this.engine.createLabel(
      'counter_relic_name',
      getRelicTitle(this.relic.key, getLang()),
      { fontSize: 14, fontWeight: '800', fill: THEME.textLight },
      210
    );
    this.relicTitleTxt.anchor.set(0.5);
    this.relicTitlePill.addChild(this.relicTitleBg, this.relicTitleTxt);
    this.counterLayer.addChild(this.relicTitlePill);

    // 5. Offer Plaque & Clean 2-Choice Controls
    this.offerPlaque = this.engine.createPricePlaque({
      id: 'counter_offer',
      label: t('counter.offer_label'),
      valueText: '$0',
      w: 168,
      h: 54,
      accent: 'emerald',
      valueFontSize: 25
    });
    this.uiLayer.addChild(this.offerPlaque);

    this.sellBtn = this.engine.createButton({
      id: 'btn_counter_sell',
      label: t('counter.sell_btn', { price: '$0' }),
      w: 190,
      h: 52,
      variant: 'emerald',
      fontSize: 18,
      isMain: true,
      audio: this.audio,
      onClick: () => this.sellNow()
    });
    this.uiLayer.addChild(this.sellBtn);

    this.haggleBtn = this.engine.createButton({
      id: 'btn_counter_haggle',
      label: t('counter.haggle_btn'),
      w: 158,
      h: 52,
      variant: 'brass',
      fontSize: 17,
      isMain: true,
      audio: this.audio,
      onClick: () => this.haggleNow()
    });
    this.uiLayer.addChild(this.haggleBtn);

    this.keepBtn = this.engine.createButton({
      id: 'btn_counter_enshrine',
      label: t('counter.keep_btn'),
      w: 124,
      h: 52,
      variant: 'slate',
      fontSize: 16,
      isMain: true,
      audio: this.audio,
      onClick: () => this.enshrineNow()
    });
    this.uiLayer.addChild(this.keepBtn);

    this.bluffBtn = this.engine.createButton({
      id: 'btn_counter_bluff',
      label: t('counter.bluff_btn'),
      w: 148,
      h: 44,
      variant: 'brass',
      fontSize: 14,
      isMain: false,
      audio: this.audio,
      onClick: () => this.bluffNow()
    });
    this.uiLayer.addChild(this.bluffBtn);

    this.switchBuyerBtn = this.engine.createButton({
      id: 'btn_counter_next_buyer',
      label: t('counter.next_buyer_btn'),
      w: 148,
      h: 44,
      variant: 'slate',
      fontSize: 14,
      isMain: false,
      audio: this.audio,
      onClick: () => this.switchBuyer()
    });
    this.uiLayer.addChild(this.switchBuyerBtn);

    if (!crazyBridge.adsDisabled) {
      this.adBoostBtn = this.engine.createButton({
        id: 'btn_counter_ad_boost',
        label: t('counter.ad_boost_btn'),
        w: 142,
        h: 48,
        variant: 'gold',
        fontSize: 15,
        isMain: true,
        audio: this.audio,
        onClick: () => this._requestAdOfferBoost()
      });
      this.uiLayer.addChild(this.adBoostBtn);
    }

    // Post-sale clean 2-button dock (ZERO ledger table!)
    this.nextBtn = this.engine.createButton({
      id: 'btn_counter_next',
      label: t('counter.next_btn'),
      w: 184,
      h: 52,
      variant: 'emerald',
      fontSize: 18,
      isMain: true,
      audio: this.audio,
      onClick: () => this._goNextLocker()
    });
    this.nextBtn.visible = false;
    this.uiLayer.addChild(this.nextBtn);

    this.upgradeGlowGfx = new PIXI.Graphics();
    this.upgradeGlowGfx.visible = false;
    this.uiLayer.addChild(this.upgradeGlowGfx);

    this.upgradeBtn = this.engine.createButton({
      id: 'btn_counter_upgrade',
      label: t('counter.upgrade_btn'),
      w: 156,
      h: 52,
      variant: 'brass',
      fontSize: 18,
      isMain: true,
      audio: this.audio,
      onClick: () => this._openUpgrades()
    });
    this.upgradeBtn.visible = false;
    this.uiLayer.addChild(this.upgradeBtn);

    // Celebratory SOLD! stamp
    this.soldStamp = new PIXI.Container();
    this.soldStamp.visible = false;
    const sBg = new PIXI.Graphics();
    this.soldStamp._bg = sBg;
    this.soldStamp.addChild(sBg);
    this.soldStampTxt = this.engine.createLabel(
      'counter_sold_tag',
      t('counter.sold_tag'),
      { fontSize: 28, fontWeight: '900', fill: THEME.goldText, serif: true },
      180
    );
    this.soldStampTxt.anchor.set(0.5);
    this.soldStamp.addChild(this.soldStampTxt);
    this.soldStamp.rotation = -0.12;
    this.fxLayer.addChild(this.soldStamp);

    // Initialize buyer & automatic value bubbles
    this.buyerAttemptIdx = 0;
    const initialBuyer = BUYER_PROFILES.find((b) => b.id === ep.buyerId) || BUYER_PROFILES[0];
    this._startBuyerVisit(initialBuyer, false);

    // Load all Counter textures asynchronously in case background preloader is still running
    this._ensureSceneTextures(token);

    this.audio?.startBgm?.('counter');
    this.resize(this.engine.getLayout());
  }

  _buildCollectionShelf() {
    const PIXI = this.engine.PIXI;
    this.shelfCont = new PIXI.Container();
    this.shelfCont.eventMode = 'static';
    this.shelfCont.cursor = 'pointer';
    let shelfPressed = false;
    this.shelfCont.on('pointerdown', (e) => {
      e?.stopPropagation?.();
      shelfPressed = true;
    });
    this.shelfCont.on('pointerup', (e) => {
      e?.stopPropagation?.();
      if (!shelfPressed) return;
      shelfPressed = false;
      this.audio?.playUiClick?.();
      this.hooks.openGalleryModal?.();
    });
    this.shelfCont.on('pointerupoutside', () => {
      shelfPressed = false;
    });
    this.engine.registerInteractive('btn_counter_shelf', this.shelfCont, {
      onClick: () => {
        this.audio?.playUiClick?.();
        this.hooks.openGalleryModal?.();
      },
      enabled: true,
      isMain: false
    });

    this.shelfBg = new PIXI.Graphics();
    this.shelfCont.addChild(this.shelfBg);

    const galCount = Math.max(getGalleryCount(), Object.keys(gameState.collection || {}).length);
    this.shelfLabel = this.engine.createLabel(
      'counter_shelf_hdr',
      `${t('counter.shelf_label')} ${galCount}/${getTotalRelicCount()}`,
      { fontSize: 13, fontWeight: '800', fill: THEME.goldText },
      150
    );
    this.shelfLabel.anchor.set(0.5, 0.5);
    this.shelfCont.addChild(this.shelfLabel);

    const dist = V4_DISTRICTS[this.relic.districtIdx] || V4_DISTRICTS[0];
    this.shelfSlots = dist.relicKeys.map((key) => {
      const slot = new PIXI.Container();
      const frame = new PIXI.Graphics();
      const spr = new PIXI.Sprite(this.engine.getTexture(`relic_${key}`));
      spr.anchor.set(0.5);
      const badge = new PIXI.Graphics();
      slot.addChild(frame, spr, badge);
      slot._key = key;
      slot._frame = frame;
      slot._spr = spr;
      slot._badge = badge;
      this.shelfCont.addChild(slot);
      return slot;
    });

    this.shelfLayer.addChild(this.shelfCont);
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
      'scene_counter',
      'prop_pedestal',
      'prop_bill',
      'prop_coin',
      'fx_polish',
      this.relic.imageKey,
      `stamp_grade_${String(this.grade || 'a').toLowerCase()}`
    ];
    for (const bp of BUYER_PROFILES) {
      keys.push(bp.sprites.neutral, bp.sprites.happy, bp.sprites.annoyed);
    }
    const dist = V4_DISTRICTS[this.relic.districtIdx] || V4_DISTRICTS[0];
    for (const rk of dist.relicKeys) {
      keys.push(`relic_${rk}`);
    }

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

    setTex(this.bgSprite, 'scene_counter');
    setTex(this.pedestalSprite, 'prop_pedestal');
    setTex(this.relicSprite, this.relic.imageKey);
    setTex(this.gradeStamp, `stamp_grade_${String(this.grade || 'a').toLowerCase()}`);

    const bKey = this.buyerProfile.sprites[this.buyerMood] || this.buyerProfile.sprites.neutral;
    setTex(this.buyerSprite, bKey);

    for (const slot of this.shelfSlots) {
      setTex(slot._spr, `relic_${slot._key}`);
    }
  }

  _buildAutoPerks() {
    const g = this.grade;
    const list = g === 'S'
      ? [
          { key: 'counter.perk.shiny', icon: 'sparkle', bonusPct: 0.08 },
          { key: 'counter.perk.mint', icon: 'diamond', bonusPct: 0.09 },
          { key: 'counter.perk.rare', icon: 'star', bonusPct: 0.08 }
        ]
      : (g === 'A'
          ? [
              { key: 'counter.perk.shiny', icon: 'sparkle', bonusPct: 0.08 },
              { key: 'counter.perk.works', icon: 'check', bonusPct: 0.07 }
            ]
          : (g === 'B'
              ? [
                  { key: 'counter.perk.clean', icon: 'sparkle', bonusPct: 0.06 },
                  { key: 'counter.perk.works', icon: 'check', bonusPct: 0.05 }
                ]
              : [{ key: 'counter.perk.clean', icon: 'sparkle', bonusPct: 0.05 }]));

    const ep = gameState.episode;
    if (ep?.outcome === 'authentic' && ep?.inspected) {
      const hasSpecialAffix = Boolean(ep.provenanceId && ep.provenanceId !== 'standard_issue');
      list.push({ key: 'counter.perk.provenance', icon: 'diamond', bonusPct: hasSpecialAffix ? 0.12 : 0.06 });
    }
    if (ep?.cacheFound) {
      list.push({ key: 'counter.perk.cache', icon: 'star', bonusPct: 0.08 });
    }
    return list;
  }

  _clearPerkNodes() {
    for (const pn of this.perkNodes) {
      this.engine.unregisterText(pn._txtId);
      if (pn.parent) pn.parent.removeChild(pn);
      try { pn.destroy({ children: true }); } catch (_) {}
    }
    this.perkNodes = [];
  }

  _startBuyerVisit(profile, isFallback = false, carryPatience = null) {
    this._clearPerkNodes();
    this.buyerProfile = profile;
    this.buyerMood = 'neutral';
    this.buyerSlide = 0;
    this.buyerJoyTimer = 0;
    this.buyerRecoilTimer = 0;
    this.adBoostUsed = false;

    const ep = gameState.episode;
    const isFirstSale = ep.isStarter || gameState.episodesCompleted === 0;

    // Patience from upgrade (3..5 pips); preserve worn patience across manual switches to prevent infinite bluff resets
    const patLv = Math.max(3, Math.min(5, Math.round(getUpgradeEffect('patience') || 3)));
    this.maxPatience = patLv;
    this.patience = Number.isFinite(carryPatience)
      ? Math.max(2, Math.min(patLv, Math.round(carryPatience)))
      : patLv;

    // Compute fair & exciting offer curve (or honest replica curve if stamped replica)
    if (ep) ep.buyerId = profile.id;
    let appraised = computeAppraisedValue(this.relic.key, this.grade, 1.0, ep.playerStamp || 'genuine', ep);
    let bias = isFirstSale ? Math.max(1.16, profile.offerBias + 0.12) : profile.offerBias;
    let provFactor = 1.0;
    if (ep.playerStamp === 'replica') {
      const repBase = getReplicaBaseValue(this.relic.key);
      const repMultMap = { marcus: 1.22, arthur: 0.92, victoria: 0.72, helena: 0.65 };
      appraised = roundToFive(repBase * (repMultMap[profile.id] || 0.85));
      bias = 1.0;
    } else if (ep.outcome === 'authentic' && ep.inspected && ep.provenanceId) {
      const aff = PROVENANCE_AFFIXES[ep.provenanceId];
      if (aff?.id === 'grey_provenance') {
        provFactor = profile.id === 'helena' ? 0.82 : (profile.id === 'marcus' ? 1.42 : 1.0);
      } else if (aff?.buyerBias === profile.id) {
        provFactor = 1.14;
      }
    }
    const fallbackMult = isFallback ? 0.82 : 1.0;
    const syn = getShowcaseSynergy();
    this.openingOffer = roundToFive(appraised * bias * provFactor * fallbackMult * (syn.priceMult || 1));

    this.perks = this._buildAutoPerks();
    const totalPerkPct = this.perks.reduce((acc, p) => acc + p.bonusPct, 0);
    this.baseBeforePerks = roundToFive(this.openingOffer / (1 + totalPerkPct));
    this.currentOffer = this.baseBeforePerks;
    this.displayOffer = this.baseBeforePerks;

    const capBonus = getPatienceCapBonus();
    const capMult = (isFirstSale ? Math.max(1.30, profile.capMult + 0.08) : profile.capMult) + capBonus;
    this.buyerCap = roundToFive(this.openingOffer * capMult);

    this.perksShown = 0;
    this.perkTimer = 0;
    this.phase = 'enter';
    this.phaseTime = 0;
    this._saleOutcome = 'none';

    this.sellBtn.visible = true;
    this.haggleBtn.visible = true;
    if (this.keepBtn) this.keepBtn.visible = true;
    if (this.bluffBtn) this.bluffBtn.visible = true;
    if (this.switchBuyerBtn) this.switchBuyerBtn.visible = true;
    const switchesLeft = Math.max(0, 2 - (ep?.buyerSwitches || 0));
    this.sellBtn.setEnabled(false);
    this.haggleBtn.setEnabled(false);
    this.keepBtn?.setEnabled?.(false);
    this.bluffBtn?.setEnabled?.(false);
    this.switchBuyerBtn?.setVariant?.(switchesLeft > 0 ? 'slate' : 'ghost');
    this.switchBuyerBtn?.setEnabled?.(switchesLeft > 0);
    if (this.adBoostBtn && !crazyBridge.adsDisabled) {
      this.adBoostBtn.visible = true;
      this.adBoostBtn.setEnabled(false);
    }
    this.nextBtn.visible = false;
    this.upgradeBtn.visible = false;
    this.upgradeGlowGfx.visible = false;
    this.soldStamp.visible = false;

    this._setBuyerMood('neutral');
    this._rebuildPatiencePips();
    this._layoutBuyerTag();
    this._syncOfferLabels();

    this.audio?.playDoorBell?.();
    this.resize(this.engine.getLayout());
  }

  _setBuyerMood(mood) {
    this.buyerMood = mood;
    const key = this.buyerProfile.sprites[mood] || this.buyerProfile.sprites.neutral;
    const tex = this.engine.getTexture(key);
    if (tex && tex !== this.engine.PIXI.Texture.EMPTY) {
      this.buyerSprite.texture = tex;
      this._fitSpriteToHeight(this.buyerSprite, this._base.buyerH);
    }
  }

  _rebuildPatiencePips() {
    const PIXI = this.engine.PIXI;
    while (this.patienceCont.children.length > 0) {
      const c = this.patienceCont.removeChildAt(0);
      try { c.destroy({ children: true }); } catch (_) {}
    }
    this.patiencePips = [];

    const spacing = 24;
    const totalW = (this.maxPatience - 1) * spacing;
    for (let i = 0; i < this.maxPatience; i++) {
      const g = new PIXI.Graphics();
      g.position.set(-totalW * 0.5 + i * spacing, 0);
      this.patienceCont.addChild(g);
      this.patiencePips.push(g);
    }
    this._drawPatiencePips();
  }

  _drawPatiencePips() {
    for (let i = 0; i < this.patiencePips.length; i++) {
      const g = this.patiencePips[i];
      const filled = i < this.patience;
      g.clear();
      // Faceted ruby/emerald gem heart pip
      g.moveTo(0, -8).lineTo(7, -1).lineTo(0, 8).lineTo(-7, -1).closePath()
        .fill({ color: filled ? 0xe84855 : 0x2c1d15, alpha: filled ? 0.98 : 0.72 })
        .stroke({ color: filled ? THEME.brassBright : 0x6b4c33, width: 1.6, alpha: 0.95 });
      if (filled) {
        g.moveTo(-3, -2).lineTo(0, -5).lineTo(3, -2).lineTo(0, 0).closePath()
          .fill({ color: 0xffb3ba, alpha: 0.75 });
      }
    }
  }

  _shatterPip(pipIdx) {
    const PIXI = this.engine.PIXI;
    const pip = this.patiencePips[pipIdx];
    const gx = this.patienceCont.x + (pip ? pip.x : 0);
    const gy = this.patienceCont.y + (pip ? pip.y : 0);

    for (let i = 0; i < 7; i++) {
      const sh = new PIXI.Graphics();
      sh.poly([-4, -2, 3, -4, 4, 3, -2, 4]).fill({ color: 0xef5350, alpha: 0.95 });
      sh.position.set(gx, gy);
      this.fxLayer.addChild(sh);
      const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const spd = 65 + Math.random() * 90;
      this.shards.push({
        node: sh,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        rotSpd: (Math.random() - 0.5) * 14,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.2
      });
    }
  }

  _spawnNextPerkBubble() {
    const idx = this.perksShown;
    const perk = this.perks[idx];
    if (!perk) return;

    const PIXI = this.engine.PIXI;
    const node = new PIXI.Container();
    const bg = new PIXI.Graphics();
    const icon = new PIXI.Graphics();
    const txtId = `counter_perk_${idx}`;
    const txt = this.engine.createLabel(
      txtId,
      t(perk.key),
      { fontSize: 13, fontWeight: '800', fill: THEME.inkDark, dropShadow: false },
      76
    );
    txt.anchor.set(0, 0.5);

    node.addChild(bg, icon, txt);
    node._bg = bg;
    node._icon = icon;
    node._txt = txt;
    node._txtId = txtId;
    node._perk = perk;
    node._pop = 0.01;
    node.scale.set(0.2);

    this._redrawPerkNode(node);
    this.uiLayer.addChild(node);
    this.perkNodes.push(node);

    this.perksShown += 1;

    // Bump offer price cleanly toward openingOffer
    if (this.perksShown >= this.perks.length) {
      this.currentOffer = this.openingOffer;
    } else {
      const ratio = this.perksShown / this.perks.length;
      this.currentOffer = roundToFive(this.baseBeforePerks + (this.openingOffer - this.baseBeforePerks) * ratio);
    }

    this._layoutPerkNodes();
    this.offerPlaque?.bounce?.(1.09, 0.24);
    this.audio?.playQuarterDing?.(this.perksShown);
    this._syncOfferLabels();
  }

  _redrawPerkNode(node) {
    const txt = node._txt;
    txt.text = t(node._perk.key);
    this.engine.fitTextToWidth(txt, 74, 12);

    const iconW = 16;
    const padX = 10;
    const bw = Math.max(66, Math.ceil(padX + iconW + 6 + txt.width + padX));
    const bh = 30;
    const hw = bw * 0.5;
    const hh = bh * 0.5;

    const bg = node._bg;
    bg.clear();
    bg.roundRect(-hw, -hh + 2, bw, bh, 15).fill({ color: 0x090502, alpha: 0.32 });
    bg.roundRect(-hw, -hh, bw, bh, 15)
      .fill({ color: THEME.cream, alpha: 0.98 })
      .stroke({ color: THEME.brass, width: 2, alpha: 0.98 });

    const ic = node._icon;
    ic.clear();
    const ix = -hw + padX + 6;
    const kind = node._perk.icon;
    if (kind === 'diamond') {
      ic.moveTo(ix, -6).lineTo(ix + 6, 0).lineTo(ix, 6).lineTo(ix - 6, 0).closePath()
        .fill({ color: 0x2eb67d });
    } else if (kind === 'star') {
      ic.star(ix, 0, 5, 6.5, 3).fill({ color: 0xd99026 });
    } else if (kind === 'check') {
      ic.circle(ix, 0, 6).fill({ color: THEME.emerald });
      ic.moveTo(ix - 3, 0).lineTo(ix - 0.5, 2.5).lineTo(ix + 3.5, -2.5)
        .stroke({ color: 0xffffff, width: 1.8, cap: 'round', join: 'round' });
    } else {
      // 4-point sparkle
      ic.moveTo(ix, -6.5).lineTo(ix + 2, -2).lineTo(ix + 6.5, 0).lineTo(ix + 2, 2)
        .lineTo(ix, 6.5).lineTo(ix - 2, 2).lineTo(ix - 6.5, 0).lineTo(ix - 2, -2).closePath()
        .fill({ color: 0xe6a122 });
    }

    txt.position.set(ix + 10, 0);
    node._bw = bw;
  }

  _layoutPerkNodes() {
    if (this.perkNodes.length === 0) return;
    const { w, portrait, landscapeMobile, safeTop } = this.layout;

    if (portrait) {
      // On portrait (360x640, 390x844), stack neatly on right side below Collection Shelf & above Offer Plaque!
      const colX = w * 0.74;
      const topY = Math.max(this._shelfBottomY + 20, safeTop + 170);
      const stepY = 34;
      for (let i = 0; i < this.perkNodes.length; i++) {
        const pn = this.perkNodes[i];
        const halfW = (pn._bw || 74) * 0.5;
        const cx = clamp(colX, halfW + 10, w - halfW - 10);
        pn.position.set(cx, topY + i * stepY);
      }
      return;
    }

    if (landscapeMobile) {
      // On short landscape mobile (844x390), stack cleanly to the left of the buyer, clear of top bar & Toast!
      const colX = Math.max(76, this._base.buyerX - this._base.buyerH * 0.68);
      const topY = Math.max(safeTop + 56, this._base.horizonY - 96);
      const stepY = 34;
      for (let i = 0; i < this.perkNodes.length; i++) {
        const pn = this.perkNodes[i];
        pn.position.set(colX, topY + i * stepY);
      }
      return;
    }

    // Standard landscape: stack Value Bubbles neatly beside the buyer's right shoulder/head
    // (between buyer & Collection Shelf) so Patience pips stay 100% clear above the buyer's head!
    const maxBubbleW = Math.max(76, ...this.perkNodes.map((pn) => pn._bw || 76));
    const shelfLimitX = (this._shelfLeftX || w - 16) - 14 - maxBubbleW * 0.5;
    const desiredX = this._base.buyerX + this._base.buyerH * 0.42 + maxBubbleW * 0.5 + 14;
    const colX = clamp(desiredX, this._base.buyerX + 112, Math.max(this._base.buyerX + 112, shelfLimitX));
    const stepY = 36;
    const stackH = (this.perkNodes.length - 1) * stepY;
    const centerY = clamp(
      this._base.buyerY - this._base.buyerH * 0.62,
      safeTop + 72 + stackH * 0.5,
      this._base.horizonY - 26 - stackH * 0.5
    );

    for (let i = 0; i < this.perkNodes.length; i++) {
      const pn = this.perkNodes[i];
      pn.position.set(colX, centerY - stackH * 0.5 + i * stepY);
    }
  }

  _syncOfferLabels() {
    if (this.offerPlaque) {
      this.offerPlaque.setLabel(t('counter.offer_label'));
      this.offerPlaque.setValue(formatMoney(Math.round(this.displayOffer)), THEME.goldText);
    }
    if (this.sellBtn) {
      this.sellBtn.setLabel(t('counter.sell_btn', { price: formatMoney(this.currentOffer) }));
    }
    if (this.haggleBtn) {
      this.haggleBtn.setLabel(t('counter.haggle_btn'));
    }
    if (this.keepBtn) {
      this.keepBtn.setLabel(t('counter.keep_btn'));
    }
    if (this.bluffBtn) {
      this.bluffBtn.setLabel(t('counter.bluff_btn'));
    }
    if (this.switchBuyerBtn) {
      this.switchBuyerBtn.setLabel(t('counter.next_buyer_btn'));
    }
  }

  _getEffectiveDetectChance(prof = this.buyerProfile) {
    const base = prof?.detectChance ?? 0.54;
    const gradeBonus = this.grade === 'S' ? 0.10 : (this.grade === 'A' ? 0.04 : 0);
    const syndBonus = (gameState.syndicatePts || 0) >= 50 ? 0.04 : 0;
    return clamp(base - gradeBonus - syndBonus, 0.15, 0.95);
  }

  _layoutBuyerTag() {
    if (!this.buyerTagCont || !this.buyerNameTxt || !this.buyerNameBg) return;
    const lang = getLang();
    const prof = this.buyerProfile || BUYER_PROFILES[0];
    const bName = prof.name?.[lang] || prof.name?.en || 'Buyer';
    const eyeTxt = prof.eyeTagKey ? t(prof.eyeTagKey) : '';
    const pct = Math.round(this._getEffectiveDetectChance(prof) * 100);
    this.buyerNameTxt.text = eyeTxt ? `${bName} · ${eyeTxt} ${pct}%` : `${bName} ${pct}%`;
    const maxW = Math.min(200, this.layout.w * 0.52);
    this.engine.fitTextToWidth(this.buyerNameTxt, maxW - 18, 9);
    const bw = Math.max(96, Math.ceil(this.buyerNameTxt.width + 20));
    const bh = 24;
    const ep = gameState.episode;
    const scamRisk = Boolean(ep?.inspected && ep?.outcome === 'counterfeit' && (ep?.playerStamp || 'genuine') === 'genuine');
    this.buyerNameBg.clear();
    this.buyerNameBg.roundRect(-bw * 0.5, -bh * 0.5 + 2, bw, bh, 12).fill({ color: 0x090502, alpha: 0.4 });
    this.buyerNameBg.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 12)
      .fill({ color: THEME.walnutDark, alpha: 0.90 })
      .stroke({ color: scamRisk ? 0xd946ef : THEME.brass, width: scamRisk ? 1.8 : 1.4, alpha: 0.95 });
  }

  switchBuyer() {
    if (this.phase !== 'enter' && this.phase !== 'perks' && this.phase !== 'negotiate') return false;
    const ep = gameState.episode;
    const used = ep?.buyerSwitches || 0;
    if (used >= 2) {
      this._notifyToast(t('toast.no_more_buyers'), 'warn');
      this.switchBuyerBtn?.setVariant?.('ghost');
      this.switchBuyerBtn?.setEnabled?.(false);
      return false;
    }
    if (ep) ep.buyerSwitches = used + 1;
    const carryPat = this.patience < this.maxPatience ? Math.max(2, this.patience) : null;
    const curIdx = BUYER_PROFILES.findIndex((p) => p.id === this.buyerProfile.id);
    const next = BUYER_PROFILES[(curIdx + 1) % BUYER_PROFILES.length];
    this._startBuyerVisit(next, false, carryPat);
    const name = next.name?.[getLang()] || next.name?.en;
    this._notifyToast(t('toast.buyer_switched', { name }), 'info');
    saveStateNow();
    return true;
  }

  bluffNow() {
    if (this.phase !== 'negotiate') return false;
    const askDelta = Math.max(20, roundToFive(this.currentOffer * 0.26));
    const asked = this.currentOffer + askDelta;
    const gullibleMult = this._getEffectiveDetectChance(this.buyerProfile) <= 0.55 ? 1.08 : 1.0;
    const effCap = Math.round(this.buyerCap * gullibleMult);

    if (asked <= effCap) {
      this.currentOffer = asked;
      this._setBuyerMood('happy');
      this.buyerJoyTimer = 0.6;
      this.offerPlaque?.bounce?.(1.14, 0.25);
      this.audio?.playBuyerReaction?.(true);
      addAlignmentPoints('syndicate', 6);
      this._notifyToast(t('toast.bluff_win'), 'success');
      this._syncOfferLabels();
      saveStateNow();
      return true;
    }

    this._setBuyerMood('annoyed');
    this.buyerRecoilTimer = 0.45;
    const prevP = this.patience;
    this.patience = Math.max(0, this.patience - 2);
    for (let p = prevP - 1; p >= this.patience; p--) {
      this._shatterPip(p);
    }
    this._drawPatiencePips();
    this.audio?.playBuyerReaction?.(false);
    this.engine.addShake(0.28);
    this._notifyToast(t('toast.bluff_fail'), 'warn');

    if (this.patience <= 0) {
      this.phase = 'buyer_exit';
      this.phaseTime = 0;
      this.sellBtn.setEnabled(false);
      this.haggleBtn.setEnabled(false);
      this.keepBtn?.setEnabled?.(false);
      this.bluffBtn?.setEnabled?.(false);
      this.switchBuyerBtn?.setEnabled?.(false);
      if (this.adBoostBtn) this.adBoostBtn.setEnabled(false);
      this._notifyToast(t('toast.buyer_left'), 'info');
    }
    return false;
  }

  haggleNow() {
    if (this.phase !== 'negotiate') return false;

    const askDelta = Math.max(10, roundToFive(this.currentOffer * 0.12));
    const asked = this.currentOffer + askDelta;

    if (asked <= this.buyerCap) {
      // Haggle accepted!
      this.currentOffer = asked;
      this._setBuyerMood('happy');
      this.buyerJoyTimer = 0.55;
      this.offerPlaque?.bounce?.(1.12, 0.25);
      this.audio?.playBuyerReaction?.(true);
      this._syncOfferLabels();
      return true;
    }

    // Haggle rejected -> annoyed + recoil + shatter 1 patience pip
    this._setBuyerMood('annoyed');
    this.buyerRecoilTimer = 0.42;
    this.patience = Math.max(0, this.patience - 1);
    this._shatterPip(this.patience);
    this._drawPatiencePips();
    this.audio?.playBuyerReaction?.(false);
    this.engine.addShake(0.18);

    if (this.patience <= 0) {
      // Buyer leaves, fallback buyer enters with a lower offer
      this.phase = 'buyer_exit';
      this.phaseTime = 0;
      this.sellBtn.setEnabled(false);
      this.haggleBtn.setEnabled(false);
      this.keepBtn?.setEnabled?.(false);
      this.bluffBtn?.setEnabled?.(false);
      this.switchBuyerBtn?.setEnabled?.(false);
      if (this.adBoostBtn) this.adBoostBtn.setEnabled(false);
      this._notifyToast(t('toast.buyer_left'), 'info');
    }
    return false;
  }

  _requestAdOfferBoost() {
    if (crazyBridge.adsDisabled || this.adBoostUsed || this.phase !== 'negotiate') return;
    crazyBridge.requestRewardedAd({
      onFinished: () => {
        if (!this.mounted || this.phase !== 'negotiate') return;
        this.adBoostUsed = true;
        this.currentOffer = roundToFive(this.currentOffer * 1.25);
        this.buyerCap = roundToFive(this.buyerCap * 1.25);
        this._setBuyerMood('happy');
        this.buyerJoyTimer = 0.6;
        this.offerPlaque?.bounce?.(1.14, 0.28);
        this.audio?.playBuyerReaction?.(true);
        if (this.adBoostBtn) {
          this.adBoostBtn.visible = false;
        }
        this._syncOfferLabels();
        this.resize(this.engine.getLayout());
      }
    });
  }

  sellNow(opts = {}) {
    if (this.phase !== 'negotiate' && this.phase !== 'perks') return false;

    // If player taps Sell while perks are still popping, finish perks cleanly
    if (this.phase === 'perks') {
      this.currentOffer = this.openingOffer;
      this.displayOffer = this.openingOffer;
    }

    const finalPrice = Math.round(this.currentOffer);
    const ep = gameState.episode;
    const isCounterfeit = ep.outcome === 'counterfeit';
    const isGenuineStamp = (ep.playerStamp || 'genuine') === 'genuine';
    const isReplicaStamp = ep.playerStamp === 'replica';

    this.phase = 'sold';
    this.phaseTime = 0;
    this._keptInGallery = false;

    if (isCounterfeit && isGenuineStamp) {
      const detectProb = this._getEffectiveDetectChance(this.buyerProfile);
      const caught = typeof opts.forceCaught === 'boolean' ? opts.forceCaught : (Math.random() < detectProb);
      if (caught) {
        const fineBase = Math.max(ep.purchasePrice || 0, this.relic.startBid || 180);
        const fine = Math.max(80, roundToFive(fineBase * 0.45));
        const deducted = Math.min(gameState.cash, fine);
        ep.soldPrice = 0;
        gameState.cash = Math.max(0, Math.round(gameState.cash - deducted));
        addReputationXp(-30);
        addAlignmentPoints('syndicate', 12);
        recordTrickStat('scamsCaught');
        this._saleOutcome = 'busted';
        this._setBuyerMood('annoyed');
        this.buyerRecoilTimer = 0.55;
        this.audio?.playScratchGrit?.();
        this.engine.addShake(0.45);
        this._notifyCashChange(-deducted);
        this._notifyToast(t('toast.scam_caught', { fine: formatMoney(fine) }), 'warn');
      } else {
        ep.soldPrice = finalPrice;
        gameState.cash = Math.round(gameState.cash + finalPrice);
        addReputationXp(35 + (this.grade === 'S' ? 20 : (this.grade === 'A' ? 10 : 0)));
        addAlignmentPoints('syndicate', 18);
        recordTrickStat('scamsWon');
        crazyBridge.happytime();
        this._saleOutcome = 'scammed';
        this._setBuyerMood('happy');
        this.buyerJoyTimer = 0.85;
        this.audio?.playFanfare?.();
        this.audio?.playCashRegister?.();
        this._notifyCashChange(finalPrice);
        this._spawnFlyingCashBurst();
        this._notifyToast(t('toast.scam_win', { cash: formatMoney(finalPrice) }), 'success');
      }
    } else if (isCounterfeit && isReplicaStamp) {
      ep.soldPrice = finalPrice;
      gameState.cash = Math.round(gameState.cash + finalPrice);
      addReputationXp(55);
      addAlignmentPoints('orthodox', 20);
      recordTrickStat('honestReplicas');
      this._saleOutcome = 'honest_replica';
      this._setBuyerMood('happy');
      this.buyerJoyTimer = 0.7;
      this.audio?.playCashRegister?.();
      this._notifyCashChange(finalPrice);
      this._spawnFlyingCashBurst();
      this._notifyToast(t('toast.honest_replica'), 'success');
    } else {
      ep.soldPrice = finalPrice;
      gameState.cash = Math.round(gameState.cash + finalPrice);
      addReputationXp(25 + (this.grade === 'S' ? 20 : (this.grade === 'A' ? 10 : 0)));
      addAlignmentPoints('orthodox', 10);
      if (this.grade === 'S' || ep.isStarter || finalPrice >= 900) {
        crazyBridge.happytime();
      }
      this._saleOutcome = 'sold';
      this._setBuyerMood('happy');
      this.buyerJoyTimer = 0.7;
      this.audio?.playCashRegister?.();
      this._notifyCashChange(finalPrice);
      this._spawnFlyingCashBurst();
    }

    gameState.episodesCompleted = (gameState.episodesCompleted || 0) + 1;
    gameState.tutorialDone = true;
    decayRivalGrudges();

    const commKinds = [];
    if (this._saleOutcome === 'scammed') commKinds.push('scam_win');
    else if (this._saleOutcome === 'honest_replica') commKinds.push('honest_replica');
    else if (this._saleOutcome === 'sold' && (ep.scratches || 0) === 0 && (this.grade === 'S' || this.grade === 'A')) {
      commKinds.push('zero_scratch');
    }
    for (const ck of commKinds) {
      const done = evaluateCommissions({ kind: ck, ep });
      for (const ct of done) {
        this._notifyCashChange(ct.rewardCash);
        this._notifyToast(t('toast.contract_done', { cash: formatMoney(ct.rewardCash) }), 'success');
      }
    }

    const inc = collectGalleryRoundIncome();
    if (inc.royalty > 0) {
      this._notifyCashChange(inc.royalty);
      if (this._saleOutcome === 'sold') {
        this._notifyToast(t('toast.royalty_paid', { cash: formatMoney(inc.royalty) }), 'success');
      }
    }

    saveStateNow();
    crazyBridge.notifyEpisodeCompleted();

    this._redrawSoldStamp();
    this.soldStamp.visible = true;
    this.soldPopTimer = 0.01;

    this.sellBtn.visible = false;
    this.haggleBtn.visible = false;
    if (this.keepBtn) this.keepBtn.visible = false;
    if (this.bluffBtn) this.bluffBtn.visible = false;
    if (this.switchBuyerBtn) this.switchBuyerBtn.visible = false;
    if (this.adBoostBtn) this.adBoostBtn.visible = false;
    this.nextBtn.visible = true;
    this.upgradeBtn.visible = true;
    this.refreshUpgradeCue();
    this.resize(this.engine.getLayout());
    return true;
  }

  enshrineNow() {
    if (this.phase !== 'negotiate' && this.phase !== 'perks') return false;

    const ep = gameState.episode;
    if (ep.playerStamp === 'replica') {
      this.audio?.playScratchGrit?.();
      this._notifyToast(t('toast.keep_replica_blocked'), 'warn');
      return false;
    }
    if (ep.outcome === 'counterfeit') {
      this._setBuyerMood('annoyed');
      this.audio?.playScratchGrit?.();
      this.engine.addShake(0.25);
      this.keepBtn?.setEnabled?.(false);
      this._notifyToast(t('toast.keep_fake_rejected'), 'warn');
      return false;
    }

    if (this.phase === 'perks') {
      this.currentOffer = this.openingOffer;
      this.displayOffer = this.openingOffer;
    }

    enshrineRelic(ep.relicKey, this.grade, this.currentOffer);
    ep.soldPrice = 0;
    gameState.episodesCompleted = (gameState.episodesCompleted || 0) + 1;
    gameState.tutorialDone = true;
    addAlignmentPoints('orthodox', 15);
    decayRivalGrudges();
    const doneGal = evaluateCommissions({ kind: 'gallery_enshrine', ep });
    for (const ct of doneGal) {
      this._notifyCashChange(ct.rewardCash);
      this._notifyToast(t('toast.contract_done', { cash: formatMoney(ct.rewardCash) }), 'success');
    }
    saveStateNow();

    crazyBridge.notifyEpisodeCompleted();
    crazyBridge.happytime();

    this.phase = 'sold';
    this.phaseTime = 0;
    this._keptInGallery = true;
    this._saleOutcome = 'kept';
    this._setBuyerMood('neutral');
    this.audio?.playFanfare?.();
    this._notifyToast(t('toast.enshrined'), 'success');

    const inc = collectGalleryRoundIncome();
    if (inc.royalty > 0) {
      this._notifyCashChange(inc.royalty);
    }

    this._redrawSoldStamp();
    this.soldStamp.visible = true;
    this.soldPopTimer = 0.01;

    this.sellBtn.visible = false;
    this.haggleBtn.visible = false;
    if (this.keepBtn) this.keepBtn.visible = false;
    if (this.bluffBtn) this.bluffBtn.visible = false;
    if (this.switchBuyerBtn) this.switchBuyerBtn.visible = false;
    if (this.adBoostBtn) this.adBoostBtn.visible = false;
    this.nextBtn.visible = true;
    this.upgradeBtn.visible = true;
    this.refreshUpgradeCue();
    this.resize(this.engine.getLayout());
    return true;
  }

  _spawnFlyingCashBurst() {
    const PIXI = this.engine.PIXI;
    const target = this._getWalletPoint();
    const startX = this._base.pedestalX;
    const startY = this._base.relicY;

    const billTex = this.engine.getTexture('prop_bill');
    const coinTex = this.engine.getTexture('prop_coin');
    const total = 18;

    for (let i = 0; i < total; i++) {
      const isBill = i < 8;
      const tex = isBill ? billTex : coinTex;
      let spr;
      if (tex && tex !== PIXI.Texture.EMPTY) {
        spr = new PIXI.Sprite(tex);
        spr.anchor.set(0.5);
        const sz = isBill ? 44 : 26;
        const sc = sz / Math.max(1, Math.max(tex.width, tex.height));
        spr.scale.set(sc);
      } else {
        spr = new PIXI.Graphics();
        if (isBill) {
          spr.roundRect(-16, -9, 32, 18, 3).fill({ color: THEME.emeraldBright }).stroke({ color: THEME.goldText, width: 1.5 });
        } else {
          spr.circle(0, 0, 10).fill({ color: THEME.brassBright }).stroke({ color: THEME.brassDark, width: 1.5 });
        }
      }

      const sx = startX + (Math.random() - 0.5) * 90;
      const sy = startY + (Math.random() - 0.5) * 55;
      const ctrlX = (sx + target.x) * 0.5 + (Math.random() - 0.5) * 180;
      const ctrlY = Math.min(sy, target.y) - 60 - Math.random() * 110;

      spr.position.set(sx, sy);
      spr.visible = false;
      this.fxLayer.addChild(spr);

      this.flyingCash.push({
        node: spr,
        sx,
        sy,
        cx: ctrlX,
        cy: ctrlY,
        tx: target.x + (Math.random() - 0.5) * 26,
        ty: target.y + (Math.random() - 0.5) * 12,
        delay: i * 0.035,
        elapsed: 0,
        dur: 0.62 + Math.random() * 0.24,
        rotSpd: (Math.random() - 0.5) * 10,
        baseScale: spr.scale.x,
        ticked: false
      });
    }
  }

  _redrawSoldStamp() {
    if (!this.soldStamp || !this.soldStampTxt) return;
    let tagKey = 'counter.sold_tag';
    let fillCol = THEME.emerald;
    if (this._keptInGallery || this._saleOutcome === 'kept') {
      tagKey = 'counter.kept_tag';
    } else if (this._saleOutcome === 'scammed') {
      tagKey = 'counter.scammed_tag';
      fillCol = 0x7c3aed;
    } else if (this._saleOutcome === 'busted') {
      tagKey = 'counter.busted_tag';
      fillCol = THEME.crimson;
    } else if (this._saleOutcome === 'honest_replica') {
      tagKey = 'counter.replica_tag';
      fillCol = THEME.brass;
    }
    this.soldStampTxt.text = t(tagKey);
    this.engine.fitTextToWidth(this.soldStampTxt, 156, 16);
    const bw = Math.max(118, Math.ceil(this.soldStampTxt.width + 32));
    const bh = Math.max(44, Math.ceil(this.soldStampTxt.height + 16));
    const g = this.soldStamp._bg;
    g.clear();
    g.roundRect(-bw * 0.5, -bh * 0.5 + 3, bw, bh, 11).fill({ color: 0x090502, alpha: 0.45 });
    g.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 11)
      .fill({ color: fillCol, alpha: 0.96 })
      .stroke({ color: THEME.brassBright, width: 3, alpha: 1 });
  }

  refreshUpgradeCue() {
    if (!this.mounted || !this.upgradeBtn) return;
    const affordable = this.phase === 'sold' && canAffordAnyUpgrade();
    this.upgradeGlowGfx.visible = affordable;
    if (!affordable) {
      this.upgradeBtn.setBaseScale(1);
    }
  }

  refreshLocale() {
    this.refreshLanguage();
  }

  onUpgradesChanged() {
    this.refreshUpgradeCue();
    if (this.phase === 'negotiate' || this.phase === 'perks' || this.phase === 'enter') {
      const nextMax = Math.max(3, Math.min(5, Math.round(getUpgradeEffect('patience') || 3)));
      if (nextMax > this.maxPatience) {
        const gained = nextMax - this.maxPatience;
        this.maxPatience = nextMax;
        this.patience += gained;
        this._rebuildPatiencePips();
      }
    }
  }

  refreshLanguage() {
    if (!this.mounted) return;
    const lang = getLang();
    this.relicTitleTxt.text = getRelicTitle(this.relic.key, lang);
    this._layoutRelicTitlePill();

    const galCount = Math.max(getGalleryCount(), Object.keys(gameState.collection || {}).length);
    this.shelfLabel.text = `${t('counter.shelf_label')} ${galCount}/${getTotalRelicCount()}`;
    this._syncOfferLabels();
    this._layoutBuyerTag();
    this.adBoostBtn?.setLabel?.(t('counter.ad_boost_btn'));
    this.nextBtn?.setLabel?.(t('counter.next_btn'));
    this.upgradeBtn?.setLabel?.(t('counter.upgrade_btn'));
    this._redrawSoldStamp();

    for (const pn of this.perkNodes) {
      this._redrawPerkNode(pn);
    }
    this._layoutPerkNodes();
    this.resize(this.engine.getLayout());
  }

  _layoutRelicTitlePill() {
    if (!this.relicTitlePill) return;
    const maxW = Math.min(220, this.layout.w * 0.56);
    this.engine.fitTextToWidth(this.relicTitleTxt, maxW - 22, 13);
    const bw = Math.max(92, Math.ceil(this.relicTitleTxt.width + 24));
    const bh = 28;
    const g = this.relicTitleBg;
    g.clear();
    g.roundRect(-bw * 0.5, -bh * 0.5 + 2, bw, bh, 14).fill({ color: 0x090502, alpha: 0.4 });
    g.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 14)
      .fill({ color: THEME.walnutDark, alpha: 0.88 })
      .stroke({ color: THEME.brass, width: 1.5, alpha: 0.9 });
  }

  _layoutCollectionShelf(layout) {
    const { w, h, portrait, landscapeMobile, safeTop } = layout;

    // Neat wooden shelf nested on right parlor wall (6 relics of active district, tap to open Gallery)
    const cols = 3;
    const rows = 2;
    const cell = portrait
      ? (w <= 365 ? 26 : 30)
      : (landscapeMobile ? 28 : Math.min(44, Math.floor(w * 0.034)));
    const padX = 8;
    const gap = portrait ? 4 : 6;
    const hdrH = 20;
    const sw = padX * 2 + cols * cell + (cols - 1) * gap;
    const sh = hdrH + 8 + rows * cell + (rows - 1) * gap + 8;

    const sx = w - sw - (portrait ? 8 : 14);
    const sy = safeTop + (portrait ? 6 : 8);
    this._shelfLeftX = sx;
    this._shelfBottomY = sy + sh;

    this.shelfCont.position.set(sx, sy);
    this.shelfCont.hitArea = new this.engine.PIXI.Rectangle(0, 0, sw, sh);
    const g = this.shelfBg;
    g.clear();
    // Warm crafted mahogany shelf frame matching the sunlit parlor wood
    g.roundRect(0, 3, sw, sh, 10).fill({ color: 0x090502, alpha: 0.32 });
    g.roundRect(0, 0, sw, sh, 10)
      .fill({ color: 0x2c1b11, alpha: 0.82 })
      .stroke({ color: THEME.brass, width: 1.8, alpha: 0.88 });

    // Subtle wooden shelf planks under each row
    for (let r = 0; r < rows; r++) {
      const plankY = hdrH + 6 + (r + 1) * cell + r * gap + 1;
      g.rect(5, plankY, sw - 10, 3).fill({ color: 0x6b4528, alpha: 0.85 });
    }

    const shelfCount = Math.max(getGalleryCount(), Object.keys(gameState.collection || {}).length);
    this.shelfLabel.text = `${t('counter.shelf_label')} ${shelfCount}/${getTotalRelicCount()}`;
    this.engine.fitTextToWidth(this.shelfLabel, sw - 14, 11);
    this.shelfLabel.position.set(sw * 0.5, 12);

    for (let i = 0; i < this.shelfSlots.length; i++) {
      const slot = this.shelfSlots[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = padX + col * (cell + gap) + cell * 0.5;
      const cy = hdrH + 6 + row * (cell + gap) + cell * 0.5;
      slot.position.set(cx, cy);

      const galEntry = gameState.gallery?.[slot._key] || null;
      const grade = galEntry?.grade || gameState.collection?.[slot._key] || null;
      const owned = Boolean(galEntry || grade === 'S' || grade === 'A');

      slot._frame.clear();
      slot._frame.roundRect(-cell * 0.48, -cell * 0.48, cell * 0.96, cell * 0.96, 6)
        .fill({ color: owned ? 0x3f2a1a : 0x1b110b, alpha: owned ? 0.85 : 0.55 })
        .stroke({
          color: grade === 'S' ? THEME.brassBright : (owned ? THEME.brass : 0x4a3222),
          width: owned ? 1.4 : 1,
          alpha: owned ? 0.95 : 0.45
        });

      const spr = slot._spr;
      if (spr.texture && spr.texture.width > 0) {
        const fit = (cell - 6) / Math.max(spr.texture.width, spr.texture.height);
        spr.scale.set(fit);
      }
      spr.tint = owned ? 0xffffff : 0x261a12;
      spr.alpha = owned ? 1.0 : 0.36;

      slot._badge.clear();
      if (owned) {
        const dotColor = grade === 'S' ? THEME.brassBright : 0xd0d8e0;
        slot._badge.circle(cell * 0.32, -cell * 0.32, 3.2)
          .fill({ color: dotColor })
          .stroke({ color: 0x24160d, width: 1 });
      }
    }
  }

  resize(layout) {
    if (!this.mounted || !layout) return;
    this.layout = layout;
    const { w, h, portrait, landscapeMobile, safeTop, safeBottom } = layout;

    // 1. Unmodified sunlit parlor backdrop with subtle parallax bleed
    this.engine.fitBackgroundSprite(this.bgSprite, w, h, 1.05);

    // Compute exact mahogany counter horizon line directly from bgSprite transform!
    let horizonY = h * 0.535;
    if (this.bgSprite.texture && this.bgSprite.texture.height > 0) {
      horizonY = this.bgSprite.y + (0.535 - 0.5) * this.bgSprite.texture.height * this.bgSprite.scale.y;
    }
    horizonY = clamp(horizonY, h * 0.44, h * 0.57);
    this._base.horizonY = horizonY;

    // 2. Right-side integrated Collection Shelf
    this._layoutCollectionShelf(layout);

    // 3. Half-body cutout Buyer standing BEHIND counter edge (NO picture frame!)
    const buyerH = portrait
      ? Math.min(210, horizonY - safeTop - 42)
      : (landscapeMobile ? Math.min(156, horizonY - safeTop - 16) : Math.min(276, horizonY - safeTop - 42));
    this._base.buyerH = Math.max(110, buyerH);
    this._base.buyerX = portrait ? w * 0.34 : w * 0.52;
    this._base.buyerY = horizonY + 12;

    this._fitSpriteToHeight(this.buyerSprite, this._base.buyerH);
    this.buyerMask.clear();
    this.buyerMask.rect(0, 0, w, horizonY + 4).fill({ color: 0xffffff, alpha: 1 });

    // Patience pips cleanly centered ABOVE buyer's head with clear headroom above hair
    const pipY = Math.max(safeTop + 18, this._base.buyerY - this._base.buyerH - 18);
    this.patienceCont.position.set(this._base.buyerX, pipY);
    if (this.buyerTagCont) {
      this._layoutBuyerTag();
      this.buyerTagCont.position.set(this._base.buyerX, horizonY - 14);
    }
    this._layoutPerkNodes();

    // 4. Bottom Action Dock (strictly >= 44px, inside safe area)
    const btnH = landscapeMobile ? 46 : 52;
    const btnY = h - safeBottom - btnH * 0.5 - 4;
    let dockTopY = btnY - btnH * 0.5 - 8;

    if (this.phase === 'sold') {
      const pairGap = portrait ? 10 : 16;
      const nextW = portrait ? Math.min(170, Math.floor((w - 34) * 0.53)) : 196;
      const upgW = portrait ? Math.min(144, Math.floor((w - 34) * 0.43)) : 168;
      const totW = nextW + upgW + pairGap;
      this.nextBtn.setSize(nextW, btnH);
      this.nextBtn.position.set((w - totW) * 0.5 + nextW * 0.5, btnY);
      this.upgradeBtn.setSize(upgW, btnH);
      this.upgradeBtn.position.set((w - totW) * 0.5 + nextW + pairGap + upgW * 0.5, btnY);
      this.upgradeGlowGfx.position.set(this.upgradeBtn.x, this.upgradeBtn.y);
      this._upgradeBtnDims = { w: upgW, h: btnH };
    } else {
      const hasAd = Boolean(this.adBoostBtn && this.adBoostBtn.visible);
      const gap = portrait ? 8 : 14;
      if (hasAd) {
        const sellW = portrait ? Math.min(126, Math.floor((w - 36) * 0.37)) : 182;
        const hagW = portrait ? Math.min(108, Math.floor((w - 36) * 0.32)) : 152;
        const adW = portrait ? Math.min(104, Math.floor((w - 36) * 0.30)) : 144;
        const totW = sellW + hagW + adW + gap * 2;
        const startX = (w - totW) * 0.5;
        this.sellBtn.setSize(sellW, btnH);
        this.sellBtn.position.set(startX + sellW * 0.5, btnY);
        this.haggleBtn.setSize(hagW, btnH);
        this.haggleBtn.position.set(startX + sellW + gap + hagW * 0.5, btnY);
        this.adBoostBtn.setSize(adW, btnH);
        this.adBoostBtn.position.set(startX + sellW + gap + hagW + gap + adW * 0.5, btnY);
      } else {
        const gap2 = portrait ? 6 : 12;
        const sellW = portrait ? Math.min(144, Math.floor((w - 36) * 0.41)) : 196;
        const hagW = portrait ? Math.min(108, Math.floor((w - 36) * 0.31)) : 154;
        const keepW = portrait ? Math.min(86, Math.floor((w - 36) * 0.25)) : 122;
        const totW = sellW + hagW + keepW + gap2 * 2;
        const startX = (w - totW) * 0.5;
        this.sellBtn.setSize(sellW, btnH);
        this.sellBtn.position.set(startX + sellW * 0.5, btnY);
        this.haggleBtn.setSize(hagW, btnH);
        this.haggleBtn.position.set(startX + sellW + gap2 + hagW * 0.5, btnY);
        if (this.keepBtn) {
          this.keepBtn.setSize(keepW, btnH);
          this.keepBtn.position.set(startX + sellW + gap2 + hagW + gap2 + keepW * 0.5, btnY);
        }
      }

      if (this.bluffBtn && this.switchBuyerBtn) {
        if (portrait) {
          const row2H = 44;
          const row2Y = btnY - btnH * 0.5 - 6 - row2H * 0.5;
          const row2Gap = 8;
          const rw = Math.min(156, Math.floor((w - 34) * 0.5));
          const rStart = (w - (rw * 2 + row2Gap)) * 0.5;
          this.bluffBtn.setSize(rw, row2H);
          this.bluffBtn.position.set(rStart + rw * 0.5, row2Y);
          this.switchBuyerBtn.setSize(rw, row2H);
          this.switchBuyerBtn.position.set(rStart + rw + row2Gap + rw * 0.5, row2Y);
          dockTopY = row2Y - row2H * 0.5 - 6;
        } else {
          const railW = landscapeMobile ? 136 : 148;
          const railX = layout.safeLeft + railW * 0.5;
          this.switchBuyerBtn.setSize(railW, 44);
          this.switchBuyerBtn.position.set(railX, safeTop + 6 + 22);
          this.bluffBtn.setSize(railW, 44);
          this.bluffBtn.position.set(railX, safeTop + 6 + 44 + 6 + 22);
        }
      }
    }

    // 5. Counter Showcase: Brass Pedestal + Restored Relic + Golden Sheen + Offer Plaque
    const counterSpanH = Math.max(88, dockTopY - horizonY);
    const pedestalX = portrait ? w * 0.31 : (landscapeMobile ? w * 0.36 : w * 0.42);
    const pedestalY = horizonY + counterSpanH * (portrait ? 0.62 : 0.66);
    const relicSize = portrait
      ? Math.min(114, counterSpanH * 0.62, w * 0.32)
      : (landscapeMobile ? Math.min(84, counterSpanH * 0.84) : Math.min(188, counterSpanH * 0.86));

    this._base.pedestalX = pedestalX;
    this._base.pedestalY = pedestalY;
    this._base.relicX = pedestalX;
    this._base.relicY = pedestalY - relicSize * 0.46;
    this._base.relicSize = relicSize;

    // Grounded soft feathered shadow under brass pedestal (NO green mat, NO hard oval!)
    const pedW = relicSize * 1.18;
    this.pedestalShadow.position.set(pedestalX, pedestalY + relicSize * 0.14);
    this.pedestalShadow.width = pedW * 1.24;
    this.pedestalShadow.height = relicSize * 0.34;

    if (this.pedestalSprite.texture && this.pedestalSprite.texture.width > 0) {
      const ps = pedW / this.pedestalSprite.texture.width;
      this.pedestalSprite.scale.set(ps);
    }
    this.pedestalSprite.position.set(pedestalX, pedestalY);

    // Subtle rotating golden sheen behind restored relic
    this._drawSheenRays(relicSize * 0.72);
    this.sheenContainer.position.set(this._base.relicX, this._base.relicY);

    this._fitSpriteToBox(this.relicSprite, relicSize, relicSize);
    this.relicSprite.position.set(this._base.relicX, this._base.relicY);

    // Grade wax seal tucked neatly beside pedestal right rim
    const stampSize = Math.max(36, relicSize * 0.34);
    this._fitSpriteToBox(this.gradeStamp, stampSize, stampSize);
    this.gradeStamp.position.set(pedestalX + pedW * 0.44, pedestalY - relicSize * 0.12);

    // Relic title pill beneath pedestal (centered on portrait for clean balance)
    this._layoutRelicTitlePill();
    this.relicTitlePill.position.set(
      portrait ? w * 0.5 : pedestalX,
      Math.min(dockTopY - 14, pedestalY + relicSize * 0.28)
    );

    // Offer Plaque neatly positioned to the right of the pedestal (ZERO overlap on portrait!)
    const offerW = portrait ? Math.min(146, Math.floor(w * 0.41)) : (landscapeMobile ? 152 : 176);
    const offerH = landscapeMobile ? 46 : 56;
    this.offerPlaque.setSize(offerW, offerH);
    if (portrait) {
      const offerX = Math.min(w - offerW * 0.5 - 12, Math.max(pedestalX + pedW * 0.54 + offerW * 0.5 + 14, w * 0.74));
      this.offerPlaque.position.set(offerX, pedestalY - relicSize * 0.24);
    } else {
      this.offerPlaque.position.set(
        Math.min(w - offerW * 0.5 - 16, pedestalX + pedW * 0.56 + offerW * 0.5 + 16),
        pedestalY - relicSize * 0.24
      );
    }

    // Celebratory SOLD! stamp positioned cleanly over upper pedestal
    this._redrawSoldStamp();
    this.soldStamp.position.set(this._base.relicX, this._base.relicY - relicSize * 0.15);

    // Focal rect (strictly below Toast band at safeTop + 50 and above bottom buttons!)
    const focalTop = Math.max(safeTop + 56, Math.round(this._base.buyerY - this._base.buyerH * 0.85));
    const focalBottom = Math.round(btnY - btnH * 0.5 - 8);
    const focalLeft = Math.round(Math.min(pedestalX - pedW * 0.5, this._base.buyerX - this._base.buyerH * 0.35));
    const focalRight = Math.round(Math.max(pedestalX + pedW * 0.5, this._base.buyerX + this._base.buyerH * 0.35));
    this._focalRect = {
      x: Math.max(12, focalLeft),
      y: focalTop,
      w: Math.max(120, Math.min(w - 24, focalRight - focalLeft)),
      h: Math.max(120, focalBottom - focalTop)
    };
  }

  _drawSheenRays(radius) {
    if (this.sheenGlowSprite) {
      this.sheenGlowSprite.width = radius * 2.1;
      this.sheenGlowSprite.height = radius * 2.1;
    }
    const g = this.sheenRays;
    g.clear();
    const rayCount = 8;
    for (let i = 0; i < rayCount; i++) {
      const a0 = (i / rayCount) * Math.PI * 2;
      const a1 = a0 + 0.14;
      g.moveTo(0, 0)
        .lineTo(Math.cos(a0) * radius * 0.92, Math.sin(a0) * radius * 0.92)
        .lineTo(Math.cos(a1) * radius * 0.92, Math.sin(a1) * radius * 0.92)
        .closePath()
        .fill({ color: 0xffe8a3, alpha: 0.08 });
    }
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

    const b = this._base;
    this.phaseTime += dt;

    // 1. Subtle <=1.5% 2.5D parallax on backdrop & pedestal
    this.engine.applyParallax(this.bgSprite, 0.25, this.layout.w * 0.5, this.layout.h * 0.5);
    this.engine.applyParallax(this.pedestalSprite, 0.52, b.pedestalX, b.pedestalY);
    this.engine.applyParallax(this.relicSprite, 0.58, b.relicX, b.relicY);
    this.engine.applyParallax(this.sheenContainer, 0.58, b.relicX, b.relicY);

    // Subtle rotating golden sheen behind restored relic
    this.sheenRays.rotation += dt * 0.38;
    const sheenPulse = 0.94 + 0.08 * Math.sin(now * 2.6);
    this.sheenContainer.scale.set(sheenPulse);

    // 2. Smooth rolling Offer Plaque counter
    if (Math.abs(this.displayOffer - this.currentOffer) > 0.5) {
      const diff = this.currentOffer - this.displayOffer;
      this.displayOffer += diff * Math.min(1, dt * 11);
      if (Math.abs(this.currentOffer - this.displayOffer) < 1.5) {
        this.displayOffer = this.currentOffer;
      }
      this.offerPlaque?.setValue?.(formatMoney(Math.round(this.displayOffer)), THEME.goldText);
    }

    // 3. Phase machine
    if (this.phase === 'enter') {
      this.buyerSlide = clamp(this.phaseTime / BUYER_SLIDE_DUR, 0, 1);
      if (this.buyerSlide >= 1) {
        this.phase = 'perks';
        this.phaseTime = 0;
        this.perkTimer = 0.12;
      }
    } else if (this.phase === 'perks') {
      this.perkTimer -= dt;
      if (this.perkTimer <= 0 && this.perksShown < this.perks.length) {
        this._spawnNextPerkBubble();
        this.perkTimer = PERK_INTERVAL;
      }
      if (this.perksShown >= this.perks.length && this.perkTimer <= 0) {
        this.phase = 'negotiate';
        this.phaseTime = 0;
        const switchesLeft = Math.max(0, 2 - (gameState.episode?.buyerSwitches || 0));
        this.sellBtn.setEnabled(true);
        this.haggleBtn.setEnabled(true);
        this.keepBtn?.setEnabled?.(true);
        this.bluffBtn?.setEnabled?.(true);
        this.switchBuyerBtn?.setVariant?.(switchesLeft > 0 ? 'slate' : 'ghost');
        this.switchBuyerBtn?.setEnabled?.(switchesLeft > 0);
        if (this.adBoostBtn && !crazyBridge.adsDisabled && !this.adBoostUsed) {
          this.adBoostBtn.setEnabled(true);
        }
      }
    } else if (this.phase === 'buyer_exit') {
      this.buyerSlide = Math.max(0, 1 - this.phaseTime / 0.45);
      if (this.buyerSlide <= 0) {
        this.buyerAttemptIdx += 1;
        const nextIdx = (BUYER_PROFILES.findIndex((p) => p.id === this.buyerProfile.id) + 1) % BUYER_PROFILES.length;
        this._startBuyerVisit(BUYER_PROFILES[nextIdx], true);
      }
    } else if (this.phase === 'sold') {
      // Animate upgrade button golden attention glow & gentle bounce whenever player can afford any upgrade
      const affordable = canAffordAnyUpgrade();
      this.upgradeGlowGfx.visible = affordable;
      if (affordable && this._upgradeBtnDims) {
        const pulse = 0.5 + 0.5 * Math.sin(now * 5.2);
        const uw = this._upgradeBtnDims.w;
        const uh = this._upgradeBtnDims.h;
        const pad = 4 + pulse * 5;
        this.upgradeGlowGfx.clear();
        this.upgradeGlowGfx.roundRect(-uw * 0.5 - pad, -uh * 0.5 - pad, uw + pad * 2, uh + pad * 2, 16)
          .fill({ color: THEME.brassBright, alpha: 0.16 + pulse * 0.22 });
        // Keep scale gentle so text never exceeds maxW audit threshold
        this.upgradeBtn.setBaseScale(1 + pulse * 0.045);
      } else {
        this.upgradeBtn.setBaseScale(1);
      }
    }

    // 4. Buyer slide, idle breathing bob, joy bounce & annoyed recoil shake
    const slideEase = easeOutCubic(this.buyerSlide);
    const slideOffsetX = (1 - slideEase) * (this.layout.w * 0.48 + 160);
    const breathY = Math.sin(now * 2.0) * 3.0;
    const off = this.engine.getParallaxOffset(0.45);

    let joyY = 0;
    let joyScaleY = 1;
    if (this.buyerJoyTimer > 0) {
      this.buyerJoyTimer = Math.max(0, this.buyerJoyTimer - dt);
      const p = this.buyerJoyTimer / 0.55;
      joyY = -Math.sin(p * Math.PI) * 14;
      joyScaleY = 1 + Math.sin(p * Math.PI) * 0.04;
    }

    let recoilX = 0;
    if (this.buyerRecoilTimer > 0) {
      this.buyerRecoilTimer = Math.max(0, this.buyerRecoilTimer - dt);
      recoilX = Math.sin(this.buyerRecoilTimer * 40) * 11 * (this.buyerRecoilTimer / 0.42);
    }

    this.buyerSprite.position.set(b.buyerX + off.x - slideOffsetX + recoilX, b.buyerY + off.y + breathY + joyY);
    if (this.buyerSprite.texture && this.buyerSprite.texture.height > 0) {
      const baseS = b.buyerH / this.buyerSprite.texture.height;
      this.buyerSprite.scale.set(baseS, baseS * joyScaleY);
    }

    // 5. Pop-in animation on Automatic Value Bubbles
    for (const pn of this.perkNodes) {
      if (pn._pop < 1) {
        pn._pop = Math.min(1, pn._pop + dt * 4.5);
        pn.scale.set(Math.min(1.04, easeOutBack(pn._pop)));
      }
    }

    // 6. Celebratory SOLD stamp overshoot
    if (this.soldPopTimer > 0 && this.soldStamp.visible) {
      this.soldPopTimer = Math.min(1, this.soldPopTimer + dt * 4.0);
      this.soldStamp.scale.set(Math.min(1.05, 0.45 + 0.55 * easeOutBack(this.soldPopTimer)));
    }

    // 7. Flying bills & gold coins arcing into top-left Cash pill
    for (let i = this.flyingCash.length - 1; i >= 0; i--) {
      const fc = this.flyingCash[i];
      if (fc.delay > 0) {
        fc.delay -= dt;
        continue;
      }
      fc.node.visible = true;
      fc.elapsed += dt;
      const tVal = clamp(fc.elapsed / fc.dur, 0, 1);
      const inv = 1 - tVal;
      const x = inv * inv * fc.sx + 2 * inv * tVal * fc.cx + tVal * tVal * fc.tx;
      const y = inv * inv * fc.sy + 2 * inv * tVal * fc.cy + tVal * tVal * fc.ty;
      fc.node.position.set(x, y);
      fc.node.rotation += fc.rotSpd * dt;
      fc.node.scale.set(fc.baseScale * (1 - tVal * 0.32));
      fc.node.alpha = tVal > 0.82 ? (1 - tVal) / 0.18 : 1;

      if (tVal >= 1) {
        if (!fc.ticked && now - this.lastCoinTickAt > 0.055) {
          this.lastCoinTickAt = now;
          this.audio?.playCoinTick?.(0.95 + Math.random() * 0.35);
        }
        if (fc.node.parent) fc.node.parent.removeChild(fc.node);
        try { fc.node.destroy(); } catch (_) {}
        this.flyingCash.splice(i, 1);
      }
    }

    // 8. Shattered patience crystal shards
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const sh = this.shards[i];
      sh.life += dt;
      if (sh.life >= sh.maxLife) {
        if (sh.node.parent) sh.node.parent.removeChild(sh.node);
        try { sh.node.destroy(); } catch (_) {}
        this.shards.splice(i, 1);
        continue;
      }
      sh.node.x += sh.vx * dt;
      sh.node.y += sh.vy * dt;
      sh.vy += 320 * dt;
      sh.node.rotation += sh.rotSpd * dt;
      sh.node.alpha = 1 - sh.life / sh.maxLife;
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
      playerStamp: gameState.episode?.playerStamp || null,
      saleOutcome: this._saleOutcome,
      buyerDetectChance: this.buyerProfile?.detectChance ?? 0.54,
      grade: this.grade,
      buyerId: this.buyerProfile?.id || null,
      buyerMood: this.buyerMood,
      currentOffer: this.currentOffer,
      openingOffer: this.openingOffer,
      buyerCap: this.buyerCap,
      patience: this.patience,
      maxPatience: this.maxPatience,
      perksShown: this.perksShown,
      perksTotal: this.perks.length,
      sold: this.phase === 'sold',
      canUpgrade: canAffordAnyUpgrade(),
      collectionCount: Object.keys(gameState.collection || {}).length
    };
  }

  unmount() {
    this.mounted = false;
    this._aliveToken += 1;

    this._clearPerkNodes();

    this.offerPlaque?.destroyWidget?.();
    this.sellBtn?.destroyWidget?.();
    this.haggleBtn?.destroyWidget?.();
    this.keepBtn?.destroyWidget?.();
    this.bluffBtn?.destroyWidget?.();
    this.switchBuyerBtn?.destroyWidget?.();
    this.adBoostBtn?.destroyWidget?.();
    this.nextBtn?.destroyWidget?.();
    this.upgradeBtn?.destroyWidget?.();

    this.engine.unregisterInteractive('btn_counter_shelf');
    this.engine.unregisterText('counter_relic_name');
    this.engine.unregisterText('counter_buyer_tag');
    this.engine.unregisterText('counter_shelf_hdr');
    this.engine.unregisterText('counter_sold_tag');

    for (const fc of this.flyingCash) {
      try { fc.node.destroy(); } catch (_) {}
    }
    this.flyingCash = [];
    for (const sh of this.shards) {
      try { sh.node.destroy(); } catch (_) {}
    }
    this.shards = [];
    for (const tex of this._ownedTextures) {
      try { tex.destroy(true); } catch (_) {}
    }
    this._ownedTextures = [];
    this.patiencePips = [];
    this.shelfSlots = [];

    this.offerPlaque = null;
    this.sellBtn = null;
    this.haggleBtn = null;
    this.keepBtn = null;
    this.bluffBtn = null;
    this.switchBuyerBtn = null;
    this.adBoostBtn = null;
    this.nextBtn = null;
    this.upgradeBtn = null;
    this.buyerTagCont = null;
    this.buyerNameBg = null;
    this.buyerNameTxt = null;
    this.root = null;
  }
}
