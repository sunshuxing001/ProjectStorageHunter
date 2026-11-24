// Three.js 3D Bright Sunlit Antique Shop Counter Scene + Pure Canvas 2D Deal Desk & Sale Receipt HUD
import { CATALOG_V2 } from './catalog_data.js';
import { getAssetUrlByKey, getRelicImageUrl, getLoadedImage, loadImage, isRelicSidewaysFlatlay } from './assets.js';
import { t, pickText } from './i18n.js';
import { audioEngine } from './audio.js';
import { crazyBridge } from './sdk.js';
import { gameState, getUnlockStage, getTotalGalleryRoyaltyPerRound } from './state.js';
import { Particle3DSystem } from './engine_3d.js';
import {
  FONT_DISPLAY,
  FONT_SANS,
  drawWoodPanel,
  drawParchmentCard,
  drawIcon,
  drawPortraitBadge,
  wrapLines,
  roundRectPath
} from './ui_renderer.js';
import {
  act3State,
  BUYER_PROFILES,
  initAct3Logic,
  selectCounterBuyer,
  playBargainingChip,
  submitCounterAsk,
  requestCuratorAdBoost,
  requestBuyerRescueAd,
  requestFraudWaiverAd,
  finalizeCounterSale,
  finalizeCounterEnshrine,
  proceedAfterCounterRecap,
  getNextRecapGoal
} from './logic_act3.js';

const GRADE_COLORS = { S: '#ca8a04', A: '#15803d', B: '#2563eb', C: '#6b7280', D: '#57534e' };
const MOOD_COLORS = {
  cold: { bg: '#57534e', text: '#f5ead7', bar: '#9ca3af', pct: 0.28 },
  curious: { bg: '#b45309', text: '#fef3c7', bar: '#f59e0b', pct: 0.55 },
  eager: { bg: '#15803d', text: '#dcfce7', bar: '#22c55e', pct: 0.82 },
  maxed: { bg: '#ca8a04', text: '#fef9c3', bar: '#fde047', pct: 1.0 },
  walked: { bg: '#991b1b', text: '#fee2e2', bar: '#ef4444', pct: 0.0 }
};

export class SceneAct3 {
  constructor(engine) {
    this.engine = engine;
    const THREE = window.THREE;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x261a11);

    this.particles = new Particle3DSystem(this.scene);
    this.meshesReady = false;

    this.backdropMesh = null;
    this.turntableGroup = null;
    this.relicPlane = null;
    this.auraRing = null;
    this.auraHalo = null;
    this.buyerGroup = null;
    this.buyerPortraitMesh = null;
    this.buyerFrameMat = null;
    this.bellMesh = null;
    this.sunDust = [];

