import { CATALOG_V2 } from './catalog_data.js';
import { getAssetUrlByKey, getRelicImageUrl, getCacheImageUrl, getLoadedImage, loadImage } from './assets.js';
import { iconSvg } from './icons.js';
import { t, pickText } from './i18n.js';
import { audioEngine } from './audio.js';
import { crazyBridge } from './sdk.js';
import { gameState, scheduleSave } from './state.js';
import { showNotice, spawnMoneyFloat } from './modals.js';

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
  alphaPixels: null,
  relicImg: null,
  relicRect: [60, 60, 600, 600],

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

  act2Runtime.activeTool = 'sponge';
  act2Runtime.isDown = false;
  act2Runtime.pointerX = -1;
  act2Runtime.pointerY = -1;
  act2Runtime.inspectHoldMs = 0;
  act2Runtime.shineSweep = 0;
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

  // Walnut bench frame
  const woodGrad = ctx.createLinearGradient(0, 0, ACT2_SIZE, ACT2_SIZE);
  woodGrad.addColorStop(0, '#2c1e14');
  woodGrad.addColorStop(0.5, '#241810');
  woodGrad.addColorStop(1, '#1a110b');
  ctx.fillStyle = woodGrad;
  ctx.fillRect(0, 0, ACT2_SIZE, ACT2_SIZE);

  // Subtle wood grain lines
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 1.5;
  for (let y = 12; y < ACT2_SIZE; y += 18) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(240, y + 3, 480, y - 3, ACT2_SIZE, y + 1);
    ctx.stroke();
  }

  // Saddle-leather cutting mat inset
  const m = 28;
  const mw = ACT2_SIZE - m * 2;
  const matGrad = ctx.createRadialGradient(260, 220, 40, 360, 360, 440);
  matGrad.addColorStop(0, '#5a3a26');
  matGrad.addColorStop(0.6, '#472c1c');
  matGrad.addColorStop(1, '#342014');
  ctx.fillStyle = matGrad;
  roundRectPath(ctx, m, m, mw, mw, 18);
  ctx.fill();

  // Stitched border
  ctx.save();
  ctx.strokeStyle = 'rgba(224, 179, 84, 0.35)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 5]);
  roundRectPath(ctx, m + 10, m + 10, mw - 20, mw - 20, 12);
  ctx.stroke();
  ctx.restore();

  // Subtle 90-degree flat-lay ruler ticks along bottom & left mat edges
  ctx.save();
  ctx.strokeStyle = 'rgba(245, 234, 215, 0.16)';
  ctx.lineWidth = 1;
  for (let p = m + 36; p <= ACT2_SIZE - m - 36; p += 18) {
    const major = (p - (m + 36)) % 72 === 0;
    ctx.beginPath();
    ctx.moveTo(p, ACT2_SIZE - m - 12);
    ctx.lineTo(p, ACT2_SIZE - m - (major ? 24 : 18));
    ctx.stroke();
  }
  ctx.restore();
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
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
    ctx.filter += ' brightness(1.06) saturate(1.12)';
  }
  ctx.drawImage(img, rx, ry, rw, rh);
  ctx.restore();

  // Modular Batch-C Provenance Decal & Hidden-Cache Secret Seam Overlays (underneath patina/grime until scrubbed)
  if (ep.outcome === 'authentic' && relic.stampPos) {
    const decalKey = getProvenanceDecalKey(ep.provenanceId);
    const decalImg = decalKey ? getLoadedImage(getAssetUrlByKey(decalKey)) : null;
    if (decalImg) {
      const spot = clampSpotInsideRelic(relic.stampPos);
      const dw = decalKey === 'decal_wax_seal' ? 44 : 52;
      const dh = decalKey === 'decal_wax_seal' ? 44 : 34;
      const dx = spot.x + spot.w * 0.5 - dw * 0.5;
      const dy = spot.y + spot.h * 0.5 - dh * 0.5;
      ctx.save();
      ctx.globalAlpha = 0.86;
      ctx.drawImage(decalImg, dx, dy, dw, dh);
      ctx.restore();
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

  // Draw any scratch decals permanently onto cClean
  for (const sc of act2Runtime.scratchesList) {
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 240, 230, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sc.x - 10, sc.y - 6);
    ctx.lineTo(sc.x + 11, sc.y + 8);
    ctx.moveTo(sc.x - 6, sc.y + 9);
    ctx.lineTo(sc.x + 12, sc.y - 5);
    ctx.stroke();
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
  }

  const pCtx = act2Runtime.patinaOffCtx;
  const gCtx = act2Runtime.grimeOffCtx;
  pCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  gCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);

  // 1. Material-appropriate Patina layer (organic soft-feathered blotches)
  const paletteRgb = {
    mechanical: ['128,56,24', '84,42,18', '54,110,92'],
    ceramic_jade: ['178,168,146', '142,132,110', '202,192,170'],
    canvas_wood: ['138,94,24', '112,72,16', '164,118,36'],
    electronics: ['38,34,30', '72,54,34', '54,72,52']
  }[family];

  pCtx.fillStyle = `rgba(${paletteRgb[0]}, 0.78)`;
  pCtx.fillRect(ACT2_PAD, ACT2_PAD, ACT2_BOX, ACT2_BOX);
  for (let i = 0; i < 240; i++) {
    const cx = ACT2_PAD + rng() * ACT2_BOX;
    const cy = ACT2_PAD + rng() * ACT2_BOX;
    const r = 24 + rng() * 68;
    const col = paletteRgb[i % paletteRgb.length];
    const grad = pCtx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
    grad.addColorStop(0, `rgba(${col}, 0.85)`);
    grad.addColorStop(0.55, `rgba(${col}, 0.45)`);
    grad.addColorStop(1, `rgba(${col}, 0)`);
    pCtx.fillStyle = grad;
    pCtx.beginPath();
    pCtx.arc(cx, cy, r, 0, Math.PI * 2);
    pCtx.fill();
  }
  const patImg = getLoadedImage(getAssetUrlByKey(family === 'canvas_wood' ? 'tex_varnish' : 'tex_patina'));
  if (patImg) {
    const pat = pCtx.createPattern(patImg, 'repeat');
    if (pat) {
      pCtx.save();
      pCtx.globalAlpha = 0.88;
      pCtx.fillStyle = pat;
      pCtx.fillRect(ACT2_PAD, ACT2_PAD, ACT2_BOX, ACT2_BOX);
      pCtx.restore();
    }
  }
  // Mask patina strictly to object silhouette
  pCtx.save();
  pCtx.globalCompositeOperation = 'destination-in';
  pCtx.drawImage(act2Runtime.maskCanvas, 0, 0);
  pCtx.restore();

  // 2. Heavy opaque Grime layer (organic radial clouds + granular soil crust)
  gCtx.fillStyle = 'rgba(72, 52, 34, 0.82)';
  gCtx.fillRect(ACT2_PAD, ACT2_PAD, ACT2_BOX, ACT2_BOX);
  const mudRgb = ['56,40,26', '88,64,42', '42,30,22', '108,82,58'];
  for (let i = 0; i < 320; i++) {
    const cx = ACT2_PAD + rng() * ACT2_BOX;
    const cy = ACT2_PAD + rng() * ACT2_BOX;
    const r = 20 + rng() * 64;
    const col = mudRgb[i % mudRgb.length];
    const grad = gCtx.createRadialGradient(cx, cy, r * 0.12, cx, cy, r);
    grad.addColorStop(0, `rgba(${col}, 0.94)`);
    grad.addColorStop(0.6, `rgba(${col}, 0.52)`);
    grad.addColorStop(1, `rgba(${col}, 0)`);
    gCtx.fillStyle = grad;
    gCtx.beginPath();
    gCtx.arc(cx, cy, r, 0, Math.PI * 2);
    gCtx.fill();
  }
  // Irregular granular mud specks & mineral crumbs
  for (let i = 0; i < 1600; i++) {
    const sx = ACT2_PAD + rng() * ACT2_BOX;
    const sy = ACT2_PAD + rng() * ACT2_BOX;
    const sz = 1 + rng() * 3.5;
    gCtx.fillStyle = rng() < 0.55 ? 'rgba(32, 22, 14, 0.72)' : 'rgba(138, 112, 82, 0.58)';
    gCtx.fillRect(sx, sy, sz, sz);
  }
  const grimeImg = getLoadedImage(getAssetUrlByKey('tex_grime'));
  if (grimeImg) {
    const patG = gCtx.createPattern(grimeImg, 'repeat');
    if (patG) {
      gCtx.save();
      gCtx.globalAlpha = 0.9;
      gCtx.fillStyle = patG;
      gCtx.fillRect(ACT2_PAD, ACT2_PAD, ACT2_BOX, ACT2_BOX);
      gCtx.restore();
    }
  }
  // Mask grime strictly to object silhouette
  gCtx.save();
  gCtx.globalCompositeOperation = 'destination-in';
  gCtx.drawImage(act2Runtime.maskCanvas, 0, 0);
  gCtx.restore();

  // Measure baseline max weights from full un-erased layers first
  const pData = pCtx.getImageData(0, 0, ACT2_SIZE, ACT2_SIZE).data;
  const gData = gCtx.getImageData(0, 0, ACT2_SIZE, ACT2_SIZE).data;
  const aData = act2Runtime.alphaPixels;

  act2Runtime.objCellWeight.fill(0);
  act2Runtime.grimeMax.fill(0);
  act2Runtime.grimeCur.fill(0);
  act2Runtime.patinaMax.fill(0);
  act2Runtime.patinaCur.fill(0);
  act2Runtime.polishGrid.fill(ep.workshop.polishPct >= 85 ? 1 : 0);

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

