import { THEME } from './stage_engine.js';
import { t, getLang, formatMoney } from './i18n.js';
import {
  gameState,
  UPGRADE_MAX_LEVEL,
  getUpgradeCost,
  buyUpgrade
} from './state.js';
import { UPGRADE_DEFS } from './catalog_v4.js';

const UPGRADE_CARD_ORDER = [
  { id: 'radius', btnId: 'btn_upg_radius', labelKey: 'upgrade.radius', iconKey: 'tool_sponge' },
  { id: 'power', btnId: 'btn_upg_power', labelKey: 'upgrade.power', iconKey: 'tool_brass_brush' },
  { id: 'patience', btnId: 'btn_upg_patience', labelKey: 'upgrade.patience', iconKey: 'prop_coin' }
];

const LANG_BUTTONS = [
  { code: 'en', btnId: 'btn_lang_en', label: 'EN' },
  { code: 'es', btnId: 'btn_lang_es', label: 'ES' },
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

    this.activeModal = null; // null | 'upgrade' | 'menu'
    this._resetArmed = false;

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

    // 2. Top-Right Mute Button (>= 44x44)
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

    // 3. Top-Right Menu Button (>= 44x44)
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

    this._hudRoot.addChild(this._muteBtn, this._menuBtn);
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
      bg.roundRect(-half, -half + 3, size, size, 12).fill({ color: 0x090502, alpha: 0.48 });
      bg.roundRect(-half, -half, size, size, 12)
        .fill({ color: hovered ? THEME.walnutLight : THEME.walnutDark, alpha: 0.94 })
        .stroke({ color: hovered ? THEME.brassBright : THEME.brass, width: hovered ? 2.4 : 2, alpha: 0.96 });
      bg.roundRect(-half + 3, -half + 2, size - 6, 14, 8)
        .fill({ color: THEME.brassBright, alpha: 0.14 });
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

  _redrawCashPill() {
    const w = this._cashPillWidth;
    const h = this._cashPillHeight;
    const g = this._cashBg;
    g.clear();
    g.roundRect(0, 3, w, h, 22).fill({ color: 0x090502, alpha: 0.48 });
    g.roundRect(0, 0, w, h, 22)
      .fill({ color: THEME.walnutDark, alpha: 0.94 })
      .stroke({ color: THEME.brass, width: 2.2, alpha: 0.96 });
    g.roundRect(4, 3, w - 8, h * 0.4, 16)
      .fill({ color: THEME.brassBright, alpha: 0.12 });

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
    this._toastBg.roundRect(-pillW * 0.5, -pillH * 0.5 + 2, pillW, pillH, 16)
      .fill({ color: 0x090502, alpha: 0.45 });
    this._toastBg.roundRect(-pillW * 0.5, -pillH * 0.5, pillW, pillH, 16)
      .fill({ color: THEME.walnutDark, alpha: 0.95 })
      .stroke({ color: border, width: 2, alpha: 0.96 });

    // Spec 7: fixed centered right below top bar (y = safeTop + 8), never overlapping focal area
    let topY = safeTop + 8;
    const focal = this.engine.activeScene?.getFocalRect?.();
    const candidate = { x: w * 0.5 - pillW * 0.5, y: topY, w: pillW, h: pillH };
    if (h <= 450 && focal && rectsOverlap(candidate, focal)) {
      const cash = this.getCashPillRect();
      const muteLeft = this._muteBtn.x - 22;
      const gapW = muteLeft - (cash.x + cash.w) - 16;
      if (gapW >= pillW) {
        topY = 12;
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
    const muteLeft = this._muteBtn.x - 24;
    const minX = cash.x + cash.w + 8;
    const maxAvailW = Math.max(56, muteLeft - minX - 4);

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
    }
  }

  _buildModalHeader(panelW, titleText) {
    const headerH = 56;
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
    const useRows = w < 580;

    const panelW = useRows ? Math.min(352, w - 20) : Math.min(620, w - 36);
    const headerH = 56;
    const pad = 14;
    const gap = 10;

    let panelH;
    if (useRows) {
      const cardH = Math.min(92, Math.floor((h - 120 - headerH) / 3));
      panelH = headerH + pad * 2 + cardH * 3 + gap * 2;
    } else {
      panelH = Math.min(324, h - 32);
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
      const cardH = Math.floor((panelH - headerH - pad * 2 - gap * 2) / 3);
      UPGRADE_CARD_ORDER.forEach((meta, idx) => {
        const cy = headerH + pad + idx * (cardH + gap);
        this._buildUpgradeRowCard(meta, pad, cy, cardW, cardH);
      });
    } else {
      const cardW = Math.floor((panelW - pad * 2 - gap * 2) / 3);
      const cardH = panelH - headerH - pad * 2;
      UPGRADE_CARD_ORDER.forEach((meta, idx) => {
        const cx = pad + idx * (cardW + gap);
        this._buildUpgradeColumnCard(meta, cx, headerH + pad, cardW, cardH);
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

    const iconR = Math.min(28, h * 0.14);
    this._drawUpgradeIconBadge(card, w * 0.5, iconR + 14, iconR, meta.iconKey);

    const nameLbl = this._addModalLabel(
      `upg_name_${meta.id}`,
      t(meta.labelKey),
      { fontSize: 16, minFontSize: 13, fontWeight: '800', fill: THEME.textLight },
      w - 16
    );
    nameLbl.anchor.set(0.5);
    nameLbl.position.set(w * 0.5, iconR * 2 + 28);
    card.addChild(nameLbl);

    const lvLbl = this._addModalLabel(
      `upg_lv_${meta.id}`,
      t('upgrade.lv', { n: lv }),
      { fontSize: 14, minFontSize: 13, fontWeight: '700', fill: THEME.goldText },
      w - 20
    );
    lvLbl.anchor.set(0.5);
    lvLbl.position.set(w * 0.5, iconR * 2 + 50);
    card.addChild(lvLbl);

    const pipSpacing = 18;
    const pipsTotalW = (UPGRADE_MAX_LEVEL - 1) * pipSpacing;
    this._drawLevelPips(card, w * 0.5 - pipsTotalW * 0.5, iconR * 2 + 70, lv, UPGRADE_MAX_LEVEL, pipSpacing);

    const btnW = Math.max(100, w - 20);
    const btnH = 46;
    const btn = this.engine.createButton({
      id: meta.btnId,
      label: isMax ? t('upgrade.max') : formatMoney(cost),
      x: w * 0.5,
      y: h - btnH * 0.5 - 12,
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
    const compactH = h < 420;
    const rowStep = compactH ? 52 : 58;
    const panelH = Math.min(h - 24, headerH + rowStep * 4 + 26);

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
    const labelMaxW = Math.max(82, panelW * 0.34);

    // Row 1: Language selector
    const row1Y = headerH + 34;
    const langLbl = this._addModalLabel(
      'menu_lang_lbl',
      t('menu.lang'),
      { fontSize: 15, minFontSize: 13, fontWeight: '800', fill: THEME.textLight, align: 'left' },
      labelMaxW
    );
    langLbl.anchor.set(0, 0.5);
    langLbl.position.set(padX, row1Y);
    this._modalCardContainer.addChild(langLbl);

    const langBtnW = Math.max(54, Math.min(68, Math.floor((panelW - padX * 2 - labelMaxW - 20) / 3)));
    const langGap = 8;
    const rightEdge = panelW - padX;
    LANG_BUTTONS.forEach((item, idx) => {
      const bx = rightEdge - (2 - idx) * (langBtnW + langGap) - langBtnW * 0.5;
      const btn = this.engine.createButton({
        id: item.btnId,
        label: item.label,
        x: bx,
        y: row1Y,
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
    const row2Y = row1Y + rowStep;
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
    const muteX = menuX - 54;
    this._menuBtn.position.set(menuX, btnY);
    this._muteBtn.position.set(muteX, btnY);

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

    // Keep mute icon synced if SDK external mute changed
    const curMuted = Boolean(this.audio?.isMuted);
    if (curMuted !== this._lastMutedState) {
      this._drawMuteIcon();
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
    this.engine.unregisterInteractive('btn_hud_mute');
    this.engine.unregisterInteractive('btn_hud_menu');
    this.engine.unregisterText('hud_cash_val');
    this.engine.unregisterText('hud_toast_txt');
    this.engine.unregisterText('boot_title_txt');
    this.engine.unregisterText('boot_loading_txt');
  }
}
