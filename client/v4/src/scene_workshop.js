/**
 * Storage Hunter: Clean & Flip — V4 Workshop Scene (2.5D Illustrated Stage)
 *
 * Core tactile restoration experience (Spec Sections 4, 5.2, 7, 8):
 * - Full-bleed sunlit leather workbench with subtle <=1.5% 2.5D parallax & warm key-light glow
 * - 3 distinct offscreen-masked grime layers (mud -> oxidation/rust -> aged matte haze)
 *   strictly clipped to the relic's opaque alpha silhouette
 * - 32x32 alpha-weighted coverage grid (transparent pixels never counted)
 * - 2-3 strokes per spot calibration with radius & power upgrade multipliers
 * - Physical tool cursor compression (-3%), velocity-vector tilt, wet trails & material particles
 * - 25/50/75% ascending quarter dings + ring bounce; 92% 0.4s wind-sweep auto-finish + auto-switch
 * - Gentle scratch penalty when buffing over uncleaned rust (icon-only warning, no text box)
 * - Stage-0 figure-8 animated hand-sponge onboarding (fades on first touch/drag)
 * - 3-second Climax Reveal Finale (0.08s hit-stop -> 6% zoom + diagonal golden sheen ->
 *   Grade Seal slam + shake -> rolling value counter + coin ticks -> glowing Take to Sell CTA)
 */

import { V4_IMAGES, getLoadedImage, loadImage } from './assets_manifest.js';
import { getRelic, getRelicTitle, PROVENANCE_AFFIXES, HIDDEN_CACHES } from './catalog_v4.js';
import { t, getLang, formatMoney } from './i18n.js';
import {
  gameState,
  getUpgradeEffect,
  computeGrade,
  computeAppraisedValue,
  recordCollection,
  recordTrickStat,
  evaluateCommissions,
  scheduleSave,
  saveStateNow
} from './state.js';
import { audioEngine } from './audio.js';
import { crazyBridge } from './sdk.js';
import { THEME } from './stage_engine.js';

const CANVAS_SIZE = 720;
const RELIC_PAD = 40;
const RELIC_BOX = CANVAS_SIZE - RELIC_PAD * 2; // 640px
const GRID_N = 32;
const GRID_CELLS = GRID_N * GRID_N;
const CELL_PX = RELIC_BOX / GRID_N; // 20px

const AUTO_FINISH_THRESHOLD = 0.92;
const WIND_SWEEP_DURATION = 0.4;
const WET_TRAIL_LIFETIME = 0.6;
const CLIMAX_TOTAL_DURATION = 2.75;

const LAYER_ORDER = ['grime', 'rust', 'polish'];
const TOOL_FOR_LAYER = { grime: 'sponge', rust: 'brush', polish: 'polish' };
const LAYER_FOR_TOOL = { sponge: 'grime', brush: 'rust', polish: 'polish', uv: 'grime' };
const TOOL_IMAGE_KEYS = {
  sponge: 'tool_sponge',
  brush: 'tool_brass_brush',
  polish: 'tool_buff_wheel',
  uv: 'tool_uv_loupe'
};
const LAYER_COLORS = {
  grime: 0x4fd1c5,
  rust: 0xe69c3a,
  polish: 0xf4cf76,
  uv: 0xa855f7
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function easeOutCubic(x) {
  const k = 1 - clamp(x, 0, 1);
  return 1 - k * k * k;
}

function easeOutBack(x) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const k = clamp(x, 0, 1) - 1;
  return 1 + c3 * k * k * k + c1 * k * k;
}

function makeRng(seed) {
  let s = (Number(seed) >>> 0) || 1915;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeOffscreenCanvas(size = CANVAS_SIZE, willRead = false) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d', willRead ? { willReadFrequently: true } : undefined);
  return [c, ctx];
}

function createCanvasTexture(PIXI, canvas) {
  if (PIXI.CanvasSource) {
    const source = new PIXI.CanvasSource({ resource: canvas, antialias: true });
    return new PIXI.Texture({ source });
  }
  return PIXI.Texture.from(canvas);
}

function sliceSheetFrames(PIXI, baseTex, cols = 4, rows = 2) {
  if (!baseTex || baseTex === PIXI.Texture.EMPTY || !baseTex.source) return [];
  const bw = baseTex.width || baseTex.source.width || 0;
  const bh = baseTex.height || baseTex.source.height || 0;
  if (bw < cols || bh < rows) return [];
  const fw = Math.floor(bw / cols);
  const fh = Math.floor(bh / rows);
  const frames = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      frames.push(new PIXI.Texture({
        source: baseTex.source,
        frame: new PIXI.Rectangle(c * fw, r * fh, fw, fh)
      }));
    }
  }
  return frames;
}

export class SceneWorkshop {
  constructor(engine, audioOrOpts = null, hooks = null) {
    this.engine = engine;
    this.PIXI = engine.PIXI;

    // Support both new SceneWorkshop(engine, audio, hooks) and new SceneWorkshop(engine, opts)
    const isAudioArg = audioOrOpts && (
      typeof audioOrOpts.updateScrub === 'function' ||
      typeof audioOrOpts.playUiClick === 'function'
    );
    const opts = isAudioArg ? (hooks || {}) : (audioOrOpts || {});
    this.audio = isAudioArg ? audioOrOpts : (opts.audio || audioEngine);
    this.sdk = opts.sdk || crazyBridge;
    this.hooks = {
      switchScene: opts.switchScene || null,
      openUpgradeModal: opts.openUpgradeModal || null,
      showToast: opts.showToast || opts.onShowToast || null,
      spawnCashFloat: opts.spawnCashFloat || null,
      syncCash: opts.syncCash || null,
      getCashPillRect: opts.getCashPillRect || null
    };
    this.onProceedToCounter = opts.onProceedToCounter || opts.onComplete || opts.onSell || null;
    this.onShowToast = this.hooks.showToast || (() => {});

    // Scene graph containers
    this.root = null;
    this.bgLayer = null;
    this.lightLayer = null;
    this.relicLayer = null;
    this.trailLayer = null;
    this.particleLayer = null;
    this.fxOverlayLayer = null;
    this.uiLayer = null;
    this.cursorLayer = null;

    // Visual nodes
    this.bgSprite = null;
    this.keyLightSprite = null;
    this.relicShadowSprite = null;
    this.relicSprite = null;
    this.sheenSprite = null;
    this.wetTrailGfx = null;
    this.handGuideContainer = null;
    this.handGuideSprite = null;
    this.handGuideHalo = null;
    this.toolCursorContainer = null;
    this.toolCursorSprite = null;
    this.scratchWarnContainer = null;
    this.scratchWarnGfx = null;
    this.gradeStampSprite = null;
    this.gradeStampGlow = null;
    this.uvHintGfx = null;
    this.uvBtnPulseGfx = null;
    this.uvBeamGfx = null;
    this.uvMarkSprite = null;
    this.cacheSeamSprite = null;
    this.cacheGlintGfx = null;
    this.cachePopSprite = null;

    // UI widgets
    this.toolButtons = {};
    this.progressRing = null;
    this.toolPillContainer = null;
    this.toolPillBg = null;
    this.toolPillText = null;
    this.valuePlaque = null;
    this.sellBtn = null;
    this.stampGenuineBtn = null;
    this.stampReplicaBtn = null;

    // Offscreen canvases for 3-layer silhouette-clipped scrubbing
    this.maskCvs = null;
    this.maskCtx = null;
    this.cleanCvs = null;
    this.cleanCtx = null;
    this.grimeCvs = null;
    this.grimeCtx = null;
    this.rustCvs = null;
    this.rustCtx = null;
    this.hazeCvs = null;
    this.hazeCtx = null;
    this.lusterCvs = null;
    this.lusterCtx = null;
    this.compositeCvs = null;
    this.compositeCtx = null;
    this.sheenCvs = null;
    this.sheenCtx = null;
    this.keyLightCvs = null;
    this.keyLightCtx = null;
    this.relicShadowCvs = null;
    this.relicShadowCtx = null;
    this.shadowTintCvs = null;
    this.shadowTintCtx = null;

    this.compositeTex = null;
    this.sheenTex = null;
    this.keyLightTex = null;
    this.relicShadowTex = null;
    this.fxFrames = { foam: [], rust: [], polish: [] };
    this.ownedSubTextures = [];

    // Alpha silhouette & 32x32 weighted coverage grid
    this.relicImg = null;
    this.relicDrawRect = [RELIC_PAD, RELIC_PAD, RELIC_BOX, RELIC_BOX];
    this.alphaPixels = null;
    this.objCellWeight = new Float64Array(GRID_CELLS);
    this.layerMax = {
      grime: new Float64Array(GRID_CELLS),
      rust: new Float64Array(GRID_CELLS),
      polish: new Float64Array(GRID_CELLS)
    };
    this.layerCur = {
      grime: new Float64Array(GRID_CELLS),
      rust: new Float64Array(GRID_CELLS),
      polish: new Float64Array(GRID_CELLS)
    };
    this.scratchesList = [];

    // Gameplay & tactile state
    this.mounted = false;
    this.surfacesReady = false;
    this.compositeDirty = false;
    this.activeTool = 'sponge';
    this.unlockedTools = { sponge: true, brush: false, polish: false, uv: false };
    this.layerProgress = { grime: 0, rust: 0, polish: 0 };
    this.layerCleared = { grime: false, rust: false, polish: false };
    this.quarterChimed = { grime: 0, rust: 0, polish: 0 };
    this.phase = 'scrubbing'; // 'scrubbing' | 'wind_sweep' | 'climax' | 'ready'
    this.inspectCanvasPos = { cx: 360, cy: 360 };
    this.cacheCanvasPos = { cx: 430, cy: 430 };
    this.cachePopTimer = 0;
    this._lastDirtyUvToastAt = 0;
    this._uvAutoSweep = null;
    this._uvReleaseTimer = 0;
    this._uvLastScreen = null;
    this._batchedScrubDirty = null;

    // Wind-sweep auto-finish state
    this.windSweep = null;

    // Climax choreography state
    this.climax = null;

    // FTUE hand guide state
    this.ftueActive = false;
    this.ftueAlpha = 0;
    this.ftueTime = 0;

    // Pointer / physical tool cursor state
    this.isPointerDown = false;
    this.pointerInsideStage = false;
    this.pointerScreenX = 0;
    this.pointerScreenY = 0;
    this.lastScrubCanvasX = -1;
    this.lastScrubCanvasY = -1;
    this.cursorX = 0;
    this.cursorY = 0;
    this.cursorRot = 0;
    this.cursorScale = 1;
    this.cursorVelX = 0;
    this.cursorVelY = 0;
    this.lastMoveTime = 0;
    this.isScrubbingRelic = false;
    this.lastScratchWarnTime = 0;
    this.scratchWarnTimer = 0;

    // Ambient dust motes, wet trails & particles
    this.dustMotes = [];
    this.wetTrails = [];
    this.particles = [];
    this.particlePool = [];

    // Cached layout geometry
    this.layout = this.engine.getLayout();
    this.relicScreen = { cx: 640, cy: 330, size: 420, x: 430, y: 120, w: 420, h: 420 };

    // Bound event handlers
    this._onPointerDownBound = (e) => this._handlePointerDown(e);
    this._onPointerMoveBound = (e) => this._handlePointerMove(e);
    this._onPointerUpBound = () => this._handlePointerUp();
    this._onPointerLeaveBound = () => this._handlePointerLeave();
  }

  mount(container) {
    this.mounted = true;
    this.root = new this.PIXI.Container();
    container.addChild(this.root);

    // Layer ordering (bottom to top)
    this.bgLayer = new this.PIXI.Container();
    this.lightLayer = new this.PIXI.Container();
    this.relicLayer = new this.PIXI.Container();
    this.trailLayer = new this.PIXI.Container();
    this.particleLayer = new this.PIXI.Container();
    this.fxOverlayLayer = new this.PIXI.Container();
    this.uiLayer = new this.PIXI.Container();
    this.cursorLayer = new this.PIXI.Container();

    for (const nonInteractiveLayer of [
      this.bgLayer,
      this.lightLayer,
      this.trailLayer,
      this.particleLayer,
      this.fxOverlayLayer,
      this.cursorLayer
    ]) {
      nonInteractiveLayer.eventMode = 'none';
      nonInteractiveLayer.interactiveChildren = false;
    }

    this.root.addChild(
      this.bgLayer,
      this.lightLayer,
      this.relicLayer,
      this.trailLayer,
      this.particleLayer,
      this.fxOverlayLayer,
      this.uiLayer,
      this.cursorLayer
    );

    this._initCanvases();
    this._buildBackgroundAndLighting();
    this._buildRelicStage();
    this._buildFxPools();
    this._buildFtueHandGuide();
    this._buildToolCursorAndWarning();
    this._buildClimaxNodes();
    this._buildHudWidgets();
    this._bindPointerEvents();

    // Start chill workshop BGM
    this.audio?.startBgm?.('workshop');

    // Initialize current episode layers asynchronously (instant when priority preloaded)
    this._initEpisodeSurfaces();

    // Apply initial responsive layout
    this.resize(this.engine.getLayout());
  }

  unmount() {
    this.mounted = false;
    this.isPointerDown = false;
    this.isScrubbingRelic = false;
    this.audio?.stopScrub?.();
    this._unbindPointerEvents();

    // Destroy widgets so audit telemetry stays spotless
    for (const key of Object.keys(this.toolButtons)) {
      this.toolButtons[key]?.destroyWidget?.();
    }
    this.toolButtons = {};

    this.progressRing?.destroyWidget?.();
    this.progressRing = null;

    this.valuePlaque?.destroyWidget?.();
    this.valuePlaque = null;

    this.sellBtn?.destroyWidget?.();
    this.sellBtn = null;

    this.stampGenuineBtn?.destroyWidget?.();
    this.stampGenuineBtn = null;

    this.stampReplicaBtn?.destroyWidget?.();
    this.stampReplicaBtn = null;

    this.uvHintGfx = null;
    this.uvBtnPulseGfx = null;
    this.uvBeamGfx = null;
    this.uvMarkSprite = null;
    this._uvAutoSweep = null;
    this._uvLastScreen = null;
    this._batchedScrubDirty = null;
    this.cacheSeamSprite = null;
    this.cacheGlintGfx = null;
    this.cachePopSprite = null;

    if (this.toolPillText) {
      this.engine.unregisterText('workshop_tool_name');
      this.toolPillText = null;
    }

    // Free sliced sub-textures (keeping manifest base textures alive)
    for (const tex of this.ownedSubTextures) {
      try { tex.destroy(false); } catch (_) {}
    }
    this.ownedSubTextures = [];
    this.fxFrames = { foam: [], rust: [], polish: [] };

    // Free private dynamic canvas textures
    if (this.compositeTex) {
      try { this.compositeTex.destroy(true); } catch (_) {}
      this.compositeTex = null;
    }
    if (this.sheenTex) {
      try { this.sheenTex.destroy(true); } catch (_) {}
      this.sheenTex = null;
    }
    if (this.keyLightTex) {
      try { this.keyLightTex.destroy(true); } catch (_) {}
      this.keyLightTex = null;
    }
    if (this.relicShadowTex) {
      try { this.relicShadowTex.destroy(true); } catch (_) {}
      this.relicShadowTex = null;
    }

    // Release 11 offscreen canvas pixel backing stores (~23 MB) when leaving Workshop
    const cvsFields = [
      ['maskCvs', 'maskCtx'],
      ['cleanCvs', 'cleanCtx'],
      ['grimeCvs', 'grimeCtx'],
      ['rustCvs', 'rustCtx'],
      ['hazeCvs', 'hazeCtx'],
      ['lusterCvs', 'lusterCtx'],
      ['compositeCvs', 'compositeCtx'],
      ['sheenCvs', 'sheenCtx'],
      ['keyLightCvs', 'keyLightCtx'],
      ['relicShadowCvs', 'relicShadowCtx'],
      ['shadowTintCvs', 'shadowTintCtx']
    ];
    for (const [cName, ctxName] of cvsFields) {
      const cvs = this[cName];
      if (cvs) {
        try {
          cvs.width = 0;
          cvs.height = 0;
        } catch (_) {}
      }
      this[cName] = null;
      this[ctxName] = null;
    }
    this.alphaPixels = null;
    this._batchedScrubDirty = null;

    this.particles = [];
    this.particlePool = [];
    this.wetTrails = [];
    this.dustMotes = [];
    this.root = null;
  }

  // =========================================================================
  // INITIALIZATION & SCENE GRAPH CONSTRUCTION
  // =========================================================================

  _initCanvases() {
    if (!this.maskCvs) {
      [this.maskCvs, this.maskCtx] = makeOffscreenCanvas(CANVAS_SIZE, true);
      [this.cleanCvs, this.cleanCtx] = makeOffscreenCanvas(CANVAS_SIZE, false);
      [this.grimeCvs, this.grimeCtx] = makeOffscreenCanvas(CANVAS_SIZE, true);
      [this.rustCvs, this.rustCtx] = makeOffscreenCanvas(CANVAS_SIZE, true);
      [this.hazeCvs, this.hazeCtx] = makeOffscreenCanvas(CANVAS_SIZE, true);
      [this.lusterCvs, this.lusterCtx] = makeOffscreenCanvas(CANVAS_SIZE, false);
      [this.compositeCvs, this.compositeCtx] = makeOffscreenCanvas(CANVAS_SIZE, false);
      [this.sheenCvs, this.sheenCtx] = makeOffscreenCanvas(CANVAS_SIZE, false);
      [this.keyLightCvs, this.keyLightCtx] = makeOffscreenCanvas(512, false);
      [this.relicShadowCvs, this.relicShadowCtx] = makeOffscreenCanvas(420, false);
      [this.shadowTintCvs, this.shadowTintCtx] = makeOffscreenCanvas(360, false);
    }
    this._paintSmoothKeyLightCanvas();
    this._paintDefaultShadowCanvas();
    this.compositeTex = createCanvasTexture(this.PIXI, this.compositeCvs);
    this.sheenTex = createCanvasTexture(this.PIXI, this.sheenCvs);
    this.keyLightTex = createCanvasTexture(this.PIXI, this.keyLightCvs);
    this.relicShadowTex = createCanvasTexture(this.PIXI, this.relicShadowCvs);
  }