function syncVisibleDirtCanvases() {
  const vcP = act2Runtime.ctxs.patina;
  const vcG = act2Runtime.ctxs.grime;
  if (vcP) {
    vcP.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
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
      act2Runtime.scratchesList.push({ x, y });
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
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const idx = gy * ACT2_GRID + gx;
        if (act2Runtime.objCellWeight[idx] <= 0) continue;
        const pRatio = act2Runtime.patinaMax[idx] > 0 ? act2Runtime.patinaCur[idx] / act2Runtime.patinaMax[idx] : 0;
        if (pRatio < 0.35) {
          act2Runtime.polishGrid[idx] = Math.min(1, act2Runtime.polishGrid[idx] + 0.38 * tierScale);
        }
      }
    }
  }

  audioEngine.updateScrubMotion(speedPxPerSec, tool);
  recomputeWorkshopMetrics();
  syncVisibleDirtCanvases();
  renderWorkshopMeters();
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
    if (gRatio > 0.45) return;

    act2Runtime.inspectHoldMs += dtMs;
    if (act2Runtime.inspectHoldMs >= 320) {
      ep.workshop.inspected = true;
      audioEngine.playTone(1046, 0.14, 'sine', 0.14);
      renderAct2UI();
      scheduleSave();
    }
  } else {
    act2Runtime.inspectHoldMs = 0;
  }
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
    if ((act2Runtime.activeTool === 'loupe' || act2Runtime.activeTool === 'uv') && act2Runtime.pointerX >= 0) {
      handleInspectionHover(act2Runtime.pointerX, act2Runtime.pointerY, dt * 1000);
    }
    drawAct2FxLayer(now);
    act2Runtime.fxRaf = requestAnimationFrame(step);
  };
  act2Runtime.fxRaf = requestAnimationFrame(step);
}

