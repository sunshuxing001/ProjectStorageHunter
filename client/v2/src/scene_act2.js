// Three.js 3D Sunlit Restorer Workbench Scene + Pure Canvas 2D Workbench HUD & Optical Loupe
import { CATALOG_V2 } from './catalog_data.js';
import { getAssetUrlByKey, getCacheImageUrl, getWorkshopToolImageUrl, getLoadedImage } from './assets.js';
import { t, pickText } from './i18n.js';
import { audioEngine } from './audio.js';
import { crazyBridge } from './sdk.js';
import { gameState, getUnlockStage } from './state.js';
import { Particle3DSystem } from './engine_3d.js';
import { FONT_DISPLAY, FONT_SANS, drawWoodPanel, drawParchmentCard, wrapLines, roundRectPath } from './ui_renderer.js';
import {
  ACT2_SIZE,
  act2State,
  initAct2Logic,
  handleAct2ActionAt,
  handleInspectionHover,
  getActiveInspectionSpot,
  selectWorkshopTool,
  stampRelicDecision,
  completeWorkshopToCounter,
  triggerSurgeryFinalAction,
  requestWorkshopScratchRepairAd,
  getNextRecommendedTool,
  toggleFieldGuide
} from './logic_act2.js';

const MAT_WORLD_SIZE = 3.6;

export class SceneAct2 {
  constructor(engine) {
    this.engine = engine;
    const THREE = window.THREE;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x140d08);

    this.particles = new Particle3DSystem(this.scene);
    this.meshesReady = false;

    this.relicTex = null;
    this.roughTex = null;
    this.relicMesh = null;
    this.matMesh = null;
    this.toolMesh = null;
    this.sealMesh = null;
    this.onboardRing = null;
    this.sweepLight = null;
    this.markerMeshes = [];

