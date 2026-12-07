import { V4_IMAGES, loadImage, getLoadedImage } from './assets_manifest.js';

export const THEME = {
  bgDark: 0x160f0a,
  walnutDark: 0x20150e,
  walnutMid: 0x332116,
  walnutLight: 0x483020,
  brass: 0xc9963b,
  brassBright: 0xebca70,
  brassDark: 0x7d581b,
  emerald: 0x1b6948,
  emeraldBright: 0x278e62,
  emeraldDark: 0x10422d,
  crimson: 0x9c2e24,
  crimsonBright: 0xc94236,
  cream: 0xf7ebd2,
  creamBorder: 0x5c3d24,
  inkDark: 0x1d120a,
  textLight: 0xf9f1e2,
  textMuted: 0xcfb999,
  goldText: 0xf5d67b
};

const FONT_STACK = 'Georgia, "Trebuchet MS", "PingFang SC", "Microsoft YaHei", sans-serif';
const UI_FONT_STACK = '"Trebuchet MS", "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function easeOutCubic(t) {
  const k = 1 - clamp(t, 0, 1);
  return 1 - k * k * k;
}

function easeInOutCubic(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export class StageEngine {
  constructor() {
    this.PIXI = (typeof window !== 'undefined' && window.PIXI) || null;
    this.app = null;
    this.mountEl = null;

    this.rootLayer = null;
    this.cameraContainer = null;
    this.sceneContainer = null;
    this.transitionLayer = null;
    this.hudLayer = null;
    this.overlayLayer = null;
    this.modalLayer = null;
    this.loadingLayer = null;

    this.activeScene = null;
    this.activeSceneName = '';
    this.paused = false;

    // Camera / Juice state
    this._hitStopTimer = 0;
    this._trauma = 0;
    this._shakeTime = 0;
    this._camScale = 1;
    this._camScaleStart = 1;
    this._camScaleTarget = 1;
    this._camZoomDur = 0;
    this._camZoomElapsed = 0;
    this._camOffsetX = 0;
    this._camOffsetY = 0;

    // 2.5D Parallax state (strictly clamped <= 1.5% viewport w/h)
    this._pointerNormX = 0;
    this._pointerNormY = 0;
    this._parallaxX = 0;
    this._parallaxY = 0;

    // Smooth scene transition (0.45s horizontal glide + warm brass curtain wipe)
    this._transition = null;
    this._curtainGfx = null;

    // Texture cache
    this._textureCache = new Map();
    this._pendingLoads = new Map();

    // Layout & audit telemetry registries
    this._registeredTexts = new Map();       // id -> { textObj, maxW }
    this._registeredInteractives = new Map(); // id -> { target, onClick, enabled, isMain }
    this._overlayGetters = {
      toastRect: null,
      floatRects: null,
      cashRect: null
    };
    this._resizeListeners = new Set();
    this._tickListeners = new Set();

    // Layout snapshot
    this._layout = { w: 1280, h: 720, portrait: false, compact: false, safeTop: 56, safeBottom: 24 };
    this._onWindowResizeBound = () => this._handleResize();
    this._onPointerMoveBound = (e) => this._handleGlobalPointer(e);
  }

  async init(mountEl = null) {
    this.PIXI = (typeof window !== 'undefined' && window.PIXI) || null;
    if (!this.PIXI) {
      throw new Error('PIXI global not loaded. Ensure vendor/pixi.min.js is included before src/main.js.');
    }

    this.mountEl = mountEl
      || (typeof document !== 'undefined' && document.getElementById('stage-root'))
      || (typeof document !== 'undefined' && document.body);

    const w = Math.max(320, window.innerWidth || 1280);
    const h = Math.max(320, window.innerHeight || 720);

    const app = new this.PIXI.Application();
    const initOpts = {
      width: w,
      height: h,
      antialias: true,
      resolution: Math.min(2, window.devicePixelRatio || 1),
      autoDensity: true,
      backgroundColor: THEME.bgDark,
      backgroundAlpha: 1,
      resizeTo: window,
      preference: 'webgl'
    };

    try {
      await app.init(initOpts);
    } catch (_) {
      await app.init({ ...initOpts, preference: 'canvas' });
    }

    this.app = app;
    if (this.mountEl) {
      this.mountEl.innerHTML = '';
      this.mountEl.appendChild(app.canvas);
    }

    app.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    app.stage.eventMode = 'static';
    app.stage.hitArea = app.screen;

    // Layer hierarchy
    this.rootLayer = new this.PIXI.Container();
    this.cameraContainer = new this.PIXI.Container();
    this.sceneContainer = new this.PIXI.Container();
    this.transitionLayer = new this.PIXI.Container();
    this.hudLayer = new this.PIXI.Container();
    this.overlayLayer = new this.PIXI.Container();
    this.modalLayer = new this.PIXI.Container();
    this.loadingLayer = new this.PIXI.Container();

    this.cameraContainer.addChild(this.sceneContainer);
    this.rootLayer.addChild(
      this.cameraContainer,
      this.transitionLayer,
      this.hudLayer,
      this.overlayLayer,
      this.modalLayer,
      this.loadingLayer
    );
    app.stage.addChild(this.rootLayer);

    this._curtainGfx = new this.PIXI.Graphics();
    this._curtainGfx.visible = false;
    this.transitionLayer.addChild(this._curtainGfx);

    this._updateLayoutMetrics();

    window.addEventListener('resize', this._onWindowResizeBound);
    window.addEventListener('orientationchange', this._onWindowResizeBound);
    window.addEventListener('pointermove', this._onPointerMoveBound, { passive: true });

    app.ticker.add((ticker) => this._tick(ticker));
    return this;
  }

  getLayout() {
    this._updateLayoutMetrics();
    return { ...this._layout };
  }

  _updateLayoutMetrics() {
    const w = Math.max(320, Math.round((this.app && this.app.screen && this.app.screen.width) || window.innerWidth || 1280));
    const h = Math.max(320, Math.round((this.app && this.app.screen && this.app.screen.height) || window.innerHeight || 720));
    const portrait = h > w;
    const compact = Math.min(w, h) < 460 || w < 640;
    const landscapeMobile = !portrait && h <= 450;
    this._layout = {
      w,
      h,
      portrait,
      compact,
      landscapeMobile,
      safeTop: 56,
      safeBottom: 24,
      safeLeft: 12,
      safeRight: 12,
      scale: clamp(Math.min(w / 1280, h / 720), 0.55, 1.35)
    };
  }

  _handleResize() {
    if (!this.app) return;
    if (typeof this.app.resize === 'function') {
      try { this.app.resize(); } catch (_) {}
    }
    this.app.stage.hitArea = this.app.screen;
    const layout = this.getLayout();
    this._updateCameraTransform();
    if (this.activeScene && typeof this.activeScene.resize === 'function') {
      this.activeScene.resize(layout);
    }
    for (const fn of this._resizeListeners) {
      try { fn(layout); } catch (_) {}
    }
  }

  onResize(fn) {
    this._resizeListeners.add(fn);
    return () => this._resizeListeners.delete(fn);
  }

  onTick(fn) {
    this._tickListeners.add(fn);
    return () => this._tickListeners.delete(fn);
  }

  setPaused(flag) {
    this.paused = !!flag;
  }

  _handleGlobalPointer(e) {
    const { w, h } = this._layout;
    if (!w || !h) return;
    this._pointerNormX = clamp((e.clientX / w) * 2 - 1, -1, 1);
    this._pointerNormY = clamp((e.clientY / h) * 2 - 1, -1, 1);
  }

  // 2.5D Parallax Rig — strictly clamped <= 1.5% of viewport width/height
  getParallaxOffset(depth = 1.0) {
    const { w, h } = this._layout;
    const d = clamp(Number(depth) || 0, -1.5, 1.5);
    const maxDx = w * 0.015;
    const maxDy = h * 0.015;
    return {
      x: clamp(-this._parallaxX * maxDx * d, -maxDx, maxDx),
      y: clamp(-this._parallaxY * maxDy * d, -maxDy, maxDy)
    };
  }

  applyParallax(displayObj, depth = 1.0, baseX = 0, baseY = 0) {
    if (!displayObj) return;
    const off = this.getParallaxOffset(depth);
    displayObj.position.set(baseX + off.x, baseY + off.y);
  }

  // Juice helpers: Hit-Stop, Trauma Screen Shake, Camera Zoom
  triggerHitStop(durationSec = 0.08) {
    this._hitStopTimer = Math.max(this._hitStopTimer, clamp(durationSec, 0, 0.35));
  }

  addShake(trauma = 0.45) {
    this._trauma = clamp(this._trauma + Math.max(0, trauma), 0, 1);
  }

  zoomCamera(targetScale = 1.06, durationSec = 0.45) {
    this._camScaleStart = this._camScale;
    this._camScaleTarget = clamp(targetScale, 0.85, 1.35);
    this._camZoomDur = Math.max(0.01, durationSec);
    this._camZoomElapsed = 0;
  }

  resetCamera(durationSec = 0.35) {
    this.zoomCamera(1.0, durationSec);
  }

  _updateCameraTransform() {
    if (!this.cameraContainer) return;
    const { w, h } = this._layout;
    const shakeSq = this._trauma * this._trauma;
    const maxShakePx = Math.min(w, h) * 0.018;
    const sx = shakeSq * maxShakePx * Math.sin(this._shakeTime * 53.1);
    const sy = shakeSq * maxShakePx * Math.cos(this._shakeTime * 61.7);
    const rot = shakeSq * 0.014 * Math.sin(this._shakeTime * 47.3);

    this.cameraContainer.pivot.set(w * 0.5, h * 0.5);
    this.cameraContainer.position.set(w * 0.5 + sx + this._camOffsetX, h * 0.5 + sy + this._camOffsetY);
    this.cameraContainer.scale.set(this._camScale);
    this.cameraContainer.rotation = rot;
  }

  // Smooth 0.45s scene transition (horizontal glide + warm brass curtain wipe)
  transitionTo(nextScene, { name = '', instant = false, direction = 1, duration = 0.45 } = {}) {
    if (!this.sceneContainer) return;

    if (this._transition) {
      this._finishTransitionImmediately();
    }

    const layout = this.getLayout();
    this.resetCamera(0.2);

    if (instant || !this.activeScene) {
      this._unmountCurrentScene();
      const holder = new this.PIXI.Container();
      this.sceneContainer.addChild(holder);
      this.activeScene = nextScene;
      this.activeSceneName = name || (nextScene && nextScene.constructor && nextScene.constructor.name) || '';
      if (nextScene) {
        nextScene.mount(holder);
        nextScene.resize(layout);
      }
      return;
    }

    const oldScene = this.activeScene;
    const oldHolder = this.sceneContainer.children[0] || null;
    const newHolder = new this.PIXI.Container();
    newHolder.visible = false;
    this.sceneContainer.addChild(newHolder);

    this._transition = {
      oldScene,
      oldHolder,
      newScene: nextScene,
      newHolder,
      newName: name || (nextScene && nextScene.constructor && nextScene.constructor.name) || '',
      dir: direction >= 0 ? 1 : -1,
      duration: Math.max(0.25, duration),
      elapsed: 0,
      swapped: false
    };
  }

  _pruneDestroyedRegistrations() {
    for (const [id, rec] of this._registeredInteractives.entries()) {
      if (!rec.target || rec.target.destroyed) this._registeredInteractives.delete(id);
    }
    for (const [id, rec] of this._registeredTexts.entries()) {
      if (!rec.textObj || rec.textObj.destroyed) this._registeredTexts.delete(id);
    }
  }

  _unmountCurrentScene() {
    if (this.activeScene) {
      try { this.activeScene.unmount(); } catch (_) {}
      this.activeScene = null;
    }
    while (this.sceneContainer.children.length > 0) {
      const child = this.sceneContainer.removeChildAt(0);
      try { child.destroy({ children: true }); } catch (_) {}
    }
    this._pruneDestroyedRegistrations();
  }

  _finishTransitionImmediately() {
    const tr = this._transition;
    if (!tr) return;
    if (!tr.swapped) {
      try { tr.oldScene?.unmount(); } catch (_) {}
      if (tr.oldHolder && tr.oldHolder.parent) {
        tr.oldHolder.parent.removeChild(tr.oldHolder);
        try { tr.oldHolder.destroy({ children: true }); } catch (_) {}
      }
      tr.newHolder.visible = true;
      tr.newHolder.x = 0;
      this.activeScene = tr.newScene;
      this.activeSceneName = tr.newName;
      if (tr.newScene) {
        tr.newScene.mount(tr.newHolder);
        tr.newScene.resize(this.getLayout());
      }
    } else {
      tr.newHolder.x = 0;
    }
    this._curtainGfx.visible = false;
    this._curtainGfx.clear();
    this._transition = null;
  }

  _stepTransition(dt) {
    const tr = this._transition;
    if (!tr) return;
    const { w, h } = this._layout;
    tr.elapsed += dt;
    const p = clamp(tr.elapsed / tr.duration, 0, 1);

    // Phase 1 (0..0.5): glide old scene out + warm brass curtain sweeps across
    // Phase 2 (0.5..1.0): swap scenes at midpoint + glide new scene in + curtain clears
    if (p < 0.5) {
      const k = easeInOutCubic(p * 2);
      if (tr.oldHolder) {
        tr.oldHolder.x = -tr.dir * w * 0.22 * k;
      }
      this._drawBrassCurtain(w, h, k, tr.dir, true);
    } else {
      if (!tr.swapped) {
        tr.swapped = true;
        try { tr.oldScene?.unmount(); } catch (_) {}
        if (tr.oldHolder && tr.oldHolder.parent) {
          tr.oldHolder.parent.removeChild(tr.oldHolder);
          try { tr.oldHolder.destroy({ children: true }); } catch (_) {}
        }
        tr.newHolder.visible = true;
        this.activeScene = tr.newScene;
        this.activeSceneName = tr.newName;
        if (tr.newScene) {
          tr.newScene.mount(tr.newHolder);
          tr.newScene.resize(this.getLayout());
        }
      }
      const k = easeOutCubic((p - 0.5) * 2);
      tr.newHolder.x = tr.dir * w * 0.18 * (1 - k);
      this._drawBrassCurtain(w, h, 1 - k, tr.dir, false);
    }

    if (p >= 1) {
      tr.newHolder.x = 0;
      this._curtainGfx.visible = false;
      this._curtainGfx.clear();
      this._transition = null;
    }
  }

  _drawBrassCurtain(w, h, coverage, dir, entering) {
    const g = this._curtainGfx;
    g.visible = true;
    g.clear();
    const bandW = w * clamp(coverage, 0, 1);
    if (bandW <= 1) return;
    const x = entering
      ? (dir > 0 ? w - bandW : 0)
      : (dir > 0 ? 0 : w - bandW);

    g.rect(x, 0, bandW, h).fill({ color: 0x22150d, alpha: 0.96 });
    const edgeX = entering
      ? (dir > 0 ? x : x + bandW - 8)
      : (dir > 0 ? x + bandW - 8 : x);
    g.rect(edgeX, 0, 8, h).fill({ color: THEME.brass, alpha: 0.95 });
    g.rect(edgeX + (dir > 0 ? -3 : 8), 0, 3, h).fill({ color: THEME.brassBright, alpha: 0.7 });
  }

  _tick(ticker) {
    const rawDt = Math.min(0.05, Math.max(0.001, (ticker.deltaMS || 16.67) / 1000));
    const now = performance.now() / 1000;

    // Smooth parallax lerp
    const pLerp = Math.min(1, rawDt * 7.5);
    this._parallaxX += (this._pointerNormX - this._parallaxX) * pLerp;
    this._parallaxY += (this._pointerNormY - this._parallaxY) * pLerp;

    // Camera zoom tween
    if (this._camZoomDur > 0 && this._camZoomElapsed < this._camZoomDur) {
      this._camZoomElapsed = Math.min(this._camZoomDur, this._camZoomElapsed + rawDt);
      const t = easeOutCubic(this._camZoomElapsed / this._camZoomDur);
      this._camScale = this._camScaleStart + (this._camScaleTarget - this._camScaleStart) * t;
    }

    // Trauma decay
    if (this._trauma > 0) {
      this._shakeTime += rawDt;
      this._trauma = Math.max(0, this._trauma - rawDt * 1.85);
    }

    this._updateCameraTransform();

    // Transition step
    if (this._transition) {
      this._stepTransition(rawDt);
    }

    // Hit-stop freeze for crisp impact moments
    let simDt = rawDt;
    if (this._hitStopTimer > 0) {
      this._hitStopTimer = Math.max(0, this._hitStopTimer - rawDt);
      simDt = 0;
    }

    if (!this.paused && this.activeScene && typeof this.activeScene.update === 'function') {
      this.activeScene.update(simDt, now);
    }

    for (const fn of this._tickListeners) {
      try { fn(rawDt, now, this.paused); } catch (_) {}
    }
  }

  // Texture helper reading from assets_manifest.js with caching & fallback aliases
  getTexture(key) {
    if (!key) return this.PIXI.Texture.EMPTY;
    if (this._textureCache.has(key)) return this._textureCache.get(key);

    let resolvedKey = key;
    let img = getLoadedImage(key);
    if (!img && key.startsWith('relic_')) {
      const bare = key.slice(6);
      img = getLoadedImage(bare);
      if (img) resolvedKey = bare;
    } else if (!img && !key.startsWith('relic_') && V4_IMAGES && V4_IMAGES[`relic_${key}`]) {
      img = getLoadedImage(`relic_${key}`);
      if (img) resolvedKey = `relic_${key}`;
    }

    if (img) {
      const tex = this._makeTextureFromSource(img);
      this._cacheTextureWithLru(key, resolvedKey, tex);
      return tex;
    }

    // Kick off lazy load in background if key exists in manifest
    const loadKey = (V4_IMAGES && V4_IMAGES[key])
      ? key
      : (key.startsWith('relic_') && V4_IMAGES && V4_IMAGES[key.slice(6)] ? key.slice(6) : null);
    if (loadKey && !this._pendingLoads.has(loadKey)) {
      const p = loadImage(loadKey).then((loaded) => {
        this._pendingLoads.delete(loadKey);
        if (loaded) {
          const tex = this._makeTextureFromSource(loaded);
          this._cacheTextureWithLru(key, loadKey, tex);
        }
      }).catch(() => {
        this._pendingLoads.delete(loadKey);
      });
      this._pendingLoads.set(loadKey, p);
    }

    return this.PIXI.Texture.EMPTY;
  }

  _cacheTextureWithLru(primaryKey, secondaryKey, tex) {
    this._textureCache.set(primaryKey, tex);
    if (secondaryKey && secondaryKey !== primaryKey) {
      this._textureCache.set(secondaryKey, tex);
    }
    const canon = primaryKey.startsWith('relic_')
      ? primaryKey
      : (secondaryKey && secondaryKey.startsWith('relic_') ? secondaryKey : null);
    if (!canon || canon === 'relic_gramophone') return;
    if (!this._relicTexLru) this._relicTexLru = [];
    const idx = this._relicTexLru.indexOf(canon);
    if (idx >= 0) this._relicTexLru.splice(idx, 1);
    this._relicTexLru.push(canon);
    while (this._relicTexLru.length > 24) {
      const oldCanon = this._relicTexLru.shift();
      if (!oldCanon) break;
      const bare = oldCanon.slice(6);
      this._textureCache.delete(oldCanon);
      this._textureCache.delete(bare);
    }
  }

  async ensureTexture(key) {
    const existing = this.getTexture(key);
    if (existing && existing !== this.PIXI.Texture.EMPTY) return existing;
    const loadKey = (V4_IMAGES && V4_IMAGES[key])
      ? key
      : (key.startsWith('relic_') && V4_IMAGES && V4_IMAGES[key.slice(6)] ? key.slice(6) : key);
    try {
      const img = await loadImage(loadKey);
      if (img) {
        const tex = this._makeTextureFromSource(img);
        this._cacheTextureWithLru(key, loadKey, tex);
        return tex;
      }
    } catch (_) {}
    return this.PIXI.Texture.EMPTY;
  }

  registerTexture(key, imgOrCanvas) {
    if (!key || !imgOrCanvas) return this.PIXI.Texture.EMPTY;
    const tex = this._makeTextureFromSource(imgOrCanvas);
    this._textureCache.set(key, tex);
    return tex;
  }

  _makeTextureFromSource(source) {
    try {
      return this.PIXI.Texture.from(source);
    } catch (_) {
      if (this.PIXI.ImageSource) {
        return new this.PIXI.Texture({ source: new this.PIXI.ImageSource({ resource: source }) });
      }
      return this.PIXI.Texture.EMPTY;
    }
  }

  // Fit-cover background sprite helper for 2.5D backdrops
  fitBackgroundSprite(sprite, w, h, bleed = 1.04) {
    if (!sprite || !sprite.texture || !sprite.texture.width || !sprite.texture.height) return;
    const tw = sprite.texture.width;
    const th = sprite.texture.height;
    const s = Math.max((w * bleed) / tw, (h * bleed) / th);
    sprite.anchor.set(0.5);
    sprite.scale.set(s);
    sprite.position.set(w * 0.5, h * 0.5);
  }

  // =========================================================================
  // LAYOUT & TEXT AUDIT TELEMETRY REGISTRY (Spec Section 12.1)
  // =========================================================================

  registerText(id, textObj, maxW) {
    if (!id || !textObj) return;
    textObj.__shAuditId = id;
    textObj.__shMaxW = maxW;
    this._registeredTexts.set(id, { textObj, maxW });
  }

  unregisterText(id) {
    this._registeredTexts.delete(id);
  }

  registerInteractive(id, target, { onClick = null, enabled = true, isMain = false } = {}) {
    if (!id || !target) return;
    target.__shInteractiveId = id;
    this._registeredInteractives.set(id, { target, onClick, enabled: !!enabled, isMain: !!isMain });
  }

  setInteractiveEnabled(id, enabled) {
    const rec = this._registeredInteractives.get(id);
    if (rec) rec.enabled = !!enabled;
  }

  unregisterInteractive(id) {
    this._registeredInteractives.delete(id);
  }

  setOverlayRectProvider(kind, fn) {
    if (kind in this._overlayGetters) {
      this._overlayGetters[kind] = fn || null;
    }
  }

  _isNodeEffectivelyVisible(node) {
    if (!node || node.destroyed) return false;
    let cur = node;
    let reachedStage = false;
    while (cur) {
      if (!cur.visible || cur.alpha <= 0.02) return false;
      if (cur === this.app?.stage) {
        reachedStage = true;
        break;
      }
      cur = cur.parent;
    }
    return reachedStage;
  }

  _getLogicalBounds(node) {
    if (!node || node.destroyed) return null;
    try {
      const b = node.getBounds();
      if (!b) return null;
      const x = Number.isFinite(b.x) ? b.x : (b.minX || 0);
      const y = Number.isFinite(b.y) ? b.y : (b.minY || 0);
      const w = Number.isFinite(b.width) ? b.width : Math.max(0, (b.maxX || 0) - x);
      const h = Number.isFinite(b.height) ? b.height : Math.max(0, (b.maxY || 0) - y);
      return {
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
        w: Math.round(w * 10) / 10,
        h: Math.round(h * 10) / 10
      };
    } catch (_) {
      return null;
    }
  }

  getInteractiveRect(id) {
    const rec = this._registeredInteractives.get(id);
    if (!rec || !this._isNodeEffectivelyVisible(rec.target)) return null;
    const b = this._getLogicalBounds(rec.target);
    if (!b) return null;
    return { ...b, cx: b.x + b.w * 0.5, cy: b.y + b.h * 0.5, enabled: rec.enabled };
  }

  clickInteractive(id) {
    const rec = this._registeredInteractives.get(id);
    if (!rec || !rec.enabled || !this._isNodeEffectivelyVisible(rec.target)) return false;
    if (typeof rec.onClick === 'function') {
      rec.onClick();
      return true;
    }
    try {
      rec.target.emit('pointertap', { stopPropagation() {} });
      return true;
    } catch (_) {
      return false;
    }
  }

  getAuditReport() {
    const layout = this.getLayout();
    const texts = [];
    const seenTextNodes = new Set();

    // 1. Walk entire live PixiJS scene graph so ZERO visible Text can ever be missed
    const walk = (node) => {
      if (!node || node.destroyed || !node.visible || node.alpha <= 0.02) return;
      if (node instanceof this.PIXI.Text) {
        seenTextNodes.add(node);
        const content = String(node.text || '');
        if (content.trim().length > 0) {
          const b = this._getLogicalBounds(node);
          const actualW = b ? b.w : node.width;
          const id = node.__shAuditId || `text_${texts.length}`;
          const maxW = Number.isFinite(node.__shMaxW)
            ? node.__shMaxW
            : (node.style && node.style.wordWrap && node.style.wordWrapWidth
              ? node.style.wordWrapWidth
              : layout.w - 16);
          const hasEllipsis = content.includes('...') || content.includes('\u2026');
          const overflows = actualW > maxW + 1;
          texts.push({
            id,
            text: content,
            actualW: Math.round(actualW * 10) / 10,
            maxW: Math.round(maxW * 10) / 10,
            truncated: overflows || hasEllipsis,
            x: b ? b.x : 0,
            y: b ? b.y : 0,
            w: b ? b.w : 0,
            h: b ? b.h : 0
          });
        }
      }
      if (node.children && node.children.length > 0) {
        for (let i = 0; i < node.children.length; i++) {
          walk(node.children[i]);
        }
      }
    };
    if (this.app && this.app.stage) walk(this.app.stage);

    // 2. Collect all visible active interactive controls
    const interactives = [];
    const mainButtonRects = [];
    for (const [id, rec] of this._registeredInteractives.entries()) {
      if (!this._isNodeEffectivelyVisible(rec.target)) continue;
      const b = this._getLogicalBounds(rec.target);
      if (!b || (b.w <= 0 && b.h <= 0)) continue;
      const item = {
        id,
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        enabled: !!rec.enabled
      };
      interactives.push(item);
      if (rec.isMain) {
        mainButtonRects.push({ id, x: b.x, y: b.y, w: b.w, h: b.h });
      }
    }

    // 3. Collect overlay rects for Section 12.1 #4 overlap checks
    const toastRect = typeof this._overlayGetters.toastRect === 'function'
      ? this._overlayGetters.toastRect()
      : null;
    const floatRects = typeof this._overlayGetters.floatRects === 'function'
      ? (this._overlayGetters.floatRects() || [])
      : [];
    const cashRect = typeof this._overlayGetters.cashRect === 'function'
      ? this._overlayGetters.cashRect()
      : null;
    const focalRect = (this.activeScene && typeof this.activeScene.getFocalRect === 'function')
      ? this.activeScene.getFocalRect()
      : null;

    return {
      viewport: { w: layout.w, h: layout.h, portrait: layout.portrait, compact: layout.compact },
      sceneName: this.activeSceneName,
      texts,
      interactives,
      overlays: {
        toastRect,
        floatRects,
        cashRect,
        focalRect,
        mainButtonRects
      }
    };
  }

  // =========================================================================
  // TACTILE 2.5D UI WIDGET BUILDERS (Walnut / Brass / Emerald Illustrated Skin)
  // =========================================================================

  // Fit text cleanly inside maxW by scaling down slightly without ever truncating with '...'
  fitTextToWidth(textObj, maxW, minFontSize = 13) {
    if (!textObj || !Number.isFinite(maxW) || maxW <= 0) return;
    textObj.scale.set(1);
    textObj.__shMaxW = maxW;
    const safeMax = Math.max(12, maxW - 3);
    const baseSize = textObj.__shBaseFontSize || Number(textObj.style.fontSize) || 16;
    textObj.__shBaseFontSize = baseSize;
    textObj.style.fontSize = baseSize;

    // Measure natural width; step down fontSize first down to minFontSize, then gentle uniform scale if needed
    let curSize = baseSize;
    while (textObj.width > safeMax && curSize > minFontSize) {
      curSize = Math.max(minFontSize, curSize - 1);
      textObj.style.fontSize = curSize;
    }
    if (textObj.width > safeMax && textObj.width > 0) {
      const ratio = safeMax / textObj.width;
      textObj.scale.set(Math.max(0.62, ratio));
    }
  }

  // Spring pop helper reusable on buttons, rings, plaques, and tool icons
  _attachSpringBounce(target, applyScaleFn) {
    let timer = 0;
    let duration = 0.24;
    let amp = 0.16;
    const unsub = this.onTick((dt) => {
      if (target.destroyed) {
        unsub();
        return;
      }
      if (timer <= 0) return;
      timer = Math.max(0, timer - dt);
      const p = 1 - timer / duration;
      const s = timer > 0 ? 1 + Math.sin(p * Math.PI) * amp : 1;
      applyScaleFn(s);
    });
    return {
      trigger(peak = 1.18, dur = 0.24) {
        amp = Math.max(0.02, peak - 1);
        duration = Math.max(0.08, dur);
        timer = duration;
      },
      dispose: unsub
    };
  }

  createLabel(id, text = '', styleOpts = {}, maxW = 300) {
    const style = new this.PIXI.TextStyle({
      fontFamily: styleOpts.serif ? FONT_STACK : UI_FONT_STACK,
      fontSize: styleOpts.fontSize || 16,
      fontWeight: styleOpts.fontWeight || '700',
      fill: styleOpts.fill ?? THEME.textLight,
      align: styleOpts.align || 'center',
      dropShadow: styleOpts.dropShadow === false ? undefined : {
        color: 0x0b0603,
        alpha: 0.72,
        blur: 2,
        distance: 1.5,
        angle: Math.PI / 2
      },
      ...styleOpts
    });
    const txt = new this.PIXI.Text({ text: String(text), style });
    txt.__shBaseFontSize = style.fontSize;
    this.fitTextToWidth(txt, maxW, styleOpts.minFontSize || 13);
    if (id) this.registerText(id, txt, maxW);
    return txt;
  }

  createPanel({
    w = 320,
    h = 220,
    radius = 16,
    fill = THEME.walnutDark,
    alpha = 0.94,
    borderColor = THEME.brass,
    borderWidth = 2.5
  } = {}) {
    const container = new this.PIXI.Container();
    const bg = new this.PIXI.Graphics();
    container.addChild(bg);

    const draw = (pw, ph) => {
      const r = Math.min(10, radius);
      bg.clear();
      // Grounded drop shadow
      bg.roundRect(0, 5, pw, ph, r).fill({ color: 0x070402, alpha: 0.56 });
      // Mahogany outer frame
      bg.roundRect(0, 0, pw, ph, r)
        .fill({ color: fill, alpha })
        .stroke({ color: borderColor, width: Math.min(2, borderWidth), alpha: 0.92 });
      // Inner recessed matte field
      bg.roundRect(5, 5, Math.max(4, pw - 10), Math.max(4, ph - 10), Math.max(3, r - 3))
        .stroke({ color: 0x090502, width: 1.2, alpha: 0.65 });
      // Subtle brass corner L-brackets (antique trunk hardware)
      const bLen = Math.min(14, Math.floor(Math.min(pw, ph) * 0.12));
      const pad = 3;
      const col = THEME.brassBright;
      bg.moveTo(pad, pad + bLen).lineTo(pad, pad).lineTo(pad + bLen, pad)
        .moveTo(pw - pad - bLen, pad).lineTo(pw - pad, pad).lineTo(pw - pad, pad + bLen)
        .moveTo(pad, ph - pad - bLen).lineTo(pad, ph - pad).lineTo(pad + bLen, ph - pad)
        .moveTo(pw - pad - bLen, ph - pad).lineTo(pw - pad, ph - pad).lineTo(pw - pad, ph - pad - bLen)
        .stroke({ color: col, width: 1.4, alpha: 0.45 });
    };

    draw(w, h);
    container.resizePanel = (nw, nh) => draw(nw, nh);
    return container;
  }

  createButton({
    id,
    label = '',
    x = 0,
    y = 0,
    w = 156,
    h = 50,
    variant = 'emerald',
    fontSize = 17,
    iconTexture = null,
    isMain = true,
    onClick = null,
    audio = null
  } = {}) {
    const root = new this.PIXI.Container();
    let bw = Math.max(44, Math.round(w));
    let bh = Math.max(44, Math.round(h));
    let curVariant = variant;
    let enabled = true;
    let hovered = false;
    let pressed = false;
    let baseScale = 1;

    const bg = new this.PIXI.Graphics();
    root.addChild(bg);

    let iconSprite = null;
    if (iconTexture && iconTexture !== this.PIXI.Texture.EMPTY) {
      iconSprite = new this.PIXI.Sprite(iconTexture);
      iconSprite.anchor.set(0.5);
      root.addChild(iconSprite);
    }

    const txt = this.createLabel(
      id ? `${id}_txt` : null,
      label,
      {
        fontSize,
        fontWeight: '800',
        fill: THEME.textLight
      },
      Math.max(24, bw - 22)
    );
    txt.anchor.set(0.5);
    root.addChild(txt);

    const paletteFor = (v) => {
      if (v === 'emerald' || v === 'primary') {
        return { top: 0x3b9d72, base: THEME.emerald, rim: 0xc29947, shadow: 0x0a291b };
      }
      if (v === 'brass' || v === 'gold') {
        return { top: 0xe3b963, base: 0x9c6c20, rim: 0xf0d690, shadow: 0x3b2608 };
      }
      if (v === 'danger' || v === 'crimson') {
        return { top: 0xc94f44, base: THEME.crimson, rim: 0xd98c82, shadow: 0x3d0f0b };
      }
      if (v === 'ghost' || v === 'slate') {
        return { top: 0x5c422f, base: 0x2c1e15, rim: 0x8f6b40, shadow: 0x110b07 };
      }
      return { top: 0x5c422f, base: THEME.walnutDark, rim: 0x8f6b40, shadow: 0x110b07 };
    };

    const redraw = () => {
      const pal = paletteFor(curVariant);
      const r = Math.min(7, Math.round(bh * 0.18));
      const hw = bw * 0.5;
      const hh = bh * 0.5;
      bg.clear();

      // Grounded 3D base lip
      bg.roundRect(-hw, -hh + 3, bw, bh, r).fill({ color: pal.shadow, alpha: enabled ? 0.94 : 0.45 });
      // Matte hardware/baize plate body
      bg.roundRect(-hw, -hh, bw, bh, r)
        .fill({ color: enabled ? pal.base : 0x1d140e, alpha: enabled ? 0.98 : 0.72 })
        .stroke({
          color: enabled ? (hovered ? THEME.brassBright : pal.rim) : 0x4f3a27,
          width: enabled ? (hovered ? 2.0 : 1.5) : 1.0,
          alpha: enabled ? 0.92 : 0.42
        });

      if (enabled) {
        // Crisp 1px top specular edge + 1px bottom dark recess (no flat glossy blob)
        bg.moveTo(-hw + r, -hh + 1.5).lineTo(hw - r, -hh + 1.5)
          .stroke({ color: pal.top, width: 1.2, alpha: 0.65 });
        bg.moveTo(-hw + r, hh - 1.5).lineTo(hw - r, hh - 1.5)
          .stroke({ color: 0x080402, width: 1.2, alpha: 0.45 });
        // Subtle brass side-notch accents on main wide CTAs
        if (isMain && bw >= 110 && bh >= 44) {
          const capH = Math.round(bh * 0.38);
          bg.rect(-hw + 5, -capH * 0.5, 2, capH).fill({ color: pal.rim, alpha: 0.55 });
          bg.rect(hw - 7, -capH * 0.5, 2, capH).fill({ color: pal.rim, alpha: 0.55 });
        }
      }
      txt.alpha = enabled ? 1.0 : 0.52;

      // Position icon & label cleanly
      const padX = bw >= 110 ? 16 : 8;
      if (iconSprite && iconSprite.texture !== this.PIXI.Texture.EMPTY) {
        const iconSize = Math.min(bh * 0.56, 26);
        const s = iconSize / Math.max(1, Math.max(iconSprite.texture.width, iconSprite.texture.height));
        iconSprite.scale.set(s);
        if (txt.text && txt.text.trim().length > 0) {
          const maxTxtW = Math.max(24, bw - padX * 2 - iconSize - 8);
          this.fitTextToWidth(txt, maxTxtW, 13);
          const totalW = iconSize + 6 + txt.width;
          iconSprite.position.set(-totalW * 0.5 + iconSize * 0.5, 0);
          txt.position.set(iconSprite.x + iconSize * 0.5 + 6 + txt.width * 0.5, 0);
        } else {
          iconSprite.position.set(0, 0);
        }
      } else {
        const maxTxtW = Math.max(24, bw - padX * 2);
        this.fitTextToWidth(txt, maxTxtW, 13);
        txt.position.set(0, 0);
      }

      root.hitArea = new this.PIXI.Rectangle(-hw, -hh, bw, bh);
    };

    const applyScale = () => {
      if (!enabled) {
        root.scale.set(baseScale);
      } else if (pressed) {
        root.scale.set(baseScale * 0.94, baseScale * 0.96);
      } else if (hovered) {
        root.scale.set(baseScale * 1.035);
      } else {
        root.scale.set(baseScale);
      }
    };

    root.position.set(x, y);
    root.eventMode = 'static';
    root.cursor = 'pointer';

    root.on('pointerover', () => {
      if (!enabled) return;
      hovered = true;
      redraw();
      applyScale();
      audio?.playUiHover?.();
    });
    root.on('pointerout', () => {
      hovered = false;
      pressed = false;
      redraw();
      applyScale();
    });
    root.on('pointerdown', (e) => {
      e?.stopPropagation?.();
      if (!enabled) return;
      pressed = true;
      applyScale();
    });
    root.on('pointerup', (e) => {
      e?.stopPropagation?.();
      if (!enabled) return;
      const wasPressed = pressed;
      pressed = false;
      applyScale();
      if (wasPressed) {
        audio?.playUiClick?.();
        if (typeof onClick === 'function') onClick();
      }
    });
    root.on('pointerupoutside', () => {
      pressed = false;
      applyScale();
    });

    redraw();

    if (id) {
      this.registerInteractive(id, root, {
        onClick: () => {
          if (!enabled) return;
          audio?.playUiClick?.();
          if (typeof onClick === 'function') onClick();
        },
        enabled,
        isMain
      });
    }

    root.setLabel = (newLabel) => {
      txt.text = String(newLabel ?? '');
      redraw();
    };
    root.setVariant = (v) => {
      curVariant = v;
      redraw();
    };
    root.setEnabled = (flag) => {
      enabled = !!flag;
      root.cursor = enabled ? 'pointer' : 'default';
      if (id) this.setInteractiveEnabled(id, enabled);
      redraw();
      applyScale();
    };
    root.setSize = (nw, nh) => {
      bw = Math.max(44, Math.round(nw));
      bh = Math.max(44, Math.round(nh));
      redraw();
    };
    root.setBaseScale = (s) => {
      baseScale = s;
      applyScale();
    };
    root.setOnClick = (fn) => {
      onClick = fn;
    };
    root.destroyWidget = () => {
      if (id) {
        this.unregisterInteractive(id);
        this.unregisterText(`${id}_txt`);
      }
      if (root.parent) root.parent.removeChild(root);
      root.destroy({ children: true });
    };

    return root;
  }

  createCircleToolButton({
    id,
    iconTexture = null,
    radius = 32,
    active = false,
    locked = false,
    onClick = null,
    audio = null
  } = {}) {
    const root = new this.PIXI.Container();
    let rad = Math.max(24, Math.round(radius)); // diameter >= 48 >= 44px touch target
    let isActive = !!active;
    let isLocked = !!locked;
    let hovered = false;
    let pressed = false;
    let bounceScale = 1;

    const ringGfx = new this.PIXI.Graphics();
    root.addChild(ringGfx);

    const icon = new this.PIXI.Sprite(iconTexture || this.PIXI.Texture.EMPTY);
    icon.anchor.set(0.5);
    root.addChild(icon);

    const redraw = () => {
      ringGfx.clear();
      // Drop shadow
      ringGfx.circle(0, 4, rad + 1).fill({ color: 0x090502, alpha: 0.52 });

      if (isActive && !isLocked) {
        // Warm glowing brass halo
        ringGfx.circle(0, 0, rad + 6).fill({ color: THEME.brassBright, alpha: 0.24 });
        ringGfx.circle(0, 0, rad + 3).stroke({ color: THEME.brassBright, width: 2.5, alpha: 0.92 });
      }

      // Main circular medallion
      ringGfx.circle(0, 0, rad)
        .fill({ color: isActive ? THEME.walnutLight : THEME.walnutDark, alpha: isLocked ? 0.65 : 0.96 })
        .stroke({
          color: isLocked ? 0x614933 : (isActive || hovered ? THEME.brassBright : THEME.brass),
          width: isActive ? 3.2 : 2.2,
          alpha: isLocked ? 0.55 : 0.98
        });

      // Inner bevel
      ringGfx.circle(0, 0, Math.max(6, rad - 4))
        .stroke({ color: THEME.brassBright, width: 1, alpha: isLocked ? 0.08 : 0.28 });

      // Fit icon inside medallion
      if (icon.texture && icon.texture !== this.PIXI.Texture.EMPTY && icon.texture.width > 0) {
        const targetSize = rad * 1.38;
        const s = targetSize / Math.max(icon.texture.width, icon.texture.height);
        icon.scale.set(s);
        icon.tint = isLocked ? 0x261c14 : 0xffffff;
        icon.alpha = isLocked ? 0.55 : 1.0;
      }

      root.hitArea = new this.PIXI.Circle(0, 0, Math.max(24, rad + 4));
    };

    const applyScale = () => {
      const activeBoost = isActive && !isLocked ? 1.08 : 1.0;
      const hoverBoost = hovered && !isLocked ? 1.05 : 1.0;
      const pressBoost = pressed && !isLocked ? 0.93 : 1.0;
      root.scale.set(activeBoost * hoverBoost * pressBoost * bounceScale);
    };

    root.eventMode = 'static';
    root.cursor = isLocked ? 'default' : 'pointer';

    root.on('pointerover', () => {
      if (isLocked) return;
      hovered = true;
      redraw();
      applyScale();
      audio?.playUiHover?.();
    });
    root.on('pointerout', () => {
      hovered = false;
      pressed = false;
      redraw();
      applyScale();
    });
    root.on('pointerdown', (e) => {
      e?.stopPropagation?.();
      if (isLocked) return;
      pressed = true;
      applyScale();
    });
    root.on('pointerup', (e) => {
      e?.stopPropagation?.();
      if (isLocked) return;
      const wasPressed = pressed;
      pressed = false;
      applyScale();
      if (wasPressed) {
        audio?.playUiClick?.();
        if (typeof onClick === 'function') onClick();
      }
    });
    root.on('pointerupoutside', () => {
      pressed = false;
      applyScale();
    });

    redraw();
    applyScale();

    if (id) {
      this.registerInteractive(id, root, {
        onClick: () => {
          if (isLocked) return;
          audio?.playUiClick?.();
          if (typeof onClick === 'function') onClick();
        },
        enabled: !isLocked,
        isMain: true
      });
    }

    root.setActive = (flag) => {
      isActive = !!flag;
      redraw();
      applyScale();
    };
    root.setLocked = (flag) => {
      isLocked = !!flag;
      root.cursor = isLocked ? 'default' : 'pointer';
      if (id) this.setInteractiveEnabled(id, !isLocked);
      redraw();
      applyScale();
    };
    root.setRadius = (nr) => {
      rad = Math.max(24, Math.round(nr));
      redraw();
    };
    root.setIcon = (tex) => {
      icon.texture = tex || this.PIXI.Texture.EMPTY;
      redraw();
    };
    const bounceCtrl = this._attachSpringBounce(root, (s) => {
      bounceScale = s;
      applyScale();
    });

    root.setBounceScale = (s) => {
      bounceScale = s;
      applyScale();
    };
    root.bounce = (peak = 1.2, dur = 0.25) => bounceCtrl.trigger(peak, dur);
    root.destroyWidget = () => {
      bounceCtrl.dispose();
      if (id) this.unregisterInteractive(id);
      if (root.parent) root.parent.removeChild(root);
      root.destroy({ children: true });
    };

    return root;
  }

  createPricePlaque({
    id,
    label = '',
    valueText = '$0',
    w = 176,
    h = 54,
    accent = 'brass',
    valueFontSize = 23
  } = {}) {
    const root = new this.PIXI.Container();
    let pw = Math.max(96, Math.round(w));
    let ph = Math.max(44, Math.round(h));
    let curAccent = accent;

    const bg = new this.PIXI.Graphics();
    root.addChild(bg);

    const captionTxt = this.createLabel(
      id ? `${id}_cap` : null,
      label,
      { fontSize: 13, fontWeight: '700', fill: THEME.textMuted },
      Math.max(40, pw - 20)
    );
    captionTxt.anchor.set(0.5);
    root.addChild(captionTxt);

    const valTxt = this.createLabel(
      id ? `${id}_val` : null,
      valueText,
      {
        fontSize: Math.max(22, valueFontSize),
        fontWeight: '900',
        fill: THEME.goldText,
        serif: true
      },
      Math.max(48, pw - 20)
    );
    valTxt.anchor.set(0.5);
    root.addChild(valTxt);

    const redraw = () => {
      const hw = pw * 0.5;
      const hh = ph * 0.5;
      const border = curAccent === 'emerald'
        ? THEME.emeraldBright
        : (curAccent === 'crimson' ? THEME.crimsonBright : THEME.brass);
      bg.clear();
      bg.roundRect(-hw, -hh + 3, pw, ph, 7).fill({ color: 0x070402, alpha: 0.55 });
      bg.roundRect(-hw, -hh, pw, ph, 7)
        .fill({ color: 0x18100b, alpha: 0.96 })
        .stroke({ color: border, width: 1.8, alpha: 0.92 });
      bg.roundRect(-hw + 4, -hh + 4, pw - 8, ph - 8, 4)
        .stroke({ color: 0x453020, width: 1, alpha: 0.65 });

      const hasCaption = Boolean(captionTxt.text && captionTxt.text.trim().length > 0);
      captionTxt.visible = hasCaption;
      if (hasCaption) {
        this.fitTextToWidth(captionTxt, Math.max(40, pw - 18), 12);
        this.fitTextToWidth(valTxt, Math.max(48, pw - 18), 16);
        captionTxt.position.set(0, -hh + 14);
        valTxt.position.set(0, hh - 18);
      } else {
        this.fitTextToWidth(valTxt, Math.max(48, pw - 18), 16);
        valTxt.position.set(0, 0);
      }
    };

    redraw();

    root.setValue = (text, color = null) => {
      valTxt.text = String(text ?? '');
      if (color !== null) valTxt.style.fill = color;
      redraw();
    };
    root.setLabel = (text) => {
      captionTxt.text = String(text ?? '');
      redraw();
    };
    root.setAccent = (a) => {
      curAccent = a;
      redraw();
    };
    const bounceCtrl = this._attachSpringBounce(root, (s) => {
      root.scale.set(s);
    });

    root.setSize = (nw, nh) => {
      pw = Math.max(96, Math.round(nw));
      ph = Math.max(44, Math.round(nh));
      redraw();
    };
    root.bounce = (peak = 1.12, dur = 0.22) => bounceCtrl.trigger(peak, dur);
    root.destroyWidget = () => {
      bounceCtrl.dispose();
      if (id) {
        this.unregisterText(`${id}_cap`);
        this.unregisterText(`${id}_val`);
      }
      if (root.parent) root.parent.removeChild(root);
      root.destroy({ children: true });
    };

    return root;
  }

  createSpeechBubble({
    id,
    text = '',
    maxW = 170,
    fontSize = 14,
    tailSide = 'bottom',
    bgColor = THEME.cream,
    textColor = THEME.inkDark
  } = {}) {
    const root = new this.PIXI.Container();
    let curMaxW = Math.max(70, maxW);
    let curTail = tailSide;

    const bg = new this.PIXI.Graphics();
    root.addChild(bg);

    const txt = this.createLabel(
      id ? `${id}_txt` : null,
      text,
      {
        fontSize,
        fontWeight: '800',
        fill: textColor,
        dropShadow: false
      },
      curMaxW - 22
    );
    txt.anchor.set(0.5);
    root.addChild(txt);

    const redraw = () => {
      this.fitTextToWidth(txt, Math.max(44, curMaxW - 22), 13);
      const bw = Math.max(66, Math.ceil(txt.width + 24));
      const bh = Math.max(32, Math.ceil(txt.height + 14));
      const hw = bw * 0.5;
      const hh = bh * 0.5;

      bg.clear();
      // Drop shadow
      bg.roundRect(-hw, -hh + 3, bw, bh, 12).fill({ color: 0x090502, alpha: 0.35 });
      // Parchment body
      bg.roundRect(-hw, -hh, bw, bh, 12)
        .fill({ color: bgColor, alpha: 0.98 })
        .stroke({ color: THEME.creamBorder, width: 2, alpha: 0.95 });

      // Pointer tail
      if (curTail === 'bottom') {
        bg.moveTo(-7, hh - 1).lineTo(0, hh + 9).lineTo(7, hh - 1).closePath()
          .fill({ color: bgColor, alpha: 0.98 })
          .stroke({ color: THEME.creamBorder, width: 2, alpha: 0.95 });
        bg.rect(-6, hh - 3, 12, 4).fill({ color: bgColor, alpha: 1 });
      } else if (curTail === 'left') {
        bg.moveTo(-hw + 1, -6).lineTo(-hw - 9, 0).lineTo(-hw + 1, 6).closePath()
          .fill({ color: bgColor, alpha: 0.98 })
          .stroke({ color: THEME.creamBorder, width: 2, alpha: 0.95 });
        bg.rect(-hw - 1, -5, 4, 10).fill({ color: bgColor, alpha: 1 });
      } else if (curTail === 'right') {
        bg.moveTo(hw - 1, -6).lineTo(hw + 9, 0).lineTo(hw - 1, 6).closePath()
          .fill({ color: bgColor, alpha: 0.98 })
          .stroke({ color: THEME.creamBorder, width: 2, alpha: 0.95 });
        bg.rect(hw - 3, -5, 4, 10).fill({ color: bgColor, alpha: 1 });
      }

      txt.position.set(0, 0);
      root.__bubbleWidth = bw;
      root.__bubbleHeight = bh;
    };

    redraw();

    root.setText = (str, newMaxW = null) => {
      if (newMaxW) curMaxW = Math.max(70, newMaxW);
      txt.text = String(str ?? '');
      redraw();
    };
    root.setTail = (side) => {
      curTail = side;
      redraw();
    };
    root.destroyWidget = () => {
      if (id) this.unregisterText(`${id}_txt`);
      if (root.parent) root.parent.removeChild(root);
      root.destroy({ children: true });
    };

    return root;
  }

  createProgressRing({
    id,
    radius = 34,
    thickness = 7,
    showLabel = true,
    fontSize = 15,
    fillColor = THEME.emeraldBright
  } = {}) {
    const root = new this.PIXI.Container();
    let rad = Math.max(22, radius);
    let thick = Math.max(4, thickness);
    let ratio = 0;
    let arcColor = fillColor;

    const gfx = new this.PIXI.Graphics();
    root.addChild(gfx);

    const txt = this.createLabel(
      id ? `${id}_pct` : null,
      '0%',
      { fontSize, fontWeight: '900', fill: THEME.textLight },
      Math.max(36, (rad - thick) * 1.9)
    );
    txt.anchor.set(0.5);
    txt.visible = !!showLabel;
    root.addChild(txt);

    const redraw = () => {
      gfx.clear();
      // Backplate medallion
      gfx.circle(0, 2, rad + 3).fill({ color: 0x090502, alpha: 0.45 });
      gfx.circle(0, 0, rad + 2)
        .fill({ color: THEME.walnutDark, alpha: 0.92 })
        .stroke({ color: THEME.brass, width: 2, alpha: 0.9 });

      // Track groove
      const trackR = rad - thick * 0.5 - 2;
      gfx.circle(0, 0, trackR).stroke({ color: 0x170e09, width: thick, alpha: 0.9 });

      // Active arc from 12 o'clock clockwise
      const clamped = clamp(ratio, 0, 1);
      if (clamped > 0.004) {
        const startA = -Math.PI * 0.5;
        const endA = startA + Math.PI * 2 * clamped;
        gfx.arc(0, 0, trackR, startA, endA)
          .stroke({ color: arcColor, width: thick, cap: 'round', alpha: 1 });
      }
    };

    redraw();

    root.setProgress = (r01, labelOverride = null, colorOverride = null) => {
      ratio = clamp(Number(r01) || 0, 0, 1);
      if (colorOverride !== null) arcColor = colorOverride;
      if (showLabel) {
        txt.text = labelOverride !== null ? String(labelOverride) : `${Math.round(ratio * 100)}%`;
        this.fitTextToWidth(txt, Math.max(36, (rad - thick) * 1.9), 13);
      }
      redraw();
    };
    const bounceCtrl = this._attachSpringBounce(root, (s) => {
      root.scale.set(s);
    });

    root.setRadius = (nr) => {
      rad = Math.max(22, nr);
      redraw();
    };
    root.bounce = (peak = 1.16, dur = 0.22) => bounceCtrl.trigger(peak, dur);
    root.destroyWidget = () => {
      bounceCtrl.dispose();
      if (id) this.unregisterText(`${id}_pct`);
      if (root.parent) root.parent.removeChild(root);
      root.destroy({ children: true });
    };

    return root;
  }

  destroy() {
    window.removeEventListener('resize', this._onWindowResizeBound);
    window.removeEventListener('orientationchange', this._onWindowResizeBound);
    window.removeEventListener('pointermove', this._onPointerMoveBound);
    this._unmountCurrentScene();
    this._registeredTexts.clear();
    this._registeredInteractives.clear();
    this._textureCache.clear();
    if (this.app) {
      try {
        this.app.destroy({ removeView: true, releaseGlobalResources: true });
      } catch (_) {}
      this.app = null;
    }
  }
}
