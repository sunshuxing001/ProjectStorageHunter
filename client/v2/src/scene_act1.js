// Three.js 3D Atmospheric Storage Locker Bay + Pure Canvas 2D Auction HUD
import { CATALOG_V2 } from './catalog_data.js';
import { getAssetUrlByKey, getRelicImageUrl, isRelicSidewaysFlatlay, getLoadedImage } from './assets.js';
import { t, pickText } from './i18n.js';
import { audioEngine } from './audio.js';
import { crazyBridge } from './sdk.js';
import {
  gameState,
  getUnlockStage,
  isChapterUnlocked,
  getHighestUnlockedChapterIdx
} from './state.js';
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
  act1Runtime,
  isTutorialAuction,
  startNewAuctionInChapter,
  trySwitchChapter,
  initAct1Logic,
  tickAct1Logic,
  setFlashlightNorm,
  playerBid,
  getBuyoutPrice,
  playerBuyout,
  playerPass,
  triggerXrayScan,
  pullTarpOpen,
  requestEmptyLockerRefundAd,
  proceedFromAct1,
  getAct1CluesInfo
} from './logic_act1.js';

const BAY_W = 4.6;
const BAY_H = 3.1;
const BAY_CY = 0.05;
const RAY_PLANE_Z = -0.55;
const FLASH_ORIGIN = { x: 0.34, y: -0.42, z: 3.9 };

const RIVAL_MOOD_TAG_MAP = {
  skeptical: ['act1.tag_skeptic', '#fb923c'],
  snipe: ['act1.tag_snipe', '#ef4444'],
  hype: ['act1.tag_hype', '#a855f7'],
  sweat: ['act1.tag_sweat', '#f97316'],
  whale: ['act1.tag_whale', '#eab308'],
  lurk: ['act1.tag_lurk', '#94a3b8']
};

export class SceneAct1 {
  constructor(engine) {
    this.engine = engine;
    const THREE = window.THREE;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090b10);
    this.scene.fog = new THREE.FogExp2(0x090b10, 0.082);

    this.particles = new Particle3DSystem(this.scene);
    this.meshesReady = false;

    this.hemiLight = null;
    this.overheadLight = null;
    this.bulbMesh = null;
    this.flashlight = null;
    this.flashTarget = null;
    this.beamCone = null;
    this.revealLight = null;

    this.rayPlane = null;
    this.shutterGroup = null;
    this.tarpMesh = null;
    this.relicMesh = null;
    this.crateGroup = null;
    this.trunkGroup = null;
    this.beaconMeshes = [];
    this.dustMotes = [];

