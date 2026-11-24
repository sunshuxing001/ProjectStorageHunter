import { getAssetUrlByKey, getLoadedImage, loadImage } from './assets.js';
import { gameState, getGalleryCount, getShowcaseSynergy } from './state.js';

const VISITOR_ATLAS_COLS = 4;
const VISITOR_ATLAS_ROWS = 2;
const VISITOR_ATLAS_COUNT = 8;

const VISITOR_PROFILES = [
  { key: 'ochre', id: 'visitor_ochre', walkId: 'visitor_ochre_walk' },
  { key: 'teal', id: 'visitor_teal', walkId: 'visitor_teal_walk' },
  { key: 'plum', id: 'visitor_plum', walkId: 'visitor_plum_walk' },
  { key: 'sand', id: 'visitor_sand', walkId: 'visitor_sand_walk' }
];

const VISITOR_LANE_OFFSETS = [-3, 2, -1, 3];
const VISITOR_SPREAD_OFFSETS = [-16, -6, 6, 16];

const visitorBoundsCache = new Map();
const promenadeRuntime = {
  canvas: null,
  ctx: null,
  rafId: null,
  lastTs: 0,
  visitors: [],
  width: 0,
  height: 0,
  preloadStarted: false
};

export function preloadGalleryVisitorSprites() {
  const urls = [];
  for (const prof of VISITOR_PROFILES) {
    urls.push(getAssetUrlByKey(prof.id), getAssetUrlByKey(prof.walkId));
  }
  return Promise.all(urls.filter(Boolean).map((u) => loadImage(u)));
}

function getVisitorAssetKeys() {
  const keys = [];
  for (const prof of VISITOR_PROFILES) {
    keys.push(prof.id, prof.walkId);
  }
  return keys;
}

function countLoadedVisitorAssets() {
  let count = 0;
  for (const key of getVisitorAssetKeys()) {
    const img = getLoadedImage(getAssetUrlByKey(key));
    if (img && img.naturalWidth > 0) count += 1;
  }
  return count;
}

function getVisitorBounds(assetKey, frameIdx) {
  if (!visitorBoundsCache.has(assetKey)) {
    const img = getLoadedImage(getAssetUrlByKey(assetKey));
    if (!img || !img.naturalWidth || !img.naturalHeight) {
      return { foot: 0.82, height: 0.62 };
    }
    try {
      const cvs = document.createElement('canvas');
      cvs.width = img.naturalWidth;
      cvs.height = img.naturalHeight;
      const ctx = cvs.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const pixels = ctx.getImageData(0, 0, cvs.width, cvs.height).data;
      const cw = Math.floor(cvs.width / VISITOR_ATLAS_COLS);
      const ch = Math.floor(cvs.height / VISITOR_ATLAS_ROWS);
      const list = [];
      for (let n = 0; n < VISITOR_ATLAS_COUNT; n++) {
        const left = (n % VISITOR_ATLAS_COLS) * cw;
        const top = Math.floor(n / VISITOR_ATLAS_COLS) * ch;
        let first = ch;
        let last = -1;
        for (let y = 0; y < ch; y++) {
          const rowOff = (top + y) * cvs.width;
          for (let x = 0; x < cw; x++) {
            if (pixels[(rowOff + left + x) * 4 + 3] > 32) {
              if (y < first) first = y;
              last = y;
            }
          }
        }
        list.push(last < 0 ? { foot: 0.82, height: 0.62 } : { foot: (last + 1) / ch, height: (last + 1 - first) / ch });
      }
      visitorBoundsCache.set(assetKey, list);
    } catch (_) {
      return { foot: 0.82, height: 0.62 };
    }
  }
  const cached = visitorBoundsCache.get(assetKey);
  return cached[frameIdx % cached.length] || { foot: 0.82, height: 0.62 };
}

function getVisitorIdleScale(profile) {
  const walkH = getVisitorBounds(profile.walkId, 0).height;
  const idleH = getVisitorBounds(profile.id, 4).height;
  if (!walkH || !idleH) return 1;
  return Math.max(0.8, Math.min(1.35, walkH / idleH));
}

