import { CATALOG_V2 } from './catalog_data.js';
import { getAssetUrlByKey, getRelicImageUrl, getCacheImageUrl, getWorkshopToolImageUrl, getLoadedImage, loadImage } from './assets.js';
import { iconSvg } from './icons.js';
import { t, pickText } from './i18n.js';
import { audioEngine } from './audio.js';
import { crazyBridge } from './sdk.js';
import { gameState, scheduleSave } from './state.js';
import { showNotice, spawnMoneyFloat, isAnyModalOpen } from './modals.js';

export const ACT2_SIZE = 720;
const ACT2_PAD = 60;
const ACT2_BOX = 600;
const ACT2_GRID = 24;
const ACT2_CELLS = ACT2_GRID * ACT2_GRID;
const ACT2_CELL_PX = ACT2_BOX / ACT2_GRID; // 25px

let act2Hooks = {
  onHudUpdate: () => {},
  onEnterCounter: () => {}
};

export function configureAct2Hooks(hooks) {
  act2Hooks = { ...act2Hooks, ...hooks };
}

function makeRng(seed) {
  let s = (seed >>> 0) || 1337;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const act2Runtime = {
  canvases: {},
  ctxs: {},
  maskCanvas: null,
  maskCtx: null,
  specCanvas: null,
  specCtx: null,
  matteOff: null,
  matteOffCtx: null,
  lusterOff: null,
  lusterOffCtx: null,
  glintPoints: [],
  alphaPixels: null,
  relicImg: null,
  relicRect: [60, 60, 600, 600],
  particles: [],
  stampAnim: 0,

  // 24x24 pixel-accurate weights
  objCellWeight: new Float64Array(ACT2_CELLS),
  grimeMax: new Float64Array(ACT2_CELLS),
  grimeCur: new Float64Array(ACT2_CELLS),
  patinaMax: new Float64Array(ACT2_CELLS),
  patinaCur: new Float64Array(ACT2_CELLS),
  polishGrid: new Float32Array(ACT2_CELLS),
  scratchesList: [],

  // Surgery points in 720x720 space
  surgeryTargets: [],
  surgeryDoneFlags: [],
  surgeryMechanismTested: false,

  // Active interaction
  activeTool: 'sponge', // 'sponge' | 'deep' | 'polish' | 'surgery' | 'loupe' | 'uv'
  isDown: false,
  lastX: 0,
  lastY: 0,
  lastMoveTs: 0,
  pointerX: -1,
  pointerY: -1,
  lastScratchTs: 0,
  lastPolishWarnTs: 0,
  inspectHoldMs: 0,
  shineSweep: 0,
  fxRaf: null,
  guideOpen: false,
  surfacesReady: false
};

export function isPointOnRelic(x, y) {
  if (!act2Runtime.alphaPixels || x < 0 || y < 0 || x >= ACT2_SIZE || y >= ACT2_SIZE) return false;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  return act2Runtime.alphaPixels[(iy * ACT2_SIZE + ix) * 4 + 3] > 32;
}

function findSafeInteriorPoint(normX, normY, inset = 14) {
  const tx = ACT2_PAD + normX * ACT2_BOX;
  const ty = ACT2_PAD + normY * ACT2_BOX;
  let best = Infinity;
  let bestPt = { x: 360, y: 360 };
  for (let y = ACT2_PAD + inset; y < ACT2_SIZE - ACT2_PAD - inset; y += 6) {
    for (let x = ACT2_PAD + inset; x < ACT2_SIZE - ACT2_PAD - inset; x += 6) {
      if (
        !isPointOnRelic(x, y) ||
        !isPointOnRelic(x - inset, y) ||
        !isPointOnRelic(x + inset, y) ||
        !isPointOnRelic(x, y - inset) ||
        !isPointOnRelic(x, y + inset)
      ) {
        continue;
      }
      const d = (x - tx) ** 2 + (y - ty) ** 2;
      if (d < best) {
        best = d;
        bestPt = { x, y };
      }
    }
  }
  return bestPt;
}

function clampSpotInsideRelic(spot) {
  const cx = spot.x + spot.w * 0.5;
  const cy = spot.y + spot.h * 0.5;
  if (isPointOnRelic(cx, cy)) return { ...spot };
  const safe = findSafeInteriorPoint((cx - ACT2_PAD) / ACT2_BOX, (cy - ACT2_PAD) / ACT2_BOX, 10);
  return { x: Math.round(safe.x - spot.w * 0.5), y: Math.round(safe.y - spot.h * 0.5), w: spot.w, h: spot.h };
}

export async function initAct2Stage() {
  const ep = gameState.episode;
  if (!ep) return;

  const ids = ['mat', 'clean', 'patina', 'grime', 'fx'];
  for (const id of ids) {
    const cvs = document.getElementById(`act2-canvas-${id}`);
    if (!cvs) continue;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cvs.width = ACT2_SIZE * dpr;
    cvs.height = ACT2_SIZE * dpr;
    const ctx = cvs.getContext('2d', { willReadFrequently: id === 'patina' || id === 'grime' });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    act2Runtime.canvases[id] = cvs;
    act2Runtime.ctxs[id] = ctx;
  }

  if (!act2Runtime.maskCanvas) {
    act2Runtime.maskCanvas = document.createElement('canvas');
    act2Runtime.maskCanvas.width = ACT2_SIZE;
    act2Runtime.maskCanvas.height = ACT2_SIZE;
    act2Runtime.maskCtx = act2Runtime.maskCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (!act2Runtime.specCanvas) {
    act2Runtime.specCanvas = document.createElement('canvas');
    act2Runtime.specCanvas.width = ACT2_SIZE;
    act2Runtime.specCanvas.height = ACT2_SIZE;
    act2Runtime.specCtx = act2Runtime.specCanvas.getContext('2d');
  }

  act2Runtime.activeTool = 'sponge';
  act2Runtime.isDown = false;
  act2Runtime.pointerX = -1;
  act2Runtime.pointerY = -1;
  act2Runtime.inspectHoldMs = 0;
  act2Runtime.lastPolishWarnTs = 0;
  act2Runtime.glintPoints = [];
  act2Runtime.shineSweep = 0;
  act2Runtime.stampAnim = 0;
  act2Runtime.particles = [];
  act2Runtime.scratchesList = [];
  act2Runtime.surfacesReady = false;
  act2Runtime.surgeryMechanismTested = !!ep.workshop.surgeryDone;

  audioEngine.startBgm('workshop');
  drawTopDownCuttingMat();

  const url = getRelicImageUrl(ep.relicKey);
  let img = getLoadedImage(url);
  if (!img) img = await loadImage(url);
  act2Runtime.relicImg = img;

  buildRelicAlphaAndSurfaces(img, ep);
  setupMaterialSurgeryTargets(ep);
  redrawCleanLayer();
  bindAct2PointerEvents();
  renderAct2UI();
  startAct2FxLoop();
}

function drawTopDownCuttingMat() {
  const ctx = act2Runtime.ctxs.mat;
  if (!ctx) return;

  ctx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  const benchImg = getLoadedImage(getAssetUrlByKey('scene_workbench'));
  if (benchImg) {
    ctx.drawImage(benchImg, 0, 0, ACT2_SIZE, ACT2_SIZE);
  }
}

function buildRelicAlphaAndSurfaces(img, ep) {
  if (!img) return;
  const scale = ACT2_BOX / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const rw = (img.naturalWidth || img.width) * scale;
  const rh = (img.naturalHeight || img.height) * scale;
  const rx = (ACT2_SIZE - rw) * 0.5;
  const ry = (ACT2_SIZE - rh) * 0.5;
  act2Runtime.relicRect = [rx, ry, rw, rh];

  // Offscreen 720x720 1x alpha mask for exact coordinate & cell lookup
  const mCtx = act2Runtime.maskCtx;
  mCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  mCtx.drawImage(img, rx, ry, rw, rh);
  act2Runtime.alphaPixels = mCtx.getImageData(0, 0, ACT2_SIZE, ACT2_SIZE).data;

  // Draw clean relic on cClean with grounded top-down soft shadow
  redrawCleanLayer();

  // Generate pixel-accurate procedural patina & grime layers
  generateProceduralPatinaAndGrime(ep);
  act2Runtime.surfacesReady = true;
}

function getProvenanceDecalKey(provenanceId) {
  if (provenanceId === 'estate_crest' || provenanceId === 'eccentric_tycoon') return 'decal_wax_seal';
  if (provenanceId === 'prototype_serial' || provenanceId === 'rare_misstrike' || provenanceId === 'grey_provenance') {
    return 'decal_serial_plate';
  }
  if (
    provenanceId === 'museum_archive' ||
    provenanceId === 'expedition_tag' ||
    provenanceId === 'master_signed' ||
    provenanceId === 'cinema_hero_prop' ||
    provenanceId === 'heist_recovery'
  ) {
    return 'decal_archive_label';
  }
  return null;
}

function redrawCleanLayer() {
  const ctx = act2Runtime.ctxs.clean;
  const img = act2Runtime.relicImg;
  const ep = gameState.episode;
  if (!ctx || !img || !ep) return;

  const relic = CATALOG_V2.relics[ep.relicKey];
  const [rx, ry, rw, rh] = act2Runtime.relicRect;
  ctx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);

  // Soft 6px grounded shadow below object (top-left key light)
  ctx.save();
  ctx.filter = 'drop-shadow(7px 9px 10px rgba(0, 0, 0, 0.68))';
  const unpowered = relic.materialFamily === 'electronics' && !ep.workshop.surgeryDone;
  if (unpowered) {
    ctx.filter += ' brightness(0.75) saturate(0.85)';
  } else if (relic.materialFamily === 'electronics' && ep.workshop.surgeryDone) {
    if (ep.workshop.polishPct >= 85) {
      ctx.filter += ' brightness(1.02) contrast(1.05) saturate(1.10)';
    } else {
      ctx.filter += ' brightness(1.06) saturate(1.12)';
    }
  } else if (ep.workshop.polishPct >= 85) {
    ctx.filter += ' contrast(1.06) saturate(1.08)';
  }
  ctx.drawImage(img, rx, ry, rw, rh);
  ctx.restore();

  // Modular Provenance Decal, Engraved Hallmark & Hidden-Cache Secret Seam Overlays
  if (ep.outcome === 'authentic' && relic.stampPos) {
    const decalKey = getProvenanceDecalKey(ep.provenanceId);
    const spot = clampSpotInsideRelic(relic.stampPos);
    if (decalKey) {
      const decalImg = getLoadedImage(getAssetUrlByKey(decalKey));
      if (decalImg) {
        const dw = decalKey === 'decal_wax_seal' ? 44 : 52;
        const dh = decalKey === 'decal_wax_seal' ? 44 : 34;
        const dx = spot.x + spot.w * 0.5 - dw * 0.5;
        const dy = spot.y + spot.h * 0.5 - dh * 0.5;
        ctx.save();
        ctx.globalAlpha = 0.86;
        ctx.drawImage(decalImg, dx, dy, dw, dh);
        ctx.restore();
      }
    } else {
      const hallImg = getLoadedImage(getAssetUrlByKey('fx_hallmarks'));
      if (hallImg) {
        const idx = (ep.seed >>> 0) % 8;
        const fx = (idx % 4) * 256;
        const fy = Math.floor(idx / 4) * 256;
        ctx.save();
        ctx.globalAlpha = 0.62;
        ctx.drawImage(hallImg, fx, fy, 256, 256, spot.x + spot.w * 0.5 - 18, spot.y + spot.h * 0.5 - 18, 36, 36);
        ctx.restore();
      }
    }
  }
  if (ep.hiddenCacheId && !ep.workshop.cacheFound && act2Runtime.surgeryTargets.length > 0) {
    const seamImg = getLoadedImage(getAssetUrlByKey('decal_secret_seam'));
    if (seamImg) {
      const sp = act2Runtime.surgeryTargets[act2Runtime.surgeryTargets.length - 1];
      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.drawImage(seamImg, sp.x - 42, sp.y - 7, 84, 14);
      ctx.restore();
    }
  }

  // Warm illuminated LED/dial glow when electronics are powered on
  if (relic.materialFamily === 'electronics' && ep.workshop.surgeryDone) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const glow = ctx.createRadialGradient(360, 320, 18, 360, 340, 210);
    glow.addColorStop(0, 'rgba(255, 200, 90, 0.28)');
    glow.addColorStop(1, 'rgba(255, 180, 70, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(ACT2_PAD, ACT2_PAD, ACT2_BOX, ACT2_BOX);
    ctx.restore();
  }

  // Real painted surface scratch decals masked to relic silhouette
  const scratchImg = getLoadedImage(getAssetUrlByKey('fx_scratch'));
  if (scratchImg && act2Runtime.scratchesList.length > 0) {
    for (const sc of act2Runtime.scratchesList) {
      const f = sc.frame || 0;
      const sx = (f % 4) * 256;
      const sy = Math.floor(f / 4) * 256;
      ctx.save();
      ctx.translate(sc.x, sc.y);
      ctx.rotate(sc.angle || 0);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = 0.82;
      ctx.drawImage(scratchImg, sx, sy, 256, 256, -28, -28, 56, 56);
      ctx.restore();
    }
  }
}

function paintTiledRasterLayer(ctx, img, filterStr, passes) {
  if (!img) return;
  for (let i = 0; i < passes.length; i++) {
    const p = passes[i];
    ctx.save();
    ctx.globalAlpha = p.alpha;
    if (filterStr) ctx.filter = filterStr;
    ctx.translate(360 + p.dx, 360 + p.dy);
    ctx.rotate(p.rot);
    const tileSz = p.tileSz;
    for (let y = -tileSz * 2; y < tileSz * 2; y += tileSz) {
      for (let x = -tileSz * 2; x < tileSz * 2; x += tileSz) {
        ctx.drawImage(img, x, y, tileSz, tileSz);
      }
    }
    ctx.restore();
  }
}

function generateProceduralPatinaAndGrime(ep) {
  const savedGrime = ep.workshop.grimeCleared || 0;
  const savedPatina = ep.workshop.patinaCleared || 0;
  const relic = CATALOG_V2.relics[ep.relicKey];
  const family = relic.materialFamily;
  const rng = makeRng(ep.seed);

  // Use offscreen 1x canvases for exact pixel initialization & fast local cell sampling
  if (!act2Runtime.patinaOff) {
    act2Runtime.patinaOff = document.createElement('canvas');
    act2Runtime.patinaOff.width = ACT2_SIZE;
    act2Runtime.patinaOff.height = ACT2_SIZE;
    act2Runtime.patinaOffCtx = act2Runtime.patinaOff.getContext('2d', { willReadFrequently: true });

    act2Runtime.grimeOff = document.createElement('canvas');
    act2Runtime.grimeOff.width = ACT2_SIZE;
    act2Runtime.grimeOff.height = ACT2_SIZE;
    act2Runtime.grimeOffCtx = act2Runtime.grimeOff.getContext('2d', { willReadFrequently: true });

    act2Runtime.matteOff = document.createElement('canvas');
    act2Runtime.matteOff.width = ACT2_SIZE;
    act2Runtime.matteOff.height = ACT2_SIZE;
    act2Runtime.matteOffCtx = act2Runtime.matteOff.getContext('2d');

    act2Runtime.lusterOff = document.createElement('canvas');
    act2Runtime.lusterOff.width = ACT2_SIZE;
    act2Runtime.lusterOff.height = ACT2_SIZE;
    act2Runtime.lusterOffCtx = act2Runtime.lusterOff.getContext('2d');
  }

  const pCtx = act2Runtime.patinaOffCtx;
  const gCtx = act2Runtime.grimeOffCtx;
  const mCtx = act2Runtime.matteOffCtx;
  const lCtx = act2Runtime.lusterOffCtx;
  pCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  gCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  mCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  lCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);

  // 1. Real Raster Patina / Varnish / Oxide Crust (3 multi-rotated passes for seamless organic depth)
  const patImg = getLoadedImage(getAssetUrlByKey(family === 'canvas_wood' ? 'tex_varnish' : 'tex_patina'));
  const familyFilter = {
    mechanical: 'contrast(1.06) brightness(0.92)',
    ceramic_jade: 'grayscale(0.75) brightness(1.32) sepia(0.28) contrast(0.95)',
    canvas_wood: 'sepia(0.32) saturate(1.22) brightness(0.9)',
    electronics: 'grayscale(0.6) brightness(0.68) sepia(0.24) contrast(1.15)'
  }[family];
  const rBase = rng() * Math.PI * 2;
  paintTiledRasterLayer(pCtx, patImg, familyFilter, [
    { dx: (rng() - 0.5) * 160, dy: (rng() - 0.5) * 160, rot: rBase, tileSz: 360, alpha: 0.94 },
    { dx: (rng() - 0.5) * 160, dy: (rng() - 0.5) * 160, rot: rBase + Math.PI * 0.52, tileSz: 320, alpha: 0.88 },
    { dx: (rng() - 0.5) * 160, dy: (rng() - 0.5) * 160, rot: rBase + Math.PI * 1.15, tileSz: 280, alpha: 0.72 }
  ]);

  // Add real flake encrustation on oxidized mechanical/electronics units
  const flakeImg = getLoadedImage(getAssetUrlByKey('fx_rust_flakes'));
  if (flakeImg && (family === 'mechanical' || family === 'electronics')) {
    const flakeCoords = [[0, 0], [256, 0], [512, 0], [768, 0], [0, 256]];
    for (let i = 0; i < 20; i++) {
      const [fx, fy] = flakeCoords[i % flakeCoords.length];
      const cx = ACT2_PAD + rng() * ACT2_BOX;
      const cy = ACT2_PAD + rng() * ACT2_BOX;
      const sz = 48 + rng() * 52;
      pCtx.save();
      pCtx.translate(cx, cy);
      pCtx.rotate(rng() * Math.PI * 2);
      pCtx.globalAlpha = family === 'mechanical' ? 0.58 : 0.34;
      if (family === 'electronics') pCtx.filter = 'grayscale(0.8) brightness(0.55)';
      pCtx.drawImage(flakeImg, fx, fy, 256, 256, -sz * 0.5, -sz * 0.5, sz, sz);
      pCtx.restore();
    }
  }

  // Mask patina strictly to object silhouette, preserving underlying relief contrast
  if (act2Runtime.relicImg) {
    const [rx, ry, rw, rh] = act2Runtime.relicRect;
    pCtx.save();
    pCtx.globalCompositeOperation = 'source-atop';
    pCtx.globalAlpha = 0.26;
    pCtx.filter = 'contrast(1.3) brightness(0.82)';
    pCtx.drawImage(act2Runtime.relicImg, rx, ry, rw, rh);
    pCtx.restore();
  }
  pCtx.save();
  pCtx.globalCompositeOperation = 'destination-in';
  pCtx.drawImage(act2Runtime.maskCanvas, 0, 0);
  pCtx.restore();

  // 2. Real Raster Mud & Soil Grime Crust (3 multi-rotated mud passes + real flake clusters)
  const grimeImg = getLoadedImage(getAssetUrlByKey('tex_grime'));
  const gBase = rng() * Math.PI * 2;
  paintTiledRasterLayer(gCtx, grimeImg, 'contrast(1.06) brightness(0.92)', [
    { dx: (rng() - 0.5) * 160, dy: (rng() - 0.5) * 160, rot: gBase, tileSz: 360, alpha: 0.96 },
    { dx: (rng() - 0.5) * 160, dy: (rng() - 0.5) * 160, rot: gBase + Math.PI * 0.56, tileSz: 300, alpha: 0.92 },
    { dx: (rng() - 0.5) * 160, dy: (rng() - 0.5) * 160, rot: gBase + Math.PI * 1.18, tileSz: 256, alpha: 0.86 }
  ]);
  if (flakeImg) {
    const flakeCoords = [[0, 0], [256, 0], [512, 0], [768, 0], [0, 256]];
    for (let i = 0; i < 24; i++) {
      const [fx, fy] = flakeCoords[i % flakeCoords.length];
      const cx = ACT2_PAD + rng() * ACT2_BOX;
      const cy = ACT2_PAD + rng() * ACT2_BOX;
      const sz = 44 + rng() * 54;
      gCtx.save();
      gCtx.translate(cx, cy);
      gCtx.rotate(rng() * Math.PI * 2);
      gCtx.globalAlpha = 0.42;
      gCtx.filter = 'brightness(0.68) saturate(0.65)';
      gCtx.drawImage(flakeImg, fx, fy, 256, 256, -sz * 0.5, -sz * 0.5, sz, sz);
      gCtx.restore();
    }
  }

  // Mix 3D object crevices & highlights via source-atop (preserves alpha while carving 3D relief into mud RGB)
  if (act2Runtime.relicImg) {
    const [rx, ry, rw, rh] = act2Runtime.relicRect;
    gCtx.save();
    gCtx.globalCompositeOperation = 'source-atop';
    gCtx.globalAlpha = 0.34;
    gCtx.filter = 'contrast(1.45) brightness(0.74)';
    gCtx.drawImage(act2Runtime.relicImg, rx, ry, rw, rh);
    gCtx.restore();
  }
  // Mask grime strictly to object silhouette
  gCtx.save();
  gCtx.globalCompositeOperation = 'destination-in';
  gCtx.drawImage(act2Runtime.maskCanvas, 0, 0);
  gCtx.restore();

  const savedPolish = ep.workshop.polishPct || 0;
  // Subtle dark unpolished tarnish veil so rubbing with the Buff Wheel reveals vivid original color
  const matteGrad = mCtx.createRadialGradient(360, 350, 40, 360, 350, 330);
  matteGrad.addColorStop(0, 'rgba(38, 32, 26, 0.28)');
  matteGrad.addColorStop(1, 'rgba(22, 18, 14, 0.38)');
  mCtx.fillStyle = matteGrad;
  mCtx.fillRect(ACT2_PAD, ACT2_PAD, ACT2_BOX, ACT2_BOX);
  paintTiledRasterLayer(mCtx, patImg, 'grayscale(1) brightness(0.62) contrast(0.85)', [
    { dx: (rng() - 0.5) * 120, dy: (rng() - 0.5) * 120, rot: rBase + 0.4, tileSz: 320, alpha: 0.14 }
  ]);
  applyMaskToCanvas(mCtx);

  act2Runtime.glintPoints = [
    [0.30, 0.34],
    [0.68, 0.36],
    [0.40, 0.64],
    [0.64, 0.62]
  ].map(([nx, ny]) => findSafeInteriorPoint(nx, ny, 14));

  // Measure baseline max weights from full un-erased layers first
  const pData = pCtx.getImageData(0, 0, ACT2_SIZE, ACT2_SIZE).data;
  const gData = gCtx.getImageData(0, 0, ACT2_SIZE, ACT2_SIZE).data;
  const aData = act2Runtime.alphaPixels;

  act2Runtime.objCellWeight.fill(0);
  act2Runtime.grimeMax.fill(0);
  act2Runtime.grimeCur.fill(0);
  act2Runtime.patinaMax.fill(0);
  act2Runtime.patinaCur.fill(0);
  if (ep.workshop.polishAutoFinished || savedPolish >= 85) {
    act2Runtime.polishGrid.fill(1);
    mCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
    fillFullLuster(1);
  } else if (savedPolish > 0) {
    const ratio = savedPolish / 100;
    act2Runtime.polishGrid.fill(ratio);
    mCtx.save();
    mCtx.globalCompositeOperation = 'destination-out';
    mCtx.fillStyle = `rgba(0,0,0,${(ratio * 0.85).toFixed(2)})`;
    mCtx.fillRect(0, 0, ACT2_SIZE, ACT2_SIZE);
    mCtx.restore();
    fillFullLuster(ratio * 0.85);
  } else {
    act2Runtime.polishGrid.fill(0);
  }

  for (let gy = 0; gy < ACT2_GRID; gy++) {
    const y0 = Math.floor(ACT2_PAD + gy * ACT2_CELL_PX);
    const y1 = Math.floor(ACT2_PAD + (gy + 1) * ACT2_CELL_PX);
    for (let gx = 0; gx < ACT2_GRID; gx++) {
      const x0 = Math.floor(ACT2_PAD + gx * ACT2_CELL_PX);
      const x1 = Math.floor(ACT2_PAD + (gx + 1) * ACT2_CELL_PX);
      const idx = gy * ACT2_GRID + gx;
      let oSum = 0;
      let pSum = 0;
      let gSum = 0;
      for (let y = y0; y < y1; y += 2) {
        const rowOff = y * ACT2_SIZE;
        for (let x = x0; x < x1; x += 2) {
          const p = (rowOff + x) * 4 + 3;
          if (aData[p] > 32) {
            oSum += aData[p];
            pSum += pData[p];
            gSum += gData[p];
          }
        }
      }
      act2Runtime.objCellWeight[idx] = oSum;
      act2Runtime.patinaMax[idx] = pSum > 0 ? pSum : (oSum > 0 ? oSum * 0.8 : 0);
      act2Runtime.patinaCur[idx] = pSum;
      act2Runtime.grimeMax[idx] = gSum > 0 ? gSum : (oSum > 0 ? oSum * 0.8 : 0);
      act2Runtime.grimeCur[idx] = gSum;
    }
  }

  // Restore saved partial or complete cleaning progress on reload
  if (ep.workshop.autoFinished || (savedGrime >= 95 && savedPatina >= 95)) {
    pCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
    gCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
    act2Runtime.patinaCur.fill(0);
    act2Runtime.grimeCur.fill(0);
  } else {
    const restoreRng = makeRng(ep.seed + 777);
    if (savedGrime > 0) {
      const targetClear = Math.min(0.94, savedGrime / 100);
      for (let step = 0; step < Math.round(targetClear * 55); step++) {
        eraseCircleOnLayer(gCtx, ACT2_PAD + restoreRng() * ACT2_BOX, ACT2_PAD + restoreRng() * ACT2_BOX, 48, 0.96);
      }
      refreshDirtyCellsInRegion(ACT2_PAD, ACT2_PAD, ACT2_PAD + ACT2_BOX, ACT2_PAD + ACT2_BOX, 'grime');
    }
    if (savedPatina > 0) {
      const targetClear = Math.min(0.94, savedPatina / 100);
      for (let step = 0; step < Math.round(targetClear * 55); step++) {
        eraseCircleOnLayer(pCtx, ACT2_PAD + restoreRng() * ACT2_BOX, ACT2_PAD + restoreRng() * ACT2_BOX, 48, 0.96);
      }
      refreshDirtyCellsInRegion(ACT2_PAD, ACT2_PAD, ACT2_PAD + ACT2_BOX, ACT2_PAD + ACT2_BOX, 'patina');
    }
  }

  syncVisibleDirtCanvases();
  recomputeWorkshopMetrics();
}