    this._lastRelicUrl = '';
    this._tarpRevealAnim = 0;
  }

  _createHazardStripeTex() {
    const THREE = window.THREE;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#d99b1e';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#181410';
    for (let x = -64; x < 320; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 64);
      ctx.lineTo(x + 18, 64);
      ctx.lineTo(x + 42, 0);
      ctx.lineTo(x + 24, 0);
      ctx.closePath();
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    return tex;
  }

  _createBeamGradientTex() {
    const THREE = window.THREE;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, 'rgba(255, 232, 175, 0.16)');
    g.addColorStop(0.45, 'rgba(255, 224, 155, 0.065)');
    g.addColorStop(1, 'rgba(255, 210, 120, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createTarpCanvasTex() {
    const THREE = window.THREE;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2d332d';
    ctx.fillRect(0, 0, 256, 256);

    // Matte woven canvas crosshatch threads
    for (let y = 0; y < 256; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(18, 20, 17, 0.36)' : 'rgba(84, 92, 76, 0.14)';
      ctx.fillRect(0, y, 256, 1);
    }
    for (let x = 0; x < 256; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(16, 18, 15, 0.28)' : 'rgba(78, 86, 70, 0.12)';
      ctx.fillRect(x, 0, 1, 256);
    }

    // Organic folded crease shadows & dusty warehouse smudges
    for (let i = 0; i < 14; i++) {
      const gx = (i * 53) % 256;
      const gy = (i * 89) % 256;
      const gr = ctx.createRadialGradient(gx, gy, 4, gx, gy, 36 + (i % 4) * 14);
      gr.addColorStop(0, i % 2 === 0 ? 'rgba(12, 14, 11, 0.42)' : 'rgba(110, 102, 82, 0.18)');
      gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, 256, 256);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.5, 2.5);
    return tex;
  }

  _createConcreteTex() {
    const THREE = window.THREE;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2d3138';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const shade = 34 + ((i * 37) % 28);
      ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
      ctx.fillRect((i * 83) % 256, (i * 149) % 256, 3, 3);
    }
    ctx.strokeStyle = 'rgba(10, 12, 16, 0.25)';
    ctx.lineWidth = 2;
    for (let y = 64; y < 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  _buildEnvironment() {
    if (this.meshesReady) return;
    this.meshesReady = true;
    const THREE = window.THREE;
    const { woodTex, shutterBumpTex } = this.engine.procedural;
    const concreteTex = this._createConcreteTex();

    // 1. Atmospheric Lighting
    this.hemiLight = new THREE.HemisphereLight(0x88a4cc, 0x1a1512, 0.42);
    this.scene.add(this.hemiLight);

    this.overheadLight = new THREE.PointLight(0xffcf82, 4.2, 10, 1.35);
    this.overheadLight.position.set(0, 1.44, -0.45);
    this.overheadLight.castShadow = false;
    this.scene.add(this.overheadLight);

    // Reveal Rim Light (illuminates relic when tarp opens)
    this.revealLight = new THREE.PointLight(0xffe6a6, 0, 6.5, 1.2);
    this.revealLight.position.set(0, 0.65, 0.45);
    this.scene.add(this.revealLight);

    // Interactive 3D Raycasted Flashlight SpotLight
    this.flashTarget = new THREE.Object3D();
    this.flashTarget.position.set(0, 0, RAY_PLANE_Z);
    this.scene.add(this.flashTarget);

    this.flashlight = new THREE.SpotLight(0xffe7b8, 75, 17, 0.35, 0.72, 1.35);
    this.flashlight.position.set(FLASH_ORIGIN.x, FLASH_ORIGIN.y, FLASH_ORIGIN.z);
    this.flashlight.target = this.flashTarget;
    this.flashlight.castShadow = true;
    this.flashlight.shadow.mapSize.width = 1024;
    this.flashlight.shadow.mapSize.height = 1024;
    this.flashlight.shadow.bias = -0.0005;
    this.scene.add(this.flashlight);

    // Soft Additive Volumetric Flashlight Beam Cone
    const coneGeo = new THREE.ConeGeometry(0.92, 1.0, 28, 1, true);
    coneGeo.translate(0, -0.5, 0);
    coneGeo.rotateX(-Math.PI / 2);
    const coneMat = new THREE.MeshBasicMaterial({
      map: this._createBeamGradientTex(),
      color: 0xffe5a8,
      transparent: true,
      opacity: 0.085,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.beamCone = new THREE.Mesh(coneGeo, coneMat);
    this.beamCone.position.set(FLASH_ORIGIN.x, FLASH_ORIGIN.y, FLASH_ORIGIN.z);
    this.scene.add(this.beamCone);

    // 2. Storage Bay Architecture (Recessed Back Wall, Concrete Side Walls, Floor, Overhead Beam)
    const wallMat = new THREE.MeshStandardMaterial({
      map: concreteTex,
      color: 0x5c626d,
      roughness: 0.9,
      metalness: 0.08
    });
    const floorMat = new THREE.MeshStandardMaterial({
      map: concreteTex,
      color: 0x454952,
      roughness: 0.86,
      metalness: 0.06
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x262a33,
      roughness: 0.48,
      metalness: 0.72
    });

    const backTex = this.engine.getTexture(getAssetUrlByKey('scene_locker'), true);
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(BAY_W, BAY_H),
      new THREE.MeshStandardMaterial({
        map: backTex,
        color: 0xdcd6cc,
        roughness: 0.88,
        metalness: 0.05
      })
    );
    backWall.position.set(0, BAY_CY, -1.85);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    // Side concrete walls
    const sideGeo = new THREE.PlaneGeometry(2.5, BAY_H + 0.1);
    const leftWall = new THREE.Mesh(sideGeo, wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-BAY_W * 0.5, BAY_CY, -0.6);
    leftWall.receiveShadow = true;
    this.scene.add(leftWall);

    const rightWall = new THREE.Mesh(sideGeo, wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(BAY_W * 0.5, BAY_CY, -0.6);
    rightWall.receiveShadow = true;
    this.scene.add(rightWall);

    // Concrete floor extending out into the yard apron
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 7.5), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, BAY_CY - BAY_H * 0.5, 1.2);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Ceiling
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(BAY_W + 0.2, 2.5), wallMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, BAY_CY + BAY_H * 0.5, -0.6);
    this.scene.add(ceiling);

    // Overhead bay bulb cage fixture
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.14, 14, 1, true), steelMat);
    lampShade.position.set(0, BAY_CY + BAY_H * 0.5 - 0.07, -0.45);
    this.scene.add(lampShade);
    this.bulbMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffe2a4 })
    );
    this.bulbMesh.position.set(0, BAY_CY + BAY_H * 0.5 - 0.14, -0.45);
    this.scene.add(this.bulbMesh);

    // Heavy overhead I-beam lintel & side concrete pilasters framing the bay doorway
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(12, 0.42, 0.36), steelMat);
    lintel.position.set(0, BAY_CY + BAY_H * 0.5 + 0.16, 0.42);
    this.scene.add(lintel);

    const facadeLeft = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.2, 0.36), wallMat);
    facadeLeft.position.set(-BAY_W * 0.5 - 2.1, BAY_CY + 0.5, 0.42);
    this.scene.add(facadeLeft);

    const facadeRight = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.2, 0.36), wallMat);
    facadeRight.position.set(BAY_W * 0.5 + 2.1, BAY_CY + 0.5, 0.42);
    this.scene.add(facadeRight);

    const facadeTop = new THREE.Mesh(new THREE.BoxGeometry(12, 2.4, 0.36), wallMat);
    facadeTop.position.set(0, BAY_CY + BAY_H * 0.5 + 1.5, 0.42);
    this.scene.add(facadeTop);

    // Steel doorway channel guides
    const trackGeo = new THREE.BoxGeometry(0.12, BAY_H + 0.1, 0.16);
    const leftTrack = new THREE.Mesh(trackGeo, steelMat);
    leftTrack.position.set(-BAY_W * 0.5 + 0.05, BAY_CY, 0.32);
    this.scene.add(leftTrack);
    const rightTrack = new THREE.Mesh(trackGeo, steelMat);
    rightTrack.position.set(BAY_W * 0.5 - 0.05, BAY_CY, 0.32);
    this.scene.add(rightTrack);

    // 3. 3D Wooden Salvage Crates (Left Bay)
    const floorY = BAY_CY - BAY_H * 0.5;
    const crateMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      bumpMap: woodTex,
      bumpScale: 0.025,
      color: 0xb88f62,
      roughness: 0.84,
      metalness: 0.04
    });
    const crateTrimMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      color: 0x8a613a,
      roughness: 0.82,
      metalness: 0.08
    });
    this.crateGroup = new THREE.Group();
    const crateMain = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.78, 0.86), crateMat);
    crateMain.position.set(-1.38, floorY + 0.39, -0.78);
    crateMain.rotation.y = 0.16;
    crateMain.castShadow = true;
    crateMain.receiveShadow = true;
    this.crateGroup.add(crateMain);

    const crateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.12, 0.90), crateTrimMat);
    crateFrame.position.set(-1.38, floorY + 0.74, -0.78);
    crateFrame.rotation.y = 0.16;
    this.crateGroup.add(crateFrame);

    const crateTop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.46, 0.54), crateMat);
    crateTop.position.set(-1.52, floorY + 1.01, -0.95);
    crateTop.rotation.y = -0.22;
    crateTop.castShadow = true;
    crateTop.receiveShadow = true;
    this.crateGroup.add(crateTop);
    this.scene.add(this.crateGroup);

    // 4. 3D Vintage Travel Trunk / Case (Right Bay)
    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x5c3621,
      roughness: 0.62,
      metalness: 0.12
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd9a84e,
      roughness: 0.28,
      metalness: 0.85
    });
    this.trunkGroup = new THREE.Group();
    const trunkBody = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.58, 0.68), leatherMat);
    trunkBody.position.set(1.36, floorY + 0.29, -0.74);
    trunkBody.rotation.y = -0.24;
    trunkBody.castShadow = true;
    trunkBody.receiveShadow = true;
    this.trunkGroup.add(trunkBody);

    // Brass straps & clasps on trunk
    for (const sx of [-0.28, 0.28]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.60, 0.71), brassMat);
      strap.position.set(1.36 + Math.cos(-0.24) * sx, floorY + 0.29, -0.74 - Math.sin(-0.24) * sx);
      strap.rotation.y = -0.24;
      this.trunkGroup.add(strap);
    }
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.05), brassMat);
    clasp.position.set(1.28, floorY + 0.36, -0.40);
    clasp.rotation.y = -0.24;
    this.trunkGroup.add(clasp);

    // Stacked small brass-rimmed satchel on top of trunk
    const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.42), leatherMat);
    satchel.position.set(1.44, floorY + 0.72, -0.84);
    satchel.rotation.y = 0.14;
    satchel.castShadow = true;
    satchel.receiveShadow = true;
    this.trunkGroup.add(satchel);
    this.scene.add(this.trunkGroup);

    // 5. 3D Peeking Relic Plane (Center Bay behind Tarp)
    this.relicMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.58, 1.58),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.5,
        metalness: 0.18,
        transparent: true,
        alphaTest: 0.06,
        side: THREE.DoubleSide
      })
    );
    this.relicMesh.position.set(0.02, floorY + 0.92, -0.96);
    this.relicMesh.castShadow = false;
    this.scene.add(this.relicMesh);

    // 6. 3D Draped Tarp Mound (Covers lower front of relic until tarp_revealed)
    const tarpTex = this._createTarpCanvasTex();
    const tarpGeo = new THREE.SphereGeometry(0.74, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.54);
    const posAttr = tarpGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const vz = posAttr.getZ(i);
      const ridge = Math.sin(vx * 9.0 + vz * 5.2) * 0.055 + Math.cos(vx * 4.5 - vz * 7.5) * 0.042;
      const slump = vy > 0.12 ? -0.05 * Math.cos(vx * 5.5) : 0;
      const sx = vx * 1.24 + ridge * 0.85;
      const sy = Math.max(0, vy * 0.62 + slump + Math.abs(ridge) * 0.35);
      const sz = vz * 0.84 + ridge * 0.5;
      posAttr.setXYZ(i, sx, sy, sz);
    }
    tarpGeo.computeVertexNormals();
    const tarpMat = new THREE.MeshStandardMaterial({
      map: tarpTex,
      bumpMap: tarpTex,
      bumpScale: 0.045,
      color: 0x6b7064,
      roughness: 0.98,
      metalness: 0.0,
      side: THREE.DoubleSide
    });
    this.tarpMesh = new THREE.Mesh(tarpGeo, tarpMat);
    this.tarpMesh.position.set(-0.06, floorY - 0.02, -0.66);
    this.tarpMesh.castShadow = true;
    this.tarpMesh.receiveShadow = true;
    this.scene.add(this.tarpMesh);

    // 7. Animated 3D Corrugated Steel Rolling Shutter
    this.shutterGroup = new THREE.Group();
    const shutBump = shutterBumpTex.clone();
    shutBump.repeat.set(2, 4);
    shutBump.needsUpdate = true;
    const shutterMat = new THREE.MeshStandardMaterial({
      color: 0x5c6470,
      bumpMap: shutBump,
      bumpScale: 0.09,
      roughness: 0.44,
      metalness: 0.78
    });
    const shutterDoor = new THREE.Mesh(new THREE.BoxGeometry(BAY_W + 0.08, BAY_H, 0.08), shutterMat);
    shutterDoor.castShadow = true;
    shutterDoor.receiveShadow = true;
    this.shutterGroup.add(shutterDoor);

    const hazardBar = new THREE.Mesh(
      new THREE.BoxGeometry(BAY_W + 0.1, 0.18, 0.11),
      new THREE.MeshStandardMaterial({
        map: this._createHazardStripeTex(),
        roughness: 0.55,
        metalness: 0.25
      })
    );
    hazardBar.position.set(0, -BAY_H * 0.5 + 0.09, 0.01);
    this.shutterGroup.add(hazardBar);

    const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.14), steelMat);
    handleBar.position.set(0, -BAY_H * 0.5 + 0.22, 0.06);
    this.shutterGroup.add(handleBar);

    this.shutterGroup.position.set(0, BAY_CY, 0.28);
    this.scene.add(this.shutterGroup);

    // 8. Invisible Raycast Plane aligned exactly with normalized 0..1 locker space
    this.rayPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(BAY_W, BAY_H),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.rayPlane.position.set(0, BAY_CY, RAY_PLANE_Z);
    this.scene.add(this.rayPlane);

    // 9. 3 Glowing 3D Hotspot Beacon Rings
    for (let i = 0; i < 3; i++) {
      const grp = new THREE.Group();
      const outer = new THREE.Mesh(
        new THREE.RingGeometry(0.11, 0.155, 28),
        new THREE.MeshBasicMaterial({
          color: 0xf7d98b,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      const inner = new THREE.Mesh(
        new THREE.CircleGeometry(0.055, 18),
        new THREE.MeshBasicMaterial({
          color: 0xffeeb3,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      grp.add(outer);
      grp.add(inner);
      grp.userData = { outer, inner };
      grp.visible = false;
      this.scene.add(grp);
      this.beaconMeshes.push(grp);
    }

    // 10. Floating Atmospheric Warehouse Dust Motes
    const moteGeo = new THREE.SphereGeometry(0.014, 6, 6);
    const moteMat = new THREE.MeshBasicMaterial({
      color: 0xffe8b0,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(moteGeo, moteMat);
      m.position.set(
        (Math.random() - 0.5) * 3.8,
        (Math.random() - 0.5) * 2.2,
        -1.2 + Math.random() * 1.4
      );
      m.userData = {
        bx: m.position.x,
        by: m.position.y,
        phase: Math.random() * Math.PI * 2,
        spd: 0.4 + Math.random() * 0.6
      };
      this.scene.add(m);
      this.dustMotes.push(m);
    }
  }

  _normToBayWorld(nx, ny, z = RAY_PLANE_Z) {
    return {
      x: (nx - 0.5) * BAY_W,
      y: (0.5 - ny) * BAY_H + BAY_CY,
      z
    };
  }

  _syncRelicMesh() {
    const ep = gameState.episode;
    if (!ep || !this.relicMesh) return;
    const isEmpty = ep.outcome === 'empty_junk';
    const url = isEmpty ? getAssetUrlByKey('prop_salvage') : getRelicImageUrl(ep.relicKey);
    if (url !== this._lastRelicUrl) {
      this._lastRelicUrl = url;
      const tex = this.engine.getTexture(url, true);
      this.relicMesh.material.map = tex;
      this.relicMesh.material.needsUpdate = true;
    }
    this.relicMesh.rotation.z = !isEmpty && isRelicSidewaysFlatlay(ep.relicKey) ? -Math.PI / 2 : 0;
  }

  async enter() {
    this._buildEnvironment();
    this.engine.setScene(this.scene);
    this.engine.setCameraBase([0, 0.28, 5.2], [0, -0.08, -0.8], 42, 0.06);
    this.engine.camera.position.set(0, 0.28, 5.2);
    this.engine.camera.lookAt(0, -0.08, -0.8);
    this.engine.camera.updateMatrixWorld();
    this.particles.clear();
    this._tarpRevealAnim = 0;
    initAct1Logic();
    this._syncRelicMesh();
  }

  leave() {
    this.particles.clear();
  }

  triggerGavelSlam() {
    this.engine.addShake(0.65);
    this.particles.spawnSparkles({ x: 0, y: 0.25, z: -0.2 }, 8, 0.9, this.engine.procedural);
  }

  projectHotspotToScreen(idx = 0) {
    const ep = gameState.episode;
    if (!ep) return null;
    const relic = CATALOG_V2.relics[ep.relicKey];
    const hs = relic?.auctionClues?.hotspots?.[idx];
    if (!hs) return null;
    this.engine.camera.updateMatrixWorld();
    const wp = this._normToBayWorld(hs.x, hs.y, RAY_PLANE_Z);
    const v = new window.THREE.Vector3(wp.x, wp.y, wp.z);
    v.project(this.engine.camera);
    const rect = this.engine.canvas.getBoundingClientRect();
    const w = rect.width || this.engine.width;
    const h = rect.height || this.engine.height;
    return {
      x: (rect.left || 0) + (v.x * 0.5 + 0.5) * w,
      y: (rect.top || 0) + (-v.y * 0.5 + 0.5) * h
    };
  }

  _updateBeamFromClient(clientX, clientY) {
    if (!this.rayPlane || act1Runtime.stageOverlay !== 'none') return;
    const hits = this.engine.raycastPoint(clientX, clientY, [this.rayPlane]);
    if (hits.length > 0 && hits[0].uv) {
      setFlashlightNorm(hits[0].uv.x, 1 - hits[0].uv.y, true);
      return;
    }
    const rect = this.engine.canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const nx = (clientX - rect.left) / rect.width;
      const ny = (clientY - rect.top) / rect.height;
      setFlashlightNorm(nx, ny, true);
    }
  }

  handlePointerDown(clientX, clientY) {
    audioEngine.init();
    if (act1Runtime.chapterDrawerOpen) {
      act1Runtime.chapterDrawerOpen = false;
    }
    this._updateBeamFromClient(clientX, clientY);
  }

  handlePointerMove(clientX, clientY) {
    this._updateBeamFromClient(clientX, clientY);
  }

  handlePointerUp() {}

  update(dt, now, paused = false) {
    if (!this.meshesReady) return;
    tickAct1Logic(dt, now, paused);

    const ep = gameState.episode;
    if (!ep) return;
    this._syncRelicMesh();

    const isBlackout = ep.mutatorId === 'blackout';
    const isRevealed = act1Runtime.stageOverlay === 'tarp_revealed';

    // Lighting adaptation for Blackout mutator & Tarp Reveal
    if (this.hemiLight) {
      this.hemiLight.intensity = isRevealed ? 0.85 : isBlackout ? 0.14 : 0.42;
    }
    if (this.overheadLight) {
      const flicker = isBlackout ? 0.25 + 0.15 * Math.sin(now * 0.019) : 4.2;
      this.overheadLight.intensity = isRevealed ? 6.8 : flicker;
    }
    if (this.bulbMesh) {
      this.bulbMesh.material.color.setHex(isBlackout && !isRevealed ? 0x5c4224 : 0xffe6a8);
    }
    if (this.revealLight) {
      const targetReveal = isRevealed ? 8.5 : 0;
      this.revealLight.intensity += (targetReveal - this.revealLight.intensity) * Math.min(1, dt * 6);
    }

    // Animated 3D Corrugated Steel Rolling Shutter
    if (this.shutterGroup) {
      const ease = 1 - Math.pow(1 - act1Runtime.shutterAnim, 3);
      this.shutterGroup.position.y = BAY_CY + ease * (BAY_H + 0.35);
      this.shutterGroup.visible = act1Runtime.shutterAnim < 0.995;
    }

    // 3D Draped Tarp Mound & Peeking Relic Reveal
    const floorY = BAY_CY - BAY_H * 0.5;
    if (isRevealed) {
      this._tarpRevealAnim = Math.min(1, this._tarpRevealAnim + dt * 3.4);
    } else {
      this._tarpRevealAnim = Math.max(0, this._tarpRevealAnim - dt * 4);
    }
    if (this.tarpMesh) {
      this.tarpMesh.visible = this._tarpRevealAnim < 0.98;
      const tScale = Math.max(0.01, 1 - this._tarpRevealAnim);
      this.tarpMesh.scale.set(1 + this._tarpRevealAnim * 0.25, tScale, tScale);
      this.tarpMesh.position.y = floorY - 0.02 + this._tarpRevealAnim * 0.65;
    }
    if (this.relicMesh) {
      const lift = this._tarpRevealAnim;
      this.relicMesh.position.set(0.02, floorY + 0.92 + lift * 0.28, -0.96 + lift * 0.45);
      const sc = 1 + lift * 0.16;
      this.relicMesh.scale.setScalar(sc);
    }

    // Interactive 3D Flashlight SpotLight & Volumetric Beam Cone
    const targetWp = this._normToBayWorld(act1Runtime.beamX, act1Runtime.beamY, RAY_PLANE_Z);
    if (this.flashTarget && this.flashlight) {
      const lerpA = 1 - Math.exp(-dt * 18);
      this.flashTarget.position.x += (targetWp.x - this.flashTarget.position.x) * lerpA;
      this.flashTarget.position.y += (targetWp.y - this.flashTarget.position.y) * lerpA;
      this.flashTarget.position.z = RAY_PLANE_Z;

      this.flashlight.angle = isBlackout ? 0.24 : 0.34;
      this.flashlight.intensity = isRevealed ? 38 : 75;

      if (this.beamCone) {
        this.beamCone.visible = act1Runtime.stageOverlay === 'none';
        const dx = this.flashTarget.position.x - FLASH_ORIGIN.x;
        const dy = this.flashTarget.position.y - FLASH_ORIGIN.y;
        const dz = this.flashTarget.position.z - FLASH_ORIGIN.z;
        const dist = Math.max(1, Math.hypot(dx, dy, dz));
        this.beamCone.position.set(FLASH_ORIGIN.x, FLASH_ORIGIN.y, FLASH_ORIGIN.z);
        this.beamCone.lookAt(this.flashTarget.position);
        const coneR = isBlackout ? 0.72 : 1.02;
        this.beamCone.scale.set(coneR, coneR, dist);
      }
    }

    // 3D Hotspot Beacon Rings
    const relic = CATALOG_V2.relics[ep.relicKey];
    const hotspots = relic?.auctionClues?.hotspots || [];
    const showHotspots = act1Runtime.stageOverlay === 'none' && act1Runtime.shutterAnim > 0.65;
    const firstHiddenIdx = ep.cluesDiscovered.findIndex((v) => !v);

    for (let i = 0; i < this.beaconMeshes.length; i++) {
      const grp = this.beaconMeshes[i];
      const hs = hotspots[i];
      if (!showHotspots || !hs) {
        grp.visible = false;
        continue;
      }
      const discovered = !!ep.cluesDiscovered[i];
      const dist = Math.hypot(act1Runtime.beamX - hs.x, act1Runtime.beamY - hs.y);
      const near = dist <= 0.24;
      const isBeacon = !discovered && !act1Runtime.userMovedBeam && i === firstHiddenIdx;

      if (!near && !discovered && !isBeacon) {
        grp.visible = false;
        continue;
      }

      const wp = this._normToBayWorld(hs.x, hs.y, RAY_PLANE_Z + 0.04);
      grp.position.set(wp.x, wp.y, wp.z);
      grp.visible = true;

      const pulse = 1 + Math.sin(now * 0.006 + i * 1.4) * 0.14;
      grp.scale.setScalar(discovered ? 0.86 : pulse);
      const { outer, inner } = grp.userData;
      if (discovered) {
        outer.material.color.setHex(0x34d399);
        outer.material.opacity = 0.75;
        inner.material.color.setHex(0x6ee7b7);
        inner.material.opacity = 0.35;
      } else {
        outer.material.color.setHex(0xfde047);
        outer.material.opacity = isBeacon && !near ? 0.68 : 0.96;
        inner.material.color.setHex(0xffeeb3);
        inner.material.opacity = 0.55;
      }
    }

    // Floating dust motes
    for (let i = 0; i < this.dustMotes.length; i++) {
      const m = this.dustMotes[i];
      const u = m.userData;
      m.position.x = u.bx + Math.sin(now * 0.0005 * u.spd + u.phase) * 0.18;
      m.position.y = u.by + Math.cos(now * 0.0007 * u.spd + u.phase) * 0.14;
    }

    this.particles.update(dt, this.engine.camera);
  }

  _drawTicker(ui, ctx, w, h, compact, portrait, stage) {
    const ep = gameState.episode;
    const dist = CATALOG_V2.districts[ep.chapterIndex] || CATALOG_V2.districts[0];
    const totalChapters = CATALOG_V2.districts.length;
    const showChapterBar = stage >= 2;
    const wideTop = w >= 1400 && !portrait;

    const tickW = portrait ? Math.min(w - 16, 368) : Math.min(440, Math.max(320, w - (wideTop ? 760 : 40)));
    const tickX = Math.round((w - tickW) * 0.5);
    const tickY = wideTop ? 10 : (compact ? 44 : 52);
    const baseRowH = portrait ? 52 : (h < 450 ? 44 : 54);
    const chRowH = showChapterBar ? (portrait ? 26 : 28) : 0;
    const tickH = baseRowH + (showChapterBar ? chRowH + 4 : 0);

    drawWoodPanel(ctx, tickX, tickY, tickW, tickH, {
      radius: 12,
      border: dist?.accent || '#e0b354',
      rivets: !portrait && h >= 450
    });

    // Row 1: Left (Lot Badge + Mutator/Hot Pill), Center (Bid Value popping on bidFlash), Right (Timer)
    const pad = 10;
    const midY = tickY + baseRowH * 0.5;

    // Lot badge + leader subtitle
    const lotTxt = portrait
      ? t('act1.lot_badge', { num: ep.unitNumber })
      : `${pickText(dist.wingMeta)} · ${t('act1.lot_badge', { num: ep.unitNumber })}`;
    ui.recordText(lotTxt);
    ctx.fillStyle = '#f7d98b';
    ctx.font = `900 ${portrait ? 11 : 12}px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const leftMaxW = Math.round(tickW * 0.38);
    ctx.fillText(lotTxt, tickX + pad, tickY + (baseRowH * 0.30), leftMaxW);

    // Mutator or Hot Table pill or Leader pill below lot badge
    const mut = CATALOG_V2.auctionMutators?.[ep.mutatorId];
    const hasMut = !!(mut && ep.mutatorId !== 'standard');
    const isHot = !isTutorialAuction() && act1Runtime.heatProfile?.tier === 'hot';
    const leaderTxt =
      act1Runtime.leader === 'none'
        ? t('act1.leader_none')
        : act1Runtime.leader === 'player'
          ? t('act1.leader_you')
          : t(`rival.${act1Runtime.leader}.name`);

    let subPillTxt = leaderTxt;
    let subPillBg = act1Runtime.leader === 'player' ? 'rgba(16, 185, 129, 0.25)' : 'rgba(255,255,255,0.08)';
    let subPillCol = act1Runtime.leader === 'player' ? '#6ee7b7' : '#d6cbb8';
    if (hasMut) {
      subPillTxt = pickText(mut.label);
      subPillBg = 'rgba(245, 158, 11, 0.22)';
      subPillCol = '#fde68a';
    } else if (isHot) {
      subPillTxt = t('act1.heat_hot_pill');
      subPillBg = 'rgba(239, 68, 68, 0.24)';
      subPillCol = '#fca5a5';
    }
    ui.recordText(subPillTxt);
    if (hasMut && isHot) ui.recordText(t('act1.heat_hot_pill'));

    ctx.font = `800 10px ${FONT_SANS}`;
    const pillW = Math.min(leftMaxW, Math.max(54, ctx.measureText(subPillTxt).width + 12));
    const pillY = tickY + baseRowH * 0.68 - 9;
    roundRectPath(ctx, tickX + pad, pillY, pillW, 18, 9);
    ctx.fillStyle = subPillBg;
    ctx.fill();
    ctx.fillStyle = subPillCol;
    ctx.textAlign = 'left';
    ctx.fillText(subPillTxt, tickX + pad + 6, pillY + 9, pillW - 10);

    // Center: Reserve / Current Bid Label & Popping Gold Price
    const bidLbl = act1Runtime.leader === 'none' ? t('act1.reserve') : t('act1.highest');
    const bidValTxt = `$${act1Runtime.currentBid.toLocaleString()}`;
    ui.recordText(bidLbl);
    ui.recordText(bidValTxt);

    const cx = tickX + tickW * 0.56;
    ctx.fillStyle = '#c8b494';
    ctx.font = `700 10px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(bidLbl, cx, tickY + baseRowH * 0.26, tickW * 0.32);

    const flashSc = act1Runtime.bidFlash > 0 ? 1 + Math.sin(act1Runtime.bidFlash * Math.PI) * 0.24 : 1;
    ctx.save();
    ctx.translate(cx, tickY + baseRowH * 0.66);
    ctx.scale(flashSc, flashSc);
    ctx.fillStyle = act1Runtime.bidFlash > 0 ? '#fef08a' : '#f7d98b';
    ctx.font = `900 ${portrait ? 18 : 21}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bidValTxt, 0, 0);
    ctx.restore();

    // Right: Auction Countdown Clock
    const waitMode = isTutorialAuction() && act1Runtime.leader === 'none';
    const timerTxt = waitMode ? t('act1.status_wait') : `00:${String(act1Runtime.timerSec).padStart(2, '0')}`;
    const urgent = !waitMode && act1Runtime.timerSec > 0 && act1Runtime.timerSec <= 3;
    ui.recordText(timerTxt);

    const tBoxW = portrait ? 62 : 74;
    const tBoxH = Math.min(34, baseRowH - 12);
    const tBoxX = tickX + tickW - pad - tBoxW;
    const tBoxY = midY - tBoxH * 0.5;
    roundRectPath(ctx, tBoxX, tBoxY, tBoxW, tBoxH, 8);
    ctx.fillStyle = urgent ? 'rgba(185, 28, 28, 0.72)' : 'rgba(14, 10, 7, 0.72)';
    ctx.fill();
    ctx.strokeStyle = urgent ? '#fca5a5' : 'rgba(224, 179, 84, 0.55)';
    ctx.lineWidth = urgent ? 2 : 1.2;
    ctx.stroke();
    ctx.fillStyle = urgent ? '#ffffff' : '#f5ead7';
    ctx.font = `900 ${portrait ? 13 : 15}px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(timerTxt, tBoxX + tBoxW * 0.5, tBoxY + tBoxH * 0.5 + 1);

    // Row 2: Stage >= 2 Chapter Switcher Bar
    let chapterAnchor = null;
    if (showChapterBar) {
      const cy = tickY + baseRowH + 1;
      const navW = 28;
      const unlockedCnt = CATALOG_V2.districts.filter((_, idx) => isChapterUnlocked(idx)).length;
      const highestUnlocked = getHighestUnlockedChapterIdx();
      const hasHigherUnlocked = highestUnlocked > ep.chapterIndex;
      const chCenterTxt = `${ep.chapterIndex + 1}/${totalChapters} · ${pickText(dist.wingMeta)} · ${
        hasHigherUnlocked
          ? t('act1.chapter_switcher_new', { unlocked: unlockedCnt, total: totalChapters })
          : t('act1.chapter_switcher', { unlocked: unlockedCnt, total: totalChapters })
      }`;

      ui.drawButton('btn_chapter_prev', tickX + pad, cy, navW, chRowH - 4, '<', {
        style: 'slate',
        fontSize: 12,
        onClick: () => trySwitchChapter((ep.chapterIndex - 1 + totalChapters) % totalChapters)
      });

      const midW = tickW - pad * 2 - navW * 2 - 12;
      ui.drawButton('btn_chapter_drawer', tickX + pad + navW + 6, cy, midW, chRowH - 4, chCenterTxt, {
        style: 'slate',
        fontSize: portrait ? 10 : 11,
        selected: act1Runtime.chapterDrawerOpen,
        onClick: () => {
          act1Runtime.chapterDrawerOpen = !act1Runtime.chapterDrawerOpen;
        }
      });

      ui.drawButton('btn_chapter_next', tickX + tickW - pad - navW, cy, navW, chRowH - 4, '>', {
        style: hasHigherUnlocked ? 'brass' : 'slate',
        pulse: hasHigherUnlocked,
        fontSize: 12,
        onClick: () => trySwitchChapter((ep.chapterIndex + 1) % totalChapters)
      });

      chapterAnchor = { x: tickX, y: tickY + tickH + 4, w: tickW };
    }

    return { bottomY: tickY + tickH, chapterAnchor };
  }

  _drawChapterDropdown(ui, ctx, w, h, anchor) {
    if (!act1Runtime.chapterDrawerOpen || !anchor) return;
    const districts = CATALOG_V2.districts;
    const ep = gameState.episode;
    const cols = w < 460 ? 2 : 2;
    const rows = Math.ceil(districts.length / cols);
    const pad = 8;
    const gap = 6;
    const itemH = 30;
    const boxW = Math.min(w - 16, Math.max(anchor.w, 320));
    const boxH = pad * 2 + rows * itemH + Math.max(0, rows - 1) * gap;
    const bx = Math.max(8, Math.min(w - boxW - 8, anchor.x + (anchor.w - boxW) * 0.5));
    const by = Math.max(8, Math.min(h - boxH - 8, anchor.y));

    drawWoodPanel(ctx, bx, by, boxW, boxH, { radius: 12, border: '#e0b354', shadow: 24 });
    const itemW = (boxW - pad * 2 - gap * (cols - 1)) / cols;

    districts.forEach((d, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const ix = bx + pad + col * (itemW + gap);
      const iy = by + pad + row * (itemH + gap);
      const unlocked = isChapterUnlocked(i);
      const active = ep && ep.chapterIndex === i;
      const lbl = `${i + 1}. ${pickText(d.wingMeta)}`;

      ui.drawButton(`btn_chapter_${i}`, ix, iy, itemW, itemH - 2, lbl, {
        style: active ? 'brass' : 'slate',
        selected: active,
        icon: unlocked ? null : 'lock',
        fontSize: 10,
        onClick: () => trySwitchChapter(i)
      });
    });
  }

  _drawRivalMedallions(ui, ctx, w, h, compact, portrait, topBottomY) {
    const seats = act1Runtime.seatIds;
    if (portrait) {
      // Compact 3-column strip under top ticker — zero overlap even at 360x540!
      const padX = 8;
      const gap = 6;
      const cardW = (w - padX * 2 - gap * 2) / 3;
      const cardH = 66;
      const y = topBottomY + 6;

      seats.forEach((id, idx) => {
        const r = act1Runtime.rivals[id];
        if (!r) return;
        const x = padX + idx * (cardW + gap);
        const isLeading = act1Runtime.leader === id;
        const grudge = gameState.rivalGrudges?.[id] || 0;
        const borderCol = isLeading
          ? '#fde047'
          : r.folded
            ? 'rgba(148,163,184,0.35)'
            : grudge > 0
              ? '#f87171'
              : 'rgba(224,179,84,0.52)';

        ctx.save();
        if (r.folded) ctx.globalAlpha = 0.62;
        drawWoodPanel(ctx, x, y, cardW, cardH, { radius: 10, border: borderCol, shadow: 8 });

        const img = getLoadedImage(getAssetUrlByKey(`rival_${id}`));
        drawPortraitBadge(ctx, img, x + 5, y + 6, 30, {
          ringColor: isLeading ? '#fde047' : borderCol,
          ringWidth: isLeading ? 2.5 : 1.8
        });

        const name = t(`rival.${id}.name`);
        ui.recordText(name);
        ctx.fillStyle = '#f5ead7';
        ctx.font = `800 10px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(name, x + 39, y + 14, cardW - 44);

        // Status tag
        const { tagText, tagColor } = this._getRivalTag(r, isLeading);
        if (tagText) {
          ui.recordText(tagText);
          ctx.fillStyle = tagColor;
          ctx.font = `900 8px ${FONT_SANS}`;
          ctx.fillText(tagText, x + 39, y + 27, cardW - 44);
        }

        // Compact cream parchment speech strip at bottom of card
        const speech = pickText(r.line);
        ui.recordText(speech);
        drawParchmentCard(ctx, x + 4, y + 40, cardW - 8, 22, { radius: 6 });
        ctx.fillStyle = '#2b1b0e';
        ctx.font = `700 9px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(speech, x + 8, y + 51, cardW - 16);

        // Raised bouncing $bid / OUT paddle pill
        this._drawRivalPaddle(ui, ctx, r, isLeading, x + cardW - 4, y - 5, true);
        ctx.restore();
      });
      return y + cardH;
    }

    // Landscape / Desktop: Floating left & right flanks keeping center >65% unobstructed!
    const shortLandscape = h < 460;
    const cardW = shortLandscape ? 168 : Math.min(224, Math.max(176, Math.round(w * 0.18)));
    const cardH = shortLandscape ? 66 : 92;
    const padX = compact ? 10 : 16;
    const baseY = Math.max(topBottomY + 8, shortLandscape ? 94 : 126);

    const positions = [
      { x: padX, y: baseY },
      { x: padX, y: baseY + cardH + (shortLandscape ? 8 : 14) },
      { x: w - padX - cardW, y: baseY }
    ];

    seats.forEach((id, idx) => {
      const r = act1Runtime.rivals[id];
      const pos = positions[idx];
      if (!r || !pos) return;
      const isLeading = act1Runtime.leader === id;
      const grudge = gameState.rivalGrudges?.[id] || 0;
      const borderCol = isLeading
        ? '#fde047'
        : r.folded
          ? 'rgba(148,163,184,0.35)'
          : grudge > 0
            ? '#f87171'
            : 'rgba(224,179,84,0.58)';

      ctx.save();
      if (r.folded) ctx.globalAlpha = 0.65;
      drawWoodPanel(ctx, pos.x, pos.y, cardW, cardH, { radius: 12, border: borderCol, shadow: 12 });

      const avSz = shortLandscape ? 32 : 42;
      const img = getLoadedImage(getAssetUrlByKey(`rival_${id}`));
      drawPortraitBadge(ctx, img, pos.x + 8, pos.y + 8, avSz, {
        ringColor: isLeading ? '#fde047' : borderCol,
        ringWidth: isLeading ? 3 : 2
      });

      const tx = pos.x + 14 + avSz;
      const textMaxW = cardW - avSz - 22;
      const name = t(`rival.${id}.name`);
      ui.recordText(name);
      ctx.fillStyle = '#f5ead7';
      ctx.font = `900 ${shortLandscape ? 11 : 12}px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, tx, pos.y + (shortLandscape ? 16 : 18), textMaxW);

      const { tagText, tagColor } = this._getRivalTag(r, isLeading);
      if (tagText) {
        ui.recordText(tagText);
        ctx.font = `900 9px ${FONT_SANS}`;
        const tw = Math.min(textMaxW, ctx.measureText(tagText).width + 10);
        roundRectPath(ctx, tx, pos.y + (shortLandscape ? 25 : 29), tw, 15, 7);
        ctx.fillStyle = tagColor;
        ctx.fill();
        ctx.fillStyle = '#140d08';
        ctx.textAlign = 'center';
        ctx.fillText(tagText, tx + tw * 0.5, pos.y + (shortLandscape ? 33 : 37), tw - 6);
      } else if (!shortLandscape) {
        const roleTxt = grudge > 0
          ? `${t(`rival.${id}.role`)} · ${t('act1.vendetta_badge', { n: grudge })}`
          : t(`rival.${id}.role`);
        ui.recordText(roleTxt);
        ctx.fillStyle = grudge > 0 ? '#fca5a5' : '#bfa88a';
        ctx.font = `700 10px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(roleTxt, tx, pos.y + 36, textMaxW);
      }

      // Cream Parchment Speech Bubble inside lower card
      const spY = pos.y + (shortLandscape ? 44 : 54);
      const spH = cardH - (shortLandscape ? 48 : 60);
      const speech = pickText(r.line);
      ui.recordText(speech);
      drawParchmentCard(ctx, pos.x + 8, spY, cardW - 16, spH, { radius: 8 });
      ctx.fillStyle = '#2a1a0d';
      ctx.font = `700 ${shortLandscape ? 9 : 10}px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const lines = wrapLines(ctx, speech, cardW - 28).slice(0, shortLandscape ? 1 : 2);
      if (lines.length === 1) {
        ctx.fillText(lines[0], pos.x + 14, spY + spH * 0.5, cardW - 28);
      } else {
        ctx.fillText(lines[0], pos.x + 14, spY + spH * 0.34, cardW - 28);
        ctx.fillText(lines[1], pos.x + 14, spY + spH * 0.70, cardW - 28);
      }

      // Raised bouncing $bid / OUT paddle
      this._drawRivalPaddle(ui, ctx, r, isLeading, pos.x + cardW - 6, pos.y - 8, false);
      ctx.restore();
    });

    return baseY;
  }

  _getRivalTag(r, isLeading) {
    if (isLeading) return { tagText: t('act1.tag_lead'), tagColor: '#fde047' };
    if (r.mood === 'skeptical') return { tagText: t('act1.tag_skeptic'), tagColor: '#fb923c' };
    if (r.folded) return { tagText: t('act1.tag_fold'), tagColor: '#94a3b8' };
    if (RIVAL_MOOD_TAG_MAP[r.mood]) {
      const [key, col] = RIVAL_MOOD_TAG_MAP[r.mood];
      return { tagText: t(key), tagColor: col };
    }
    return { tagText: '', tagColor: '#e0b354' };
  }

  _drawRivalPaddle(ui, ctx, r, isLeading, rightX, topY, mini) {
    if (!isLeading && !r.folded) return;
    const txt = isLeading ? `$${act1Runtime.currentBid.toLocaleString()}` : t('act1.paddle_out');
    ui.recordText(txt);
    const bounce = r.bidPop > 0 ? -Math.sin(r.bidPop * Math.PI) * 9 : 0;
    ctx.save();
    ctx.font = `900 ${mini ? 10 : 12}px ${FONT_SANS}`;
    const pw = Math.max(mini ? 38 : 48, ctx.measureText(txt).width + (mini ? 12 : 16));
    const ph = mini ? 18 : 22;
    const px = rightX - pw;
    const py = topY + bounce;
    roundRectPath(ctx, px, py, pw, ph, ph * 0.5);
    ctx.fillStyle = isLeading ? '#facc15' : '#475569';
    ctx.fill();
    ctx.strokeStyle = isLeading ? '#fef9c3' : '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = isLeading ? '#1c1206' : '#f1f5f9';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, px + pw * 0.5, py + ph * 0.5 + 0.5);
    ctx.restore();
  }

  _drawHotspotHudRings(ctx, w, h) {
    if (act1Runtime.stageOverlay !== 'none' || act1Runtime.shutterAnim < 0.7) return;
    const ep = gameState.episode;
    const relic = CATALOG_V2.relics[ep.relicKey];
    const hotspots = relic?.auctionClues?.hotspots || [];
    const now = performance.now();
    const firstHidden = ep.cluesDiscovered.findIndex((v) => !v);

    for (let i = 0; i < hotspots.length; i++) {
      const scr = this.projectHotspotToScreen(i);
      if (!scr || scr.x < 10 || scr.x > w - 10 || scr.y < 10 || scr.y > h - 10) continue;
      const discovered = !!ep.cluesDiscovered[i];
      const dwell = act1Runtime.dwellTimes[i] || 0;

      ctx.save();
      if (discovered) {
        ctx.beginPath();
        ctx.arc(scr.x, scr.y, 14, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
        ctx.fill();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2;
        ctx.stroke();
        drawIcon(ctx, 'check', scr.x, scr.y, 13, '#6ee7b7');
      } else {
        if (i === firstHidden && !act1Runtime.userMovedBeam) {
          const r = 16 + ((now * 0.025) % 18);
          ctx.beginPath();
          ctx.arc(scr.x, scr.y, r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(253, 224, 71, ${(0.6 - ((r - 16) / 18) * 0.55).toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        if (dwell > 0.01) {
          const pct = Math.min(1, dwell / 0.9);
          ctx.beginPath();
          ctx.arc(scr.x, scr.y, 24, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(20, 14, 9, 0.55)';
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(scr.x, scr.y, 24, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 4;
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  _drawCluesAndDock(ui, ctx, w, h, compact, portrait, stage) {
    const ep = gameState.episode;
    const padX = portrait ? 8 : (compact ? 10 : 16);
    const shortLandscape = !portrait && h < 460;

    // 1. Bottom Walnut Bid Dock
    const isOpening = act1Runtime.leader === 'none';
    const isLeading = act1Runtime.leader === 'player';
    const locked = !act1Runtime.inProgress || act1Runtime.closing || act1Runtime.stageOverlay !== 'none';
    const next1 = isOpening ? act1Runtime.currentBid : act1Runtime.currentBid + act1Runtime.stepAmt;
    const next2 = isOpening ? act1Runtime.currentBid + act1Runtime.stepAmt : act1Runtime.currentBid + act1Runtime.stepAmt * 2;
    const buyoutQuote = getBuyoutPrice();
    const scanCost = Math.max(40, Math.round((ep.startBid * 0.12) / 5) * 5);

    const lblBid1 = isOpening
      ? t('act1.btn_bid1', { amt: next1.toLocaleString() })
      : t('act1.btn_step1', { step: act1Runtime.stepAmt, amt: next1.toLocaleString() });
    const lblBid2 = t('act1.btn_step2', {
      step: isOpening ? act1Runtime.stepAmt : act1Runtime.stepAmt * 2,
      amt: next2.toLocaleString()
    });
    const lblBuy = t('act1.btn_buyout', { amt: buyoutQuote.toLocaleString() });
    const lblPass = t('act1.btn_pass');
    const lblScan = ep.scanned
      ? t('act1.scan_done')
      : !crazyBridge.adsDisabled
        ? t('act1.scan_ad')
        : t('act1.scan_cash', { cost: scanCost.toLocaleString() });

    const twoRows = portrait && stage >= 2;
    const dockW = portrait ? w - padX * 2 : Math.min(820, w - padX * 2);
    const btnH = shortLandscape ? 36 : (portrait ? 34 : 44);
    const dockH = twoRows ? btnH * 2 + 22 : btnH + 16;
    const dockX = Math.round((w - dockW) * 0.5);
    const dockY = h - dockH - (portrait ? 8 : (shortLandscape ? 6 : 12));

    drawWoodPanel(ctx, dockX, dockY, dockW, dockH, { radius: 14, rivets: !portrait && !shortLandscape });

    const gap = portrait ? 6 : 8;
    const inPad = 8;

    if (twoRows) {
      // Portrait Stage 2+: Row 1 = Bid1 + Bid2; Row 2 = Buyout + Pass + Scan
      const r1Y = dockY + 7;
      const r2Y = dockY + 7 + btnH + 8;
      const w2 = (dockW - inPad * 2 - gap) * 0.5;
      ui.drawButton('btn_act1_bid1', dockX + inPad, r1Y, w2, btnH, lblBid1, {
        style: 'emerald',
        icon: 'gavel',
        fontSize: 11,
        pulse: !locked && !isLeading && next1 <= gameState.cash,
        disabled: locked || isLeading || next1 > gameState.cash,
        onClick: () => playerBid(1)
      });
      ui.drawButton('btn_act1_bid2', dockX + inPad + w2 + gap, r1Y, w2, btnH, lblBid2, {
        style: 'brass',
        icon: 'gavel',
        fontSize: 11,
        disabled: locked || isLeading || next2 > gameState.cash,
        onClick: () => playerBid(2)
      });

      const w3 = (dockW - inPad * 2 - gap * 2) / 3;
      ui.drawButton('btn_act1_buyout', dockX + inPad, r2Y, w3, btnH, lblBuy, {
        style: 'slate',
        fontSize: 10,
        disabled: locked || buyoutQuote > gameState.cash,
        onClick: () => playerBuyout()
      });
      ui.drawButton('btn_act1_pass', dockX + inPad + w3 + gap, r2Y, w3, btnH, lblPass, {
        style: 'crimson',
        fontSize: 10,
        disabled: locked || isLeading,
        onClick: () => playerPass()
      });
      ui.drawButton('btn_act1_scan', dockX + inPad + (w3 + gap) * 2, r2Y, w3, btnH, lblScan, {
        style: 'indigo',
        icon: ep.scanned ? 'check' : 'loupe',
        fontSize: 10,
        disabled: locked || ep.scanned || (crazyBridge.adsDisabled && gameState.cash < scanCost),
        onClick: () => triggerXrayScan()
      });
    } else if (stage < 2) {
      // Stage 0 / 1: Bid1 (wide hero) + Pass
      const by = dockY + 8;
      const innerW = dockW - inPad * 2 - gap;
      const wBid = Math.round(innerW * 0.68);
      const wPass = innerW - wBid;
      ui.drawButton('btn_act1_bid1', dockX + inPad, by, wBid, btnH, lblBid1, {
        style: 'emerald',
        icon: 'gavel',
        fontSize: portrait ? 12 : 14,
        pulse: !locked && !isLeading && next1 <= gameState.cash,
        disabled: locked || isLeading || next1 > gameState.cash,
        onClick: () => playerBid(1)
      });
      ui.drawButton('btn_act1_pass', dockX + inPad + wBid + gap, by, wPass, btnH, lblPass, {
        style: 'crimson',
        fontSize: portrait ? 11 : 13,
        disabled: locked || isLeading,
        onClick: () => playerPass()
      });
    } else {
      // Landscape / Desktop Stage 2+: All 5 buttons in one crisp tactile row
      const by = dockY + 8;
      const innerW = dockW - inPad * 2 - gap * 4;
      const weights = [1.35, 1.15, 0.95, 0.85, 1.05];
      const sumW = weights.reduce((a, b) => a + b, 0);
      const ws = weights.map((wt) => Math.floor((innerW * wt) / sumW));
      let bx = dockX + inPad;

      ui.drawButton('btn_act1_bid1', bx, by, ws[0], btnH, lblBid1, {
        style: 'emerald',
        icon: 'gavel',
        fontSize: shortLandscape ? 11 : 13,
        pulse: !locked && !isLeading && next1 <= gameState.cash,
        disabled: locked || isLeading || next1 > gameState.cash,
        onClick: () => playerBid(1)
      });
      bx += ws[0] + gap;

      ui.drawButton('btn_act1_bid2', bx, by, ws[1], btnH, lblBid2, {
        style: 'brass',
        icon: 'gavel',
        fontSize: shortLandscape ? 11 : 12,
        disabled: locked || isLeading || next2 > gameState.cash,
        onClick: () => playerBid(2)
      });
      bx += ws[1] + gap;

      ui.drawButton('btn_act1_buyout', bx, by, ws[2], btnH, lblBuy, {
        style: 'slate',
        fontSize: shortLandscape ? 10 : 12,
        disabled: locked || buyoutQuote > gameState.cash,
        onClick: () => playerBuyout()
      });
      bx += ws[2] + gap;

      ui.drawButton('btn_act1_pass', bx, by, ws[3], btnH, lblPass, {
        style: 'crimson',
        fontSize: shortLandscape ? 10 : 12,
        disabled: locked || isLeading,
        onClick: () => playerPass()
      });
      bx += ws[3] + gap;

      ui.drawButton('btn_act1_scan', bx, by, ws[4], btnH, lblScan, {
        style: 'indigo',
        icon: ep.scanned ? 'check' : 'loupe',
        fontSize: shortLandscape ? 10 : 11,
        disabled: locked || ep.scanned || (crazyBridge.adsDisabled && gameState.cash < scanCost),
        onClick: () => triggerXrayScan()
      });
    }

    // 2. Clue Pills Strip directly above the Bid Dock (Zero FAKE/EMPTY spoilers!)
    const cluesInfo = getAct1CluesInfo();
    const stripW = Math.min(dockW, w - padX * 2);
    const stripH = shortLandscape ? 22 : (portrait ? 26 : 28);
    const stripX = Math.round((w - stripW) * 0.5);
    const stripY = dockY - stripH - (shortLandscape ? 4 : 6);

    const pillItems = cluesInfo.items.map((it) => ({
      text: it.text,
      revealed: it.discovered,
      scanned: false
    }));
    if (cluesInfo.scanText) {
      pillItems.push({ text: cluesInfo.scanText, revealed: true, scanned: true });
    }

    const cntTxt = t('act1.clues_found', { n: cluesInfo.count });
    ui.recordText(cntTxt);
    ctx.font = `800 ${portrait ? 9 : 10}px ${FONT_SANS}`;
    const cntW = portrait ? 60 : Math.max(72, ctx.measureText(cntTxt).width + 16);
    const pGap = 5;
    const pillsAvail = stripW - cntW - pGap;
    const eachW = (pillsAvail - pGap * Math.max(0, pillItems.length - 1)) / Math.max(1, pillItems.length);

    // Count pill
    roundRectPath(ctx, stripX, stripY, cntW, stripH, stripH * 0.5);
    ctx.fillStyle = 'rgba(20, 14, 9, 0.84)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(224, 179, 84, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#f7d98b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cntTxt, stripX + cntW * 0.5, stripY + stripH * 0.5 + 0.5, cntW - 8);

    pillItems.forEach((p, idx) => {
      const px = stripX + cntW + pGap + idx * (eachW + pGap);
      ui.recordText(p.text);
      roundRectPath(ctx, px, stripY, eachW, stripH, stripH * 0.5);
      ctx.fillStyle = p.scanned
        ? 'rgba(56, 48, 128, 0.85)'
        : p.revealed
          ? 'rgba(28, 42, 34, 0.88)'
          : 'rgba(18, 16, 14, 0.72)';
      ctx.fill();
      ctx.strokeStyle = p.scanned
        ? '#a5b4fc'
        : p.revealed
          ? '#34d399'
          : 'rgba(224, 179, 84, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      drawIcon(ctx, p.revealed ? 'loupe' : 'flashlight', px + 12, stripY + stripH * 0.5, 12, p.scanned ? '#c7d2fe' : p.revealed ? '#6ee7b7' : '#a89a84');
      ctx.fillStyle = p.scanned ? '#e0e7ff' : p.revealed ? '#ecfdf5' : '#a89a84';
      ctx.font = `700 ${portrait ? 9 : 10}px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.text, px + 22, stripY + stripH * 0.5 + 0.5, Math.max(20, eachW - 28));
    });

    // Subtle flashlight hint caption above clue strip before first beam move
    if (!act1Runtime.userMovedBeam && act1Runtime.stageOverlay === 'none' && !shortLandscape) {
      const hintTxt = t('act1.flashlight_hint');
      ui.recordText(hintTxt);
      ctx.font = `700 ${portrait ? 10 : 11}px ${FONT_SANS}`;
      const hw = Math.min(w - 24, ctx.measureText(hintTxt).width + 24);
      const hy = stripY - 24;
      roundRectPath(ctx, (w - hw) * 0.5, hy, hw, 20, 10);
      ctx.fillStyle = 'rgba(12, 9, 6, 0.72)';
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hintTxt, w * 0.5, hy + 10.5, hw - 14);
    }
  }

  _drawGavelFlash(ui, ctx, w, h) {
    if (act1Runtime.gavelAnim <= 0) return;
    const stampTxt = t('act1.sold_stamp');
    ui.recordText(stampTxt);
    ctx.save();
    ctx.globalAlpha = Math.min(1, act1Runtime.gavelAnim * 1.45);
    const sc = 1 + (1 - act1Runtime.gavelAnim) * 0.16;
    ctx.translate(w * 0.5, h * 0.36);
    ctx.scale(sc, sc);
    ctx.rotate(-0.09);
    const bw = Math.min(w - 40, 270);
    const bh = 74;
    roundRectPath(ctx, -bw * 0.5, -bh * 0.5, bw, bh, 14);
    ctx.fillStyle = 'rgba(20, 14, 9, 0.90)';
    ctx.fill();
    ctx.strokeStyle = '#f7d98b';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#f7d98b';
    ctx.font = `900 ${w < 460 ? 32 : 42}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(stampTxt, 0, 2);
    ctx.restore();
  }

  _drawStageOverlay(ui, ctx, w, h, portrait) {
    const mode = act1Runtime.stageOverlay;
    if (mode === 'none') return;
    const ep = gameState.episode;
    const relic = CATALOG_V2.relics[ep.relicKey];

    // Subtle dimming veil so 3D locker still glows behind card
    ctx.save();
    ctx.fillStyle = 'rgba(7, 8, 12, 0.52)';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    if (mode === 'won_tarp') {
      const cw = Math.min(w - 24, 420);
      const ch = Math.min(h - 90, 200);
      const cx = Math.round((w - cw) * 0.5);
      const cy = Math.round((h - ch) * 0.5);
      drawWoodPanel(ctx, cx, cy, cw, ch, { radius: 16, border: '#fde047', rivets: true });

      const title = t('act1.tarp_title');
      const desc = t('act1.tarp_won_sub');
      ui.recordText(title);
      ui.recordText(desc);

      ctx.fillStyle = '#fde68a';
      ctx.font = `900 ${portrait ? 14 : 16}px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, cx + cw * 0.5, cy + 34, cw - 32);

      ctx.fillStyle = '#e7dcc8';
      ctx.font = `600 ${portrait ? 11 : 12}px ${FONT_SANS}`;
      wrapLines(ctx, desc, cw - 36).slice(0, 3).forEach((ln, i) => {
        ctx.fillText(ln, cx + cw * 0.5, cy + 72 + i * 17);
      });

      const bw = Math.min(cw - 44, 280);
      ui.drawButton('btn_pull_tarp', cx + (cw - bw) * 0.5, cy + ch - 56, bw, 42, t('act1.tarp_btn'), {
        style: 'brass',
        icon: 'arrow_right',
        pulse: true,
        fontSize: portrait ? 12 : 13,
        onClick: () => pullTarpOpen()
      });
      return;
    }

    if (mode === 'tarp_revealed') {
      if (ep.outcome === 'empty_junk') {
        const showEmptyAd = !crazyBridge.adsDisabled && !ep.emptyRefunded && ep.winningCost > 0;
        const refundAmt = showEmptyAd ? Math.max(40, Math.round((ep.winningCost * 0.80) / 5) * 5) : 0;
        const cw = Math.min(w - 24, 420);
        const ch = Math.min(h - 90, showEmptyAd ? 236 : 194);
        const cx = Math.round((w - cw) * 0.5);
        const cy = Math.round((h - ch) * 0.5);
        drawWoodPanel(ctx, cx, cy, cw, ch, { radius: 16, border: '#fb923c', rivets: true });

        const title = t('act1.tarp_empty_title');
        const body = t('act1.tarp_empty_body', { scrap: ep.scrapEarned.toLocaleString() });
        ui.recordText(title);
        ui.recordText(body);

        ctx.fillStyle = '#fdba74';
        ctx.font = `900 ${portrait ? 15 : 17}px ${FONT_DISPLAY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, cx + cw * 0.5, cy + 34, cw - 32);

        ctx.fillStyle = '#e7dcc8';
        ctx.font = `600 12px ${FONT_SANS}`;
        wrapLines(ctx, body, cw - 36).slice(0, 3).forEach((ln, i) => {
          ctx.fillText(ln, cx + cw * 0.5, cy + 70 + i * 17);
        });

        const bw = Math.min(cw - 40, 300);
        if (showEmptyAd) {
          ui.drawButton(
            'btn_act1_empty_refund',
            cx + (cw - bw) * 0.5,
            cy + ch - 104,
            bw,
            38,
            t('act1.btn_empty_refund_ad', { amt: refundAmt.toLocaleString() }),
            {
              style: 'indigo',
              fontSize: 11,
              onClick: () => requestEmptyLockerRefundAd()
            }
          );
        }
        ui.drawButton('btn_proceed_act1', cx + (cw - bw) * 0.5, cy + ch - 54, bw, 40, t('act1.next_unit'), {
          style: 'brass',
          icon: 'arrow_right',
          pulse: true,
          fontSize: 13,
          onClick: () => proceedFromAct1()
        });
        return;
      }

      // 3-Container Haul Reveal Card
      const cw = Math.min(w - 16, portrait ? 344 : 620);
      const ch = Math.min(h - 76, portrait ? 276 : (h < 460 ? 256 : 316));
      const cx = Math.round((w - cw) * 0.5);
      const cy = Math.round((h - ch) * 0.5);
      drawWoodPanel(ctx, cx, cy, cw, ch, { radius: 16, border: '#34d399', rivets: !portrait });

      const varLabel = t(`act1.variance.${ep.varianceId}`);
      ui.recordText(varLabel);
      ctx.fillStyle = ep.varianceId === 'mythic' ? '#fde047' : ep.varianceId === 'sleeper' ? '#6ee7b7' : '#f5ead7';
      ctx.font = `900 ${portrait ? 14 : 17}px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(varLabel, cx + cw * 0.5, cy + 26, cw - 30);

      const fallbackSec = relic.secondaryItems?.[0];
      const caseTitle = ep.sideCaseTitle || fallbackSec?.name || relic.salvage.name;
      const caseVal = ep.sideCaseVal || fallbackSec?.val || 0;
      const caseTag = ep.doubleHaulBonus > 0 ? t('act1.haul_bonus') : t('act1.haul_case');

      const slots = [
        {
          tag: t('act1.haul_crate'),
          imgUrl: getAssetUrlByKey('prop_crate'),
          name: pickText(relic.salvage.name),
          val: `+$${ep.scrapEarned.toLocaleString()}`,
          isMain: false,
          rot: false
        },
        {
          tag: t('act1.haul_main'),
          imgUrl: getRelicImageUrl(ep.relicKey),
          name: pickText(relic.titles),
          val: '',
          isMain: true,
          rot: isRelicSidewaysFlatlay(ep.relicKey)
        },
        {
          tag: caseTag,
          imgUrl: getAssetUrlByKey('prop_case'),
          name: pickText(caseTitle),
          val: `+$${caseVal.toLocaleString()}`,
          isMain: false,
          rot: false
        }
      ];

      const sGap = portrait ? 6 : 12;
      const sPad = portrait ? 10 : 18;
      const sY = cy + 46;
      const sH = ch - 112;
      const sW = (cw - sPad * 2 - sGap * 2) / 3;

      slots.forEach((sl, idx) => {
        const sx = cx + sPad + idx * (sW + sGap);
        drawParchmentCard(ctx, sx, sY, sW, sH, {
          radius: 10,
          border: sl.isMain ? '#ca8a04' : '#9e7037'
        });

        ui.recordText(sl.tag);
        ui.recordText(sl.name);
        if (sl.val) ui.recordText(sl.val);

        ctx.fillStyle = sl.isMain ? '#92400e' : '#5c4128';
        ctx.font = `900 ${portrait ? 8 : 10}px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sl.tag, sx + sW * 0.5, sY + 14, sW - 10);

        const img = getLoadedImage(sl.imgUrl);
        const imgSz = Math.min(sW - 16, sH - 64, sl.isMain ? 104 : 78);
        const icx = sx + sW * 0.5;
        const icy = sY + 24 + (sH - 62) * 0.5;
        if (img && img.naturalWidth > 0 && imgSz > 16) {
          ctx.save();
          ctx.translate(icx, icy);
          if (sl.rot) ctx.rotate(-Math.PI / 2);
          ctx.drawImage(img, -imgSz * 0.5, -imgSz * 0.5, imgSz, imgSz);
          ctx.restore();
        }

        ctx.fillStyle = '#2a1a0d';
        ctx.font = `800 ${portrait ? 9 : 11}px ${FONT_SANS}`;
        ctx.fillText(sl.name, sx + sW * 0.5, sY + sH - (sl.val ? 26 : 14), sW - 10);

        if (sl.val) {
          ctx.fillStyle = '#15803d';
          ctx.font = `900 ${portrait ? 11 : 13}px ${FONT_SANS}`;
          ctx.fillText(sl.val, sx + sW * 0.5, sY + sH - 11, sW - 10);
        }
      });

      const bw = Math.min(cw - 48, 300);
      ui.drawButton('btn_proceed_act1', cx + (cw - bw) * 0.5, cy + ch - 52, bw, 40, t('act1.to_workshop'), {
        style: 'emerald',
        icon: 'arrow_right',
        pulse: true,
        fontSize: portrait ? 12 : 14,
        onClick: () => proceedFromAct1()
      });
      return;
    }

    if (mode === 'lost') {
      const lb = act1Runtime.lostBanner || {
        title: t('act1.next_unit'),
        body: '',
        isTrap: false,
        soldPrice: 0,
        summary: null
      };
      const cw = Math.min(w - 20, 440);
      const ch = Math.min(h - 76, lb.summary ? 266 : 196);
      const cx = Math.round((w - cw) * 0.5);
      const cy = Math.round((h - ch) * 0.5);
      drawWoodPanel(ctx, cx, cy, cw, ch, {
        radius: 16,
        border: lb.isTrap ? '#34d399' : '#f59e0b',
        rivets: true
      });

      ui.recordText(lb.title);
      ui.recordText(lb.body);

      ctx.fillStyle = lb.isTrap ? '#6ee7b7' : '#fde68a';
      ctx.font = `900 ${portrait ? 14 : 17}px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lb.title, cx + cw * 0.5, cy + 32, cw - 32);

      ctx.fillStyle = '#e7dcc8';
      ctx.font = `600 ${portrait ? 11 : 12}px ${FONT_SANS}`;
      wrapLines(ctx, lb.body, cw - 36).slice(0, 2).forEach((ln, i) => {
        ctx.fillText(ln, cx + cw * 0.5, cy + 62 + i * 16);
      });

      if (lb.summary) {
        const sum = lb.summary;
        const bx = cx + 18;
        const by = cy + 98;
        const bw = cw - 36;
        const bh = 96;
        drawParchmentCard(ctx, bx, by, bw, bh, { radius: 10 });

        const lblTot = t('act1.lost_total_val');
        const totStr = `$${sum.totalVal.toLocaleString()}`;
        ui.recordText(lblTot);
        ui.recordText(totStr);
        ui.recordText(sum.kindLabel);
        ui.recordText(sum.itemName);

        ctx.fillStyle = '#5c4128';
        ctx.font = `800 11px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(lblTot, bx + 12, by + 22);
        ctx.fillStyle = '#1f140a';
        ctx.font = `900 16px ${FONT_DISPLAY}`;
        ctx.textAlign = 'right';
        ctx.fillText(totStr, bx + bw - 12, by + 22);

        // Outcome tag + item name
        const tagCol = sum.outcomeClass === 'real' ? '#15803d' : sum.outcomeClass === 'fake' ? '#b91c1c' : '#64748b';
        ctx.font = `900 10px ${FONT_SANS}`;
        const tw = Math.max(54, ctx.measureText(sum.kindLabel).width + 14);
        roundRectPath(ctx, bx + 12, by + 40, tw, 20, 6);
        ctx.fillStyle = tagCol;
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(sum.kindLabel, bx + 12 + tw * 0.5, by + 50.5);

        ctx.fillStyle = '#2a1a0d';
        ctx.font = `800 11px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(sum.itemName, bx + 18 + tw, by + 50.5, bw - tw - 30);

        if (sum.rivalDelta !== null) {
          const vTxt =
            sum.rivalDelta < 0
              ? t('act1.lost_rival_loss', { amt: Math.abs(sum.rivalDelta).toLocaleString() })
              : t('act1.lost_rival_gain', { amt: Math.abs(sum.rivalDelta).toLocaleString() });
          ui.recordText(vTxt);
          ctx.fillStyle = sum.rivalDelta < 0 ? '#15803d' : '#b45309';
          ctx.font = `900 11px ${FONT_SANS}`;
          ctx.textAlign = 'left';
          ctx.fillText(vTxt, bx + 12, by + 78, bw - 24);
        }
      }

      const btnW = Math.min(cw - 48, 280);
      ui.drawButton('btn_act1_next_lot', cx + (cw - btnW) * 0.5, cy + ch - 52, btnW, 40, t('act1.next_unit'), {
        style: 'brass',
        icon: 'arrow_right',
        pulse: true,
        fontSize: 13,
        onClick: () => startNewAuctionInChapter(gameState.currentChapter)
      });
    }
  }

  renderUI(ui, ctx, w, h, dt) {
    const ep = gameState.episode;
    if (!ep) return;
    const compact = w < 640 || h < 500;
    const portrait = w < h * 0.95;
    const stage = getUnlockStage();

    // 1. Projected 3D Hotspot Dwell Progress Rings
    this._drawHotspotHudRings(ctx, w, h);

    // 2. Top-Center Lot & Bid Brass Ticker (+ Stage>=2 Chapter Bar)
    const { bottomY, chapterAnchor } = this._drawTicker(ui, ctx, w, h, compact, portrait, stage);

    // 3. 3 Floating Rival Portrait Medallions
    this._drawRivalMedallions(ui, ctx, w, h, compact, portrait, bottomY);

    // 4. Clue Pills Strip + Bottom Walnut Bid Dock
    this._drawCluesAndDock(ui, ctx, w, h, compact, portrait, stage);

    // 5. Dramatic SOLD! Diagonal Flash
    this._drawGavelFlash(ui, ctx, w, h);

    // 6. Centered Stage Overlays (won_tarp / tarp_revealed / lost)
    this._drawStageOverlay(ui, ctx, w, h, portrait);

    // 7. Chapter Switcher Dropdown (drawn last so hit rects sit on top)
    this._drawChapterDropdown(ui, ctx, w, h, chapterAnchor);
  }
}