function drawAct2FxLayer(now) {
  const ctx = act2Runtime.ctxs.fx;
  const ep = gameState.episode;
  if (!ctx || !ep) return;
  ctx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);

  const relic = CATALOG_V2.relics[ep.relicKey];
  const fam = relic.materialFamily;
  const avgClean = (ep.workshop.grimeCleared + ep.workshop.patinaCleared) * 0.5;

  // 1. Surgery visual guides / Kintsugi gold lacquer / Solvent zones
  if (avgClean >= 85 || ep.workshop.surgeryDone) {
    const pts = act2Runtime.surgeryTargets;
    const flags = act2Runtime.surgeryDoneFlags;

    if (fam === 'ceramic_jade' && pts.length > 1) {
      ctx.save();
      // Fracture guide line
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.strokeStyle = 'rgba(20, 14, 10, 0.72)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Gold Kintsugi fill across completed segments
      let doneCount = flags.filter(Boolean).length;
      if (doneCount > 1) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < doneCount; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.strokeStyle = '#facc15';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 10;
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      ctx.restore();
    }

    if (!ep.workshop.surgeryDone) {
      const nextIdx = flags.findIndex((v) => !v);
      pts.forEach((pt, i) => {
        const done = flags[i];
        if (fam === 'canvas_wood' && !done) {
          // Murky aged amber varnish patch waiting for solvent wipe
          ctx.save();
          const vg = ctx.createRadialGradient(pt.x, pt.y, 4, pt.x, pt.y, 44);
          vg.addColorStop(0, 'rgba(180, 120, 20, 0.72)');
          vg.addColorStop(1, 'rgba(180, 120, 20, 0)');
          ctx.fillStyle = vg;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 44, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, done ? 10 : 14, 0, Math.PI * 2);
        ctx.fillStyle = done ? 'rgba(52, 211, 153, 0.85)' : i === nextIdx || fam !== 'ceramic_jade' ? 'rgba(224, 179, 84, 0.85)' : 'rgba(224, 179, 84, 0.35)';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#120e0b';
        ctx.stroke();
        ctx.fillStyle = '#120e0b';
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(done ? 'OK' : String(i + 1), pt.x, pt.y);
        ctx.restore();
      });
    }
  }

  // 2. Inspection target marker & live 2.5x Loupe/UV magnifying lens
  const spot = getActiveInspectionSpot();
  const scx = spot.x + spot.w * 0.5;
  const scy = spot.y + spot.h * 0.5;
  if (avgClean >= 45 || act2Runtime.activeTool === 'loupe' || act2Runtime.activeTool === 'uv') {
    ctx.save();
    ctx.strokeStyle = ep.workshop.inspected
      ? (ep.outcome === 'counterfeit' ? '#f87171' : '#34d399')
      : 'rgba(224, 179, 84, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(spot.x, spot.y, spot.w, spot.h);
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
      ctx.fillStyle = 'rgba(109, 40, 217, 0.28)';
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

    if (Math.hypot(px - scx, py - scy) <= 68 && ep.workshop.inspected) {
      if (ep.outcome === 'authentic') {
        const coreDecal = getLoadedImage(getAssetUrlByKey('decal_core_sample'));
        if (coreDecal) {
          ctx.save();
          ctx.globalAlpha = 0.72;
          ctx.drawImage(coreDecal, px - 28, py - 28, 56, 56);
          ctx.restore();
        }
      }
      ctx.fillStyle = ep.outcome === 'counterfeit' ? 'rgba(239, 68, 68, 0.45)' : 'rgba(250, 204, 21, 0.45)';
      ctx.beginPath();
      ctx.arc(px, py, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Brass lens rim
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, lensR, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = act2Runtime.activeTool === 'uv' ? '#a855f7' : '#e0b354';
    ctx.stroke();
    ctx.restore();
  }

  // 3. Golden sweep shimmer on 95% auto-finish or surgery completion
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
  document.getElementById('act2-scratches-txt').textContent = t('act2.scratches', { n: w.scratches });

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
    .map(
      (tl) => `
      <button type="button"
        class="ws-tool-btn ${act2Runtime.activeTool === tl.id ? 'active' : ''} ${tl.locked ? 'locked' : ''}"
        data-ws-tool="${tl.id}">
        <span class="ws-tool-ico">${iconSvg(tl.ico)}</span>
        <span class="ws-tool-lbl">${tl.label}</span>
      </button>
    `
    )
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

  // Stamp buttons & Go Counter
  const btnGenuine = document.getElementById('btn-stamp-genuine');
  const btnReplica = document.getElementById('btn-stamp-replica');
  const btnCounter = document.getElementById('btn-act2-counter');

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