function applyMaskToCanvas(ctx) {
  if (!ctx || !act2Runtime.maskCanvas) return;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(act2Runtime.maskCanvas, 0, 0);
  ctx.restore();
}

function paintLusterDab(x, y, r, strength = 0.72) {
  const lCtx = act2Runtime.lusterOffCtx;
  if (!lCtx) return;
  const g = lCtx.createRadialGradient(x, y, r * 0.18, x, y, r);
  g.addColorStop(0, `rgba(255,255,255,${strength})`);
  g.addColorStop(0.65, `rgba(255,255,255,${(strength * 0.58).toFixed(2)})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  lCtx.fillStyle = g;
  lCtx.beginPath();
  lCtx.arc(x, y, r, 0, Math.PI * 2);
  lCtx.fill();
}

function fillFullLuster(alpha = 1) {
  const lCtx = act2Runtime.lusterOffCtx;
  if (!lCtx) return;
  lCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  lCtx.fillStyle = `rgba(255,255,255,${alpha})`;
  lCtx.fillRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  applyMaskToCanvas(lCtx);
}

function syncVisibleDirtCanvases() {
  const vcP = act2Runtime.ctxs.patina;
  const vcG = act2Runtime.ctxs.grime;
  if (vcP) {
    vcP.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
    if (act2Runtime.matteOff) vcP.drawImage(act2Runtime.matteOff, 0, 0);
    vcP.drawImage(act2Runtime.patinaOff, 0, 0);
  }
  if (vcG) {
    vcG.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
    vcG.drawImage(act2Runtime.grimeOff, 0, 0);
  }
}

function refreshDirtyCellsInRegion(minX, minY, maxX, maxY, layerKind) {
  const gx0 = Math.max(0, Math.floor((minX - ACT2_PAD) / ACT2_CELL_PX));
  const gx1 = Math.min(ACT2_GRID - 1, Math.floor((maxX - ACT2_PAD) / ACT2_CELL_PX));
  const gy0 = Math.max(0, Math.floor((minY - ACT2_PAD) / ACT2_CELL_PX));
  const gy1 = Math.min(ACT2_GRID - 1, Math.floor((maxY - ACT2_PAD) / ACT2_CELL_PX));
  if (gx1 < gx0 || gy1 < gy0) return;

  const offCtx = layerKind === 'grime' ? act2Runtime.grimeOffCtx : act2Runtime.patinaOffCtx;
  const targetArr = layerKind === 'grime' ? act2Runtime.grimeCur : act2Runtime.patinaCur;
  const aData = act2Runtime.alphaPixels;

  const rx0 = Math.floor(ACT2_PAD + gx0 * ACT2_CELL_PX);
  const ry0 = Math.floor(ACT2_PAD + gy0 * ACT2_CELL_PX);
  const rw = Math.ceil((gx1 - gx0 + 1) * ACT2_CELL_PX);
  const rh = Math.ceil((gy1 - gy0 + 1) * ACT2_CELL_PX);
  const regData = offCtx.getImageData(rx0, ry0, rw, rh).data;

  for (let gy = gy0; gy <= gy1; gy++) {
    const y0 = Math.floor(ACT2_PAD + gy * ACT2_CELL_PX);
    const y1 = Math.floor(ACT2_PAD + (gy + 1) * ACT2_CELL_PX);
    for (let gx = gx0; gx <= gx1; gx++) {
      const idx = gy * ACT2_GRID + gx;
      if (act2Runtime.objCellWeight[idx] === 0) continue;
      const x0 = Math.floor(ACT2_PAD + gx * ACT2_CELL_PX);
      const x1 = Math.floor(ACT2_PAD + (gx + 1) * ACT2_CELL_PX);
      let sum = 0;
      for (let y = y0; y < y1; y += 2) {
        const ly = y - ry0;
        for (let x = x0; x < x1; x += 2) {
          const aIdx = (y * ACT2_SIZE + x) * 4 + 3;
          if (aData[aIdx] <= 32) continue;
          const lx = x - rx0;
          sum += regData[(ly * rw + lx) * 4 + 3];
        }
      }
      targetArr[idx] = sum;
    }
  }
}

function recomputeWorkshopMetrics() {
  const ep = gameState.episode;
  if (!ep) return;

  let gMax = 0;
  let gCur = 0;
  let pMax = 0;
  let pCur = 0;
  let polSum = 0;
  let objSum = 0;

  for (let i = 0; i < ACT2_CELLS; i++) {
    const w = act2Runtime.objCellWeight[i];
    if (w <= 0) continue;
    objSum += w;
    gMax += act2Runtime.grimeMax[i];
    gCur += act2Runtime.grimeCur[i];
    pMax += act2Runtime.patinaMax[i];
    pCur += act2Runtime.patinaCur[i];
    polSum += act2Runtime.polishGrid[i] * w;
  }

  const grimeCleared = gMax > 0 ? Math.round((1 - gCur / gMax) * 100) : 100;
  const patinaCleared = pMax > 0 ? Math.round((1 - pCur / pMax) * 100) : 100;
  const polishPct = objSum > 0 ? Math.round((polSum / objSum) * 100) : 0;

  ep.workshop.grimeCleared = Math.max(0, Math.min(100, grimeCleared));
  ep.workshop.patinaCleared = Math.max(0, Math.min(100, patinaCleared));
  ep.workshop.polishPct = Math.max(0, Math.min(100, polishPct));

  const avgClean = (ep.workshop.grimeCleared + ep.workshop.patinaCleared) * 0.5;
  if (avgClean >= 95 && !ep.workshop.autoFinished) {
    trigger95AutoFinishCascade();
  }
  if (avgClean >= 95 && ep.workshop.polishPct >= 92 && !ep.workshop.polishAutoFinished) {
    triggerPolishAutoFinish();
  }

  computeWorkshopGrade();
}

function trigger95AutoFinishCascade() {
  const ep = gameState.episode;
  if (!ep) return;
  ep.workshop.autoFinished = true;
  act2Runtime.grimeCur.fill(0);
  act2Runtime.patinaCur.fill(0);
  act2Runtime.grimeOffCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  act2Runtime.patinaOffCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  syncVisibleDirtCanvases();
  ep.workshop.grimeCleared = 100;
  ep.workshop.patinaCleared = 100;
  act2Runtime.shineSweep = 1.0;
  audioEngine.playAutoFinishSweep();
  showNotice(t('act2.auto_finish'), 'success');
}

function triggerPolishAutoFinish() {
  const ep = gameState.episode;
  if (!ep) return;
  ep.workshop.polishAutoFinished = true;
  ep.workshop.polishPct = 100;
  act2Runtime.polishGrid.fill(1);
  if (act2Runtime.matteOffCtx) act2Runtime.matteOffCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  fillFullLuster(1);
  redrawCleanLayer();
  syncVisibleDirtCanvases();
  act2Runtime.shineSweep = 1.0;
  for (let i = 0; i < 10; i++) {
    if (act2Runtime.particles.length >= 44) act2Runtime.particles.shift();
    act2Runtime.particles.push({
      kind: 'sparkle',
      frame: 1 + (i % 4),
      rot: (Math.random() - 0.5) * 0.9,
      x: 360 + (Math.random() - 0.5) * 360,
      y: 360 + (Math.random() - 0.5) * 320,
      vx: (Math.random() - 0.5) * 36,
      vy: -14 - Math.random() * 24,
      size: 28 + Math.random() * 20,
      life: 0.65,
      maxLife: 0.65
    });
  }
  audioEngine.playAutoFinishSweep();
  showNotice(t('act2.polish_finish'), 'success');
}

function computeWorkshopGrade() {
  const ep = gameState.episode;
  if (!ep) return 'D';
  const w = ep.workshop;
  const avgClean = (w.grimeCleared + w.patinaCleared) * 0.5;
  const scratchLimit = 2 + (gameState.toolTier >= 4 ? 1 : 0);

  let grade = 'D';
  if (avgClean >= 95 && w.polishPct >= 75 && w.surgeryDone && w.scratches <= scratchLimit) {
    grade = 'S';
  } else if (avgClean >= 85 && (w.surgeryDone || w.polishPct >= 45) && w.scratches <= scratchLimit + 3) {
    grade = 'A';
  } else if (avgClean >= 68) {
    grade = 'B';
  } else if (avgClean >= 40) {
    grade = 'C';
  }
  w.grade = grade;
  return grade;
}

function setupMaterialSurgeryTargets(ep) {
  const relic = CATALOG_V2.relics[ep.relicKey];
  const fam = relic.materialFamily;
  let normPts;
  if (fam === 'mechanical') {
    normPts = [[0.32, 0.38], [0.66, 0.42], [0.48, 0.68]];
  } else if (fam === 'ceramic_jade') {
    normPts = [[0.30, 0.68], [0.38, 0.58], [0.46, 0.48], [0.55, 0.39], [0.64, 0.30]];
  } else if (fam === 'canvas_wood') {
    normPts = [[0.32, 0.36], [0.65, 0.44], [0.48, 0.67]];
  } else {
    normPts = [[0.36, 0.58], [0.64, 0.60]];
  }
  act2Runtime.surgeryTargets = normPts.map(([nx, ny]) => findSafeInteriorPoint(nx, ny, 16));
  const doneBefore = !!ep.workshop.surgeryDone;
  act2Runtime.surgeryDoneFlags = act2Runtime.surgeryTargets.map((_, i) => doneBefore || ep.workshop.surgerySteps?.[i] === true);
}

function bindAct2PointerEvents() {
  const fxCanvas = act2Runtime.canvases.fx;
  if (!fxCanvas || fxCanvas.dataset.bound === '1') return;
  fxCanvas.dataset.bound = '1';

  const getPos = (e) => {
    const r = fxCanvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(ACT2_SIZE - 1, ((e.clientX - r.left) / r.width) * ACT2_SIZE)),
      y: Math.max(0, Math.min(ACT2_SIZE - 1, ((e.clientY - r.top) / r.height) * ACT2_SIZE))
    };
  };

  fxCanvas.addEventListener('pointerdown', (e) => {
    audioEngine.init();
    const { x, y } = getPos(e);
    act2Runtime.isDown = true;
    act2Runtime.lastX = x;
    act2Runtime.lastY = y;
    act2Runtime.pointerX = x;
    act2Runtime.pointerY = y;
    act2Runtime.lastMoveTs = performance.now();
    try {
      fxCanvas.setPointerCapture(e.pointerId);
    } catch (_) {}
    handleWorkshopActionAt(x, y, 160);
  });

  fxCanvas.addEventListener('pointermove', (e) => {
    const { x, y } = getPos(e);
    const now = performance.now();
    const dtSec = Math.max(0.008, (now - act2Runtime.lastMoveTs) / 1000);
    const dist = Math.hypot(x - act2Runtime.lastX, y - act2Runtime.lastY);
    act2Runtime.pointerX = x;
    act2Runtime.pointerY = y;

    if (!act2Runtime.isDown) {
      if (act2Runtime.activeTool === 'loupe' || act2Runtime.activeTool === 'uv') {
        handleInspectionHover(x, y, dtSec * 1000);
      }
      act2Runtime.lastMoveTs = now;
      return;
    }

    const speed = dist / dtSec;
    // Resample stroke along distance so fast drags leave zero gaps
    const steps = Math.max(1, Math.ceil(dist / 12));
    for (let s = 1; s <= steps; s++) {
      const ix = act2Runtime.lastX + ((x - act2Runtime.lastX) * s) / steps;
      const iy = act2Runtime.lastY + ((y - act2Runtime.lastY) * s) / steps;
      handleWorkshopActionAt(ix, iy, speed);
    }
    act2Runtime.lastX = x;
    act2Runtime.lastY = y;
    act2Runtime.lastMoveTs = now;
  });

  const endPointer = () => {
    if (!act2Runtime.isDown) return;
    act2Runtime.isDown = false;
    audioEngine.stopScrub();
    scheduleSave();
  };
  fxCanvas.addEventListener('pointerup', endPointer);
  fxCanvas.addEventListener('pointercancel', endPointer);
}

function handleWorkshopActionAt(x, y, speedPxPerSec) {
  if (!act2Runtime.surfacesReady) return;
  const tool = act2Runtime.activeTool;

  if (tool === 'loupe' || tool === 'uv') {
    handleInspectionHover(x, y, 80);
    return;
  }

  if (!isPointOnRelic(x, y)) {
    audioEngine.stopScrub();
    return;
  }

  if (tool === 'surgery') {
    handleSurgeryStrokeAt(x, y);
    return;
  }

  scrubSurfaceAt(x, y, tool, speedPxPerSec);
}

export function scrubSurfaceAt(x, y, tool = act2Runtime.activeTool, speedPxPerSec = 260) {
  if (!act2Runtime.surfacesReady || !isPointOnRelic(x, y)) return;
  const ep = gameState.episode;
  if (!ep) return;

  const tierScale = 1 + (gameState.toolTier - 1) * 0.16;
  const baseRadius = tool === 'sponge' ? 48 : tool === 'deep' ? 40 : 46;
  const r = Math.round(baseRadius * tierScale);

  // Check if deep tool hits thick visible grime before erasing
  if (tool === 'deep') {
    const gx = Math.max(0, Math.min(ACT2_GRID - 1, Math.floor((x - ACT2_PAD) / ACT2_CELL_PX)));
    const gy = Math.max(0, Math.min(ACT2_GRID - 1, Math.floor((y - ACT2_PAD) / ACT2_CELL_PX)));
    const idx = gy * ACT2_GRID + gx;
    const gRatio = act2Runtime.grimeMax[idx] > 0 ? act2Runtime.grimeCur[idx] / act2Runtime.grimeMax[idx] : 0;
    if (gRatio > 0.55 && performance.now() - act2Runtime.lastScratchTs > 450) {
      act2Runtime.lastScratchTs = performance.now();
      ep.workshop.scratches += 1;
      act2Runtime.scratchesList.push({
        x,
        y,
        frame: Math.floor(Math.random() * 8),
        angle: (Math.random() - 0.5) * 1.4
      });
      redrawCleanLayer();
      audioEngine.playScratchWarn();
      showNotice(t('act2.scratch_warn'), 'warn');
    }
  }

  if (tool === 'sponge') {
    eraseCircleOnLayer(act2Runtime.grimeOffCtx, x, y, r, 0.92);
    refreshDirtyCellsInRegion(x - r, y - r, x + r, y + r, 'grime');
  } else if (tool === 'deep') {
    eraseCircleOnLayer(act2Runtime.grimeOffCtx, x, y, r * 0.65, 0.45);
    eraseCircleOnLayer(act2Runtime.patinaOffCtx, x, y, r, 0.95);
    refreshDirtyCellsInRegion(x - r, y - r, x + r, y + r, 'grime');
    refreshDirtyCellsInRegion(x - r, y - r, x + r, y + r, 'patina');
  } else if (tool === 'polish') {
    const gx0 = Math.max(0, Math.floor((x - r - ACT2_PAD) / ACT2_CELL_PX));
    const gx1 = Math.min(ACT2_GRID - 1, Math.floor((x + r - ACT2_PAD) / ACT2_CELL_PX));
    const gy0 = Math.max(0, Math.floor((y - r - ACT2_PAD) / ACT2_CELL_PX));
    const gy1 = Math.min(ACT2_GRID - 1, Math.floor((y + r - ACT2_PAD) / ACT2_CELL_PX));
    let cleanCells = 0;
    let blockedCells = 0;
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const idx = gy * ACT2_GRID + gx;
        if (act2Runtime.objCellWeight[idx] <= 0) continue;
        const gRatio = act2Runtime.grimeMax[idx] > 0 ? act2Runtime.grimeCur[idx] / act2Runtime.grimeMax[idx] : 0;
        const pRatio = act2Runtime.patinaMax[idx] > 0 ? act2Runtime.patinaCur[idx] / act2Runtime.patinaMax[idx] : 0;
        if (gRatio < 0.45 && pRatio < 0.35) {
          act2Runtime.polishGrid[idx] = Math.min(1, act2Runtime.polishGrid[idx] + 0.42 * tierScale);
          cleanCells += 1;
        } else {
          blockedCells += 1;
        }
      }
    }
    if (cleanCells > 0) {
      if (act2Runtime.matteOffCtx) eraseCircleOnLayer(act2Runtime.matteOffCtx, x, y, r, 0.88);
      paintLusterDab(x, y, r, 0.72);
    } else if (blockedCells > 0) {
      audioEngine.stopScrub();
      const now = performance.now();
      if (now - (act2Runtime.lastPolishWarnTs || 0) > 2400) {
        act2Runtime.lastPolishWarnTs = now;
        audioEngine.playTone(300, 0.08, 'triangle', 0.08);
        showNotice(t('act2.polish_dirty_warn'), 'warn');
      }
      renderWorkshopMeters();
      return;
    }
  }

  audioEngine.updateScrubMotion(speedPxPerSec, tool);
  spawnScrubParticles(x, y, tool);
  recomputeWorkshopMetrics();
  syncVisibleDirtCanvases();
  renderWorkshopMeters();
}

function spawnScrubParticles(x, y, tool) {
  const pool = act2Runtime.particles;
  const count = tool === 'polish' ? 4 : 3;
  for (let i = 0; i < count; i++) {
    if (pool.length >= 44) pool.shift();
    const ox = (Math.random() - 0.5) * 28;
    const oy = (Math.random() - 0.5) * 28;
    if (tool === 'sponge') {
      pool.push({
        kind: 'foam',
        frame: Math.floor(Math.random() * 5),
        rot: Math.random() * Math.PI * 2,
        x: x + ox,
        y: y + oy,
        vx: (Math.random() - 0.5) * 44,
        vy: -18 - Math.random() * 34,
        size: 18 + Math.random() * 14,
        life: 0.44,
        maxLife: 0.44
      });
    } else if (tool === 'deep') {
      pool.push({
        kind: 'crumb',
        frame: Math.floor(Math.random() * 5),
        rot: Math.random() * Math.PI * 2,
        x: x + ox,
        y: y + oy,
        vx: (Math.random() - 0.5) * 84,
        vy: -28 + Math.random() * 24,
        size: 16 + Math.random() * 12,
        life: 0.42,
        maxLife: 0.42
      });
    } else {
      pool.push({
        kind: 'sparkle',
        frame: 1 + Math.floor(Math.random() * 4),
        rot: (Math.random() - 0.5) * 0.9,
        x: x + ox,
        y: y + oy,
        vx: (Math.random() - 0.5) * 64,
        vy: (Math.random() - 0.5) * 64,
        size: 26 + Math.random() * 20,
        life: 0.56,
        maxLife: 0.56
      });
    }
  }
}

function eraseCircleOnLayer(ctx, x, y, r, strength) {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const g = ctx.createRadialGradient(x, y, r * 0.25, x, y, r);
  g.addColorStop(0, `rgba(0,0,0,${strength})`);
  g.addColorStop(0.75, `rgba(0,0,0,${(strength * 0.72).toFixed(2)})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function handleSurgeryStrokeAt(x, y) {
  const ep = gameState.episode;
  if (!ep || ep.workshop.surgeryDone) return;
  const avgClean = (ep.workshop.grimeCleared + ep.workshop.patinaCleared) * 0.5;
  if (avgClean < 85) {
    showNotice(t('act2.surgery_locked'), 'warn');
    return;
  }

  const relic = CATALOG_V2.relics[ep.relicKey];
  const fam = relic.materialFamily;
  const pts = act2Runtime.surgeryTargets;
  const flags = act2Runtime.surgeryDoneFlags;

  if (fam === 'ceramic_jade') {
    const nextIdx = flags.findIndex((v) => !v);
    if (nextIdx >= 0 && Math.hypot(x - pts[nextIdx].x, y - pts[nextIdx].y) < 38) {
      flags[nextIdx] = true;
      audioEngine.playSurgeryCue(fam, flags.every(Boolean));
    }
  } else {
    for (let i = 0; i < pts.length; i++) {
      if (!flags[i] && Math.hypot(x - pts[i].x, y - pts[i].y) < 42) {
        flags[i] = true;
        audioEngine.playSurgeryCue(fam, false);
      }
    }
  }

  ep.workshop.surgerySteps = [...flags];
  if ((fam === 'ceramic_jade' || fam === 'canvas_wood') && flags.every(Boolean)) {
    completeMicroSurgery();
  } else {
    renderWorkshopMeters();
    renderSurgeryControls();
  }
}

export function triggerSurgeryFinalAction() {
  const ep = gameState.episode;
  if (!ep || ep.workshop.surgeryDone) return;
  if (!act2Runtime.surgeryDoneFlags.every(Boolean)) return;
  completeMicroSurgery();
}

function completeMicroSurgery() {
  const ep = gameState.episode;
  if (!ep || ep.workshop.surgeryDone) return;
  const relic = CATALOG_V2.relics[ep.relicKey];
  ep.workshop.surgeryDone = true;
  act2Runtime.surgeryMechanismTested = true;
  act2Runtime.shineSweep = 1.0;

  if (ep.hiddenCacheId && !ep.workshop.cacheFound) {
    const cacheDef = CATALOG_V2.hiddenCaches?.[ep.hiddenCacheId];
    if (cacheDef) {
      const cacheVal = Math.max(40, Math.round((ep.startBid * (cacheDef.bonusRatio || 0.3)) / 5) * 5);
      ep.workshop.cacheFound = true;
      ep.workshop.cacheBonus = cacheVal;
      ep.bountyEarned = (ep.bountyEarned || 0) + cacheVal;
      gameState.cash += cacheVal;
      spawnMoneyFloat(cacheVal, document.getElementById('hud-cash-pill'));
      act2Hooks.onHudUpdate();
      showNotice(t('act2.cache_found_banner', { title: pickText(cacheDef.title), amt: cacheVal.toLocaleString() }), 'success');
    }
  }

  redrawCleanLayer();
  audioEngine.playSurgeryCue(relic.materialFamily, true);
  if (!ep.workshop.cacheFound) showNotice(t('act2.surgery_done'), 'success');
  computeWorkshopGrade();
  renderAct2UI();
  scheduleSave();
}

function getActiveInspectionSpot() {
  const ep = gameState.episode;
  const relic = CATALOG_V2.relics[ep.relicKey];
  const raw = ep.outcome === 'counterfeit' ? relic.flawPos : relic.stampPos;
  return clampSpotInsideRelic(raw);
}

function handleInspectionHover(x, y, dtMs) {
  const ep = gameState.episode;
  if (!ep || ep.workshop.inspected) return;
  const spot = getActiveInspectionSpot();
  const cx = spot.x + spot.w * 0.5;
  const cy = spot.y + spot.h * 0.5;
  if (Math.hypot(x - cx, y - cy) <= 58) {
    // Require spot area to be reasonably cleaned
    const gx = Math.max(0, Math.min(ACT2_GRID - 1, Math.floor((cx - ACT2_PAD) / ACT2_CELL_PX)));
    const gy = Math.max(0, Math.min(ACT2_GRID - 1, Math.floor((cy - ACT2_PAD) / ACT2_CELL_PX)));
    const idx = gy * ACT2_GRID + gx;
    const gRatio = act2Runtime.grimeMax[idx] > 0 ? act2Runtime.grimeCur[idx] / act2Runtime.grimeMax[idx] : 0;
    if (gRatio > 0.45) {
      act2Runtime.inspectHoldMs = 0;
      const now = performance.now();
      if (now - (act2Runtime.lastDirtyWarnTs || 0) > 2400) {
        act2Runtime.lastDirtyWarnTs = now;
        showNotice(t('act2.inspect_dirty_warn'), 'warn');
      }
      return;
    }

    act2Runtime.inspectHoldMs += dtMs;
    if (act2Runtime.inspectHoldMs >= 320) {
      ep.workshop.inspected = true;
      audioEngine.playLoupeReveal(1.05);
      renderAct2UI();
      scheduleSave();
    }
  } else {
    act2Runtime.inspectHoldMs = 0;
  }
}

export function requestWorkshopScratchRepairAd() {
  const ep = gameState.episode;
  if (!ep || crazyBridge.adsDisabled || ep.workshop.scratches <= 0 || ep.workshop.adScratchFixed) return;
  crazyBridge.requestRewardedAd({
    onFinished: () => {
      ep.workshop.scratches = 0;
      ep.workshop.adScratchFixed = true;
      ep.workshop.polishAutoFinished = true;
      act2Runtime.scratchesList = [];
      act2Runtime.polishGrid.fill(1);
      if (act2Runtime.matteOffCtx) act2Runtime.matteOffCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
      fillFullLuster(1);
      act2Runtime.shineSweep = 1.0;
      redrawCleanLayer();
      syncVisibleDirtCanvases();
      recomputeWorkshopMetrics();
      audioEngine.playAutoFinishSweep();
      showNotice(t('act2.repair_ad_done'), 'success');
      renderAct2UI();
      scheduleSave();
    }
  });
}

export function selectWorkshopTool(tool) {
  act2Runtime.activeTool = tool;
  audioEngine.stopScrub();
  audioEngine.playTone(540, 0.05, 'triangle', 0.08);
  renderWorkshopToolbox();
}

export function stampRelicDecision(choice) {
  const ep = gameState.episode;
  if (!ep || (choice !== 'genuine' && choice !== 'replica')) return;
  ep.workshop.playerStamp = choice;
  act2Runtime.stampAnim = 1.0;
  audioEngine.playStamp();
  renderAct2UI();
  scheduleSave();
}

export function completeWorkshopToCounter() {
  const ep = gameState.episode;
  if (!ep) return;
  if (!ep.workshop.playerStamp) {
    showNotice(pickText({ en: 'Stamp Genuine or Replica first!', es: '¡Sella primero!', zh: '请先盖下【认证真品】或【现代仿品】印章！' }), 'warn');
    return;
  }
  audioEngine.stopScrub();
  act2Hooks.onEnterCounter();
}

function startAct2FxLoop() {
  if (act2Runtime.fxRaf) cancelAnimationFrame(act2Runtime.fxRaf);
  let prevTs = performance.now();

  const step = (now) => {
    if (gameState.act !== 'act2') {
      act2Runtime.fxRaf = null;
      return;
    }
    const dt = Math.min(0.05, Math.max(0, (now - prevTs) / 1000));
    prevTs = now;

    if (act2Runtime.shineSweep > 0) {
      act2Runtime.shineSweep = Math.max(0, act2Runtime.shineSweep - dt * 1.4);
    }
    if (act2Runtime.stampAnim > 0) {
      act2Runtime.stampAnim = Math.max(0, act2Runtime.stampAnim - dt * 3.8);
    }
    if (act2Runtime.particles.length > 0) {
      for (let i = act2Runtime.particles.length - 1; i >= 0; i--) {
        const pt = act2Runtime.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          act2Runtime.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === 'crumb') pt.vy += 150 * dt;
      }
    }
    if ((act2Runtime.activeTool === 'loupe' || act2Runtime.activeTool === 'uv') && act2Runtime.pointerX >= 0) {
      handleInspectionHover(act2Runtime.pointerX, act2Runtime.pointerY, dt * 1000);
    }
    drawAct2FxLayer(now);
    act2Runtime.fxRaf = requestAnimationFrame(step);
  };
  act2Runtime.fxRaf = requestAnimationFrame(step);
}

function getFeatheredVarnishStamp() {
  if (act2Runtime.varnishStamp) return act2Runtime.varnishStamp;
  const vImg = getLoadedImage(getAssetUrlByKey('tex_varnish'));
  if (!vImg) return null;
  const cvs = document.createElement('canvas');
  cvs.width = 96;
  cvs.height = 96;
  const c = cvs.getContext('2d');
  c.filter = 'sepia(0.45) saturate(1.4) brightness(0.88)';
  c.drawImage(vImg, 0, 0, 256, 256, 0, 0, 96, 96);
  c.filter = 'none';
  c.globalCompositeOperation = 'destination-in';
  const mask = c.createRadialGradient(48, 48, 8, 48, 48, 46);
  mask.addColorStop(0, 'rgba(0,0,0,0.88)');
  mask.addColorStop(0.65, 'rgba(0,0,0,0.45)');
  mask.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = mask;
  c.fillRect(0, 0, 96, 96);
  act2Runtime.varnishStamp = cvs;
  return cvs;
}

function drawAct2FxLayer(now) {
  const ctx = act2Runtime.ctxs.fx;
  const ep = gameState.episode;
  if (!ctx || !ep) return;
  ctx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);

  const relic = CATALOG_V2.relics[ep.relicKey];
  const fam = relic.materialFamily;
  const avgClean = (ep.workshop.grimeCleared + ep.workshop.patinaCleared) * 0.5;
  const pinImg = getLoadedImage(getAssetUrlByKey('ui_target_pin'));
  const revealImg = getLoadedImage(getAssetUrlByKey('fx_reveal'));
  const contactImg = getLoadedImage(getAssetUrlByKey('fx_power_contact'));

  // 1. Surgery visual guides / Kintsugi gold lacquer / Varnish patches (pure raster sprites)
  if (avgClean >= 85 || ep.workshop.surgeryDone) {
    const pts = act2Runtime.surgeryTargets;
    const flags = act2Runtime.surgeryDoneFlags;

    if (fam === 'ceramic_jade' && pts.length > 1) {
      const kintsugiImg = getLoadedImage(getAssetUrlByKey('fx_kintsugi'));
      if (kintsugiImg) {
        const doneCount = flags.filter(Boolean).length;
        const frameIdx = doneCount === 0 ? 0 : doneCount <= 2 ? 2 : doneCount <= 4 ? 4 : 6;
        const kx = (frameIdx % 4) * 256;
        const ky = Math.floor(frameIdx / 4) * 256;
        const p0 = pts[0];
        const p1 = pts[pts.length - 1];
        const cx = (p0.x + p1.x) * 0.5;
        const cy = (p0.y + p1.y) * 0.5;
        const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x) + Math.PI / 4;
        const span = Math.max(120, Math.min(220, Math.hypot(p1.x - p0.x, p1.y - p0.y) * 1.15));
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.filter = 'drop-shadow(0 0 6px rgba(250, 204, 21, 0.55))';
        ctx.drawImage(kintsugiImg, kx, ky, 256, 256, -span * 0.5, -span * 0.5, span, span);
        ctx.restore();
      }
    }

    if (!ep.workshop.surgeryDone) {
      const nextIdx = flags.findIndex((v) => !v);
      const vStamp = fam === 'canvas_wood' ? getFeatheredVarnishStamp() : null;
      pts.forEach((pt, i) => {
        const done = flags[i];
        if (fam === 'canvas_wood' && !done && vStamp) {
          ctx.drawImage(vStamp, pt.x - 48, pt.y - 48);
        }
        ctx.save();
        if (done) {
          if (contactImg) ctx.drawImage(contactImg, 768, 0, 256, 256, pt.x - 16, pt.y - 16, 32, 32);
        } else {
          const isCurrent = i === nextIdx || fam !== 'ceramic_jade';
          const pulse = isCurrent ? 1 + Math.sin(now * 0.006 + i) * 0.07 : 0.85;
          const sz = Math.round(34 * pulse);
          ctx.globalAlpha = isCurrent ? 0.96 : 0.45;
          if (pinImg) ctx.drawImage(pinImg, pt.x - sz * 0.5, pt.y - sz * 0.5, sz, sz);
        }
        ctx.restore();
      });
    }
  }

  // 2. Inspection target marker & live 2.5x brass Loupe/UV magnifying lens
  const spot = getActiveInspectionSpot();
  const scx = spot.x + spot.w * 0.5;
  const scy = spot.y + spot.h * 0.5;
  if (avgClean >= 45 || act2Runtime.activeTool === 'loupe' || act2Runtime.activeTool === 'uv') {
    ctx.save();
    if (!ep.workshop.inspected) {
      const activeTool = act2Runtime.activeTool === 'loupe' || act2Runtime.activeTool === 'uv';
      const pinSz = activeTool ? 44 + Math.sin(now * 0.006) * 3 : 36;
      ctx.globalAlpha = activeTool ? 0.82 : 0.48;
      if (pinImg) ctx.drawImage(pinImg, scx - pinSz * 0.5, scy - pinSz * 0.5, pinSz, pinSz);
    } else if (revealImg && ep.outcome !== 'counterfeit') {
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.55;
      ctx.drawImage(revealImg, 512, 0, 256, 256, scx - 22, scy - 22, 44, 44);
    }
    ctx.restore();
  }

  if ((act2Runtime.activeTool === 'loupe' || act2Runtime.activeTool === 'uv') && act2Runtime.pointerX >= 0) {
    const px = act2Runtime.pointerX;
    const py = act2Runtime.pointerY;
    const lensR = 68;
    const zoom = 2.4;

    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, lensR, 0, Math.PI * 2);
    ctx.clip();

    // Draw zoomed 2.4x slice of cClean + cPatina + cGrime so uncleaned grime still obscures the mark
    const srcW = (lensR * 2) / zoom;
    const sx = px - srcW * 0.5;
    const sy = py - srcW * 0.5;
    ctx.fillStyle = '#241810';
    ctx.fillRect(px - lensR, py - lensR, lensR * 2, lensR * 2);
    const ratio = act2Runtime.canvases.clean.width / ACT2_SIZE;
    for (const layerCvs of [act2Runtime.canvases.clean, act2Runtime.canvases.patina, act2Runtime.canvases.grime]) {
      if (!layerCvs) continue;
      ctx.drawImage(layerCvs, sx * ratio, sy * ratio, srcW * ratio, srcW * ratio, px - lensR, py - lensR, lensR * 2, lensR * 2);
    }

    // UV violet wash + reveal indicator inside lens
    if (act2Runtime.activeTool === 'uv') {
      ctx.fillStyle = 'rgba(109, 40, 217, 0.24)';
      ctx.fillRect(px - lensR, py - lensR, lensR * 2, lensR * 2);
      if (ep.outcome === 'counterfeit' && Math.hypot(px - scx, py - scy) <= 78) {
        const uvDecal = getLoadedImage(getAssetUrlByKey('decal_uv_forgery'));
        if (uvDecal) {
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = 0.88;
          ctx.drawImage(uvDecal, px - 54, py - 54, 108, 108);
          ctx.restore();
        }
      }
    }

    if (!ep.workshop.inspected && act2Runtime.inspectHoldMs > 0 && revealImg) {
      const fPct = Math.min(1, act2Runtime.inspectHoldMs / 320);
      const rSz = 118 - fPct * 64;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.45 + fPct * 0.52;
      ctx.drawImage(revealImg, 256, 0, 256, 256, px - rSz * 0.5, py - rSz * 0.5, rSz, rSz);
      ctx.restore();
    } else if (Math.hypot(px - scx, py - scy) <= 68 && ep.workshop.inspected) {
      if (ep.outcome === 'authentic') {
        const coreDecal = getLoadedImage(getAssetUrlByKey('decal_core_sample'));
        if (coreDecal) {
          ctx.save();
          ctx.globalAlpha = 0.82;
          ctx.drawImage(coreDecal, px - 30, py - 30, 60, 60);
          ctx.restore();
        }
      }
      if (revealImg) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.65;
        ctx.drawImage(revealImg, 512, 0, 256, 256, px - 32, py - 32, 64, 64);
        ctx.restore();
      }
    }
    ctx.restore();

    // Real painted optical brass/UV loupe housing frame aligned to lensR=68 aperture
    const bezelKey = act2Runtime.activeTool === 'uv' ? 'ui_loupe_uv_bezel' : 'ui_loupe_bezel';
    const bezelImg = getLoadedImage(getAssetUrlByKey(bezelKey));
    if (bezelImg) {
      const bezelSz = act2Runtime.activeTool === 'uv' ? 223 : 226;
      ctx.save();
      ctx.filter = 'drop-shadow(3px 6px 8px rgba(0, 0, 0, 0.72))';
      ctx.drawImage(bezelImg, px - bezelSz * 0.5, py - bezelSz * 0.5, bezelSz, bezelSz);
      ctx.restore();
    }
  }

  // 3. Localized showroom mirror-sheen reflection, ambient twinkles & active buffing halo
  if (ep.workshop.polishPct >= 4 && act2Runtime.specCtx && act2Runtime.lusterOff && act2Runtime.maskCanvas) {
    const sCtx = act2Runtime.specCtx;
    sCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);

    const drift = 360 + Math.sin(now * 0.0014) * 230;
    const band = sCtx.createLinearGradient(drift - 44, 80, drift + 44, 640);
    band.addColorStop(0, 'rgba(255, 255, 245, 0)');
    band.addColorStop(0.38, 'rgba(255, 248, 224, 0.16)');
    band.addColorStop(0.5, 'rgba(255, 255, 248, 0.56)');
    band.addColorStop(0.62, 'rgba(255, 248, 224, 0.16)');
    band.addColorStop(1, 'rgba(255, 255, 245, 0)');
    sCtx.fillStyle = band;
    sCtx.fillRect(ACT2_PAD, ACT2_PAD, ACT2_BOX, ACT2_BOX);

    const subDrift = drift + 48;
    const band2 = sCtx.createLinearGradient(subDrift - 14, 80, subDrift + 14, 640);
    band2.addColorStop(0, 'rgba(255, 255, 255, 0)');
    band2.addColorStop(0.5, 'rgba(255, 255, 255, 0.38)');
    band2.addColorStop(1, 'rgba(255, 255, 255, 0)');
    sCtx.fillStyle = band2;
    sCtx.fillRect(ACT2_PAD, ACT2_PAD, ACT2_BOX, ACT2_BOX);

    if (act2Runtime.pointerX >= 0) {
      const hx = 360 + (act2Runtime.pointerX - 360) * 0.55;
      const hy = 360 + (act2Runtime.pointerY - 360) * 0.55;
      const spGrad = sCtx.createRadialGradient(hx, hy, 6, hx, hy, 85);
      spGrad.addColorStop(0, 'rgba(255, 250, 232, 0.42)');
      spGrad.addColorStop(0.45, 'rgba(255, 236, 178, 0.12)');
      spGrad.addColorStop(1, 'rgba(255, 236, 178, 0)');
      sCtx.fillStyle = spGrad;
      sCtx.fillRect(ACT2_PAD, ACT2_PAD, ACT2_BOX, ACT2_BOX);
    }

    sCtx.save();
    sCtx.globalCompositeOperation = 'destination-in';
    sCtx.drawImage(act2Runtime.lusterOff, 0, 0);
    sCtx.drawImage(act2Runtime.maskCanvas, 0, 0);
    sCtx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.14 + 0.18 * (ep.workshop.polishPct / 100);
    ctx.drawImage(act2Runtime.specCanvas, 0, 0);
    ctx.restore();
  }

  if (
    act2Runtime.isDown &&
    act2Runtime.activeTool === 'polish' &&
    act2Runtime.pointerX >= 0 &&
    isPointOnRelic(act2Runtime.pointerX, act2Runtime.pointerY)
  ) {
    ctx.save();
    ctx.translate(act2Runtime.pointerX, act2Runtime.pointerY);
    ctx.globalCompositeOperation = 'screen';
    const bloom = ctx.createRadialGradient(0, 0, 3, 0, 0, 26);
    bloom.addColorStop(0, 'rgba(255, 248, 210, 0.24)');
    bloom.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(now * 0.014);
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (ep.workshop.polishPct >= 45 && revealImg && act2Runtime.glintPoints.length > 0) {
    for (let i = 0; i < act2Runtime.glintPoints.length; i++) {
      const pt = act2Runtime.glintPoints[i];
      const gx = Math.max(0, Math.min(ACT2_GRID - 1, Math.floor((pt.x - ACT2_PAD) / ACT2_CELL_PX)));
      const gy = Math.max(0, Math.min(ACT2_GRID - 1, Math.floor((pt.y - ACT2_PAD) / ACT2_CELL_PX)));
      if ((act2Runtime.polishGrid[gy * ACT2_GRID + gx] || 0) < 0.55) continue;
      const pulse = Math.pow(Math.max(0, Math.sin(now * 0.0032 + i * 1.75)), 4);
      if (pulse <= 0.08) continue;
      const sz = 24 + pulse * 26;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.2 + pulse * 0.78;
      ctx.drawImage(revealImg, 512, 0, 256, 256, pt.x - sz * 0.5, pt.y - sz * 0.5, sz, sz);
      ctx.restore();
    }
  }

  // 4. Golden sweep shimmer on 95% auto-finish or surgery completion
  if (act2Runtime.shineSweep > 0) {
    const pos = (1 - act2Runtime.shineSweep) * (ACT2_SIZE + 200) - 100;
    ctx.save();
    const sg = ctx.createLinearGradient(pos - 90, 0, pos + 90, ACT2_SIZE * 0.4);
    sg.addColorStop(0, 'rgba(255, 240, 170, 0)');
    sg.addColorStop(0.5, 'rgba(255, 240, 170, 0.42)');
    sg.addColorStop(1, 'rgba(255, 240, 170, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, ACT2_SIZE, ACT2_SIZE);
    ctx.restore();
  }

  // 5. Real painted raster scrub particles (soap foam, rust flakes, optical starbursts)
  if (act2Runtime.particles.length > 0) {
    const foamImg = getLoadedImage(getAssetUrlByKey('fx_foam'));
    const flakeImg = getLoadedImage(getAssetUrlByKey('fx_rust_flakes'));
    const foamCells = [[0, 0], [256, 0], [512, 0], [768, 0], [0, 256]];
    const flakeCells = [[256, 0], [512, 0], [768, 0], [0, 256], [256, 256]];
    for (const pt of act2Runtime.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      const sz = pt.size || 24;
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot || 0);
      ctx.globalAlpha = alpha;
      if (pt.kind === 'foam' && foamImg) {
        const [fx, fy] = foamCells[(pt.frame || 0) % foamCells.length];
        ctx.drawImage(foamImg, fx, fy, 256, 256, -sz * 0.5, -sz * 0.5, sz, sz);
      } else if (pt.kind === 'crumb' && flakeImg) {
        const [fx, fy] = flakeCells[(pt.frame || 0) % flakeCells.length];
        ctx.drawImage(flakeImg, fx, fy, 256, 256, -sz * 0.5, -sz * 0.5, sz, sz);
      } else {
        ctx.globalCompositeOperation = 'screen';
        if (revealImg) {
          ctx.drawImage(revealImg, 512, 0, 256, 256, -sz * 0.525, -sz * 0.525, sz * 1.05, sz * 1.05);
        }
      }
      ctx.restore();
    }
  }

  // 6. Real embossed wax & filigree brass Certification Seal in mat corner
  if (ep.workshop.playerStamp) {
    const sealKey = ep.workshop.playerStamp === 'genuine' ? 'stamp_seal_genuine' : 'stamp_seal_replica';
    const sealImg = getLoadedImage(getAssetUrlByKey(sealKey));
    if (sealImg) {
      const sc = 1 + act2Runtime.stampAnim * 0.65;
      ctx.save();
      ctx.translate(608, 108);
      ctx.scale(sc, sc);
      ctx.rotate(-0.1);
      ctx.filter = 'drop-shadow(3px 5px 6px rgba(0, 0, 0, 0.7))';
      ctx.drawImage(sealImg, -46, -46, 92, 92);
      ctx.restore();
    }
  }

  // 7. Physical tool sprite follower during scrub/surgery
  if (act2Runtime.pointerX >= 0 && ['sponge', 'deep', 'polish', 'surgery'].includes(act2Runtime.activeTool)) {
    const toolImg = getLoadedImage(getWorkshopToolImageUrl(act2Runtime.activeTool, fam));
    if (toolImg) {
      const tilt = act2Runtime.isDown ? Math.sin(now * 0.028) * 0.22 : -0.14;
      ctx.save();
      ctx.translate(act2Runtime.pointerX + 20, act2Runtime.pointerY + 18);
      ctx.rotate(tilt);
      ctx.globalAlpha = 0.92;
      ctx.filter = 'drop-shadow(2px 4px 5px rgba(0,0,0,0.6))';
      ctx.drawImage(toolImg, -24, -24, 48, 48);
      ctx.restore();
    }
  }
}