    this._lastRelicKey = null;
    this._lastBuyerId = null;
    this._buyerPortraitCache = new Map();
    this._turntableSpin = 0;
    this._spinBoost = 0;
    this._walkTilt = 0;
    this._time = 0;
  }

  _createSoftAuraTexture() {
    const THREE = window.THREE;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0.0, 'rgba(255, 226, 138, 0.55)');
    grad.addColorStop(0.38, 'rgba(245, 194, 78, 0.28)');
    grad.addColorStop(0.72, 'rgba(218, 152, 42, 0.08)');
    grad.addColorStop(1.0, 'rgba(218, 152, 42, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _getFramedBuyerTexture(buyerId) {
    const THREE = window.THREE;
    const cached = this._buyerPortraitCache.get(buyerId);
    const url = getAssetUrlByKey(`buyer_${buyerId}`);
    const loadedImg = getLoadedImage(url);
    if (cached && (!loadedImg || cached.hasImg)) {
      return cached.tex;
    }

    const cvs = cached ? cached.cvs : document.createElement('canvas');
    cvs.width = 512;
    cvs.height = 620;
    const ctx = cvs.getContext('2d');

    // Rich warm parlor velvet portrait backdrop (eliminates blocky dark alpha edges)
    const bg = ctx.createRadialGradient(256, 225, 36, 256, 300, 420);
    bg.addColorStop(0, '#5a3a24');
    bg.addColorStop(0.52, '#341e12');
    bg.addColorStop(1, '#190e08');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 620);

    // Subtle warm parlor wall sheen
    const glow = ctx.createRadialGradient(256, 195, 18, 256, 195, 210);
    glow.addColorStop(0, 'rgba(255, 219, 150, 0.24)');
    glow.addColorStop(1, 'rgba(255, 219, 150, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 620);

    let hasImg = false;
    if (loadedImg && loadedImg.naturalWidth > 0) {
      hasImg = true;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const iw = loadedImg.naturalWidth;
      const ih = loadedImg.naturalHeight;
      const sc = Math.max(512 / iw, 620 / ih);
      const dw = iw * sc;
      const dh = ih * sc;
      ctx.drawImage(loadedImg, (512 - dw) * 0.5, (620 - dh) * 0.42, dw, dh);
      ctx.restore();
    }

    // Soft museum portrait vignette so edges nestle seamlessly into the brass mat
    const vig = ctx.createRadialGradient(256, 285, 155, 256, 310, 395);
    vig.addColorStop(0, 'rgba(20, 11, 6, 0)');
    vig.addColorStop(0.76, 'rgba(20, 11, 6, 0.18)');
    vig.addColorStop(1, 'rgba(14, 8, 4, 0.62)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, 512, 620);

    const tex = cached ? cached.tex : new THREE.CanvasTexture(cvs);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, this.engine.renderer.capabilities.getMaxAnisotropy?.() || 1);
    tex.needsUpdate = true;

    this._buyerPortraitCache.set(buyerId, { cvs, tex, hasImg });
    if (!hasImg && url) {
      loadImage(url).then((img) => {
        if (img && img.naturalWidth > 0) {
          this._buyerPortraitCache.delete(buyerId);
          if (this._lastBuyerId === buyerId && this.buyerPortraitMesh) {
            this.buyerPortraitMesh.material.map = this._getFramedBuyerTexture(buyerId);
            this.buyerPortraitMesh.material.needsUpdate = true;
          }
        }
      });
    }
    return tex;
  }

  _buildEnvironment() {
    if (this.meshesReady) return;
    this.meshesReady = true;
    const THREE = window.THREE;
    const { woodTex, velvetTex } = this.engine.procedural;

    // 1. Warm Sunlit Parlor Lighting (bright, inviting, high clarity)
    const hemi = new THREE.HemisphereLight(0xfff7e6, 0x4e321e, 1.3);
    this.scene.add(hemi);

    const sunDir = new THREE.DirectionalLight(0xffe9bf, 2.2);
    sunDir.position.set(2.8, 5.2, 4.0);
    sunDir.castShadow = true;
    sunDir.shadow.mapSize.width = 1024;
    sunDir.shadow.mapSize.height = 1024;
    sunDir.shadow.camera.near = 0.5;
    sunDir.shadow.camera.far = 16;
    sunDir.shadow.camera.left = -4.2;
    sunDir.shadow.camera.right = 4.2;
    sunDir.shadow.camera.top = 3.8;
    sunDir.shadow.camera.bottom = -2.2;
    sunDir.shadow.bias = -0.0005;
    this.scene.add(sunDir);

    const warmFill = new THREE.PointLight(0xffd794, 1.35, 14);
    warmFill.position.set(-2.4, 2.2, 2.6);
    this.scene.add(warmFill);

    // Warm Relic Display SpotLight over the turntable
    const relicSpot = new THREE.SpotLight(0xfff2cc, 32, 12, 0.52, 0.55, 1.2);
    relicSpot.position.set(-0.95, 3.45, 1.75);
    relicSpot.target.position.set(-0.68, 0.35, 0.36);
    relicSpot.castShadow = true;
    relicSpot.shadow.mapSize.width = 512;
    relicSpot.shadow.mapSize.height = 512;
    this.scene.add(relicSpot);
    this.scene.add(relicSpot.target);

    // 2. Warm Sunlit Antique Shop Backdrop Plane (full clarity, NO dark veil)
    const bgTex = this.engine.getTexture(getAssetUrlByKey('scene_counter'), true);
    this.backdropMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 6.4),
      new THREE.MeshBasicMaterial({ map: bgTex, color: 0xffffff })
    );
    this.backdropMesh.position.set(0, 1.48, -2.65);
    this.scene.add(this.backdropMesh);

    // 3. Foreground 3D Carved Mahogany Counter + Brass Front Trim
    const counterWoodTex = woodTex.clone();
    counterWoodTex.repeat.set(3.2, 1.4);
    counterWoodTex.needsUpdate = true;

    const mahoganyMat = new THREE.MeshStandardMaterial({
      map: counterWoodTex,
      color: 0xd9a882,
      roughness: 0.36,
      metalness: 0.08
    });
    const darkMahoganyMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      color: 0x9c6d4a,
      roughness: 0.44,
      metalness: 0.08
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xe6bc5e,
      roughness: 0.24,
      metalness: 0.88
    });

    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.22, 2.15), mahoganyMat);
    counterTop.position.set(0, -0.11, 0.3);
    counterTop.receiveShadow = true;
    this.scene.add(counterTop);

    const counterBody = new THREE.Mesh(new THREE.BoxGeometry(6.64, 1.5, 1.96), darkMahoganyMat);
    counterBody.position.set(0, -0.96, 0.28);
    counterBody.receiveShadow = true;
    this.scene.add(counterBody);

    // Brass front edge trim & recessed molding rail
    const frontBrassTrim = new THREE.Mesh(new THREE.BoxGeometry(6.94, 0.055, 0.065), brassMat);
    frontBrassTrim.position.set(0, -0.025, 1.38);
    this.scene.add(frontBrassTrim);

    const lowerBrassRail = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.036, 0.05), brassMat);
    lowerBrassRail.position.set(0, -0.25, 1.28);
    this.scene.add(lowerBrassRail);

    // 4. Inlaid 3D Emerald Velvet Appraisal Mat with Brass Bezel
    const matBezel = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.028, 1.46), brassMat);
    matBezel.position.set(-0.08, 0.012, 0.36);
    matBezel.receiveShadow = true;
    this.scene.add(matBezel);

    const velvetMat = new THREE.MeshStandardMaterial({
      map: velvetTex,
      roughness: 0.84,
      metalness: 0.04
    });
    const appraisalMat = new THREE.Mesh(new THREE.PlaneGeometry(2.74, 1.36), velvetMat);
    appraisalMat.rotation.x = -Math.PI / 2;
    appraisalMat.position.set(-0.08, 0.028, 0.36);
    appraisalMat.receiveShadow = true;
    this.scene.add(appraisalMat);

    // 5. 3D Brass Turntable Pedestal + Slowly Rotating Restored Relic Plane
    this.turntableGroup = new THREE.Group();
    this.turntableGroup.position.set(-0.68, 0.03, 0.36);

    const baseTier = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.075, 32), brassMat);
    baseTier.position.y = 0.038;
    baseTier.castShadow = true;
    baseTier.receiveShadow = true;
    this.turntableGroup.add(baseTier);

    const upperRim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.018, 12, 36), brassMat);
    upperRim.rotation.x = Math.PI / 2;
    upperRim.position.y = 0.078;
    this.turntableGroup.add(upperRim);

    const padMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.41, 0.024, 32),
      new THREE.MeshStandardMaterial({ color: 0x164a35, roughness: 0.88, metalness: 0.04 })
    );
    padMesh.position.y = 0.082;
    padMesh.receiveShadow = true;
    this.turntableGroup.add(padMesh);

    // Soft Warm Golden Aura Ring & Diffused Spotlight Glow for A/S Grade
    this.auraRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.51, 0.013, 12, 48),
      new THREE.MeshBasicMaterial({
        color: 0xe6b94c,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    this.auraRing.rotation.x = Math.PI / 2;
    this.auraRing.position.y = 0.046;
    this.auraRing.visible = false;
    this.turntableGroup.add(this.auraRing);

    const softGlowTex = this._createSoftAuraTexture();
    this.auraHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 1.42),
      new THREE.MeshBasicMaterial({
        map: softGlowTex,
        color: 0xffd773,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    this.auraHalo.position.set(0, 0.56, -0.05);
    this.auraHalo.visible = false;
    this.turntableGroup.add(this.auraHalo);

    // Restored 3D Relic Plane
    this.relicPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.94, 0.94),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.34,
        metalness: 0.14,
        transparent: true,
        alphaTest: 0.04,
        side: THREE.DoubleSide
      })
    );
    this.relicPlane.position.y = 0.56;
    this.relicPlane.castShadow = true;
    this.turntableGroup.add(this.relicPlane);

    this.scene.add(this.turntableGroup);

    // 6. 3D Expressive Buyer Standee behind Counter (brass-trimmed 3D portrait frame)
    this.buyerGroup = new THREE.Group();
    this.buyerGroup.position.set(0.62, 0.72, -0.78);

    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 1.46, 0.075),
      new THREE.MeshStandardMaterial({ map: woodTex, color: 0x704222, roughness: 0.42, metalness: 0.14 })
    );
    backing.castShadow = true;
    backing.receiveShadow = true;
    this.buyerGroup.add(backing);

    this.buyerFrameMat = brassMat.clone();
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.068, 0.10), this.buyerFrameMat);
    frameTop.position.set(0, 0.72, 0.015);
    const frameBot = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.068, 0.10), this.buyerFrameMat);
    frameBot.position.set(0, -0.72, 0.015);
    const frameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.068, 1.48, 0.10), this.buyerFrameMat);
    frameLeft.position.set(-0.61, 0, 0.015);
    const frameRight = new THREE.Mesh(new THREE.BoxGeometry(0.068, 1.48, 0.10), this.buyerFrameMat);
    frameRight.position.set(0.61, 0, 0.015);
    this.buyerGroup.add(frameTop, frameBot, frameLeft, frameRight);

    // Cream archival inner mat
    const innerMat = new THREE.Mesh(
      new THREE.PlaneGeometry(1.13, 1.36),
      new THREE.MeshStandardMaterial({ color: 0xf7ecd1, roughness: 0.78, metalness: 0.02 })
    );
    innerMat.position.set(0, 0, 0.042);
    this.buyerGroup.add(innerMat);

    // Buyer Portrait Plane
    this.buyerPortraitMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 1.28),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.5,
        metalness: 0.04
      })
    );
    this.buyerPortraitMesh.position.set(0, 0, 0.048);
    this.buyerGroup.add(this.buyerPortraitMesh);

    this.scene.add(this.buyerGroup);

    // 7. Tactile Countertop Accent Prop: Vintage Brass Service Bell (far right)
    const bellGroup = new THREE.Group();
    const bellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.04, 24), darkMahoganyMat);
    bellBase.position.y = 0.02;
    const bellDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      brassMat
    );
    bellDome.position.y = 0.035;
    bellDome.castShadow = true;
    const bellBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.045, 14), brassMat);
    bellBtn.position.y = 0.185;
    bellGroup.add(bellBase, bellDome, bellBtn);
    bellGroup.position.set(1.88, 0.0, 0.56);
    this.bellMesh = bellDome;
    this.scene.add(bellGroup);

    // 8. Warm Sunbeam Floating Dust Motes
    const moteGeo = new THREE.SphereGeometry(0.016, 6, 6);
    const moteMat = new THREE.MeshBasicMaterial({
      color: 0xfff0c2,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(moteGeo, moteMat);
      const bx = (Math.random() - 0.5) * 4.8;
      const by = 0.25 + Math.random() * 2.1;
      const bz = -1.2 + Math.random() * 2.2;
      m.position.set(bx, by, bz);
      this.scene.add(m);
      this.sunDust.push({
        mesh: m,
        bx,
        by,
        bz,
        phase: Math.random() * Math.PI * 2,
        speed: 0.45 + Math.random() * 0.65
      });
    }
  }

  _syncDynamicTextures() {
    const ep = gameState.episode;
    if (!ep) return;

    if (this._lastRelicKey !== ep.relicKey && this.relicPlane) {
      this._lastRelicKey = ep.relicKey;
      const tex = this.engine.getTexture(getRelicImageUrl(ep.relicKey), true);
      this.relicPlane.material.map = tex;
      this.relicPlane.material.needsUpdate = true;
      // Rotate upright if sideways flatlay (Three.js +Z is counter-clockwise = Canvas -PI/2)
      this.relicPlane.rotation.z = isRelicSidewaysFlatlay(ep.relicKey) ? Math.PI / 2 : 0;
    }

    const buyerId = ep.counter?.selectedBuyer;
    if (buyerId && this.buyerPortraitMesh) {
      const cached = this._buyerPortraitCache.get(buyerId);
      const needsRefresh = this._lastBuyerId !== buyerId || !cached || !cached.hasImg;
      if (needsRefresh) {
        this._lastBuyerId = buyerId;
        const bTex = this._getFramedBuyerTexture(buyerId);
        this.buyerPortraitMesh.material.map = bTex;
        this.buyerPortraitMesh.material.needsUpdate = true;
      }
    }
  }

  async enter() {
    this._buildEnvironment();
    this.engine.setScene(this.scene);
    this.engine.setCameraBase([0, 1.32, 4.25], [0, 0.36, -0.35], 40, 0.055);
    this.particles.clear();
    this._lastRelicKey = null;
    this._lastBuyerId = null;
    this._turntableSpin = 0;
    this._spinBoost = 0;
    this._walkTilt = 0;
    initAct3Logic();
    this._syncDynamicTextures();
  }

  leave() {
    this.particles.clear();
  }

  spawnCashFountain() {
    if (!this.meshesReady) return;
    this.particles.spawnCashFountain({ x: -0.08, y: 0.18, z: 0.42 }, 26, this.engine.procedural);
    this.particles.spawnSparkles({ x: -0.68, y: 0.56, z: 0.36 }, 12, 0.55, this.engine.procedural);
    this.engine.addShake(0.18);
  }

  handlePointerDown(cx, cy) {
    if (!this.meshesReady) return;
    const targets = [this.relicPlane, this.bellMesh].filter(Boolean);
    const hits = this.engine.raycastPoint(cx, cy, targets);
    if (!hits.length) return;
    audioEngine.init();
    if (hits[0].object === this.relicPlane) {
      this._spinBoost = 3.2;
      this.particles.spawnSparkles({ x: -0.68, y: 0.58, z: 0.36 }, 6, 0.38, this.engine.procedural);
      audioEngine.playTone(760, 0.07, 'sine', 0.07);
    } else if (hits[0].object === this.bellMesh) {
      audioEngine.playTone(1380, 0.16, 'sine', 0.09);
      this.particles.spawnSparkles({ x: 1.88, y: 0.22, z: 0.56 }, 4, 0.18, this.engine.procedural);
    }
  }

  handlePointerMove() {}

  handlePointerUp() {}

  update(dt, now, paused = false) {
    if (!this.meshesReady) return;
    const stepDt = paused ? 0 : Math.min(0.05, dt);
    this._time += stepDt;

    if (act3State.reactionTimer > 0) {
      act3State.reactionTimer = Math.max(0, act3State.reactionTimer - stepDt);
      if (act3State.reactionTimer <= 0) {
        act3State.reaction = 'idle';
      }
    }
    if (act3State.offerPopTimer > 0) {
      act3State.offerPopTimer = Math.max(0, act3State.offerPopTimer - stepDt);
    }
    if (act3State.saleAnimTimer > 0) {
      act3State.saleAnimTimer = Math.max(0, act3State.saleAnimTimer - stepDt);
    }

    this._syncDynamicTextures();

    const ep = gameState.episode;
    const c = ep?.counter;
    const buyer = c?.buyers?.[c.selectedBuyer];

    // 1. Turntable & Restored Relic slow rotation + A/S golden aura
    if (this.turntableGroup) {
      this._spinBoost = Math.max(0, this._spinBoost - stepDt * 4.5);
      this._turntableSpin += stepDt * (0.48 + this._spinBoost);
      this.turntableGroup.rotation.y = this._turntableSpin;

      const grade = ep?.workshop?.grade || 'D';
      const hasAura = grade === 'S' || grade === 'A';
      if (this.auraRing) {
        this.auraRing.visible = hasAura;
        if (hasAura) {
          const pulse = 0.5 + 0.5 * Math.sin(this._time * 3.0);
          this.auraRing.material.opacity = grade === 'S' ? 0.36 + pulse * 0.2 : 0.24 + pulse * 0.14;
          const sc = 1 + pulse * 0.03;
          this.auraRing.scale.set(sc, sc, 1);
        }
      }
      if (this.auraHalo) {
        this.auraHalo.visible = hasAura;
        if (hasAura) {
          this.auraHalo.material.opacity =
            grade === 'S'
              ? 0.22 + 0.08 * Math.sin(this._time * 2.4)
              : 0.13 + 0.05 * Math.sin(this._time * 2.4);
        }
      }
    }

    // 2. Expressive Buyer Standee (breathing bob, happy hop, tense recoil/shake, walked dim/tilt)
    if (this.buyerGroup && this.buyerPortraitMesh) {
      const isPortrait = this.engine.width < this.engine.height * 0.95;
      const baseX = isPortrait ? 0.50 : 0.62;
      const baseY = isPortrait ? 0.44 : 0.72;
      const baseZ = -0.78;
      const baseScale = isPortrait ? 0.84 : 1.0;
      const isWalked = !!buyer?.walked;
      const targetTilt = isWalked ? -0.14 : 0;
      this._walkTilt += (targetTilt - this._walkTilt) * Math.min(1, stepDt * 7);

      let ox = 0;
      let oy = Math.sin(this._time * 2.05) * (isWalked ? 0.006 : 0.026);
      let rx = 0;
      let rz = this._walkTilt;
      let sc = baseScale;

      if (act3State.reactionTimer > 0) {
        if (act3State.reaction === 'happy') {
          const prog = 1 - act3State.reactionTimer / 0.85;
          const hop = Math.sin(Math.min(1, prog * 1.35) * Math.PI);
          oy += Math.max(0, hop) * 0.22;
          sc = baseScale * (1 + Math.max(0, hop) * 0.06);
        } else if (act3State.reaction === 'tense') {
          const decay = act3State.reactionTimer / 0.72;
          ox += Math.sin(this._time * 52) * 0.085 * decay;
          rx = -0.1 * decay;
          rz += Math.cos(this._time * 42) * 0.045 * decay;
        }
      }

      if (isWalked) {
        oy -= 0.08;
      }

      this.buyerGroup.position.set(baseX + ox, baseY + oy, baseZ);
      this.buyerGroup.rotation.set(rx, -0.12, rz);
      this.buyerGroup.scale.setScalar(sc);

      const targetTint = isWalked ? 0x6e665f : 0xffffff;
      this.buyerPortraitMesh.material.color.setHex(targetTint);
      if (this.buyerFrameMat) {
        this.buyerFrameMat.color.setHex(isWalked ? 0x7d6a49 : 0xe6bc5e);
      }
    }

    // 3. Gently drifting sunlit dust motes
    for (const m of this.sunDust) {
      m.mesh.position.x = m.bx + Math.sin(this._time * m.speed + m.phase) * 0.22;
      m.mesh.position.y = m.by + Math.cos(this._time * m.speed * 0.7 + m.phase) * 0.14;
    }

    this.particles.update(stepDt, this.engine.camera);
  }

  renderUI(ui, ctx, w, h, dt) {
    const ep = gameState.episode;
    if (!ep || !ep.counter) return;
    const c = ep.counter;
    const relic = CATALOG_V2.relics[ep.relicKey];
    const buyer = c.buyers[c.selectedBuyer];
    const stage = getUnlockStage();
    const portrait = w < h * 0.95;
    const shortH = h < 450;
    const compact = w < 640 || h < 500;
    const padX = compact ? 8 : 16;
    const topStart = compact ? 46 : 56;

    // 1. Settled Sale Receipt Overlay
    if (c.settled) {
      this._renderSettledReceipt(ui, ctx, w, h, ep, c, topStart, compact, portrait, shortH);
      return;
    }

    if (!buyer) return;

    // 2. Top-Left Compact Relic Credential Plaque
    const showMargin = !buyer.walked && (ep.winningCost || 0) > 0;
    const plaqueW = portrait
      ? w - padX * 2
      : Math.min(256, Math.max(198, Math.round(w * 0.23)));
    const plaqueH = portrait
      ? 44
      : shortH
        ? showMargin
          ? 74
          : 54
        : showMargin
          ? 92
          : 68;
    const plaqueX = padX;
    const plaqueY = topStart;

    drawParchmentCard(ctx, plaqueX, plaqueY, plaqueW, plaqueH, {
      radius: 10,
      border: ['S', 'A'].includes(ep.workshop.grade) ? '#ca8a04' : '#9e7037'
    });

    const relicTitle = pickText(relic.titles);
    ui.recordText(relicTitle);
    const gradeSz = portrait ? 26 : shortH ? 28 : 32;
    const gx = plaqueX + plaqueW - gradeSz - 8;
    const gy = plaqueY + (portrait ? 9 : 7);

    ctx.save();
    ctx.fillStyle = '#2a1a0d';
    ctx.font = `900 ${portrait || shortH ? 12 : 14}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(relicTitle, plaqueX + 10, plaqueY + (portrait ? 13 : 19), plaqueW - gradeSz - 24);

    // Grade Seal
    roundRectPath(ctx, gx, gy, gradeSz, gradeSz, 7);
    ctx.fillStyle = GRADE_COLORS[ep.workshop.grade] || '#57534e';
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${portrait ? 14 : 16}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ep.workshop.grade, gx + gradeSz * 0.5, gy + gradeSz * 0.5 + 1);
    ui.recordText(ep.workshop.grade);

    // Genuine / Replica Stamp Tag
    const isGen = ep.workshop.playerStamp === 'genuine';
    const stampTxt = isGen ? t('act2.stamp_real') : t('act2.stamp_fake');
    ui.recordText(stampTxt);
    ctx.font = `800 ${portrait || shortH ? 9 : 10}px ${FONT_SANS}`;
    const tagW = Math.min(portrait ? 96 : plaqueW - gradeSz - 26, ctx.measureText(stampTxt).width + 14);
    const tagY = plaqueY + (portrait ? 24 : shortH ? 31 : 36);
    roundRectPath(ctx, plaqueX + 10, tagY, tagW, portrait ? 15 : 18, 7);
    ctx.fillStyle = isGen ? '#15803d' : '#991b1b';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(stampTxt, plaqueX + 10 + tagW * 0.5, tagY + (portrait ? 8 : 9.5), tagW - 8);

    // Cost & Estimated Margin Pill (inline on portrait to keep top compact, dedicated row on desktop)
    if (showMargin) {
      const estNet = buyer.offer - ep.winningCost;
      const mTxt = t('act3.margin_paid', {
        cost: ep.winningCost.toLocaleString(),
        sign: estNet >= 0 ? '+' : '-',
        net: Math.abs(estNet).toLocaleString()
      });
      ui.recordText(mTxt);
      if (portrait) {
        const mx = plaqueX + 14 + tagW;
        const mw = Math.max(40, gx - mx - 6);
        roundRectPath(ctx, mx, tagY, mw, 15, 6);
        ctx.fillStyle = estNet >= 0 ? 'rgba(21, 128, 61, 0.16)' : 'rgba(185, 28, 28, 0.16)';
        ctx.fill();
        ctx.fillStyle = estNet >= 0 ? '#14532d' : '#991b1b';
        ctx.font = `800 9px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(mTxt, mx + 6, tagY + 8, mw - 12);
      } else {
        const my = plaqueY + plaqueH - 18;
        roundRectPath(ctx, plaqueX + 8, my - 2, plaqueW - 16, 17, 6);
        ctx.fillStyle = estNet >= 0 ? 'rgba(21, 128, 61, 0.16)' : 'rgba(185, 28, 28, 0.16)';
        ctx.fill();
        ctx.fillStyle = estNet >= 0 ? '#14532d' : '#991b1b';
        ctx.font = `800 ${shortH ? 9 : 10}px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(mTxt, plaqueX + 14, my + 7, plaqueW - 28);
      }
    }
    ctx.restore();

    // 3. Cream Parchment Buyer Speech Bubble
    const bubbleW = portrait
      ? w - padX * 2
      : Math.min(340, Math.max(226, Math.round(w * 0.29)));
    const bubbleH = portrait
      ? h < 600
        ? 60
        : 76
      : shortH
        ? 82
        : 108;
    const bubbleX = portrait ? padX : w - padX - bubbleW;
    const bubbleY = portrait ? plaqueY + plaqueH + 4 : topStart;

    this._renderBuyerSpeechBubble(ui, ctx, buyer, bubbleX, bubbleY, bubbleW, bubbleH, portrait, shortH);

    // 4. Bottom Walnut Deal Desk + Buyer Queue Strip above it
    this._renderBottomDealDeskAndQueue(ui, ctx, w, h, ep, c, relic, buyer, stage, padX, portrait, shortH, compact);
  }

  _renderBuyerSpeechBubble(ui, ctx, buyer, x, y, w, h, portrait, shortH) {
    const moodInfo = MOOD_COLORS[buyer.mood] || MOOD_COLORS.curious;
    drawParchmentCard(ctx, x, y, w, h, { radius: 12, border: buyer.walked ? '#991b1b' : '#9e7037' });

    const bName = t(`buyer.${buyer.id}.name`);
    const bTag = t(`buyer.${buyer.id}.tag`);
    const bMood = t(`act3.mood_${buyer.mood}`);
    const bQuote = t(`buyer.${buyer.id}.line_${buyer.mood}`);
    ui.recordText(bName);
    ui.recordText(bTag);
    ui.recordText(bMood);
    ui.recordText(bQuote);

    ctx.save();
    // Row 1: Buyer Name + Mood Pill
    ctx.font = `800 ${portrait || shortH ? 9 : 10}px ${FONT_SANS}`;
    const moodW = Math.min(104, ctx.measureText(bMood).width + 16);
    const moodX = x + w - moodW - 9;
    const moodY = y + 7;
    roundRectPath(ctx, moodX, moodY, moodW, 17, 8);
    ctx.fillStyle = moodInfo.bg;
    ctx.fill();
    ctx.fillStyle = moodInfo.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bMood, moodX + moodW * 0.5, moodY + 9, moodW - 8);

    ctx.fillStyle = '#2a1a0d';
    ctx.font = `900 ${portrait || shortH ? 12 : 14}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(bName, x + 11, y + 15, w - moodW - 28);

    // Row 2: Tag (skip tight line on ultra-short portrait)
    const showTagLine = !portrait || h >= 76;
    if (showTagLine) {
      ctx.fillStyle = '#7c5833';
      ctx.font = `700 ${shortH ? 9 : 10}px ${FONT_SANS}`;
      ctx.fillText(bTag, x + 11, y + (shortH ? 28 : 31), w - 22);
    }

    // Row 3: Quote (1 clean line on ultra-compact portrait, 2 lines otherwise)
    const quoteTop = showTagLine ? (shortH ? 41 : 47) : 32;
    ctx.fillStyle = '#3b2412';
    ctx.font = `italic 600 ${portrait || shortH ? 10 : 11}px ${FONT_SANS}`;
    const maxQLines = !showTagLine && h <= 64 ? 1 : 2;
    const qLines = wrapLines(ctx, bQuote, w - 22).slice(0, maxQLines);
    qLines.forEach((line, idx) => {
      ctx.fillText(line, x + 11, y + quoteTop + idx * (shortH || portrait ? 12 : 14), w - 22);
    });

    // Bottom Row: Patience Label + Pips + Mood Bar
    const botY = y + h - (h <= 64 ? 11 : 13);
    const patLbl = t('act3.patience');
    ui.recordText(patLbl);
    ctx.fillStyle = '#6b4d2e';
    ctx.font = `800 9px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(patLbl, x + 11, botY);

    const pipStart = x + 11 + Math.min(62, ctx.measureText(patLbl).width + 8);
    const maxP = Math.max(1, buyer.maxPatience || 3);
    for (let i = 0; i < maxP; i++) {
      const px = pipStart + i * 14;
      const lit = i < buyer.patience && !buyer.walked;
      ctx.beginPath();
      ctx.arc(px + 4, botY, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#16a34a' : 'rgba(92, 65, 40, 0.25)';
      ctx.fill();
      ctx.strokeStyle = lit ? '#14532d' : 'rgba(92, 65, 40, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Mini mood bar on right
    const barW = Math.min(82, Math.max(46, w - (pipStart - x) - maxP * 14 - 16));
    if (barW >= 42) {
      const barX = x + w - barW - 10;
      roundRectPath(ctx, barX, botY - 3, barW, 6, 3);
      ctx.fillStyle = 'rgba(42, 26, 13, 0.16)';
      ctx.fill();
      roundRectPath(ctx, barX, botY - 3, barW * moodInfo.pct, 6, 3);
      ctx.fillStyle = moodInfo.bar;
      ctx.fill();
    }
    ctx.restore();
  }

  _renderBottomDealDeskAndQueue(ui, ctx, w, h, ep, c, relic, buyer, stage, padX, portrait, shortH, compact) {
    const deskW = portrait ? w - padX * 2 : Math.min(840, w - padX * 2);
    const deskX = Math.round((w - deskW) * 0.5);
    const bottomPad = compact ? 6 : 10;

    const showChips = stage >= 2;
    const chips = c.chips || [];
    const showAdBoost = !crazyBridge.adsDisabled && !buyer.adBoosted && !buyer.walked;
    const showRescue = !crazyBridge.adsDisabled && buyer.walked && !buyer.rescuedByAd;

    // Determine Desk Height cleanly per viewport
    const offerRowH = portrait ? 30 : shortH ? 30 : 38;
    const chipRowH = showChips ? (portrait ? 30 : shortH ? 28 : 34) : 0;
    const actRowH = portrait ? 34 : shortH ? 34 : 40;
    const actRows = portrait && stage >= 1 ? 2 : 1;
    const innerPad = portrait || shortH ? 7 : 10;
    const rowGap = portrait || shortH ? 5 : 7;

    const deskH =
      innerPad * 2 +
      offerRowH +
      (showChips ? rowGap + chipRowH : 0) +
      rowGap +
      actRows * actRowH +
      (actRows > 1 ? rowGap : 0);
    const deskY = h - bottomPad - deskH;

    // 1. Buyer Queue Strip (hidden in Stage 0)
    if (stage >= 1) {
      const buyerIds = Object.keys(c.buyers);
      const qH = portrait ? 44 : shortH ? 40 : 52;
      const qY = Math.max(topSafeY(portrait, shortH), deskY - qH - (shortH ? 5 : 8));
      const qGap = portrait ? 4 : 7;
      const qMaxW = portrait ? deskW : Math.min(deskW, buyerIds.length * 164 + (buyerIds.length - 1) * qGap);
      const qStartX = Math.round((w - qMaxW) * 0.5);
      const cardW = (qMaxW - qGap * Math.max(0, buyerIds.length - 1)) / Math.max(1, buyerIds.length);
      const isReplicaStamped = ep.workshop.playerStamp === 'replica';

      buyerIds.forEach((bId, idx) => {
        const b = c.buyers[bId];
        const bx = qStartX + idx * (cardW + qGap);
        const sel = c.selectedBuyer === bId;
        const isPref = isReplicaStamped
          ? bId === 'marcus' || bId === 'raven'
          : BUYER_PROFILES[bId]?.favors.includes(relic.materialFamily) ||
            (ep.provenanceId === 'grey_provenance' && bId === 'raven');

        const hovered = ui.hoverId === `btn_buyer_${bId}`;
        drawWoodPanel(ctx, bx, qY, cardW, qH, {
          radius: 9,
          bgTop: sel ? '#4d321c' : hovered ? '#3b2617' : '#2a1b11',
          bgBot: sel ? '#29190d' : '#180f09',
          border: sel ? '#fde047' : b.walked ? '#7f1d1d' : isPref ? '#e0b354' : 'rgba(224,179,84,0.4)',
          lineWidth: sel ? 2.4 : 1.5,
          shadow: 8
        });

        ctx.save();
        if (b.walked) ctx.globalAlpha = 0.55;
        const pSz = portrait ? 22 : shortH ? 26 : 34;
        const px = bx + (portrait && cardW < 84 ? 4 : 6);
        const py = qY + Math.round((qH - pSz) * 0.5);
        const pImg = getLoadedImage(getAssetUrlByKey(`buyer_${bId}`));
        drawPortraitBadge(ctx, pImg, px, py, pSz, {
          ringColor: sel ? '#fde047' : b.walked ? '#ef4444' : '#e0b354',
          ringWidth: sel ? 2.2 : 1.6
        });

        const tx = px + pSz + (portrait ? 4 : 7);
        const tw = Math.max(24, bx + cardW - tx - 5);
        const rawName = t(`buyer.${bId}.name`);
        const shortName = portrait ? formatCompactBuyerName(rawName) : rawName;
        const offerStr = b.walked ? t('act3.mood_walked') : `$${b.offer.toLocaleString()}`;
        ui.recordText(rawName);
        ui.recordText(offerStr);

        ctx.fillStyle = sel ? '#fef08a' : '#f5ead7';
        ctx.font = `800 ${portrait ? 9 : shortH ? 10 : 11}px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(shortName, tx, qY + qH * 0.34, tw - (isPref && !portrait ? 12 : 0));

        if (isPref && !b.walked) {
          drawIcon(ctx, 'star', bx + cardW - 9, qY + 10, 10, '#fde047');
        }

        ctx.fillStyle = b.walked ? '#fca5a5' : '#6ee7b7';
        ctx.font = `900 ${portrait ? 10 : shortH ? 11 : 12}px ${FONT_SANS}`;
        ctx.fillText(offerStr, tx, qY + qH * 0.70, tw);
        ctx.restore();

        ui.registerHit(`btn_buyer_${bId}`, bx, qY, cardW, qH, () => selectCounterBuyer(bId), {
          disabled: !!c.settled
        });
      });
    }

    // 2. Bottom Walnut Deal Desk Container
    drawWoodPanel(ctx, deskX, deskY, deskW, deskH, { radius: 13, rivets: true });

    let curY = deskY + innerPad;

    // Row A: Live Offer Brass Plaque (+ Chips counter on right if Stage >= 2)
    const offerLbl = t('act3.current_offer');
    const offerVal = buyer.walked ? '—' : `$${buyer.offer.toLocaleString()}`;
    ui.recordText(offerLbl);
    ui.recordText(offerVal);

    const plaqueBoxW = showChips && !portrait ? Math.min(250, deskW * 0.34) : deskW - innerPad * 2;
    drawWoodPanel(ctx, deskX + innerPad, curY, plaqueBoxW, offerRowH, {
      radius: 9,
      bgTop: '#3e2915',
      bgBot: '#211409',
      border: '#e0b354',
      shadow: 6
    });

    ctx.save();
    ctx.fillStyle = '#e5cca0';
    ctx.font = `800 ${portrait || shortH ? 10 : 11}px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(offerLbl, deskX + innerPad + 11, curY + offerRowH * 0.5, plaqueBoxW * 0.48);

    const popScale =
      act3State.offerPopTimer > 0
        ? 1 + Math.sin((act3State.offerPopTimer / 0.55) * Math.PI) * 0.22
        : 1;
    ctx.translate(deskX + innerPad + plaqueBoxW - 12, curY + offerRowH * 0.5);
    ctx.scale(popScale, popScale);
    ctx.fillStyle = act3State.offerPopTimer > 0 ? '#fef08a' : buyer.walked ? '#fca5a5' : '#f7d98b';
    ctx.font = `900 ${portrait || shortH ? 16 : 20}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(offerVal, 0, 1);
    ctx.restore();

    // Right side of Row A on landscape: Chips slot header or buyer match tip
    const usedChips = c.chipsPlayedCount || 0;
    const maxChips = c.maxChips || 2;
    const slotsFull = usedChips >= maxChips;
    const chipsTitle = t('act3.chips_limit_title', { used: usedChips, max: maxChips });

    if (showChips && !portrait) {
      ui.recordText(chipsTitle);
      ctx.save();
      ctx.fillStyle = '#f3d89c';
      ctx.font = `800 ${shortH ? 10 : 11}px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(chipsTitle, deskX + innerPad + plaqueBoxW + 12, curY + offerRowH * 0.5, deskW - plaqueBoxW - innerPad * 2 - 16);
      ctx.restore();
    }

    curY += offerRowH + rowGap;

    // Row B: Bargaining Chips Row (Stage >= 2)
    if (showChips) {
      if (portrait) ui.recordText(chipsTitle);
      const buyerFavs = BUYER_PROFILES[buyer.id]?.favChips || [];
      const rowW = deskW - innerPad * 2;
      if (chips.length === 0) {
        ctx.save();
        ctx.fillStyle = '#a89070';
        ctx.font = `700 11px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${chipsTitle} —`, deskX + deskW * 0.5, curY + chipRowH * 0.5);
        ctx.restore();
      } else {
        const cGap = portrait ? 4 : 6;
        const cW = (rowW - cGap * Math.max(0, chips.length - 1)) / chips.length;
        chips.forEach((ch, idx) => {
          const cx = deskX + innerPad + idx * (cW + cGap);
          const isFav = buyerFavs.includes(ch.id);
          const effBoost = isFav ? ch.boost * 1.25 : ch.boost;
          const disabled = ch.played || buyer.walked || slotsFull;
          const lbl = portrait && chips.length >= 4
            ? `${t(ch.labelKey)} +${Math.round(effBoost * 100)}%`
            : `${t(ch.labelKey)} (+${Math.round(effBoost * 100)}%)`;
          ui.drawButton(`btn_chip_${ch.id}`, cx, curY, cW, chipRowH - 3, lbl, {
            style: ch.played ? 'slate' : isFav ? 'brass' : 'parchment',
            icon: isFav && !ch.played ? 'star' : undefined,
            disabled,
            fontSize: portrait ? 9 : shortH ? 10 : 11,
            onClick: () => playBargainingChip(ch.id)
          });
        });
      }
      curY += chipRowH + rowGap;
    }

    // Row C: Action Buttons
    const allWalked = Object.values(c.buyers).every((b) => b.walked);
    const fallbackScrap = Math.max(15, Math.round(relic.fakeVal * (ep.valuationScale || 1.0) * 0.75));
    const sellAmt = allWalked ? fallbackScrap : buyer.offer;
    const sellDisabled = buyer.walked && !allWalked;
    const haggleDisabled = buyer.walked || buyer.patience <= 0;

    const estVal = Math.max(c.baseAnchor, buyer.offer);
    const estRoyalty = Math.max(25, Math.round((estVal * (0.04 + (gameState.shopTier - 1) * 0.015)) / 5) * 5);
    const keepIsReplica = ep.workshop.playerStamp === 'replica';
    const keepRejected = !!c.galleryRejected;
    const keepLabel = keepIsReplica
      ? t('act3.btn_keep_replica_blocked')
      : keepRejected
        ? t('act3.btn_keep_fake_blocked')
        : t('act3.btn_keep', { royalty: estRoyalty.toLocaleString() });

    const haggleButtons = [
      {
        id: 'btn_act3_steady',
        label: t('act3.btn_steady'),
        style: 'slate',
        disabled: haggleDisabled,
        onClick: () => submitCounterAsk(false)
      }
    ];
    if (stage >= 1) {
      haggleButtons.push({
        id: 'btn_act3_bold',
        label: t('act3.btn_bold'),
        style: 'crimson',
        disabled: haggleDisabled,
        onClick: () => submitCounterAsk(true)
      });
    }
    if (showAdBoost) {
      haggleButtons.push({
        id: 'btn_act3_ad',
        label: t('act3.btn_curator_ad'),
        style: 'indigo',
        disabled: false,
        onClick: () => requestCuratorAdBoost()
      });
    } else if (showRescue) {
      haggleButtons.push({
        id: 'btn_act3_rescue',
        label: t('act3.btn_rescue_ad', { name: t(`buyer.${buyer.id}.name`) }),
        style: 'indigo',
        disabled: false,
        onClick: () => requestBuyerRescueAd()
      });
    }

    const closingButtons = [
      {
        id: 'btn_act3_sell',
        label: t('act3.btn_sell', { amt: sellAmt.toLocaleString() }),
        style: 'emerald',
        icon: 'coin',
        disabled: sellDisabled,
        pulse: stage === 0 && !sellDisabled,
        onClick: () => finalizeCounterSale()
      }
    ];
    if (stage >= 2) {
      // Zero-spoiler rule: Keep button is NEVER disabled before click on a counterfeit stamped genuine!
      closingButtons.push({
        id: 'btn_act3_keep',
        label: keepLabel,
        style: keepIsReplica ? 'slate' : keepRejected ? 'crimson' : 'brass',
        icon: 'vault',
        disabled: false,
        onClick: () => finalizeCounterEnshrine()
      });
    }

    const btnGap = portrait ? 5 : 8;
    const availW = deskW - innerPad * 2;

    if (actRows === 2) {
      // Portrait Stage >= 1: Row 1 = haggle/ad, Row 2 = Sell + Keep
      const w1 = (availW - btnGap * Math.max(0, haggleButtons.length - 1)) / Math.max(1, haggleButtons.length);
      haggleButtons.forEach((b, i) => {
        ui.drawButton(b.id, deskX + innerPad + i * (w1 + btnGap), curY, w1, actRowH - 3, b.label, {
          style: b.style,
          icon: b.icon,
          disabled: b.disabled,
          pulse: b.pulse,
          fontSize: 10,
          onClick: b.onClick
        });
      });
      const row2Y = curY + actRowH + rowGap;
      const w2 = (availW - btnGap * Math.max(0, closingButtons.length - 1)) / Math.max(1, closingButtons.length);
      closingButtons.forEach((b, i) => {
        ui.drawButton(b.id, deskX + innerPad + i * (w2 + btnGap), row2Y, w2, actRowH - 3, b.label, {
          style: b.style,
          icon: b.icon,
          disabled: b.disabled,
          pulse: b.pulse,
          fontSize: 11,
          onClick: b.onClick
        });
      });
    } else {
      // Single clean horizontal row (Desktop / Landscape / Stage 0 Portrait)
      const allBtns = [...haggleButtons, ...closingButtons];
      const weights = allBtns.map((b) => (b.id === 'btn_act3_sell' ? 1.38 : b.id === 'btn_act3_keep' ? 1.28 : 1.0));
      const sumW = weights.reduce((a, v) => a + v, 0);
      const netW = availW - btnGap * Math.max(0, allBtns.length - 1);
      let bx = deskX + innerPad;
      allBtns.forEach((b, i) => {
        const bw = (netW * weights[i]) / sumW;
        ui.drawButton(b.id, bx, curY, bw, actRowH - 3, b.label, {
          style: b.style,
          icon: b.icon,
          disabled: b.disabled,
          pulse: b.pulse,
          fontSize: shortH || compact ? 10 : 12,
          onClick: b.onClick
        });
        bx += bw + btnGap;
      });
    }
  }

  _renderSettledReceipt(ui, ctx, w, h, ep, c, topStart, compact, portrait, shortH) {
    // Soft warm dim over parlor while keeping counter glow visible
    ctx.save();
    ctx.fillStyle = 'rgba(18, 12, 7, 0.48)';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    const commEarned = c.commissionEarned || 0;
    const scrapAndBounty = (ep.scrapEarned || 0) + (ep.bountyEarned || 0);
    const net = scrapAndBounty + c.saleAmount + (c.royaltyEarned || 0) + commEarned - (ep.winningCost || 0);
    const nextRoyalty = getTotalGalleryRoyaltyPerRound();
    const canWaive = (c.fraudCaughtFine || 0) > 0 && !c.fraudWaived && !crazyBridge.adsDisabled;
    const goal = getNextRecapGoal();

    const rows = [
      {
        label: t('act3.recap_cost'),
        val: `-$${(ep.winningCost || 0).toLocaleString()}`,
        tone: 'neg'
      },
      {
        label: t('act3.recap_scrap'),
        val: `+$${scrapAndBounty.toLocaleString()}`,
        tone: 'pos'
      },
      {
        label: t('act3.recap_sale'),
        val:
          c.disposition === 'gallery'
            ? t('hud.gallery')
            : c.saleAmount >= 0
              ? `+$${c.saleAmount.toLocaleString()}`
              : `-$${Math.abs(c.saleAmount).toLocaleString()}`,
        tone: c.disposition === 'gallery' || c.saleAmount >= 0 ? 'pos' : 'neg'
      },
      {
        label: t('act3.recap_royalty'),
        val: `+$${(c.royaltyEarned || 0).toLocaleString()} (${nextRoyalty > 0 ? `$${nextRoyalty}${t('common.per_lot')}` : '$0'})`,
        tone: 'pos'
      }
    ];
    if (commEarned > 0) {
      rows.push({
        label: t('act3.recap_commission'),
        val: `+$${commEarned.toLocaleString()}`,
        tone: 'pos'
      });
    }

    const cw = Math.min(w - 20, portrait ? 344 : 468);
    const pad = shortH ? 10 : 16;
    const headerH = shortH ? 24 : 30;

    ctx.font = `700 ${shortH ? 10 : 11}px ${FONT_SANS}`;
    const fraudLines = c.fraudMsg ? wrapLines(ctx, c.fraudMsg, cw - pad * 2 - 16).slice(0, 2) : [];
    const fraudH = fraudLines.length ? fraudLines.length * (shortH ? 13 : 15) + 12 : 0;
    const waiveH = canWaive ? (shortH ? 30 : 34) : 0;
    const rowH = shortH ? 18 : 23;
    const totalRowH = shortH ? 24 : 30;
    const goalLines = goal ? wrapLines(ctx, goal.label, cw - pad * 2 - 28).slice(0, 2) : [];
    const goalH = goal ? goalLines.length * (shortH ? 12 : 14) + (shortH ? 16 : 22) : 0;
    const btnH = shortH ? 34 : 40;
    const gap = shortH ? 5 : 8;

    const neededH =
      pad * 2 +
      headerH +
      (fraudH ? fraudH + gap : 0) +
      (waiveH ? waiveH + gap : 0) +
      rows.length * rowH +
      6 +
      totalRowH +
      (goalH ? goalH + gap : 0) +
      gap +
      btnH;

    const maxAvailH = Math.max(240, h - topStart - 10);
    const ch = Math.min(maxAvailH, neededH);
    const cx = Math.round((w - cw) * 0.5);
    const cy = Math.round(topStart + Math.max(4, (maxAvailH - ch) * 0.45));

    drawParchmentCard(ctx, cx, cy, cw, ch, { radius: 14, border: '#8c5e2a' });

    let curY = cy + pad;

    // Header
    const headTxt = t('act3.recap_title');
    ui.recordText(headTxt);
    drawIcon(ctx, 'coin', cx + pad + 10, curY + headerH * 0.46, shortH ? 16 : 19, '#a16207');
    ctx.save();
    ctx.fillStyle = '#2a1a0d';
    ctx.font = `900 ${shortH ? 14 : 17}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(headTxt, cx + pad + 26, curY + headerH * 0.48, cw - pad * 2 - 30);
    ctx.restore();
    curY += headerH;

    // Divider under header
    ctx.save();
    ctx.strokeStyle = 'rgba(139, 98, 52, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + pad, curY);
    ctx.lineTo(cx + cw - pad, curY);
    ctx.stroke();
    ctx.restore();
    curY += gap * 0.6;

    // Optional Fraud / Honest Replica message
    if (fraudLines.length) {
      ui.recordText(c.fraudMsg);
      const isBad = (c.fraudCaughtFine || 0) > 0 && !c.fraudWaived;
      roundRectPath(ctx, cx + pad, curY, cw - pad * 2, fraudH, 8);
      ctx.fillStyle = isBad ? 'rgba(185, 28, 28, 0.14)' : 'rgba(21, 128, 61, 0.14)';
      ctx.fill();
      ctx.strokeStyle = isBad ? 'rgba(185, 28, 28, 0.45)' : 'rgba(21, 128, 61, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.save();
      ctx.fillStyle = isBad ? '#991b1b' : '#14532d';
      ctx.font = `800 ${shortH ? 10 : 11}px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      fraudLines.forEach((l, i) => {
        ctx.fillText(l, cx + pad + 8, curY + 11 + i * (shortH ? 13 : 15));
      });
      ctx.restore();
      curY += fraudH + gap;
    }

    // Optional Legal Shield Fraud Waiver Ad Button
    if (canWaive) {
      ui.drawButton(
        'btn_act3_waive_fine',
        cx + pad,
        curY,
        cw - pad * 2,
        waiveH - 3,
        t('act3.btn_waive_fine_ad', { fine: c.fraudCaughtFine.toLocaleString() }),
        {
          style: 'indigo',
          fontSize: shortH ? 10 : 11,
          onClick: () => requestFraudWaiverAd()
        }
      );
      curY += waiveH + gap;
    }

    // Ledger Rows
    ctx.save();
    rows.forEach((r) => {
      ui.recordText(r.label);
      ui.recordText(r.val);
      ctx.font = `700 ${shortH ? 11 : 12}px ${FONT_SANS}`;
      ctx.fillStyle = '#5c4128';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.label, cx + pad, curY + rowH * 0.5, (cw - pad * 2) * 0.56);

      ctx.font = `800 ${shortH ? 11 : 12}px ${FONT_SANS}`;
      ctx.fillStyle = r.tone === 'neg' ? '#b91c1c' : '#15803d';
      ctx.textAlign = 'right';
      ctx.fillText(r.val, cx + cw - pad, curY + rowH * 0.5, (cw - pad * 2) * 0.48);
      curY += rowH;
    });

    // Net Profit Divider + Total Row
    ctx.strokeStyle = 'rgba(139, 98, 52, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + pad, curY + 2);
    ctx.lineTo(cx + cw - pad, curY + 2);
    ctx.stroke();
    curY += 6;

    const netLbl = t('act3.recap_net');
    const netVal = `${net >= 0 ? '+' : '-'}$${Math.abs(net).toLocaleString()}`;
    ui.recordText(netLbl);
    ui.recordText(netVal);
    ctx.font = `900 ${shortH ? 13 : 15}px ${FONT_DISPLAY}`;
    ctx.fillStyle = '#2a1a0d';
    ctx.textAlign = 'left';
    ctx.fillText(netLbl, cx + pad, curY + totalRowH * 0.5);
    ctx.fillStyle = net >= 0 ? '#15803d' : '#b91c1c';
    ctx.textAlign = 'right';
    ctx.fillText(netVal, cx + cw - pad, curY + totalRowH * 0.5);
    ctx.restore();
    curY += totalRowH;

    // Optional Next-Goal Progress Box
    if (goal) {
      ui.recordText(goal.label);
      const boxY = curY + 2;
      roundRectPath(ctx, cx + pad, boxY, cw - pad * 2, goalH, 8);
      ctx.fillStyle = 'rgba(161, 98, 7, 0.12)';
      ctx.fill();
      drawIcon(ctx, 'star', cx + pad + 11, boxY + 11, 12, '#ca8a04');
      ctx.save();
      ctx.fillStyle = '#4e3721';
      ctx.font = `700 ${shortH ? 9 : 10}px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      goalLines.forEach((l, i) => {
        ctx.fillText(l, cx + pad + 22, boxY + 11 + i * (shortH ? 12 : 14), cw - pad * 2 - 28);
      });
      const barY = boxY + goalH - 9;
      const barW = cw - pad * 2 - 16;
      roundRectPath(ctx, cx + pad + 8, barY, barW, 5, 3);
      ctx.fillStyle = 'rgba(42, 26, 13, 0.16)';
      ctx.fill();
      roundRectPath(ctx, cx + pad + 8, barY, barW * (goal.pct / 100), 5, 3);
      ctx.fillStyle = '#ca8a04';
      ctx.fill();
      ctx.restore();
      curY += goalH + gap;
    }

    // Footer Action Buttons (anchored cleanly inside bottom of receipt)
    const btnY = Math.min(cy + ch - pad - btnH + 2, Math.max(curY + 2, cy + ch - pad - btnH + 2));
    const nextLbl =
      !gameState.tutorialDone && gameState.totalEpisodes === 1
        ? t('act3.starter_next')
        : t('act3.recap_next');

    if (c.disposition === 'gallery') {
      const bGap = 8;
      const wGal = Math.round((cw - pad * 2 - bGap) * 0.42);
      const wNext = cw - pad * 2 - bGap - wGal;
      ui.drawButton('btn_act3_view_gallery', cx + pad, btnY, wGal, btnH - 4, t('act3.recap_open_gallery'), {
        style: 'slate',
        icon: 'vault',
        fontSize: shortH ? 10 : 12,
        onClick: () => ui.openModal('gallery')
      });
      ui.drawButton('btn_act3_next_ep', cx + pad + wGal + bGap, btnY, wNext, btnH - 4, nextLbl, {
        style: 'emerald',
        icon: 'arrow_right',
        pulse: true,
        fontSize: shortH ? 11 : 12,
        onClick: () => proceedAfterCounterRecap()
      });
    } else {
      ui.drawButton('btn_act3_next_ep', cx + pad, btnY, cw - pad * 2, btnH - 4, nextLbl, {
        style: 'emerald',
        icon: 'arrow_right',
        pulse: true,
        fontSize: shortH ? 11 : 13,
        onClick: () => proceedAfterCounterRecap()
      });
    }
  }
}

function topSafeY(portrait, shortH) {
  return portrait ? 162 : shortH ? 132 : 172;
}

function formatCompactBuyerName(rawName) {
  const primary = String(rawName || '').split('·')[0].trim();
  const stripped = primary.replace(/^(Dr\.|Dra\.|The|El)\s+/i, '').trim();
  return stripped.split(/\s+/)[0] || primary;
}
