// Pure Act 2 Workshop Logic: 24x24 Pixel-Accurate Scrubbing, PBR Roughness, 4 Material Surgeries & Inspection
import { CATALOG_V2 } from './catalog_data.js';
import { getAssetUrlByKey, getRelicImageUrl, getCacheImageUrl, getLoadedImage, loadImage } from './assets.js';
import { t, pickText } from './i18n.js';
import { audioEngine } from './audio.js';
import { crazyBridge } from './sdk.js';
import { gameState, getUnlockStage, scheduleSave } from './state.js';

export const ACT2_SIZE = 720;
const ACT2_PAD = 60;
const ACT2_BOX = 600;
const ACT2_GRID = 24;
const ACT2_CELLS = ACT2_GRID * ACT2_GRID;
const ACT2_CELL_PX = ACT2_BOX / ACT2_GRID;

let hooks = {
  onHudUpdate: () => {},
  onEnterCounter: () => {},
  onNotice: () => {},
  onMoneyFloat: () => {},
  onParticles: () => {},
  onShake: () => {},
  onGradeUp: () => {},
  onStampSlam: () => {}
};

export function configureAct2Hooks(h) {
  hooks = { ...hooks, ...h };
}

function makeRng(seed) {
  let s = (seed >>> 0) || 1337;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const act2State = {
  cleanCvs: null,
  cleanCtx: null,
  compositeCvs: null,
  compositeCtx: null,
  roughCvs: null,
  roughCtx: null,
  maskCvs: null,
  maskCtx: null,
  patinaOff: null,
  patinaOffCtx: null,
  grimeOff: null,
  grimeOffCtx: null,
  matteOff: null,
  matteOffCtx: null,
  lusterOff: null,
  lusterOffCtx: null,
  varnishStamp: null,

  alphaPixels: null,
  relicImg: null,
  relicRect: [60, 60, 600, 600],
  glintPoints: [],
  objCellWeight: new Float64Array(ACT2_CELLS),
  grimeMax: new Float64Array(ACT2_CELLS),
  grimeCur: new Float64Array(ACT2_CELLS),
  patinaMax: new Float64Array(ACT2_CELLS),
  patinaCur: new Float64Array(ACT2_CELLS),
  polishGrid: new Float32Array(ACT2_CELLS),
  scratchesList: [],

  surgeryTargets: [],
  surgeryDoneFlags: [],

  activeTool: 'sponge',
  lastScratchTs: 0,
  lastPolishWarnTs: 0,
  lastDirtyWarnTs: 0,
  inspectHoldMs: 0,
  shineSweep: 0,
  stampAnim: 0,
  gradePopTimer: 0,
  lastGrade: 'D',
  chimeQuarters: { grime: 0, patina: 0, polish: 0 },
  guideOpen: false,
  surfacesReady: false,
  compositeDirty: false,
  roughDirty: false,
  ptrX: -1,
  ptrY: -1,
  isDown: false
};

function ensureCanvases() {
  if (act2State.cleanCvs) return;
  const mk = (willRead = false) => {
    const c = document.createElement('canvas');
    c.width = ACT2_SIZE;
    c.height = ACT2_SIZE;
    return [c, c.getContext('2d', willRead ? { willReadFrequently: true } : undefined)];
  };
  [act2State.cleanCvs, act2State.cleanCtx] = mk(false);
  [act2State.compositeCvs, act2State.compositeCtx] = mk(false);
  [act2State.roughCvs, act2State.roughCtx] = mk(false);
  [act2State.maskCvs, act2State.maskCtx] = mk(true);
  [act2State.patinaOff, act2State.patinaOffCtx] = mk(true);
  [act2State.grimeOff, act2State.grimeOffCtx] = mk(true);
  [act2State.matteOff, act2State.matteOffCtx] = mk(false);
  [act2State.lusterOff, act2State.lusterOffCtx] = mk(false);
}

export function isPointOnRelic(x, y) {
  if (!act2State.alphaPixels || x < 0 || y < 0 || x >= ACT2_SIZE || y >= ACT2_SIZE) return false;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  return act2State.alphaPixels[(iy * ACT2_SIZE + ix) * 4 + 3] > 32;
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

export function clampSpotInsideRelic(spot) {
  const cx = spot.x + spot.w * 0.5;
  const cy = spot.y + spot.h * 0.5;
  if (isPointOnRelic(cx, cy)) return { ...spot };
  const safe = findSafeInteriorPoint((cx - ACT2_PAD) / ACT2_BOX, (cy - ACT2_PAD) / ACT2_BOX, 10);
  return { x: Math.round(safe.x - spot.w * 0.5), y: Math.round(safe.y - spot.h * 0.5), w: spot.w, h: spot.h };
}

export async function initAct2Logic() {
  const ep = gameState.episode;
  if (!ep) return;
  ensureCanvases();

  act2State.activeTool = 'sponge';
  act2State.isDown = false;
  act2State.ptrX = -1;
  act2State.ptrY = -1;
  act2State.inspectHoldMs = 0;
  act2State.lastPolishWarnTs = 0;
  act2State.shineSweep = 0;
  act2State.stampAnim = 0;
  act2State.gradePopTimer = 0;
  act2State.lastGrade = ep.workshop.grade || 'D';
  act2State.chimeQuarters = {
    grime: Math.floor((ep.workshop.grimeCleared || 0) / 25),
    patina: Math.floor((ep.workshop.patinaCleared || 0) / 25),
    polish: Math.floor((ep.workshop.polishPct || 0) / 25)
  };
  act2State.scratchesList = [];
  act2State.surfacesReady = false;

  audioEngine.startBgm('workshop');

  const url = getRelicImageUrl(ep.relicKey);
  let img = getLoadedImage(url);
  if (!img) img = await loadImage(url);
  act2State.relicImg = img;
  if (!img) return;

  const scale = ACT2_BOX / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const rw = (img.naturalWidth || img.width) * scale;
  const rh = (img.naturalHeight || img.height) * scale;
  const rx = (ACT2_SIZE - rw) * 0.5;
  const ry = (ACT2_SIZE - rh) * 0.5;
  act2State.relicRect = [rx, ry, rw, rh];

  act2State.maskCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  act2State.maskCtx.drawImage(img, rx, ry, rw, rh);
  act2State.alphaPixels = act2State.maskCtx.getImageData(0, 0, ACT2_SIZE, ACT2_SIZE).data;

  setupMaterialSurgeryTargets(ep);
  redrawCleanLayer();
  generateProceduralPatinaAndGrime(ep);
  act2State.surfacesReady = true;
  refreshRoughnessTexture();
  refreshCompositeTexture();
}

function setupMaterialSurgeryTargets(ep) {
  const relic = CATALOG_V2.relics[ep.relicKey];
  const fam = relic.materialFamily;
  let normPts;
  if (fam === 'mechanical') normPts = [[0.32, 0.38], [0.66, 0.42], [0.48, 0.68]];
  else if (fam === 'ceramic_jade') normPts = [[0.30, 0.68], [0.38, 0.58], [0.46, 0.48], [0.55, 0.39], [0.64, 0.30]];
  else if (fam === 'canvas_wood') normPts = [[0.32, 0.36], [0.65, 0.44], [0.48, 0.67]];
  else normPts = [[0.36, 0.58], [0.64, 0.60]];

  act2State.surgeryTargets = normPts.map(([nx, ny]) => findSafeInteriorPoint(nx, ny, 16));
  const doneBefore = !!ep.workshop.surgeryDone;
  act2State.surgeryDoneFlags = act2State.surgeryTargets.map((_, i) => doneBefore || ep.workshop.surgerySteps?.[i] === true);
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

export function redrawCleanLayer() {
  const ctx = act2State.cleanCtx;
  const img = act2State.relicImg;
  const ep = gameState.episode;
  if (!ctx || !img || !ep) return;

  const relic = CATALOG_V2.relics[ep.relicKey];
  const [rx, ry, rw, rh] = act2State.relicRect;
  ctx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);

  ctx.save();
  ctx.filter = 'drop-shadow(7px 9px 10px rgba(0, 0, 0, 0.68))';
  const unpowered = relic.materialFamily === 'electronics' && !ep.workshop.surgeryDone;
  if (unpowered) ctx.filter += ' brightness(0.75) saturate(0.85)';
  else if (relic.materialFamily === 'electronics' && ep.workshop.surgeryDone) {
    ctx.filter += ep.workshop.polishPct >= 85 ? ' brightness(1.02) contrast(1.05) saturate(1.10)' : ' brightness(1.06) saturate(1.12)';
  } else if (ep.workshop.polishPct >= 85) {
    ctx.filter += ' contrast(1.06) saturate(1.08)';
  }
  ctx.drawImage(img, rx, ry, rw, rh);
  ctx.restore();

  if (ep.outcome === 'authentic' && relic.stampPos) {
    const decalKey = getProvenanceDecalKey(ep.provenanceId);
    const spot = clampSpotInsideRelic(relic.stampPos);
    if (decalKey) {
      const decalImg = getLoadedImage(getAssetUrlByKey(decalKey));
      if (decalImg) {
        const dw = decalKey === 'decal_wax_seal' ? 44 : 52;
        const dh = decalKey === 'decal_wax_seal' ? 44 : 34;
        ctx.save();
        ctx.globalAlpha = 0.86;
        ctx.drawImage(decalImg, spot.x + spot.w * 0.5 - dw * 0.5, spot.y + spot.h * 0.5 - dh * 0.5, dw, dh);
        ctx.restore();
      }
    } else {
      const hallImg = getLoadedImage(getAssetUrlByKey('fx_hallmarks'));
      if (hallImg) {
        const idx = (ep.seed >>> 0) % 8;
        ctx.save();
        ctx.globalAlpha = 0.62;
        ctx.drawImage(hallImg, (idx % 4) * 256, Math.floor(idx / 4) * 256, 256, 256, spot.x + spot.w * 0.5 - 18, spot.y + spot.h * 0.5 - 18, 36, 36);
        ctx.restore();
      }
    }
  }
  if (ep.hiddenCacheId && !ep.workshop.cacheFound && act2State.surgeryTargets.length > 0) {
    const seamImg = getLoadedImage(getAssetUrlByKey('decal_secret_seam'));
    if (seamImg) {
      const sp = act2State.surgeryTargets[act2State.surgeryTargets.length - 1];
      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.drawImage(seamImg, sp.x - 42, sp.y - 7, 84, 14);
      ctx.restore();
    }
  }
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
  const scratchImg = getLoadedImage(getAssetUrlByKey('fx_scratch'));
  if (scratchImg && act2State.scratchesList.length > 0) {
    for (const sc of act2State.scratchesList) {
      const f = sc.frame || 0;
      ctx.save();
      ctx.translate(sc.x, sc.y);
      ctx.rotate(sc.angle || 0);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = 0.82;
      ctx.drawImage(scratchImg, (f % 4) * 256, Math.floor(f / 4) * 256, 256, 256, -28, -28, 56, 56);
      ctx.restore();
    }
  }
  refreshCompositeTexture();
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

function applyMask(ctx) {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(act2State.maskCvs, 0, 0);
  ctx.restore();
}

function fillFullLuster(alpha = 1) {
  const lCtx = act2State.lusterOffCtx;
  lCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  lCtx.fillStyle = `rgba(255,255,255,${alpha})`;
  lCtx.fillRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  applyMask(lCtx);
}

function paintLusterDab(x, y, r, strength = 0.72) {
  const lCtx = act2State.lusterOffCtx;
  const g = lCtx.createRadialGradient(x, y, r * 0.18, x, y, r);
  g.addColorStop(0, `rgba(255,255,255,${strength})`);
  g.addColorStop(0.65, `rgba(255,255,255,${(strength * 0.58).toFixed(2)})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  lCtx.fillStyle = g;
  lCtx.beginPath();
  lCtx.arc(x, y, r, 0, Math.PI * 2);
  lCtx.fill();
}

function generateProceduralPatinaAndGrime(ep) {
  const savedGrime = ep.workshop.grimeCleared || 0;
  const savedPatina = ep.workshop.patinaCleared || 0;
  const relic = CATALOG_V2.relics[ep.relicKey];
  const family = relic.materialFamily;
  const rng = makeRng(ep.seed);

  const pCtx = act2State.patinaOffCtx;
  const gCtx = act2State.grimeOffCtx;
  const mCtx = act2State.matteOffCtx;
  const lCtx = act2State.lusterOffCtx;
  pCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  gCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  mCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  lCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);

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

  const flakeImg = getLoadedImage(getAssetUrlByKey('fx_rust_flakes'));
  const flakeCoords = [[0, 0], [256, 0], [512, 0], [768, 0], [0, 256]];
  if (flakeImg && (family === 'mechanical' || family === 'electronics')) {
    for (let i = 0; i < 20; i++) {
      const [fx, fy] = flakeCoords[i % flakeCoords.length];
      const sz = 48 + rng() * 52;
      pCtx.save();
      pCtx.translate(ACT2_PAD + rng() * ACT2_BOX, ACT2_PAD + rng() * ACT2_BOX);
      pCtx.rotate(rng() * Math.PI * 2);
      pCtx.globalAlpha = family === 'mechanical' ? 0.58 : 0.34;
      if (family === 'electronics') pCtx.filter = 'grayscale(0.8) brightness(0.55)';
      pCtx.drawImage(flakeImg, fx, fy, 256, 256, -sz * 0.5, -sz * 0.5, sz, sz);
      pCtx.restore();
    }
  }
  if (act2State.relicImg) {
    const [rx, ry, rw, rh] = act2State.relicRect;
    pCtx.save();
    pCtx.globalCompositeOperation = 'source-atop';
    pCtx.globalAlpha = 0.26;
    pCtx.filter = 'contrast(1.3) brightness(0.82)';
    pCtx.drawImage(act2State.relicImg, rx, ry, rw, rh);
    pCtx.restore();
  }
  applyMask(pCtx);

  const grimeImg = getLoadedImage(getAssetUrlByKey('tex_grime'));
  const gBase = rng() * Math.PI * 2;
  paintTiledRasterLayer(gCtx, grimeImg, 'contrast(1.06) brightness(0.92)', [
    { dx: (rng() - 0.5) * 160, dy: (rng() - 0.5) * 160, rot: gBase, tileSz: 360, alpha: 0.96 },
    { dx: (rng() - 0.5) * 160, dy: (rng() - 0.5) * 160, rot: gBase + Math.PI * 0.56, tileSz: 300, alpha: 0.92 },
    { dx: (rng() - 0.5) * 160, dy: (rng() - 0.5) * 160, rot: gBase + Math.PI * 1.18, tileSz: 256, alpha: 0.86 }
  ]);
  if (flakeImg) {
    for (let i = 0; i < 24; i++) {
      const [fx, fy] = flakeCoords[i % flakeCoords.length];
      const sz = 44 + rng() * 54;
      gCtx.save();
      gCtx.translate(ACT2_PAD + rng() * ACT2_BOX, ACT2_PAD + rng() * ACT2_BOX);
      gCtx.rotate(rng() * Math.PI * 2);
      gCtx.globalAlpha = 0.42;
      gCtx.filter = 'brightness(0.68) saturate(0.65)';
      gCtx.drawImage(flakeImg, fx, fy, 256, 256, -sz * 0.5, -sz * 0.5, sz, sz);
      gCtx.restore();
    }
  }
  if (act2State.relicImg) {
    const [rx, ry, rw, rh] = act2State.relicRect;
    gCtx.save();
    gCtx.globalCompositeOperation = 'source-atop';
    gCtx.globalAlpha = 0.34;
    gCtx.filter = 'contrast(1.45) brightness(0.74)';
    gCtx.drawImage(act2State.relicImg, rx, ry, rw, rh);
    gCtx.restore();
  }
  applyMask(gCtx);

  const savedPolish = ep.workshop.polishPct || 0;
  const matteGrad = mCtx.createRadialGradient(360, 350, 40, 360, 350, 330);
  matteGrad.addColorStop(0, 'rgba(38, 32, 26, 0.28)');
  matteGrad.addColorStop(1, 'rgba(22, 18, 14, 0.38)');
  mCtx.fillStyle = matteGrad;
  mCtx.fillRect(ACT2_PAD, ACT2_PAD, ACT2_BOX, ACT2_BOX);
  applyMask(mCtx);

  act2State.glintPoints = [[0.30, 0.34], [0.68, 0.36], [0.40, 0.64], [0.64, 0.62]].map(([nx, ny]) =>
    findSafeInteriorPoint(nx, ny, 14)
  );

  const pData = pCtx.getImageData(0, 0, ACT2_SIZE, ACT2_SIZE).data;
  const gData = gCtx.getImageData(0, 0, ACT2_SIZE, ACT2_SIZE).data;
  const aData = act2State.alphaPixels;

  act2State.objCellWeight.fill(0);
  act2State.grimeMax.fill(0);
  act2State.grimeCur.fill(0);
  act2State.patinaMax.fill(0);
  act2State.patinaCur.fill(0);
  if (ep.workshop.polishAutoFinished || savedPolish >= 85) {
    act2State.polishGrid.fill(1);
    mCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
    fillFullLuster(1);
  } else if (savedPolish > 0) {
    const ratio = savedPolish / 100;
    act2State.polishGrid.fill(ratio);
    fillFullLuster(ratio * 0.85);
  } else {
    act2State.polishGrid.fill(0);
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
      act2State.objCellWeight[idx] = oSum;
      act2State.patinaMax[idx] = pSum > 0 ? pSum : oSum > 0 ? oSum * 0.8 : 0;
      act2State.patinaCur[idx] = pSum;
      act2State.grimeMax[idx] = gSum > 0 ? gSum : oSum > 0 ? oSum * 0.8 : 0;
      act2State.grimeCur[idx] = gSum;
    }
  }

  if (ep.workshop.autoFinished || (savedGrime >= 95 && savedPatina >= 95)) {
    pCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
    gCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
    act2State.patinaCur.fill(0);
    act2State.grimeCur.fill(0);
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

  recomputeWorkshopMetrics();
  refreshCompositeTexture();
  refreshRoughnessTexture();
}

export function refreshCompositeTexture() {
  const cCtx = act2State.compositeCtx;
  if (!cCtx) return;
  cCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  if (act2State.cleanCvs) cCtx.drawImage(act2State.cleanCvs, 0, 0);
  if (act2State.matteOff) cCtx.drawImage(act2State.matteOff, 0, 0);
  if (act2State.patinaOff) cCtx.drawImage(act2State.patinaOff, 0, 0);
  if (act2State.grimeOff) cCtx.drawImage(act2State.grimeOff, 0, 0);

  const ep = gameState.episode;
  const relic = ep ? CATALOG_V2.relics[ep.relicKey] : null;
  if (ep && relic) {
    const avgClean = (ep.workshop.grimeCleared + ep.workshop.patinaCleared) * 0.5;
    if (avgClean >= 85 || ep.workshop.surgeryDone) {
      if (relic.materialFamily === 'ceramic_jade' && act2State.surgeryTargets.length > 1) {
        const kImg = getLoadedImage(getAssetUrlByKey('fx_kintsugi'));
        if (kImg) {
          const done = act2State.surgeryDoneFlags.filter(Boolean).length;
          const fi = done === 0 ? 0 : done <= 2 ? 2 : done <= 4 ? 4 : 6;
          const p0 = act2State.surgeryTargets[0];
          const p1 = act2State.surgeryTargets[act2State.surgeryTargets.length - 1];
          const span = Math.max(120, Math.min(220, Math.hypot(p1.x - p0.x, p1.y - p0.y) * 1.15));
          cCtx.save();
          cCtx.translate((p0.x + p1.x) * 0.5, (p0.y + p1.y) * 0.5);
          cCtx.rotate(Math.atan2(p1.y - p0.y, p1.x - p0.x) + Math.PI / 4);
          cCtx.drawImage(kImg, (fi % 4) * 256, Math.floor(fi / 4) * 256, 256, 256, -span * 0.5, -span * 0.5, span, span);
          cCtx.restore();
        }
      }
      if (relic.materialFamily === 'canvas_wood' && !ep.workshop.surgeryDone) {
        const vs = getFeatheredVarnishStamp();
        act2State.surgeryTargets.forEach((pt, i) => {
          if (!act2State.surgeryDoneFlags[i] && vs) cCtx.drawImage(vs, pt.x - 48, pt.y - 48);
        });
      }
    }
  }
  act2State.compositeDirty = true;
}

export function refreshRoughnessTexture() {
  const rCtx = act2State.roughCtx;
  if (!rCtx) return;
  // Base matte dusty roughness (~0.92), mirrored down toward 0.14 on polished areas
  rCtx.fillStyle = '#ebebeb';
  rCtx.fillRect(0, 0, ACT2_SIZE, ACT2_SIZE);
  if (act2State.lusterOff) {
    rCtx.save();
    rCtx.fillStyle = '#242424';
    rCtx.globalCompositeOperation = 'source-over';
    // Paint smooth low-roughness (bright dark value) wherever lusterOff has opacity
    rCtx.drawImage(act2State.lusterOff, 0, 0);
    // Convert white luster alpha into dark grey roughness using multiply/difference
    rCtx.globalCompositeOperation = 'difference';
    rCtx.fillStyle = '#d4d4d4';
    rCtx.fillRect(0, 0, ACT2_SIZE, ACT2_SIZE);
    rCtx.restore();
  }
  act2State.roughDirty = true;
}

function getFeatheredVarnishStamp() {
  if (act2State.varnishStamp) return act2State.varnishStamp;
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
  act2State.varnishStamp = cvs;
  return cvs;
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

function refreshDirtyCellsInRegion(minX, minY, maxX, maxY, layerKind) {
  const gx0 = Math.max(0, Math.floor((minX - ACT2_PAD) / ACT2_CELL_PX));
  const gx1 = Math.min(ACT2_GRID - 1, Math.floor((maxX - ACT2_PAD) / ACT2_CELL_PX));
  const gy0 = Math.max(0, Math.floor((minY - ACT2_PAD) / ACT2_CELL_PX));
  const gy1 = Math.min(ACT2_GRID - 1, Math.floor((maxY - ACT2_PAD) / ACT2_CELL_PX));
  if (gx1 < gx0 || gy1 < gy0) return;

  const offCtx = layerKind === 'grime' ? act2State.grimeOffCtx : act2State.patinaOffCtx;
  const targetArr = layerKind === 'grime' ? act2State.grimeCur : act2State.patinaCur;
  const aData = act2State.alphaPixels;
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
      if (act2State.objCellWeight[idx] === 0) continue;
      const x0 = Math.floor(ACT2_PAD + gx * ACT2_CELL_PX);
      const x1 = Math.floor(ACT2_PAD + (gx + 1) * ACT2_CELL_PX);
      let sum = 0;
      for (let y = y0; y < y1; y += 2) {
        const ly = y - ry0;
        for (let x = x0; x < x1; x += 2) {
          if (aData[(y * ACT2_SIZE + x) * 4 + 3] <= 32) continue;
          sum += regData[(ly * rw + (x - rx0)) * 4 + 3];
        }
      }
      targetArr[idx] = sum;
    }
  }
}

export function recomputeWorkshopMetrics() {
  const ep = gameState.episode;
  if (!ep) return;

  let gMax = 0, gCur = 0, pMax = 0, pCur = 0, polSum = 0, objSum = 0;
  for (let i = 0; i < ACT2_CELLS; i++) {
    const w = act2State.objCellWeight[i];
    if (w <= 0) continue;
    objSum += w;
    gMax += act2State.grimeMax[i];
    gCur += act2State.grimeCur[i];
    pMax += act2State.patinaMax[i];
    pCur += act2State.patinaCur[i];
    polSum += act2State.polishGrid[i] * w;
  }

  ep.workshop.grimeCleared = Math.max(0, Math.min(100, gMax > 0 ? Math.round((1 - gCur / gMax) * 100) : 100));
  ep.workshop.patinaCleared = Math.max(0, Math.min(100, pMax > 0 ? Math.round((1 - pCur / pMax) * 100) : 100));
  ep.workshop.polishPct = Math.max(0, Math.min(100, objSum > 0 ? Math.round((polSum / objSum) * 100) : 0));

  const qG = Math.floor(ep.workshop.grimeCleared / 25);
  const qP = Math.floor(ep.workshop.patinaCleared / 25);
  const qL = Math.floor(ep.workshop.polishPct / 25);
  if (qG > act2State.chimeQuarters.grime) {
    act2State.chimeQuarters.grime = qG;
    audioEngine.playProgressDing(qG);
  }
  if (qP > act2State.chimeQuarters.patina) {
    act2State.chimeQuarters.patina = qP;
    audioEngine.playProgressDing(qP);
  }
  if (qL > act2State.chimeQuarters.polish) {
    act2State.chimeQuarters.polish = qL;
    audioEngine.playProgressDing(qL);
  }

  const avgClean = (ep.workshop.grimeCleared + ep.workshop.patinaCleared) * 0.5;
  if (avgClean >= 95 && !ep.workshop.autoFinished) {
    ep.workshop.autoFinished = true;
    act2State.grimeCur.fill(0);
    act2State.patinaCur.fill(0);
    act2State.grimeOffCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
    act2State.patinaOffCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
    ep.workshop.grimeCleared = 100;
    ep.workshop.patinaCleared = 100;
    act2State.shineSweep = 1.0;
    audioEngine.playAutoFinishSweep();
    hooks.onNotice(t('act2.auto_finish'), 'success');
    hooks.onParticles('sparkle', 360, 360, 12);
    refreshCompositeTexture();
  }

  const polGate = getUnlockStage() === 0 ? 48 : 92;
  if (avgClean >= 95 && ep.workshop.polishPct >= polGate && !ep.workshop.polishAutoFinished) {
    ep.workshop.polishAutoFinished = true;
    ep.workshop.polishPct = 100;
    act2State.polishGrid.fill(1);
    act2State.matteOffCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
    fillFullLuster(1);
    redrawCleanLayer();
    refreshRoughnessTexture();
    act2State.shineSweep = 1.0;
    audioEngine.playAutoFinishSweep();
    hooks.onNotice(t('act2.polish_finish'), 'success');
    hooks.onParticles('sparkle', 360, 360, 16);
  }

  computeWorkshopGrade();
}

export function computeWorkshopGrade() {
  const ep = gameState.episode;
  if (!ep) return 'D';
  const w = ep.workshop;
  const avgClean = (w.grimeCleared + w.patinaCleared) * 0.5;
  const scratchLimit = 2 + (gameState.toolTier >= 4 ? 1 : 0);
  const surgeryOk = w.surgeryDone || getUnlockStage() === 0;

  let grade = 'D';
  if (avgClean >= 95 && w.polishPct >= 75 && surgeryOk && w.scratches <= scratchLimit) grade = 'S';
  else if (avgClean >= 85 && (surgeryOk || w.polishPct >= 45) && w.scratches <= scratchLimit + 3) grade = 'A';
  else if (avgClean >= 68) grade = 'B';
  else if (avgClean >= 40) grade = 'C';

  if (grade !== act2State.lastGrade) {
    act2State.lastGrade = grade;
    act2State.gradePopTimer = 0.45;
    hooks.onGradeUp(grade);
  }
  w.grade = grade;
  return grade;
}

export function scrubSurfaceAt(x, y, tool = act2State.activeTool, speedPxPerSec = 260) {
  if (!act2State.surfacesReady || !isPointOnRelic(x, y)) return;
  const ep = gameState.episode;
  if (!ep) return;

  const tierScale = 1 + (gameState.toolTier - 1) * 0.16;
  const baseRadius = tool === 'sponge' ? 48 : tool === 'deep' ? 40 : 46;
  const r = Math.round(baseRadius * tierScale);

  if (tool === 'deep') {
    const gx = Math.max(0, Math.min(ACT2_GRID - 1, Math.floor((x - ACT2_PAD) / ACT2_CELL_PX)));
    const gy = Math.max(0, Math.min(ACT2_GRID - 1, Math.floor((y - ACT2_PAD) / ACT2_CELL_PX)));
    const idx = gy * ACT2_GRID + gx;
    const gRatio = act2State.grimeMax[idx] > 0 ? act2State.grimeCur[idx] / act2State.grimeMax[idx] : 0;
    if (gRatio > 0.55 && performance.now() - act2State.lastScratchTs > 450) {
      act2State.lastScratchTs = performance.now();
      ep.workshop.scratches += 1;
      act2State.scratchesList.push({ x, y, frame: Math.floor(Math.random() * 8), angle: (Math.random() - 0.5) * 1.4 });
      redrawCleanLayer();
      audioEngine.playScratchWarn();
      hooks.onNotice(t('act2.scratch_warn'), 'warn');
      hooks.onShake(0.35);
    }
  }

  if (tool === 'sponge') {
    eraseCircleOnLayer(act2State.grimeOffCtx, x, y, r, 0.92);
    refreshDirtyCellsInRegion(x - r, y - r, x + r, y + r, 'grime');
    hooks.onParticles('foam', x, y, 3);
  } else if (tool === 'deep') {
    eraseCircleOnLayer(act2State.grimeOffCtx, x, y, r * 0.65, 0.45);
    eraseCircleOnLayer(act2State.patinaOffCtx, x, y, r, 0.95);
    refreshDirtyCellsInRegion(x - r, y - r, x + r, y + r, 'grime');
    refreshDirtyCellsInRegion(x - r, y - r, x + r, y + r, 'patina');
    hooks.onParticles('crumb', x, y, 3);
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
        if (act2State.objCellWeight[idx] <= 0) continue;
        const gRatio = act2State.grimeMax[idx] > 0 ? act2State.grimeCur[idx] / act2State.grimeMax[idx] : 0;
        const pRatio = act2State.patinaMax[idx] > 0 ? act2State.patinaCur[idx] / act2State.patinaMax[idx] : 0;
        if (gRatio < 0.45 && pRatio < 0.35) {
          act2State.polishGrid[idx] = Math.min(1, act2State.polishGrid[idx] + 0.42 * tierScale);
          cleanCells += 1;
        } else {
          blockedCells += 1;
        }
      }
    }
    if (cleanCells > 0) {
      eraseCircleOnLayer(act2State.matteOffCtx, x, y, r, 0.88);
      paintLusterDab(x, y, r, 0.72);
      refreshRoughnessTexture();
      hooks.onParticles('sparkle', x, y, 3);
    } else if (blockedCells > 0) {
      audioEngine.stopScrub();
      const now = performance.now();
      if (now - act2State.lastPolishWarnTs > 2400) {
        act2State.lastPolishWarnTs = now;
        audioEngine.playTone(300, 0.08, 'triangle', 0.08);
        hooks.onNotice(t('act2.polish_dirty_warn'), 'warn');
      }
      return;
    }
  }

  audioEngine.updateScrubMotion(speedPxPerSec, tool);
  recomputeWorkshopMetrics();
  refreshCompositeTexture();
}

export function handleAct2ActionAt(x, y, speedPxPerSec) {
  if (!act2State.surfacesReady) return;
  const tool = act2State.activeTool;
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

function handleSurgeryStrokeAt(x, y) {
  const ep = gameState.episode;
  if (!ep || ep.workshop.surgeryDone) return;
  const avgClean = (ep.workshop.grimeCleared + ep.workshop.patinaCleared) * 0.5;
  if (avgClean < 85) {
    hooks.onNotice(t('act2.surgery_locked'), 'warn');
    return;
  }

  const relic = CATALOG_V2.relics[ep.relicKey];
  const fam = relic.materialFamily;
  const pts = act2State.surgeryTargets;
  const flags = act2State.surgeryDoneFlags;

  if (fam === 'ceramic_jade') {
    const nextIdx = flags.findIndex((v) => !v);
    if (nextIdx >= 0 && Math.hypot(x - pts[nextIdx].x, y - pts[nextIdx].y) < 42) {
      flags[nextIdx] = true;
      audioEngine.playSurgeryCue(fam, flags.every(Boolean));
      hooks.onParticles('sparkle', pts[nextIdx].x, pts[nextIdx].y, 4);
      refreshCompositeTexture();
    }
  } else {
    for (let i = 0; i < pts.length; i++) {
      if (!flags[i] && Math.hypot(x - pts[i].x, y - pts[i].y) < 46) {
        flags[i] = true;
        audioEngine.playSurgeryCue(fam, false);
        hooks.onParticles('sparkle', pts[i].x, pts[i].y, 4);
        refreshCompositeTexture();
      }
    }
  }
  ep.workshop.surgerySteps = [...flags];
  if ((fam === 'ceramic_jade' || fam === 'canvas_wood') && flags.every(Boolean)) {
    completeMicroSurgery();
  }
}

export function triggerSurgeryFinalAction() {
  const ep = gameState.episode;
  if (!ep || ep.workshop.surgeryDone) return;
  if (!act2State.surgeryDoneFlags.every(Boolean)) return;
  completeMicroSurgery();
}

function completeMicroSurgery() {
  const ep = gameState.episode;
  if (!ep || ep.workshop.surgeryDone) return;
  const relic = CATALOG_V2.relics[ep.relicKey];
  ep.workshop.surgeryDone = true;
  act2State.shineSweep = 1.0;

  if (ep.hiddenCacheId && !ep.workshop.cacheFound) {
    const cacheDef = CATALOG_V2.hiddenCaches?.[ep.hiddenCacheId];
    if (cacheDef) {
      const cacheVal = Math.max(40, Math.round((ep.startBid * (cacheDef.bonusRatio || 0.3)) / 5) * 5);
      ep.workshop.cacheFound = true;
      ep.workshop.cacheBonus = cacheVal;
      ep.bountyEarned = (ep.bountyEarned || 0) + cacheVal;
      gameState.cash += cacheVal;
      hooks.onMoneyFloat(cacheVal);
      hooks.onHudUpdate();
      hooks.onNotice(t('act2.cache_found_banner', { title: pickText(cacheDef.title), amt: cacheVal.toLocaleString() }), 'success');
    }
  }

  redrawCleanLayer();
  audioEngine.playSurgeryCue(relic.materialFamily, true);
  hooks.onParticles('sparkle', 360, 360, 14);
  if (!ep.workshop.cacheFound) hooks.onNotice(t('act2.surgery_done'), 'success');
  computeWorkshopGrade();
  scheduleSave();
}

export function getActiveInspectionSpot() {
  const ep = gameState.episode;
  const relic = CATALOG_V2.relics[ep.relicKey];
  const raw = ep.outcome === 'counterfeit' ? relic.flawPos : relic.stampPos;
  return clampSpotInsideRelic(raw);
}

export function handleInspectionHover(x, y, dtMs) {
  const ep = gameState.episode;
  if (!ep || ep.workshop.inspected) return;
  const spot = getActiveInspectionSpot();
  const cx = spot.x + spot.w * 0.5;
  const cy = spot.y + spot.h * 0.5;
  if (Math.hypot(x - cx, y - cy) <= 58) {
    const gx = Math.max(0, Math.min(ACT2_GRID - 1, Math.floor((cx - ACT2_PAD) / ACT2_CELL_PX)));
    const gy = Math.max(0, Math.min(ACT2_GRID - 1, Math.floor((cy - ACT2_PAD) / ACT2_CELL_PX)));
    const idx = gy * ACT2_GRID + gx;
    const gRatio = act2State.grimeMax[idx] > 0 ? act2State.grimeCur[idx] / act2State.grimeMax[idx] : 0;
    if (gRatio > 0.45) {
      act2State.inspectHoldMs = 0;
      const now = performance.now();
      if (now - act2State.lastDirtyWarnTs > 2400) {
        act2State.lastDirtyWarnTs = now;
        hooks.onNotice(t('act2.inspect_dirty_warn'), 'warn');
      }
      return;
    }
    act2State.inspectHoldMs += dtMs;
    if (act2State.inspectHoldMs >= 320) {
      ep.workshop.inspected = true;
      audioEngine.playLoupeReveal(1.05);
      hooks.onParticles('sparkle', cx, cy, 8);
      scheduleSave();
    }
  } else {
    act2State.inspectHoldMs = 0;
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
      act2State.scratchesList = [];
      act2State.polishGrid.fill(1);
      act2State.matteOffCtx.clearRect(0, 0, ACT2_SIZE, ACT2_SIZE);
      fillFullLuster(1);
      act2State.shineSweep = 1.0;
      redrawCleanLayer();
      refreshRoughnessTexture();
      recomputeWorkshopMetrics();
      audioEngine.playAutoFinishSweep();
      hooks.onNotice(t('act2.repair_ad_done'), 'success');
      scheduleSave();
    }
  });
}

export function selectWorkshopTool(tool) {
  act2State.activeTool = tool;
  audioEngine.stopScrub();
  audioEngine.playTone(540, 0.05, 'triangle', 0.08);
}

export function stampRelicDecision(choice) {
  const ep = gameState.episode;
  if (!ep || (choice !== 'genuine' && choice !== 'replica')) return;
  ep.workshop.playerStamp = choice;
  act2State.stampAnim = 1.0;
  audioEngine.playStamp();
  hooks.onShake(0.45);
  hooks.onStampSlam(choice);
  scheduleSave();
}

export function completeWorkshopToCounter() {
  const ep = gameState.episode;
  if (!ep) return;
  if (!ep.workshop.playerStamp) {
    hooks.onNotice(pickText({ en: 'Stamp Genuine or Replica first!', es: '¡Sella primero!', zh: '请先盖真品章或仿品章再拿去柜台' }), 'warn');
    return;
  }
  audioEngine.stopScrub();
  hooks.onEnterCounter();
}

export function getNextRecommendedTool(ep = gameState.episode) {
  if (!ep) return null;
  const w = ep.workshop;
  const stage = getUnlockStage();
  if (w.grimeCleared < 100) return 'sponge';
  if (w.patinaCleared < 100) return 'deep';
  if (w.polishPct < 75) return 'polish';
  if (stage >= 2 && !w.surgeryDone) return 'surgery';
  if (stage >= 2 && !w.inspected) return 'loupe';
  return null;
}

export function getWorkshopSurgeryTargets() {
  return act2State.surgeryTargets.map((p) => ({ x: p.x, y: p.y }));
}

export function toggleFieldGuide() {
  act2State.guideOpen = !act2State.guideOpen;
}