function renderWorkshopMeters() {
  const ep = gameState.episode;
  if (!ep) return;
  const w = ep.workshop;
  const relic = CATALOG_V2.relics[ep.relicKey];
  const famMeta = CATALOG_V2.materialFamilies[relic.materialFamily];

  document.getElementById('act2-grime-label').textContent = t('act2.grime');
  document.getElementById('act2-grime-pct').textContent = `${w.grimeCleared}%`;
  document.getElementById('act2-grime-bar').style.width = `${w.grimeCleared}%`;
  document.getElementById('act2-patina-label').textContent = pickText(famMeta.patinaLabel);
  document.getElementById('act2-patina-pct').textContent = `${w.patinaCleared}%`;
  document.getElementById('act2-patina-bar').style.width = `${w.patinaCleared}%`;
  document.getElementById('act2-polish-label').textContent = t('act2.polish');
  document.getElementById('act2-polish-pct').textContent = `${w.polishPct}%`;
  document.getElementById('act2-polish-bar').style.width = `${w.polishPct}%`;
  const scrEl = document.getElementById('act2-scratches-txt');
  if (scrEl) scrEl.textContent = t('act2.scratches', { n: w.scratches });

  const btnRepair = document.getElementById('btn-act2-repair-ad');
  if (btnRepair) {
    const showRepair = !crazyBridge.adsDisabled && w.scratches > 0 && !w.adScratchFixed;
    btnRepair.hidden = !showRepair;
    btnRepair.innerHTML = `${iconSvg('video')} ${t('act2.btn_repair_ad')}`;
  }

  const gradeEl = document.getElementById('act2-grade-badge');
  if (gradeEl) {
    gradeEl.textContent = w.grade;
    gradeEl.className = `grade-badge g-${w.grade.toLowerCase()}`;
  }
}