    this.isDown = false;
    this.lastX = -1;
    this.lastY = -1;
    this.lastMoveTs = 0;
  }

  _buildEnvironment() {
    if (this.meshesReady) return;
    this.meshesReady = true;
    const THREE = window.THREE;
    const { woodTex } = this.engine.procedural;

    // Warm sunlit lighting
    const hemi = new THREE.HemisphereLight(0xfff1d6, 0x2c1b0e, 0.85);
    this.scene.add(hemi);

    const keyLamp = new THREE.SpotLight(0xffe0a3, 46, 18, 0.68, 0.55, 1.3);
    keyLamp.position.set(-2.35, 3.85, 1.25);
    keyLamp.target.position.set(0, 0, 0);
    keyLamp.castShadow = true;
    keyLamp.shadow.mapSize.width = 1024;
    keyLamp.shadow.mapSize.height = 1024;
    this.scene.add(keyLamp);
    this.scene.add(keyLamp.target);

    const rim = new THREE.DirectionalLight(0xffcb7a, 0.65);
    rim.position.set(2.4, 2.8, -2.0);
    this.scene.add(rim);

    // Specular sweep point light that sweeps over the relic at 95%/100% polish
    this.sweepLight = new THREE.PointLight(0xfff5cc, 0, 6);
    this.sweepLight.position.set(-2.5, 0.7, 0.2);
    this.scene.add(this.sweepLight);

    // 1. Carved Walnut Desk Top
    const deskTex = woodTex.clone();
    deskTex.repeat.set(3, 3);
    deskTex.needsUpdate = true;
    const desk = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 12),
      new THREE.MeshStandardMaterial({ map: deskTex, roughness: 0.52, metalness: 0.08 })
    );
    desk.rotation.x = -Math.PI / 2;
    desk.position.y = -0.06;
    desk.receiveShadow = true;
    this.scene.add(desk);

    // 2. Stitched Leather Cutting Mat Frame & Surface
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(MAT_WORLD_SIZE + 0.24, 0.08, MAT_WORLD_SIZE + 0.24),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.42, metalness: 0.14 })
    );
    frame.position.y = -0.03;
    frame.receiveShadow = true;
    this.scene.add(frame);

    const matTex = this.engine.getTexture(getAssetUrlByKey('scene_workbench'), true);
    this.matMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(MAT_WORLD_SIZE, MAT_WORLD_SIZE),
      new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.72, metalness: 0.05 })
    );
    this.matMesh.rotation.x = -Math.PI / 2;
    this.matMesh.position.y = 0.014;
    this.matMesh.receiveShadow = true;
    this.scene.add(this.matMesh);

    // 3. 3D Articulated Brass Desk Lamp in Upper-Left
    const lampGroup = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.26, metalness: 0.88 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.09, 20), brassMat);
    base.castShadow = true;
    lampGroup.add(base);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.85, 12), brassMat);
    stem.position.set(0.18, 0.9, -0.08);
    stem.rotation.z = -0.2;
    lampGroup.add(stem);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.42, 20, 1, true), brassMat);
    shade.position.set(0.45, 1.72, 0.18);
    shade.rotation.z = -0.78;
    shade.rotation.y = 0.4;
    lampGroup.add(shade);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff0be })
    );
    bulb.position.set(0.54, 1.64, 0.24);
    lampGroup.add(bulb);
    lampGroup.position.set(-2.35, 0, -1.65);
    this.scene.add(lampGroup);

    // 4. Tactile Glazed Stoneware Rinse Jar & Brass Oil Can on the Desk Corners
    const jarGroup = new THREE.Group();
    const jarBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.20, 0.17, 0.36, 20),
      new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.48, metalness: 0.08 })
    );
    jarBody.castShadow = true;
    jarBody.receiveShadow = true;
    jarGroup.add(jarBody);
    const jarRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.185, 0.024, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.42, metalness: 0.12 })
    );
    jarRim.rotation.x = Math.PI / 2;
    jarRim.position.y = 0.175;
    jarGroup.add(jarRim);
    const jarWater = new THREE.Mesh(
      new THREE.CircleGeometry(0.17, 20),
      new THREE.MeshStandardMaterial({ color: 0x26393d, roughness: 0.14, metalness: 0.25 })
    );
    jarWater.rotation.x = -Math.PI / 2;
    jarWater.position.y = 0.155;
    jarGroup.add(jarWater);
    jarGroup.position.set(-2.48, 0.13, 0.94);
    this.scene.add(jarGroup);

    const oilCan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 0.34, 16),
      brassMat
    );
    oilCan.position.set(2.26, 0.11, -1.05);
    oilCan.castShadow = true;
    this.scene.add(oilCan);

    // 5. Centerpiece Live PBR Relic Plane
    this.relicTex = new THREE.CanvasTexture(document.createElement('canvas'));
    this.relicTex.colorSpace = THREE.SRGBColorSpace;
    this.relicTex.anisotropy = 4;

    this.roughTex = new THREE.CanvasTexture(document.createElement('canvas'));
    this.roughTex.colorSpace = THREE.NoColorSpace;

    this.relicMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(MAT_WORLD_SIZE, MAT_WORLD_SIZE),
      new THREE.MeshStandardMaterial({
        map: this.relicTex,
        roughnessMap: this.roughTex,
        roughness: 0.92,
        metalness: 0.22,
        transparent: true,
        alphaTest: 0.02
      })
    );
    this.relicMesh.rotation.x = -Math.PI / 2;
    this.relicMesh.position.y = 0.032;
    this.relicMesh.receiveShadow = true;
    this.scene.add(this.relicMesh);

    // 6. 3D Wax Seal Coin inside Mat Corner
    this.sealMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.55, 0.55),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 1, depthWrite: false })
    );
    this.sealMesh.rotation.x = -Math.PI / 2;
    this.sealMesh.rotation.z = 0.12;
    this.sealMesh.position.set(1.24, 0.048, -1.24);
    this.sealMesh.visible = false;
    this.scene.add(this.sealMesh);

    // 7. 3D Hovering Hand Tool & Figure-8 Onboarding Ghost
    this.toolMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.46),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false })
    );
    this.toolMesh.rotation.x = -Math.PI / 2;
    this.toolMesh.position.y = 0.085;
    this.toolMesh.visible = false;
    this.scene.add(this.toolMesh);

    // Target pin ring markers (pooled up to 6)
    for (let i = 0; i < 6; i++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.11, 0.15, 24),
        new THREE.MeshBasicMaterial({ color: 0xf7d98b, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.055;
      ring.visible = false;
      this.scene.add(ring);
      this.markerMeshes.push(ring);
    }
  }

  async enter() {
    this._buildEnvironment();
    this.engine.setScene(this.scene);
    this.engine.setCameraBase([0, 4.75, 1.52], [0, 0, 0.06], 41, 0.045);
    this.particles.clear();
    await initAct2Logic();
    if (act2State.compositeCvs) {
      this.relicTex.image = act2State.compositeCvs;
      this.relicTex.needsUpdate = true;
    }
    if (act2State.roughCvs) {
      this.roughTex.image = act2State.roughCvs;
      this.roughTex.needsUpdate = true;
    }
  }

  leave() {
    this.isDown = false;
    audioEngine.stopScrub();
    this.particles.clear();
  }

  uvToWorld(x720, y720) {
    const wx = ((x720 / ACT2_SIZE) - 0.5) * MAT_WORLD_SIZE;
    const wz = ((y720 / ACT2_SIZE) - 0.5) * MAT_WORLD_SIZE;
    return { x: wx, y: 0.04, z: wz };
  }

  spawnWorkshopParticles(kind, x720, y720, count) {
    const wp = this.uvToWorld(x720, y720);
    if (kind === 'foam') this.particles.spawnFoam(wp, count, this.engine.procedural);
    else if (kind === 'crumb') this.particles.spawnCrumbs(wp, count, this.engine.procedural);
    else this.particles.spawnSparkles(wp, count, 0.45, this.engine.procedural);
  }

  _clientTo720(clientX, clientY) {
    if (!this.relicMesh) return null;
    const hits = this.engine.raycastPoint(clientX, clientY, [this.relicMesh]);
    if (!hits.length || !hits[0].uv) return null;
    const uv = hits[0].uv;
    return {
      x: Math.max(0, Math.min(ACT2_SIZE - 1, uv.x * ACT2_SIZE)),
      y: Math.max(0, Math.min(ACT2_SIZE - 1, (1 - uv.y) * ACT2_SIZE))
    };
  }

  handlePointerDown(clientX, clientY) {
    const pt = this._clientTo720(clientX, clientY);
    if (!pt) return;
    audioEngine.init();
    this.isDown = true;
    act2State.isDown = true;
    this.lastX = pt.x;
    this.lastY = pt.y;
    act2State.ptrX = pt.x;
    act2State.ptrY = pt.y;
    this.lastMoveTs = performance.now();
    handleAct2ActionAt(pt.x, pt.y, 160);
  }

  handlePointerMove(clientX, clientY) {
    const pt = this._clientTo720(clientX, clientY);
    if (!pt) {
      act2State.ptrX = -1;
      act2State.ptrY = -1;
      return;
    }
    const now = performance.now();
    const dtSec = Math.max(0.008, (now - this.lastMoveTs) / 1000);
    const dist = Math.hypot(pt.x - this.lastX, pt.y - this.lastY);
    act2State.ptrX = pt.x;
    act2State.ptrY = pt.y;

    if (!this.isDown) {
      if (act2State.activeTool === 'loupe' || act2State.activeTool === 'uv') {
        handleInspectionHover(pt.x, pt.y, dtSec * 1000);
      }
      this.lastX = pt.x;
      this.lastY = pt.y;
      this.lastMoveTs = now;
      return;
    }

    const speed = dist / dtSec;
    const steps = Math.max(1, Math.ceil(dist / 12));
    for (let s = 1; s <= steps; s++) {
      const ix = this.lastX + ((pt.x - this.lastX) * s) / steps;
      const iy = this.lastY + ((pt.y - this.lastY) * s) / steps;
      handleAct2ActionAt(ix, iy, speed);
    }
    this.lastX = pt.x;
    this.lastY = pt.y;
    this.lastMoveTs = now;
  }

  handlePointerUp() {
    if (!this.isDown) return;
    this.isDown = false;
    act2State.isDown = false;
    audioEngine.stopScrub();
  }

  update(dt, now) {
    if (!this.meshesReady) return;
    const ep = gameState.episode;
    if (!ep) return;

    if (act2State.compositeDirty && act2State.compositeCvs) {
      this.relicTex.image = act2State.compositeCvs;
      this.relicTex.needsUpdate = true;
      act2State.compositeDirty = false;
    }
    if (act2State.roughDirty && act2State.roughCvs) {
      this.roughTex.image = act2State.roughCvs;
      this.roughTex.needsUpdate = true;
      act2State.roughDirty = false;
    }

    if (act2State.shineSweep > 0) {
      act2State.shineSweep = Math.max(0, act2State.shineSweep - dt * 1.4);
      this.sweepLight.intensity = Math.sin(act2State.shineSweep * Math.PI) * 14;
      this.sweepLight.position.x = (1 - act2State.shineSweep) * 4.4 - 2.2;
    } else {
      this.sweepLight.intensity = 0;
    }

    if (act2State.stampAnim > 0) {
      act2State.stampAnim = Math.max(0, act2State.stampAnim - dt * 3.8);
    }
    if (act2State.gradePopTimer > 0) {
      act2State.gradePopTimer = Math.max(0, act2State.gradePopTimer - dt);
    }

    if ((act2State.activeTool === 'loupe' || act2State.activeTool === 'uv') && act2State.ptrX >= 0) {
      handleInspectionHover(act2State.ptrX, act2State.ptrY, dt * 1000);
    }

    // 3D Wax Seal on Leather Mat Corner
    if (ep.workshop.playerStamp) {
      const sKey = ep.workshop.playerStamp === 'genuine' ? 'stamp_seal_genuine' : 'stamp_seal_replica';
      this.sealMesh.material.map = this.engine.getTexture(getAssetUrlByKey(sKey), true);
      this.sealMesh.material.needsUpdate = true;
      const sc = 1 + act2State.stampAnim * 0.75;
      this.sealMesh.scale.setScalar(sc);
      this.sealMesh.position.y = 0.048 + act2State.stampAnim * 0.35;
      this.sealMesh.visible = true;
    } else {
      this.sealMesh.visible = false;
    }

    // 3D Target Marker Rings (Surgery + Inspection)
    let mIdx = 0;
    const avgClean = (ep.workshop.grimeCleared + ep.workshop.patinaCleared) * 0.5;
    if ((avgClean >= 85 && !ep.workshop.surgeryDone) && getUnlockStage() >= 2) {
      for (let i = 0; i < act2State.surgeryTargets.length && mIdx < this.markerMeshes.length; i++) {
        if (act2State.surgeryDoneFlags[i]) continue;
        const wp = this.uvToWorld(act2State.surgeryTargets[i].x, act2State.surgeryTargets[i].y);
        const m = this.markerMeshes[mIdx++];
        m.position.set(wp.x, 0.055, wp.z);
        m.scale.setScalar(1 + Math.sin(now * 0.006 + i) * 0.14);
        m.material.color.setHex(0xfde047);
        m.visible = true;
      }
    }
    if (getUnlockStage() >= 1 && !ep.workshop.inspected && (avgClean >= 45 || act2State.activeTool === 'loupe' || act2State.activeTool === 'uv')) {
      if (mIdx < this.markerMeshes.length) {
        const spot = getActiveInspectionSpot();
        const wp = this.uvToWorld(spot.x + spot.w * 0.5, spot.y + spot.h * 0.5);
        const m = this.markerMeshes[mIdx++];
        m.position.set(wp.x, 0.058, wp.z);
        m.scale.setScalar(1.15 + Math.sin(now * 0.007) * 0.16);
        m.material.color.setHex(0x60a5fa);
        m.visible = true;
      }
    }
    for (; mIdx < this.markerMeshes.length; mIdx++) {
      this.markerMeshes[mIdx].visible = false;
    }

    // 3D Hovering Physical Tool Sprite or Onboarding Figure-8 Sponge
    const relic = CATALOG_V2.relics[ep.relicKey];
    const fam = relic?.materialFamily || 'mechanical';
    if (ep.workshop.grimeCleared < 12 && !act2State.isDown && act2State.activeTool === 'sponge') {
      const phase = now * 0.0026;
      const gx = 360 + Math.sin(phase) * 110;
      const gy = 360 + Math.sin(phase * 2) * 52;
      const wp = this.uvToWorld(gx, gy);
      this.toolMesh.material.map = this.engine.getTexture(getWorkshopToolImageUrl('sponge', fam), true);
      this.toolMesh.material.opacity = 0.92;
      this.toolMesh.material.needsUpdate = true;
      this.toolMesh.position.set(wp.x, 0.095, wp.z);
      this.toolMesh.rotation.z = Math.sin(phase * 2) * 0.25;
      this.toolMesh.visible = true;
    } else if (act2State.ptrX >= 0 && ['sponge', 'deep', 'polish', 'surgery'].includes(act2State.activeTool)) {
      const wp = this.uvToWorld(act2State.ptrX, act2State.ptrY);
      this.toolMesh.material.map = this.engine.getTexture(getWorkshopToolImageUrl(act2State.activeTool, fam), true);
      this.toolMesh.material.opacity = 0.95;
      this.toolMesh.material.needsUpdate = true;
      this.toolMesh.position.set(wp.x + 0.14, 0.095, wp.z + 0.12);
      this.toolMesh.rotation.z = this.isDown ? Math.sin(now * 0.028) * 0.24 : -0.14;
      this.toolMesh.visible = true;
    } else {
      this.toolMesh.visible = false;
    }

    this.particles.update(dt, this.engine.camera);
  }

  _worldProjectToScreen(worldX, worldY, worldZ, w, h) {
    const v = new window.THREE.Vector3(worldX, worldY, worldZ);
    v.project(this.engine.camera);
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
  }

  renderUI(ui, ctx, w, h) {
    const ep = gameState.episode;
    if (!ep) return;
    const relic = CATALOG_V2.relics[ep.relicKey];
    const fam = relic.materialFamily;
    const famMeta = CATALOG_V2.materialFamilies[fam];
    const wk = ep.workshop;
    const stage = getUnlockStage();
    const compact = w < 640 || h < 500;
    const portrait = w < h * 0.95;

    // 1. Live Optical 2.5x Brass/UV Loupe Aperture over Relic
    if ((act2State.activeTool === 'loupe' || act2State.activeTool === 'uv') && act2State.ptrX >= 0 && this.relicMesh) {
      const wp = this.uvToWorld(act2State.ptrX, act2State.ptrY);
      const scr = this._worldProjectToScreen(wp.x, 0.04, wp.z, w, h);
      const lensR = compact ? 52 : 68;
      const zoom = 2.4;
      const srcW = (lensR * 2) / zoom;
      const sx = act2State.ptrX - srcW * 0.5;
      const sy = act2State.ptrY - srcW * 0.5;

      ctx.save();
      ctx.beginPath();
      ctx.arc(scr.x, scr.y, lensR, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#241810';
      ctx.fillRect(scr.x - lensR, scr.y - lensR, lensR * 2, lensR * 2);
      if (act2State.compositeCvs) {
        ctx.drawImage(act2State.compositeCvs, sx, sy, srcW, srcW, scr.x - lensR, scr.y - lensR, lensR * 2, lensR * 2);
      }
      if (act2State.activeTool === 'uv') {
        ctx.fillStyle = 'rgba(109, 40, 217, 0.24)';
        ctx.fillRect(scr.x - lensR, scr.y - lensR, lensR * 2, lensR * 2);
        const spot = getActiveInspectionSpot();
        if (ep.outcome === 'counterfeit' && Math.hypot(act2State.ptrX - (spot.x + spot.w * 0.5), act2State.ptrY - (spot.y + spot.h * 0.5)) <= 78) {
          const uvDecal = getLoadedImage(getAssetUrlByKey('decal_uv_forgery'));
          if (uvDecal) {
            ctx.globalCompositeOperation = 'screen';
            ctx.drawImage(uvDecal, scr.x - 48, scr.y - 48, 96, 96);
          }
        }
      }
      ctx.restore();

      const bezelImg = getLoadedImage(getAssetUrlByKey(act2State.activeTool === 'uv' ? 'ui_loupe_uv_bezel' : 'ui_loupe_bezel'));
      if (bezelImg && bezelImg.naturalWidth > 0) {
        const bSz = lensR * 3.3;
        ctx.drawImage(bezelImg, scr.x - bSz * 0.5, scr.y - bSz * 0.5, bSz, bSz);
      }
    }

    // 2. Onboarding dashed figure-8 cue over center relic when grime < 12%
    if (wk.grimeCleared < 12 && !act2State.isDown && act2State.activeTool === 'sponge') {
      const cScr = this._worldProjectToScreen(0, 0.05, 0, w, h);
      const hintStr = t('act2.next_step_scrub');
      ui.recordText(hintStr);
      ctx.save();
      ctx.font = `900 ${compact ? 12 : 14}px ${FONT_SANS}`;
      const pillW = Math.min(w - 40, ctx.measureText(hintStr).width + 32);
      drawWoodPanel(ctx, cScr.x - pillW * 0.5, cScr.y + (compact ? 64 : 112), pillW, 30, { radius: 15, border: '#fde047' });
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hintStr, cScr.x, cScr.y + (compact ? 79 : 127));
      ctx.restore();
    }

    // 3. Left / Top Parchment Spec Card (Title, Grade Seal, 3 Compact Bars)
    const shortLandscape = !portrait && h < 480;
    const padX = compact ? 10 : 16;
    const topStart = shortLandscape ? 44 : compact ? 48 : 58;
    const specW = portrait ? w - padX * 2 : Math.min(258, Math.max(200, Math.round(w * 0.22)));
    const specH = portrait
      ? 104
      : shortLandscape
        ? (stage === 0 ? 132 : stage === 1 ? 176 : 202)
        : (stage === 0 ? 158 : stage === 1 ? 216 : 254);

    drawParchmentCard(ctx, padX, topStart, specW, specH, { radius: 12 });

    const title = pickText(relic.titles);
    const origin = stage === 0 ? t('act2.starter_tag') : pickText(relic.origins);
    ui.recordText(title);
    ui.recordText(origin);

    ctx.fillStyle = '#2a1a0d';
    ctx.font = `900 ${portrait || shortLandscape ? 12 : 14}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, padX + 12, topStart + (shortLandscape ? 16 : 20), specW - 58);
    ctx.fillStyle = '#715133';
    ctx.font = `700 10px ${FONT_SANS}`;
    ctx.fillText(origin, padX + 12, topStart + (shortLandscape ? 30 : 36), specW - 58);

    // Grade Badge
    const gradeCols = { S: '#ca8a04', A: '#15803d', B: '#2563eb', C: '#6b7280', D: '#57534e' };
    const popSc = act2State.gradePopTimer > 0 ? 1 + Math.sin((act2State.gradePopTimer / 0.45) * Math.PI) * 0.3 : 1;
    const gx = padX + specW - 26;
    const gy = topStart + (shortLandscape ? 22 : 26);
    ctx.save();
    ctx.translate(gx, gy);
    ctx.scale(popSc, popSc);
    const gHalf = shortLandscape ? 14 : 17;
    roundRectPath(ctx, -gHalf, -gHalf, gHalf * 2, gHalf * 2, 7);
    ctx.fillStyle = gradeCols[wk.grade] || '#57534e';
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${shortLandscape ? 15 : 17}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText(wk.grade, 0, 1);
    ctx.restore();

    // 3 Meters (horizontal row on portrait mobile, vertical stack on desktop)
    const meters = [
      { lbl: t('act2.grime'), pct: wk.grimeCleared, col: '#eab308' },
      { lbl: pickText(famMeta.patinaLabel), pct: wk.patinaCleared, col: '#38bdf8' },
      { lbl: t('act2.polish'), pct: wk.polishPct, col: '#34d399' }
    ];
    if (portrait) {
      const mw = (specW - 36) / 3;
      meters.forEach((m, i) => {
        const mx = padX + 12 + i * (mw + 6);
        const my = topStart + 58;
        ui.recordText(m.lbl);
        ctx.fillStyle = '#4e3721';
        ctx.font = `700 10px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(`${m.pct}%`, mx, my);
        roundRectPath(ctx, mx, my + 8, mw, 7, 4);
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        ctx.fill();
        roundRectPath(ctx, mx, my + 8, mw * (m.pct / 100), 7, 4);
        ctx.fillStyle = m.col;
        ctx.fill();
        ctx.fillStyle = '#5c4128';
        ctx.font = `600 9px ${FONT_SANS}`;
        ctx.fillText(m.lbl, mx, my + 24, mw);
      });
    } else {
      const meterY0 = shortLandscape ? 44 : 54;
      const meterStep = shortLandscape ? 24 : 32;
      meters.forEach((m, i) => {
        const my = topStart + meterY0 + i * meterStep;
        ui.recordText(m.lbl);
        ctx.fillStyle = '#4e3721';
        ctx.font = `700 ${shortLandscape ? 10 : 11}px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(m.lbl, padX + 12, my + 3, specW - 56);
        ctx.textAlign = 'right';
        ctx.fillText(`${m.pct}%`, padX + specW - 12, my + 3);
        roundRectPath(ctx, padX + 12, my + (shortLandscape ? 11 : 14), specW - 24, shortLandscape ? 6 : 7, 4);
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        ctx.fill();
        roundRectPath(ctx, padX + 12, my + (shortLandscape ? 11 : 14), (specW - 24) * (m.pct / 100), shortLandscape ? 6 : 7, 4);
        ctx.fillStyle = m.col;
        ctx.fill();
      });

      if (stage >= 1) {
        const obsStr = !wk.inspected
          ? t('act2.inspect_prompt')
          : ep.outcome === 'counterfeit'
            ? t('act2.inspect_fake', { flaw: pickText(relic.fakeFlaw) })
            : t('act2.inspect_real', { mark: pickText(relic.stampName) });
        ui.recordText(obsStr);
        ctx.fillStyle = wk.inspected ? (ep.outcome === 'counterfeit' ? '#b91c1c' : '#15803d') : '#6b4d2e';
        ctx.font = `700 ${shortLandscape ? 10 : 11}px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        const obsY = topStart + (shortLandscape ? 124 : 158);
        wrapLines(ctx, obsStr, specW - 24).slice(0, 2).forEach((l, i) => ctx.fillText(l, padX + 12, obsY + i * (shortLandscape ? 12 : 14)));
      }

      if (stage >= 2) {
        const gBtnH = shortLandscape ? 26 : 30;
        ui.drawButton('btn_act2_guide_toggle', padX + 12, topStart + specH - gBtnH - (shortLandscape ? 8 : 12), specW - 24, gBtnH, t('act2.guide_toggle'), {
          style: 'parchment',
          icon: 'loupe',
          fontSize: shortLandscape ? 10 : 11,
          onClick: () => toggleFieldGuide()
        });
      }
    }

    // Field Guide Popover if toggled open
    if (act2State.guideOpen) {
      const gw = Math.min(w - 24, 340);
      const gx = portrait ? (w - gw) * 0.5 : padX;
      const gy = topStart + specH + 8;
      drawParchmentCard(ctx, gx, gy, gw, 118, { radius: 10 });
      const auth = pickText(relic.fieldGuide.authenticRule);
      const fake = pickText(relic.fieldGuide.replicaRule);
      ui.recordText(auth);
      ui.recordText(fake);
      ctx.fillStyle = '#15803d';
      ctx.font = `700 11px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      wrapLines(ctx, auth, gw - 24).slice(0, 2).forEach((l, i) => ctx.fillText(l, gx + 12, gy + 22 + i * 15));
      ctx.fillStyle = '#b91c1c';
      wrapLines(ctx, fake, gw - 24).slice(0, 2).forEach((l, i) => ctx.fillText(l, gx + 12, gy + 66 + i * 15));
    }

    // Optional Affix / Hidden Cache Pill below left panel (desktop Stage 2+)
    if (!portrait && stage >= 2) {
      let badgeY = topStart + specH + (act2State.guideOpen ? 128 : (shortLandscape ? 6 : 10));
      const affixH = shortLandscape ? 30 : 38;
      const cacheH = shortLandscape ? 36 : 44;
      if (wk.inspected && CATALOG_V2.provenanceAffixes?.[ep.provenanceId] && badgeY + affixH <= h - 6) {
        const affix = CATALOG_V2.provenanceAffixes[ep.provenanceId];
        const aTxt = t('act2.affix_discovered', { label: pickText(affix.label) });
        ui.recordText(aTxt);
        drawWoodPanel(ctx, padX, badgeY, specW, affixH, { radius: 9, border: '#e0b354' });
        ctx.fillStyle = '#fde68a';
        ctx.font = `800 ${shortLandscape ? 10 : 11}px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(aTxt, padX + 10, badgeY + affixH * 0.5, specW - 20);
        badgeY += affixH + (shortLandscape ? 5 : 8);
      }
      if (wk.cacheFound && ep.hiddenCacheId && CATALOG_V2.hiddenCaches?.[ep.hiddenCacheId] && badgeY + cacheH <= h - 6) {
        const cDef = CATALOG_V2.hiddenCaches[ep.hiddenCacheId];
        const cTxt = t('act2.cache_found_banner', { title: pickText(cDef.title), amt: (wk.cacheBonus || 0).toLocaleString() });
        ui.recordText(cTxt);
        drawWoodPanel(ctx, padX, badgeY, specW, cacheH, { radius: 9, border: '#34d399' });
        const cImg = getLoadedImage(getCacheImageUrl(ep.hiddenCacheId));
        const cImgSz = shortLandscape ? 26 : 32;
        if (cImg && cImg.naturalWidth > 0) ctx.drawImage(cImg, padX + 8, badgeY + (cacheH - cImgSz) * 0.5, cImgSz, cImgSz);
        ctx.fillStyle = '#6ee7b7';
        ctx.font = `800 ${shortLandscape ? 9 : 10}px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        wrapLines(ctx, cTxt, specW - (cImgSz + 18)).slice(0, 2).forEach((l, i) => ctx.fillText(l, padX + cImgSz + 14, badgeY + (shortLandscape ? 12 : 16) + i * (shortLandscape ? 11 : 13)));
        badgeY += cacheH + (shortLandscape ? 5 : 8);
      }
      if (!crazyBridge.adsDisabled && wk.scratches > 0 && !wk.adScratchFixed) {
        const repH = shortLandscape ? 28 : 32;
        const repY = Math.min(badgeY + 2, h - repH - 10);
        ui.drawButton('btn_act2_repair_ad', padX, repY, specW, repH, t('act2.btn_repair_ad'), {
          style: 'indigo',
          fontSize: shortLandscape ? 10 : 11,
          onClick: () => requestWorkshopScratchRepairAd()
        });
      }
    }

    // 4. Right / Bottom Tactile Tool Rack & Stamp Panel
    const avgClean = (wk.grimeCleared + wk.patinaCleared) * 0.5;
    const nextToolId = getNextRecommendedTool(ep);
    const surgeryIcon = fam === 'mechanical' ? 'gavel' : fam === 'ceramic_jade' ? 'star' : 'check';

    const tools = [
      { id: 'sponge', label: t('act2.tool_sponge'), visible: true },
      { id: 'deep', label: pickText(famMeta.deepTool), visible: stage >= 1 || wk.grimeCleared >= 95 || act2State.activeTool === 'deep' },
      { id: 'polish', label: t('act2.tool_polish'), visible: stage >= 1 || wk.patinaCleared >= 95 || act2State.activeTool === 'polish' },
      { id: 'surgery', label: pickText(famMeta.surgeryLabel), locked: avgClean < 85 && !wk.surgeryDone, visible: stage >= 2, ico: surgeryIcon },
      { id: 'loupe', label: t('act2.tool_loupe'), visible: stage >= 1, ico: 'loupe' },
      { id: 'uv', label: t('act2.tool_uv'), visible: stage >= 2, ico: 'loupe' }
    ].filter((tl) => tl.visible);

    const readyStamp = stage > 0 || wk.polishPct >= 75 || !!wk.playerStamp;

    if (portrait) {
      // Portrait Mobile Bottom Dock: fits 100% cleanly inside 360x540 with zero clipping!
      const dockW = w - padX * 2;
      const toolRowH = 54;
      const stampRowH = readyStamp ? 42 : 0;
      const dockH = toolRowH + (readyStamp ? stampRowH + 16 : 12);
      const dockY = h - dockH - 8;
      drawWoodPanel(ctx, padX, dockY, dockW, dockH, { radius: 12, rivets: true });

      const tGap = 5;
      const tW = (dockW - 16 - tGap * Math.max(0, tools.length - 1)) / Math.max(1, tools.length);
      tools.forEach((tl, idx) => {
        const tx = padX + 8 + idx * (tW + tGap);
        const ty = dockY + 6;
        const active = act2State.activeTool === tl.id;
        const pulse = nextToolId === tl.id && !active;
        ui.drawButton(`btn_ws_tool_${tl.id}`, tx, ty, tW, 46, '', {
          style: active ? 'brass' : 'slate',
          selected: active,
          pulse,
          disabled: !!tl.locked,
          onClick: () => selectWorkshopTool(tl.id)
        });
        const tImg = getLoadedImage(getWorkshopToolImageUrl(tl.id, fam));
        if (tImg && tImg.naturalWidth > 0) {
          ctx.drawImage(tImg, tx + tW * 0.5 - 11, ty + 4, 22, 22);
        }
        ui.recordText(tl.label);
        ctx.fillStyle = active ? '#1d1206' : tl.locked ? '#7c6e5c' : '#f5ead7';
        ctx.font = `800 8.5px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let shortLbl = String(tl.label || '');
        const maxLw = Math.max(18, tW - 6);
        while (shortLbl.length > 2 && ctx.measureText(shortLbl).width > maxLw) {
          shortLbl = shortLbl.slice(0, -2) + '…';
        }
        ctx.fillText(shortLbl, tx + tW * 0.5, ty + 36);
      });

      if (readyStamp) {
        const sy = dockY + toolRowH + 10;
        const showRep = stage >= 1;
        if (showRep) {
          const bw = (dockW - 28) / 3;
          ui.drawButton('btn_stamp_genuine', padX + 8, sy, bw, 36, t('act2.stamp_real'), {
            style: wk.playerStamp === 'genuine' ? 'brass' : 'emerald',
            selected: wk.playerStamp === 'genuine',
            fontSize: 10,
            onClick: () => stampRelicDecision('genuine')
          });
          ui.drawButton('btn_stamp_replica', padX + 14 + bw, sy, bw, 36, t('act2.stamp_fake'), {
            style: wk.playerStamp === 'replica' ? 'brass' : 'crimson',
            selected: wk.playerStamp === 'replica',
            fontSize: 10,
            onClick: () => stampRelicDecision('replica')
          });
          ui.drawButton('btn_act2_counter', padX + 20 + bw * 2, sy, bw, 36, t('act2.go_counter'), {
            style: 'emerald',
            disabled: !wk.playerStamp,
            pulse: !!wk.playerStamp,
            fontSize: 10,
            onClick: () => completeWorkshopToCounter()
          });
        } else {
          const bw = (dockW - 22) * 0.5;
          ui.drawButton('btn_stamp_genuine', padX + 8, sy, bw, 36, t('act2.stamp_real'), {
            style: wk.playerStamp === 'genuine' ? 'brass' : 'emerald',
            selected: wk.playerStamp === 'genuine',
            pulse: !wk.playerStamp,
            fontSize: 11,
            onClick: () => stampRelicDecision('genuine')
          });
          ui.drawButton('btn_act2_counter', padX + 14 + bw, sy, bw, 36, t('act2.go_counter'), {
            style: 'emerald',
            disabled: !wk.playerStamp,
            pulse: !!wk.playerStamp,
            fontSize: 11,
            onClick: () => completeWorkshopToCounter()
          });
        }
      }
      return;
    }

    // Desktop / Landscape Right Floating Walnut Rack
    const rackW = shortLandscape
      ? Math.min(264, Math.max(226, Math.round(w * 0.28)))
      : Math.min(276, Math.max(216, Math.round(w * 0.24)));
    const rackX = w - padX - rackW;
    const tCols = shortLandscape && tools.length > 4 ? 3 : 2;
    const tGap = shortLandscape ? 5 : 8;
    const tPadX = shortLandscape ? 8 : 12;
    const tPadY = shortLandscape ? 7 : 10;
    const tBtnW = (rackW - tPadX * 2 - tGap * (tCols - 1)) / tCols;
    const tBtnH = shortLandscape ? 44 : (compact ? 52 : 66);
    const tRows = Math.ceil(tools.length / tCols);
    const toolBoxH = tRows * tBtnH + Math.max(0, tRows - 1) * tGap + tPadY * 2;

    drawWoodPanel(ctx, rackX, topStart, rackW, toolBoxH, { radius: 12, rivets: true });
    tools.forEach((tl, idx) => {
      const col = idx % tCols;
      const row = Math.floor(idx / tCols);
      const bx = rackX + tPadX + col * (tBtnW + tGap);
      const by = topStart + tPadY + row * (tBtnH + tGap);
      const active = act2State.activeTool === tl.id;
      const pulse = nextToolId === tl.id && !active;

      ui.drawButton(`btn_ws_tool_${tl.id}`, bx, by, tBtnW, tBtnH, '', {
        style: active ? 'brass' : 'slate',
        selected: active,
        pulse,
        disabled: !!tl.locked,
        onClick: () => selectWorkshopTool(tl.id)
      });

      const tImg = getLoadedImage(getWorkshopToolImageUrl(tl.id, fam));
      const icoSz = shortLandscape ? 20 : (compact ? 24 : 30);
      if (tImg && tImg.naturalWidth > 0) {
        ctx.drawImage(tImg, bx + tBtnW * 0.5 - icoSz * 0.5, by + (shortLandscape ? 3 : 4), icoSz, icoSz);
      }
      ui.recordText(tl.label);
      ctx.fillStyle = active ? '#1d1206' : tl.locked ? '#7c6e5c' : '#f5ead7';
      ctx.font = `800 ${shortLandscape ? 9 : (compact ? 10 : 11)}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let drawLbl = String(tl.label || '');
      const maxLw = Math.max(20, tBtnW - 8);
      while (drawLbl.length > 2 && ctx.measureText(drawLbl).width > maxLw) {
        drawLbl = drawLbl.slice(0, -2) + '…';
      }
      ctx.fillText(drawLbl, bx + tBtnW * 0.5, by + tBtnH - (shortLandscape ? 9 : 11));
    });

    let nextY = topStart + toolBoxH + (shortLandscape ? 6 : 8);

    // Surgery action panel (Stage 2+ and >=85% clean)
    if (stage >= 2 && avgClean >= 85 && !wk.surgeryDone) {
      const doneCnt = act2State.surgeryDoneFlags.filter(Boolean).length;
      const totCnt = act2State.surgeryDoneFlags.length;
      const allDone = totCnt > 0 && doneCnt === totCnt;
      const needBtn = fam === 'mechanical' || fam === 'electronics';
      const sH = shortLandscape ? (needBtn ? 60 : 34) : (needBtn ? 76 : 44);
      drawWoodPanel(ctx, rackX, nextY, rackW, sH, { radius: 10, border: '#fde047' });
      const hintKey =
        fam === 'mechanical'
          ? 'act2.surgery_mech_hint'
          : fam === 'ceramic_jade'
            ? 'act2.surgery_cer_hint'
            : fam === 'canvas_wood'
              ? 'act2.surgery_can_hint'
              : 'act2.surgery_ele_hint';
      const hTxt = `${t(hintKey)} (${doneCnt}/${totCnt})`;
      ui.recordText(hTxt);
      ctx.fillStyle = '#fde68a';
      ctx.font = `700 ${shortLandscape ? 9.5 : 10}px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      wrapLines(ctx, hTxt, rackW - 18).slice(0, 2).forEach((l, i) => ctx.fillText(l, rackX + 9, nextY + (shortLandscape ? 10 : 14) + i * (shortLandscape ? 11 : 13)));

      if (needBtn) {
        const bLbl = fam === 'mechanical' ? t('act2.surgery_mech_btn') : t('act2.surgery_ele_btn');
        ui.drawButton('btn_act2_surgery_final', rackX + 9, nextY + (shortLandscape ? 30 : 38), rackW - 18, shortLandscape ? 24 : 30, bLbl, {
          style: 'brass',
          disabled: !allDone,
          pulse: allDone,
          fontSize: shortLandscape ? 10 : 11,
          onClick: () => triggerSurgeryFinalAction()
        });
      }
      nextY += sH + (shortLandscape ? 6 : 8);
    }

    // Stamp & Sell Box
    if (readyStamp) {
      const stampBtnH = shortLandscape ? 28 : 36;
      const counterBtnH = shortLandscape ? 30 : 38;
      const sPad = shortLandscape ? 7 : 10;
      const sGap = shortLandscape ? 6 : 8;
      const boxH = sPad * 2 + stampBtnH + sGap + counterBtnH + 4;
      const boxY = Math.min(nextY, h - boxH - 6);
      drawWoodPanel(ctx, rackX, boxY, rackW, boxH, { radius: 12, rivets: true });
      if (stage >= 1) {
        const bw = (rackW - sPad * 2 - sGap) * 0.5;
        ui.drawButton('btn_stamp_genuine', rackX + sPad, boxY + sPad, bw, stampBtnH, t('act2.stamp_real'), {
          style: wk.playerStamp === 'genuine' ? 'brass' : 'slate',
          selected: wk.playerStamp === 'genuine',
          pulse: !wk.playerStamp && (stage === 0 || wk.inspected),
          fontSize: shortLandscape ? 10 : 11,
          onClick: () => stampRelicDecision('genuine')
        });
        ui.drawButton('btn_stamp_replica', rackX + sPad + sGap + bw, boxY + sPad, bw, stampBtnH, t('act2.stamp_fake'), {
          style: wk.playerStamp === 'replica' ? 'brass' : 'slate',
          selected: wk.playerStamp === 'replica',
          fontSize: shortLandscape ? 10 : 11,
          onClick: () => stampRelicDecision('replica')
        });
      } else {
        ui.drawButton('btn_stamp_genuine', rackX + sPad, boxY + sPad, rackW - sPad * 2, stampBtnH, t('act2.stamp_real'), {
          style: wk.playerStamp === 'genuine' ? 'brass' : 'emerald',
          selected: wk.playerStamp === 'genuine',
          pulse: !wk.playerStamp,
          fontSize: shortLandscape ? 11 : 12,
          onClick: () => stampRelicDecision('genuine')
        });
      }
      ui.drawButton('btn_act2_counter', rackX + sPad, boxY + sPad + stampBtnH + sGap, rackW - sPad * 2, counterBtnH, t('act2.go_counter'), {
        style: 'emerald',
        icon: 'arrow_right',
        disabled: !wk.playerStamp,
        pulse: !!wk.playerStamp,
        fontSize: shortLandscape ? 11 : 12,
        onClick: () => completeWorkshopToCounter()
      });
    }
  }
}
