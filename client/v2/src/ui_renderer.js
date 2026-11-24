// Pure Canvas 2D Tactile UI Renderer, Global HUD, Scrollable Overlays & Vector Iconography
import { CATALOG_V2 } from './catalog_data.js';
import { getAssetUrlByKey, getRelicImageUrl, getLoadedImage, isRelicSidewaysFlatlay } from './assets.js';
import { t, pickText, getLang } from './i18n.js';
import { audioEngine } from './audio.js';
import { crazyBridge } from './sdk.js';
import { getAlignmentSummary } from './extensions.js';
import { drawGalleryPromenadeRect, setGalleryPromenadeActive } from './gallery_visitors.js';
import {
  gameState,
  getUnlockStage,
  STATE_RANK_XP,
  STATE_TOOL_UPGRADE_COSTS,
  STATE_SHOP_UPGRADE_COSTS,
  getNextRankXpTarget,
  getTotalRelicCount,
  getGalleryCount,
  getCompletedWingIds,
  getRelicRoyalty,
  getTotalGalleryRoyaltyPerRound,
  getCheapestUnlockedStartBid,
  toggleShowcaseRelic,
  pruneCuratedShowcase,
  getShowcaseSynergy,
  ensureCommissionsPopulated,
  getContractSwapCost,
  refreshCommissionSlot,
  getCharterCost,
  saveStateNow,
  scheduleSave
} from './state.js';

export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';
export const FONT_SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