function renderWorkshopToolbox() {
  const ep = gameState.episode;
  if (!ep) return;
  const relic = CATALOG_V2.relics[ep.relicKey];
  const fam = relic.materialFamily;
  const famMeta = CATALOG_V2.materialFamilies[fam];
  const avgClean = (ep.workshop.grimeCleared + ep.workshop.patinaCleared) * 0.5;
  const surgeryIcon = fam === 'mechanical' ? 'oil' : fam === 'ceramic_jade' ? 'kintsugi' : fam === 'canvas_wood' ? 'swab' : 'solder';

  const tools = [
    { id: 'sponge', ico: 'sponge', label: t('act2.tool_sponge') },
    { id: 'deep', ico: 'brush', label: pickText(famMeta.deepTool) },
    { id: 'polish', ico: 'polish', label: t('act2.tool_polish') },
    { id: 'surgery', ico: surgeryIcon, label: pickText(famMeta.surgeryLabel), locked: avgClean < 85 && !ep.workshop.surgeryDone },
    { id: 'loupe', ico: 'loupe', label: t('act2.tool_loupe') },
    { id: 'uv', ico: 'uv', label: t('act2.tool_uv') }
  ];

  const box = document.getElementById('act2-toolbox');
  if (!box) return;
  box.innerHTML = tools
    .map((tl) => {
      const toolImgUrl = getWorkshopToolImageUrl(tl.id, fam);
      return `
      <button type="button"
        class="ws-tool-btn ${act2Runtime.activeTool === tl.id ? 'active' : ''} ${tl.locked ? 'locked' : ''}"
        data-ws-tool="${tl.id}">
        <img class="ws-tool-img ${tl.id === 'uv' ? 'uv-tint' : ''}" src="${toolImgUrl}" alt="" />
        <span class="ws-tool-lbl">${tl.label}</span>
      </button>
    `;
    })
    .join('');

  box.querySelectorAll('[data-ws-tool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-ws-tool');
      selectWorkshopTool(id);
    });
  });
}

