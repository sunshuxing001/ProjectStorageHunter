import { THEME } from './stage_engine.js';
import { t, getLang, formatMoney } from './i18n.js';
import {
  gameState,
  UPGRADE_MAX_LEVEL,
  getUpgradeCost,
  buyUpgrade,
  getGalleryCount,
  getTotalRelicCount,
  getShowcaseSynergy,
  getTotalGalleryRoyaltyPerRound,
  getRelicRoyalty,
  toggleShowcaseRelic,
  sellGalleryRelic,
  claimTicketVault,
  getAlignmentSummary,
  getPrestigeMultiplier,
  getPrestigeCost,
  canTriggerPrestige,
  triggerPrestigeCharter,
  ensureActiveCommissions
} from './state.js';
import {
  UPGRADE_DEFS,
  V4_DISTRICTS,
  V4_RELICS,
  COMMISSION_TEMPLATES,
  getRelicTitle,
  getDistrictName
} from './catalog_v4.js';

const UPGRADE_CARD_ORDER = [
  { id: 'radius', btnId: 'btn_upg_radius', labelKey: 'upgrade.radius', iconKey: 'tool_sponge' },
  { id: 'power', btnId: 'btn_upg_power', labelKey: 'upgrade.power', iconKey: 'tool_brass_brush' },
  { id: 'patience', btnId: 'btn_upg_patience', labelKey: 'upgrade.patience', iconKey: 'prop_coin' },
  { id: 'gallery', btnId: 'btn_upg_gallery', labelKey: 'upgrade.gallery', iconKey: 'ui_emblem' }
];

