// Three.js WebGL 3D Core Engine, Procedural PBR Surfaces, Camera Rig & 3D Particles
import { getLoadedImage, loadImage } from './assets.js';

function getTHREE() {
  return window.THREE;
}

export class Particle3DSystem {
  constructor(group) {
    this.group = group;
    this.items = [];
    this.geos = {};
    this.mats = {};
  }

  _ensureShared(procedural) {
    const THREE = getTHREE();
    if (this.geos.sphere) return;
    this.geos.sphere = new THREE.SphereGeometry(0.06, 8, 8);
    this.geos.crumb = new THREE.DodecahedronGeometry(0.045, 0);
    this.geos.spark = new THREE.PlaneGeometry(0.18, 0.18);
    this.geos.dust = new THREE.SphereGeometry(0.022, 6, 6);
    this.geos.bill = new THREE.PlaneGeometry(0.28, 0.14);
    this.geos.coin = new THREE.CylinderGeometry(0.085, 0.085, 0.022, 12);

    this.mats.foam = new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      roughness: 0.25,
      metalness: 0.05,
      transparent: true,
      opacity: 0.88
    });
    this.mats.crumb = new THREE.MeshStandardMaterial({
      color: 0x7c4e2a,
      roughness: 0.85,
      metalness: 0.1,
      transparent: true,
      opacity: 0.92
    });
    this.mats.spark = new THREE.MeshBasicMaterial({
      color: 0xffe484,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.mats.dust = new THREE.MeshBasicMaterial({
      color: 0xffe9b0,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.mats.bill = new THREE.MeshStandardMaterial({
      map: procedural?.dollarBillTex || null,
      color: 0xffffff,
      roughness: 0.5,
      transparent: true,
      opacity: 1,
      side: THREE.DoubleSide
    });
    this.mats.coin = new THREE.MeshStandardMaterial({
      map: procedural?.coinTex || null,
      color: 0xf7d060,
      roughness: 0.25,
      metalness: 0.85,
      transparent: true,
      opacity: 1
    });
  }

  _push(mesh, vel, opts = {}) {
    if (this.items.length >= 110) {
      const oldest = this.items.shift();
      this.group.remove(oldest.mesh);
      oldest.mesh.material?.dispose?.();
    }
    this.group.add(mesh);
    this.items.push({
      mesh,
      vx: vel.x || 0,
      vy: vel.y || 0,
      vz: vel.z || 0,
      rx: opts.rx || 0,
      ry: opts.ry || 0,
      rz: opts.rz || 0,
      gravity: opts.gravity ?? 0,
      drag: opts.drag ?? 0.96,
      life: opts.life ?? 0.65,
      maxLife: opts.life ?? 0.65,
      grow: opts.grow ?? 0,
      billboard: !!opts.billboard,
      wobble: opts.wobble || 0,
      age: 0
    });
  }

  spawnFoam(pos, count = 4, procedural = null) {
    this._ensureShared(procedural);
    for (let i = 0; i < count; i++) {
      const mat = this.mats.foam.clone();
      const m = new (getTHREE()).Mesh(this.geos.sphere, mat);
      const sc = 0.65 + Math.random() * 0.85;
      m.scale.setScalar(sc);
      m.position.set(
        pos.x + (Math.random() - 0.5) * 0.24,
        pos.y + 0.03 + Math.random() * 0.06,
        pos.z + (Math.random() - 0.5) * 0.24
      );
      this._push(
        m,
        {
          x: (Math.random() - 0.5) * 0.5,
          y: 0.45 + Math.random() * 0.55,
          z: (Math.random() - 0.5) * 0.5
        },
        { life: 0.48 + Math.random() * 0.2, gravity: -0.25, grow: 0.7 }
      );
    }
  }

  spawnCrumbs(pos, count = 4, procedural = null) {
    this._ensureShared(procedural);
    for (let i = 0; i < count; i++) {
      const mat = this.mats.crumb.clone();
      const m = new (getTHREE()).Mesh(this.geos.crumb, mat);
      const sc = 0.7 + Math.random() * 0.7;
      m.scale.setScalar(sc);
      m.position.set(
        pos.x + (Math.random() - 0.5) * 0.2,
        pos.y + 0.03,
        pos.z + (Math.random() - 0.5) * 0.2
      );
      this._push(
        m,
        {
          x: (Math.random() - 0.5) * 1.4,
          y: 0.9 + Math.random() * 0.9,
          z: (Math.random() - 0.5) * 1.4
        },
        {
          life: 0.46 + Math.random() * 0.16,
          gravity: 4.5,
          rx: (Math.random() - 0.5) * 8,
          rz: (Math.random() - 0.5) * 8
        }
      );
    }
  }

  spawnSparkles(pos, count = 5, spread = 0.45, procedural = null) {
    this._ensureShared(procedural);
    for (let i = 0; i < count; i++) {
      const mat = this.mats.spark.clone();
      const m = new (getTHREE()).Mesh(this.geos.spark, mat);
      const sc = 0.7 + Math.random() * 1.1;
      m.scale.setScalar(sc);
      m.position.set(
        pos.x + (Math.random() - 0.5) * spread,
        pos.y + 0.06 + Math.random() * spread * 0.5,
        pos.z + (Math.random() - 0.5) * spread
      );
      this._push(
        m,
        {
          x: (Math.random() - 0.5) * 0.55,
          y: 0.45 + Math.random() * 0.6,
          z: (Math.random() - 0.5) * 0.55
        },
        {
          life: 0.58 + Math.random() * 0.26,
          rz: (Math.random() - 0.5) * 4,
          billboard: true
        }
      );
    }
  }

  spawnCashFountain(pos, count = 22, procedural = null) {
    this._ensureShared(procedural);
    const THREE = getTHREE();
    for (let i = 0; i < count; i++) {
      const isBill = i % 2 === 0;
      const mat = (isBill ? this.mats.bill : this.mats.coin).clone();
      const m = new THREE.Mesh(isBill ? this.geos.bill : this.geos.coin, mat);
      m.position.set(
        pos.x + (Math.random() - 0.5) * 0.5,
        pos.y + Math.random() * 0.18,
        pos.z + (Math.random() - 0.5) * 0.3
      );
      m.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      this._push(
        m,
        {
          x: -1.1 + (Math.random() - 0.35) * 2.2,
          y: 2.3 + Math.random() * 1.7,
          z: (Math.random() - 0.5) * 1.1
        },
        {
          life: 1.15 + Math.random() * 0.35,
          gravity: isBill ? 2.1 : 4.2,
          drag: isBill ? 0.94 : 0.985,
          rx: (Math.random() - 0.5) * 9,
          ry: (Math.random() - 0.5) * 11,
          rz: (Math.random() - 0.5) * 9,
          wobble: isBill ? 7 : 0
        }
      );
    }
  }

  update(dt, camera) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.age += dt;
      it.life -= dt;
      if (it.life <= 0) {
        this.group.remove(it.mesh);
        it.mesh.material?.dispose?.();
        this.items.splice(i, 1);
        continue;
      }
      it.vy -= it.gravity * dt;
      const damp = Math.pow(it.drag, dt * 60);
      it.vx *= damp;
      it.vz *= damp;
      it.mesh.position.x += it.vx * dt + (it.wobble ? Math.sin(it.age * it.wobble) * 0.4 * dt : 0);
      it.mesh.position.y += it.vy * dt;
      it.mesh.position.z += it.vz * dt;
      if (it.billboard && camera) {
        it.mesh.quaternion.copy(camera.quaternion);
      } else {
        it.mesh.rotation.x += it.rx * dt;
        it.mesh.rotation.y += it.ry * dt;
        it.mesh.rotation.z += it.rz * dt;
      }
      if (it.grow !== 0) {
        const s = Math.max(0.05, 1 + it.grow * (it.age / it.maxLife));
        it.mesh.scale.setScalar(s);
      }
      const alpha = Math.min(1, (it.life / it.maxLife) * 1.35);
      if (it.mesh.material) {
        it.mesh.material.opacity = alpha * (it.mesh.material.blending ? 0.95 : 0.92);
      }
    }
  }

  clear() {
    while (this.items.length > 0) {
      const it = this.items.pop();
      this.group.remove(it.mesh);
      it.mesh.material?.dispose?.();
    }
  }
}