function renderSurgeryControls() {
  const ep = gameState.episode;
  if (!ep) return;
  const relic = CATALOG_V2.relics[ep.relicKey];
  const fam = relic.materialFamily;
  const avgClean = (ep.workshop.grimeCleared + ep.workshop.patinaCleared) * 0.5;
  const panel = document.getElementById('act2-surgery-panel');
  if (!panel) return;

  if (ep.workshop.surgeryDone) {
    panel.innerHTML = `<div class="surgery-status done">${iconSvg('check')} ${t('act2.surgery_done')}</div>`;
    return;
  }

  if (avgClean < 85) {
    panel.innerHTML = `<div class="surgery-status locked">${iconSvg('lock')} ${t('act2.surgery_locked')}</div>`;
    return;
  }

  const hintKey =
    fam === 'mechanical'
      ? 'act2.surgery_mech_hint'
      : fam === 'ceramic_jade'
        ? 'act2.surgery_cer_hint'
        : fam === 'canvas_wood'
          ? 'act2.surgery_can_hint'
          : 'act2.surgery_ele_hint';

  const allPtsDone = act2Runtime.surgeryDoneFlags.every(Boolean);
  let btnHtml = '';
  if (fam === 'mechanical') {
    btnHtml = `<button type="button" id="btn-act2-surgery-final" class="btn-primary-brass" ${allPtsDone ? '' : 'disabled'}>${iconSvg('key')} ${t('act2.surgery_mech_btn')}</button>`;
  } else if (fam === 'electronics') {
    btnHtml = `<button type="button" id="btn-act2-surgery-final" class="btn-primary-emerald" ${allPtsDone ? '' : 'disabled'}>${iconSvg('power')} ${t('act2.surgery_ele_btn')}</button>`;
  }

  panel.innerHTML = `
    <div class="surgery-hint">${t(hintKey)} (${act2Runtime.surgeryDoneFlags.filter(Boolean).length}/${act2Runtime.surgeryDoneFlags.length})</div>
    ${btnHtml}
  `;
  document.getElementById('btn-act2-surgery-final')?.addEventListener('click', triggerSurgeryFinalAction);
}