export function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function wrapLines(ctx, text, maxW) {
  const str = String(text || '');
  if (!str) return [''];
  const lines = [];
  const paragraphs = str.split('\n');
  for (const para of paragraphs) {
    let cur = '';
    let idx = 0;
    while (idx < para.length) {
      const ch = para[idx];
      const isAsciiWord = /[A-Za-z0-9$+\-.']/.test(ch);
      let tok = ch;
      if (isAsciiWord) {
        let j = idx + 1;
        while (j < para.length && /[A-Za-z0-9$+\-.,'/:%()]/.test(para[j])) j++;
        tok = para.slice(idx, j);
        idx = j;
      } else {
        idx += 1;
      }
      const cand = cur + tok;
      if (cur && ctx.measureText(cand.trimEnd()).width > maxW) {
        lines.push(cur.trimEnd());
        cur = tok.trimStart();
      } else {
        cur = cand;
      }
    }
    if (cur.trim() || lines.length === 0) lines.push(cur.trimEnd());
  }
  return lines;
}

export function drawWoodPanel(ctx, x, y, w, h, opts = {}) {
  const r = opts.radius ?? 14;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = opts.shadow ?? 18;
  ctx.shadowOffsetY = 6;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, opts.bgTop || '#2e1d12');
  g.addColorStop(1, opts.bgBot || '#170e09');
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = opts.border || 'rgba(224, 179, 84, 0.58)';
  ctx.lineWidth = opts.lineWidth ?? 2;
  ctx.stroke();

  roundRectPath(ctx, x + 2, y + 2, Math.max(0, w - 4), Math.max(0, h - 4), Math.max(2, r - 2));
  ctx.strokeStyle = 'rgba(255, 232, 180, 0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (opts.rivets) {
    ctx.fillStyle = '#d9ac50';
    const inset = 9;
    for (const [rx, ry] of [
      [x + inset, y + inset],
      [x + w - inset, y + inset],
      [x + inset, y + h - inset],
      [x + w - inset, y + h - inset]
    ]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawParchmentCard(ctx, x, y, w, h, opts = {}) {
  const r = opts.radius ?? 12;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#fbf1d7');
  g.addColorStop(1, '#e8d4a3');
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = opts.border || '#9e7037';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function drawIcon(ctx, kind, cx, cy, sz = 16, color = '#f7d98b') {
  const r = sz * 0.42;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, sz * 0.11);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'coin') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = `900 ${Math.round(sz * 0.56)}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 1);
  } else if (kind === 'gavel') {
    ctx.rotate(-0.55);
    ctx.fillRect(-r * 0.65, -r * 0.58, r * 1.3, r * 0.55);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.05);
    ctx.lineTo(0, r * 0.95);
    ctx.stroke();
  } else if (kind === 'shop') {
    ctx.strokeRect(-r * 0.85, -r * 0.1, r * 1.7, r * 0.95);
    ctx.beginPath();
    ctx.moveTo(-r, -r * 0.1);
    ctx.lineTo(-r * 0.72, -r * 0.85);
    ctx.lineTo(r * 0.72, -r * 0.85);
    ctx.lineTo(r, -r * 0.1);
    ctx.stroke();
  } else if (kind === 'scroll') {
    roundRectPath(ctx, -r * 0.75, -r * 0.85, r * 1.5, r * 1.7, 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, -r * 0.3);
    ctx.lineTo(r * 0.4, -r * 0.3);
    ctx.moveTo(-r * 0.4, r * 0.25);
    ctx.lineTo(r * 0.3, r * 0.25);
    ctx.stroke();
  } else if (kind === 'vault') {
    ctx.beginPath();
    ctx.moveTo(-r, -r * 0.25);
    ctx.lineTo(0, -r * 0.9);
    ctx.lineTo(r, -r * 0.25);
    ctx.stroke();
    ctx.beginPath();
    for (const px of [-r * 0.58, 0, r * 0.58]) {
      ctx.moveTo(px, -r * 0.15);
      ctx.lineTo(px, r * 0.7);
    }
    ctx.moveTo(-r * 0.9, r * 0.8);
    ctx.lineTo(r * 0.9, r * 0.8);
    ctx.stroke();
  } else if (kind === 'sound_on' || kind === 'sound_off') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, -r * 0.3);
    ctx.lineTo(-r * 0.35, -r * 0.3);
    ctx.lineTo(r * 0.2, -r * 0.78);
    ctx.lineTo(r * 0.2, r * 0.78);
    ctx.lineTo(-r * 0.35, r * 0.3);
    ctx.lineTo(-r * 0.85, r * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    if (kind === 'sound_on') {
      ctx.arc(r * 0.3, 0, r * 0.48, -0.7, 0.7);
    } else {
      ctx.moveTo(r * 0.45, -r * 0.35);
      ctx.lineTo(r * 0.95, r * 0.35);
      ctx.moveTo(r * 0.95, -r * 0.35);
      ctx.lineTo(r * 0.45, r * 0.35);
    }
    ctx.stroke();
  } else if (kind === 'menu') {
    for (const oy of [-r * 0.55, 0, r * 0.55]) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, oy);
      ctx.lineTo(r * 0.85, oy);
      ctx.stroke();
    }
  } else if (kind === 'close') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, -r * 0.65);
    ctx.lineTo(r * 0.65, r * 0.65);
    ctx.moveTo(r * 0.65, -r * 0.65);
    ctx.lineTo(-r * 0.65, r * 0.65);
    ctx.stroke();
  } else if (kind === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.44;
      if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'lock') {
    ctx.strokeRect(-r * 0.65, -r * 0.1, r * 1.3, r * 0.95);
    ctx.beginPath();
    ctx.arc(0, -r * 0.15, r * 0.42, Math.PI, 0);
    ctx.stroke();
  } else if (kind === 'check') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, r * 0.05);
    ctx.lineTo(-r * 0.15, r * 0.65);
    ctx.lineTo(r * 0.78, -r * 0.55);
    ctx.stroke();
  } else if (kind === 'arrow_right') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, 0);
    ctx.lineTo(r * 0.65, 0);
    ctx.moveTo(r * 0.15, -r * 0.55);
    ctx.lineTo(r * 0.7, 0);
    ctx.lineTo(r * 0.15, r * 0.55);
    ctx.stroke();
  } else if (kind === 'loupe' || kind === 'flashlight') {
    ctx.beginPath();
    ctx.arc(-r * 0.15, -r * 0.15, r * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.25, r * 0.25);
    ctx.lineTo(r * 0.88, r * 0.88);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPortraitBadge(ctx, img, x, y, size, opts = {}) {
  const cx = x + size * 0.5;
  const cy = y + size * 0.5;
  const rad = size * 0.5;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.fillStyle = '#18100a';
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (img && img.naturalWidth > 0) {
    ctx.drawImage(img, x, y, size, size);
  }
  ctx.restore();
  ctx.strokeStyle = opts.ringColor || '#e0b354';
  ctx.lineWidth = opts.ringWidth ?? 2.5;
  ctx.stroke();
  ctx.restore();
}

const BTN_THEMES = {
  emerald: { top: '#2ca378', bot: '#186347', lip: '#0d3d2b', border: '#6ee7b7', text: '#ffffff' },
  brass: { top: '#f0c665', bot: '#b97e24', lip: '#754c11', border: '#fde68a', text: '#1d1206' },
  crimson: { top: '#c94141', bot: '#852222', lip: '#4f1010', border: '#fca5a5', text: '#ffffff' },
  indigo: { top: '#5a6ae8', bot: '#3441a8', lip: '#1d256b', border: '#a5b4fc', text: '#ffffff' },
  slate: { top: '#433226', bot: '#291d15', lip: '#160f0a', border: 'rgba(224,179,84,0.55)', text: '#f5ead7' },
  parchment: { top: '#fcf3dc', bot: '#e2ca96', lip: '#9c783c', border: '#8b6234', text: '#2a1a0d' }
};

export class UIRenderer {
  constructor(uiCanvas) {
    this.canvas = uiCanvas;
    this.ctx = uiCanvas.getContext('2d');
    this.width = 1280;
    this.height = 720;
    this.dpr = 1;

    this._hits = [];
    this._texts = [];
    this.hoverId = null;
    this.pressedId = null;
    this.activeModal = null; // null | 'menu' | 'shop' | 'contracts' | 'gallery' | 'bailout'
    this.modalScrollY = 0;
    this.modalScrollMax = 0;
    this._modalBodyRect = null;
    this._touchScroll = null;

    this.loadingProgress = 0.15;
    this.loadingDone = false;
    this.loadingFade = 1;

    this.notices = [];
    this.moneyFloats = [];
    this.cashFlyTokens = [];

    this._displayCash = 1200;
    this._lastTargetCash = null;
    this._cashPopTimer = 0;

    this.resetConfirmArmed = false;
    this.resetConfirmTimer = null;
    this._hooks = {
      onModalChange: () => {},
      onLanguageChange: () => {},
      onReplayGuide: () => {},
      onResetCareer: () => {},
      onRefreshHud: () => {}
    };

    this.resize(window.innerWidth || 1280, window.innerHeight || 720);
  }

  configureHooks(hooks) {
    this._hooks = { ...this._hooks, ...hooks };
  }

  resize(w, h) {
    this.width = Math.max(240, w);
    this.height = Math.max(240, h);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  isAnyModalOpen() {
    return this.activeModal !== null;
  }

  openModal(name) {
    this.clearTransient();
    if (name === 'gallery') pruneCuratedShowcase();
    this.activeModal = name;
    this.modalScrollY = 0;
    this.modalScrollMax = 0;
    setGalleryPromenadeActive(name === 'gallery');
    this._hooks.onModalChange();
  }

  closeModal() {
    if (!this.activeModal) return;
    if (this.resetConfirmArmed) this.disarmResetConfirm();
    this.activeModal = null;
    this.modalScrollY = 0;
    setGalleryPromenadeActive(false);
    this._hooks.onModalChange();
  }

  disarmResetConfirm() {
    this.resetConfirmArmed = false;
    if (this.resetConfirmTimer) {
      clearTimeout(this.resetConfirmTimer);
      this.resetConfirmTimer = null;
    }
  }

  clearTransient() {
    this.notices = [];
    this.moneyFloats = [];
  }

  showNotice(msg, kind = 'info') {
    this.notices = [{ msg: String(msg || ''), kind, life: 3.0, maxLife: 3.0 }];
  }

  spawnMoneyFloat(delta, anchorRect = null) {
    if (!Number.isFinite(delta) || delta === 0) return;
    const x = anchorRect ? anchorRect.x + anchorRect.w * 0.5 : this.width * 0.5;
    const y = anchorRect ? anchorRect.y + anchorRect.h * 0.5 : this.height * 0.45;
    this.moneyFloats.push({
      text: `${delta > 0 ? '+' : '-'}$${Math.abs(Math.round(delta)).toLocaleString()}`,
      gain: delta > 0,
      x: Math.max(70, Math.min(this.width - 70, x)),
      y: Math.max(55, Math.min(this.height - 40, y)),
      life: 1.25,
      maxLife: 1.25
    });
  }

  spawnCashBurst(amount = 500, fromRect = null) {
    const hudRect = this.getHitRect('hud_cash') || { x: 14, y: 12, w: 110, h: 36 };
    const tx = hudRect.x + hudRect.w * 0.5;
    const ty = hudRect.y + hudRect.h * 0.5;
    const sx = fromRect ? fromRect.x + fromRect.w * 0.5 : this.width * 0.65;
    const sy = fromRect ? fromRect.y + fromRect.h * 0.35 : this.height * 0.64;
    const count = Math.min(18, Math.max(9, Math.round(Math.log10(Math.max(20, amount)) * 4)));
    for (let i = 0; i < count; i++) {
      this.cashFlyTokens.push({
        isBill: i % 2 === 0,
        sx: sx + (Math.random() - 0.5) * 84,
        sy: sy + (Math.random() - 0.5) * 44,
        tx: tx + (Math.random() - 0.5) * 14,
        ty: ty + (Math.random() - 0.5) * 8,
        delay: i * 0.032,
        t: 0,
        dur: 0.62 + Math.random() * 0.14,
        arc: 45 + Math.random() * 65,
        rot0: (Math.random() - 0.5) * 1.4
      });
    }
    this._cashPopTimer = 0.5;
  }

  triggerCashPop() {
    this._cashPopTimer = 0.42;
  }

  setLoadingProgress(ratio, done = false) {
    this.loadingProgress = Math.max(0.05, Math.min(1, ratio));
    this.loadingDone = !!done;
  }

  recordText(txt) {
    if (typeof txt === 'string' && txt.trim()) this._texts.push(txt);
  }

  registerHit(id, x, y, w, h, onClick, opts = {}) {
    const disabled = !!opts.disabled;
    const clipped = opts.clipRect
      ? {
          x: Math.max(opts.clipRect.x, x),
          y: Math.max(opts.clipRect.y, y),
          w: Math.max(0, Math.min(opts.clipRect.x + opts.clipRect.w, x + w) - Math.max(opts.clipRect.x, x)),
          h: Math.max(0, Math.min(opts.clipRect.y + opts.clipRect.h, y + h) - Math.max(opts.clipRect.y, y))
        }
      : { x, y, w, h };
    if (clipped.w <= 0 || clipped.h <= 0) return;
    this._hits.push({
      id,
      x: clipped.x,
      y: clipped.y,
      w: clipped.w,
      h: clipped.h,
      onClick: disabled ? null : onClick,
      disabled,
      cursor: disabled ? 'default' : opts.cursor || 'pointer'
    });
  }

  getHitRect(id) {
    for (let i = this._hits.length - 1; i >= 0; i--) {
      if (this._hits[i].id === id) return this._hits[i];
    }
    return null;
  }

  getRenderedSnapshot() {
    return {
      width: this.width,
      height: this.height,
      activeModal: this.activeModal,
      modalScrollY: this.modalScrollY,
      modalScrollMax: this.modalScrollMax,
      loadingDone: this.loadingDone,
      hits: this._hits.map((h) => ({ id: h.id, x: Math.round(h.x), y: Math.round(h.y), w: Math.round(h.w), h: Math.round(h.h), disabled: h.disabled })),
      text: this._texts.join('\n')
    };
  }

  clickHitById(id) {
    const h = this.getHitRect(id);
    if (!h || h.disabled || !h.onClick) return false;
    audioEngine.init();
    h.onClick();
    return true;
  }

  hitTest(px, py) {
    for (let i = this._hits.length - 1; i >= 0; i--) {
      const h = this._hits[i];
      if (px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) {
        return h;
      }
    }
    return null;
  }

  handlePointerDown(x, y) {
    const h = this.hitTest(x, y);
    if (h && !h.disabled && h.onClick) {
      this.pressedId = h.id;
      return { consumed: true, hit: h };
    }
    if (this.activeModal && this._modalBodyRect) {
      const r = this._modalBodyRect;
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        this._touchScroll = { lastY: y, moved: false };
        return { consumed: true, hit: null };
      }
      return { consumed: true, hit: null, outsideModal: this.activeModal !== 'bailout' };
    }
    return { consumed: !!this.activeModal, hit: null };
  }

  handlePointerMove(x, y) {
    if (this._touchScroll) {
      const dy = y - this._touchScroll.lastY;
      this._touchScroll.lastY = y;
      if (Math.abs(dy) > 1.5) this._touchScroll.moved = true;
      this.modalScrollY = Math.max(0, Math.min(this.modalScrollMax, this.modalScrollY - dy));
      return true;
    }
    const h = this.hitTest(x, y);
    this.hoverId = h ? h.id : null;
    this.canvas.style.cursor = h ? h.cursor : 'default';
    return !!h || !!this.activeModal;
  }

  handlePointerUp(x, y) {
    if (this._touchScroll) {
      const wasDrag = this._touchScroll.moved;
      this._touchScroll = null;
      if (wasDrag) {
        this.pressedId = null;
        return true;
      }
    }
    const downId = this.pressedId;
    this.pressedId = null;
    const h = this.hitTest(x, y);
    if (downId && h && h.id === downId && !h.disabled && h.onClick) {
      h.onClick();
      return true;
    }
    if (!downId && this.activeModal && this.activeModal !== 'bailout') {
      const box = this._modalCardRect;
      if (box && (x < box.x || x > box.x + box.w || y < box.y || y > box.y + box.h)) {
        this.closeModal();
        return true;
      }
    }
    return !!this.activeModal;
  }

  handleWheel(x, y, deltaY) {
    if (!this.activeModal) return false;
    if (this.modalScrollMax > 0) {
      this.modalScrollY = Math.max(0, Math.min(this.modalScrollMax, this.modalScrollY + deltaY));
    }
    return true;
  }

  drawButton(hitId, x, y, w, h, label, opts = {}) {
    const ctx = this.ctx;
    const theme = BTN_THEMES[opts.style || 'slate'] || BTN_THEMES.slate;
    const disabled = !!opts.disabled;
    const hovered = !disabled && this.hoverId === hitId;
    const pressed = !disabled && this.pressedId === hitId;
    const r = opts.radius ?? Math.min(12, h * 0.28);
    const lip = disabled ? 2 : pressed ? 1 : 4;
    const dy = pressed ? 3 : hovered ? -1 : 0;

    if (label) this.recordText(label);
    if (opts.subLabel) this.recordText(opts.subLabel);

    ctx.save();
    if (opts.pulse && !disabled) {
      const p = 0.5 + 0.5 * Math.sin(performance.now() * 0.006);
      roundRectPath(ctx, x - 4, y + dy - 4, w + 8, h + lip + 8, r + 4);
      ctx.strokeStyle = `rgba(253, 224, 71, ${(0.35 + p * 0.5).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    if (disabled) ctx.globalAlpha = 0.48;

    // 3D Bottom Lip
    roundRectPath(ctx, x, y + dy + 2, w, h + lip - 2, r);
    ctx.fillStyle = theme.lip;
    ctx.fill();

    // Main face
    const g = ctx.createLinearGradient(x, y + dy, x, y + dy + h);
    g.addColorStop(0, hovered ? theme.border : theme.top);
    g.addColorStop(0.18, theme.top);
    g.addColorStop(1, theme.bot);
    roundRectPath(ctx, x, y + dy, w, h, r);
    ctx.fillStyle = g;
    ctx.fill();

    ctx.strokeStyle = opts.selected ? '#fde047' : theme.border;
    ctx.lineWidth = opts.selected ? 2.5 : 1.5;
    ctx.stroke();

    // Label + Icon
    const textColor = opts.textColor || theme.text;
    const fSize = opts.fontSize || Math.max(11, Math.min(15, Math.round(h * 0.36)));
    ctx.font = `800 ${fSize}px ${FONT_SANS}`;
    ctx.fillStyle = textColor;
    ctx.textBaseline = 'middle';

    const iconSz = opts.icon ? Math.min(18, fSize + 3) : 0;
    const pad = iconSz > 0 ? 6 : 0;
    const maxTxtW = Math.max(24, w - 16 - iconSz - pad);
    let drawLbl = String(label || '');
    while (drawLbl.length > 3 && ctx.measureText(drawLbl).width > maxTxtW) {
      drawLbl = drawLbl.slice(0, -2) + '…';
    }
    const txtW = ctx.measureText(drawLbl).width;
    const totalW = (iconSz > 0 ? iconSz + pad : 0) + txtW;
    const startX = x + (w - totalW) * 0.5;
    const cy = y + dy + h * (opts.subLabel ? 0.38 : 0.51);

    if (iconSz > 0) {
      drawIcon(ctx, opts.icon, startX + iconSz * 0.5, cy, iconSz, textColor);
    }
    ctx.textAlign = 'left';
    ctx.fillText(drawLbl, startX + (iconSz > 0 ? iconSz + pad : 0), cy);

    if (opts.subLabel) {
      ctx.font = `700 ${Math.max(10, fSize - 3)}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.globalAlpha = 0.85;
      ctx.fillText(opts.subLabel, x + w * 0.5, y + dy + h * 0.75, w - 12);
    }

    if (opts.badge !== undefined && opts.badge !== null) {
      const bStr = String(opts.badge);
      ctx.font = `900 10px ${FONT_SANS}`;
      const bw = Math.max(18, ctx.measureText(bStr).width + 9);
      roundRectPath(ctx, x + w - bw - 4, y + dy - 5, bw, 16, 8);
      ctx.fillStyle = '#e0b354';
      ctx.fill();
      ctx.fillStyle = '#1d1206';
      ctx.textAlign = 'center';
      ctx.fillText(bStr, x + w - bw * 0.5 - 4, y + dy + 3);
    }

    ctx.restore();
    if (hitId) {
      this.registerHit(hitId, x, y + dy, w, h + lip, opts.onClick, { disabled, clipRect: opts.clipRect });
    }
  }

  beginFrame(dt) {
    this._hits = [];
    this._texts = [];
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    // Animate rolling cash & timers
    if (this._lastTargetCash === null) {
      this._displayCash = gameState.cash;
      this._lastTargetCash = gameState.cash;
    } else {
      if (gameState.cash > this._lastTargetCash) this._cashPopTimer = 0.4;
      this._lastTargetCash = gameState.cash;
      const diff = gameState.cash - this._displayCash;
      if (Math.abs(diff) < 1) this._displayCash = gameState.cash;
      else this._displayCash += diff * Math.min(1, dt * 12);
    }
    if (this._cashPopTimer > 0) this._cashPopTimer = Math.max(0, this._cashPopTimer - dt);

    for (let i = this.notices.length - 1; i >= 0; i--) {
      this.notices[i].life -= dt;
      if (this.notices[i].life <= 0) this.notices.splice(i, 1);
    }
    for (let i = this.moneyFloats.length - 1; i >= 0; i--) {
      const f = this.moneyFloats[i];
      f.life -= dt;
      f.y -= 36 * dt;
      if (f.life <= 0) this.moneyFloats.splice(i, 1);
    }
    for (let i = this.cashFlyTokens.length - 1; i >= 0; i--) {
      const c = this.cashFlyTokens[i];
      if (c.delay > 0) {
        c.delay -= dt;
        continue;
      }
      c.t += dt / c.dur;
      if (c.t >= 1) this.cashFlyTokens.splice(i, 1);
    }
    if (this.loadingDone && this.loadingFade > 0) {
      this.loadingFade = Math.max(0, this.loadingFade - dt * 3.5);
    }
  }

  renderGlobalChrome(dt, activeSceneDraw) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const compact = w < 620 || h < 500;
    const stage = getUnlockStage();

    // 1. Scene-specific Canvas 2D foreground UI
    if (activeSceneDraw) activeSceneDraw(this, ctx, w, h, dt);

    // 2. Floating Top Corner HUD
    const padX = compact ? 10 : 16;
    const padY = compact ? 8 : 12;
    const hudH = compact ? 32 : 36;

    // Top-Left: Cash Pill + Stage-1+ Rank Pill
    const cashTxt = `$${Math.round(this._displayCash).toLocaleString()}`;
    this.recordText(cashTxt);
    ctx.font = `900 ${compact ? 13 : 15}px ${FONT_SANS}`;
    const cashW = Math.max(82, ctx.measureText(cashTxt).width + (compact ? 34 : 42));
    const popScale = this._cashPopTimer > 0 ? 1 + Math.sin((this._cashPopTimer / 0.4) * Math.PI) * 0.14 : 1;

    ctx.save();
    ctx.translate(padX + cashW * 0.5, padY + hudH * 0.5);
    ctx.scale(popScale, popScale);
    drawWoodPanel(ctx, -cashW * 0.5, -hudH * 0.5, cashW, hudH, {
      radius: hudH * 0.5,
      bgTop: '#163d2d',
      bgBot: '#0d261c',
      border: '#34d399',
      shadow: 10
    });
    drawIcon(ctx, 'coin', -cashW * 0.5 + 16, 0, compact ? 15 : 17, '#f7d98b');
    ctx.fillStyle = '#6ee7b7';
    ctx.font = `900 ${compact ? 13 : 15}px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(cashTxt, -cashW * 0.5 + 29, 1);
    ctx.restore();
    this.registerHit('hud_cash', padX, padY, cashW, hudH, null, { disabled: true });

    if (stage >= 1 && w >= 420) {
      const lv = gameState.reputationLv || 1;
      const curFloor = STATE_RANK_XP[lv - 1] || 0;
      const nextXp = getNextRankXpTarget();
      const xpPct = nextXp
        ? Math.max(0.06, Math.min(1, (gameState.reputationXp - curFloor) / Math.max(1, nextXp - curFloor)))
        : 1;
      const rankLabel = compact ? t('hud.rank', { lv }) : `${t('hud.rank', { lv })} · ${t(`rank.${lv}`)}`;
      this.recordText(rankLabel);
      ctx.font = `800 ${compact ? 11 : 12}px ${FONT_SANS}`;
      const rw = Math.min(200, Math.max(66, ctx.measureText(rankLabel).width + 24));
      const rx = padX + cashW + 8;
      drawWoodPanel(ctx, rx, padY, rw, hudH, { radius: hudH * 0.5, shadow: 10 });
      ctx.fillStyle = '#f7d98b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rankLabel, rx + rw * 0.5, padY + hudH * 0.45, rw - 16);
      roundRectPath(ctx, rx + 12, padY + hudH - 6, rw - 24, 3, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fill();
      roundRectPath(ctx, rx + 12, padY + hudH - 6, (rw - 24) * xpPct, 3, 2);
      ctx.fillStyle = '#f7d98b';
      ctx.fill();
    }

    // Top-Right: Menu, Mute, Gallery (S2), Shop (S1+), Contracts (S2)
    let cursorX = w - padX;
    const btnH = hudH - 2;
    const btnGap = compact ? 4 : 6;

    const menuLbl = compact ? '' : t('hud.menu');
    ctx.font = `800 12px ${FONT_SANS}`;
    const menuW = compact ? 34 : Math.max(76, Math.ceil(ctx.measureText(menuLbl).width) + 46);
    cursorX -= menuW;
    this.drawButton('btn_hud_menu', cursorX, padY, menuW, btnH, menuLbl, {
      style: 'slate',
      icon: 'menu',
      fontSize: 12,
      onClick: () => (this.activeModal === 'menu' ? this.closeModal() : this.openModal('menu'))
    });

    const muteW = compact ? 34 : 36;
    cursorX -= muteW + btnGap;
    this.drawButton('btn_hud_mute', cursorX, padY, muteW, btnH, '', {
      style: 'slate',
      icon: audioEngine.userMuted ? 'sound_off' : 'sound_on',
      onClick: () => {
        audioEngine.toggleUserMute();
        this._hooks.onRefreshHud();
      }
    });

    if (stage >= 2) {
      const galLbl = compact ? `${getGalleryCount()}/${getTotalRelicCount()}` : t('hud.gallery');
      const galFs = compact ? 10 : 12;
      ctx.font = `800 ${galFs}px ${FONT_SANS}`;
      const galW = compact
        ? Math.max(70, Math.ceil(ctx.measureText(galLbl).width) + 40)
        : Math.max(92, Math.ceil(ctx.measureText(galLbl).width) + 48);
      cursorX -= galW + btnGap;
      const hasVault = (gameState.ext?.ticketBoxCash || 0) >= 50;
      this.drawButton('btn_hud_gallery', cursorX, padY, galW, btnH, galLbl, {
        style: hasVault ? 'brass' : 'slate',
        icon: 'vault',
        fontSize: galFs,
        pulse: hasVault,
        badge: compact ? null : `${getGalleryCount()}/${getTotalRelicCount()}`,
        onClick: () => this.openModal('gallery')
      });
    }

    if (stage >= 1) {
      const shopLbl = compact ? '' : t('hud.shop');
      ctx.font = `800 12px ${FONT_SANS}`;
      const shopW = compact ? 34 : Math.max(80, Math.ceil(ctx.measureText(shopLbl).width) + 48);
      cursorX -= shopW + btnGap;
      const upgradePulse = stage === 1 && gameState.cash >= 450 && gameState.toolTier === 1;
      this.drawButton('btn_hud_shop', cursorX, padY, shopW, btnH, shopLbl, {
        style: upgradePulse ? 'brass' : 'slate',
        icon: 'shop',
        fontSize: 12,
        pulse: upgradePulse,
        onClick: () => this.openModal('shop')
      });
    }

    if (stage >= 2) {
      const ctrLbl = compact ? '' : t('hud.contracts');
      ctx.font = `800 12px ${FONT_SANS}`;
      const ctrW = compact ? 36 : Math.max(96, Math.ceil(ctx.measureText(ctrLbl).width) + 48);
      cursorX -= ctrW + btnGap;
      this.drawButton('btn_hud_contracts', cursorX, padY, ctrW, btnH, ctrLbl, {
        style: 'slate',
        icon: 'scroll',
        fontSize: 12,
        badge: gameState.commissions.length,
        onClick: () => this.openModal('contracts')
      });
    }

    // 3. Flying Cash Burst Tokens (2D overlay reinforcement)
    for (const c of this.cashFlyTokens) {
      if (c.delay > 0) continue;
      const p = Math.min(1, c.t);
      const ease = 1 - Math.pow(1 - p, 2);
      const px = c.sx + (c.tx - c.sx) * ease;
      const py = c.sy + (c.ty - c.sy) * ease - Math.sin(p * Math.PI) * c.arc;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(c.rot0 + p * 4);
      ctx.globalAlpha = 1 - p * 0.45;
      if (c.isBill) {
        ctx.fillStyle = '#3c9c5e';
        ctx.strokeStyle = '#a7f3d0';
        ctx.lineWidth = 1.5;
        ctx.fillRect(-13, -7, 26, 14);
        ctx.strokeRect(-13, -7, 26, 14);
        ctx.fillStyle = '#ecfdf5';
        ctx.font = `900 10px ${FONT_DISPLAY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', 0, 1);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#f5c451';
        ctx.fill();
        ctx.strokeStyle = '#925e10';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Floating Money Delta Texts
    for (const f of this.moneyFloats) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (f.life / f.maxLife) * 1.4);
      ctx.font = `900 19px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0e0906';
      ctx.fillText(f.text, f.x + 1, f.y + 2);
      ctx.fillStyle = f.gain ? '#4ade80' : '#f87171';
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    // 5. Active Pure-Canvas Overlay Modal
    if (this.activeModal) {
      this._renderModalOverlay(dt);
    }

    // 6. Notice Toast
    if (this.notices.length > 0) {
      const n = this.notices[0];
      this.recordText(n.msg);
      ctx.save();
      ctx.globalAlpha = Math.min(1, n.life * 2.5);
      ctx.font = `800 ${compact ? 12 : 13}px ${FONT_SANS}`;
      const lines = wrapLines(ctx, n.msg, Math.min(w - 40, 440));
      const tw = Math.min(w - 30, Math.max(180, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 34));
      const th = lines.length * 18 + 16;
      const tx = (w - tw) * 0.5;
      const ty = padY + hudH + 10;
      const borderCol = n.kind === 'warn' ? '#f87171' : n.kind === 'success' ? '#34d399' : '#e0b354';
      drawWoodPanel(ctx, tx, ty, tw, th, { radius: 10, border: borderCol });
      ctx.fillStyle = '#f8efd7';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      lines.forEach((l, i) => ctx.fillText(l, w * 0.5, ty + 16 + i * 18));
      ctx.restore();
    }

    // 7. Canvas Loading Curtain
    if (this.loadingFade > 0) {
      this._renderLoadingOverlay(w, h);
    }
  }

  _renderLoadingOverlay(w, h) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = this.loadingFade;
    const g = ctx.createRadialGradient(w * 0.5, h * 0.4, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
    g.addColorStop(0, '#2a1c12');
    g.addColorStop(1, '#0b0705');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const emb = getLoadedImage(getAssetUrlByKey('emblem'));
    if (emb && emb.naturalWidth > 0) {
      ctx.drawImage(emb, w * 0.5 - 38, h * 0.5 - 92, 76, 76);
    }
    const title = t('app.title');
    const sub = t('app.subtitle');
    const status = t('app.loading');
    this.recordText(title);
    this.recordText(status);

    ctx.fillStyle = '#f7d98b';
    ctx.font = `900 ${w < 500 ? 22 : 28}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText(title, w * 0.5, h * 0.5 + 8);
    ctx.fillStyle = '#d3c2a4';
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillText(sub, w * 0.5, h * 0.5 + 30);

    const bw = Math.min(260, w * 0.68);
    const bx = (w - bw) * 0.5;
    const by = h * 0.5 + 48;
    roundRectPath(ctx, bx, by, bw, 9, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    roundRectPath(ctx, bx, by, bw * this.loadingProgress, 9, 5);
    ctx.fillStyle = '#e0b354';
    ctx.fill();

    ctx.fillStyle = '#bfb09a';
    ctx.font = `600 12px ${FONT_SANS}`;
    ctx.fillText(status, w * 0.5, by + 26);
    ctx.restore();
  }

  _renderModalOverlay(dt) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const compact = w < 620 || h < 500;

    ctx.save();
    ctx.fillStyle = 'rgba(8, 5, 3, 0.72)';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    if (this.activeModal === 'menu') {
      const cw = Math.min(w - 24, 340);
      const ch = Math.min(h - 28, 300);
      const cx = (w - cw) * 0.5;
      const cy = (h - ch) * 0.5;
      this._modalCardRect = { x: cx, y: cy, w: cw, h: ch };
      this._modalBodyRect = { x: cx, y: cy + 56, w: cw, h: ch - 56 };
      drawWoodPanel(ctx, cx, cy, cw, ch, { radius: 14, rivets: true });

      ctx.fillStyle = '#f7d98b';
      ctx.font = `900 16px ${FONT_DISPLAY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(t('hud.menu'), cx + 18, cy + 28);
      this.drawButton('btn_modal_close', cx + cw - 86, cy + 12, 70, 32, t('modal.close'), {
        style: 'slate',
        fontSize: 12,
        onClick: () => this.closeModal()
      });

      const pad = 18;
      ctx.fillStyle = '#d4c3a3';
      ctx.font = `700 12px ${FONT_SANS}`;
      ctx.fillText(t('menu.lang'), cx + pad, cy + 68);
      this.recordText(t('menu.lang'));

      const langs = [
        ['en', 'EN'],
        ['es', 'ES'],
        ['zh', '中文']
      ];
      const lw = (cw - pad * 2 - 16) / 3;
      langs.forEach(([code, lbl], i) => {
        this.drawButton(`btn_lang_${code}`, cx + pad + i * (lw + 8), cy + 82, lw, 34, lbl, {
          style: getLang() === code ? 'brass' : 'slate',
          fontSize: 13,
          onClick: () => {
            this._hooks.onLanguageChange(code);
            this.closeModal();
          }
        });
      });

      const bgmLbl = `${t('menu.bgm')}: ${audioEngine.bgmEnabled ? t('menu.on') : t('menu.off')}`;
      this.drawButton('btn_menu_bgm', cx + pad, cy + 128, cw - pad * 2, 36, bgmLbl, {
        style: 'slate',
        fontSize: 13,
        onClick: () => {
          audioEngine.toggleBgm();
          this._hooks.onRefreshHud();
        }
      });

      this.drawButton('btn_menu_tutorial', cx + pad, cy + 174, cw - pad * 2, 36, t('menu.tutorial'), {
        style: 'slate',
        fontSize: 13,
        onClick: () => {
          this.closeModal();
          this._hooks.onReplayGuide();
        }
      });

      this.drawButton(
        'btn_menu_reset',
        cx + pad,
        cy + 220,
        cw - pad * 2,
        38,
        this.resetConfirmArmed ? t('menu.reset_confirm') : t('menu.reset'),
        {
          style: 'crimson',
          fontSize: 13,
          pulse: this.resetConfirmArmed,
          onClick: () => {
            if (!this.resetConfirmArmed) {
              this.resetConfirmArmed = true;
              this.showNotice(t('menu.reset_hint'), 'warn');
              if (this.resetConfirmTimer) clearTimeout(this.resetConfirmTimer);
              this.resetConfirmTimer = setTimeout(() => this.disarmResetConfirm(), 5000);
              return;
            }
            this.disarmResetConfirm();
            this.closeModal();
            this._hooks.onResetCareer();
          }
        }
      );
      return;
    }

    if (this.activeModal === 'bailout') {
      const cw = Math.min(w - 24, 420);
      const ch = 220;
      const cx = (w - cw) * 0.5;
      const cy = (h - ch) * 0.5;
      this._modalCardRect = { x: cx, y: cy, w: cw, h: ch };
      this._modalBodyRect = this._modalCardRect;
      drawWoodPanel(ctx, cx, cy, cw, ch, { radius: 14, rivets: true });

      ctx.fillStyle = '#f7d98b';
      ctx.font = `900 17px ${FONT_DISPLAY}`;
      ctx.textAlign = 'left';
      ctx.fillText(t('bailout.title'), cx + 20, cy + 32);
      this.recordText(t('bailout.title'));

      ctx.font = `600 13px ${FONT_SANS}`;
      ctx.fillStyle = '#f5ead7';
      const lines = wrapLines(ctx, t('bailout.body'), cw - 40);
      lines.forEach((l, i) => ctx.fillText(l, cx + 20, cy + 66 + i * 19));
      this.recordText(t('bailout.body'));

      const hasAd = !crazyBridge.adsDisabled;
      if (hasAd) {
        const bw = (cw - 50) * 0.5;
        this.drawButton('btn_claim_bailout', cx + 20, cy + ch - 62, bw, 42, t('bailout.btn'), {
          style: 'emerald',
          fontSize: 12,
          onClick: () => this._hooks.onClaimBailout?.(false)
        });
        this.drawButton('btn_claim_bailout_ad', cx + 30 + bw, cy + ch - 62, bw, 42, t('bailout.btn_ad'), {
          style: 'brass',
          fontSize: 12,
          onClick: () => this._hooks.onClaimBailout?.(true)
        });
      } else {
        this.drawButton('btn_claim_bailout', cx + 20, cy + ch - 62, cw - 40, 42, t('bailout.btn'), {
          style: 'emerald',
          fontSize: 13,
          onClick: () => this._hooks.onClaimBailout?.(false)
        });
      }
      return;
    }

    // Headered Scrollable Overlays: 'shop' | 'contracts' | 'gallery'
    const isWide = this.activeModal === 'gallery' || this.activeModal === 'contracts';
    const cw = Math.min(w - (compact ? 16 : 36), isWide ? 880 : 600);
    const ch = Math.min(h - (compact ? 16 : 32), isWide ? 640 : 480);
    const cx = (w - cw) * 0.5;
    const cy = (h - ch) * 0.5;
    const headH = this.activeModal === 'contracts' ? 76 : 62;
    this._modalCardRect = { x: cx, y: cy, w: cw, h: ch };
    const bodyRect = { x: cx + 10, y: cy + headH + 4, w: cw - 20, h: ch - headH - 14 };
    this._modalBodyRect = bodyRect;

    drawWoodPanel(ctx, cx, cy, cw, ch, { radius: 14, rivets: true });

    // Fixed Header (Close button never scrolls!)
    const titleStr =
      this.activeModal === 'shop'
        ? t('modal.shop_title')
        : this.activeModal === 'contracts'
          ? t('modal.contracts_title')
          : t('modal.gallery_title', { n: getGalleryCount(), max: getTotalRelicCount() });
    this.recordText(titleStr);

    if (this.activeModal === 'contracts') {
      const inspImg = getLoadedImage(getAssetUrlByKey('char_inspector_lin'));
      drawPortraitBadge(ctx, inspImg, cx + 16, cy + 12, 50);
      ctx.fillStyle = '#f7d98b';
      ctx.font = `900 ${compact ? 13 : 16}px ${FONT_DISPLAY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(titleStr, cx + 76, cy + 25, cw - 178);
      ctx.fillStyle = '#d3c2a4';
      ctx.font = `600 11px ${FONT_SANS}`;
      const subStr = `${t('modal.contracts_inspector')} · ${t('modal.contracts_seals', { n: gameState.guildSeals })}`;
      this.recordText(subStr);
      ctx.fillText(subStr, cx + 76, cy + 48, cw - 178);
    } else {
      ctx.fillStyle = '#f7d98b';
      ctx.font = `900 ${compact ? 14 : 17}px ${FONT_DISPLAY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(titleStr, cx + 18, cy + 26, cw - 116);
      if (this.activeModal === 'gallery') {
        const sub = t('modal.gallery_sub');
        this.recordText(sub);
        ctx.fillStyle = '#d3c2a4';
        ctx.font = `600 11px ${FONT_SANS}`;
        ctx.fillText(sub, cx + 18, cy + 47, cw - 116);
      }
    }

    this.drawButton('btn_modal_close', cx + cw - 86, cy + 14, 70, 34, t('modal.close'), {
      style: 'slate',
      fontSize: 12,
      onClick: () => this.closeModal()
    });

    ctx.strokeStyle = 'rgba(224, 179, 84, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + 14, cy + headH);
    ctx.lineTo(cx + cw - 14, cy + headH);
    ctx.stroke();

    // Clipped scrollable body
    ctx.save();
    ctx.beginPath();
    ctx.rect(bodyRect.x, bodyRect.y, bodyRect.w, bodyRect.h);
    ctx.clip();

    const startY = bodyRect.y + 8 - this.modalScrollY;
    let contentH = 0;

    if (this.activeModal === 'shop') {
      contentH = this._renderShopBody(bodyRect, startY);
    } else if (this.activeModal === 'contracts') {
      contentH = this._renderContractsBody(bodyRect, startY);
    } else if (this.activeModal === 'gallery') {
      contentH = this._renderGalleryBody(bodyRect, startY, dt);
    }

    this.modalScrollMax = Math.max(0, contentH - bodyRect.h + 16);
    if (this.modalScrollY > this.modalScrollMax) this.modalScrollY = this.modalScrollMax;
    ctx.restore();

    // Optional scrollbar indicator
    if (this.modalScrollMax > 0) {
      const trackH = bodyRect.h - 12;
      const thumbH = Math.max(28, trackH * (bodyRect.h / (bodyRect.h + this.modalScrollMax)));
      const thumbY = bodyRect.y + 6 + (trackH - thumbH) * (this.modalScrollY / this.modalScrollMax);
      roundRectPath(ctx, cx + cw - 7, thumbY, 4, thumbH, 2);
      ctx.fillStyle = 'rgba(224, 179, 84, 0.55)';
      ctx.fill();
    }
  }

  _renderShopBody(clip, y0) {
    const ctx = this.ctx;
    const bx = clip.x + 8;
    const bw = clip.w - 16;
    let curY = y0;

    const cards = [
      {
        id: 'btn_upgrade_tool',
        title: t('modal.tool_tier', { lv: gameState.toolTier }),
        desc: t('modal.tool_desc'),
        cost: STATE_TOOL_UPGRADE_COSTS[gameState.toolTier],
        onBuy: (cost) => {
          gameState.cash -= cost;
          gameState.toolTier += 1;
        }
      },
      {
        id: 'btn_upgrade_shop',
        title: t('modal.shop_tier', { lv: gameState.shopTier }),
        desc: t('modal.shop_desc'),
        cost: STATE_SHOP_UPGRADE_COSTS[gameState.shopTier],
        onBuy: (cost) => {
          gameState.cash -= cost;
          gameState.shopTier += 1;
        }
      }
    ];

    for (const c of cards) {
      drawParchmentCard(ctx, bx, curY, bw, 114, { radius: 11 });
      ctx.fillStyle = '#2a1a0d';
      ctx.font = `900 15px ${FONT_DISPLAY}`;
      ctx.textAlign = 'left';
      ctx.fillText(c.title, bx + 16, curY + 24, bw - 32);
      this.recordText(c.title);

      ctx.fillStyle = '#5c4128';
      ctx.font = `600 12px ${FONT_SANS}`;
      const lines = wrapLines(ctx, c.desc, bw - 32);
      lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, bx + 16, curY + 46 + i * 16));
      this.recordText(c.desc);

      const canBuy = !!(c.cost && gameState.cash >= c.cost);
      const btnLbl = c.cost ? t('modal.upgrade_btn', { cost: `$${c.cost.toLocaleString()}` }) : t('modal.maxed');
      this.drawButton(c.id, bx + 16, curY + 72, Math.min(220, bw - 32), 34, btnLbl, {
        style: canBuy ? 'emerald' : 'slate',
        disabled: !canBuy,
        clipRect: clip,
        fontSize: 12,
        onClick: () => {
          c.onBuy(c.cost);
          audioEngine.playCoin();
          this.spawnMoneyFloat(-c.cost, this.getHitRect('hud_cash'));
          saveStateNow();
          this._hooks.onRefreshHud();
        }
      });
      curY += 126;
    }
    return curY - y0;
  }

  _renderContractsBody(clip, y0) {
    const ctx = this.ctx;
    const bx = clip.x + 8;
    const bw = clip.w - 16;
    let curY = y0;

    ensureCommissionsPopulated();
    const byId = Object.fromEntries((CATALOG_V2.commissionTemplates || []).map((tpl) => [tpl.id, tpl]));
    const swapCost = getContractSwapCost();
    const useAdSwap = !crazyBridge.adsDisabled;

    gameState.commissions.forEach((ctr, idx) => {
      const tpl = byId[ctr.templateId];
      if (!tpl) return;
      drawParchmentCard(ctx, bx, curY, bw, 118, { radius: 11 });
      const rewardStr = t('modal.contract_reward', { cash: ctr.rewardCash.toLocaleString(), seals: ctr.rewardSeals });
      ctx.fillStyle = '#2a1a0d';
      ctx.font = `900 14px ${FONT_DISPLAY}`;
      ctx.textAlign = 'left';
      const hdr = `${pickText(tpl.title)} (${ctr.progress}/${ctr.targetCount})`;
      ctx.fillText(hdr, bx + 14, curY + 22, bw - 160);
      ctx.fillStyle = '#15803d';
      ctx.font = `800 12px ${FONT_SANS}`;
      ctx.textAlign = 'right';
      ctx.fillText(rewardStr, bx + bw - 14, curY + 22);
      ctx.textAlign = 'left';
      this.recordText(hdr);
      this.recordText(rewardStr);

      ctx.fillStyle = '#5c4128';
      ctx.font = `600 12px ${FONT_SANS}`;
      const desc = pickText(tpl.desc);
      wrapLines(ctx, desc, bw - 165).slice(0, 2).forEach((l, i) => ctx.fillText(l, bx + 14, curY + 44 + i * 16));
      this.recordText(desc);

      const pct = Math.max(0.05, Math.min(1, ctr.progress / Math.max(1, ctr.targetCount)));
      roundRectPath(ctx, bx + 14, curY + 86, bw - 178, 8, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fill();
      roundRectPath(ctx, bx + 14, curY + 86, (bw - 178) * pct, 8, 4);
      ctx.fillStyle = '#206b54';
      ctx.fill();

      const swapLbl = useAdSwap ? t('modal.contract_refresh_ad') : t('modal.contract_refresh', { cost: swapCost.toLocaleString() });
      const canSwap = useAdSwap || gameState.cash >= swapCost;
      this.drawButton(`btn_swap_contract_${idx}`, bx + bw - 152, curY + 64, 138, 34, swapLbl, {
        style: useAdSwap ? 'indigo' : 'parchment',
        disabled: !canSwap,
        clipRect: clip,
        fontSize: 11,
        onClick: () => {
          const doSwap = () => {
            refreshCommissionSlot(idx);
            audioEngine.playLoupeReveal(1.06);
            saveStateNow();
            this._hooks.onRefreshHud();
          };
          if (useAdSwap) {
            crazyBridge.requestRewardedAd({ onFinished: doSwap });
          } else if (gameState.cash >= swapCost) {
            gameState.cash -= swapCost;
            this.spawnMoneyFloat(-swapCost, this.getHitRect('hud_cash'));
            doSwap();
          }
        }
      });
      curY += 128;
    });

    // Alignment card
    const align = getAlignmentSummary(gameState.ext);
    drawWoodPanel(ctx, bx, curY, bw, 68, { radius: 10 });
    ctx.fillStyle = '#f7d98b';
    ctx.font = `800 12px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(t('modal.alignment_title'), bx + 14, curY + 18);
    ctx.fillStyle = '#6ee7b7';
    ctx.fillText(t('modal.alignment_orthodox', { n: align.orthodox }), bx + 14, curY + 38);
    ctx.fillStyle = '#f0abfc';
    ctx.textAlign = 'right';
    ctx.fillText(t('modal.alignment_syndicate', { n: align.syndicate }), bx + bw - 14, curY + 38);
    roundRectPath(ctx, bx + 14, curY + 50, bw - 28, 7, 4);
    ctx.fillStyle = '#9333ea';
    ctx.fill();
    roundRectPath(ctx, bx + 14, curY + 50, (bw - 28) * (align.orthodoxPct / 100), 7, 4);
    ctx.fillStyle = '#34d399';
    ctx.fill();
    curY += 78;

    // Master Charter Prestige
    const tier = gameState.ext?.prestigeTier || 0;
    const cost = getCharterCost(tier);
    drawWoodPanel(ctx, bx, curY, bw, 84, { radius: 10 });
    ctx.fillStyle = '#f7d98b';
    ctx.font = `900 14px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.fillText(t('modal.prestige_title', { tier }), bx + 14, curY + 24);
    ctx.fillStyle = '#d3c2a4';
    ctx.font = `600 12px ${FONT_SANS}`;
    ctx.fillText(t('modal.prestige_desc'), bx + 14, curY + 46, bw - 190);
    this.drawButton(
      'btn_buy_prestige_charter',
      bx + bw - 168,
      curY + 22,
      154,
      38,
      t('modal.prestige_btn', { cost: cost.toLocaleString() }),
      {
        style: gameState.cash >= cost ? 'brass' : 'slate',
        disabled: gameState.cash < cost,
        clipRect: clip,
        fontSize: 11,
        onClick: () => {
          if (gameState.cash < cost) return;
          gameState.cash -= cost;
          if (!gameState.ext) gameState.ext = { prestigeTier: 0 };
          gameState.ext.prestigeTier = (gameState.ext.prestigeTier || 0) + 1;
          audioEngine.playFanfare();
          crazyBridge.happytime();
          this.spawnMoneyFloat(-cost, this.getHitRect('hud_cash'));
          saveStateNow();
          this._hooks.onRefreshHud();
        }
      }
    );
    curY += 94;
    return curY - y0;
  }

  _renderGalleryBody(clip, y0, dt) {
    const ctx = this.ctx;
    const bx = clip.x + 8;
    const bw = clip.w - 16;
    let curY = y0;

    // 1. Live Walking Visitor Promenade Canvas strip
    const promH = 110;
    drawWoodPanel(ctx, bx, curY, bw, promH, { radius: 10 });
    drawGalleryPromenadeRect(ctx, bx + 4, curY + 4, bw - 8, promH - 8, dt);
    curY += promH + 10;

    // 2. 3 Interactive Showcase Pedestals
    pruneCuratedShowcase();
    const synergy = getShowcaseSynergy();
    ctx.fillStyle = '#f7d98b';
    ctx.font = `900 13px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.fillText(t('modal.showcase_title'), bx + 2, curY + 12);
    if (synergy.bonusPct > 0) {
      ctx.fillStyle = '#6ee7b7';
      ctx.font = `800 12px ${FONT_SANS}`;
      ctx.textAlign = 'right';
      ctx.fillText(`+${synergy.bonusPct}%`, bx + bw - 2, curY + 12);
    }
    curY += 24;

    const pedGap = 8;
    const pedW = (bw - pedGap * 2) / 3;
    const pedH = 88;
    const spareKeys = Object.keys(gameState.gallery).filter((k) => !gameState.curatedShowcase.includes(k));
    for (let idx = 0; idx < 3; idx++) {
      const px = bx + idx * (pedW + pedGap);
      const rk = gameState.curatedShowcase[idx];
      const relic = rk ? CATALOG_V2.relics[rk] : null;
      if (relic) {
        drawWoodPanel(ctx, px, curY, pedW, pedH, { radius: 10, border: '#fde68a' });
        const img = getLoadedImage(getRelicImageUrl(rk));
        if (img && img.naturalWidth > 0) {
          ctx.drawImage(img, px + 8, curY + 10, 44, 44);
        }
        ctx.fillStyle = '#f5ead7';
        ctx.font = `800 11px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(pickText(relic.titles), px + 58, curY + 24, pedW - 66);
        this.drawButton(`btn_pedestal_unfeat_${rk}`, px + 58, curY + 46, pedW - 68, 28, t('modal.showcase_remove'), {
          style: 'slate',
          fontSize: 10,
          clipRect: clip,
          onClick: () => {
            toggleShowcaseRelic(rk);
            saveStateNow();
          }
        });
      } else {
        const canPlace = spareKeys.length > 0;
        const lbl = canPlace ? t('modal.showcase_empty_click') : t('modal.showcase_empty');
        this.drawButton(`btn_empty_pedestal_${idx}`, px, curY, pedW, pedH, lbl, {
          style: canPlace ? 'brass' : 'slate',
          disabled: !canPlace,
          fontSize: 11,
          clipRect: clip,
          onClick: () => {
            if (!spareKeys.length) return;
            toggleShowcaseRelic(spareKeys[0]);
            audioEngine.playLoupeReveal(1.1);
            this.showNotice(
              t('modal.showcase_placed_toast', { title: pickText(CATALOG_V2.relics[spareKeys[0]]?.titles) }),
              'success'
            );
            saveStateNow();
          }
        });
      }
    }
    curY += pedH + 10;

    // 3. Visitor Ticket Vault
    const boxCash = gameState.ext?.ticketBoxCash || 0;
    if (boxCash > 0) {
      drawWoodPanel(ctx, bx, curY, bw, 48, { radius: 10, border: '#34d399' });
      ctx.fillStyle = '#6ee7b7';
      ctx.font = `800 12px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText(t('modal.ticket_vault_label', { amt: boxCash.toLocaleString() }), bx + 12, curY + 24, bw - 230);
      const show2x = !crazyBridge.adsDisabled;
      if (show2x) {
        this.drawButton('btn_claim_tickets', bx + bw - 216, curY + 8, 96, 32, t('modal.ticket_claim_1x', { amt: boxCash.toLocaleString() }), {
          style: 'emerald',
          fontSize: 10,
          clipRect: clip,
          onClick: () => this._hooks.onClaimTickets?.(false)
        });
        this.drawButton('btn_claim_tickets_ad', bx + bw - 114, curY + 8, 106, 32, t('modal.ticket_claim_2x_ad', { amt: (boxCash * 2).toLocaleString() }), {
          style: 'brass',
          fontSize: 10,
          clipRect: clip,
          onClick: () => this._hooks.onClaimTickets?.(true)
        });
      } else {
        this.drawButton('btn_claim_tickets', bx + bw - 120, curY + 8, 110, 32, t('modal.ticket_claim_1x', { amt: boxCash.toLocaleString() }), {
          style: 'emerald',
          fontSize: 11,
          clipRect: clip,
          onClick: () => this._hooks.onClaimTickets?.(false)
        });
      }
      curY += 58;
    }

    // 4. 10-Wing Grid of 60 Relics
    const cols = bw >= 640 ? 3 : bw >= 400 ? 2 : 1;
    const gap = 8;
    const cardW = (bw - gap * (cols - 1)) / cols;
    const cardH = 88;
    const completed = new Set(getCompletedWingIds());

    for (let chIdx = 0; chIdx < CATALOG_V2.districts.length; chIdx++) {
      const dist = CATALOG_V2.districts[chIdx];
      const ownCnt = dist.relicKeys.filter((k) => !!gameState.gallery[k]).length;
      ctx.fillStyle = completed.has(dist.id) ? '#6ee7b7' : '#f7d98b';
      ctx.font = `900 12px ${FONT_DISPLAY}`;
      ctx.textAlign = 'left';
      ctx.fillText(`${chIdx + 1}. ${pickText(dist.wingMeta)} (${ownCnt}/${dist.relicKeys.length})`, bx + 2, curY + 12);
      curY += 22;

      for (let i = 0; i < dist.relicKeys.length; i += cols) {
        for (let c = 0; c < cols; c++) {
          const rk = dist.relicKeys[i + c];
          if (!rk) continue;
          const relic = CATALOG_V2.relics[rk];
          const owned = gameState.gallery[rk];
          const gx = bx + c * (cardW + gap);
          drawWoodPanel(ctx, gx, curY, cardW, cardH, {
            radius: 9,
            border: owned ? 'rgba(52, 211, 153, 0.55)' : 'rgba(255, 255, 255, 0.12)'
          });
          if (owned) {
            const img = getLoadedImage(getRelicImageUrl(rk));
            if (img && img.naturalWidth > 0) {
              ctx.save();
              ctx.translate(gx + 26, curY + 34);
              if (isRelicSidewaysFlatlay(rk)) ctx.rotate(-Math.PI / 2);
              ctx.drawImage(img, -20, -20, 40, 40);
              ctx.restore();
            }
            ctx.fillStyle = '#f5ead7';
            ctx.font = `800 11px ${FONT_SANS}`;
            ctx.fillText(pickText(relic.titles), gx + 52, curY + 18, cardW - 60);
            ctx.fillStyle = '#6ee7b7';
            ctx.font = `700 10px ${FONT_SANS}`;
            ctx.fillText(`${owned.grade} · $${getRelicRoyalty(rk).toLocaleString()}${t('common.per_lot')}`, gx + 52, curY + 34, cardW - 60);

            const isFeat = gameState.curatedShowcase.includes(rk);
            const bwHalf = (cardW - 22) * 0.5;
            this.drawButton(`btn_gallery_feat_${rk}`, gx + 8, curY + 52, bwHalf, 28, isFeat ? t('modal.showcase_remove') : t('modal.showcase_add'), {
              style: isFeat ? 'brass' : 'slate',
              fontSize: 10,
              clipRect: clip,
              onClick: () => {
                toggleShowcaseRelic(rk);
                saveStateNow();
              }
            });
            const sellVal = Math.round((owned.value * 0.85) / 5) * 5;
            this.drawButton(`btn_gallery_sell_${rk}`, gx + 14 + bwHalf, curY + 52, bwHalf, 28, `$${sellVal.toLocaleString()}`, {
              style: 'emerald',
              fontSize: 10,
              clipRect: clip,
              onClick: () => {
                delete gameState.gallery[rk];
                pruneCuratedShowcase();
                gameState.cash += sellVal;
                audioEngine.playCoin();
                this.spawnMoneyFloat(sellVal, this.getHitRect('hud_cash'));
                saveStateNow();
                this._hooks.onRefreshHud();
              }
            });
          } else {
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.font = `700 11px ${FONT_SANS}`;
            ctx.fillText('???', gx + 14, curY + 30);
            ctx.fillStyle = 'rgba(255,255,255,0.18)';
            ctx.font = `600 10px ${FONT_SANS}`;
            ctx.fillText(pickText(relic.origins), gx + 14, curY + 50, cardW - 28);
          }
        }
        curY += cardH + gap;
      }
      curY += 6;
    }

    return curY - y0;
  }
}