function createVisitorRoute(v, renderHeight, boosted) {
  const distance = Math.abs(v.target - v.x);
  if (distance < 0.5) return null;
  const cycle = Math.max(24, renderHeight * 0.385);
  const cruise = (cycle * (boosted ? 8.8 : 8.0)) / 8;
  // Trapezoidal velocity: accelerate, cruise, then brake to zero at pedestal.
  const rampScale = Math.min(1, Math.sqrt(distance / Math.max(1, cruise * 0.21)));
  const speed = Math.max(8, cruise * rampScale);
  const up = 0.18 * rampScale;
  const down = 0.24 * rampScale;
  const hold = Math.max(0, distance / speed - (up + down) / 2);
  // Fit whole half-strides so arrivals settle on passing poses 2 or 6.
  const halfStrides = Math.max(1, Math.round(distance / Math.max(1, cycle / 2)));
  return {
    origin: v.x,
    target: v.target,
    lastX: v.x,
    distance,
    direction: Math.sign(v.target - v.x) || 1,
    elapsed: 0,
    speed,
    up,
    down,
    hold,
    duration: up + hold + down,
    startPhase: v.gaitPhase === 6 ? 6 : 2,
    frames: halfStrides * 4
  };
}

function sampleVisitorRoute(route, time) {
  const t = Math.max(0, Math.min(time, route.duration));
  if (t >= route.duration) return { distance: route.distance, speed: 0, done: true };
  if (t < route.up) {
    return {
      distance: (route.speed * t * t) / Math.max(0.0001, 2 * route.up),
      speed: (route.speed * t) / Math.max(0.0001, route.up),
      done: false
    };
  }
  const base = (route.speed * route.up) / 2;
  if (t < route.up + route.hold) {
    return { distance: base + route.speed * (t - route.up), speed: route.speed, done: false };
  }
  const u = t - route.up - route.hold;
  return {
    distance: base + route.speed * route.hold + route.speed * u - (route.speed * u * u) / Math.max(0.0001, 2 * route.down),
    speed: route.speed * (1 - u / Math.max(0.0001, route.down)),
    done: false
  };
}

function getTargetVisitorCount() {
  const owned = getGalleryCount();
  const synergy = getShowcaseSynergy();
  if (owned >= 3 || synergy.bonusPct > 0) return 4;
  if (owned >= 1) return 3;
  return 2;
}

function computePedestalCenters(width, marginX) {
  const usableW = Math.max(40, width - marginX * 2);
  const minX = marginX;
  const maxX = width - marginX;
  return [
    Math.max(minX, Math.min(maxX, width * 0.17)),
    width * 0.5,
    Math.max(minX, Math.min(maxX, width * 0.83))
  ].map((cx) => Math.max(marginX, Math.min(marginX + usableW, cx)));
}

function syncPromenadeVisitors(width) {
  const count = getTargetVisitorCount();
  const cellH = Math.max(92, (promenadeRuntime.height || 118) * 1.12);
  const marginX = Math.max(38, cellH * 0.34);
  const centers = computePedestalCenters(width, marginX);

  if (promenadeRuntime.visitors.length === count && promenadeRuntime.width > 0) {
    const ratio = width / promenadeRuntime.width;
    if (Math.abs(ratio - 1) > 0.02) {
      for (const v of promenadeRuntime.visitors) {
        v.x = Math.max(marginX, Math.min(width - marginX, v.x * ratio));
        v.target = Math.max(marginX, Math.min(width - marginX, v.target * ratio));
        v.route = null;
      }
    }
    return;
  }

  promenadeRuntime.visitors = Array.from({ length: count }, (_, i) => {
    const anchor = i % 3;
    const nextAnchor = (anchor + 1) % 3;
    const spread = VISITOR_SPREAD_OFFSETS[i % VISITOR_SPREAD_OFFSETS.length];
    const clampX = (raw) => Math.max(marginX, Math.min(width - marginX, raw));
    return {
      profile: VISITOR_PROFILES[i % VISITOR_PROFILES.length],
      index: i,
      x: clampX(centers[anchor] + spread * 0.5),
      target: clampX(centers[nextAnchor] + spread),
      anchor,
      wait: i % 2 ? 1.1 : 0,
      photo: false,
      walkDistance: 0,
      facing: nextAnchor >= anchor ? 1 : -1,
      gaitPhase: 2,
      speed: 0,
      settle: 0,
      laneOffset: VISITOR_LANE_OFFSETS[i % VISITOR_LANE_OFFSETS.length],
      route: null
    };
  });
}