export function renderAct2UI() {
  const ep = gameState.episode;
  if (!ep) return;
  const relic = CATALOG_V2.relics[ep.relicKey];

  document.getElementById('act2-relic-title').textContent = pickText(relic.titles);
  document.getElementById('act2-relic-origin').textContent = pickText(relic.origins);

  renderWorkshopMeters();
  renderWorkshopToolbox();
  renderSurgeryControls();

  // Field Guide
  const guidePanel = document.getElementById('act2-guide-body');
  if (guidePanel) {
    guidePanel.hidden = !act2Runtime.guideOpen;
    document.getElementById('act2-guide-auth').textContent = pickText(relic.fieldGuide.authenticRule);
    document.getElementById('act2-guide-fake').textContent = pickText(relic.fieldGuide.replicaRule);
  }
  const guideBtn = document.getElementById('btn-act2-guide-toggle');
  if (guideBtn) {
    guideBtn.innerHTML = `${iconSvg('book')} ${t('act2.guide_toggle')}`;
  }

  // Inspection observation
  const obsEl = document.getElementById('act2-inspect-obs');
  if (obsEl) {
    if (!ep.workshop.inspected) {
      obsEl.className = 'inspect-obs pending';
      obsEl.innerHTML = `${iconSvg('loupe')} ${t('act2.inspect_prompt')}`;
    } else if (ep.outcome === 'counterfeit') {
      obsEl.className = 'inspect-obs flaw';
      obsEl.innerHTML = `${iconSvg('warn')} ${t('act2.inspect_fake', { flaw: pickText(relic.fakeFlaw) })}`;
    } else {
      obsEl.className = 'inspect-obs valid';
      obsEl.innerHTML = `${iconSvg('check')} ${t('act2.inspect_real', { mark: pickText(relic.stampName) })}`;
    }
  }

  // Provenance Affix reveal upon Loupe inspection
  const affixEl = document.getElementById('act2-affix-box');
  if (affixEl) {
    const affix = CATALOG_V2.provenanceAffixes?.[ep.provenanceId];
    if (ep.workshop.inspected && affix) {
      affixEl.hidden = false;
      affixEl.innerHTML = `
        <div class="affix-title">${iconSvg('scroll')} ${t('act2.affix_discovered', { label: pickText(affix.label) })}</div>
        <div class="affix-note">${pickText(affix.note)}</div>
      `;
    } else {
      affixEl.hidden = true;
    }
  }

  // Hidden Cache reveal upon Micro-Surgery
  const cacheEl = document.getElementById('act2-cache-banner');
  if (cacheEl) {
    const cacheDef = ep.hiddenCacheId ? CATALOG_V2.hiddenCaches?.[ep.hiddenCacheId] : null;
    if (ep.workshop.cacheFound && cacheDef) {
      cacheEl.hidden = false;
      cacheEl.innerHTML = `
        <img class="cache-thumb" src="${getCacheImageUrl(ep.hiddenCacheId)}" alt="${pickText(cacheDef.title)}" />
        <div>
          <div class="cache-title">${iconSvg('chest')} ${pickText(cacheDef.title)} (+$${(ep.workshop.cacheBonus || 0).toLocaleString()})</div>
          <div class="cache-desc">${pickText(cacheDef.desc)}</div>
        </div>
      `;
    } else {
      cacheEl.hidden = true;
    }
  }

  // Stamp buttons, contextual hint & Go Counter
  const stampHint = document.getElementById('act2-stamp-hint');
  const btnGenuine = document.getElementById('btn-stamp-genuine');
  const btnReplica = document.getElementById('btn-stamp-replica');
  const btnCounter = document.getElementById('btn-act2-counter');

  if (stampHint) {
    if (!ep.workshop.inspected) {
      stampHint.className = 'stamp-hint full-span';
      stampHint.textContent = t('act2.stamp_hint_pending');
    } else if (ep.outcome === 'counterfeit') {
      stampHint.className = 'stamp-hint full-span counterfeit';
      stampHint.textContent = t('act2.stamp_hint_counterfeit');
    } else {
      stampHint.className = 'stamp-hint full-span genuine';
      stampHint.textContent = t('act2.stamp_hint_genuine');
    }
  }
  if (btnGenuine) {
    btnGenuine.innerHTML = `${iconSvg('stamp_real')} ${t('act2.stamp_real')}`;
    btnGenuine.classList.toggle('selected', ep.workshop.playerStamp === 'genuine');
  }
  if (btnReplica) {
    btnReplica.innerHTML = `${iconSvg('stamp_fake')} ${t('act2.stamp_fake')}`;
    btnReplica.classList.toggle('selected', ep.workshop.playerStamp === 'replica');
  }
  if (btnCounter) {
    btnCounter.innerHTML = `${iconSvg('arrow_right')} ${t('act2.go_counter')}`;
    btnCounter.disabled = !ep.workshop.playerStamp;
  }
}