export class Engine3D {
  constructor(glCanvas) {
    const THREE = getTHREE();
    this.canvas = glCanvas;
    this.THREE = THREE;
    this.renderer = new THREE.WebGLRenderer({
      canvas: glCanvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.texCache = new Map();
    this.procedural = this._createProceduralTextures();

    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 80);
    this.baseCamPos = new THREE.Vector3(0, 3.2, 4.4);
    this.baseLookAt = new THREE.Vector3(0, 0, 0);
    this.baseFov = 42;
    this.parallaxAmp = 0.08;
    this.shake = 0;

    this.activeScene = null;
    this.raycaster = new THREE.Raycaster();
    this.width = 1280;
    this.height = 720;
    this.resize(window.innerWidth || 1280, window.innerHeight || 720);
  }

  _createProceduralTextures() {
    const THREE = getTHREE();

    // 1. Rich Walnut Wood Grain & Satin Roughness
    const wc = document.createElement('canvas');
    wc.width = 512;
    wc.height = 512;
    const wctx = wc.getContext('2d');
    const wg = wctx.createLinearGradient(0, 0, 512, 512);
    wg.addColorStop(0, '#4a2b17');
    wg.addColorStop(0.5, '#3b2111');
    wg.addColorStop(1, '#2b160a');
    wctx.fillStyle = wg;
    wctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 2) {
      const wave = Math.sin(y * 0.045) * 10 + Math.cos(y * 0.13) * 5;
      wctx.strokeStyle = y % 6 === 0 ? 'rgba(20, 9, 4, 0.28)' : 'rgba(130, 82, 44, 0.12)';
      wctx.lineWidth = y % 18 === 0 ? 2.4 : 1;
      wctx.beginPath();
      wctx.moveTo(0, y);
      wctx.bezierCurveTo(170, y + wave, 340, y - wave, 512, y);
      wctx.stroke();
    }
    const woodTex = new THREE.CanvasTexture(wc);
    woodTex.colorSpace = THREE.SRGBColorSpace;
    woodTex.wrapS = THREE.RepeatWrapping;
    woodTex.wrapT = THREE.RepeatWrapping;
    woodTex.anisotropy = 4;

    // 2. Corrugated Steel Vertical Ribs Bump Map
    const sc = document.createElement('canvas');
    sc.width = 256;
    sc.height = 256;
    const sctx = sc.getContext('2d');
    for (let y = 0; y < 256; y++) {
      const rib = Math.round(128 + Math.sin((y / 256) * Math.PI * 20) * 95);
      sctx.fillStyle = `rgb(${rib},${rib},${rib})`;
      sctx.fillRect(0, y, 256, 1);
    }
    sctx.fillStyle = 'rgba(220,220,220,0.45)';
    for (let rx = 16; rx < 256; rx += 48) {
      for (let ry = 12; ry < 256; ry += 64) {
        sctx.beginPath();
        sctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
        sctx.fill();
      }
    }
    const shutterBumpTex = new THREE.CanvasTexture(sc);
    shutterBumpTex.wrapS = THREE.RepeatWrapping;
    shutterBumpTex.wrapT = THREE.RepeatWrapping;

    // 3. Emerald Velvet Gold-Border Appraisal Mat (Act 3 Counter)
    const vc = document.createElement('canvas');
    vc.width = 512;
    vc.height = 384;
    const vctx = vc.getContext('2d');
    const vg = vctx.createRadialGradient(256, 192, 40, 256, 192, 300);
    vg.addColorStop(0, '#1e5b43');
    vg.addColorStop(1, '#0e3627');
    vctx.fillStyle = vg;
    vctx.fillRect(0, 0, 512, 384);
    for (let i = 0; i < 1600; i++) {
      vctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
      vctx.fillRect((i * 73) % 512, (i * 139) % 384, 2, 2);
    }
    vctx.strokeStyle = '#d4a64a';
    vctx.lineWidth = 6;
    vctx.strokeRect(16, 16, 480, 352);
    vctx.strokeStyle = 'rgba(247, 217, 139, 0.55)';
    vctx.lineWidth = 2;
    vctx.strokeRect(26, 26, 460, 332);
    const velvetTex = new THREE.CanvasTexture(vc);
    velvetTex.colorSpace = THREE.SRGBColorSpace;
    velvetTex.anisotropy = 4;

    // 4. Dollar Bill Sprite Texture
    const bc = document.createElement('canvas');
    bc.width = 128;
    bc.height = 64;
    const bctx = bc.getContext('2d');
    bctx.fillStyle = '#3c8d56';
    bctx.fillRect(0, 0, 128, 64);
    bctx.strokeStyle = '#b9e3c6';
    bctx.lineWidth = 4;
    bctx.strokeRect(5, 5, 118, 54);
    bctx.fillStyle = '#d7f4e0';
    bctx.beginPath();
    bctx.arc(64, 32, 16, 0, Math.PI * 2);
    bctx.fill();
    bctx.fillStyle = '#1d5430';
    bctx.font = 'bold 24px Georgia, serif';
    bctx.textAlign = 'center';
    bctx.textBaseline = 'middle';
    bctx.fillText('$', 64, 33);
    const dollarBillTex = new THREE.CanvasTexture(bc);
    dollarBillTex.colorSpace = THREE.SRGBColorSpace;

    // 5. Gold Coin Sprite Texture
    const cc = document.createElement('canvas');
    cc.width = 64;
    cc.height = 64;
    const cctx = cc.getContext('2d');
    const cg = cctx.createRadialGradient(26, 24, 4, 32, 32, 30);
    cg.addColorStop(0, '#fff2b0');
    cg.addColorStop(0.6, '#e5b244');
    cg.addColorStop(1, '#9e6d1c');
    cctx.fillStyle = cg;
    cctx.fillRect(0, 0, 64, 64);
    cctx.fillStyle = '#734a0e';
    cctx.font = 'bold 28px Georgia, serif';
    cctx.textAlign = 'center';
    cctx.textBaseline = 'middle';
    cctx.fillText('$', 32, 34);
    const coinTex = new THREE.CanvasTexture(cc);
    coinTex.colorSpace = THREE.SRGBColorSpace;

    return { woodTex, shutterBumpTex, velvetTex, dollarBillTex, coinTex };
  }