function drawPromenadeFloor(ctx, w, h) {
  const floorGrad = ctx.createLinearGradient(0, 0, 0, h);
  floorGrad.addColorStop(0, '#2a1b11');
  floorGrad.addColorStop(0.62, '#1d120a');
  floorGrad.addColorStop(1, '#120b06');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle brass dado rail & parquet floor lines
  const dadoY = Math.round(h * 0.58);
  ctx.fillStyle = 'rgba(224, 179, 84, 0.16)';
  ctx.fillRect(0, dadoY, w, 1);

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i <= 3; i++) {
    const y = dadoY + ((h - dadoY) * i) / 4;
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  // Warm overhead spotlights beneath the 3 showcase pedestals
  const centers = [w * 0.17, w * 0.5, w * 0.83];
  const spotY = Math.round(h * 0.84);
  for (let i = 0; i < 3; i++) {
    const hasFeatured = !!(gameState.curatedShowcase && gameState.curatedShowcase[i]);
    const rx = Math.max(44, w * 0.13);
    ctx.save();
    ctx.translate(centers[i], spotY);
    ctx.scale(1, 0.28);
    const sg = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
    sg.addColorStop(0, hasFeatured ? 'rgba(253, 230, 138, 0.22)' : 'rgba(224, 179, 84, 0.08)');
    sg.addColorStop(1, 'rgba(224, 179, 84, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPromenadeFlash(ctx, fx, fy, intensity) {
  ctx.save();
  ctx.translate(fx, fy);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = intensity;
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
  g.addColorStop(0, 'rgba(255, 255, 245, 0.96)');
  g.addColorStop(0.45, 'rgba(253, 230, 138, 0.52)');
  g.addColorStop(1, 'rgba(253, 230, 138, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(14, 0);
  ctx.moveTo(0, -14);
  ctx.lineTo(0, 14);
  ctx.stroke();
  ctx.restore();
}

function stepAndDrawPromenade(now) {
  promenadeRuntime.rafId = null;
  const canvas = promenadeRuntime.canvas;
  const modal = document.getElementById('modal-gallery');
  if (!canvas || !canvas.isConnected || !modal?.classList.contains('active')) {
    return;
  }

  try {
    const w = Math.max(120, canvas.clientWidth || promenadeRuntime.width || 600);
    const h = Math.max(80, canvas.clientHeight || promenadeRuntime.height || 118);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = promenadeRuntime.ctx;
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    syncPromenadeVisitors(w);
    promenadeRuntime.width = w;
    promenadeRuntime.height = h;

    const paused = document.hidden || document.body.classList.contains('ad-locked');
    const dt = !paused && promenadeRuntime.lastTs ? Math.min(0.06, (now - promenadeRuntime.lastTs) / 1000) : 0;
    promenadeRuntime.lastTs = now;

    drawPromenadeFloor(ctx, w, h);

    const cellH = h * 1.12;
    const marginX = Math.max(38, cellH * 0.34);
    const centers = computePedestalCenters(w, marginX);
    const boosted = !!(gameState.curatedShowcase && gameState.curatedShowcase.length > 0);
    const hasAnyRelic = getGalleryCount() > 0;

    for (const v of promenadeRuntime.visitors) {
      v.x = Math.max(marginX, Math.min(w - marginX, v.x));
      v.target = Math.max(marginX, Math.min(w - marginX, v.target));
      if (v.route && (v.route.target !== v.target || Math.abs(v.route.lastX - v.x) > 0.05)) {
        v.route = null;
      }

      let moved = 0;
      if (v.wait > 0) {
        v.wait = Math.max(0, v.wait - dt);
        v.settle = Math.max(0, (v.settle || 0) - dt);
        v.route = null;
        v.speed = 0;
      } else if (Math.abs(v.target - v.x) < 0.5 && !v.route) {
        v.x = v.target;
        v.wait = 2.4 + v.index * 0.35;
        v.route = null;
        v.speed = 0;
        const at = centers.reduce((best, cx, j) => (Math.abs(cx - v.x) < Math.abs(centers[best] - v.x) ? j : best), 0);
        v.anchor = at;
        v.photo = !!(hasAnyRelic && (gameState.curatedShowcase?.[at] || Math.random() < 0.65));
        const nextAt = (at + 1 + Math.floor(Math.random() * 2)) % centers.length;
        const spread = VISITOR_SPREAD_OFFSETS[v.index % VISITOR_SPREAD_OFFSETS.length];
        v.target = Math.max(marginX, Math.min(w - marginX, centers[nextAt] + spread));
      } else {
        v.photo = false;
        v.facing = Math.sign(v.target - v.x) || 1;
        if (!v.route) v.route = createVisitorRoute(v, cellH, boosted);
        if (v.route) {
          v.route.elapsed += dt;
          const travel = sampleVisitorRoute(v.route, v.route.elapsed);
          const nextX = v.route.origin + v.route.direction * travel.distance;
          moved = Math.abs(nextX - v.x);
          v.x = nextX;
          v.walkDistance += moved;
          v.speed = travel.speed;
          v.gaitPhase = (v.route.startPhase + (travel.distance / Math.max(1, v.route.distance)) * v.route.frames) % 8;
          v.route.lastX = v.x;
          if (travel.done) {
            v.gaitPhase = Math.round(v.gaitPhase);
            v.settle = 0.12;
            v.route = null;
          }
        }
      }
      v._moved = moved > 0;
    }

    // Paint back-to-front by vertical lane depth
    const sorted = [...promenadeRuntime.visitors].sort((a, b) => a.laneOffset - b.laneOffset);
    for (const v of sorted) {
      const walking = !!v._moved;
      const settling = v.settle > 0;
      const photo = !!(v.photo && v.wait > 0 && !settling);
      const assetKey = walking || settling ? v.profile.walkId : v.profile.id;
      const frame = walking || settling
        ? Math.floor(v.gaitPhase) % 8
        : photo
          ? v.wait > 1.8 ? 6 : 7
          : v.wait > 1.2 ? 4 : 5;

      const footY = Math.round(h * 0.86 + v.laneOffset);
      const scale = assetKey === v.profile.id ? getVisitorIdleScale(v.profile) : 1;
      const drawH = cellH * scale;
      const drawW = drawH * (128 / 192);
      const bounds = getVisitorBounds(assetKey, frame);
      const drawY = footY - drawH * bounds.foot;

      // Grounded contact shadow directly beneath visitor's shoes
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(v.x, footY, drawW * 0.2, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const img = getLoadedImage(getAssetUrlByKey(assetKey));
      if (img && img.naturalWidth > 0) {
        const sw = img.naturalWidth / VISITOR_ATLAS_COLS;
        const sh = img.naturalHeight / VISITOR_ATLAS_ROWS;
        const sx = (frame % VISITOR_ATLAS_COLS) * sw;
        const sy = Math.floor(frame / VISITOR_ATLAS_COLS) * sh;
        ctx.save();
        ctx.translate(v.x, drawY);
        ctx.scale(v.facing, 1);
        ctx.drawImage(img, sx, sy, sw, sh, -drawW * 0.5, 0, drawW, drawH);
        ctx.restore();
      }

      if (photo && v.wait < 1.82 && v.wait > 1.56) {
        const flashAlpha = Math.sin(((v.wait - 1.56) / 0.26) * Math.PI);
        if (flashAlpha > 0.05) {
          drawPromenadeFlash(ctx, v.x + v.facing * drawH * 0.14, footY - drawH * 0.56, flashAlpha);
        }
      }
    }
  } finally {
    if (canvas.isConnected && modal?.classList.contains('active')) {
      promenadeRuntime.rafId = requestAnimationFrame(stepAndDrawPromenade);
    }
  }
}

export function mountGalleryPromenade(canvasEl) {
  if (!canvasEl) return;
  promenadeRuntime.canvas = canvasEl;
  promenadeRuntime.ctx = canvasEl.getContext('2d');
  promenadeRuntime.lastTs = 0;

  if (!promenadeRuntime.preloadStarted) {
    promenadeRuntime.preloadStarted = true;
    void preloadGalleryVisitorSprites();
  }
  if (!promenadeRuntime.rafId) {
    promenadeRuntime.rafId = requestAnimationFrame(stepAndDrawPromenade);
  }
}

export function stopGalleryPromenade() {
  if (promenadeRuntime.rafId) {
    cancelAnimationFrame(promenadeRuntime.rafId);
    promenadeRuntime.rafId = null;
  }
  promenadeRuntime.canvas = null;
  promenadeRuntime.ctx = null;
  promenadeRuntime.lastTs = 0;
}

export function getGalleryPromenadeDebugState() {
  return {
    active: !!(promenadeRuntime.activeDirect || (promenadeRuntime.rafId && promenadeRuntime.canvas && promenadeRuntime.canvas.isConnected)),
    visitorCount: promenadeRuntime.visitors.length,
    loadedCount: countLoadedVisitorAssets(),
    totalWalkDistance: promenadeRuntime.visitors.reduce((acc, v) => acc + (v.walkDistance || 0), 0),
    visitors: promenadeRuntime.visitors.map((v) => ({
      id: v.profile.key,
      x: Math.round(v.x * 10) / 10,
      target: Math.round(v.target * 10) / 10,
      wait: Math.round(v.wait * 100) / 100,
      gaitPhase: Math.round(v.gaitPhase * 100) / 100,
      walkDistance: Math.round((v.walkDistance || 0) * 10) / 10
    }))
  };
}

export function setGalleryPromenadeActive(flag) {
  promenadeRuntime.activeDirect = !!flag;
  if (flag && !promenadeRuntime.preloadStarted) {
    promenadeRuntime.preloadStarted = true;
    void preloadGalleryVisitorSprites();
  }
}

export function drawGalleryPromenadeRect(ctx, rx, ry, w, h, dt) {
  if (!ctx || w <= 0 || h <= 0) return;
  setGalleryPromenadeActive(true);
  ctx.save();
  ctx.beginPath();
  ctx.rect(rx, ry, w, h);
  ctx.clip();
  ctx.translate(rx, ry);

  syncPromenadeVisitors(w);
  drawPromenadeFloor(ctx, w, h);

  const cellH = h * 1.12;
  const marginX = Math.max(38, cellH * 0.34);
  const centers = computePedestalCenters(w, marginX);
  const boosted = !!(gameState.curatedShowcase && gameState.curatedShowcase.length > 0);
  const hasAnyRelic = getGalleryCount() > 0;
  const stepDt = Math.min(0.06, Math.max(0, dt || 0));

  for (const v of promenadeRuntime.visitors) {
    v.x = Math.max(marginX, Math.min(w - marginX, v.x));
    v.target = Math.max(marginX, Math.min(w - marginX, v.target));
    if (v.route && (v.route.target !== v.target || Math.abs(v.route.lastX - v.x) > 0.05)) {
      v.route = null;
    }

    let moved = 0;
    if (v.wait > 0) {
      v.wait = Math.max(0, v.wait - stepDt);
      v.settle = Math.max(0, (v.settle || 0) - stepDt);
      v.route = null;
      v.speed = 0;
    } else if (Math.abs(v.target - v.x) < 0.5 && !v.route) {
      v.x = v.target;
      v.wait = 2.4 + v.index * 0.35;
      v.route = null;
      v.speed = 0;
      const at = centers.reduce((best, cx, j) => (Math.abs(cx - v.x) < Math.abs(centers[best] - v.x) ? j : best), 0);
      v.anchor = at;
      v.photo = !!(hasAnyRelic && (gameState.curatedShowcase?.[at] || Math.random() < 0.65));
      const nextAt = (at + 1 + Math.floor(Math.random() * 2)) % centers.length;
      const spread = VISITOR_SPREAD_OFFSETS[v.index % VISITOR_SPREAD_OFFSETS.length];
      v.target = Math.max(marginX, Math.min(w - marginX, centers[nextAt] + spread));
    } else {
      v.photo = false;
      v.facing = Math.sign(v.target - v.x) || 1;
      if (!v.route) v.route = createVisitorRoute(v, cellH, boosted);
      if (v.route) {
        v.route.elapsed += stepDt;
        const travel = sampleVisitorRoute(v.route, v.route.elapsed);
        const nextX = v.route.origin + v.route.direction * travel.distance;
        moved = Math.abs(nextX - v.x);
        v.x = nextX;
        v.walkDistance += moved;
        v.speed = travel.speed;
        v.gaitPhase = (v.route.startPhase + (travel.distance / Math.max(1, v.route.distance)) * v.route.frames) % 8;
        v.route.lastX = v.x;
        if (travel.done) {
          v.gaitPhase = Math.round(v.gaitPhase);
          v.settle = 0.12;
          v.route = null;
        }
      }
    }
    v._moved = moved > 0;
  }

  const sorted = [...promenadeRuntime.visitors].sort((a, b) => a.laneOffset - b.laneOffset);
  for (const v of sorted) {
    const walking = !!v._moved;
    const settling = v.settle > 0;
    const photo = !!(v.photo && v.wait > 0 && !settling);
    const assetKey = walking || settling ? v.profile.walkId : v.profile.id;
    const frame = walking || settling
      ? Math.floor(v.gaitPhase) % 8
      : photo
        ? v.wait > 1.8 ? 6 : 7
        : v.wait > 1.2 ? 4 : 5;

    const footY = Math.round(h * 0.86 + v.laneOffset);
    const scale = assetKey === v.profile.id ? getVisitorIdleScale(v.profile) : 1;
    const drawH = cellH * scale;
    const drawW = drawH * (128 / 192);
    const bounds = getVisitorBounds(assetKey, frame);
    const drawY = footY - drawH * bounds.foot;

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(v.x, footY, drawW * 0.2, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const img = getLoadedImage(getAssetUrlByKey(assetKey));
    if (img && img.naturalWidth > 0) {
      const sw = img.naturalWidth / VISITOR_ATLAS_COLS;
      const sh = img.naturalHeight / VISITOR_ATLAS_ROWS;
      const sx = (frame % VISITOR_ATLAS_COLS) * sw;
      const sy = Math.floor(frame / VISITOR_ATLAS_COLS) * sh;
      ctx.save();
      ctx.translate(v.x, drawY);
      ctx.scale(v.facing, 1);
      ctx.drawImage(img, sx, sy, sw, sh, -drawW * 0.5, 0, drawW, drawH);
      ctx.restore();
    }

    if (photo && v.wait < 1.82 && v.wait > 1.56) {
      const flashAlpha = Math.sin(((v.wait - 1.56) / 0.26) * Math.PI);
      if (flashAlpha > 0.05) {
        drawPromenadeFlash(ctx, v.x + v.facing * drawH * 0.14, footY - drawH * 0.56, flashAlpha);
      }
    }
  }
  ctx.restore();
}