const LANG_BUTTONS = [
  { code: 'en', btnId: 'btn_lang_en', label: 'EN' },
  { code: 'es', btnId: 'btn_lang_es', label: 'ES' },
  { code: 'fr', btnId: 'btn_lang_fr', label: 'FR' },
  { code: 'de', btnId: 'btn_lang_de', label: 'DE' },
  { code: 'pt', btnId: 'btn_lang_pt', label: 'PT' },
  { code: 'zh', btnId: 'btn_lang_zh', label: '\u4e2d\u6587' }
];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function rectsOverlap(a, b) {
  if (!a || !b) return false;
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class ShellUI {
  constructor(engine, audio, hooks = {}) {
    this.engine = engine;
    this.audio = audio;
    this.hooks = hooks;
    this.PIXI = engine.PIXI;

    this.activeModal = null; // null | 'upgrade' | 'menu' | 'gallery'
    this._resetArmed = false;
    this._officeTab = 'gallery'; // 'gallery' | 'contracts' | 'career'
    this._galleryTabIdx = 0;
    this._galPromenadeState = null;
    this._galFrameTextures = [];

    // Rolling cash counter state
    this._displayedCash = Math.round(gameState.cash || 0);
    this._targetCash = this._displayedCash;
    this._cashPopTimer = 0;
    this._cashPillWidth = 148;
    this._cashPillHeight = 44;
    this._coinSprite = null;
    this._coinFallbackGfx = null;

    // Top bar widgets
    this._hudRoot = new this.PIXI.Container();
    this._cashPill = new this.PIXI.Container();
    this._cashBg = new this.PIXI.Graphics();
    this._cashText = null;
    this._galleryBtn = null;
    this._galleryIconGfx = null;
    this._lastTicketAlert = false;
    this._muteBtn = null;
    this._muteIconGfx = null;
    this._menuBtn = null;
    this._menuIconGfx = null;
    this._lastMutedState = null;

    // Toast & floating cash delta
    this._toastRoot = new this.PIXI.Container();
    this._toastBg = new this.PIXI.Graphics();
    this._toastText = null;
    this._toastTimer = 0;
    this._toastDuration = 2.2;
    this._toastKind = 'info';
    this._toastWidth = 0;
    this._toastHeight = 32;

    this._floatsRoot = new this.PIXI.Container();
    this._floats = [];
    this._floatSeq = 0;

    // Modal layer containers
    this._modalRoot = new this.PIXI.Container();
    this._modalRoot.visible = false;
    this._modalBackdrop = new this.PIXI.Graphics();
    this._modalCardContainer = new this.PIXI.Container();
    this._modalWidgets = [];
    this._modalTextIds = [];
    this._modalScaleAnim = 1;

    // Loading overlay
    this._loadingRoot = new this.PIXI.Container();
    this._loadingBg = new this.PIXI.Graphics();
    this._loadingBarGfx = new this.PIXI.Graphics();
    this._loadingTitle = null;
    this._loadingSub = null;
    this._loadingProgress = 0.08;
    this._loadingDone = false;

    this._buildTopBar();
    this._buildToastAndFloats();
    this._buildModalShell();
    this._buildLoadingOverlay();

    this.engine.hudLayer.addChild(this._hudRoot);
    this.engine.overlayLayer.addChild(this._toastRoot, this._floatsRoot);
    this.engine.modalLayer.addChild(this._modalRoot);
    this.engine.loadingLayer.addChild(this._loadingRoot);

    this.engine.setOverlayRectProvider('cashRect', () => this.getCashPillRect());
    this.engine.setOverlayRectProvider('toastRect', () => this.getToastRect());
    this.engine.setOverlayRectProvider('floatRects', () => this.getFloatRects());

    this._unsubResize = this.engine.onResize((layout) => this.resize(layout));
    this._unsubTick = this.engine.onTick((dt) => this.update(dt));

    this.resize(this.engine.getLayout());
  }

  _buildTopBar() {
    // 1. Top-Left Cash Pill (non-interactive display plaque)
    this._cashPill.addChild(this._cashBg);

    this._coinFallbackGfx = new this.PIXI.Graphics();
    this._drawCoinFallback(this._coinFallbackGfx, 11);
    this._cashPill.addChild(this._coinFallbackGfx);

    this._coinSprite = new this.PIXI.Sprite(this.PIXI.Texture.EMPTY);
    this._coinSprite.anchor.set(0.5);
    this._coinSprite.visible = false;
    this._cashPill.addChild(this._coinSprite);

    this._cashText = this.engine.createLabel(
      'hud_cash_val',
      formatMoney(this._displayedCash),
      {
        fontSize: 22,
        minFontSize: 18,
        fontWeight: '900',
        fill: THEME.goldText,
        serif: true
      },
      100
    );
    this._cashText.anchor.set(0, 0.5);
    this._cashPill.addChild(this._cashText);

    this._hudRoot.addChild(this._cashPill);

    // 2. Top-Right Gallery Button (>= 44x44)
    this._galleryBtn = this._createIconHudButton('btn_hud_gallery', (gfx) => {
      this._galleryIconGfx = gfx;
      this._drawGalleryIcon();
    }, () => {
      if (this.activeModal === 'gallery') {
        this.closeModal();
      } else {
        this.openGalleryModal();
      }
    });

    // 3. Top-Right Mute Button (>= 44x44)
    this._muteBtn = this._createIconHudButton('btn_hud_mute', (gfx) => {
      this._muteIconGfx = gfx;
      this._drawMuteIcon();
    }, () => {
      this.audio?.toggleUserMute?.();
      this._drawMuteIcon();
      if (this.activeModal === 'menu') {
        this._rebuildActiveModal();
      }
    });

    // 4. Top-Right Menu Button (>= 44x44)
    this._menuBtn = this._createIconHudButton('btn_hud_menu', (gfx) => {
      this._menuIconGfx = gfx;
      this._drawMenuIcon();
    }, () => {
      if (this.activeModal === 'menu') {
        this.closeModal();
      } else {
        this.openMenuModal();
      }
    });

    this._hudRoot.addChild(this._galleryBtn, this._muteBtn, this._menuBtn);
  }

  _drawCoinFallback(g, r) {
    g.clear();
    g.circle(0, 0, r).fill({ color: THEME.brassBright }).stroke({ color: THEME.brassDark, width: 2 });
    g.circle(0, 0, r * 0.66).stroke({ color: 0xfff4c4, width: 1.2, alpha: 0.75 });
  }

  _createIconHudButton(id, onInitIcon, onClick) {
    const root = new this.PIXI.Container();
    const size = 44;
    const half = size * 0.5;
    let hovered = false;
    let pressed = false;

    const bg = new this.PIXI.Graphics();
    const iconGfx = new this.PIXI.Graphics();
    root.addChild(bg, iconGfx);

    const redraw = () => {
      bg.clear();
      bg.roundRect(-half, -half + 3, size, size, 8).fill({ color: 0x070402, alpha: 0.52 });
      bg.roundRect(-half, -half, size, size, 8)
        .fill({ color: hovered ? THEME.walnutLight : THEME.walnutDark, alpha: 0.96 })
        .stroke({ color: hovered ? THEME.brassBright : THEME.brass, width: hovered ? 2.0 : 1.6, alpha: 0.92 });
      bg.moveTo(-half + 7, -half + 1.5).lineTo(half - 7, -half + 1.5)
        .stroke({ color: THEME.brassBright, width: 1, alpha: 0.35 });
      root.hitArea = new this.PIXI.Rectangle(-half, -half, size, size);
    };

    const applyScale = () => {
      root.scale.set(pressed ? 0.93 : (hovered ? 1.05 : 1.0));
    };

    root.eventMode = 'static';
    root.cursor = 'pointer';
    root.on('pointerover', () => {
      hovered = true;
      redraw();
      applyScale();
      this.audio?.playUiHover?.();
    });
    root.on('pointerout', () => {
      hovered = false;
      pressed = false;
      redraw();
      applyScale();
    });
    root.on('pointerdown', (e) => {
      e?.stopPropagation?.();
      pressed = true;
      applyScale();
    });
    root.on('pointerup', (e) => {
      e?.stopPropagation?.();
      const wasPressed = pressed;
      pressed = false;
      applyScale();
      if (wasPressed) {
        this.audio?.playUiClick?.();
        onClick();
      }
    });
    root.on('pointerupoutside', () => {
      pressed = false;
      applyScale();
    });

    redraw();
    onInitIcon(iconGfx);

    this.engine.registerInteractive(id, root, {
      onClick: () => {
        this.audio?.playUiClick?.();
        onClick();
      },
      enabled: true,
      isMain: false
    });

    return root;
  }

  _drawMuteIcon() {
    if (!this._muteIconGfx) return;
    const g = this._muteIconGfx;
    const muted = Boolean(this.audio?.isMuted);
    this._lastMutedState = muted;
    g.clear();

    // Speaker body (warm brass / ivory)
    const col = muted ? THEME.textMuted : THEME.goldText;
    g.moveTo(-10, -4)
      .lineTo(-5, -4)
      .lineTo(1, -9)
      .lineTo(1, 9)
      .lineTo(-5, 4)
      .lineTo(-10, 4)
      .closePath()
      .fill({ color: col });

    if (muted) {
      // Crisp crimson mute cross
      g.moveTo(4, -5).lineTo(11, 5).stroke({ color: THEME.crimsonBright, width: 2.6, cap: 'round' });
      g.moveTo(11, -5).lineTo(4, 5).stroke({ color: THEME.crimsonBright, width: 2.6, cap: 'round' });
    } else {
      // Two warm acoustic arcs
      g.arc(2, 0, 5.5, -0.75, 0.75).stroke({ color: THEME.goldText, width: 2.2, cap: 'round' });
      g.arc(2, 0, 9.5, -0.82, 0.82).stroke({ color: THEME.brassBright, width: 2.0, cap: 'round', alpha: 0.85 });
    }
  }

  _drawMenuIcon() {
    if (!this._menuIconGfx) return;
    const g = this._menuIconGfx;
    g.clear();
    const ys = [-6.5, 0, 6.5];
    for (const y of ys) {
      g.roundRect(-9.5, y - 1.5, 19, 3, 1.5).fill({ color: THEME.goldText });
    }
  }

  _drawGalleryIcon() {
    if (!this._galleryIconGfx) return;
    const g = this._galleryIconGfx;
    g.clear();
    g.moveTo(0, -10.5).lineTo(10.5, -4).lineTo(-10.5, -4).closePath()
      .fill({ color: THEME.brassBright });
    for (const px of [-6.5, 0, 6.5]) {
      g.roundRect(px - 1.6, -3, 3.2, 10, 1).fill({ color: THEME.goldText });
    }
    g.roundRect(-10.5, 7.5, 21, 3, 1.2).fill({ color: THEME.brassBright });

    const hasTickets = (gameState.ticketBoxCash || 0) > 0;
    this._lastTicketAlert = hasTickets;
    if (hasTickets) {
      g.circle(13.5, -13.5, 4.5)
        .fill({ color: THEME.emeraldBright })
        .stroke({ color: 0xffffff, width: 1.3 });
    }
  }

  _redrawCashPill() {
    const w = this._cashPillWidth;
    const h = this._cashPillHeight;
    const g = this._cashBg;
    g.clear();
    g.roundRect(0, 3, w, h, 8).fill({ color: 0x070402, alpha: 0.54 });
    g.roundRect(0, 0, w, h, 8)
      .fill({ color: THEME.walnutDark, alpha: 0.96 })
      .stroke({ color: THEME.brass, width: 1.6, alpha: 0.94 });
    g.moveTo(8, 1.5).lineTo(w - 8, 1.5)
      .stroke({ color: THEME.brassBright, width: 1, alpha: 0.38 });

    const coinX = 22;
    const coinY = h * 0.5;
    this._coinFallbackGfx.position.set(coinX, coinY);

    const coinTex = this.engine.getTexture('prop_coin');
    if (coinTex && coinTex !== this.PIXI.Texture.EMPTY && coinTex.width > 0) {
      this._coinSprite.texture = coinTex;
      const s = 26 / Math.max(coinTex.width, coinTex.height);
      this._coinSprite.scale.set(s);
      this._coinSprite.position.set(coinX, coinY);
      this._coinSprite.visible = true;
      this._coinFallbackGfx.visible = false;
    } else {
      this._coinSprite.visible = false;
      this._coinFallbackGfx.visible = true;
    }

    const maxTxtW = Math.max(64, w - 48);
    this._cashText.position.set(38, h * 0.5);
    this.engine.fitTextToWidth(this._cashText, maxTxtW, 18);
  }

  _buildToastAndFloats() {
    this._toastRoot.visible = false;
    this._toastRoot.addChild(this._toastBg);
    this._toastText = this.engine.createLabel(
      'hud_toast_txt',
      '',
      {
        fontSize: 14,
        minFontSize: 13,
        fontWeight: '800',
        fill: THEME.textLight
      },
      300
    );
    this._toastText.anchor.set(0.5);
    this._toastRoot.addChild(this._toastText);
  }

  _buildModalShell() {
    this._modalBackdrop.eventMode = 'static';
    this._modalBackdrop.cursor = 'pointer';
    this._modalBackdrop.on('pointerdown', (e) => e?.stopPropagation?.());
    this._modalBackdrop.on('pointerup', (e) => {
      e?.stopPropagation?.();
      this.closeModal();
    });

    this._modalCardContainer.eventMode = 'static';
    this._modalCardContainer.on('pointerdown', (e) => e?.stopPropagation?.());
    this._modalCardContainer.on('pointerup', (e) => e?.stopPropagation?.());

    this._modalRoot.addChild(this._modalBackdrop, this._modalCardContainer);
  }

  _buildLoadingOverlay() {
    this._loadingRoot.addChild(this._loadingBg, this._loadingBarGfx);

    this._loadingTitle = this.engine.createLabel(
      'boot_title_txt',
      'Storage Hunter: Clean & Flip',
      {
        fontSize: 28,
        minFontSize: 16,
        fontWeight: '900',
        fill: THEME.goldText,
        serif: true
      },
      340
    );
    this._loadingTitle.anchor.set(0.5);

    this._loadingSub = this.engine.createLabel(
      'boot_loading_txt',
      t('boot.loading'),
      {
        fontSize: 15,
        minFontSize: 13,
        fontWeight: '700',
        fill: THEME.textMuted
      },
      220
    );
    this._loadingSub.anchor.set(0.5);

    this._loadingRoot.addChild(this._loadingTitle, this._loadingSub);
  }

  setLoadingProgress(ratio, done = false) {
    this._loadingProgress = clamp(Number(ratio) || 0, 0, 1);
    this._loadingDone = !!done;
    if (this._loadingDone) {
      this._loadingRoot.visible = false;
      this.engine.unregisterText('boot_title_txt');
      this.engine.unregisterText('boot_loading_txt');
      return;
    }
    this._loadingRoot.visible = true;
    this._layoutLoadingOverlay(this.engine.getLayout());
  }

  _layoutLoadingOverlay(layout) {
    if (!this._loadingRoot.visible) return;
    const { w, h } = layout;
    const barW = Math.min(320, w - 64);
    const barH = 12;
    const cx = w * 0.5;
    const cy = h * 0.5;

    this._loadingBg.clear();
    this._loadingBg.rect(0, 0, w, h).fill({ color: THEME.bgDark, alpha: 1 });

    this._loadingTitle.position.set(cx, cy - 36);
    this.engine.fitTextToWidth(this._loadingTitle, w - 36, 16);

    this._loadingBarGfx.clear();
    this._loadingBarGfx
      .roundRect(cx - barW * 0.5, cy, barW, barH, 6)
      .fill({ color: THEME.walnutDark })
      .stroke({ color: THEME.brass, width: 1.5 });
    const fillW = Math.max(8, (barW - 4) * this._loadingProgress);
    this._loadingBarGfx
      .roundRect(cx - barW * 0.5 + 2, cy + 2, fillW, barH - 4, 4)
      .fill({ color: THEME.emeraldBright });

    this._loadingSub.text = t('boot.loading');
    this._loadingSub.position.set(cx, cy + 30);
    this.engine.fitTextToWidth(this._loadingSub, barW, 13);
  }

  // =========================================================================
  // PUBLIC HUD & FEEDBACK API
  // =========================================================================

  syncCash(pop = false) {
    const next = Math.round(gameState.cash || 0);
    if (pop && next > this._targetCash) {
      this._cashPopTimer = 0.28;
    }
    this._targetCash = next;
  }

  snapCashNow() {
    this._displayedCash = Math.round(gameState.cash || 0);
    this._targetCash = this._displayedCash;
    this._cashText.text = formatMoney(this._displayedCash);
    this._redrawCashPill();
  }

  syncMuteButton() {
    this._drawMuteIcon();
  }

  getCashPillRect() {
    const x = Math.round(this._cashPill.x);
    const y = Math.round(this._cashPill.y);
    return {
      x,
      y,
      w: this._cashPillWidth,
      h: this._cashPillHeight,
      cx: x + this._cashPillWidth * 0.5,
      cy: y + this._cashPillHeight * 0.5
    };
  }

  showToast(message, kind = 'info', duration = 2.2) {
    const clean = String(message || '').trim();
    if (!clean) return;
    this._toastKind = kind;
    this._toastDuration = Math.max(1.0, Number(duration) || 2.2);
    this._toastTimer = this._toastDuration;
    this._toastText.text = clean;
    this._toastRoot.visible = true;
    this._toastRoot.alpha = 1;
    this._layoutToast(this.engine.getLayout());
  }

  clearTransient() {
    this._toastTimer = 0;
    this._toastRoot.visible = false;
    this._toastRoot.alpha = 0;
    for (const fl of this._floats) {
      this.engine.unregisterText(fl.auditId);
      if (fl.txt.parent) fl.txt.parent.removeChild(fl.txt);
      fl.txt.destroy();
    }
    this._floats.length = 0;
  }

  _layoutToast(layout) {
    if (!this._toastRoot.visible) return;
    const { w, h, safeTop } = layout;
    const maxPillW = Math.min(360, w - 32);
    this.engine.fitTextToWidth(this._toastText, maxPillW - 28, 13);

    const pillW = Math.max(110, Math.min(maxPillW, Math.ceil(this._toastText.width + 28)));
    const pillH = 32;
    this._toastWidth = pillW;
    this._toastHeight = pillH;

    const border = this._toastKind === 'success'
      ? THEME.emeraldBright
      : (this._toastKind === 'warn' || this._toastKind === 'error' ? THEME.crimsonBright : THEME.brass);

    this._toastBg.clear();
    this._toastBg.roundRect(-pillW * 0.5, -pillH * 0.5 + 2, pillW, pillH, 5)
      .fill({ color: 0x070402, alpha: 0.5 });
    this._toastBg.roundRect(-pillW * 0.5, -pillH * 0.5, pillW, pillH, 5)
      .fill({ color: 0x170f0a, alpha: 0.96 })
      .stroke({ color: THEME.brass, width: 1.3, alpha: 0.85 });
    this._toastBg.rect(-pillW * 0.5 + 3, -pillH * 0.5 + 5, 3, pillH - 10).fill({ color: border, alpha: 0.95 });
    this._toastBg.rect(pillW * 0.5 - 6, -pillH * 0.5 + 5, 3, pillH - 10).fill({ color: border, alpha: 0.95 });

    // Spec 7: fixed centered right below top bar (y = safeTop + 8), never overlapping focal area, top ticker, or left-rail pills
    let topY = safeTop + 8;
    const isAuctionScene = this.engine.activeSceneName === 'auction';
    const focal = this.engine.activeScene?.getFocalRect?.();
    const candidate = { x: w * 0.5 - pillW * 0.5, y: topY, w: pillW, h: pillH };
    const leftRailRisk = !layout.portrait && w < 900 && candidate.x < (layout.safeLeft + 168);

    if (isAuctionScene && leftRailRisk && w >= 650) {
      // In Auction w >= 650, top-center bar holds the Bid Ticker, while right of District pill (x >= 184) is open!
      const minCenterX = layout.safeLeft + 172 + pillW * 0.5;
      const maxCenterX = w - layout.safeRight - pillW * 0.5;
      const cx = Math.min(maxCenterX, Math.max(w * 0.5, minCenterX));
      this._toastRoot.position.set(cx, topY + pillH * 0.5);
      return;
    }

    if (((h <= 450 && focal && rectsOverlap(candidate, focal)) || leftRailRisk) && !isAuctionScene) {
      const cash = this.getCashPillRect();
      const rightHudX = this._galleryBtn ? this._galleryBtn.x : this._muteBtn.x;
      const hudRightLimit = rightHudX - 24;
      const gapLeft = cash.x + cash.w + 10;
      const gapW = hudRightLimit - gapLeft;
      if (gapW >= pillW) {
        topY = 12;
        this._toastRoot.position.set(gapLeft + gapW * 0.5, topY + pillH * 0.5);
        return;
      }
    }

    this._toastRoot.position.set(w * 0.5, topY + pillH * 0.5);
  }

  getToastRect() {
    if (!this._toastRoot.visible || this._toastRoot.alpha <= 0.05) return null;
    return {
      x: Math.round((this._toastRoot.x - this._toastWidth * 0.5) * 10) / 10,
      y: Math.round((this._toastRoot.y - this._toastHeight * 0.5) * 10) / 10,
      w: this._toastWidth,
      h: this._toastHeight
    };
  }

  // Anchored strictly to the right/lower-right of the Cash pill so it NEVER overlaps Cash pill, toast, or focal area
  spawnCashFloat(delta) {
    const amount = Math.round(Number(delta) || 0);
    if (!amount) return;

    const layout = this.engine.getLayout();
    const cash = this.getCashPillRect();
    const rightHudAnchor = this._galleryBtn ? this._galleryBtn.x : this._muteBtn.x;
    const muteLeft = rightHudAnchor - 24;
    const minX = cash.x + cash.w + 8;
    const maxAvailW = Math.max(48, muteLeft - minX - 4);

    const isGain = amount > 0;
    const label = `${isGain ? '+' : '-'}${formatMoney(Math.abs(amount))}`;
    const auditId = `hud_float_${++this._floatSeq}`;

    const txt = this.engine.createLabel(
      auditId,
      label,
      {
        fontSize: layout.compact ? 17 : 20,
        minFontSize: 14,
        fontWeight: '900',
        fill: isGain ? 0x4ade80 : 0xf87171,
        serif: true
      },
      maxAvailW
    );
    txt.anchor.set(0, 0.5);

    const startX = minX;
    const startY = cash.y + cash.h - 10; // starts at lower-right side of pill (y=40), stays above Toast (y=64)
    txt.position.set(startX, startY);
    this._floatsRoot.addChild(txt);

    // Keep at most 2 concurrent floats to avoid clutter
    while (this._floats.length >= 2) {
      const oldest = this._floats.shift();
      this.engine.unregisterText(oldest.auditId);
      if (oldest.txt.parent) oldest.txt.parent.removeChild(oldest.txt);
      oldest.txt.destroy();
    }

    this._floats.push({
      auditId,
      txt,
      startY,
      elapsed: 0,
      duration: 0.95
    });

    this.syncCash(isGain);
  }

  getFloatRects() {
    const out = [];
    for (const fl of this._floats) {
      if (!fl.txt || fl.txt.destroyed || fl.txt.alpha <= 0.05) continue;
      const w = Math.ceil(fl.txt.width);
      const h = Math.ceil(fl.txt.height);
      out.push({
        x: Math.round(fl.txt.x * 10) / 10,
        y: Math.round((fl.txt.y - h * 0.5) * 10) / 10,
        w,
        h
      });
    }
    return out;
  }

  // =========================================================================
  // MODALS (Single-Page Upgrade Modal & Minimal Menu Modal)
  // =========================================================================

  isAnyModalOpen() {
    return this.activeModal !== null;
  }

  openUpgradeModal() {
    this._openModal('upgrade');
  }

  openMenuModal() {
    this._resetArmed = false;
    this._openModal('menu');
  }

  openGalleryModal(tab = null) {
    if (tab && ['gallery', 'contracts', 'career'].includes(tab)) {
      this._officeTab = tab;
    }
    const epDist = gameState.episode?.districtIdx;
    if (typeof epDist === 'number' && V4_DISTRICTS[epDist]) {
      this._galleryTabIdx = epDist;
    }
    this._openModal('gallery');
    this._warmGalleryTextures();
  }

  _warmGalleryTextures() {
    this._warmSeq = (this._warmSeq || 0) + 1;
    const seq = this._warmSeq;
    const keys = [
      'scene_gallery',
      'visitor_ochre_walk',
      'visitor_teal_walk',
      'visitor_plum_walk',
      ...(V4_DISTRICTS[this._galleryTabIdx]?.relicKeys || []).map((k) => `relic_${k}`),
      ...(gameState.curatedShowcase || []).map((k) => `relic_${k}`)
    ];
    let needRefresh = false;
    const jobs = [];
    for (const k of keys) {
      const cur = this.engine.getTexture(k);
      if (!cur || cur === this.PIXI.Texture.EMPTY) {
        needRefresh = true;
        jobs.push(this.engine.ensureTexture(k));
      }
    }
    if (needRefresh && jobs.length > 0) {
      Promise.all(jobs).then(() => {
        if (seq === this._warmSeq && this.activeModal === 'gallery') {
          this._rebuildActiveModal();
        }
      }).catch(() => {});
    }
  }

  _openModal(kind) {
    const changed = this.activeModal !== kind;
    this.activeModal = kind;
    this._modalRoot.visible = true;
    this._modalScaleAnim = 0.92;
    this._rebuildActiveModal();
    if (changed) {
      this.engine.setPaused(true);
      this.hooks.onModalChange?.(this.activeModal);
    }
  }

  closeModal() {
    if (this.activeModal === null) return;
    this.activeModal = null;
    this._resetArmed = false;
    this._clearModalContents();
    this._modalRoot.visible = false;
    this.engine.setPaused(false);
    this.hooks.onModalChange?.(null);
  }

  _clearModalContents() {
    this._galPromenadeState = null;
    for (const tx of this._galFrameTextures) {
      try { tx.destroy(false); } catch (_) {}
    }
    this._galFrameTextures.length = 0;

    for (const w of this._modalWidgets) {
      try { w.destroyWidget?.(); } catch (_) {}
    }
    this._modalWidgets.length = 0;

    for (const tid of this._modalTextIds) {
      this.engine.unregisterText(tid);
    }
    this._modalTextIds.length = 0;

    while (this._modalCardContainer.children.length > 0) {
      const child = this._modalCardContainer.removeChildAt(0);
      try { child.destroy({ children: true }); } catch (_) {}
    }
  }

  _addModalLabel(id, text, styleOpts, maxW) {
    const lbl = this.engine.createLabel(id, text, styleOpts, maxW);
    if (id) this._modalTextIds.push(id);
    return lbl;
  }

  _rebuildActiveModal() {
    this._clearModalContents();
    if (!this.activeModal) return;

    const layout = this.engine.getLayout();
    const { w, h } = layout;

    this._modalBackdrop.clear();
    this._modalBackdrop.rect(0, 0, w, h).fill({ color: 0x0b0603, alpha: 0.62 });
    this._modalBackdrop.hitArea = new this.PIXI.Rectangle(0, 0, w, h);

    if (this.activeModal === 'upgrade') {
      this._buildUpgradeModalContent(layout);
    } else if (this.activeModal === 'menu') {
      this._buildMenuModalContent(layout);
    } else if (this.activeModal === 'gallery') {
      this._buildGalleryModalContent(layout);
    }
  }

  _buildModalHeader(panelW, titleText, headerH = 56) {
    const headerGfx = new this.PIXI.Graphics();
    headerGfx.roundRect(2, 2, panelW - 4, headerH - 2, 14)
      .fill({ color: THEME.walnutMid, alpha: 0.96 });
    headerGfx.moveTo(14, headerH).lineTo(panelW - 14, headerH)
      .stroke({ color: THEME.brass, width: 1.5, alpha: 0.65 });
    this._modalCardContainer.addChild(headerGfx);

    const title = this._addModalLabel(
      'modal_header_title',
      titleText,
      {
        fontSize: 21,
        minFontSize: 15,
        fontWeight: '900',
        fill: THEME.goldText,
        serif: true
      },
      panelW - 120
    );
    title.anchor.set(0.5);
    title.position.set(panelW * 0.5, headerH * 0.5);
    this._modalCardContainer.addChild(title);

    // Fixed close button in header (never scrolls, >= 44x44)
    const closeBtn = this.engine.createButton({
      id: 'btn_modal_close',
      label: 'X',
      x: panelW - 28,
      y: headerH * 0.5,
      w: 44,
      h: 44,
      variant: 'ghost',
      fontSize: 18,
      isMain: false,
      audio: this.audio,
      onClick: () => this.closeModal()
    });
    this._modalWidgets.push(closeBtn);
    this._modalCardContainer.addChild(closeBtn);

    return headerH;
  }

  _buildUpgradeModalContent(layout) {
    const { w, h } = layout;
    const useRows = w < 560 && h >= 480;
    const headerH = h < 420 ? 48 : 56;
    const pad = h < 420 ? 10 : 14;
    const gap = h < 420 ? 8 : 10;

    let panelW;
    let panelH;
    if (useRows) {
      panelW = Math.min(352, w - 20);
      const cardH = Math.min(82, Math.floor((h - 76 - headerH) / 4));
      panelH = headerH + pad * 2 + cardH * 4 + gap * 3;
    } else {
      panelW = Math.min(640, w - 28);
      panelH = Math.min(h < 440 ? 356 : 416, h - 24);
    }

    const panel = this.engine.createPanel({
      w: panelW,
      h: panelH,
      radius: 16,
      fill: THEME.walnutDark,
      alpha: 0.98,
      borderColor: THEME.brass,
      borderWidth: 2.5
    });
    this._modalCardContainer.addChild(panel);
    this._buildModalHeader(panelW, t('upgrade.title'));

    if (useRows) {
      const cardW = panelW - pad * 2;
      const cardH = Math.floor((panelH - headerH - pad * 2 - gap * 3) / 4);
      UPGRADE_CARD_ORDER.forEach((meta, idx) => {
        const cy = headerH + pad + idx * (cardH + gap);
        this._buildUpgradeRowCard(meta, pad, cy, cardW, cardH);
      });
    } else {
      const cardW = Math.floor((panelW - pad * 2 - gap) / 2);
      const cardH = Math.floor((panelH - headerH - pad * 2 - gap) / 2);
      UPGRADE_CARD_ORDER.forEach((meta, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = pad + col * (cardW + gap);
        const cy = headerH + pad + row * (cardH + gap);
        if (cardH < 156) {
          this._buildUpgradeRowCard(meta, cx, cy, cardW, cardH);
        } else {
          this._buildUpgradeColumnCard(meta, cx, cy, cardW, cardH);
        }
      });
    }

    this._modalCardContainer.pivot.set(panelW * 0.5, panelH * 0.5);
    this._modalCardContainer.position.set(w * 0.5, h * 0.5);
  }

  _drawUpgradeIconBadge(container, cx, cy, radius, iconKey) {
    const g = new this.PIXI.Graphics();
    g.circle(cx, cy, radius)
      .fill({ color: THEME.walnutDark, alpha: 0.96 })
      .stroke({ color: THEME.brass, width: 2, alpha: 0.92 });
    container.addChild(g);

    const tex = this.engine.getTexture(iconKey);
    if (tex && tex !== this.PIXI.Texture.EMPTY && tex.width > 0) {
      const sp = new this.PIXI.Sprite(tex);
      sp.anchor.set(0.5);
      const s = (radius * 1.45) / Math.max(tex.width, tex.height);
      sp.scale.set(s);
      sp.position.set(cx, cy);
      container.addChild(sp);
    } else {
      const gem = new this.PIXI.Graphics();
      gem.circle(cx, cy, radius * 0.45).fill({ color: THEME.brassBright });
      container.addChild(gem);
    }
  }

  _drawLevelPips(container, startX, centerY, level, maxLevel = UPGRADE_MAX_LEVEL, spacing = 18) {
    const g = new this.PIXI.Graphics();
    for (let i = 0; i < maxLevel; i++) {
      const px = startX + i * spacing;
      const filled = i < level;
      g.circle(px, centerY, 5)
        .fill({ color: filled ? THEME.brassBright : 0x170e09 })
        .stroke({ color: filled ? 0xfff3c4 : THEME.brassDark, width: 1.5 });
    }
    container.addChild(g);
  }

  _handleUpgradeClick(id) {
    const res = buyUpgrade(id);
    if (res.ok) {
      this.audio?.playLayerClear?.();
      this.spawnCashFloat(-res.cost);
      this.showToast(t('toast.upgraded'), 'success', 1.8);
      this.hooks.onUpgradesChanged?.(id, res.level);
      this._rebuildActiveModal();
    } else if (res.reason === 'no_cash') {
      this.audio?.playBuyerReaction?.(false);
      this.showToast(t('toast.no_cash'), 'warn', 1.8);
    }
  }

  _buildUpgradeColumnCard(meta, x, y, w, h) {
    const lv = gameState.upgrades[meta.id] || 1;
    const cost = getUpgradeCost(meta.id, lv);
    const isMax = cost === null;
    const affordable = !isMax && gameState.cash >= cost;

    const card = new this.PIXI.Container();
    card.position.set(x, y);

    const bg = new this.PIXI.Graphics();
    bg.roundRect(0, 0, w, h, 12)
      .fill({ color: THEME.walnutMid, alpha: 0.92 })
      .stroke({ color: affordable ? THEME.brassBright : THEME.creamBorder, width: 1.8, alpha: 0.9 });
    card.addChild(bg);

    const iconR = Math.min(24, h * 0.14);
    this._drawUpgradeIconBadge(card, w * 0.5, iconR + 12, iconR, meta.iconKey);

    const nameLbl = this._addModalLabel(
      `upg_name_${meta.id}`,
      t(meta.labelKey),
      { fontSize: 15, minFontSize: 13, fontWeight: '800', fill: THEME.textLight },
      w - 16
    );
    nameLbl.anchor.set(0.5);
    nameLbl.position.set(w * 0.5, iconR * 2 + 24);
    card.addChild(nameLbl);

    const lvLbl = this._addModalLabel(
      `upg_lv_${meta.id}`,
      t('upgrade.lv', { n: lv }),
      { fontSize: 13, minFontSize: 12, fontWeight: '700', fill: THEME.goldText },
      w - 20
    );
    lvLbl.anchor.set(0.5);
    lvLbl.position.set(w * 0.5, iconR * 2 + 44);
    card.addChild(lvLbl);

    const pipSpacing = 18;
    const pipsTotalW = (UPGRADE_MAX_LEVEL - 1) * pipSpacing;
    this._drawLevelPips(card, w * 0.5 - pipsTotalW * 0.5, iconR * 2 + 62, lv, UPGRADE_MAX_LEVEL, pipSpacing);

    const btnW = Math.max(100, w - 20);
    const btnH = 44;
    const btn = this.engine.createButton({
      id: meta.btnId,
      label: isMax ? t('upgrade.max') : formatMoney(cost),
      x: w * 0.5,
      y: h - btnH * 0.5 - 10,
      w: btnW,
      h: btnH,
      variant: isMax ? 'brass' : (affordable ? 'emerald' : 'ghost'),
      fontSize: 16,
      isMain: false,
      audio: this.audio,
      onClick: () => this._handleUpgradeClick(meta.id)
    });
    if (isMax) btn.setEnabled(false);
    this._modalWidgets.push(btn);
    card.addChild(btn);

    this._modalCardContainer.addChild(card);
  }

  _buildUpgradeRowCard(meta, x, y, w, h) {
    const lv = gameState.upgrades[meta.id] || 1;
    const cost = getUpgradeCost(meta.id, lv);
    const isMax = cost === null;
    const affordable = !isMax && gameState.cash >= cost;

    const card = new this.PIXI.Container();
    card.position.set(x, y);

    const bg = new this.PIXI.Graphics();
    bg.roundRect(0, 0, w, h, 12)
      .fill({ color: THEME.walnutMid, alpha: 0.92 })
      .stroke({ color: affordable ? THEME.brassBright : THEME.creamBorder, width: 1.8, alpha: 0.9 });
    card.addChild(bg);

    const iconR = Math.min(24, h * 0.3);
    const iconCx = iconR + 12;
    this._drawUpgradeIconBadge(card, iconCx, h * 0.5, iconR, meta.iconKey);

    const btnW = 98;
    const btnH = 46;
    const btnCx = w - btnW * 0.5 - 10;

    const textLeft = iconCx + iconR + 12;
    const textMaxW = Math.max(84, (btnCx - btnW * 0.5 - 8) - textLeft);

    const nameLbl = this._addModalLabel(
      `upg_name_${meta.id}`,
      t(meta.labelKey),
      { fontSize: 15, minFontSize: 13, fontWeight: '800', fill: THEME.textLight, align: 'left' },
      textMaxW
    );
    nameLbl.anchor.set(0, 0.5);
    nameLbl.position.set(textLeft, h * 0.30);
    card.addChild(nameLbl);

    const lvLbl = this._addModalLabel(
      `upg_lv_${meta.id}`,
      t('upgrade.lv', { n: lv }),
      { fontSize: 13, minFontSize: 13, fontWeight: '700', fill: THEME.goldText, align: 'left' },
      textMaxW
    );
    lvLbl.anchor.set(0, 0.5);
    lvLbl.position.set(textLeft, h * 0.54);
    card.addChild(lvLbl);

    this._drawLevelPips(card, textLeft + 5, h * 0.78, lv, UPGRADE_MAX_LEVEL, 16);

    const btn = this.engine.createButton({
      id: meta.btnId,
      label: isMax ? t('upgrade.max') : formatMoney(cost),
      x: btnCx,
      y: h * 0.5,
      w: btnW,
      h: btnH,
      variant: isMax ? 'brass' : (affordable ? 'emerald' : 'ghost'),
      fontSize: 15,
      isMain: false,
      audio: this.audio,
      onClick: () => this._handleUpgradeClick(meta.id)
    });
    if (isMax) btn.setEnabled(false);
    this._modalWidgets.push(btn);
    card.addChild(btn);

    this._modalCardContainer.addChild(card);
  }

  _buildMenuModalContent(layout) {
    const { w, h } = layout;
    const panelW = Math.min(392, w - 24);
    const headerH = 56;
    const compactH = h < 440;
    const rowStep = compactH ? 49 : 56;
    const langExtraH = 50;
    const panelH = Math.min(h - 24, headerH + langExtraH + rowStep * 4 + 24);

    const panel = this.engine.createPanel({
      w: panelW,
      h: panelH,
      radius: 16,
      fill: THEME.walnutDark,
      alpha: 0.98,
      borderColor: THEME.brass,
      borderWidth: 2.5
    });
    this._modalCardContainer.addChild(panel);
    this._buildModalHeader(panelW, t('menu.title'));

    const curLang = getLang();
    const audioState = this.audio?.getState?.() || { bgmEnabled: true, sfxEnabled: true };
    const padX = 18;
    const labelMaxW = Math.max(74, panelW * 0.28);

    // Row 1: Language selector (3x2 grid for EN/ES/FR + DE/PT/ZH)
    const row1Y = headerH + (compactH ? 32 : 34);
    const langLbl = this._addModalLabel(
      'menu_lang_lbl',
      t('menu.lang'),
      { fontSize: 15, minFontSize: 12, fontWeight: '800', fill: THEME.textLight, align: 'left' },
      labelMaxW
    );
    langLbl.anchor.set(0, 0.5);
    langLbl.position.set(padX, row1Y + 25);
    this._modalCardContainer.addChild(langLbl);

    const langGap = 6;
    const langBtnW = Math.max(50, Math.min(64, Math.floor((panelW - padX * 2 - labelMaxW - 14) / 3)));
    const rightEdge = panelW - padX;
    LANG_BUTTONS.forEach((item, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const bx = rightEdge - (2 - col) * (langBtnW + langGap) - langBtnW * 0.5;
      const by = row1Y + row * 50;
      const btn = this.engine.createButton({
        id: item.btnId,
        label: item.label,
        x: bx,
        y: by,
        w: langBtnW,
        h: 44,
        variant: curLang === item.code ? 'emerald' : 'ghost',
        fontSize: 14,
        isMain: false,
        audio: this.audio,
        onClick: () => {
          this.hooks.onLanguageChange?.(item.code);
          this._rebuildActiveModal();
        }
      });
      this._modalWidgets.push(btn);
      this._modalCardContainer.addChild(btn);
    });

    // Row 2: Music toggle
    const row2Y = row1Y + langExtraH + rowStep;
    const bgmLbl = this._addModalLabel(
      'menu_bgm_lbl',
      t('menu.music'),
      { fontSize: 15, minFontSize: 13, fontWeight: '800', fill: THEME.textLight, align: 'left' },
      panelW - 150
    );
    bgmLbl.anchor.set(0, 0.5);
    bgmLbl.position.set(padX, row2Y);
    this._modalCardContainer.addChild(bgmLbl);

    const bgmBtn = this.engine.createButton({
      id: 'btn_menu_bgm',
      label: audioState.bgmEnabled ? t('menu.on') : t('menu.off'),
      x: rightEdge - 52,
      y: row2Y,
      w: 104,
      h: 44,
      variant: audioState.bgmEnabled ? 'emerald' : 'ghost',
      fontSize: 15,
      isMain: false,
      audio: this.audio,
      onClick: () => {
        this.audio?.toggleBgm?.();
        this._drawMuteIcon();
        this._rebuildActiveModal();
      }
    });
    this._modalWidgets.push(bgmBtn);
    this._modalCardContainer.addChild(bgmBtn);

    // Row 3: SFX toggle
    const row3Y = row2Y + rowStep;
    const sfxLbl = this._addModalLabel(
      'menu_sfx_lbl',
      t('menu.sfx'),
      { fontSize: 15, minFontSize: 13, fontWeight: '800', fill: THEME.textLight, align: 'left' },
      panelW - 150
    );
    sfxLbl.anchor.set(0, 0.5);
    sfxLbl.position.set(padX, row3Y);
    this._modalCardContainer.addChild(sfxLbl);

    const sfxBtn = this.engine.createButton({
      id: 'btn_menu_sfx',
      label: audioState.sfxEnabled ? t('menu.on') : t('menu.off'),
      x: rightEdge - 52,
      y: row3Y,
      w: 104,
      h: 44,
      variant: audioState.sfxEnabled ? 'emerald' : 'ghost',
      fontSize: 15,
      isMain: false,
      audio: this.audio,
      onClick: () => {
        this.audio?.toggleSfx?.();
        this._drawMuteIcon();
        this._rebuildActiveModal();
      }
    });
    this._modalWidgets.push(sfxBtn);
    this._modalCardContainer.addChild(sfxBtn);

    // Row 4: 2-Step Reset Career
    const row4Y = panelH - 36;
    const resetBtn = this.engine.createButton({
      id: 'btn_menu_reset',
      label: this._resetArmed ? t('menu.reset_confirm') : t('menu.reset'),
      x: panelW * 0.5,
      y: row4Y,
      w: Math.min(240, panelW - 40),
      h: 46,
      variant: this._resetArmed ? 'danger' : 'ghost',
      fontSize: 15,
      isMain: false,
      audio: this.audio,
      onClick: () => {
        if (!this._resetArmed) {
          this._resetArmed = true;
          this._rebuildActiveModal();
          return;
        }
        this._resetArmed = false;
        this.closeModal();
        this.hooks.onResetCareer?.();
        this.showToast(t('toast.reset_done'), 'info', 2.0);
      }
    });
    this._modalWidgets.push(resetBtn);
    this._modalCardContainer.addChild(resetBtn);

    this._modalCardContainer.pivot.set(panelW * 0.5, panelH * 0.5);
    this._modalCardContainer.position.set(w * 0.5, h * 0.5);
  }

  _buildGalleryModalContent(layout) {
    const { w, h } = layout;
    const lang = getLang();
    const portrait = w < 560;
    const shortH = h < 480;
    const panelW = portrait ? Math.min(390, w - 16) : Math.min(736, w - 24);
    const panelH = Math.min(shortH ? h - 12 : 604, h - 14);
    const pad = shortH ? 8 : (portrait ? 10 : 14);

    const panel = this.engine.createPanel({
      w: panelW,
      h: panelH,
      radius: 16,
      fill: THEME.walnutDark,
      alpha: 0.98,
      borderColor: THEME.brass,
      borderWidth: 2.5
    });
    this._modalCardContainer.addChild(panel);

    const titleTxt = `${t('gallery.title')} (${getGalleryCount()}/${getTotalRelicCount()})`;
    const headerH = this._buildModalHeader(panelW, titleTxt, shortH ? 48 : 56);

    let curY = headerH + (shortH ? 4 : 6);
    const innerW = panelW - pad * 2;

    // Top 3-Tab Switcher: Gallery | Contracts | Career
    const topTabs = [
      { id: 'gallery', btnId: 'btn_office_tab_gallery', label: t('modal.tab_gallery') },
      { id: 'contracts', btnId: 'btn_office_tab_contracts', label: t('modal.tab_contracts') },
      { id: 'career', btnId: 'btn_office_tab_career', label: t('modal.tab_career') }
    ];
    const topTabGap = 6;
    const topTabW = Math.floor((innerW - topTabGap * 2) / 3);
    const topTabH = 44;
    topTabs.forEach((tb, idx) => {
      const btn = this.engine.createButton({
        id: tb.btnId,
        label: tb.label,
        x: pad + idx * (topTabW + topTabGap) + topTabW * 0.5,
        y: curY + topTabH * 0.5,
        w: topTabW,
        h: topTabH,
        variant: this._officeTab === tb.id ? 'brass' : 'slate',
        fontSize: portrait ? 12 : 14,
        isMain: false,
        audio: this.audio,
        onClick: () => {
          this._officeTab = tb.id;
          this._rebuildActiveModal();
          if (tb.id === 'gallery') this._warmGalleryTextures();
        }
      });
      this._modalWidgets.push(btn);
      this._modalCardContainer.addChild(btn);
    });
    curY += topTabH + (shortH ? 6 : 8);

    if (this._officeTab === 'contracts') {
      this._buildContractsTabContent(pad, curY, innerW, panelH - curY - pad, portrait || shortH);
    } else if (this._officeTab === 'career') {
      this._buildCareerTabContent(pad, curY, innerW, panelH - curY - pad, portrait || shortH, shortH && !portrait);
    } else {
      const ticketAmt = Math.max(0, Math.round(gameState.ticketBoxCash || 0));
      const royalty = getTotalGalleryRoyaltyPerRound();
      const dist = V4_DISTRICTS[this._galleryTabIdx] || V4_DISTRICTS[0];
      const distOwned = dist.relicKeys.filter((rk) => Boolean(gameState.gallery?.[rk])).length;

      if (!shortH) {
        const promH = portrait ? 66 : 86;
        this._buildGalleryPromenade(pad, curY, innerW, promH);
        curY += promH + 7;

        const statsH = 48;
        const statsBg = new this.PIXI.Graphics();
        statsBg.roundRect(pad, curY, innerW, statsH, 10)
          .fill({ color: THEME.walnutMid, alpha: 0.9 })
          .stroke({ color: THEME.creamBorder, width: 1.4 });
        this._modalCardContainer.addChild(statsBg);

        const claimBtnW = portrait ? 118 : 146;
        const syn = getShowcaseSynergy();
        const statsParts = [
          t('gallery.rank', { lv: gameState.reputationLv || 1 }),
          t('gallery.royalty_rate', { rate: formatMoney(royalty) })
        ];
        if (syn.bonusPct > 0) {
          statsParts.push(t('gallery.showcase', { pct: syn.bonusPct }));
        }
        const statsMaxW = Math.max(96, innerW - claimBtnW - 22);
        const statsLbl = this._addModalLabel(
          'gal_stats_lbl',
          statsParts.join(' · '),
          { fontSize: portrait ? 12 : 13, minFontSize: 10, fontWeight: '800', fill: THEME.goldText, align: 'left' },
          statsMaxW
        );
        statsLbl.anchor.set(0, 0.5);
        statsLbl.position.set(pad + 10, curY + 14);
        this._modalCardContainer.addChild(statsLbl);

        const align = getAlignmentSummary();
        const alignStr = align.stance === 'orthodox'
          ? t('gallery.align_orthodox', { pct: align.orthodoxPct })
          : (align.stance === 'syndicate'
            ? t('gallery.align_syndicate', { pct: align.syndicatePct })
            : t('gallery.align_neutral'));
        const st = gameState.stats || {};
        const tricksStr = t('gallery.tricks_stat', { s: st.scamsWon || 0, t: st.trapsSprung || 0 });
        const alignFill = align.stance === 'syndicate'
          ? 0xd8b4fe
          : (align.stance === 'orthodox' ? THEME.emeraldBright : THEME.textMuted);
        const alignLbl = this._addModalLabel(
          'gal_align_lbl',
          `${alignStr} · ${tricksStr}`,
          { fontSize: portrait ? 11 : 12, minFontSize: 10, fontWeight: '700', fill: alignFill, align: 'left' },
          statsMaxW
        );
        alignLbl.anchor.set(0, 0.5);
        alignLbl.position.set(pad + 10, curY + 34);
        this._modalCardContainer.addChild(alignLbl);

        const claimBtn = this.engine.createButton({
          id: 'btn_gallery_claim_tickets',
          label: ticketAmt > 0
            ? t('gallery.ticket_collect', { cash: formatMoney(ticketAmt) })
            : t('gallery.ticket_empty'),
          x: pad + innerW - claimBtnW * 0.5 - 2,
          y: curY + statsH * 0.5,
          w: claimBtnW,
          h: 44,
          variant: ticketAmt > 0 ? 'emerald' : 'ghost',
          fontSize: portrait ? 12 : 13,
          isMain: false,
          audio: this.audio,
          onClick: () => {
            const gained = claimTicketVault();
            if (gained > 0) {
              this.audio?.playCashRegister?.();
              this.spawnCashFloat(gained);
              this.showToast(t('toast.tickets_claimed', { cash: formatMoney(gained) }), 'success', 2.0);
              this._drawGalleryIcon();
              this._rebuildActiveModal();
            }
          }
        });
        if (ticketAmt <= 0) claimBtn.setEnabled(false);
        this._modalWidgets.push(claimBtn);
        this._modalCardContainer.addChild(claimBtn);
        curY += statsH + 7;
      }

      // Scalable 10-District Paginator (on shortH, integrates Ticket Claim button inline to save 106px height!)
      const navH = 44;
      const navBtnW = 48;
      const inlineClaimW = shortH ? (portrait ? 104 : 128) : 0;
      const navSpanW = shortH ? (innerW - inlineClaimW - 6) : innerW;
      const prevBtn = this.engine.createButton({
        id: 'btn_gallery_prev_dist',
        label: '<',
        x: pad + navBtnW * 0.5,
        y: curY + navH * 0.5,
        w: navBtnW,
        h: navH,
        variant: 'slate',
        fontSize: 18,
        isMain: false,
        audio: this.audio,
        onClick: () => {
          this._galleryTabIdx = (this._galleryTabIdx - 1 + V4_DISTRICTS.length) % V4_DISTRICTS.length;
          this._rebuildActiveModal();
          this._warmGalleryTextures();
        }
      });
      const nextBtn = this.engine.createButton({
        id: 'btn_gallery_next_dist',
        label: '>',
        x: pad + navSpanW - navBtnW * 0.5,
        y: curY + navH * 0.5,
        w: navBtnW,
        h: navH,
        variant: 'slate',
        fontSize: 18,
        isMain: false,
        audio: this.audio,
        onClick: () => {
          this._galleryTabIdx = (this._galleryTabIdx + 1) % V4_DISTRICTS.length;
          this._rebuildActiveModal();
          this._warmGalleryTextures();
        }
      });
      if (shortH) {
        const claimBtn = this.engine.createButton({
          id: 'btn_gallery_claim_tickets',
          label: ticketAmt > 0
            ? t('gallery.ticket_collect', { cash: formatMoney(ticketAmt) })
            : t('gallery.ticket_empty'),
          x: pad + innerW - inlineClaimW * 0.5,
          y: curY + navH * 0.5,
          w: inlineClaimW,
          h: 44,
          variant: ticketAmt > 0 ? 'emerald' : 'ghost',
          fontSize: 11,
          isMain: false,
          audio: this.audio,
          onClick: () => {
            const gained = claimTicketVault();
            if (gained > 0) {
              this.audio?.playCashRegister?.();
              this.spawnCashFloat(gained);
              this.showToast(t('toast.tickets_claimed', { cash: formatMoney(gained) }), 'success', 2.0);
              this._drawGalleryIcon();
              this._rebuildActiveModal();
            }
          }
        });
        if (ticketAmt <= 0) claimBtn.setEnabled(false);
        this._modalWidgets.push(claimBtn);
        this._modalCardContainer.addChild(claimBtn);
      }

      const pagePill = new this.PIXI.Graphics();
      const pageW = navSpanW - navBtnW * 2 - 12;
      pagePill.roundRect(pad + navBtnW + 6, curY + 2, pageW, navH - 4, 6)
        .fill({ color: 0x18100b, alpha: 0.95 })
        .stroke({ color: THEME.creamBorder, width: 1.4 });
      this._modalCardContainer.addChild(pagePill);

      const basePageTxt = t('gallery.dist_page', {
        name: getDistrictName(this._galleryTabIdx, lang),
        idx: this._galleryTabIdx + 1,
        tot: V4_DISTRICTS.length
      }) + ` · ${distOwned}/6`;
      const pageTxt = shortH
        ? `${basePageTxt} · ${t('gallery.royalty_rate', { rate: formatMoney(royalty) })}`
        : basePageTxt;
      const pageLbl = this._addModalLabel(
        'gal_dist_page_lbl',
        pageTxt,
        { fontSize: portrait || shortH ? 12 : 14, minFontSize: 10, fontWeight: '800', fill: THEME.goldText },
        Math.max(80, pageW - 16)
      );
      pageLbl.anchor.set(0.5);
      pageLbl.position.set(pad + navSpanW * 0.5, curY + navH * 0.5);
      this._modalCardContainer.addChild(pageLbl);
      this._modalWidgets.push(prevBtn, nextBtn);
      this._modalCardContainer.addChild(prevBtn, nextBtn);
      curY += navH + (shortH ? 5 : 7);

      const cols = portrait ? 2 : 3;
      const rows = Math.ceil(dist.relicKeys.length / cols);
      const gridGap = shortH ? 6 : 8;
      const availGridH = Math.max(92, panelH - curY - pad);
      const cellW = Math.floor((innerW - gridGap * (cols - 1)) / cols);
      const cellH = Math.floor((availGridH - gridGap * (rows - 1)) / rows);

      dist.relicKeys.forEach((rk, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cx = pad + col * (cellW + gridGap);
        const cy = curY + row * (cellH + gridGap);
        this._buildGalleryRelicCell(rk, cx, cy, cellW, cellH, portrait || shortH);
      });

      if (getGalleryCount() === 0 && !shortH) {
        const hintLbl = this._addModalLabel(
          'gal_empty_hint',
          t('gallery.empty_hint'),
          { fontSize: 11, minFontSize: 10, fontWeight: '700', fill: THEME.brassBright },
          innerW - 18
        );
        hintLbl.anchor.set(0.5);
        hintLbl.position.set(panelW * 0.5, headerH + topTabH + 22);
        this._modalCardContainer.addChild(hintLbl);
      }
    }

    this._modalCardContainer.pivot.set(panelW * 0.5, panelH * 0.5);
    this._modalCardContainer.position.set(w * 0.5, h * 0.5);
  }

  _buildContractsTabContent(x, y, w, h, compact) {
    const lang = getLang();
    const list = ensureActiveCommissions();
    const tplMap = Object.fromEntries(COMMISSION_TEMPLATES.map((tpl) => [tpl.id, tpl]));

    const hdr = this._addModalLabel(
      'contracts_hdr_lbl',
      t('contracts.title'),
      { fontSize: compact ? 14 : 16, fontWeight: '800', fill: THEME.goldText, align: 'left' },
      w - 16
    );
    hdr.anchor.set(0, 0.5);
    hdr.position.set(x + 4, y + 12);
    this._modalCardContainer.addChild(hdr);

    const startY = y + (compact ? 22 : 28);
    const gap = compact ? 6 : 12;
    const cardH = Math.max(52, Math.min(112, Math.floor((h - (compact ? 24 : 32) - gap * 2) / 3)));

    list.forEach((slot, idx) => {
      const tpl = tplMap[slot.id] || COMMISSION_TEMPLATES[0];
      const cy = startY + idx * (cardH + gap);
      const card = new this.PIXI.Graphics();
      card.roundRect(x, cy, w, cardH, 12)
        .fill({ color: THEME.walnutMid, alpha: 0.94 })
        .stroke({ color: THEME.brass, width: 1.6 });
      this._modalCardContainer.addChild(card);

      const rewTxt = t('contracts.reward', { cash: formatMoney(slot.rewardCash) });
      const rewLbl = this._addModalLabel(
        `contract_rew_${idx}`,
        rewTxt,
        { fontSize: compact ? 13 : 15, fontWeight: '900', fill: THEME.emeraldBright, align: 'right' },
        96
      );
      rewLbl.anchor.set(1, 0.5);
      rewLbl.position.set(x + w - 14, cy + cardH * 0.34);
      this._modalCardContainer.addChild(rewLbl);

      const titleStr = tpl.title?.[lang] || tpl.title?.en || slot.id;
      const titleLbl = this._addModalLabel(
        `contract_title_${idx}`,
        titleStr,
        { fontSize: compact ? 13 : 15, minFontSize: 11, fontWeight: '800', fill: THEME.textLight, align: 'left' },
        Math.max(120, w - 122)
      );
      titleLbl.anchor.set(0, 0.5);
      titleLbl.position.set(x + 14, cy + cardH * 0.34);
      this._modalCardContainer.addChild(titleLbl);

      const barW = Math.max(100, w - 94);
      const barH = 12;
      const barX = x + 14;
      const barY = cy + cardH * 0.70 - barH * 0.5;
      const ratio = Math.max(0, Math.min(1, (slot.progress || 0) / Math.max(1, slot.target || 1)));
      const barGfx = new this.PIXI.Graphics();
      barGfx.roundRect(barX, barY, barW, barH, 6).fill({ color: 0x160f0a });
      if (ratio > 0) {
        barGfx.roundRect(barX, barY, Math.max(10, barW * ratio), barH, 6).fill({ color: THEME.emeraldBright });
      }
      barGfx.roundRect(barX, barY, barW, barH, 6).stroke({ color: THEME.creamBorder, width: 1 });
      this._modalCardContainer.addChild(barGfx);

      const progLbl = this._addModalLabel(
        `contract_prog_${idx}`,
        t('contracts.progress', { cur: slot.progress || 0, tgt: slot.target || 1 }),
        { fontSize: compact ? 12 : 13, fontWeight: '800', fill: THEME.goldText, align: 'right' },
        56
      );
      progLbl.anchor.set(1, 0.5);
      progLbl.position.set(x + w - 14, cy + cardH * 0.70);
      this._modalCardContainer.addChild(progLbl);
    });
  }

  _buildCareerTabContent(x, y, w, h, compact, twoColShort = false) {
    const gap = compact ? 6 : 10;
    const align = getAlignmentSummary();
    const alignH = twoColShort ? 58 : (compact ? 70 : 82);
    const alignBox = new this.PIXI.Graphics();
    alignBox.roundRect(x, y, w, alignH, 12)
      .fill({ color: THEME.walnutMid, alpha: 0.94 })
      .stroke({ color: THEME.brass, width: 1.6 });
    this._modalCardContainer.addChild(alignBox);

    const aHdr = this._addModalLabel(
      'career_align_hdr',
      t('career.alignment_hdr'),
      { fontSize: compact ? 12 : 15, fontWeight: '800', fill: THEME.goldText, align: 'left' },
      w - 24
    );
    aHdr.anchor.set(0, 0.5);
    aHdr.position.set(x + 12, y + (twoColShort ? 14 : 18));
    this._modalCardContainer.addChild(aHdr);

    const oLbl = this._addModalLabel(
      'career_orth_lbl',
      t('gallery.align_orthodox', { pct: align.orthodoxPct }),
      { fontSize: compact ? 11 : 13, fontWeight: '800', fill: THEME.emeraldBright, align: 'left' },
      Math.floor((w - 32) * 0.48)
    );
    oLbl.anchor.set(0, 0.5);
    oLbl.position.set(x + 12, y + (twoColShort ? 31 : 40));
    this._modalCardContainer.addChild(oLbl);

    const sLbl = this._addModalLabel(
      'career_synd_lbl',
      t('gallery.align_syndicate', { pct: align.syndicatePct }),
      { fontSize: compact ? 11 : 13, fontWeight: '800', fill: 0xd8b4fe, align: 'right' },
      Math.floor((w - 32) * 0.48)
    );
    sLbl.anchor.set(1, 0.5);
    sLbl.position.set(x + w - 12, y + (twoColShort ? 31 : 40));
    this._modalCardContainer.addChild(sLbl);

    const barW = w - 24;
    const barY = y + (twoColShort ? 42 : 52);
    const barH = twoColShort ? 10 : 12;
    const barGfx = new this.PIXI.Graphics();
    barGfx.roundRect(x + 12, barY, barW, barH, 5).fill({ color: 0x7c3aed });
    const oFillW = Math.round(barW * (align.orthodoxPct / 100));
    if (oFillW > 0) {
      barGfx.roundRect(x + 12, barY, oFillW, barH, 5).fill({ color: THEME.emerald });
    }
    barGfx.roundRect(x + 12, barY, barW, barH, 5).stroke({ color: THEME.brassBright, width: 1.2 });
    this._modalCardContainer.addChild(barGfx);

    const st = gameState.stats || {};
    const statsY = y + alignH + gap;
    const remH = Math.max(120, y + h - statsY);
    const statsW = twoColShort ? Math.floor((w - gap) * 0.56) : w;
    const statsH = twoColShort ? remH : (compact ? Math.min(116, Math.floor(remH * 0.56)) : 134);
    const statsBox = new this.PIXI.Graphics();
    statsBox.roundRect(x, statsY, statsW, statsH, 12)
      .fill({ color: THEME.walnutMid, alpha: 0.94 })
      .stroke({ color: THEME.creamBorder, width: 1.4 });
    this._modalCardContainer.addChild(statsBox);

    const sHdr = this._addModalLabel(
      'career_stats_hdr',
      t('career.stats_hdr'),
      { fontSize: compact ? 12 : 15, fontWeight: '800', fill: THEME.goldText, align: 'left' },
      statsW - 24
    );
    sHdr.anchor.set(0, 0.5);
    sHdr.position.set(x + 12, statsY + 16);
    this._modalCardContainer.addChild(sHdr);

    const statItems = [
      t('career.stat_scams', { n: st.scamsWon || 0 }),
      t('career.stat_busted', { n: st.scamsCaught || 0 }),
      t('career.stat_traps', { n: st.trapsSprung || 0 }),
      t('career.stat_caches', { n: st.cachesFound || 0 }),
      t('career.stat_honest', { n: st.honestReplicas || 0 }),
      t('career.stat_museum', { n: getGalleryCount(), t: getTotalRelicCount() })
    ];
    const colW = Math.floor((statsW - 28) / 2);
    const rowGap = Math.max(20, Math.min(28, Math.floor((statsH - 36) / 3)));
    statItems.forEach((txt, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const lbl = this._addModalLabel(
        `career_stat_${idx}`,
        txt,
        { fontSize: compact ? 11 : 13, minFontSize: 9, fontWeight: '700', fill: THEME.textLight, align: 'left' },
        colW - 6
      );
      lbl.anchor.set(0, 0.5);
      lbl.position.set(x + 12 + col * (colW + 6), statsY + 38 + row * rowGap);
      this._modalCardContainer.addChild(lbl);
    });

    const presX = twoColShort ? (x + statsW + gap) : x;
    const presY = twoColShort ? statsY : (statsY + statsH + gap);
    const presW = twoColShort ? (w - statsW - gap) : w;
    const presH = twoColShort ? remH : Math.max(66, Math.min(118, y + h - presY));
    const presBox = new this.PIXI.Graphics();
    presBox.roundRect(presX, presY, presW, presH, 12)
      .fill({ color: THEME.walnutMid, alpha: 0.94 })
      .stroke({ color: THEME.brassBright, width: 1.6 });
    this._modalCardContainer.addChild(presBox);

    const pTier = Math.max(0, Math.round(gameState.prestigeTier || 0));
    const pCost = getPrestigeCost();
    const pReady = canTriggerPrestige();

    const pHdr = this._addModalLabel(
      'career_prestige_hdr',
      t('career.prestige_hdr'),
      { fontSize: compact ? 12 : 15, fontWeight: '800', fill: THEME.goldText, align: 'left' },
      presW - 24
    );
    pHdr.anchor.set(0, 0.5);
    pHdr.position.set(presX + 12, presY + 16);
    this._modalCardContainer.addChild(pHdr);

    const pSub = this._addModalLabel(
      'career_prestige_sub',
      t('career.prestige_tier', { n: pTier, pct: Math.round((getPrestigeMultiplier() - 1) * 100) }),
      { fontSize: compact ? 11 : 12, minFontSize: 10, fontWeight: '700', fill: THEME.textLight, align: 'left' },
      twoColShort ? Math.max(96, presW - 24) : Math.max(100, presW - 172)
    );
    pSub.anchor.set(0, 0.5);
    pSub.position.set(presX + 12, twoColShort ? (presY + 42) : (presY + presH - 26));
    this._modalCardContainer.addChild(pSub);

    const presBtnW = twoColShort ? Math.min(186, presW - 24) : (compact ? 136 : 158);
    const presBtnX = twoColShort ? (presX + presW * 0.5) : (presX + presW - presBtnW * 0.5 - 10);
    const presBtnY = twoColShort ? (presY + presH - 30) : (presY + presH - 26);
    const presBtn = this.engine.createButton({
      id: 'btn_career_prestige',
      label: pReady ? t('career.prestige_btn', { cost: formatMoney(pCost) }) : t('career.prestige_locked', { cost: formatMoney(pCost) }),
      x: presBtnX,
      y: presBtnY,
      w: presBtnW,
      h: 44,
      variant: pReady ? 'emerald' : 'ghost',
      fontSize: compact ? 11 : 12,
      isMain: false,
      audio: this.audio,
      onClick: () => {
        const res = triggerPrestigeCharter();
        if (res.ok) {
          this.audio?.playFanfare?.();
          this.syncCash(true);
          this.hooks.onPrestigeCharter?.(res);
          this.showToast(t('toast.prestige_done', { n: res.tier, pct: Math.round((res.mult - 1) * 100) }), 'success', 2.6);
          this._rebuildActiveModal();
        }
      }
    });
    if (!pReady) presBtn.setEnabled(false);
    this._modalWidgets.push(presBtn);
    this._modalCardContainer.addChild(presBtn);
  }

  _buildGalleryPromenade(x, y, w, h) {
    const PIXI = this.PIXI;
    const box = new PIXI.Container();
    box.position.set(x, y);

    const mask = new PIXI.Graphics();
    mask.roundRect(0, 0, w, h, 10).fill({ color: 0xffffff });
    box.addChild(mask);

    const stage = new PIXI.Container();
    stage.mask = mask;
    box.addChild(stage);

    const bgTex = this.engine.getTexture('scene_gallery');
    if (bgTex && bgTex !== PIXI.Texture.EMPTY && bgTex.width > 0) {
      const bgSpr = new PIXI.Sprite(bgTex);
      const scale = Math.max(w / bgTex.width, h / bgTex.height);
      bgSpr.scale.set(scale);
      bgSpr.anchor.set(0.5);
      bgSpr.position.set(w * 0.5, h * 0.5);
      bgSpr.alpha = 0.85;
      stage.addChild(bgSpr);
    } else {
      const fallback = new PIXI.Graphics();
      fallback.rect(0, 0, w, h).fill({ color: 0x24170f });
      stage.addChild(fallback);
    }

    const shade = new PIXI.Graphics();
    shade.rect(0, h * 0.62, w, h * 0.38).fill({ color: 0x0f0804, alpha: 0.48 });
    stage.addChild(shade);

    const showcase = Array.isArray(gameState.curatedShowcase) ? gameState.curatedShowcase : [];
    for (let i = 0; i < 3; i++) {
      const px = w * (0.22 + i * 0.28);
      const py = h * 0.74;
      const ped = new PIXI.Graphics();
      ped.ellipse(px, py - 4, 24, 14).fill({ color: THEME.brassBright, alpha: 0.14 });
      ped.roundRect(px - 22, py - 2, 44, 11, 4)
        .fill({ color: THEME.walnutMid })
        .stroke({ color: THEME.brassBright, width: 1.6 });
      stage.addChild(ped);

      const rk = showcase[i];
      if (rk) {
        const tex = this.engine.getTexture(`relic_${rk}`);
        if (tex && tex !== PIXI.Texture.EMPTY && tex.width > 0) {
          const spr = new PIXI.Sprite(tex);
          spr.anchor.set(0.5, 1);
          const fit = Math.min(44 / tex.width, (h * 0.54) / tex.height);
          spr.scale.set(fit);
          spr.position.set(px, py - 2);
          stage.addChild(spr);
        }
      }
    }

    const visitorKeys = ['visitor_ochre_walk', 'visitor_teal_walk', 'visitor_plum_walk'];
    const visitors = [];
    visitorKeys.forEach((vk, idx) => {
      const tex = this.engine.getTexture(vk);
      if (!tex || tex === PIXI.Texture.EMPTY || !tex.source || tex.width < 64) return;
      const cw = Math.floor(tex.width / 4);
      const ch = Math.floor(tex.height / 2);
      const frames = [];
      for (let f = 0; f < 8; f++) {
        const col = f % 4;
        const row = Math.floor(f / 4);
        const ft = new PIXI.Texture({
          source: tex.source,
          frame: new PIXI.Rectangle(col * cw, row * ch, cw, ch)
        });
        this._galFrameTextures.push(ft);
        frames.push(ft);
      }
      const spr = new PIXI.Sprite(frames[0]);
      spr.anchor.set(0.5, 1);
      const targetH = Math.max(30, h * 0.54);
      const baseScale = targetH / ch;
      const dir = idx % 2 === 0 ? 1 : -1;
      spr.scale.set(baseScale * dir, baseScale);
      spr.position.set(w * (0.2 + idx * 0.3), h * 0.94);
      stage.addChild(spr);
      visitors.push({
        spr,
        frames,
        baseScale,
        dir,
        speed: 24 + idx * 7,
        frameTimer: idx * 0.14,
        frameIdx: idx * 2
      });
    });

    const border = new PIXI.Graphics();
    border.roundRect(0, 0, w, h, 10)
      .stroke({ color: THEME.brass, width: 1.8, alpha: 0.9 });
    box.addChild(border);

    this._modalCardContainer.addChild(box);
    this._galPromenadeState = { w, visitors };
  }

  _buildGalleryRelicCell(rk, x, y, w, h, compactCell) {
    const PIXI = this.PIXI;
    const relic = V4_RELICS[rk];
    if (!relic) return;
    const owned = gameState.gallery?.[rk] || null;
    const isFeatured = Array.isArray(gameState.curatedShowcase) && gameState.curatedShowcase.includes(rk);

    const card = new PIXI.Container();
    card.position.set(x, y);

    const bg = new PIXI.Graphics();
    bg.roundRect(0, 0, w, h, 7)
      .fill({ color: owned ? 0x261a12 : 0x140d08, alpha: owned ? 0.96 : 0.78 })
      .stroke({
        color: isFeatured ? THEME.brassBright : (owned ? THEME.brass : 0x422e1f),
        width: isFeatured ? 1.8 : 1.2,
        alpha: owned ? 0.92 : 0.55
      });
    if (owned) {
      bg.roundRect(3, 3, w - 6, h - 6, 5)
        .stroke({ color: 0x0d0704, width: 1, alpha: 0.55 });
    }
    card.addChild(bg);

    const thumbSize = compactCell ? 32 : 44;
    const thumbX = 8 + thumbSize * 0.5;
    const thumbY = owned ? 22 : h * 0.44;
    const tex = this.engine.getTexture(`relic_${rk}`);
    if (tex && tex !== PIXI.Texture.EMPTY && tex.width > 0) {
      const spr = new PIXI.Sprite(tex);
      spr.anchor.set(0.5);
      const s = thumbSize / Math.max(tex.width, tex.height);
      spr.scale.set(s);
      spr.position.set(thumbX, thumbY);
      spr.tint = owned ? 0xffffff : 0x7a6248;
      spr.alpha = owned ? 1.0 : 0.64;
      card.addChild(spr);
    } else {
      // Placeholder emblem while relic texture streams on demand
      const ph = new PIXI.Graphics();
      const pr = thumbSize * 0.34;
      ph.roundRect(thumbX - pr, thumbY - pr, pr * 2, pr * 2, 6)
        .fill({ color: 0x2a1b11, alpha: 0.85 })
        .stroke({ color: THEME.brass, width: 1.2, alpha: 0.55 });
      card.addChild(ph);
    }

    const titleX = 14 + thumbSize;
    const titleMaxW = Math.max(60, w - titleX - 8);
    const titleLbl = this._addModalLabel(
      `gal_title_${rk}`,
      getRelicTitle(rk, getLang()),
      {
        fontSize: compactCell ? 11 : 12,
        minFontSize: 10,
        fontWeight: '800',
        fill: owned ? THEME.textLight : THEME.textMuted,
        align: 'left'
      },
      titleMaxW
    );
    titleLbl.anchor.set(0, 0.5);
    titleLbl.position.set(titleX, owned ? 18 : h * 0.44);
    card.addChild(titleLbl);

    if (owned) {
      const royalty = getRelicRoyalty(rk);
      const subLbl = this._addModalLabel(
        `gal_sub_${rk}`,
        `${owned.grade} · +${formatMoney(royalty)}`,
        {
          fontSize: compactCell ? 10 : 11,
          minFontSize: 9,
          fontWeight: '700',
          fill: THEME.goldText,
          align: 'left'
        },
        titleMaxW
      );
      subLbl.anchor.set(0, 0.5);
      subLbl.position.set(titleX, 34);
      card.addChild(subLbl);

      const btnGap = 5;
      const btnH = 44;
      const btnW = Math.floor((w - 12 - btnGap) / 2);
      const btnY = h - btnH * 0.5 - 4;
      const sellVal = Math.max(40, Math.round(((owned.value || 200) * 0.85) / 5) * 5);

      const featBtn = this.engine.createButton({
        id: `btn_gal_feat_${rk}`,
        label: isFeatured ? t('gallery.remove') : t('gallery.feature'),
        x: 6 + btnW * 0.5,
        y: btnY,
        w: btnW,
        h: btnH,
        variant: isFeatured ? 'brass' : 'slate',
        fontSize: compactCell ? 10 : 11,
        isMain: false,
        audio: this.audio,
        onClick: () => {
          toggleShowcaseRelic(rk);
          this.audio?.playLoupeReveal?.(1.06);
          this.showToast(t('toast.showcase_updated'), 'info', 1.6);
          this._rebuildActiveModal();
        }
      });

      const sellBtn = this.engine.createButton({
        id: `btn_gal_sell_${rk}`,
        label: formatMoney(sellVal),
        x: 6 + btnW + btnGap + btnW * 0.5,
        y: btnY,
        w: btnW,
        h: btnH,
        variant: 'emerald',
        fontSize: compactCell ? 10 : 11,
        isMain: false,
        audio: this.audio,
        onClick: () => {
          const res = sellGalleryRelic(rk);
          if (res.ok) {
            this.audio?.playCashRegister?.();
            this.spawnCashFloat(res.cash);
            this.showToast(t('toast.gallery_sold', { cash: formatMoney(res.cash) }), 'success', 2.0);
            this._rebuildActiveModal();
          }
        }
      });

      this._modalWidgets.push(featBtn, sellBtn);
      card.addChild(featBtn, sellBtn);
    }

    this._modalCardContainer.addChild(card);
  }

  refreshLocale() {
    this._cashText.text = formatMoney(this._displayedCash);
    this._redrawCashPill();
    if (this.activeModal) {
      this._rebuildActiveModal();
    }
    if (this._loadingRoot.visible) {
      this._layoutLoadingOverlay(this.engine.getLayout());
    }
  }

  // =========================================================================
  // RESIZE & FRAME UPDATE
  // =========================================================================

  resize(layout) {
    const { w, safeLeft, safeRight, compact } = layout;

    this._cashPillWidth = compact ? 136 : 156;
    this._cashPillHeight = 44;
    this._cashPill.position.set(safeLeft, 6);
    this._redrawCashPill();

    const btnY = 28;
    const menuX = w - safeRight - 22;
    const muteX = menuX - 52;
    const galX = muteX - 52;
    this._menuBtn.position.set(menuX, btnY);
    this._muteBtn.position.set(muteX, btnY);
    if (this._galleryBtn) this._galleryBtn.position.set(galX, btnY);

    if (this._toastRoot.visible) {
      this._layoutToast(layout);
    }
    if (this.activeModal) {
      this._rebuildActiveModal();
    }
    if (this._loadingRoot.visible) {
      this._layoutLoadingOverlay(layout);
    }
  }

  update(dt) {
    // Sync coin icon once secondary texture finishes loading
    if (this._coinSprite && !this._coinSprite.visible) {
      const tex = this.engine.getTexture('prop_coin');
      if (tex && tex !== this.PIXI.Texture.EMPTY && tex.width > 0) {
        this._redrawCashPill();
      }
    }

    // Keep mute & gallery ticket indicators synced
    const curMuted = Boolean(this.audio?.isMuted);
    if (curMuted !== this._lastMutedState) {
      this._drawMuteIcon();
    }
    const hasTickets = (gameState.ticketBoxCash || 0) > 0;
    if (hasTickets !== this._lastTicketAlert) {
      this._drawGalleryIcon();
    }

    // Animate 2.5D Museum Promenade walking visitors while Gallery modal is open
    if (this.activeModal === 'gallery' && this._galPromenadeState) {
      const { w: pw, visitors } = this._galPromenadeState;
      const minX = 24;
      const maxX = Math.max(minX + 20, pw - 24);
      for (const v of visitors) {
        v.spr.x += v.dir * v.speed * dt;
        if (v.spr.x >= maxX) {
          v.spr.x = maxX;
          v.dir = -1;
        } else if (v.spr.x <= minX) {
          v.spr.x = minX;
          v.dir = 1;
        }
        v.spr.scale.x = v.baseScale * v.dir;
        v.frameTimer += dt;
        if (v.frameTimer >= 0.11) {
          v.frameTimer -= 0.11;
          v.frameIdx = (v.frameIdx + 1) % v.frames.length;
          v.spr.texture = v.frames[v.frameIdx];
        }
      }
    }

    // Smooth rolling cash counter
    const liveCash = Math.round(gameState.cash || 0);
    if (liveCash !== this._targetCash) {
      if (liveCash > this._targetCash) this._cashPopTimer = 0.28;
      this._targetCash = liveCash;
    }

    if (this._displayedCash !== this._targetCash) {
      const diff = this._targetCash - this._displayedCash;
      const step = Math.sign(diff) * Math.max(1, Math.ceil(Math.abs(diff) * Math.min(1, dt * 11)));
      this._displayedCash = Math.abs(step) >= Math.abs(diff) ? this._targetCash : this._displayedCash + step;
      this._cashText.text = formatMoney(this._displayedCash);
      this.engine.fitTextToWidth(this._cashText, Math.max(64, this._cashPillWidth - 48), 18);
    }

    if (this._cashPopTimer > 0) {
      this._cashPopTimer = Math.max(0, this._cashPopTimer - dt);
      const p = 1 - this._cashPopTimer / 0.28;
      const s = this._cashPopTimer > 0 ? 1 + Math.sin(p * Math.PI) * 0.13 : 1;
      this._cashPill.scale.set(s);
    } else if (this._cashPill.scale.x !== 1) {
      this._cashPill.scale.set(1);
    }

    // Toast fade timer
    if (this._toastTimer > 0) {
      this._toastTimer = Math.max(0, this._toastTimer - dt);
      if (this._toastTimer < 0.35) {
        this._toastRoot.alpha = this._toastTimer / 0.35;
      }
      if (this._toastTimer <= 0) {
        this._toastRoot.visible = false;
        this._toastRoot.alpha = 0;
      }
    }

    // Floating cash deltas
    for (let i = this._floats.length - 1; i >= 0; i--) {
      const fl = this._floats[i];
      fl.elapsed += dt;
      const p = clamp(fl.elapsed / fl.duration, 0, 1);
      fl.txt.y = fl.startY - p * 26;
      fl.txt.alpha = p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35;
      if (p >= 1) {
        this.engine.unregisterText(fl.auditId);
        if (fl.txt.parent) fl.txt.parent.removeChild(fl.txt);
        fl.txt.destroy();
        this._floats.splice(i, 1);
      }
    }

    // Modal open pop-in animation
    if (this.activeModal && this._modalScaleAnim < 1) {
      this._modalScaleAnim = Math.min(1, this._modalScaleAnim + dt * 6.5);
      this._modalCardContainer.scale.set(this._modalScaleAnim);
    }
  }

  destroy() {
    this._unsubResize?.();
    this._unsubTick?.();
    this.clearTransient();
    this.closeModal();
    this.engine.unregisterInteractive('btn_hud_gallery');
    this.engine.unregisterInteractive('btn_hud_mute');
    this.engine.unregisterInteractive('btn_hud_menu');
    this.engine.unregisterText('hud_cash_val');
    this.engine.unregisterText('hud_toast_txt');
    this.engine.unregisterText('boot_title_txt');
    this.engine.unregisterText('boot_loading_txt');
  }
}