  _paintSmoothKeyLightCanvas() {
    const ctx = this.keyLightCtx;
    if (!ctx) return;
    ctx.clearRect(0, 0, 512, 512);
    // Smooth continuous radial gradient feathering seamlessly to alpha 0 (zero stepped rings!)
    const g = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
    g.addColorStop(0.0, 'rgba(255, 245, 210, 0.24)');
    g.addColorStop(0.22, 'rgba(255, 232, 168, 0.17)');
    g.addColorStop(0.46, 'rgba(255, 218, 134, 0.085)');
    g.addColorStop(0.70, 'rgba(255, 204, 112, 0.028)');
    g.addColorStop(0.88, 'rgba(255, 196, 100, 0.005)');
    g.addColorStop(1.0, 'rgba(255, 196, 100, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  }

  _paintDefaultShadowCanvas() {
    const ctx = this.relicShadowCtx;
    if (!ctx) return;
    ctx.clearRect(0, 0, 420, 420);
    const g = ctx.createRadialGradient(210, 210, 18, 210, 210, 175);
    g.addColorStop(0.0, 'rgba(18, 9, 4, 0.34)');
    g.addColorStop(0.45, 'rgba(18, 9, 4, 0.20)');
    g.addColorStop(0.76, 'rgba(18, 9, 4, 0.06)');
    g.addColorStop(1.0, 'rgba(18, 9, 4, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 420, 420);
  }

  _rebuildRelicShadowCanvas() {
    const ctx = this.relicShadowCtx;
    const tCtx = this.shadowTintCtx;
    if (!ctx || !tCtx || !this.maskCvs) return;

    // 1. Build a crisp dark-umber silhouette copy of the exact relic shape
    tCtx.clearRect(0, 0, 360, 360);
    tCtx.drawImage(this.maskCvs, 0, 0, 360, 360);
    tCtx.save();
    tCtx.globalCompositeOperation = 'source-in';
    tCtx.fillStyle = '#140803';
    tCtx.fillRect(0, 0, 360, 360);
    tCtx.restore();

    // 2. Render silky two-pass feathered shadow offset down-right (away from upper-left key light)
    const pad = 30; // (420 - 360) / 2 -> generous blur bleed so shadow never clips at canvas edge
    ctx.clearRect(0, 0, 420, 420);

    // Soft ambient penumbra
    ctx.save();
    ctx.filter = 'blur(14px)';
    ctx.globalAlpha = 0.42;
    ctx.drawImage(this.shadowTintCvs, pad + 6, pad + 9, 360, 360);
    ctx.restore();

    // Tighter warm contact shadow directly beneath the relic
    ctx.save();
    ctx.filter = 'blur(6px)';
    ctx.globalAlpha = 0.28;
    ctx.drawImage(this.shadowTintCvs, pad + 3, pad + 5, 360, 360);
    ctx.restore();

    // Gentle radial edge feather to guarantee 0.000 alpha at canvas boundary
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    const edgeMask = ctx.createRadialGradient(210, 210, 155, 210, 210, 208);
    edgeMask.addColorStop(0.0, 'rgba(0, 0, 0, 1)');
    edgeMask.addColorStop(0.75, 'rgba(0, 0, 0, 0.85)');
    edgeMask.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = edgeMask;
    ctx.fillRect(0, 0, 420, 420);
    ctx.restore();

    if (this.relicShadowTex && this.relicShadowTex.source) {
      this.relicShadowTex.source.update();
    }
  }

  _buildBackgroundAndLighting() {
    const bgTex = this.engine.getTexture('scene_workbench');
    this.bgSprite = new this.PIXI.Sprite(bgTex);
    this.bgSprite.anchor.set(0.5);
    this.bgLayer.addChild(this.bgSprite);

    if (bgTex === this.PIXI.Texture.EMPTY) {
      this.engine.ensureTexture('scene_workbench').then((loadedTex) => {
        if (!this.mounted || !this.bgSprite || this.bgSprite.destroyed) return;
        this.bgSprite.texture = loadedTex;
        this.engine.fitBackgroundSprite(this.bgSprite, this.layout.w, this.layout.h, 1.06);
      });
    }

    // Smooth radial-gradient sunlit upper-left key light sprite (zero stepped circles!)
    this.keyLightSprite = new this.PIXI.Sprite(this.keyLightTex);
    this.keyLightSprite.anchor.set(0.5);
    this.lightLayer.addChild(this.keyLightSprite);

    // Subtle sunlit dust motes floating lazily in upper-left beam
    this.dustMotes = [];
    for (let i = 0; i < 16; i++) {
      const g = new this.PIXI.Graphics();
      const r = 1.5 + (i % 4) * 0.9;
      g.circle(0, 0, r).fill({ color: 0xfff0c8, alpha: 0.45 });
      this.lightLayer.addChild(g);
      this.dustMotes.push({
        gfx: g,
        nx: Math.random(),
        ny: Math.random(),
        vx: 0.008 + Math.random() * 0.012,
        vy: 0.003 + Math.random() * 0.009,
        phase: Math.random() * Math.PI * 2,
        baseAlpha: 0.16 + Math.random() * 0.24
      });
    }
  }

  _buildRelicStage() {
    // Grounded soft blurred silhouette contact shadow under the relic on the leather workbench
    this.relicShadowSprite = new this.PIXI.Sprite(this.relicShadowTex);
    this.relicShadowSprite.anchor.set(0.5);
    this.relicLayer.addChild(this.relicShadowSprite);

    // Main composited relic sprite (clean + luster + haze + rust + grime)
    this.relicSprite = new this.PIXI.Sprite(this.compositeTex);
    this.relicSprite.anchor.set(0.5);
    this.relicLayer.addChild(this.relicSprite);

    // Silhouette-clipped golden sheen overlay for climax & layer-clear sweep
    this.sheenSprite = new this.PIXI.Sprite(this.sheenTex);
    this.sheenSprite.anchor.set(0.5);
    this.sheenSprite.visible = false;
    this.fxOverlayLayer.addChild(this.sheenSprite);

    // Translucent wet reflective trail layer (drawn over relic, fades over 0.6s)
    this.wetTrailGfx = new this.PIXI.Graphics();
    this.trailLayer.addChild(this.wetTrailGfx);
  }

  _buildFxPools() {
    const loadSheet = (key, slot) => {
      const tex = this.engine.getTexture(key);
      if (tex && tex !== this.PIXI.Texture.EMPTY && tex.width > 0) {
        const frames = sliceSheetFrames(this.PIXI, tex, 4, 2);
        this.fxFrames[slot] = frames;
        this.ownedSubTextures.push(...frames);
      } else {
        this.engine.ensureTexture(key).then((loadedTex) => {
          if (!this.mounted) return;
          const frames = sliceSheetFrames(this.PIXI, loadedTex, 4, 2);
          this.fxFrames[slot] = frames;
          this.ownedSubTextures.push(...frames);
        });
      }
    };
    loadSheet('fx_foam', 'foam');
    loadSheet('fx_rust_flakes', 'rust');
    loadSheet('fx_polish', 'polish');

    // Pre-allocate lightweight sprite pool (zero per-frame GC spikes)
    this.particlePool = [];
    this.particles = [];
    for (let i = 0; i < 64; i++) {
      const sp = new this.PIXI.Sprite(this.PIXI.Texture.EMPTY);
      sp.anchor.set(0.5);
      sp.visible = false;
      this.particleLayer.addChild(sp);
      this.particlePool.push(sp);
    }
  }

  _buildFtueHandGuide() {
    this.handGuideContainer = new this.PIXI.Container();
    this.handGuideContainer.visible = false;

    this.handGuideHalo = new this.PIXI.Graphics();
    this.handGuideContainer.addChild(this.handGuideHalo);

    const handTex = this.engine.getTexture('prop_hand_sponge');
    this.handGuideSprite = new this.PIXI.Sprite(handTex);
    // Anchor slightly toward upper-left sponge tip so the sponge traces the figure-8 cleanly
    this.handGuideSprite.anchor.set(0.32, 0.30);
    this.handGuideContainer.addChild(this.handGuideSprite);

    if (handTex === this.PIXI.Texture.EMPTY) {
      this.engine.ensureTexture('prop_hand_sponge').then((loadedTex) => {
        if (!this.mounted || !this.handGuideSprite || this.handGuideSprite.destroyed) return;
        this.handGuideSprite.texture = loadedTex;
        this._layoutFtueHandScale();
      });
    }

    this.cursorLayer.addChild(this.handGuideContainer);
  }

  _buildToolCursorAndWarning() {
    this.toolCursorContainer = new this.PIXI.Container();
    this.toolCursorContainer.visible = false;

    this.toolCursorSprite = new this.PIXI.Sprite(this.engine.getTexture(TOOL_IMAGE_KEYS.sponge));
    this.toolCursorSprite.anchor.set(0.45, 0.45);
    this.toolCursorContainer.addChild(this.toolCursorSprite);
    this.cursorLayer.addChild(this.toolCursorContainer);

    // Brief icon-only scratch warning indicator (NO text popup!)
    this.scratchWarnContainer = new this.PIXI.Container();
    this.scratchWarnContainer.visible = false;
    this.scratchWarnGfx = new this.PIXI.Graphics();
    // Illustrated brass-crimson warning medallion with crisp exclamation glyph
    this.scratchWarnGfx.circle(0, 2, 22).fill({ color: 0x090502, alpha: 0.48 });
    this.scratchWarnGfx.circle(0, 0, 21)
      .fill({ color: THEME.crimson, alpha: 0.96 })
      .stroke({ color: THEME.brassBright, width: 2.5, alpha: 0.98 });
    this.scratchWarnGfx.roundRect(-2.8, -11, 5.6, 13, 2.5).fill({ color: THEME.textLight, alpha: 1 });
    this.scratchWarnGfx.circle(0, 8, 3.2).fill({ color: THEME.textLight, alpha: 1 });
    this.scratchWarnContainer.addChild(this.scratchWarnGfx);
    this.cursorLayer.addChild(this.scratchWarnContainer);
  }

  _buildClimaxNodes() {
    this.gradeStampGlow = new this.PIXI.Graphics();
    this.gradeStampGlow.visible = false;
    this.fxOverlayLayer.addChild(this.gradeStampGlow);

    this.gradeStampSprite = new this.PIXI.Sprite(this.PIXI.Texture.EMPTY);
    this.gradeStampSprite.anchor.set(0.5);
    this.gradeStampSprite.visible = false;
    this.fxOverlayLayer.addChild(this.gradeStampSprite);

    this.uvMarkSprite = new this.PIXI.Sprite(this.PIXI.Texture.EMPTY);
    this.uvMarkSprite.anchor.set(0.5);
    this.uvMarkSprite.visible = false;
    this.fxOverlayLayer.addChild(this.uvMarkSprite);

    this.cacheGlintGfx = new this.PIXI.Graphics();
    this.cacheGlintGfx.circle(0, 0, 22).fill({ color: THEME.brassBright, alpha: 0.24 });
    this.cacheGlintGfx.circle(0, 0, 20).stroke({ color: THEME.brassBright, width: 2.0, alpha: 0.88 });
    this.cacheGlintGfx.visible = false;
    this.fxOverlayLayer.addChild(this.cacheGlintGfx);

    this.cacheSeamSprite = new this.PIXI.Sprite(this.PIXI.Texture.EMPTY);
    this.cacheSeamSprite.anchor.set(0.5);
    this.cacheSeamSprite.visible = false;
    this.fxOverlayLayer.addChild(this.cacheSeamSprite);

    this.cachePopSprite = new this.PIXI.Sprite(this.PIXI.Texture.EMPTY);
    this.cachePopSprite.anchor.set(0.5);
    this.cachePopSprite.visible = false;
    this.fxOverlayLayer.addChild(this.cachePopSprite);

    this.uvHintGfx = new this.PIXI.Graphics();
    this.uvHintGfx.visible = false;
    this.fxOverlayLayer.addChild(this.uvHintGfx);

    this.uvBeamGfx = new this.PIXI.Graphics();
    this.uvBeamGfx.visible = false;
    this.fxOverlayLayer.addChild(this.uvBeamGfx);
  }

  _buildHudWidgets() {
    this.uvBtnPulseGfx = new this.PIXI.Graphics();
    this.uvBtnPulseGfx.circle(0, 0, 39).fill({ color: 0xa855f7, alpha: 0.26 });
    this.uvBtnPulseGfx.circle(0, 0, 38).stroke({ color: 0xe9d5ff, width: 2.4, alpha: 0.88 });
    this.uvBtnPulseGfx.visible = false;
    this.uiLayer.addChild(this.uvBtnPulseGfx);

    // 4 Circular Illustrated Tool Buttons (sponge, brush, polish, uv) — ZERO text underneath icons!
    for (const toolId of ['sponge', 'brush', 'polish', 'uv']) {
      const iconKey = TOOL_IMAGE_KEYS[toolId];
      const tex = this.engine.getTexture(iconKey);
      const btn = this.engine.createCircleToolButton({
        id: `btn_tool_${toolId}`,
        iconTexture: tex,
        radius: 32,
        active: toolId === 'sponge',
        locked: toolId !== 'sponge',
        audio: this.audio,
        onClick: () => this.selectTool(toolId, { userInitiated: true })
      });
      this.uiLayer.addChild(btn);
      this.toolButtons[toolId] = btn;

      if (tex === this.PIXI.Texture.EMPTY) {
        this.engine.ensureTexture(iconKey).then((loadedTex) => {
          if (!this.mounted || !this.toolButtons[toolId]) return;
          this.toolButtons[toolId].setIcon(loadedTex);
        });
      }
    }

    // Single sleek circular progress ring centered beneath the relic
    this.progressRing = this.engine.createProgressRing({
      id: 'workshop_ring',
      radius: 30,
      thickness: 7,
      showLabel: true,
      fontSize: 15,
      fillColor: LAYER_COLORS.grime
    });
    this.uiLayer.addChild(this.progressRing);

    // 1-line active tool short name pill beside the progress ring (ZERO truncation across EN/ES/ZH!)
    this.toolPillContainer = new this.PIXI.Container();
    this.toolPillBg = new this.PIXI.Graphics();
    this.toolPillContainer.addChild(this.toolPillBg);

    this.toolPillText = this.engine.createLabel(
      'workshop_tool_name',
      t('workshop.tool.sponge'),
      { fontSize: 15, fontWeight: '800', fill: THEME.textLight },
      132
    );
    this.toolPillText.anchor.set(0.5);
    this.toolPillContainer.addChild(this.toolPillText);
    this.uiLayer.addChild(this.toolPillContainer);

    // Climax Value Rolling Plaque (hidden until climax beat 4)
    this.valuePlaque = this.engine.createPricePlaque({
      id: 'workshop_value',
      label: '',
      valueText: '$0',
      w: 260,
      h: 62,
      accent: 'brass',
      valueFontSize: 26
    });
    this.valuePlaque.visible = false;
    this.uiLayer.addChild(this.valuePlaque);

    // Climax Single Glowing CTA Button (hidden until climax beat 5)
    this.sellBtn = this.engine.createButton({
      id: 'btn_workshop_sell',
      label: t('workshop.sell_btn'),
      x: 0,
      y: 0,
      w: 224,
      h: 52,
      variant: 'emerald',
      fontSize: 18,
      isMain: true,
      audio: this.audio,
      onClick: () => {
        if (this.phase !== 'ready' && this.phase !== 'climax') return;
        this.audio?.stopScrub?.();
        this.engine.resetCamera(0.25);
        gameState.act = 'counter';
        scheduleSave();
        if (typeof this.hooks?.switchScene === 'function') {
          this.hooks.switchScene('counter', { direction: 1 });
        } else if (typeof this.onProceedToCounter === 'function') {
          this.onProceedToCounter();
        }
      }
    });
    this.sellBtn.visible = false;
    this.uiLayer.addChild(this.sellBtn);

    // Genuine / Replica decision stamps (shown on climax Beat 5 for non-starter lots)
    this.stampGenuineBtn = this.engine.createButton({
      id: 'btn_workshop_stamp_genuine',
      label: t('workshop.stamp_genuine'),
      x: 0,
      y: 0,
      w: 176,
      h: 52,
      variant: 'emerald',
      fontSize: 16,
      isMain: true,
      audio: this.audio,
      onClick: () => this.stampDecision('genuine')
    });
    this.stampGenuineBtn.visible = false;
    this.uiLayer.addChild(this.stampGenuineBtn);

    this.stampReplicaBtn = this.engine.createButton({
      id: 'btn_workshop_stamp_replica',
      label: t('workshop.stamp_replica'),
      x: 0,
      y: 0,
      w: 176,
      h: 52,
      variant: 'brass',
      fontSize: 16,
      isMain: true,
      audio: this.audio,
      onClick: () => this.stampDecision('replica')
    });
    this.stampReplicaBtn.visible = false;
    this.uiLayer.addChild(this.stampReplicaBtn);
  }

  // =========================================================================
  // EPISODE SURFACE & 3-LAYER SILHOUETTE GENERATION
  // =========================================================================

  async _initEpisodeSurfaces() {
    const ep = gameState.episode;
    if (!ep) return;
    const relicDef = getRelic(ep.relicKey);
    const relicImageKey = relicDef.imageKey || `relic_${ep.relicKey}`;

    this.surfacesReady = false;
    this.phase = 'scrubbing';
    this.windSweep = null;
    this.climax = null;
    this._uvAutoSweep = null;
    this._uvReleaseTimer = 0;
    this.scratchesList = [];
    this.wetTrails = [];
    if (this.uvBeamGfx) this.uvBeamGfx.visible = false;
    if (this.uvMarkSprite) this.uvMarkSprite.visible = false;
    if (this.cacheSeamSprite) this.cacheSeamSprite.visible = false;
    if (this.cacheGlintGfx) this.cacheGlintGfx.visible = false;
    if (this.cachePopSprite) this.cachePopSprite.visible = false;
    this.cachePopTimer = 0;
    if (this.stampGenuineBtn) this.stampGenuineBtn.visible = false;
    if (this.stampReplicaBtn) this.stampReplicaBtn.visible = false;

    if (!ep.isStarter) {
      this.engine.ensureTexture?.('tool_uv_loupe');
      this.engine.ensureTexture?.('decal_uv_forgery');
      this.engine.ensureTexture?.('decal_wax_seal');
      this.engine.ensureTexture?.('decal_serial_plate');
      this.engine.ensureTexture?.('decal_archive_label');
      this.engine.ensureTexture?.('decal_secret_seam');
      if (ep.hiddenCacheId && HIDDEN_CACHES[ep.hiddenCacheId]) {
        this.engine.ensureTexture?.(HIDDEN_CACHES[ep.hiddenCacheId].imageKey);
      }
    }

    // Ensure relic image & all 3 dirt textures are loaded
    const [relicImg, grimeImg, rustImg, hazeImg] = await Promise.all([
      loadImage(relicImageKey),
      loadImage('tex_grime_mud'),
      loadImage('tex_oxidation_patina'),
      loadImage('tex_aged_varnish')
    ]);
    if (!this.mounted || !relicImg) return;

    // Also warm scratch decal & rust flake sheet for canvas compositing
    loadImage('fx_scratch_decals');
    loadImage('fx_rust_flakes');

    this.relicImg = relicImg;
    const nw = relicImg.naturalWidth || relicImg.width || 512;
    const nh = relicImg.naturalHeight || relicImg.height || 512;
    const scale = RELIC_BOX / Math.max(nw, nh);
    const rw = nw * scale;
    const rh = nh * scale;
    const rx = (CANVAS_SIZE - rw) * 0.5;
    const ry = (CANVAS_SIZE - rh) * 0.5;
    this.relicDrawRect = [rx, ry, rw, rh];

    // 1. Build opaque alpha silhouette mask & matching soft blurred contact shadow
    this.maskCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    this.maskCtx.drawImage(relicImg, rx, ry, rw, rh);
    this.alphaPixels = this.maskCtx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE).data;
    this._rebuildRelicShadowCanvas();

    // 2. Render clean relic base
    this._redrawCleanCanvas();

    // 3. Build 3 visually distinct masked grime/rust/haze layers
    const seed = (ep.id || 1) * 7919 + relicDef.key.length * 131;
    this._generateThreeLayers(seed, grimeImg, rustImg, hazeImg);

    // 4. Compute 32x32 alpha-weighted coverage grid baseline
    this._computeInitialCoverageGrid();

    // 5. Restore any previously saved layer progress cleanly
    const saved = ep.cleanLayers || { grime: 0, rust: 0, polish: 0 };
    const rng = makeRng(seed + 4099);
    for (const layer of LAYER_ORDER) {
      const ratio = clamp(Number(saved[layer]) || 0, 0, 1);
      if (ratio >= AUTO_FINISH_THRESHOLD) {
        this._clearLayerCompletely(layer);
        this.layerCleared[layer] = true;
        this.layerProgress[layer] = 1;
        this.quarterChimed[layer] = 3;
      } else if (ratio > 0.02) {
        this._restorePartialLayer(layer, ratio, rng);
        this.quarterChimed[layer] = Math.floor((this.layerProgress[layer] * 100) / 25);
      } else {
        this.layerCleared[layer] = false;
        this.layerProgress[layer] = 0;
        this.quarterChimed[layer] = 0;
      }
    }

    // 6. Configure tool unlock progression & active tool
    const isStarterFirstPlay = !!ep.isStarter && !gameState.tutorialDone;
    const allowUv = !ep.isStarter;
    if (isStarterFirstPlay) {
      this.unlockedTools = {
        sponge: true,
        brush: this.layerCleared.grime,
        polish: this.layerCleared.grime && this.layerCleared.rust,
        uv: false
      };
    } else {
      // After Stage-0 tutorial, all scrubbers + UV Loupe (for non-starter lots) are available
      this.unlockedTools = { sponge: true, brush: true, polish: true, uv: allowUv };
    }
    if (this.toolButtons.uv) {
      this.toolButtons.uv.visible = allowUv;
    }

    this._uvAutoSweep = null;
    this._uvLastScreen = null;
    this._batchedScrubDirty = null;
    if (this.uvHintGfx) this.uvHintGfx.visible = false;
    if (this.uvBtnPulseGfx) this.uvBtnPulseGfx.visible = false;

    this.inspectCanvasPos = this._computeInspectCanvasPos(ep);
    this.cacheCanvasPos = this._computeCacheCanvasPos();
    if (ep.inspected && allowUv) {
      this._showUvMarkSprite(ep);
    }

    if (!this.layerCleared.grime) {
      this.activeTool = 'sponge';
    } else if (!this.layerCleared.rust) {
      this.activeTool = 'brush';
    } else {
      this.activeTool = 'polish';
    }

    // 7. Stage-0 FTUE hand-sponge figure-8 animation immediately on boot!
    const totalClean = this._getTotalProgress();
    this.ftueActive = isStarterFirstPlay && totalClean < 0.05;
    this.ftueAlpha = this.ftueActive ? 1 : 0;
    this.ftueTime = 0;
    if (this.handGuideContainer) {
      this.handGuideContainer.visible = this.ftueActive;
      this.handGuideContainer.alpha = this.ftueAlpha;
    }

    this.surfacesReady = true;
    this._syncCacheSeamVisibility();
    this._refreshCompositeCanvas();
    this._syncToolButtonsUI();
    this._syncProgressUI();

    // If all 3 layers were already finished on reload, show ready climax state directly
    if (this.layerCleared.grime && this.layerCleared.rust && this.layerCleared.polish) {
      this._enterReadyStateDirectly();
    }
  }

  _redrawCleanCanvas() {
    const ctx = this.cleanCtx;
    const img = this.relicImg;
    if (!ctx || !img) return;
    const [rx, ry, rw, rh] = this.relicDrawRect;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.drawImage(img, rx, ry, rw, rh);

    // Gentle scratch marks if buff wheel was used over uncleaned rust
    if (this.scratchesList.length > 0) {
      const scratchImg = getLoadedImage('fx_scratch_decals');
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      for (const sc of this.scratchesList) {
        ctx.save();
        ctx.translate(sc.x, sc.y);
        ctx.rotate(sc.angle);
        if (scratchImg) {
          const f = sc.frame % 8;
          ctx.globalAlpha = 0.58;
          ctx.drawImage(scratchImg, (f % 4) * 256, Math.floor(f / 4) * 256, 256, 256, -24, -24, 48, 48);
        } else {
          ctx.strokeStyle = 'rgba(235, 224, 200, 0.62)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-16, -5);
          ctx.lineTo(16, 5);
          ctx.moveTo(-12, 3);
          ctx.lineTo(14, -4);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }
  }

  _paintTiledTexture(ctx, img, filterStr, passes) {
    if (!img) return;
    for (let i = 0; i < passes.length; i++) {
      const p = passes[i];
      ctx.save();
      ctx.globalAlpha = p.alpha;
      if (filterStr) ctx.filter = filterStr;
      ctx.translate(CANVAS_SIZE * 0.5 + p.dx, CANVAS_SIZE * 0.5 + p.dy);
      ctx.rotate(p.rot);
      const sz = p.tileSz;
      for (let y = -sz * 2; y < sz * 2; y += sz) {
        for (let x = -sz * 2; x < sz * 2; x += sz) {
          ctx.drawImage(img, x, y, sz, sz);
        }
      }
      ctx.restore();
    }
  }

  _clipToSilhouette(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(this.maskCvs, 0, 0);
    ctx.restore();
  }

  _generateThreeLayers(seed, grimeImg, rustImg, hazeImg) {
    const rng = makeRng(seed);
    const [rx, ry, rw, rh] = this.relicDrawRect;

    this.grimeCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    this.rustCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    this.hazeCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    this.lusterCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // ---------------------------------------------------------------------
    // LAYER 3 (bottom-most dirt, cleared by Buff Wheel): Matte Aged Varnish Haze
    // ---------------------------------------------------------------------
    const hBase = rng() * Math.PI * 2;
    if (hazeImg) {
      this._paintTiledTexture(this.hazeCtx, hazeImg, 'sepia(0.28) brightness(0.86) contrast(0.92)', [
        { dx: (rng() - 0.5) * 140, dy: (rng() - 0.5) * 140, rot: hBase, tileSz: 360, alpha: 0.64 },
        { dx: (rng() - 0.5) * 140, dy: (rng() - 0.5) * 140, rot: hBase + 1.4, tileSz: 300, alpha: 0.44 }
      ]);
    }
    const hazeGrad = this.hazeCtx.createRadialGradient(360, 340, 40, 360, 360, 340);
    hazeGrad.addColorStop(0, 'rgba(68, 56, 42, 0.34)');
    hazeGrad.addColorStop(1, 'rgba(38, 30, 22, 0.50)');
    this.hazeCtx.fillStyle = hazeGrad;
    this.hazeCtx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    this._clipToSilhouette(this.hazeCtx);

    // ---------------------------------------------------------------------
    // LAYER 2 (middle dirt, cleared by Brass Brush): Oxidation & Rust Patina
    // ---------------------------------------------------------------------
    const rBase = rng() * Math.PI * 2;
    if (rustImg) {
      this._paintTiledTexture(this.rustCtx, rustImg, 'contrast(1.12) saturate(1.15) brightness(0.92)', [
        { dx: (rng() - 0.5) * 160, dy: (rng() - 0.5) * 160, rot: rBase, tileSz: 340, alpha: 0.92 },
        { dx: (rng() - 0.5) * 160, dy: (rng() - 0.5) * 160, rot: rBase + 1.75, tileSz: 290, alpha: 0.82 }
      ]);
    } else {
      this.rustCtx.fillStyle = 'rgba(138, 76, 42, 0.88)';
      this.rustCtx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    }
    // Subtle relic contour imprint so oxidized relic still reads as 3D illustrated form
    if (this.relicImg) {
      this.rustCtx.save();
      this.rustCtx.globalCompositeOperation = 'source-atop';
      this.rustCtx.globalAlpha = 0.24;
      this.rustCtx.filter = 'contrast(1.3) brightness(0.84)';
      this.rustCtx.drawImage(this.relicImg, rx, ry, rw, rh);
      this.rustCtx.restore();
    }
    this._clipToSilhouette(this.rustCtx);

    // ---------------------------------------------------------------------
    // LAYER 1 (top-most dirt, cleared by Sponge): Heavy Surface Mud & Grime
    // ---------------------------------------------------------------------
    const gBase = rng() * Math.PI * 2;
    if (grimeImg) {
      this._paintTiledTexture(this.grimeCtx, grimeImg, 'contrast(1.08) brightness(0.84) saturate(0.88)', [
        { dx: (rng() - 0.5) * 160, dy: (rng() - 0.5) * 160, rot: gBase, tileSz: 350, alpha: 0.95 },
        { dx: (rng() - 0.5) * 160, dy: (rng() - 0.5) * 160, rot: gBase + 1.9, tileSz: 280, alpha: 0.86 }
      ]);
    } else {
      this.grimeCtx.fillStyle = 'rgba(66, 52, 38, 0.92)';
      this.grimeCtx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    }
    // Imprint subtle dark relic contour so player immediately recognizes the Phonograph under the mud!
    if (this.relicImg) {
      this.grimeCtx.save();
      this.grimeCtx.globalCompositeOperation = 'source-atop';
      this.grimeCtx.globalAlpha = 0.30;
      this.grimeCtx.filter = 'contrast(1.4) brightness(0.70)';
      this.grimeCtx.drawImage(this.relicImg, rx, ry, rw, rh);
      this.grimeCtx.restore();
    }
    this._clipToSilhouette(this.grimeCtx);
  }

  _computeInitialCoverageGrid() {
    const aData = this.alphaPixels;
    const gData = this.grimeCtx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE).data;
    const rData = this.rustCtx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE).data;
    const hData = this.hazeCtx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE).data;

    this.objCellWeight.fill(0);
    for (const k of LAYER_ORDER) {
      this.layerMax[k].fill(0);
      this.layerCur[k].fill(0);
    }

    for (let gy = 0; gy < GRID_N; gy++) {
      const y0 = Math.floor(RELIC_PAD + gy * CELL_PX);
      const y1 = Math.floor(RELIC_PAD + (gy + 1) * CELL_PX);
      for (let gx = 0; gx < GRID_N; gx++) {
        const x0 = Math.floor(RELIC_PAD + gx * CELL_PX);
        const x1 = Math.floor(RELIC_PAD + (gx + 1) * CELL_PX);
        const idx = gy * GRID_N + gx;
        let oSum = 0;
        let gSum = 0;
        let rSum = 0;
        let hSum = 0;

        for (let y = y0; y < y1; y += 2) {
          const rowOff = y * CANVAS_SIZE;
          for (let x = x0; x < x1; x += 2) {
            const p = (rowOff + x) * 4 + 3;
            const a = aData[p];
            if (a > 28) {
              oSum += a;
              gSum += gData[p];
              rSum += rData[p];
              hSum += hData[p];
            }
          }
        }

        this.objCellWeight[idx] = oSum;
        this.layerMax.grime[idx] = gSum;
        this.layerCur.grime[idx] = gSum;
        this.layerMax.rust[idx] = rSum;
        this.layerCur.rust[idx] = rSum;
        this.layerMax.polish[idx] = hSum;
        this.layerCur.polish[idx] = hSum;
      }
    }
  }

  _restorePartialLayer(layer, targetRatio, rng) {
    const ctx = this._getLayerCtx(layer);
    const steps = Math.round(targetRatio * 60);
    for (let i = 0; i < steps; i++) {
      const x = RELIC_PAD + rng() * RELIC_BOX;
      const y = RELIC_PAD + rng() * RELIC_BOX;
      this._eraseRadialDab(ctx, x, y, 52, 0.72);
      if (layer === 'polish') this._paintLusterDab(x, y, 52, 0.55);
    }
    this._refreshGridRegion(RELIC_PAD, RELIC_PAD, RELIC_PAD + RELIC_BOX, RELIC_PAD + RELIC_BOX, layer);
    this._recomputeLayerProgress(layer);
  }

  _getLayerCtx(layer) {
    if (layer === 'grime') return this.grimeCtx;
    if (layer === 'rust') return this.rustCtx;
    return this.hazeCtx;
  }

  _clearLayerCompletely(layer) {
    const ctx = this._getLayerCtx(layer);
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    this.layerCur[layer].fill(0);
    this.layerProgress[layer] = 1;
    this.layerCleared[layer] = true;
    if (layer === 'polish') {
      this._fillFullLuster(1.0);
    }
    this.compositeDirty = true;
  }

  _fillFullLuster(alpha = 1.0) {
    const ctx = this.lusterCtx;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    // Warm sunlit upper-left specular reflection across the polished relic
    const g = ctx.createLinearGradient(RELIC_PAD, RELIC_PAD, CANVAS_SIZE - RELIC_PAD, CANVAS_SIZE - RELIC_PAD);
    g.addColorStop(0, `rgba(255, 244, 200, ${(0.34 * alpha).toFixed(3)})`);
    g.addColorStop(0.38, `rgba(255, 224, 140, ${(0.14 * alpha).toFixed(3)})`);
    g.addColorStop(0.75, `rgba(255, 236, 175, ${(0.08 * alpha).toFixed(3)})`);
    g.addColorStop(1, `rgba(255, 240, 190, ${(0.20 * alpha).toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    this._clipToSilhouette(ctx);
  }

  _paintLusterDab(x, y, r, strength = 0.28) {
    const ctx = this.lusterCtx;
    ctx.save();
    const g = ctx.createRadialGradient(x, y, r * 0.12, x, y, r);
    g.addColorStop(0, `rgba(255, 238, 178, ${(strength * 0.36).toFixed(3)})`);
    g.addColorStop(0.6, `rgba(255, 224, 138, ${(strength * 0.16).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255, 224, 138, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    this._clipToSilhouette(ctx);
    ctx.restore();
  }

  _refreshCompositeCanvas() {
    const cCtx = this.compositeCtx;
    if (!cCtx) return;
    cCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // 1. Base clean relic (zero CSS ctx.filter so iOS WebKit stays 100% GPU-accelerated!)
    const pol = this.layerProgress.polish || 0;
    cCtx.drawImage(this.cleanCvs, 0, 0);

    // 2. Hardware-accelerated specular sheen intensification from buffing
    if (pol > 0.01) {
      cCtx.save();
      cCtx.globalCompositeOperation = 'screen';
      cCtx.globalAlpha = clamp(0.85 + pol * 0.25, 0, 1);
      cCtx.drawImage(this.lusterCvs, 0, 0);
      cCtx.restore();
    }

    // 3. Remaining dirt layers bottom-to-top: haze -> rust -> grime
    if (!this.layerCleared.polish || this.windSweep?.layer === 'polish') {
      cCtx.drawImage(this.hazeCvs, 0, 0);
    }
    if (!this.layerCleared.rust || this.windSweep?.layer === 'rust') {
      cCtx.drawImage(this.rustCvs, 0, 0);
    }
    if (!this.layerCleared.grime || this.windSweep?.layer === 'grime') {
      cCtx.drawImage(this.grimeCvs, 0, 0);
    }

    this.compositeDirty = false;
    if (this.compositeTex && this.compositeTex.source) {
      this.compositeTex.source.update();
    }
  }

  // =========================================================================
  // TACTILE SCRUBBING, COVERAGE METRICS, MILESTONES & WIND-SWEEP AUTO-FINISH
  // =========================================================================

  _isPointOnRelicCanvas(cx, cy) {
    if (!this.alphaPixels) return false;
    const ix = Math.floor(cx);
    const iy = Math.floor(cy);
    if (ix < 0 || iy < 0 || ix >= CANVAS_SIZE || iy >= CANVAS_SIZE) return false;
    return this.alphaPixels[(iy * CANVAS_SIZE + ix) * 4 + 3] > 28;
  }

  _screenToCanvas(sx, sy) {
    const r = this.relicScreen;
    if (!r.size || r.size <= 0) return { cx: -1, cy: -1 };
    const cx = ((sx - r.x) / r.size) * CANVAS_SIZE;
    const cy = ((sy - r.y) / r.size) * CANVAS_SIZE;
    return { cx, cy };
  }

  _canvasToScreen(cx, cy) {
    const r = this.relicScreen;
    return {
      sx: r.x + (cx / CANVAS_SIZE) * r.size,
      sy: r.y + (cy / CANVAS_SIZE) * r.size
    };
  }

  _getBrushRadiusPx() {
    const [, , rw, rh] = this.relicDrawRect;
    const baseR = Math.max(rw, rh) * 0.085; // 8.5% of relic dimension (Spec: 7-9%)
    const radiusMult = getUpgradeEffect('radius');
    return Math.round(clamp(baseR * radiusMult, 34, 118));
  }

  _eraseRadialDab(ctx, x, y, r, alpha) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const g = ctx.createRadialGradient(x, y, r * 0.16, x, y, r);
    g.addColorStop(0, `rgba(0, 0, 0, ${clamp(alpha, 0.15, 0.96).toFixed(3)})`);
    g.addColorStop(0.58, `rgba(0, 0, 0, ${clamp(alpha * 0.72, 0.1, 0.9).toFixed(3)})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _refreshGridRegion(minX, minY, maxX, maxY, layer) {
    const gx0 = Math.max(0, Math.floor((minX - RELIC_PAD) / CELL_PX));
    const gx1 = Math.min(GRID_N - 1, Math.floor((maxX - RELIC_PAD) / CELL_PX));
    const gy0 = Math.max(0, Math.floor((minY - RELIC_PAD) / CELL_PX));
    const gy1 = Math.min(GRID_N - 1, Math.floor((maxY - RELIC_PAD) / CELL_PX));
    if (gx1 < gx0 || gy1 < gy0) return;

    const ctx = this._getLayerCtx(layer);
    const curArr = this.layerCur[layer];
    const aData = this.alphaPixels;

    const rx0 = Math.floor(RELIC_PAD + gx0 * CELL_PX);
    const ry0 = Math.floor(RELIC_PAD + gy0 * CELL_PX);
    const rw = Math.min(CANVAS_SIZE - rx0, Math.ceil((gx1 - gx0 + 1) * CELL_PX));
    const rh = Math.min(CANVAS_SIZE - ry0, Math.ceil((gy1 - gy0 + 1) * CELL_PX));
    if (rw <= 0 || rh <= 0) return;

    const regData = ctx.getImageData(rx0, ry0, rw, rh).data;
    for (let gy = gy0; gy <= gy1; gy++) {
      const y0 = Math.floor(RELIC_PAD + gy * CELL_PX);
      const y1 = Math.min(ry0 + rh, Math.floor(RELIC_PAD + (gy + 1) * CELL_PX));
      for (let gx = gx0; gx <= gx1; gx++) {
        const idx = gy * GRID_N + gx;
        if (this.objCellWeight[idx] <= 0) continue;
        const x0 = Math.floor(RELIC_PAD + gx * CELL_PX);
        const x1 = Math.min(rx0 + rw, Math.floor(RELIC_PAD + (gx + 1) * CELL_PX));
        let sum = 0;
        for (let y = y0; y < y1; y += 2) {
          const ly = y - ry0;
          const rowOff = y * CANVAS_SIZE;
          for (let x = x0; x < x1; x += 2) {
            if (aData[(rowOff + x) * 4 + 3] <= 28) continue;
            sum += regData[(ly * rw + (x - rx0)) * 4 + 3];
          }
        }
        curArr[idx] = sum;
      }
    }
  }

  _recomputeLayerProgress(layer) {
    const maxArr = this.layerMax[layer];
    const curArr = this.layerCur[layer];
    let totalMax = 0;
    let totalCur = 0;
    for (let i = 0; i < GRID_CELLS; i++) {
      if (this.objCellWeight[i] <= 0) continue;
      totalMax += maxArr[i];
      totalCur += curArr[i];
    }
    const ratio = totalMax > 0 ? clamp(1 - totalCur / totalMax, 0, 1) : 1;
    this.layerProgress[layer] = ratio;

    const ep = gameState.episode;
    if (ep && ep.cleanLayers) {
      ep.cleanLayers[layer] = Math.round(ratio * 1000) / 1000;
    }

    // 25% / 50% / 75% ascending quarter dings + ring spring bounce!
    const quarter = Math.min(3, Math.floor((ratio * 100) / 25));
    if (quarter > this.quarterChimed[layer] && !this.layerCleared[layer]) {
      this.quarterChimed[layer] = quarter;
      this.audio?.playQuarterDing?.(quarter);
      this.progressRing?.bounce?.(1.18, 0.22);
      if (this.progressRing) {
        this._spawnParticles('polish', this.progressRing.x, this.progressRing.y, 4, 0, -40);
      }
    }

    // 92% Wind-Sweep Auto-Finish!
    if (ratio >= AUTO_FINISH_THRESHOLD && !this.layerCleared[layer] && !this.windSweep) {
      this._triggerWindSweepAutoFinish(layer);
    }

    if (layer === 'grime') {
      this._syncCacheSeamVisibility();
    }
    this._syncProgressUI();
    return ratio;
  }

  _getTotalProgress() {
    return clamp(
      (this.layerProgress.grime + this.layerProgress.rust + this.layerProgress.polish) / 3,
      0,
      1
    );
  }

  _triggerWindSweepAutoFinish(layer) {
    this.phase = 'wind_sweep';
    this.windSweep = {
      layer,
      elapsed: 0,
      duration: WIND_SWEEP_DURATION,
      lastSweepX: 0
    };
    this.audio?.stopScrub?.();
    this.audio?.playLayerClear?.();
    this.progressRing?.bounce?.(1.22, 0.26);
  }

  _stepWindSweep(dt) {
    const ws = this.windSweep;
    if (!ws) return;
    ws.elapsed += dt;
    const p = clamp(ws.elapsed / ws.duration, 0, 1);
    const eased = easeOutCubic(p);

    // Sweep a diagonal soft erase curtain left-to-right across remaining grime pixels
    const sweepX = RELIC_PAD - 30 + (RELIC_BOX + 90) * eased;
    const ctx = this._getLayerCtx(ws.layer);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const grad = ctx.createLinearGradient(sweepX - 54, 0, sweepX + 18, 0);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.75, 'rgba(0,0,0,0.85)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, sweepX + 20, CANVAS_SIZE);
    ctx.restore();

    if (ws.layer === 'polish') {
      this._fillFullLuster(eased);
    }

    // Spawn sparkling wind-sweep particles along the clearing front
    if (sweepX - ws.lastSweepX > 26) {
      ws.lastSweepX = sweepX;
      for (let i = 0; i < 3; i++) {
        const cy = RELIC_PAD + Math.random() * RELIC_BOX;
        if (this._isPointOnRelicCanvas(sweepX, cy)) {
          const { sx, sy } = this._canvasToScreen(sweepX, cy);
          const kind = ws.layer === 'grime' ? 'foam' : (ws.layer === 'rust' ? 'rust' : 'polish');
          this._spawnParticles(kind, sx, sy, 1, 140, -50);
          this._spawnParticles('polish', sx, sy, 1, 90, -40);
        }
      }
    }

    this.layerProgress[ws.layer] = Math.max(this.layerProgress[ws.layer], 0.92 + eased * 0.08);
    this.compositeDirty = true;
    this._syncProgressUI();

    if (p >= 1) {
      const doneLayer = ws.layer;
      this.windSweep = null;
      this._clearLayerCompletely(doneLayer);
      const ep = gameState.episode;
      if (ep && ep.cleanLayers) {
        ep.cleanLayers[doneLayer] = 1;
      }

      // Celebratory sparkle burst across the relic
      this._spawnRelicBurst('polish', 14);
      scheduleSave();

      if (doneLayer === 'grime') {
        this.unlockedTools.brush = true;
        this.phase = 'scrubbing';
        this.selectTool('brush', { autoSwitch: true });
      } else if (doneLayer === 'rust') {
        this.unlockedTools.polish = true;
        this.phase = 'scrubbing';
        this.selectTool('polish', { autoSwitch: true });
      } else {
        // Final layer cleared -> launch 3-second Climax Reveal Finale!
        this._startClimaxFinale();
      }
    }
  }

  _applyScrubDab(cx, cy, speed01 = 0.65, vx = 0, vy = 0, discreteCall = false, deferGridSync = false) {
    if (!this.surfacesReady || (this.phase !== 'scrubbing')) return false;
    if (this.activeTool === 'uv') return false;
    if (!this._isPointOnRelicCanvas(cx, cy)) return false;

    // Fade out Stage-0 FTUE hand immediately on first real contact
    if (this.ftueActive) {
      this.ftueActive = false;
    }

    const tool = this.activeTool;
    const targetLayer = LAYER_FOR_TOOL[tool] || 'grime';
    const powerMult = getUpgradeEffect('power');
    const r = this._getBrushRadiusPx();

    // Gentle scratch penalty: Buff Wheel used directly over uncleaned rust!
    if (tool === 'polish' && !this.layerCleared.rust) {
      const gx = clamp(Math.floor((cx - RELIC_PAD) / CELL_PX), 0, GRID_N - 1);
      const gy = clamp(Math.floor((cy - RELIC_PAD) / CELL_PX), 0, GRID_N - 1);
      const idx = gy * GRID_N + gx;
      const rMax = this.layerMax.rust[idx];
      const rRatio = rMax > 0 ? this.layerCur.rust[idx] / rMax : 0;
      if (rRatio > 0.35) {
        this._triggerScratchPenalty(cx, cy);
        return false;
      }
    }

    // If current tool's layer is already cleared, gently guide or no-op
    if (this.layerCleared[targetLayer]) {
      return false;
    }

    // Calibrated brush alpha: ~0.48 on discrete pass, ~0.34 on closely-spaced drag passes
    // so 2-3 sweeps over the same spot completely clear the layer!
    const baseAlpha = discreteCall ? 0.48 : 0.35;
    const brushAlpha = clamp(baseAlpha * powerMult, 0.28, 0.88);
    const ctx = this._getLayerCtx(targetLayer);

    this._eraseRadialDab(ctx, cx, cy, r, brushAlpha);

    // Brass brush can also gently thin stubborn grime overhang beneath it
    let touchedGrime = false;
    if (tool === 'brush' && !this.layerCleared.grime) {
      this._eraseRadialDab(this.grimeCtx, cx, cy, r * 0.72, brushAlpha * 0.45);
      touchedGrime = true;
      if (!deferGridSync) {
        this._refreshGridRegion(cx - r, cy - r, cx + r, cy + r, 'grime');
        this._recomputeLayerProgress('grime');
      }
    }

    if (tool === 'polish') {
      this._paintLusterDab(cx, cy, r, clamp(0.42 * powerMult, 0.3, 0.9));
    }

    if (deferGridSync) {
      if (!this._batchedScrubDirty) {
        this._batchedScrubDirty = {
          minX: cx - r,
          minY: cy - r,
          maxX: cx + r,
          maxY: cy + r,
          targetLayer,
          touchedGrime
        };
      } else {
        const b = this._batchedScrubDirty;
        b.minX = Math.min(b.minX, cx - r);
        b.minY = Math.min(b.minY, cy - r);
        b.maxX = Math.max(b.maxX, cx + r);
        b.maxY = Math.max(b.maxY, cy + r);
        b.targetLayer = targetLayer;
        b.touchedGrime = b.touchedGrime || touchedGrime;
      }
    } else {
      this._refreshGridRegion(cx - r, cy - r, cx + r, cy + r, targetLayer);
      this._recomputeLayerProgress(targetLayer);
    }
    this.compositeDirty = true;

    // Material-specific visual feedback: trails & particles
    const { sx, sy } = this._canvasToScreen(cx, cy);
    const screenR = (r / CANVAS_SIZE) * this.relicScreen.size;

    if (tool === 'sponge') {
      this.wetTrails.push({
        x: sx,
        y: sy,
        r: screenR * (0.58 + Math.random() * 0.16),
        age: 0,
        maxAge: WET_TRAIL_LIFETIME
      });
      if (this.wetTrails.length > 42) this.wetTrails.shift();
      this._spawnParticles('foam', sx, sy, discreteCall ? 3 : 2, vx * 0.18, -32);
    } else if (tool === 'brush') {
      this._spawnParticles('rust', sx, sy, discreteCall ? 3 : 2, vx * 0.38, vy * 0.22 - 48);
    } else if (tool === 'polish') {
      this._spawnParticles('polish', sx, sy, discreteCall ? 3 : 2, vx * 0.15, -18);
    }

    // Audio reactivity
    this.audio?.updateScrub?.(tool, clamp(speed01, 0.15, 1.0));
    return true;
  }

  _triggerScratchPenalty(cx, cy) {
    const now = performance.now();
    if (now - this.lastScratchWarnTime < 550) return;
    this.lastScratchWarnTime = now;

    const ep = gameState.episode;
    if (ep) {
      ep.scratches = (ep.scratches || 0) + 1;
      scheduleSave();
    }
    this.scratchesList.push({
      x: cx,
      y: cy,
      frame: Math.floor(Math.random() * 8),
      angle: (Math.random() - 0.5) * 1.4
    });
    this._redrawCleanCanvas();
    this.compositeDirty = true;

    this.audio?.stopScrub?.();
    this.audio?.playScratchGrit?.();
    this.engine.addShake(0.2);

    // Icon-only warning indicator near pointer/brush (no text popup!)
    const { sx, sy } = this._canvasToScreen(cx, cy);
    this.scratchWarnTimer = 1.05;
    if (this.scratchWarnContainer) {
      this.scratchWarnContainer.visible = true;
      this.scratchWarnContainer.alpha = 1;
      this.scratchWarnContainer.position.set(sx, sy - 42);
    }
    this.toolButtons.brush?.bounce?.(1.22, 0.28);
  }

  _computeInspectCanvasPos(ep) {
    const [rx, ry, rw, rh] = this.relicDrawRect;
    const fx = Number(ep?.flawSpot?.nx ?? 0.5);
    const fy = Number(ep?.flawSpot?.ny ?? 0.5);
    const tx = rx + clamp(fx, 0.24, 0.76) * rw;
    const ty = ry + clamp(fy, 0.24, 0.76) * rh;
    if (this._isPointOnRelicCanvas(tx, ty)) {
      return { cx: tx, cy: ty };
    }
    const cx0 = rx + rw * 0.5;
    const cy0 = ry + rh * 0.5;
    for (let rad = 16; rad <= RELIC_BOX * 0.42; rad += 16) {
      for (let a = 0; a < Math.PI * 2; a += 0.5) {
        const px = cx0 + Math.cos(a) * rad;
        const py = cy0 + Math.sin(a) * rad;
        if (this._isPointOnRelicCanvas(px, py)) {
          return { cx: px, cy: py };
        }
      }
    }
    return { cx: cx0, cy: cy0 };
  }

  _positionUvMarkSprite() {
    if (!this.uvMarkSprite || !this.uvMarkSprite.visible) return;
    const { sx, sy } = this._canvasToScreen(this.inspectCanvasPos.cx, this.inspectCanvasPos.cy);
    this.uvMarkSprite.position.set(sx, sy);
    if (this.uvMarkSprite.texture && this.uvMarkSprite.texture.width > 0) {
      const target = clamp(this.relicScreen.size * 0.16, 44, 72);
      const s = target / Math.max(this.uvMarkSprite.texture.width, this.uvMarkSprite.texture.height);
      this.uvMarkSprite.scale.set(s);
    }
  }

  _showUvMarkSprite(ep) {
    if (!this.uvMarkSprite) return;
    const isFake = ep?.outcome === 'counterfeit';
    const affixDef = !isFake && ep?.provenanceId ? PROVENANCE_AFFIXES[ep.provenanceId] : null;
    const decalKey = isFake ? 'decal_uv_forgery' : (affixDef?.decalKey || 'decal_wax_seal');
    const tex = this.engine.getTexture(decalKey);
    this.uvMarkSprite.visible = true;
    this.uvMarkSprite.alpha = 0.94;
    this.uvMarkSprite.tint = isFake ? 0xe9d5ff : 0xfff3c4;
    if (tex && tex !== this.PIXI.Texture.EMPTY) {
      this.uvMarkSprite.texture = tex;
      this._positionUvMarkSprite();
    } else {
      this.engine.ensureTexture(decalKey).then((loaded) => {
        if (!this.mounted || !this.uvMarkSprite || this.uvMarkSprite.destroyed) return;
        this.uvMarkSprite.texture = loaded;
        this._positionUvMarkSprite();
      });
    }
  }

  _computeCacheCanvasPos() {
    const [rx, ry, rw, rh] = this.relicDrawRect;
    const candidates = [[0.64, 0.62], [0.36, 0.62], [0.64, 0.38], [0.5, 0.66]];
    for (const [fx, fy] of candidates) {
      const tx = rx + fx * rw;
      const ty = ry + fy * rh;
      if (this._isPointOnRelicCanvas(tx, ty) && Math.hypot(tx - this.inspectCanvasPos.cx, ty - this.inspectCanvasPos.cy) >= 74) {
        return { cx: tx, cy: ty };
      }
    }
    return { cx: rx + rw * 0.56, cy: ry + rh * 0.62 };
  }

  _positionCacheSeamSprite() {
    if (!this.cacheSeamSprite || !this.cacheSeamSprite.visible) return;
    const { sx, sy } = this._canvasToScreen(this.cacheCanvasPos.cx, this.cacheCanvasPos.cy);
    this.cacheSeamSprite.position.set(sx, sy);
    if (this.cacheSeamSprite.texture && this.cacheSeamSprite.texture.width > 0) {
      const target = clamp(this.relicScreen.size * 0.22, 56, 88);
      const s = target / Math.max(this.cacheSeamSprite.texture.width, this.cacheSeamSprite.texture.height);
      this.cacheSeamSprite.scale.set(s);
    }
    if (this.cacheGlintGfx) {
      this.cacheGlintGfx.visible = true;
      this.cacheGlintGfx.position.set(sx, sy);
    }
  }

  _syncCacheSeamVisibility() {
    const ep = gameState.episode;
    const readyToShow = Boolean(
      this.surfacesReady &&
      ep &&
      !ep.isStarter &&
      ep.hiddenCacheId &&
      !ep.cacheFound &&
      (this.layerCleared.grime || this.layerProgress.grime >= 0.72)
    );
    if (!this.cacheSeamSprite) return;
    if (!readyToShow) {
      this.cacheSeamSprite.visible = false;
      if (this.cacheGlintGfx) this.cacheGlintGfx.visible = false;
      return;
    }
    this.cacheSeamSprite.visible = true;
    const tex = this.engine.getTexture('decal_secret_seam');
    if (tex && tex !== this.PIXI.Texture.EMPTY) {
      this.cacheSeamSprite.texture = tex;
      this._positionCacheSeamSprite();
    } else {
      this.engine.ensureTexture('decal_secret_seam').then((loaded) => {
        if (!this.mounted || !this.cacheSeamSprite || this.cacheSeamSprite.destroyed) return;
        this.cacheSeamSprite.texture = loaded;
        this._positionCacheSeamSprite();
      });
    }
  }

  openHiddenCacheNow() {
    const ep = gameState.episode;
    if (!ep || ep.isStarter || !ep.hiddenCacheId || ep.cacheFound) return false;
    const cacheDef = HIDDEN_CACHES[ep.hiddenCacheId];
    if (!cacheDef) return false;
    const relic = getRelic(ep.relicKey);
    const bonus = Math.max(40, Math.round((relic.startBid * (cacheDef.bonusRatio || 0.34)) / 5) * 5);

    ep.cacheFound = true;
    ep.cacheBonus = bonus;
    gameState.cash = Math.round((gameState.cash || 0) + bonus);
    recordTrickStat('cachesFound');

    if (this.cacheSeamSprite) this.cacheSeamSprite.visible = false;
    if (this.cacheGlintGfx) this.cacheGlintGfx.visible = false;

    const { sx, sy } = this._canvasToScreen(this.cacheCanvasPos.cx, this.cacheCanvasPos.cy);
    if (this.cachePopSprite) {
      this.cachePopSprite.visible = true;
      this.cachePopSprite.alpha = 1;
      this.cachePopSprite.position.set(sx, sy);
      const tex = this.engine.getTexture(cacheDef.imageKey);
      if (tex && tex !== this.PIXI.Texture.EMPTY) {
        this.cachePopSprite.texture = tex;
        const sc = 76 / Math.max(1, Math.max(tex.width, tex.height));
        this.cachePopSprite.scale.set(sc);
      } else {
        this.engine.ensureTexture(cacheDef.imageKey).then((loaded) => {
          if (!this.mounted || !this.cachePopSprite || this.cachePopSprite.destroyed) return;
          this.cachePopSprite.texture = loaded;
          const sc = 76 / Math.max(1, Math.max(loaded.width, loaded.height));
          this.cachePopSprite.scale.set(sc);
        });
      }
      this.cachePopTimer = 1.65;
    }

    this.audio?.playFanfare?.();
    this._spawnParticles('polish', sx, sy, 16, 0, -40);
    this.hooks.syncCash?.(true);
    this.hooks.spawnCashFloat?.(bonus);
    this.onShowToast(t('workshop.cache_found', { cash: formatMoney(bonus) }), 'success');

    const done = evaluateCommissions({ kind: 'cache_found', ep });
    for (const ct of done) {
      this.hooks.syncCash?.(true);
      this.hooks.spawnCashFloat?.(ct.rewardCash);
      this.onShowToast(t('toast.contract_done', { cash: formatMoney(ct.rewardCash) }), 'success');
    }
    saveStateNow();
    return true;
  }

  _drawUvBeamAt(sx, sy) {
    if (!this.uvBeamGfx) return;
    this._uvLastScreen = { x: sx, y: sy };
    const ep = gameState.episode;
    const { cx, cy } = this._screenToCanvas(sx, sy);
    const dist = Math.hypot(cx - this.inspectCanvasPos.cx, cy - this.inspectCanvasPos.cy);
    const prox = clamp(1 - dist / 240, 0, 1);
    const isHot = prox > 0.55;
    const strokeCol = isHot
      ? (ep?.outcome === 'counterfeit' ? 0xf43f5e : 0x34d399)
      : 0xe9d5ff;

    this.uvBeamGfx.visible = true;
    this.uvBeamGfx.clear();
    this.uvBeamGfx.circle(sx, sy, 56).fill({ color: 0xa855f7, alpha: 0.22 + prox * 0.14 });
    this.uvBeamGfx.circle(sx, sy, 36).fill({ color: 0xc084fc, alpha: 0.20 + prox * 0.15 });
    this.uvBeamGfx.circle(sx, sy, 56).stroke({ color: strokeCol, width: 3.0, alpha: 0.92 });
    this.uvBeamGfx.circle(sx, sy, 60).stroke({ color: THEME.brassBright, width: 3.2, alpha: 0.96 });
    // Precision loupe reticle ticks at N / S / E / W
    const rOut = 48;
    const rIn = 38;
    this.uvBeamGfx.moveTo(sx, sy - rOut).lineTo(sx, sy - rIn)
      .moveTo(sx, sy + rIn).lineTo(sx, sy + rOut)
      .moveTo(sx - rOut, sy).lineTo(sx - rIn, sy)
      .moveTo(sx + rIn, sy).lineTo(sx + rOut, sy)
      .stroke({ color: 0xfef3c7, width: 1.6, alpha: 0.78 });
  }

  _canUvReachInspectSpot() {
    if (this.layerCleared.grime) return true;
    const gxCell = clamp(Math.floor((this.inspectCanvasPos.cx - RELIC_PAD) / CELL_PX), 0, GRID_N - 1);
    const gyCell = clamp(Math.floor((this.inspectCanvasPos.cy - RELIC_PAD) / CELL_PX), 0, GRID_N - 1);
    const idx = gyCell * GRID_N + gxCell;
    const gMax = this.layerMax.grime[idx];
    const gRatio = gMax > 0 ? this.layerCur.grime[idx] / gMax : 0;
    return gRatio <= 0.72;
  }

  _handleUvBeamAt(gx, gy) {
    const ep = gameState.episode;
    if (!ep || ep.isStarter || !this.surfacesReady) return false;
    this._drawUvBeamAt(gx, gy);
    if (ep.inspected) return true;

    const { cx, cy } = this._screenToCanvas(gx, gy);
    const dist = Math.hypot(cx - this.inspectCanvasPos.cx, cy - this.inspectCanvasPos.cy);
    if (dist > 98) return false;

    if (!this._canUvReachInspectSpot()) {
      const now = performance.now();
      if (now - this._lastDirtyUvToastAt > 2200) {
        this._lastDirtyUvToastAt = now;
        this.onShowToast(t('workshop.uv_dirty'), 'warn');
        this.toolButtons.sponge?.bounce?.(1.18, 0.24);
      }
      return false;
    }
    return this.inspectSpotNow();
  }

  inspectSpotNow() {
    const ep = gameState.episode;
    if (!ep) return false;
    this._uvAutoSweep = null;
    ep.inspected = true;
    ep.appraisedValue = computeAppraisedValue(ep.relicKey, ep.grade || 'A', 1.0, ep.playerStamp || 'genuine', ep);
    this._showUvMarkSprite(ep);
    if (this.uvHintGfx) this.uvHintGfx.visible = false;
    if (this.uvBtnPulseGfx) this.uvBtnPulseGfx.visible = false;
    const { sx, sy } = this._canvasToScreen(this.inspectCanvasPos.cx, this.inspectCanvasPos.cy);
    this.audio?.playLoupeReveal?.(1.05);
    this._spawnParticles('polish', sx, sy, 14, 0, 0);

    const isFake = ep.outcome === 'counterfeit';
    const aff = !isFake && ep.provenanceId ? PROVENANCE_AFFIXES[ep.provenanceId] : null;
    const lang = getLang();
    if (isFake) {
      this.onShowToast(t('workshop.uv_found_fake'), 'warn');
      if (this.valuePlaque && this.valuePlaque.visible) {
        this.valuePlaque.setLabel(t('workshop.forgery_alert'));
        this.valuePlaque.setValue(formatMoney(ep.appraisedValue), THEME.crimsonBright);
      }
    } else if (aff && aff.id !== 'standard_issue') {
      const lbl = aff.label?.[lang] || aff.label?.en || '';
      this.onShowToast(t('workshop.uv_affix_found', { label: lbl }), 'success');
      if (this.valuePlaque && this.valuePlaque.visible) {
        this.valuePlaque.setValue(formatMoney(ep.appraisedValue), THEME.emeraldBright);
        this.valuePlaque.bounce?.(1.12, 0.24);
      }
    } else {
      const lbl = aff?.label?.[lang] || '';
      this.onShowToast(lbl ? t('workshop.uv_affix_found', { label: lbl }) : t('workshop.uv_found_real'), 'success');
      if (this.valuePlaque && this.valuePlaque.visible) {
        this.valuePlaque.setValue(formatMoney(ep.appraisedValue), THEME.emeraldBright);
        this.valuePlaque.bounce?.(1.10, 0.22);
      }
    }
    if (this.stampReplicaBtn && this.stampReplicaBtn.visible) {
      const repVal = computeAppraisedValue(ep.relicKey, ep.grade || 'A', 1.0, 'replica', ep);
      this.stampReplicaBtn.setLabel(t('workshop.stamp_replica_val', { cash: formatMoney(repVal) }));
    }
    this._uvReleaseTimer = 0.65;
    scheduleSave();
    return true;
  }

  _getFallbackCleaningTool() {
    if (!this.layerCleared.grime) return 'sponge';
    if (!this.layerCleared.rust && this.unlockedTools.brush) return 'brush';
    if (this.unlockedTools.polish) return 'polish';
    if (this.unlockedTools.brush) return 'brush';
    return 'sponge';
  }

  _releaseUvTool() {
    this._uvAutoSweep = null;
    this._uvReleaseTimer = 0;
    if (this.uvBeamGfx) this.uvBeamGfx.visible = false;
    if (this.uvHintGfx) this.uvHintGfx.visible = false;
    if (this.toolCursorContainer) this.toolCursorContainer.visible = false;
    this.activeTool = this._getFallbackCleaningTool();
    const tex = this.engine.getTexture(TOOL_IMAGE_KEYS[this.activeTool]);
    if (this.toolCursorSprite && tex !== this.PIXI.Texture.EMPTY) {
      this.toolCursorSprite.texture = tex;
      this._updateToolCursorScale();
    }
    this._syncToolButtonsUI();
    this._syncProgressUI();
  }

  stampDecision(choice) {
    if (choice !== 'genuine' && choice !== 'replica') return false;
    if (this.phase !== 'ready' && this.phase !== 'climax') return false;
    const ep = gameState.episode;
    if (!ep) return false;

    ep.playerStamp = choice;
    ep.appraisedValue = computeAppraisedValue(ep.relicKey, ep.grade || 'A', 1.0, choice, ep);
    this.audio?.stopScrub?.();
    this.audio?.playStamp?.();
    this.engine.addShake(0.42);
    this.engine.resetCamera(0.25);
    gameState.act = 'counter';
    saveStateNow();
    if (typeof this.hooks?.switchScene === 'function') {
      this.hooks.switchScene('counter', { direction: 1 });
    } else if (typeof this.onProceedToCounter === 'function') {
      this.onProceedToCounter();
    }
    return true;
  }

  selectTool(toolId, { autoSwitch = false, userInitiated = false } = {}) {
    if (!TOOL_IMAGE_KEYS[toolId]) return false;
    if (!this.unlockedTools[toolId]) return false;
    if (this.phase === 'climax') {
      if (toolId === 'uv' && this.climax?.ctaShown) {
        this.phase = 'ready';
      } else {
        return false;
      }
    }
    if (this.phase === 'ready' && toolId !== 'uv') return false;

    const ep = gameState.episode;
    if (toolId === 'uv' && userInitiated && (!ep || ep.isStarter)) return false;

    const wasUv = this.activeTool === 'uv';

    // Toggle-off or fast-complete when clicking UV button while UV is already active
    if (toolId === 'uv' && userInitiated && wasUv && ep && !ep.isStarter) {
      if (!ep.inspected && this._canUvReachInspectSpot()) {
        if (this._uvAutoSweep) {
          this.inspectSpotNow();
        } else {
          const startPos = this._uvLastScreen || { x: this.relicScreen.cx, y: this.relicScreen.cy };
          this._uvAutoSweep = {
            elapsed: 0,
            dur: 0.42,
            startX: startPos.x,
            startY: startPos.y
          };
          this._drawUvBeamAt(startPos.x, startPos.y);
        }
        return true;
      }
      this._releaseUvTool();
      return true;
    }

    const changed = this.activeTool !== toolId;
    this.activeTool = toolId;
    this._uvReleaseTimer = 0;
    this.audio?.stopScrub?.();

    if (toolId !== 'uv') {
      this._uvAutoSweep = null;
      if (this.uvBeamGfx) this.uvBeamGfx.visible = false;
      if (this.uvHintGfx) this.uvHintGfx.visible = false;
    } else if (this.toolCursorContainer) {
      this.toolCursorContainer.visible = false;
    }

    const tex = this.engine.getTexture(TOOL_IMAGE_KEYS[toolId]);
    if (toolId !== 'uv' && this.toolCursorSprite && tex !== this.PIXI.Texture.EMPTY) {
      this.toolCursorSprite.texture = tex;
      this._updateToolCursorScale();
    }

    this._syncToolButtonsUI();
    this._syncProgressUI();

    if (toolId === 'uv' && userInitiated && ep && !ep.isStarter) {
      const targetPos = this._canvasToScreen(this.inspectCanvasPos.cx, this.inspectCanvasPos.cy);
      if (ep.inspected) {
        this._drawUvBeamAt(targetPos.sx, targetPos.sy);
        this.audio?.playLoupeReveal?.(1.0);
        this.onShowToast(t('workshop.uv_already'), 'info');
        this._uvReleaseTimer = 0.70;
      } else if (this.phase === 'ready') {
        const startPos = { x: this.relicScreen.cx, y: this.relicScreen.cy };
        this._uvAutoSweep = {
          elapsed: 0,
          dur: 0.42,
          startX: startPos.x,
          startY: startPos.y
        };
        this._drawUvBeamAt(startPos.x, startPos.y);
      } else {
        this._drawUvBeamAt(this.relicScreen.cx, this.relicScreen.cy);
        this.onShowToast(t('workshop.uv_prompt'), 'info');
      }
    }

    if (autoSwitch || (userInitiated && changed)) {
      this.toolButtons[toolId]?.bounce?.(1.24, 0.26);
    }
    return true;
  }

  // =========================================================================
  // 3-SECOND CLIMAX REVEAL FINALE (SPEC 5.2)
  // =========================================================================

  _startClimaxFinale() {
    const ep = gameState.episode;
    const grade = computeGrade(1.0, ep?.scratches || 0);
    const appraised = computeAppraisedValue(ep?.relicKey || 'gramophone', grade, 1.0, 'genuine', ep);
    const startValue = ep?.isStarter ? 0 : (ep?.purchasePrice || 0);

    if (ep) {
      ep.grade = grade;
      ep.appraisedValue = appraised;
      ep.cleanLayers = { grime: 1, rust: 1, polish: 1 };
      recordCollection(ep.relicKey, grade);
      if (ep.isStarter) gameState.tutorialDone = true;
      scheduleSave();
    }

    this.phase = 'climax';
    this.isPointerDown = false;
    this.isScrubbingRelic = false;
    this.ftueActive = false;
    if (this.handGuideContainer) this.handGuideContainer.visible = false;
    if (this.toolCursorContainer) this.toolCursorContainer.visible = false;
    this.audio?.stopScrub?.();

    // Hide all tool buttons during Climax beats 1-4; UV Loupe reappears cleanly at Beat 5
    for (const key of Object.keys(this.toolButtons)) {
      if (this.toolButtons[key]) this.toolButtons[key].visible = false;
    }
    if (this.uvBeamGfx) this.uvBeamGfx.visible = false;
    if (this.progressRing) this.progressRing.visible = false;
    if (this.toolPillContainer) this.toolPillContainer.visible = false;
    this._syncCacheSeamVisibility();

    // Prepare illustrated Grade Seal texture
    const stampKey = `stamp_grade_${grade.toLowerCase()}`;
    const stampTex = this.engine.getTexture(stampKey);
    if (this.gradeStampSprite) {
      this.gradeStampSprite.texture = stampTex;
      this.gradeStampSprite.visible = false;
      if (stampTex === this.PIXI.Texture.EMPTY) {
        this.engine.ensureTexture(stampKey).then((tLoaded) => {
          if (this.mounted && this.gradeStampSprite && !this.gradeStampSprite.destroyed) {
            this.gradeStampSprite.texture = tLoaded;
          }
        });
      }
    }

    // Prepare Value Rolling Plaque
    if (this.valuePlaque) {
      const isFakeFound = Boolean(ep?.inspected && ep?.outcome === 'counterfeit');
      const relicTitle = isFakeFound
        ? t('workshop.forgery_alert')
        : getRelicTitle(ep?.relicKey || 'gramophone', getLang());
      this.valuePlaque.setLabel(relicTitle);
      this.valuePlaque.setValue(formatMoney(startValue), THEME.goldText);
      this.valuePlaque.visible = false;
      this.valuePlaque.alpha = 0;
    }
    if (this.sellBtn) {
      this.sellBtn.setLabel(t('workshop.sell_btn'));
      this.sellBtn.visible = false;
      this.sellBtn.alpha = 0;
    }
    if (this.stampGenuineBtn) {
      this.stampGenuineBtn.setLabel(t('workshop.stamp_genuine'));
      this.stampGenuineBtn.visible = false;
      this.stampGenuineBtn.alpha = 0;
    }
    if (this.stampReplicaBtn && ep) {
      const repVal = computeAppraisedValue(ep.relicKey, grade, 1.0, 'replica', ep);
      this.stampReplicaBtn.setLabel(t('workshop.stamp_replica_val', { cash: formatMoney(repVal) }));
      this.stampReplicaBtn.visible = false;
      this.stampReplicaBtn.alpha = 0;
    }

    // Beat 1 (t = 0.0s): 0.08s crisp Hit-Stop!
    this.engine.triggerHitStop(0.08);
    this._spawnRelicBurst('polish', 20);

    if (grade === 'S') {
      this.sdk?.happytime?.();
    }

    this.climax = {
      elapsed: 0,
      speed: 1.0,
      grade,
      startValue,
      targetValue: appraised,
      zoomTriggered: false,
      sheenChimePlayed: false,
      stampShown: false,
      stampImpacted: false,
      valueStarted: false,
      valueFinished: false,
      lastTickTime: 0,
      ctaShown: false
    };

    this.resize(this.engine.getLayout());
  }

  _enterReadyStateDirectly() {
    const ep = gameState.episode;
    const grade = ep?.grade || computeGrade(1.0, ep?.scratches || 0);
    const appraised = computeAppraisedValue(ep?.relicKey || 'gramophone', grade, 1.0, ep?.playerStamp || 'genuine', ep);
    if (ep) {
      ep.grade = grade;
      ep.appraisedValue = appraised;
    }

    this.phase = 'ready';
    this.ftueActive = false;
    if (this.handGuideContainer) this.handGuideContainer.visible = false;
    if (this.toolCursorContainer) this.toolCursorContainer.visible = false;
    for (const key of Object.keys(this.toolButtons)) {
      if (!this.toolButtons[key]) continue;
      if (key === 'uv' && ep && !ep.isStarter) {
        this.toolButtons[key].visible = true;
      } else {
        this.toolButtons[key].visible = false;
      }
    }
    if (this.uvBeamGfx) this.uvBeamGfx.visible = false;
    if (this.progressRing) this.progressRing.visible = false;
    if (this.toolPillContainer) this.toolPillContainer.visible = false;
    this._syncCacheSeamVisibility();

    const stampKey = `stamp_grade_${grade.toLowerCase()}`;
    const stampTex = this.engine.getTexture(stampKey);
    if (this.gradeStampSprite) {
      this.gradeStampSprite.texture = stampTex;
      this.gradeStampSprite.visible = true;
      this.gradeStampSprite.alpha = 1;
      this.gradeStampSprite.rotation = -0.11;
      if (stampTex === this.PIXI.Texture.EMPTY) {
        this.engine.ensureTexture(stampKey).then((tLoaded) => {
          if (this.mounted && this.gradeStampSprite && !this.gradeStampSprite.destroyed) {
            this.gradeStampSprite.texture = tLoaded;
            this._positionGradeStamp(1.0);
          }
        });
      }
    }

    if (this.valuePlaque) {
      const isFakeFound = Boolean(ep?.inspected && ep?.outcome === 'counterfeit');
      this.valuePlaque.setLabel(
        isFakeFound
          ? t('workshop.forgery_alert')
          : getRelicTitle(ep?.relicKey || 'gramophone', getLang())
      );
      this.valuePlaque.setValue(formatMoney(appraised), isFakeFound ? THEME.crimsonBright : THEME.emeraldBright);
      this.valuePlaque.visible = true;
      this.valuePlaque.alpha = 1;
    }
    const showSplitStamps = Boolean(ep && !ep.isStarter);
    if (showSplitStamps) {
      if (this.sellBtn) this.sellBtn.visible = false;
      if (this.stampGenuineBtn) {
        this.stampGenuineBtn.setLabel(t('workshop.stamp_genuine'));
        this.stampGenuineBtn.visible = true;
        this.stampGenuineBtn.alpha = 1;
      }
      if (this.stampReplicaBtn && ep) {
        const repVal = computeAppraisedValue(ep.relicKey, grade, 1.0, 'replica', ep);
        this.stampReplicaBtn.setLabel(t('workshop.stamp_replica_val', { cash: formatMoney(repVal) }));
        this.stampReplicaBtn.visible = true;
        this.stampReplicaBtn.alpha = 1;
      }
    } else {
      if (ep && !ep.playerStamp) ep.playerStamp = 'genuine';
      if (this.sellBtn) {
        this.sellBtn.setLabel(t('workshop.sell_btn'));
        this.sellBtn.visible = true;
        this.sellBtn.alpha = 1;
      }
      if (this.stampGenuineBtn) this.stampGenuineBtn.visible = false;
      if (this.stampReplicaBtn) this.stampReplicaBtn.visible = false;
    }

    this.climax = {
      elapsed: CLIMAX_TOTAL_DURATION,
      speed: 1,
      grade,
      startValue: appraised,
      targetValue: appraised,
      zoomTriggered: true,
      sheenChimePlayed: true,
      stampShown: true,
      stampImpacted: true,
      valueStarted: true,
      valueFinished: true,
      lastTickTime: 0,
      ctaShown: true
    };
    this.resize(this.engine.getLayout());
  }

  _stepClimaxFinale(dt, now) {
    const cl = this.climax;
    if (!cl) return;

    if (this.phase === 'ready') {
      // Subtle celebratory breathing glow on the CTA button(s)
      const s = 1.0 + Math.sin(now * 3.8) * 0.028;
      if (this.sellBtn && this.sellBtn.visible) {
        this.sellBtn.setBaseScale(s);
      }
      if (this.stampGenuineBtn && this.stampGenuineBtn.visible) {
        this.stampGenuineBtn.setBaseScale(s);
      }
      if (this.stampReplicaBtn && this.stampReplicaBtn.visible) {
        this.stampReplicaBtn.setBaseScale(s);
      }
      return;
    }

    cl.elapsed += dt * cl.speed;
    const tSec = cl.elapsed;

    // Beat 2 (0.04s -> 0.88s): Camera zooms in 6% + bright diagonal golden sheen bar sweeps relic
    if (!cl.zoomTriggered && tSec >= 0.04) {
      cl.zoomTriggered = true;
      this.engine.zoomCamera(1.06, 0.72 / cl.speed);
    }
    if (tSec >= 0.06 && tSec <= 0.90) {
      if (!cl.sheenChimePlayed) {
        cl.sheenChimePlayed = true;
        this.audio?.playQuarterDing?.(4);
      }
      const p = clamp((tSec - 0.06) / 0.80, 0, 1);
      this._renderGoldenSheenPass(p);
    } else if (this.sheenSprite && this.sheenSprite.visible) {
      this.sheenSprite.visible = false;
    }

    // Beat 3 (0.92s -> 1.32s): Illustrated Grade Seal slams down with squash-bounce + shake + stamp SFX
    if (tSec >= 0.92 && this.gradeStampSprite) {
      if (!cl.stampShown) {
        cl.stampShown = true;
        this.gradeStampSprite.visible = true;
      }
      const sp = clamp((tSec - 0.92) / 0.24, 0, 1);
      let scaleMult = 1.0;
      if (sp < 0.65) {
        // Fast slam down from 2.3x -> 0.90x
        const k = sp / 0.65;
        scaleMult = 2.3 - 1.4 * (k * k);
      } else {
        // Impact + squash-bounce settle 0.90 -> 1.08 -> 1.0
        if (!cl.stampImpacted) {
          cl.stampImpacted = true;
          this.engine.addShake(0.45);
          this.audio?.playStamp?.();
          if (cl.grade === 'S') this.audio?.playFanfare?.();
          this._spawnParticles('polish', this.gradeStampSprite.x, this.gradeStampSprite.y, 16, 0, 0);
          const gKey = `workshop.grade_toast_${String(cl.grade || 'A').toLowerCase()}`;
          this.onShowToast(t(gKey), cl.grade === 'S' || cl.grade === 'A' ? 'success' : 'warn');
        }
        const k = (sp - 0.65) / 0.35;
        scaleMult = 0.90 + 0.10 * easeOutBack(k);
      }
      this.gradeStampSprite.alpha = clamp(sp * 3.5, 0, 1);
      this.gradeStampSprite.rotation = -0.11;
      this._positionGradeStamp(scaleMult);
    }

    // Beat 4 (1.28s -> 2.38s): Value plaque rolls from purchase cost to appraised value + ascending coin ticks
    if (tSec >= 1.28 && this.valuePlaque) {
      if (!cl.valueStarted) {
        cl.valueStarted = true;
        this.valuePlaque.visible = true;
      }
      const vp = clamp((tSec - 1.28) / 1.08, 0, 1);
      this.valuePlaque.alpha = clamp(vp * 5, 0, 1);
      const eased = easeOutCubic(vp);
      const curVal = Math.round(cl.startValue + (cl.targetValue - cl.startValue) * eased);
      this.valuePlaque.setValue(formatMoney(curVal), vp >= 1 ? THEME.emeraldBright : THEME.goldText);

      if (vp < 1 && tSec - cl.lastTickTime >= 0.085) {
        cl.lastTickTime = tSec;
        const pitch = 0.90 + eased * 0.56;
        this.audio?.playCoinTick?.(pitch);
      } else if (vp >= 1 && !cl.valueFinished) {
        cl.valueFinished = true;
        this.valuePlaque.bounce(1.10, 0.22);
        this.audio?.playCashRegister?.();
      }
    }

    // Beat 5 (2.42s -> 2.75s): Single glowing Take to Sell CTA (starter) OR Real/Replica Stamp CTA pair!
    if (tSec >= 2.42) {
      const ep = gameState.episode;
      const showSplitStamps = Boolean(ep && !ep.isStarter);
      const bp = clamp((tSec - 2.42) / 0.28, 0, 1);
      const sc = 0.76 + 0.24 * easeOutBack(bp);

      if (showSplitStamps && this.stampGenuineBtn && this.stampReplicaBtn) {
        if (!cl.ctaShown) {
          cl.ctaShown = true;
          this.stampGenuineBtn.visible = true;
          this.stampReplicaBtn.visible = true;
          if (this.sellBtn) this.sellBtn.visible = false;
          if (this.toolButtons.uv) this.toolButtons.uv.visible = true;
          this.resize(this.engine.getLayout());
        }
        this.stampGenuineBtn.alpha = bp;
        this.stampReplicaBtn.alpha = bp;
        this.stampGenuineBtn.setBaseScale(bp >= 1 ? 1.0 : sc);
        this.stampReplicaBtn.setBaseScale(bp >= 1 ? 1.0 : sc);
        if (bp >= 1) {
          this.phase = 'ready';
          this.engine.resetCamera(0.35);
          this.resize(this.engine.getLayout());
        }
      } else if (this.sellBtn) {
        if (ep && !ep.playerStamp) ep.playerStamp = 'genuine';
        if (!cl.ctaShown) {
          cl.ctaShown = true;
          this.sellBtn.visible = true;
        }
        this.sellBtn.alpha = bp;
        this.sellBtn.setBaseScale(bp >= 1 ? 1.0 : sc);
        if (bp >= 1) {
          this.phase = 'ready';
        }
      }
    }
  }

  _renderGoldenSheenPass(progress01) {
    if (!this.sheenCtx || !this.sheenSprite) return;
    const ctx = this.sheenCtx;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    const span = CANVAS_SIZE + 340;
    const cx = -170 + span * progress01;

    ctx.save();
    ctx.translate(cx, CANVAS_SIZE * 0.5);
    ctx.rotate(-0.42);
    const barW = 175;
    const g = ctx.createLinearGradient(-barW, 0, barW, 0);
    g.addColorStop(0, 'rgba(255, 240, 175, 0)');
    g.addColorStop(0.32, 'rgba(255, 232, 145, 0.42)');
    g.addColorStop(0.5, 'rgba(255, 252, 230, 0.92)');
    g.addColorStop(0.68, 'rgba(255, 224, 128, 0.42)');
    g.addColorStop(1, 'rgba(255, 240, 175, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-barW, -CANVAS_SIZE, barW * 2, CANVAS_SIZE * 2);
    ctx.restore();

    // Clip strictly to relic's opaque alpha silhouette!
    this._clipToSilhouette(ctx);

    this.sheenSprite.visible = true;
    this.sheenSprite.alpha = Math.sin(progress01 * Math.PI);
    if (this.sheenTex && this.sheenTex.source) {
      this.sheenTex.source.update();
    }
  }

  // =========================================================================
  // PARTICLES, WET TRAILS & FRAME UPDATE LOOP
  // =========================================================================

  _spawnParticles(kind, sx, sy, count = 2, biasVx = 0, biasVy = 0) {
    const frames = this.fxFrames[kind];
    if (!frames || frames.length === 0) return;

    for (let i = 0; i < count; i++) {
      const sp = this.particlePool.pop();
      if (!sp) return;
      sp.texture = frames[Math.floor(Math.random() * frames.length)];
      sp.visible = true;
      sp.position.set(sx + (Math.random() - 0.5) * 26, sy + (Math.random() - 0.5) * 26);
      sp.rotation = Math.random() * Math.PI * 2;
      sp.tint = 0xffffff;

      let vx, vy, gravity, life, startScale, endScale, rotSpeed;
      if (kind === 'foam') {
        vx = biasVx + (Math.random() - 0.5) * 52;
        vy = biasVy - (22 + Math.random() * 44);
        gravity = -18; // Soap foam rises gently!
        life = 0.45 + Math.random() * 0.28;
        startScale = 0.08 + Math.random() * 0.06;
        endScale = 0.17 + Math.random() * 0.07;
        rotSpeed = (Math.random() - 0.5) * 2.2;
      } else if (kind === 'rust') {
        vx = biasVx + (Math.random() - 0.5) * 145;
        vy = biasVy - (45 + Math.random() * 85);
        gravity = 540; // Rust crumbs fall with crisp gravity!
        life = 0.42 + Math.random() * 0.24;
        startScale = 0.09 + Math.random() * 0.06;
        endScale = 0.04;
        rotSpeed = (Math.random() - 0.5) * 9.0;
      } else {
        // Golden polish starlight sparkles
        vx = biasVx + (Math.random() - 0.5) * 68;
        vy = biasVy + (Math.random() - 0.5) * 68;
        gravity = -10;
        life = 0.42 + Math.random() * 0.30;
        startScale = 0.07 + Math.random() * 0.06;
        endScale = 0.19 + Math.random() * 0.08;
        rotSpeed = (Math.random() - 0.5) * 3.8;
      }

      sp.scale.set(startScale);
      sp.alpha = 1;

      this.particles.push({
        sp,
        kind,
        vx,
        vy,
        gravity,
        age: 0,
        life,
        startScale,
        endScale,
        rotSpeed
      });
    }
  }

  _spawnRelicBurst(kind, count = 14) {
    const r = this.relicScreen;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.35;
      const dist = r.size * (0.12 + Math.random() * 0.28);
      const sx = r.cx + Math.cos(ang) * dist;
      const sy = r.cy + Math.sin(ang) * dist;
      this._spawnParticles(kind, sx, sy, 1, Math.cos(ang) * 70, Math.sin(ang) * 70);
    }
  }

  update(dt, now) {
    if (!this.mounted) return;
    const layout = this.layout;

    // 1. Subtle 2.5D Parallax (<=1.5% viewport displacement)
    if (this.bgSprite) {
      this.engine.applyParallax(this.bgSprite, 0.55, layout.w * 0.5, layout.h * 0.5);
    }
    if (this.relicSprite) {
      this.engine.applyParallax(this.relicSprite, 0.22, this.relicScreen.cx, this.relicScreen.cy);
      if (this.sheenSprite) {
        this.sheenSprite.position.copyFrom(this.relicSprite.position);
      }
      if (this.relicShadowSprite) {
        this.engine.applyParallax(this.relicShadowSprite, 0.34, this.relicScreen.cx + 4, this.relicScreen.cy + 6);
      }
    }

    // 2. Ambient warm sunlight dust motes
    for (let i = 0; i < this.dustMotes.length; i++) {
      const m = this.dustMotes[i];
      m.nx = (m.nx + m.vx * dt) % 1;
      m.ny = (m.ny + m.vy * dt) % 1;
      m.gfx.position.set(m.nx * layout.w * 0.85, m.ny * layout.h * 0.78);
      m.gfx.alpha = m.baseAlpha * (0.55 + 0.45 * Math.sin(now * 1.4 + m.phase));
    }

    // 3. Stage-0 FTUE figure-8 hand-sponge animation
    if (this.handGuideContainer && (this.ftueActive || this.ftueAlpha > 0.01)) {
      this.ftueTime += dt;
      if (this.ftueActive) {
        this.ftueAlpha = Math.min(1, this.ftueAlpha + dt * 4);
      } else {
        this.ftueAlpha = Math.max(0, this.ftueAlpha - dt * 4.5);
      }
      this.handGuideContainer.visible = this.ftueAlpha > 0.01;
      this.handGuideContainer.alpha = this.ftueAlpha;

      const t8 = this.ftueTime * 2.15;
      const rx = this.relicScreen.size * 0.21;
      const ry = this.relicScreen.size * 0.12;
      const hx = this.relicScreen.cx + Math.sin(t8) * rx;
      const hy = this.relicScreen.cy + Math.sin(t8 * 2) * ry;
      this.handGuideContainer.position.set(hx, hy);
      this.handGuideSprite.rotation = Math.cos(t8) * 0.16;

      // Soft golden ripple halo beneath the sponge
      const pulse = 0.5 + 0.5 * Math.sin(this.ftueTime * 5.2);
      this.handGuideHalo.clear();
      this.handGuideHalo.circle(0, 0, 16 + pulse * 14)
        .stroke({ color: THEME.brassBright, width: 2.2, alpha: 0.58 * (1 - pulse * 0.5) });
    }

    // 4. Wind-sweep 0.4s auto-finish progression
    if (this.phase === 'wind_sweep') {
      this._stepWindSweep(dt);
    }

    // 5. Climax Reveal Finale choreography
    if (this.phase === 'climax' || this.phase === 'ready') {
      this._stepClimaxFinale(dt, now);
    }

    // 6. Flush offscreen composite canvas to GPU texture when dirty
    if (this.compositeDirty) {
      this._refreshCompositeCanvas();
    }

    // 7. Stop continuous scrub audio cleanly if pointer pauses > 0.09s
    if (this.isScrubbingRelic && performance.now() - this.lastMoveTime > 95) {
      this.isScrubbingRelic = false;
      this.audio?.stopScrub?.();
    }

    // 8. Physical tool cursor spring follow, -3% press compression & dynamic velocity tilt
    if (this.toolCursorContainer && this.toolCursorContainer.visible) {
      const lerpK = Math.min(1, dt * 28);
      this.cursorX += (this.pointerScreenX - this.cursorX) * lerpK;
      this.cursorY += (this.pointerScreenY - this.cursorY) * lerpK;

      const pressing = this.isPointerDown && this.phase === 'scrubbing';
      const targetScale = pressing ? 0.97 : 1.0; // Spec 5.2: compresses 3% on press!
      this.cursorScale += (targetScale - this.cursorScale) * Math.min(1, dt * 22);

      const spinVib = (pressing && this.activeTool === 'polish') ? Math.sin(now * 44) * 0.08 : 0;
      const targetRot = pressing
        ? clamp(this.cursorVelX * 0.00055, -0.34, 0.34) + spinVib
        : clamp(this.cursorVelX * 0.0002, -0.14, 0.14);
      this.cursorRot += (targetRot - this.cursorRot) * Math.min(1, dt * 16);
      this.cursorVelX *= Math.pow(0.08, dt);
      this.cursorVelY *= Math.pow(0.08, dt);

      this.toolCursorContainer.position.set(this.cursorX, this.cursorY);
      this.toolCursorContainer.scale.set(this.cursorScale);
      this.toolCursorContainer.rotation = this.cursorRot;
    }

    // 9. Icon-only scratch warning indicator decay
    if (this.scratchWarnTimer > 0 && this.scratchWarnContainer) {
      this.scratchWarnTimer = Math.max(0, this.scratchWarnTimer - dt);
      this.scratchWarnContainer.y -= dt * 22;
      const pulse = 1 + Math.sin(this.scratchWarnTimer * 24) * 0.08;
      this.scratchWarnContainer.scale.set(pulse);
      this.scratchWarnContainer.alpha = clamp(this.scratchWarnTimer * 2.2, 0, 1);
      if (this.scratchWarnTimer <= 0) {
        this.scratchWarnContainer.visible = false;
      }
    }

    // 10. Translucent wet reflective sponge trail (fades smoothly over 0.6s)
    if (this.wetTrailGfx) {
      this.wetTrailGfx.clear();
      for (let i = this.wetTrails.length - 1; i >= 0; i--) {
        const tr = this.wetTrails[i];
        tr.age += dt;
        if (tr.age >= tr.maxAge) {
          this.wetTrails.splice(i, 1);
          continue;
        }
        const a = (1 - tr.age / tr.maxAge);
        const smoothA = a * a;
        this.wetTrailGfx
          .circle(tr.x, tr.y, tr.r * (0.94 + (1 - a) * 0.12))
          .fill({ color: 0xe6f8ff, alpha: smoothA * 0.16 });
        this.wetTrailGfx
          .circle(tr.x - tr.r * 0.24, tr.y - tr.r * 0.24, tr.r * 0.34)
          .fill({ color: 0xffffff, alpha: smoothA * 0.26 });
      }
    }

    // 11. Material particles (soap foam, rust flakes with gravity, golden polish sparkles)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        p.sp.visible = false;
        this.particlePool.push(p.sp);
        this.particles.splice(i, 1);
        continue;
      }
      const k = p.age / p.life;
      p.vy += p.gravity * dt;
      p.sp.x += p.vx * dt;
      p.sp.y += p.vy * dt;
      p.sp.rotation += p.rotSpeed * dt;

      if (p.kind === 'polish') {
        const twinkle = Math.sin(k * Math.PI);
        p.sp.scale.set(p.startScale + (p.endScale - p.startScale) * twinkle);
        p.sp.alpha = twinkle;
      } else {
        p.sp.scale.set(p.startScale + (p.endScale - p.startScale) * k);
        p.sp.alpha = 1 - k * k;
      }
    }

    // 12. Hidden Cache pulsing glint & pop-up celebration animation (zero per-frame clear!)
    if (this.cacheGlintGfx && this.cacheGlintGfx.visible) {
      const pulse = 0.5 + 0.5 * Math.sin(now * 6.0);
      this.cacheGlintGfx.scale.set(0.84 + pulse * 0.32);
      this.cacheGlintGfx.alpha = 0.72 + pulse * 0.28;
    }
    if (this.cachePopTimer > 0 && this.cachePopSprite) {
      this.cachePopTimer = Math.max(0, this.cachePopTimer - dt);
      this.cachePopSprite.y -= dt * 36;
      this.cachePopSprite.alpha = this.cachePopTimer < 0.45 ? (this.cachePopTimer / 0.45) : 1;
      if (this.cachePopTimer <= 0) {
        this.cachePopSprite.visible = false;
      }
    }

    // 13. UV Loupe auto-sweep, live fluorescent clue shimmer, and Ready-phase attention pulse
    const epUv = gameState.episode;
    if (this._uvAutoSweep) {
      this._uvAutoSweep.elapsed += dt;
      const k = clamp(this._uvAutoSweep.elapsed / this._uvAutoSweep.dur, 0, 1);
      const ek = easeOutCubic(k);
      const endPos = this._canvasToScreen(this.inspectCanvasPos.cx, this.inspectCanvasPos.cy);
      const bx = this._uvAutoSweep.startX + (endPos.sx - this._uvAutoSweep.startX) * ek;
      const by = this._uvAutoSweep.startY + (endPos.sy - this._uvAutoSweep.startY) * ek;
      this._drawUvBeamAt(bx, by);
      if (k >= 1) {
        this._uvAutoSweep = null;
        this.inspectSpotNow();
      }
    }
    if (this._uvReleaseTimer > 0) {
      this._uvReleaseTimer = Math.max(0, this._uvReleaseTimer - dt);
      if (this._uvReleaseTimer <= 0 && this.activeTool === 'uv') {
        this._releaseUvTool();
      }
    }

    if (this.uvHintGfx) {
      const uvShowHint = this.activeTool === 'uv' && epUv && !epUv.isStarter
        && (this.phase === 'scrubbing' || this.phase === 'ready')
        && (!epUv.inspected || (this.cacheSeamSprite?.visible && !epUv.cacheFound));
      if (uvShowHint) {
        this.uvHintGfx.visible = true;
        this.uvHintGfx.clear();
        if (!epUv.inspected) {
          const { sx, sy } = this._canvasToScreen(this.inspectCanvasPos.cx, this.inspectCanvasPos.cy);
          const ping = (now * 1.4) % 1;
          const glow = 0.5 + 0.5 * Math.sin(now * 5.2);
          this.uvHintGfx.circle(sx, sy, 20 + glow * 8).fill({ color: 0xc084fc, alpha: 0.16 + glow * 0.12 });
          this.uvHintGfx.circle(sx, sy, 16 + ping * 28).stroke({ color: 0xe9d5ff, width: 2.0, alpha: (1 - ping) * 0.72 });
        }
        if (this.cacheSeamSprite?.visible && !epUv.cacheFound) {
          const { sx: csx, sy: csy } = this._canvasToScreen(this.cacheCanvasPos.cx, this.cacheCanvasPos.cy);
          const cpulse = 0.5 + 0.5 * Math.sin(now * 6.5);
          this.uvHintGfx.circle(csx, csy, 26 + cpulse * 8).stroke({ color: THEME.brassBright, width: 2.4, alpha: 0.85 });
        }
      } else {
        this.uvHintGfx.visible = false;
      }
    }

    if (this.uvBtnPulseGfx) {
      const uvBtn = this.toolButtons.uv;
      const shouldPulseBtn = this.phase === 'ready' && epUv && !epUv.isStarter && !epUv.inspected && uvBtn?.visible;
      if (shouldPulseBtn) {
        const pulse = 0.5 + 0.5 * Math.sin(now * 5.2);
        this.uvBtnPulseGfx.visible = true;
        this.uvBtnPulseGfx.position.set(uvBtn.x, uvBtn.y);
        this.uvBtnPulseGfx.scale.set(0.90 + pulse * 0.20);
        this.uvBtnPulseGfx.alpha = 0.68 + pulse * 0.32;
      } else {
        this.uvBtnPulseGfx.visible = false;
      }
    }
  }

  // =========================================================================
  // POINTER INPUT & TESTING / PREVIEW HOOKS
  // =========================================================================

  _bindPointerEvents() {
    const stage = this.engine.app?.stage;
    if (!stage) return;
    stage.on('pointerdown', this._onPointerDownBound);
    stage.on('globalpointermove', this._onPointerMoveBound);
    stage.on('pointerup', this._onPointerUpBound);
    stage.on('pointerupoutside', this._onPointerUpBound);
    this.engine.app?.canvas?.addEventListener('pointerleave', this._onPointerLeaveBound);
  }

  _unbindPointerEvents() {
    const stage = this.engine.app?.stage;
    if (stage) {
      stage.off('pointerdown', this._onPointerDownBound);
      stage.off('globalpointermove', this._onPointerMoveBound);
      stage.off('pointerup', this._onPointerUpBound);
      stage.off('pointerupoutside', this._onPointerUpBound);
    }
    this.engine.app?.canvas?.removeEventListener('pointerleave', this._onPointerLeaveBound);
  }

  _handlePointerDown(e) {
    if (!this.mounted || this.engine.paused) return;
    this.audio?.init?.();

    const gx = e.global?.x ?? 0;
    const gy = e.global?.y ?? 0;
    this.pointerScreenX = gx;
    this.pointerScreenY = gy;
    this.cursorX = gx;
    this.cursorY = gy;
    this.pointerInsideStage = true;

    // Tap-to-accelerate during 3-second Climax Reveal Finale
    if (this.phase === 'climax' && this.climax) {
      this.climax.speed = 2.8;
      return;
    }

    if ((this.phase === 'scrubbing' || this.phase === 'ready') && this.cacheSeamSprite?.visible) {
      const { cx: ccx, cy: ccy } = this._screenToCanvas(gx, gy);
      if (Math.hypot(ccx - this.cacheCanvasPos.cx, ccy - this.cacheCanvasPos.cy) <= 62) {
        this.openHiddenCacheNow();
        return;
      }
    }

    if (this.phase === 'ready' && this.gradeStampSprite?.visible) {
      if (Math.hypot(gx - this.gradeStampSprite.x, gy - this.gradeStampSprite.y) <= 46) {
        const g = String(gameState.episode?.grade || 'A').toLowerCase();
        this.audio?.playUiClick?.();
        this.onShowToast(t(`workshop.grade_toast_${g}`), g === 's' || g === 'a' ? 'success' : 'warn');
        if (this.activeTool === 'uv') this._releaseUvTool();
        return;
      }
    }

    if (this.activeTool === 'uv' && (this.phase === 'scrubbing' || this.phase === 'ready')) {
      const r = this.relicScreen;
      const insideRelic = gx >= r.x - 28 && gx <= r.x + r.w + 28 && gy >= r.y - 28 && gy <= r.y + r.h + 28;
      if (!insideRelic) {
        this._releaseUvTool();
        return;
      }
      this.isPointerDown = true;
      this._uvReleaseTimer = 0;
      this._handleUvBeamAt(gx, gy);
      return;
    }

    if (this.phase !== 'scrubbing') return;

    this.isPointerDown = true;
    this.lastMoveTime = performance.now();
    if (this.toolCursorContainer && this.activeTool !== 'uv') {
      this.toolCursorContainer.visible = true;
      this.toolCursorContainer.position.set(gx, gy);
    }

    const { cx, cy } = this._screenToCanvas(gx, gy);
    this.lastScrubCanvasX = cx;
    this.lastScrubCanvasY = cy;

    if (this._isPointOnRelicCanvas(cx, cy)) {
      this.isScrubbingRelic = true;
      this._applyScrubDab(cx, cy, 0.55, 0, 0, false);
    }
  }

  _handlePointerMove(e) {
    if (!this.mounted || this.engine.paused) return;
    const gx = e.global?.x ?? 0;
    const gy = e.global?.y ?? 0;
    const dxScreen = gx - this.pointerScreenX;
    const dyScreen = gy - this.pointerScreenY;
    const nowMs = performance.now();
    const dtSec = Math.max(0.008, (nowMs - (this.lastMoveTime || nowMs - 16)) / 1000);

    this.pointerScreenX = gx;
    this.pointerScreenY = gy;
    this.pointerInsideStage = true;
    this.cursorVelX = dxScreen / dtSec;
    this.cursorVelY = dyScreen / dtSec;

    if (this.toolCursorContainer) {
      if (this.phase === 'scrubbing' && this.activeTool !== 'uv' && !this.ftueActive) {
        this.toolCursorContainer.visible = true;
      } else {
        this.toolCursorContainer.visible = false;
      }
    }

    if (this.activeTool === 'uv' && (this.phase === 'scrubbing' || this.phase === 'ready')) {
      if (!this._uvAutoSweep) {
        const r = this.relicScreen;
        const nearRelic = gx >= r.x - 36 && gx <= r.x + r.w + 36 && gy >= r.y - 36 && gy <= r.y + r.h + 36;
        if (nearRelic) {
          this._handleUvBeamAt(gx, gy);
        }
      }
      return;
    }

    if (!this.isPointerDown || this.phase !== 'scrubbing') return;

    this.lastMoveTime = nowMs;
    const { cx, cy } = this._screenToCanvas(gx, gy);
    const speedPx = Math.hypot(dxScreen, dyScreen) / dtSec;
    const speed01 = clamp(speedPx / 880, 0.18, 1.0);

    const prevX = this.lastScrubCanvasX >= 0 ? this.lastScrubCanvasX : cx;
    const prevY = this.lastScrubCanvasY >= 0 ? this.lastScrubCanvasY : cy;
    const dist = Math.hypot(cx - prevX, cy - prevY);
    const stepSpacing = Math.max(18, this._getBrushRadiusPx() * 0.56);

    if (dist < stepSpacing * 0.45) {
      return;
    }

    const steps = Math.max(1, Math.min(8, Math.ceil(dist / stepSpacing)));
    let hitAny = false;
    this._batchedScrubDirty = null;
    for (let i = 1; i <= steps; i++) {
      const k = i / steps;
      const ix = prevX + (cx - prevX) * k;
      const iy = prevY + (cy - prevY) * k;
      if (this._applyScrubDab(ix, iy, speed01, this.cursorVelX, this.cursorVelY, false, true)) {
        hitAny = true;
      }
    }
    if (this._batchedScrubDirty) {
      const b = this._batchedScrubDirty;
      this._batchedScrubDirty = null;
      if (b.touchedGrime && !this.layerCleared.grime) {
        this._refreshGridRegion(b.minX, b.minY, b.maxX, b.maxY, 'grime');
        this._recomputeLayerProgress('grime');
      }
      if (!this.layerCleared[b.targetLayer]) {
        this._refreshGridRegion(b.minX, b.minY, b.maxX, b.maxY, b.targetLayer);
        this._recomputeLayerProgress(b.targetLayer);
      }
    }

    this.lastScrubCanvasX = cx;
    this.lastScrubCanvasY = cy;

    if (hitAny) {
      this.isScrubbingRelic = true;
    } else if (!this._isPointOnRelicCanvas(cx, cy)) {
      this.isScrubbingRelic = false;
      this.audio?.stopScrub?.();
    }
  }

  _handlePointerUp() {
    this.isPointerDown = false;
    this.isScrubbingRelic = false;
    this.lastScrubCanvasX = -1;
    this.lastScrubCanvasY = -1;
    this.audio?.stopScrub?.();
  }

  _handlePointerLeave() {
    this.pointerInsideStage = false;
    if (!this.isPointerDown && this.toolCursorContainer) {
      this.toolCursorContainer.visible = false;
    }
    this._handlePointerUp();
  }

  // =========================================================================
  // RESPONSIVE LAYOUT (ALL 6 VIEWPORTS x 3 LANGUAGES — ZERO OVERLAP/TRUNCATION)
  // =========================================================================

  resize(layout) {
    this.layout = layout || this.engine.getLayout();
    const { w, h, portrait, safeTop, safeBottom } = this.layout;

    // 1. Background fit-cover with bleed for <=1.5% parallax
    if (this.bgSprite) {
      this.engine.fitBackgroundSprite(this.bgSprite, w, h, 1.06);
    }

    // 2. Smooth sunlit upper-left golden key-light glow sprite (radial gradient, zero banding)
    if (this.keyLightSprite) {
      const glowDiam = Math.max(w, h) * 1.72;
      this.keyLightSprite.scale.set(glowDiam / 512);
      this.keyLightSprite.position.set(w * 0.12, h * 0.10);
    }

    // Toast sits centered directly beneath top bar (~y = 64..102), so keep relic top clear
    // to guarantee ZERO Toast <-> focalRect overlap on all 6 viewports!
    const toastClearTop = h <= 450 ? 102 : 112;

    let relicSize, relicCx, relicCy;
    let toolR, ringR;

    const showSplitStamps = Boolean(gameState.episode && !gameState.episode.isStarter);
    const inClimaxOrReady = this.phase === 'climax' || this.phase === 'ready';
    const hasUv = Boolean(this.toolButtons.uv && (this.toolButtons.uv.visible || (inClimaxOrReady && showSplitStamps)));

    if (portrait) {
      // Portrait Mobile (360x640, 390x844):
      toolR = hasUv ? (w <= 370 ? 24 : 26) : (w <= 370 ? 28 : 31); // diameter >= 48px >= 44px
      ringR = w <= 370 ? 25 : 28;
      const bottomRowY = h - Math.max(safeBottom + toolR + 12, 64);
      const progressRowY = bottomRowY - toolR - ringR - (h >= 760 ? 28 : 24);

      const availH = Math.max(180, progressRowY - ringR - 14 - toastClearTop);
      relicSize = Math.round(Math.min(w * 0.88, availH, h * 0.62));
      relicCx = Math.round(w * 0.5);
      relicCy = Math.round(toastClearTop + availH * (h >= 760 ? 0.48 : 0.5));

      if (hasUv) {
        const gap = Math.min(78, Math.floor((w - 58) / 3));
        ['sponge', 'brush', 'polish', 'uv'].forEach((id, idx) => {
          const btn = this.toolButtons[id];
          if (!btn) return;
          btn.setRadius(toolR);
          if (id === 'uv' && inClimaxOrReady) {
            btn.position.set(w - toolR - 22, Math.round(progressRowY));
          } else {
            btn.position.set(Math.round(w * 0.5 + (idx - 1.5) * gap), Math.round(bottomRowY));
          }
        });
      } else {
        const gap = Math.min(98, Math.floor((w - 40) / 3));
        ['sponge', 'brush', 'polish'].forEach((id, idx) => {
          const btn = this.toolButtons[id];
          if (!btn) return;
          btn.setRadius(toolR);
          btn.position.set(Math.round(w * 0.5 + (idx - 1) * gap), Math.round(bottomRowY));
        });
      }

      // Progress ring + 1-line active tool name pill centered beneath relic
      this._layoutProgressAndToolPill(w * 0.5, progressRowY, ringR, Math.min(132, w * 0.36));

      // Climax Value Plaque & CTA button(s)
      const sGap = 10;
      const sW = Math.min(158, Math.floor((w - 38) / 2));
      const sx0 = Math.round((w - (sW * 2 + sGap)) * 0.5);
      if (this.valuePlaque) {
        if (showSplitStamps && hasUv) {
          const leftX = Math.max(14, sx0);
          const plaqueW = Math.min(232, w - leftX - (toolR * 2 + 44));
          this.valuePlaque.setSize(plaqueW, 56);
          this.valuePlaque.position.set(Math.round(leftX + plaqueW * 0.5), Math.round(progressRowY));
        } else {
          this.valuePlaque.setSize(Math.min(280, w - 32), 58);
          this.valuePlaque.position.set(Math.round(w * 0.5), Math.round(progressRowY));
        }
      }
      if (this.sellBtn) {
        this.sellBtn.setSize(Math.min(248, w - 44), 52);
        this.sellBtn.position.set(Math.round(w * 0.5), Math.round(bottomRowY));
      }
      if (this.stampGenuineBtn && this.stampReplicaBtn) {
        this.stampGenuineBtn.setSize(sW, 50);
        this.stampReplicaBtn.setSize(sW, 50);
        this.stampGenuineBtn.position.set(Math.round(sx0 + sW * 0.5), Math.round(bottomRowY));
        this.stampReplicaBtn.position.set(Math.round(sx0 + sW + sGap + sW * 0.5), Math.round(bottomRowY));
      }
    } else {
      // Landscape (1920x1080, 1280x720, 800x450, 844x390):
      toolR = hasUv
        ? (h >= 620 ? 29 : (h >= 440 ? 25 : 24))
        : (h >= 620 ? 33 : (h >= 440 ? 28 : 25)); // diameter >= 48px >= 44px
      ringR = h >= 620 ? 32 : (h >= 440 ? 24 : 22);

      const bottomZoneH = h >= 620 ? Math.max(138, Math.round(h * 0.19)) : (h >= 440 ? 70 : 66);
      const availH = Math.max(170, h - toastClearTop - bottomZoneH);
      const targetRelicH = clamp(h * 0.62, availH * 0.88, availH);
      const rightRailW = toolR * 2 + 48;
      const maxRelicW = w - rightRailW * 2;
      relicSize = Math.round(Math.min(targetRelicH, Math.max(200, maxRelicW)));
      relicCx = Math.round(w * 0.49);
      relicCy = Math.round(toastClearTop + availH * 0.5);

      const rightX = Math.round(w - Math.max(30, w * 0.045) - toolR);
      if (hasUv) {
        const stackGap = toolR * 2 + (h >= 620 ? 16 : (h >= 440 ? 10 : 8));
        const halfSpan = stackGap * 1.5 + toolR;
        const stackCenterY = Math.round(clamp(relicCy, safeTop + halfSpan + 6, h - safeBottom - halfSpan - 4));
        ['sponge', 'brush', 'polish', 'uv'].forEach((id, idx) => {
          const btn = this.toolButtons[id];
          if (!btn) return;
          btn.setRadius(toolR);
          if (id === 'uv' && inClimaxOrReady) {
            btn.position.set(rightX, relicCy);
          } else {
            btn.position.set(rightX, Math.round(stackCenterY + (idx - 1.5) * stackGap));
          }
        });
      } else {
        const stackGap = toolR * 2 + (h >= 620 ? 22 : (h >= 440 ? 14 : 10));
        const stackCenterY = Math.round(clamp(relicCy, safeTop + stackGap + toolR + 8, h - safeBottom - stackGap - toolR - 6));
        ['sponge', 'brush', 'polish'].forEach((id, idx) => {
          const btn = this.toolButtons[id];
          if (!btn) return;
          btn.setRadius(toolR);
          btn.position.set(rightX, Math.round(stackCenterY + (idx - 1) * stackGap));
        });
      }

      // Progress ring + sleek active tool pill centered beneath relic
      const bottomY = Math.round(Math.min(h - safeBottom - ringR - 2, relicCy + relicSize * 0.5 + ringR + 12));
      this._layoutProgressAndToolPill(relicCx, bottomY, ringR, 140);

      // Climax Value Plaque & CTA(s)
      const plaqueH = h <= 450 ? 44 : 56;
      const ctaH = h <= 450 ? 44 : 50;
      if (this.valuePlaque && this.sellBtn) {
        if (h <= 450) {
          const rowY = Math.round(h - Math.min(safeBottom, 20) - ctaH * 0.5);
          if (showSplitStamps && this.stampGenuineBtn && this.stampReplicaBtn) {
            const plaqueW = Math.min(184, Math.floor(w * 0.25));
            const sW = Math.min(144, Math.floor(w * 0.20));
            this.valuePlaque.setSize(plaqueW, plaqueH);
            this.stampGenuineBtn.setSize(sW, ctaH);
            this.stampReplicaBtn.setSize(sW, ctaH);
            const totalRow = plaqueW + 10 + sW + 8 + sW;
            const startX = Math.round(w * 0.47 - totalRow * 0.5);
            this.valuePlaque.position.set(startX + plaqueW * 0.5, rowY);
            this.stampGenuineBtn.position.set(startX + plaqueW + 10 + sW * 0.5, rowY);
            this.stampReplicaBtn.position.set(startX + plaqueW + 10 + sW + 8 + sW * 0.5, rowY);
          } else {
            const plaqueW = Math.min(220, Math.floor(w * 0.34));
            const ctaW = Math.min(200, Math.floor(w * 0.30));
            this.valuePlaque.setSize(plaqueW, plaqueH);
            this.sellBtn.setSize(ctaW, ctaH);
            const totalRow = plaqueW + 18 + ctaW;
            const startX = Math.round(w * 0.5 - totalRow * 0.5);
            this.valuePlaque.position.set(startX + plaqueW * 0.5, rowY);
            this.sellBtn.position.set(startX + plaqueW + 18 + ctaW * 0.5, rowY);
          }
        } else {
          const ctaY = Math.round(h - safeBottom - ctaH * 0.5 - 4);
          const plaqueY = Math.round(ctaY - ctaH * 0.5 - plaqueH * 0.5 - 12);
          this.valuePlaque.setSize(280, plaqueH);
          this.valuePlaque.position.set(relicCx, plaqueY);
          this.sellBtn.setSize(236, ctaH);
          this.sellBtn.position.set(relicCx, ctaY);
          if (this.stampGenuineBtn && this.stampReplicaBtn) {
            const sW = 180;
            const sGap = 14;
            this.stampGenuineBtn.setSize(sW, ctaH);
            this.stampReplicaBtn.setSize(sW, ctaH);
            this.stampGenuineBtn.position.set(Math.round(relicCx - sW * 0.5 - sGap * 0.5), ctaY);
            this.stampReplicaBtn.position.set(Math.round(relicCx + sW * 0.5 + sGap * 0.5), ctaY);
          }
        }
      }
    }

    this.relicScreen = {
      cx: relicCx,
      cy: relicCy,
      size: relicSize,
      x: Math.round(relicCx - relicSize * 0.5),
      y: Math.round(relicCy - relicSize * 0.5),
      w: relicSize,
      h: relicSize
    };

    // Scale & position relic & sheen sprites
    const spriteScale = relicSize / CANVAS_SIZE;
    if (this.relicSprite) {
      this.relicSprite.scale.set(spriteScale);
      this.relicSprite.position.set(relicCx, relicCy);
    }
    if (this.sheenSprite) {
      this.sheenSprite.scale.set(spriteScale);
      this.sheenSprite.position.set(relicCx, relicCy);
    }

    // Soft blurred silhouette contact shadow beneath relic on leather desk
    if (this.relicShadowSprite) {
      this.relicShadowSprite.scale.set(relicSize / 360);
      this.relicShadowSprite.position.set(relicCx + 4, relicCy + 6);
    }

    this._layoutFtueHandScale();
    this._updateToolCursorScale();
    this._positionGradeStamp(1.0);
    this._positionUvMarkSprite();
    this._positionCacheSeamSprite();
  }

  _layoutProgressAndToolPill(centerX, centerY, ringR, pillMaxW) {
    if (!this.progressRing || !this.toolPillContainer) return;
    this.progressRing.setRadius(ringR);

    // Measure 1-line short tool name pill so ring + pill pair stays optically centered!
    this.engine.fitTextToWidth(this.toolPillText, Math.max(64, pillMaxW - 22), 13);
    const pillW = Math.max(76, Math.ceil(this.toolPillText.width + 26));
    const pillH = Math.max(32, Math.min(38, Math.round(ringR * 1.25)));

    this.toolPillBg.clear();
    this.toolPillBg.roundRect(-pillW * 0.5, -pillH * 0.5 + 2, pillW, pillH, pillH * 0.5)
      .fill({ color: 0x090502, alpha: 0.44 });
    this.toolPillBg.roundRect(-pillW * 0.5, -pillH * 0.5, pillW, pillH, pillH * 0.5)
      .fill({ color: THEME.walnutDark, alpha: 0.92 })
      .stroke({ color: THEME.brass, width: 2, alpha: 0.92 });
    this.toolPillText.position.set(0, 0);

    const gap = 12;
    const totalW = ringR * 2 + gap + pillW;
    const leftX = centerX - totalW * 0.5;
    this.progressRing.position.set(Math.round(leftX + ringR), Math.round(centerY));
    this.toolPillContainer.position.set(Math.round(leftX + ringR * 2 + gap + pillW * 0.5), Math.round(centerY));
  }

  _layoutFtueHandScale() {
    if (!this.handGuideSprite || !this.handGuideSprite.texture || !this.handGuideSprite.texture.width) return;
    const targetH = clamp(this.relicScreen.size * 0.34, 92, 172);
    const s = targetH / Math.max(1, this.handGuideSprite.texture.height);
    this.handGuideSprite.scale.set(s);
  }

  _updateToolCursorScale() {
    if (!this.toolCursorSprite || !this.toolCursorSprite.texture || !this.toolCursorSprite.texture.width) return;
    const targetSize = clamp(this.relicScreen.size * 0.20, 56, 98);
    const s = targetSize / Math.max(this.toolCursorSprite.texture.width, this.toolCursorSprite.texture.height);
    this.toolCursorSprite.scale.set(s);
  }

  _positionGradeStamp(animScaleMult = 1.0) {
    if (!this.gradeStampSprite || !this.gradeStampSprite.texture || !this.gradeStampSprite.texture.width) return;
    const r = this.relicScreen;
    const stampTarget = clamp(r.size * 0.30, 82, 148);
    const baseS = stampTarget / Math.max(this.gradeStampSprite.texture.width, this.gradeStampSprite.texture.height);
    this.gradeStampSprite.scale.set(baseS * animScaleMult);
    // Position on upper-right shoulder of the relic, strictly inside viewport
    const sx = clamp(r.cx + r.size * 0.27, 64, this.layout.w - stampTarget * 0.55);
    const sy = clamp(r.cy - r.size * 0.24, this.layout.safeTop + stampTarget * 0.55, this.layout.h - 90);
    this.gradeStampSprite.position.set(Math.round(sx), Math.round(sy));
  }

  _syncToolButtonsUI() {
    for (const id of ['sponge', 'brush', 'polish', 'uv']) {
      const btn = this.toolButtons[id];
      if (!btn) continue;
      btn.setLocked(!this.unlockedTools[id]);
      btn.setActive(this.activeTool === id);
    }
    if (this.toolPillText) {
      this.toolPillText.text = t(`workshop.tool.${this.activeTool}`);
      this._layoutProgressAndToolPill(
        this.layout.portrait ? this.layout.w * 0.5 : this.relicScreen.cx,
        this.progressRing ? this.progressRing.y : this.layout.h - 60,
        this.layout.portrait ? (this.layout.w <= 370 ? 25 : 28) : (this.layout.h >= 620 ? 32 : (this.layout.h >= 440 ? 25 : 22)),
        this.layout.portrait ? Math.min(132, this.layout.w * 0.36) : 140
      );
    }
  }

  _syncProgressUI() {
    if (!this.progressRing) return;
    const total = this._getTotalProgress();
    const curLayer = LAYER_FOR_TOOL[this.activeTool] || 'grime';
    const ringColor = total >= 0.99 ? THEME.emeraldBright : (LAYER_COLORS[curLayer] || THEME.emeraldBright);
    this.progressRing.setProgress(total, `${Math.round(total * 100)}%`, ringColor);
  }

  // =========================================================================
  // PUBLIC LANGUAGE REFRESH & TEST / PREVIEW HOOKS
  // =========================================================================

  setHooks(hooks = {}) {
    this.hooks = { ...this.hooks, ...hooks };
    if (hooks.showToast) this.onShowToast = hooks.showToast;
    if (hooks.onProceedToCounter) this.onProceedToCounter = hooks.onProceedToCounter;
  }

  refreshLocale() {
    this.refreshLanguage();
  }

  onUpgradesChanged() {
    // Brush radius & scrub power read live from getUpgradeEffect() on every dab
    this._updateToolCursorScale();
  }

  refreshLanguage() {
    if (!this.mounted) return;
    if (this.toolPillText) {
      this.toolPillText.text = t(`workshop.tool.${this.activeTool}`);
    }
    if (this.sellBtn) {
      this.sellBtn.setLabel(t('workshop.sell_btn'));
    }
    if (this.stampGenuineBtn) {
      this.stampGenuineBtn.setLabel(t('workshop.stamp_genuine'));
    }
    if (this.stampReplicaBtn && gameState.episode) {
      const repVal = computeAppraisedValue(gameState.episode.relicKey, gameState.episode.grade || 'A', 1.0, 'replica', gameState.episode);
      this.stampReplicaBtn.setLabel(t('workshop.stamp_replica_val', { cash: formatMoney(repVal) }));
    }
    if (this.valuePlaque && gameState.episode) {
      const isFakeFound = Boolean(gameState.episode.inspected && gameState.episode.outcome === 'counterfeit');
      this.valuePlaque.setLabel(
        isFakeFound
          ? t('workshop.forgery_alert')
          : getRelicTitle(gameState.episode.relicKey, getLang())
      );
    }
    this.resize(this.engine.getLayout());
  }

  onLanguageChange() {
    this.refreshLanguage();
  }

  getFocalRect() {
    const r = this.relicScreen;
    return {
      x: r.x,
      y: r.y,
      w: r.w,
      h: r.h
    };
  }

  getRelicBounds() {
    const r = this.relicScreen;
    return {
      x: r.x,
      y: r.y,
      w: r.w,
      h: r.h,
      cx: r.cx,
      cy: r.cy,
      canvasSize: CANVAS_SIZE
    };
  }

  getWorkshopState() {
    return {
      phase: this.phase,
      activeTool: this.activeTool,
      unlockedTools: { ...this.unlockedTools },
      layers: { ...this.layerProgress },
      layerCleared: { ...this.layerCleared },
      totalProgress: this._getTotalProgress(),
      scratches: gameState.episode?.scratches || 0,
      grade: gameState.episode?.grade || null,
      appraisedValue: gameState.episode?.appraisedValue || 0,
      outcome: gameState.episode?.outcome || 'authentic',
      provenanceId: gameState.episode?.provenanceId || 'standard_issue',
      hiddenCacheId: gameState.episode?.hiddenCacheId || null,
      cacheFound: !!gameState.episode?.cacheFound,
      inspected: !!gameState.episode?.inspected,
      playerStamp: gameState.episode?.playerStamp || null,
      ftueActive: this.ftueActive,
      surfacesReady: this.surfacesReady
    };
  }

  /**
   * Testing & preview hook: scrubs at normalized (nx, ny) in [0..1, 0..1] across the relic.
   * Executes the exact same offscreen masking, 32x32 grid coverage, particle & audio pipeline
   * as real mouse/touch drags.
   */
  scrubNormalized(nx, ny, speed01 = 0.72) {
    if (!this.mounted || !this.surfacesReady) {
      return { ok: false, phase: this.phase };
    }
    if (this.phase === 'wind_sweep' && this.windSweep) {
      // Allow rapid scripted tests to finish active wind-sweep smoothly
      this._stepWindSweep(WIND_SWEEP_DURATION);
    }
    if (this.phase !== 'scrubbing') {
      return {
        ok: false,
        phase: this.phase,
        activeTool: this.activeTool,
        layers: { ...this.layerProgress },
        total: this._getTotalProgress()
      };
    }

    const [rx, ry, rw, rh] = this.relicDrawRect;
    const cx = rx + clamp(Number(nx) || 0.5, 0, 1) * rw;
    const cy = ry + clamp(Number(ny) || 0.5, 0, 1) * rh;
    const { sx, sy } = this._canvasToScreen(cx, cy);

    this.pointerScreenX = sx;
    this.pointerScreenY = sy;
    this.cursorX = sx;
    this.cursorY = sy;
    this.lastMoveTime = performance.now();

    const hit = this._applyScrubDab(cx, cy, clamp(speed01, 0.2, 1.0), 180, 0, true);
    if (this.compositeDirty) {
      this._refreshCompositeCanvas();
    }

    return {
      ok: hit,
      phase: this.phase,
      activeTool: this.activeTool,
      grime: this.layerProgress.grime,
      rust: this.layerProgress.rust,
      polish: this.layerProgress.polish,
      total: this._getTotalProgress(),
      climaxStarted: this.phase === 'climax' || this.phase === 'ready'
    };
  }
}