export function toggleFieldGuide() {
  act2Runtime.guideOpen = !act2Runtime.guideOpen;
  renderAct2UI();
}

export function getWorkshopSurgeryTargets() {
  return act2Runtime.surgeryTargets.map((p) => ({ x: p.x, y: p.y }));
}

export function handleAct2Keydown(e) {
  if (gameState.act !== 'act2' || isAnyModalOpen()) return false;
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return false;
  const tag = e.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return false;

  const toolMap = {
    Digit1: 'sponge',
    Digit2: 'deep',
    Digit3: 'polish',
    Digit4: 'surgery',
    Digit5: 'loupe',
    Digit6: 'uv'
  };
  if (toolMap[e.code]) {
    e.preventDefault();
    selectWorkshopTool(toolMap[e.code]);
    return true;
  }
  if (e.code === 'KeyF') {
    e.preventDefault();
    toggleFieldGuide();
    return true;
  }
  if (e.code === 'KeyG') {
    e.preventDefault();
    stampRelicDecision('genuine');
    return true;
  }
  if (e.code === 'KeyR') {
    e.preventDefault();
    stampRelicDecision('replica');
    return true;
  }
  if (e.code === 'Space' || e.code === 'Enter') {
    const ep = gameState.episode;
    if (!ep) return false;
    const allPtsDone = act2Runtime.surgeryDoneFlags.length > 0 && act2Runtime.surgeryDoneFlags.every(Boolean);
    if (!ep.workshop.surgeryDone && allPtsDone) {
      e.preventDefault();
      triggerSurgeryFinalAction();
      return true;
    }
    if (ep.workshop.playerStamp) {
      e.preventDefault();
      completeWorkshopToCounter();
      return true;
    }
  }
  return false;
}