  getTexture(url, isColor = true) {
    if (!url) return null;
    const key = `${url}|${isColor ? 1 : 0}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const THREE = getTHREE();
    const tex = new THREE.Texture();
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy?.() || 1);
    const loaded = getLoadedImage(url);
    if (loaded && loaded.complete && loaded.naturalWidth > 0) {
      tex.image = loaded;
      tex.needsUpdate = true;
    } else {
      loadImage(url).then((img) => {
        if (img && img.naturalWidth > 0) {
          tex.image = img;
          tex.needsUpdate = true;
        }
      });
    }
    this.texCache.set(key, tex);
    return tex;
  }

  setCameraBase(pos, lookAt, baseFov = 42, parallaxAmp = 0.08) {
    this.baseCamPos.set(pos[0], pos[1], pos[2]);
    this.baseLookAt.set(lookAt[0], lookAt[1], lookAt[2]);
    this.baseFov = baseFov;
    this.parallaxAmp = parallaxAmp;
    this._applyProjection();
  }

  addShake(amount) {
    this.shake = Math.min(1, this.shake + amount);
  }

  _applyProjection() {
    const aspect = Math.max(0.35, this.width / Math.max(1, this.height));
    let effFov = this.baseFov;
    if (aspect < 1.15) {
      const halfBase = ((this.baseFov * 0.5) * Math.PI) / 180;
      const scale = Math.pow(1.15 / Math.max(0.42, aspect), 0.46);
      effFov = Math.min(68, (Math.atan(Math.tan(halfBase) * scale) * 360) / Math.PI);
    }
    this.camera.aspect = aspect;
    this.camera.fov = effFov;
    this.camera.updateProjectionMatrix();
  }

  resize(w, h) {
    this.width = Math.max(240, w);
    this.height = Math.max(240, h);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.width, this.height, false);
    this._applyProjection();
  }

  setScene(scene) {
    this.activeScene = scene;
  }

  raycastPoint(clientX, clientY, targets) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return [];
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -(((clientY - rect.top) / rect.height) * 2 - 1);
    this.raycaster.setFromCamera({ x: ndcX, y: ndcY }, this.camera);
    return this.raycaster.intersectObjects(targets, false);
  }

  updateCamera(dt, ptrNormX = 0, ptrNormY = 0) {
    const ox = (ptrNormX - 0.5) * 2 * this.parallaxAmp;
    const oy = (ptrNormY - 0.5) * -2 * (this.parallaxAmp * 0.65);
    this.shake = Math.max(0, this.shake - dt * 2.8);
    const sh = this.shake * this.shake * 0.11;
    const sx = (Math.random() - 0.5) * sh;
    const sy = (Math.random() - 0.5) * sh;

    const tx = this.baseCamPos.x + ox + sx;
    const ty = this.baseCamPos.y + oy + sy;
    const tz = this.baseCamPos.z;
    const alpha = 1 - Math.exp(-dt * 8);
    this.camera.position.x += (tx - this.camera.position.x) * alpha;
    this.camera.position.y += (ty - this.camera.position.y) * alpha;
    this.camera.position.z += (tz - this.camera.position.z) * alpha;
    this.camera.lookAt(this.baseLookAt);
  }

  render() {
    if (this.activeScene) {
      this.renderer.render(this.activeScene, this.camera);
    }
  }
}
