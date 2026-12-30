import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const CHARACTER_STYLES = {
  him: {
    id: 'him',
    defaultName: 'Он',
    bodyColor: 0x52d681,
    limbColor: 0x34b364,
    blushColor: 0x229954,
    accentHex: '#4ade80',
    defaultAccessory: 'leaf',
  },
  her: {
    id: 'her',
    defaultName: 'Она',
    bodyColor: 0xff85bc,
    limbColor: 0xe35f9b,
    blushColor: 0xff4785,
    accentHex: '#f472b6',
    defaultAccessory: 'flower',
  },
};

// Interior partition walls ONLY (used for character wall collision & doorway routing)
export const WALL_OBSTACLES = [
  { minX: -2.35, maxX: -2.05, minZ: -5.35, maxZ: -2.2 }, // Bedroom <-> Living
  { minX: -7.25, maxX: -4.2, minZ: -0.3, maxZ: 0.0 },    // Bedroom <-> Kitchen
  { minX: 3.0, maxX: 3.3, minZ: -5.35, maxZ: -2.9 },     // Living <-> Study
  { minX: 3.9, maxX: 7.25, minZ: 0.6, maxZ: 0.9 },       // Bathroom top wall
  { minX: 2.05, maxX: 2.35, minZ: 1.95, maxZ: 5.35 },    // Bathroom left wall
];

const DOORWAY_NODES = [
  { x: -2.2, z: -1.15 }, // 0: Bedroom <-> Living door
  { x: -3.2, z: -0.15 }, // 1: Bedroom <-> Kitchen door
  { x: 0.4, z: 0.25 },   // 2: Central hall hub
  { x: 3.15, z: -1.4 },  // 3: Living <-> Study door
  { x: 3.05, z: 0.75 },  // 4: Bathroom top doorway
  { x: 3.2, z: 1.55 },   // 5: Inside bathroom entrance
];

function segmentHitsBox(ax, az, bx, bz, box, pad = 0.26) {
  const minX = box.minX - pad;
  const maxX = box.maxX + pad;
  const minZ = box.minZ - pad;
  const maxZ = box.maxZ + pad;
  const dx = bx - ax;
  const dz = bz - az;
  let t0 = 0;
  let t1 = 1;
  const clip = (p, q) => {
    if (Math.abs(p) < 1e-8) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };
  return (
    clip(-dx, ax - minX) &&
    clip(dx, maxX - ax) &&
    clip(-dz, az - minZ) &&
    clip(dz, maxZ - az) &&
    t0 <= t1
  );
}

function segmentHitsAnyWall(ax, az, bx, bz, pad = 0.24) {
  for (const w of WALL_OBSTACLES) {
    if (segmentHitsBox(ax, az, bx, bz, w, pad)) return true;
  }
  return false;
}

function pushOutOfWalls(x, z, pad = 0.3) {
  let nx = Math.max(-6.75, Math.min(6.75, x));
  let nz = Math.max(-4.85, Math.min(4.85, z));
  for (const w of WALL_OBSTACLES) {
    if (nx > w.minX - pad && nx < w.maxX + pad && nz > w.minZ - pad && nz < w.maxZ + pad) {
      const dL = Math.abs(nx - (w.minX - pad));
      const dR = Math.abs(w.maxX + pad - nx);
      const dT = Math.abs(nz - (w.minZ - pad));
      const dB = Math.abs(w.maxZ + pad - nz);
      const m = Math.min(dL, dR, dT, dB);
      if (m === dL) nx = w.minX - pad;
      else if (m === dR) nx = w.maxX + pad;
      else if (m === dT) nz = w.minZ - pad;
      else nz = w.maxZ + pad;
    }
  }
  return { x: nx, z: nz };
}

function computeWallFreePath(startX, startZ, endX, endZ) {
  const goal = pushOutOfWalls(endX, endZ, 0.32);
  if (!segmentHitsAnyWall(startX, startZ, goal.x, goal.z, 0.2)) {
    return [goal];
  }
  // Tiny Dijkstra over start + 6 doorway nodes + goal
  const pts = [{ x: startX, z: startZ }, ...DOORWAY_NODES, goal];
  const n = pts.length;
  const dist = new Array(n).fill(Infinity);
  const prev = new Array(n).fill(-1);
  const used = new Array(n).fill(false);
  dist[0] = 0;

  for (let step = 0; step < n; step++) {
    let u = -1;
    for (let i = 0; i < n; i++) {
      if (!used[i] && (u === -1 || dist[i] < dist[u])) u = i;
    }
    if (u === -1 || dist[u] === Infinity) break;
    used[u] = true;
    if (u === n - 1) break;
    for (let v = 0; v < n; v++) {
      if (used[v] || u === v) continue;
      if (!segmentHitsAnyWall(pts[u].x, pts[u].z, pts[v].x, pts[v].z, 0.16)) {
        const w = Math.hypot(pts[v].x - pts[u].x, pts[v].z - pts[u].z);
        if (dist[u] + w < dist[v]) {
          dist[v] = dist[u] + w;
          prev[v] = u;
        }
      }
    }
  }

  if (prev[n - 1] === -1) return [goal];
  const path = [];
  let cur = n - 1;
  while (cur > 0) {
    path.push(pts[cur]);
    cur = prev[cur];
  }
  path.reverse();
  return path;
}

export class MascotCharacter {
  constructor(role, initialState = {}) {
    this.role = role;
    this.style = CHARACTER_STYLES[role];
    this.group = new THREE.Group();
    this.group.userData = { interactive: true, type: 'character', id: role };

    this.bodyRoot = new THREE.Group();
    this.group.add(this.bodyRoot);

    this.position = new THREE.Vector3(
      initialState.x ?? (role === 'him' ? -0.4 : 1.2),
      0,
      initialState.z ?? -0.5
    );
    this.targetPos = this.position.clone();
    this.waypoints = [];
    this.facingAngle = initialState.rot ?? 0;
    this.desiredFacing = null;
    // idle | bed | bed_cuddle | sofa | sofa_cuddle | desk | reading | watering | coffee | dining | cook | dishes | clean | bath | toilet | wash | dance | hug
    this.activity = initialState.activity ?? 'idle';
    this.holdingPhone = !!initialState.holdingPhone;
    this.accessory = initialState.accessory ?? this.style.defaultAccessory;
    this.expression = 'normal';

    this.walkPhase = Math.random() * Math.PI * 2;
    this.idlePhase = Math.random() * Math.PI * 2;
    this.blinkTimer = 2 + Math.random() * 3;
    this.isBlinking = false;
    this.waveTimer = 0;
    this.waterTimer = 0;

    this._buildMesh();
    this.setAccessory(this.accessory);
    this.group.position.copy(this.position);
  }

  _buildMesh() {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: this.style.bodyColor,
      roughness: 0.42,
      metalness: 0.04,
    });
    const limbMat = new THREE.MeshStandardMaterial({
      color: this.style.limbColor,
      roughness: 0.48,
      metalness: 0.04,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x1a1724,
      roughness: 0.15,
      metalness: 0.1,
    });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const blushMat = new THREE.MeshBasicMaterial({
      color: this.style.blushColor,
      transparent: true,
      opacity: 0.45,
    });

    // Soft radial contact shadow (prevents z-fighting/flicker on tiles & rugs)
    const sc = document.createElement('canvas');
    sc.width = 64;
    sc.height = 64;
    const sctx = sc.getContext('2d');
    const sg = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    sg.addColorStop(0, 'rgba(20, 16, 34, 0.34)');
    sg.addColorStop(0.55, 'rgba(20, 16, 34, 0.16)');
    sg.addColorStop(1, 'rgba(20, 16, 34, 0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 64, 64);
    const shadowTex = new THREE.CanvasTexture(sc);

    const shadowGeo = new THREE.PlaneGeometry(0.98, 0.98);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.shadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.045;
    this.group.add(this.shadow);

    // Rounded Claude-style chunky body
    const bodyGeo = new RoundedBoxGeometry(0.76, 0.56, 0.54, 6, 0.23);
    this.torso = new THREE.Mesh(bodyGeo, bodyMat);
    this.torso.position.y = 0.48;
    this.torso.castShadow = true;
    this.torso.receiveShadow = true;
    this.bodyRoot.add(this.torso);

    // Soft belly highlight
    const bellyGeo = new THREE.SphereGeometry(0.28, 20, 16);
    bellyGeo.scale(1.18, 0.72, 0.75);
    const bellyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.style.bodyColor).lerp(new THREE.Color(0xffffff), 0.16),
      roughness: 0.5,
      metalness: 0.02,
    });
    const belly = new THREE.Mesh(bellyGeo, bellyMat);
    belly.position.set(0, 0.43, 0.12);
    this.bodyRoot.add(belly);

    // 4 rounded stubby legs
    const legGeo = new THREE.CapsuleGeometry(0.085, 0.11, 8, 12);
    const legOffsets = [
      [-0.24, 0.15, 0.08],
      [-0.085, 0.15, 0.08],
      [0.085, 0.15, 0.08],
      [0.24, 0.15, 0.08],
    ];
    this.legs = legOffsets.map(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, limbMat);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      this.bodyRoot.add(leg);
      return leg;
    });

    // Stubby rounded side arms
    const armGeo = new THREE.CapsuleGeometry(0.085, 0.11, 8, 12);
    this.leftArm = new THREE.Mesh(armGeo, limbMat);
    this.leftArm.position.set(-0.42, 0.46, 0.02);
    this.leftArm.rotation.z = Math.PI / 2.2;
    this.leftArm.castShadow = true;
    this.bodyRoot.add(this.leftArm);

    this.rightArm = new THREE.Mesh(armGeo, limbMat);
    this.rightArm.position.set(0.42, 0.46, 0.02);
    this.rightArm.rotation.z = -Math.PI / 2.2;
    this.rightArm.castShadow = true;
    this.bodyRoot.add(this.rightArm);

    // Eyes
    this.eyesGroup = new THREE.Group();
    this.eyesGroup.position.set(0, 0.51, 0.255);
    this.bodyRoot.add(this.eyesGroup);

    this.normalEyes = new THREE.Group();
    const eyeGeo = new THREE.CapsuleGeometry(0.044, 0.065, 8, 12);
    const sparkGeo = new THREE.SphereGeometry(0.017, 10, 10);
    [-0.15, 0.15].forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(ex, 0, 0);
      this.normalEyes.add(eye);
      const spark = new THREE.Mesh(sparkGeo, whiteMat);
      spark.position.set(ex - 0.015, 0.032, 0.038);
      this.normalEyes.add(spark);
    });
    this.eyesGroup.add(this.normalEyes);

    this.happyEyes = new THREE.Group();
    const arcGeo = new THREE.TorusGeometry(0.055, 0.018, 8, 16, Math.PI);
    [-0.15, 0.15].forEach((ex) => {
      const arc = new THREE.Mesh(arcGeo, eyeMat);
      arc.position.set(ex, -0.01, 0.015);
      this.happyEyes.add(arc);
    });
    this.happyEyes.visible = false;
    this.eyesGroup.add(this.happyEyes);

    this.sleepyEyes = new THREE.Group();
    [-0.15, 0.15].forEach((ex) => {
      const arc = new THREE.Mesh(arcGeo, eyeMat);
      arc.position.set(ex, 0.02, 0.015);
      arc.rotation.z = Math.PI;
      this.sleepyEyes.add(arc);
    });
    this.sleepyEyes.visible = false;
    this.eyesGroup.add(this.sleepyEyes);

    // Smile
    const smileGeo = new THREE.TorusGeometry(0.042, 0.012, 8, 14, Math.PI);
    this.smile = new THREE.Mesh(smileGeo, eyeMat);
    this.smile.position.set(0, 0.42, 0.27);
    this.smile.rotation.z = Math.PI;
    this.bodyRoot.add(this.smile);

    // Blush
    const blushGeo = new THREE.CircleGeometry(0.062, 16);
    blushGeo.scale(1.3, 0.72, 1);
    [-0.23, 0.23].forEach((bx) => {
      const blush = new THREE.Mesh(blushGeo, blushMat);
      blush.position.set(bx, 0.43, 0.272);
      this.bodyRoot.add(blush);
    });

    this.accessoryMount = new THREE.Group();
    this.accessoryMount.position.set(0, 0.76, 0);
    this.bodyRoot.add(this.accessoryMount);

    this._buildProps();
  }

  _buildProps() {
    // 1. Smartphone prop
    this.phoneProp = new THREE.Group();
    const phoneBody = new THREE.Mesh(
      new RoundedBoxGeometry(0.14, 0.23, 0.026, 3, 0.012),
      new THREE.MeshStandardMaterial({ color: 0x22222e, roughness: 0.3 })
    );
    const phoneScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.115, 0.195),
      new THREE.MeshBasicMaterial({ color: 0x8be9fd })
    );
    phoneScreen.position.z = -0.015;
    phoneScreen.rotation.y = Math.PI;
    this.phoneScreenMat = phoneScreen.material;
    this.phoneProp.add(phoneBody, phoneScreen);
    this.phoneProp.position.set(0, 0.46, 0.44);
    this.phoneProp.rotation.x = -0.35;
    this.phoneProp.visible = false;
    this.bodyRoot.add(this.phoneProp);

    // 2. Watering can prop
    this.wateringCan = new THREE.Group();
    const canMat = new THREE.MeshStandardMaterial({ color: 0x56ccf2, roughness: 0.35 });
    const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.18, 16), canMat);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.032, 0.22, 10), canMat);
    spout.position.set(0, 0.02, 0.16);
    spout.rotation.x = 1.05;
    const rose = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.02, 0.035, 12),
      new THREE.MeshStandardMaterial({ color: 0xf2c94c })
    );
    rose.position.set(0, 0.075, 0.26);
    rose.rotation.x = 1.05;
    this.wateringCan.add(canBody, spout, rose);
    this.wateringCan.position.set(0.32, 0.46, 0.35);
    this.wateringCan.visible = false;
    this.bodyRoot.add(this.wateringCan);

    // 3. Coffee mug prop
    this.mugProp = new THREE.Group();
    const mugMat = new THREE.MeshStandardMaterial({
      color: this.role === 'him' ? 0xfff3d6 : 0xffe0ef,
      roughness: 0.3,
    });
    const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.065, 0.13, 14), mugMat);
    const coffeeTop = new THREE.Mesh(
      new THREE.CircleGeometry(0.062, 14),
      new THREE.MeshBasicMaterial({ color: 0x6f4e37 })
    );
    coffeeTop.rotation.x = -Math.PI / 2;
    coffeeTop.position.y = 0.062;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 8, 12, Math.PI), mugMat);
    handle.position.set(0.068, 0, 0);
    handle.rotation.z = -Math.PI / 2;
    this.mugProp.add(mugBody, coffeeTop, handle);
    this.mugProp.position.set(0.34, 0.46, 0.28);
    this.mugProp.visible = false;
    this.bodyRoot.add(this.mugProp);

    // 4. Open book prop (for reading from bookshelf!)
    this.bookProp = new THREE.Group();
    const coverMat = new THREE.MeshStandardMaterial({
      color: this.role === 'him' ? 0x4f7cac : 0xd96c9e,
      roughness: 0.6,
    });
    const pageMat = new THREE.MeshStandardMaterial({ color: 0xfff9eb, roughness: 0.85 });
    const leftCover = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.22), coverMat);
    leftCover.position.set(-0.08, 0, 0);
    leftCover.rotation.z = -0.25;
    const rightCover = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.22), coverMat);
    rightCover.position.set(0.08, 0, 0);
    rightCover.rotation.z = 0.25;
    const leftPage = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.2), pageMat);
    leftPage.position.set(-0.075, 0.012, 0);
    leftPage.rotation.z = -0.25;
    const rightPage = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.2), pageMat);
    rightPage.position.set(0.075, 0.012, 0);
    rightPage.rotation.z = 0.25;
    this.bookProp.add(leftCover, rightCover, leftPage, rightPage);
    this.bookProp.position.set(0, 0.42, 0.44);
    this.bookProp.rotation.x = 0.4;
    this.bookProp.visible = false;
    this.bodyRoot.add(this.bookProp);

    // 5. Cooking spatula / ladle prop
    this.spatulaProp = new THREE.Group();
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8),
      new THREE.MeshStandardMaterial({ color: 0xd4a373 })
    );
    const tip = new THREE.Mesh(
      new RoundedBoxGeometry(0.09, 0.1, 0.02, 2, 0.01),
      new THREE.MeshStandardMaterial({ color: 0x3a374b })
    );
    tip.position.y = 0.15;
    this.spatulaProp.add(stick, tip);
    this.spatulaProp.position.set(0.38, 0.48, 0.24);
    this.spatulaProp.rotation.x = 0.45;
    this.spatulaProp.visible = false;
    this.bodyRoot.add(this.spatulaProp);

    // 6. Bath bubble crown / foam puff on head when taking a bath
    this.bathFoam = new THREE.Group();
    const foamMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    [[0, 0.05, 0, 0.1], [-0.09, 0.02, 0.04, 0.075], [0.09, 0.03, -0.02, 0.07]].forEach(([x, y, z, r]) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), foamMat);
      s.position.set(x, y, z);
      this.bathFoam.add(s);
    });
    this.bathFoam.position.set(0, 0.77, 0);
    this.bathFoam.visible = false;
    this.bodyRoot.add(this.bathFoam);

    // 7. Cute tiny broom / duster for tidying up!
    this.broomProp = new THREE.Group();
    const bHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.52, 8),
      new THREE.MeshStandardMaterial({ color: 0xc99362 })
    );
    const bHead = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.18, 10),
      new THREE.MeshStandardMaterial({ color: 0xf6d365, roughness: 0.85 })
    );
    bHead.position.y = -0.28;
    this.broomProp.add(bHandle, bHead);
    this.broomProp.position.set(0.38, 0.42, 0.25);
    this.broomProp.rotation.x = 0.25;
    this.broomProp.visible = false;
    this.bodyRoot.add(this.broomProp);
  }

  setAccessory(type) {
    this.accessory = type;
    while (this.accessoryMount.children.length) {
      this.accessoryMount.remove(this.accessoryMount.children[0]);
    }
    if (type === 'none') return;

    if (type === 'leaf') {
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.02, 0.14, 8),
        new THREE.MeshStandardMaterial({ color: 0x2d8a4e, roughness: 0.5 })
      );
      stem.position.y = 0.06;
      const leafGeo = new THREE.SphereGeometry(0.09, 12, 10);
      leafGeo.scale(1.5, 0.38, 0.85);
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x7bf1a8, roughness: 0.4 });
      const leaf1 = new THREE.Mesh(leafGeo, leafMat);
      leaf1.position.set(0.09, 0.13, 0);
      leaf1.rotation.z = 0.35;
      const leaf2 = new THREE.Mesh(leafGeo, leafMat);
      leaf2.position.set(-0.08, 0.12, 0.02);
      leaf2.rotation.z = -0.4;
      leaf2.scale.setScalar(0.8);
      this.accessoryMount.add(stem, leaf1, leaf2);
    } else if (type === 'flower') {
      const flower = new THREE.Group();
      const petalMat = new THREE.MeshStandardMaterial({ color: 0xffd6e8, roughness: 0.35 });
      const centerMat = new THREE.MeshStandardMaterial({ color: 0xffda6b, roughness: 0.3 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), petalMat);
        p.scale.set(1, 0.55, 1);
        p.position.set(Math.cos(a) * 0.075, 0.02, Math.sin(a) * 0.075);
        flower.add(p);
      }
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), centerMat);
      center.position.y = 0.035;
      flower.add(center);
      flower.position.set(0.18, -0.02, 0.06);
      flower.rotation.z = -0.3;
      this.accessoryMount.add(flower);
    } else if (type === 'bow') {
      const bow = new THREE.Group();
      const bowMat = new THREE.MeshStandardMaterial({ color: 0xff4d88, roughness: 0.35 });
      const wingGeo = new THREE.SphereGeometry(0.09, 12, 10);
      wingGeo.scale(1.3, 0.8, 0.5);
      const l = new THREE.Mesh(wingGeo, bowMat);
      l.position.set(-0.1, 0.04, 0);
      l.rotation.z = 0.2;
      const r = new THREE.Mesh(wingGeo, bowMat);
      r.position.set(0.1, 0.04, 0);
      r.rotation.z = -0.2;
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), bowMat);
      knot.position.set(0, 0.035, 0.02);
      bow.add(l, r, knot);
      bow.position.set(0, 0.01, 0.05);
      this.accessoryMount.add(bow);
    } else if (type === 'headphones') {
      const hp = new THREE.Group();
      const bandMat = new THREE.MeshStandardMaterial({ color: 0x2d2942, roughness: 0.35 });
      const padMat = new THREE.MeshStandardMaterial({
        color: this.role === 'him' ? 0xa7f3d0 : 0xfbcfe8,
        roughness: 0.4,
      });
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.032, 10, 24, Math.PI), bandMat);
      band.position.y = -0.22;
      const cupGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14);
      cupGeo.rotateZ(Math.PI / 2);
      const leftCup = new THREE.Mesh(cupGeo, padMat);
      leftCup.position.set(-0.41, -0.24, 0);
      const rightCup = new THREE.Mesh(cupGeo, padMat);
      rightCup.position.set(0.41, -0.24, 0);
      hp.add(band, leftCup, rightCup);
      this.accessoryMount.add(hp);
    } else if (type === 'crown') {
      const crownMat = new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.25, metalness: 0.4 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.09, 12), crownMat);
      base.position.y = 0.04;
      this.accessoryMount.add(base);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 8), crownMat);
        spike.position.set(Math.cos(a) * 0.1, 0.11, Math.sin(a) * 0.1);
        this.accessoryMount.add(spike);
      }
    }
  }

  setExpression(expr) {
    this.expression = expr;
    this.normalEyes.visible = expr === 'normal' || expr === 'focused';
    this.happyEyes.visible = expr === 'happy';
    this.sleepyEyes.visible = expr === 'sleepy';
  }

  moveTo(x, z, activity = 'idle', facingAngle = null, holdingPhone = null) {
    const safeGoal = pushOutOfWalls(x, z, 0.32);
    const goalChanged = Math.hypot(safeGoal.x - this.targetPos.x, safeGoal.z - this.targetPos.z) > 0.06;
    this.targetPos.set(safeGoal.x, 0, safeGoal.z);
    this.activity = activity;
    if (holdingPhone !== null && holdingPhone !== undefined) {
      this.holdingPhone = !!holdingPhone;
    }
    this.desiredFacing = facingAngle !== null ? facingAngle : null;
    if (goalChanged || this.waypoints.length === 0) {
      this.waypoints = computeWallFreePath(this.position.x, this.position.z, safeGoal.x, safeGoal.z);
    }
  }

  triggerWave() {
    this.waveTimer = 1.6;
    this.setExpression('happy');
  }

  triggerWatering() {
    this.waterTimer = 2.4;
    this.setExpression('happy');
  }

  update(dt, elapsed) {
    // Follow doorway waypoints so characters walk through doorways, never through walls
    let activeTarget = this.waypoints.length > 0 ? this.waypoints[0] : this.targetPos;
    let dx = activeTarget.x - this.position.x;
    let dz = activeTarget.z - this.position.z;
    let dist = Math.hypot(dx, dz);

    while (this.waypoints.length > 1 && dist < 0.14) {
      this.waypoints.shift();
      activeTarget = this.waypoints[0];
      dx = activeTarget.x - this.position.x;
      dz = activeTarget.z - this.position.z;
      dist = Math.hypot(dx, dz);
    }

    const isMoving = dist > 0.05;

    if (isMoving) {
      const speed = 3.9;
      const step = Math.min(dist, speed * dt);
      const rawX = this.position.x + (dx / dist) * step;
      const rawZ = this.position.z + (dz / dist) * step;
      const clamped = pushOutOfWalls(rawX, rawZ, 0.28);
      this.position.x = clamped.x;
      this.position.z = clamped.z;
      const targetAngle = Math.atan2(dx, dz);
      this._lerpAngle(targetAngle, dt * 11);
      this.walkPhase += dt * 15;
    } else if (this.desiredFacing !== null && this.desiredFacing !== undefined) {
      this._lerpAngle(this.desiredFacing, dt * 8);
    }

    let danceOffsetX = 0;
    let danceOffsetZ = 0;
    let danceYaw = 0;
    if (!isMoving && this.activity === 'dance') {
      // Gentle slow-dance sway around center
      const sway = Math.sin(elapsed * 2.0);
      danceOffsetX = Math.cos(elapsed * 1.1) * 0.08;
      danceOffsetZ = Math.sin(elapsed * 1.1) * 0.08;
      danceYaw = sway * 0.18;
    }

    this.group.position.x = this.position.x + danceOffsetX;
    this.group.position.z = this.position.z + danceOffsetZ;
    this.group.rotation.y = this.facingAngle + danceYaw;

    let targetY = 0;
    let bodyRotX = 0;
    let bodyRotZ = 0;
    let scaleX = 1;
    let scaleY = 1;
    let scaleZ = 1;

    // Props visibility — phone works EVERYWHERE (in bed, on sofa, toilet, standing, walking!)
    const showPhone = this.holdingPhone || (!isMoving && (this.activity === 'sofa' || this.activity === 'reels'));
    this.phoneProp.visible = showPhone;
    this.mugProp.visible = !isMoving && this.activity === 'coffee' && !this.holdingPhone;
    this.bookProp.visible = !isMoving && this.activity === 'reading' && !this.holdingPhone;
    this.spatulaProp.visible = !isMoving && this.activity === 'cook' && !this.holdingPhone;
    this.broomProp.visible = !isMoving && this.activity === 'clean' && !this.holdingPhone;
    this.bathFoam.visible = !isMoving && this.activity === 'bath';
    this.wateringCan.visible = !isMoving && (this.waterTimer > 0 || this.activity === 'watering');

    if (this.phoneProp.visible) {
      const hue = (elapsed * 0.28 + (this.role === 'him' ? 0 : 0.5)) % 1;
      this.phoneScreenMat.color.setHSL(hue, 0.82, 0.72);
      // When lying on back in bed, hold phone slightly higher right above face!
      if (!isMoving && (this.activity === 'bed' || this.activity === 'bed_cuddle')) {
        this.phoneProp.position.set(0, 0.54, 0.5);
        this.phoneProp.rotation.x = -0.15 + Math.sin(elapsed * 3) * 0.04;
      } else {
        this.phoneProp.position.set(0, 0.46, 0.44);
        this.phoneProp.rotation.x = -0.35 + Math.sin(elapsed * 3) * 0.04;
      }
    }

    if (this.waterTimer > 0) {
      this.waterTimer = Math.max(0, this.waterTimer - dt);
      this.wateringCan.rotation.x = 0.45 + Math.sin(elapsed * 10) * 0.12;
      if (this.waterTimer === 0 && this.activity === 'watering') {
        this.activity = 'idle';
      }
    }

    if (this.waveTimer > 0) {
      this.waveTimer = Math.max(0, this.waveTimer - dt);
    }

    if (isMoving) {
      const hop = Math.abs(Math.sin(this.walkPhase));
      targetY = hop * 0.16;
      scaleY = 1 + (hop - 0.5) * 0.14;
      scaleX = 1 - (hop - 0.5) * 0.08;
      scaleZ = scaleX;
      this.legs.forEach((leg, i) => {
        const s = Math.sin(this.walkPhase + (i % 2 === 0 ? 0 : Math.PI));
        leg.position.y = 0.15 + Math.max(0, s) * 0.06;
        leg.rotation.x = s * 0.45;
      });
      this.leftArm.rotation.z = Math.PI / 2.2 + Math.sin(this.walkPhase) * 0.35;
      this.rightArm.rotation.z = -Math.PI / 2.2 + Math.sin(this.walkPhase) * 0.35;
      this.setExpression('normal');
    } else if (this.activity === 'bed' || this.activity === 'bed_cuddle') {
      targetY = 0.56;
      bodyRotX = -Math.PI / 2 + 0.12;
      if (this.activity === 'bed_cuddle') {
        bodyRotZ = this.role === 'him' ? -0.2 : 0.2;
      }
      const breath = Math.sin(elapsed * 2.1 + this.idlePhase);
      scaleY = 1 + breath * 0.035;
      scaleX = 1 - breath * 0.02;
      this.legs.forEach((leg) => {
        leg.position.y = 0.15;
        leg.rotation.x = 0;
      });
      if (this.holdingPhone) {
        this.leftArm.rotation.z = Math.PI / 3.4;
        this.rightArm.rotation.z = -Math.PI / 3.4;
        this.setExpression('focused');
      } else {
        this.leftArm.rotation.z = Math.PI / 2.6;
        this.rightArm.rotation.z = -Math.PI / 2.6;
        this.setExpression(this.activity === 'bed_cuddle' ? 'happy' : (this.waveTimer > 0 ? 'happy' : 'sleepy'));
      }
    } else if (this.activity === 'sofa_cuddle') {
      // Cuddled right up together watching TV/reels!
      targetY = 0.33;
      bodyRotZ = this.role === 'him' ? -0.17 : 0.17;
      const sway = Math.sin(elapsed * 2.2) * 0.025;
      scaleY = 1 + sway;
      this.legs.forEach((leg) => {
        leg.position.y = 0.16;
        leg.rotation.x = -0.55;
      });
      // Reach inner arm gently toward partner
      this.leftArm.rotation.z = this.role === 'her' ? 0.55 : Math.PI / 2.8;
      this.rightArm.rotation.z = this.role === 'him' ? -0.55 : -Math.PI / 2.8;
      this.setExpression('happy');
    } else if (this.activity === 'sofa' || this.activity === 'reels') {
      targetY = 0.32;
      const bob = Math.sin(elapsed * 3.0 + this.idlePhase) * 0.02;
      scaleY = 1 + bob;
      this.legs.forEach((leg) => {
        leg.position.y = 0.16;
        leg.rotation.x = -0.55;
      });
      this.leftArm.rotation.z = Math.PI / 3.2;
      this.rightArm.rotation.z = -Math.PI / 3.2;
      this.setExpression(this.waveTimer > 0 ? 'happy' : 'focused');
    } else if (this.activity === 'dining') {
      targetY = 0.3;
      const chew = Math.sin(elapsed * 4.5 + this.idlePhase) * 0.03;
      scaleY = 1 + chew;
      this.legs.forEach((leg) => {
        leg.position.y = 0.16;
        leg.rotation.x = -0.5;
      });
      this.leftArm.rotation.z = Math.PI / 3.0;
      this.rightArm.rotation.z = -Math.PI / 3.0 + Math.sin(elapsed * 4) * 0.15;
      this.setExpression('happy');
    } else if (this.activity === 'desk') {
      targetY = 0.28;
      const typeBob = Math.sin(elapsed * 14) * 0.14;
      this.leftArm.rotation.z = Math.PI / 2.8 + typeBob;
      this.rightArm.rotation.z = -Math.PI / 2.8 - typeBob;
      this.legs.forEach((leg) => {
        leg.position.y = 0.16;
        leg.rotation.x = -0.45;
      });
      this.setExpression(this.waveTimer > 0 ? 'happy' : 'focused');
    } else if (this.activity === 'reading') {
      const breath = Math.sin(elapsed * 2.2) * 0.02;
      scaleY = 1 + breath;
      this.leftArm.rotation.z = Math.PI / 3.4;
      this.rightArm.rotation.z = -Math.PI / 3.4;
      this.setExpression('focused');
    } else if (this.activity === 'cook') {
      const stir = Math.sin(elapsed * 8) * 0.3;
      this.rightArm.rotation.z = -Math.PI / 3 + stir;
      this.leftArm.rotation.z = Math.PI / 2.5;
      this.spatulaProp.rotation.z = stir * 0.5;
      this.setExpression('happy');
    } else if (this.activity === 'clean') {
      const sweep = Math.sin(elapsed * 9) * 0.38;
      this.rightArm.rotation.z = -Math.PI / 3 + sweep;
      this.leftArm.rotation.z = Math.PI / 2.5 - sweep * 0.4;
      this.broomProp.rotation.z = sweep * 0.8;
      targetY = Math.abs(Math.sin(elapsed * 9)) * 0.05;
      this.setExpression('happy');
    } else if (this.activity === 'dishes') {
      const scrub = Math.sin(elapsed * 12) * 0.25;
      this.leftArm.rotation.z = Math.PI / 3 + scrub;
      this.rightArm.rotation.z = -Math.PI / 3 - scrub;
      this.setExpression('happy');
    } else if (this.activity === 'bath') {
      // Relaxing inside the warm tub with foam on head!
      targetY = 0.26 + Math.sin(elapsed * 2.4) * 0.025;
      this.legs.forEach((leg) => {
        leg.position.y = 0.16;
        leg.rotation.x = -0.7;
      });
      this.leftArm.rotation.z = Math.PI / 2.4;
      this.rightArm.rotation.z = -Math.PI / 2.4;
      this.setExpression('happy');
    } else if (this.activity === 'toilet') {
      targetY = 0.3;
      this.legs.forEach((leg) => {
        leg.position.y = 0.16;
        leg.rotation.x = -0.55;
      });
      this.leftArm.rotation.z = Math.PI / 2.6;
      this.rightArm.rotation.z = -Math.PI / 2.6;
      this.setExpression('normal');
    } else if (this.activity === 'wash') {
      const brush = Math.sin(elapsed * 13) * 0.25;
      this.rightArm.rotation.z = -0.8 + brush;
      this.leftArm.rotation.z = Math.PI / 2.4;
      this.setExpression('happy');
    } else if (this.activity === 'dance') {
      const sway = Math.sin(elapsed * 2.5);
      targetY = Math.abs(sway) * 0.08;
      bodyRotZ = sway * 0.12;
      this.leftArm.rotation.z = Math.PI / 3.2;
      this.rightArm.rotation.z = -Math.PI / 3.2;
      this.setExpression('happy');
    } else {
      const breath = Math.sin(elapsed * 2.8 + this.idlePhase);
      scaleY = 1 + breath * 0.035;
      scaleX = 1 - breath * 0.022;
      scaleZ = scaleX;
      this.legs.forEach((leg) => {
        leg.position.y = 0.15;
        leg.rotation.x = 0;
      });
      if (this.waveTimer > 0) {
        this.rightArm.rotation.z = -0.5 + Math.sin(elapsed * 16) * 0.45;
        this.leftArm.rotation.z = Math.PI / 2.2;
        targetY = Math.abs(Math.sin(elapsed * 9)) * 0.12;
        this.setExpression('happy');
      } else {
        this.leftArm.rotation.z = Math.PI / 2.2 + breath * 0.06;
        this.rightArm.rotation.z = -Math.PI / 2.2 - breath * 0.06;
        this.setExpression(this.waterTimer > 0 || this.activity === 'hug' ? 'happy' : 'normal');
      }
    }

    this.bodyRoot.position.y += (targetY - this.bodyRoot.position.y) * Math.min(1, dt * 10);
    this.bodyRoot.rotation.x += (bodyRotX - this.bodyRoot.rotation.x) * Math.min(1, dt * 8);
    this.bodyRoot.rotation.z += (bodyRotZ - this.bodyRoot.rotation.z) * Math.min(1, dt * 8);
    this.bodyRoot.scale.set(scaleX, scaleY, scaleZ);
    this.shadow.visible = !['bed', 'bed_cuddle', 'sofa', 'sofa_cuddle', 'desk', 'dining', 'bath', 'toilet'].includes(
      this.activity
    );

    if (this.normalEyes.visible) {
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.isBlinking = !this.isBlinking;
        this.blinkTimer = this.isBlinking ? 0.11 : 2.2 + Math.random() * 3.4;
      }
      this.normalEyes.scale.y = this.isBlinking ? 0.12 : 1;
    }
  }

  _lerpAngle(target, t) {
    let diff = target - this.facingAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.facingAngle += diff * Math.min(1, t);
  }
}

export const FURNITURE_OBSTACLES = [
  // Bedroom: bed & nightstand
  { minX: -6.45, maxX: -3.75, minZ: -4.95, maxZ: -2.15 },
  { minX: -7.1, maxX: -6.2, minZ: -4.85, maxZ: -3.95 },
  // Living room: TV console, coffee table, sofa, floor lamp, vinyl, Christmas tree
  { minX: -1.0, maxX: 2.0, minZ: -5.25, maxZ: -4.45 },
  { minX: -0.35, maxX: 1.35, minZ: -3.95, maxZ: -2.95 },
  { minX: -0.95, maxX: 1.95, minZ: -2.85, maxZ: -1.45 },
  { minX: -1.95, maxX: -1.25, minZ: -4.9, maxZ: -4.2 },
  { minX: -2.1, maxX: -0.8, minZ: -1.0, maxZ: -0.1 },
  { minX: 1.75, maxX: 3.1, minZ: -4.85, maxZ: -3.45 },
  // Study: bookshelf & desk
  { minX: 3.85, maxX: 6.15, minZ: -5.25, maxZ: -4.45 },
  { minX: 5.55, maxX: 7.1, minZ: -3.3, maxZ: -0.5 },
  // Kitchen: left counter strip (fridge, stove, sink) & dining table
  { minX: -7.15, maxX: -5.8, minZ: 0.4, maxZ: 5.15 },
  { minX: -3.45, maxX: -1.25, minZ: 2.05, maxZ: 3.65 },
  // Bathroom: tub, toilet, vanity sink
  { minX: 4.55, maxX: 7.0, minZ: 1.15, maxZ: 2.55 },
  { minX: 5.9, maxX: 7.05, minZ: 3.7, maxZ: 4.75 },
  { minX: 2.25, maxX: 3.3, minZ: 2.85, maxZ: 4.45 },
  // Interior partition walls
  { minX: -2.4, maxX: -2.0, minZ: -5.3, maxZ: -2.1 },
  { minX: -7.2, maxX: -4.1, minZ: -0.35, maxZ: 0.05 },
  { minX: 2.95, maxX: 3.35, minZ: -5.3, maxZ: -2.8 },
  { minX: 3.8, maxX: 7.2, minZ: 0.55, maxZ: 0.95 },
  { minX: 2.0, maxX: 2.4, minZ: 1.85, maxZ: 5.3 },
];

export function isPointBlocked(x, z, pad = 0.22) {
  if (x < -6.6 || x > 6.6 || z < -4.8 || z > 4.8) return true;
  for (const b of FURNITURE_OBSTACLES) {
    if (x >= b.minX - pad && x <= b.maxX + pad && z >= b.minZ - pad && z <= b.maxZ + pad) {
      return true;
    }
  }
  return false;
}

export function findSafeFloorSpot(refX, refZ) {
  // Try rings around the target point to guarantee a clear spot outside furniture
  const radii = [0.75, 1.15, 1.55, 2.05];
  const angles = [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4, Math.PI, -(3 * Math.PI) / 4, -Math.PI / 2, -Math.PI / 4];
  for (const r of radii) {
    for (const a of angles) {
      const cx = refX + Math.cos(a) * r;
      const cz = refZ + Math.sin(a) * r;
      if (!isPointBlocked(cx, cz, 0.25)) {
        return { x: Number(cx.toFixed(2)), z: Number(cz.toFixed(2)) };
      }
    }
  }
  // Cozy open living-room floor fallback
  return { x: 0.4, z: 0.45 };
}

export class CatPet {
  constructor(initialState = {}) {
    this.group = new THREE.Group();
    this.group.userData = { interactive: true, type: 'cat' };

    this.bodyRoot = new THREE.Group();
    this.group.add(this.bodyRoot);

    this.position = new THREE.Vector3(initialState.x ?? 0.9, 0, initialState.z ?? 0.9);
    this.targetPos = this.position.clone();
    this.facingAngle = initialState.rot ?? 0;
    this.desiredFacing = null;
    this.activity = initialState.activity ?? 'idle'; // idle | eating | bed | purr

    this.walkPhase = 0;
    this.idlePhase = Math.random() * Math.PI * 2;
    this.purrTimer = 0;
    this.blinkTimer = 2.5;
    this.isBlinking = false;

    this._buildMesh();
    this.group.position.copy(this.position);
  }

  _buildMesh() {
    const furMat = new THREE.MeshStandardMaterial({ color: 0xffc68a, roughness: 0.5 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff2e0, roughness: 0.55 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff8fb8, roughness: 0.45 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1724, roughness: 0.15 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Soft radial shadow
    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.68),
      new THREE.MeshBasicMaterial({
        color: 0x141022,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.044;
    this.group.add(this.shadow);

    // Generous invisible touch hitbox so tapping the cat on mobile is effortless
    const hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 10, 10),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hitMesh.position.set(0, 0.35, 0);
    this.group.add(hitMesh);

    // Chubby loaf body
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.28, 0.48, 5, 0.13), furMat);
    body.position.set(0, 0.24, -0.02);
    body.castShadow = true;
    this.bodyRoot.add(body);

    // Cute cream chest patch
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), creamMat);
    chest.position.set(0, 0.22, 0.16);
    this.bodyRoot.add(chest);

    // Round head
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.4, 0.18);
    this.bodyRoot.add(this.headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 16), furMat);
    head.scale.set(1.12, 0.96, 1.0);
    head.castShadow = true;
    this.headGroup.add(head);

    // Pointy rounded cat ears + pink inner ear
    const earGeo = new THREE.ConeGeometry(0.075, 0.15, 10);
    const innerGeo = new THREE.ConeGeometry(0.042, 0.095, 8);
    [-0.12, 0.12].forEach((ex) => {
      const ear = new THREE.Mesh(earGeo, furMat);
      ear.position.set(ex, 0.18, 0.0);
      ear.rotation.z = ex < 0 ? 0.26 : -0.26;
      const inner = new THREE.Mesh(innerGeo, pinkMat);
      inner.position.set(ex, 0.17, 0.028);
      inner.rotation.z = ex < 0 ? 0.26 : -0.26;
      this.headGroup.add(ear, inner);
    });

    // Cute collar with tiny golden bell
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.022, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0xff5c8a, roughness: 0.4 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.31, 0.13);
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.5, roughness: 0.25 })
    );
    bell.position.set(0, 0.28, 0.27);
    this.bodyRoot.add(collar, bell);

    // Eyes (open / happy / sleepy)
    this.normalEyes = new THREE.Group();
    const eyeGeo = new THREE.SphereGeometry(0.034, 10, 10);
    const sparkGeo = new THREE.SphereGeometry(0.013, 8, 8);
    [-0.082, 0.082].forEach((ex) => {
      const e = new THREE.Mesh(eyeGeo, eyeMat);
      e.position.set(ex, 0.02, 0.175);
      const sp = new THREE.Mesh(sparkGeo, whiteMat);
      sp.position.set(ex - 0.01, 0.032, 0.2);
      this.normalEyes.add(e, sp);
    });
    this.headGroup.add(this.normalEyes);

    const arcGeo = new THREE.TorusGeometry(0.036, 0.012, 6, 12, Math.PI);
    this.happyEyes = new THREE.Group();
    this.sleepyEyes = new THREE.Group();
    [-0.082, 0.082].forEach((ex) => {
      const hArc = new THREE.Mesh(arcGeo, eyeMat);
      hArc.position.set(ex, 0.01, 0.185);
      this.happyEyes.add(hArc);

      const sArc = new THREE.Mesh(arcGeo, eyeMat);
      sArc.position.set(ex, 0.025, 0.185);
      sArc.rotation.z = Math.PI;
      this.sleepyEyes.add(sArc);
    });
    this.happyEyes.visible = false;
    this.sleepyEyes.visible = false;
    this.headGroup.add(this.happyEyes, this.sleepyEyes);

    // Tiny pink nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), pinkMat);
    nose.position.set(0, -0.018, 0.198);
    this.headGroup.add(nose);

    // 4 cute little paws
    const pawGeo = new THREE.CapsuleGeometry(0.048, 0.08, 6, 10);
    const pawPos = [
      [-0.11, 0.09, 0.12],
      [0.11, 0.09, 0.12],
      [-0.11, 0.09, -0.14],
      [0.11, 0.09, -0.14],
    ];
    this.paws = pawPos.map(([px, py, pz]) => {
      const paw = new THREE.Mesh(pawGeo, creamMat);
      paw.position.set(px, py, pz);
      paw.castShadow = true;
      this.bodyRoot.add(paw);
      return paw;
    });

    // Swishing upright curved tail
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, 0.28, -0.24);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.26, 6, 10), furMat);
    tail.position.set(0, 0.13, -0.05);
    tail.rotation.x = -0.45;
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), creamMat);
    tailTip.position.set(0, 0.26, -0.11);
    this.tailPivot.add(tail, tailTip);
    this.bodyRoot.add(this.tailPivot);
  }

  moveTo(x, z, activity = 'idle', facingAngle = null) {
    this.targetPos.set(x, 0, z);
    this.activity = activity;
    this.desiredFacing = facingAngle !== null ? facingAngle : null;
  }

  triggerPurr() {
    this.purrTimer = 3.0;
  }

  update(dt, elapsed) {
    const dx = this.targetPos.x - this.position.x;
    const dz = this.targetPos.z - this.position.z;
    const dist = Math.hypot(dx, dz);
    const isMoving = dist > 0.05;

    if (isMoving) {
      const speed = 4.6;
      const step = Math.min(dist, speed * dt);
      this.position.x += (dx / dist) * step;
      this.position.z += (dz / dist) * step;
      const targetAngle = Math.atan2(dx, dz);
      this._lerpAngle(targetAngle, dt * 13);
      this.walkPhase += dt * 19;
    } else if (this.desiredFacing !== null && this.desiredFacing !== undefined) {
      this._lerpAngle(this.desiredFacing, dt * 9);
    }

    this.group.position.x = this.position.x;
    this.group.position.z = this.position.z;
    this.group.rotation.y = this.facingAngle;

    if (this.purrTimer > 0) this.purrTimer = Math.max(0, this.purrTimer - dt);

    let targetY = 0;
    let scaleY = 1;
    let scaleX = 1;
    let headPitch = 0;

    if (isMoving) {
      const hop = Math.abs(Math.sin(this.walkPhase));
      targetY = hop * 0.14;
      this.paws.forEach((p, i) => {
        p.rotation.x = Math.sin(this.walkPhase + (i < 2 ? 0 : Math.PI)) * 0.6;
      });
      this.tailPivot.rotation.z = Math.sin(elapsed * 12) * 0.28;
      this._setEyes('normal');
    } else if (this.activity === 'bed') {
      // Curled cozily on top of the bed blanket!
      targetY = 0.62;
      const breath = Math.sin(elapsed * 2.2) * 0.04;
      scaleY = 0.84 + breath;
      scaleX = 1.12 - breath * 0.5;
      this.paws.forEach((p) => { p.rotation.x = 0; });
      this.tailPivot.rotation.z = Math.sin(elapsed * 2.0) * 0.18;
      this._setEyes(this.purrTimer > 0 ? 'happy' : 'sleepy');
    } else if (this.activity === 'catbed') {
      // Curled cozily inside her plush cat bed next to the floor lamp & sofa!
      targetY = 0.12;
      const breath = Math.sin(elapsed * 2.2) * 0.04;
      scaleY = 0.84 + breath;
      scaleX = 1.12 - breath * 0.5;
      this.paws.forEach((p) => { p.rotation.x = 0; });
      this.tailPivot.rotation.z = Math.sin(elapsed * 2.3) * 0.2;
      this._setEyes(this.purrTimer > 0 ? 'happy' : 'sleepy');
    } else if (this.activity === 'eating') {
      headPitch = 0.45 + Math.sin(elapsed * 11) * 0.14;
      this.tailPivot.rotation.z = Math.sin(elapsed * 9) * 0.35;
      this._setEyes('happy');
    } else {
      const breath = Math.sin(elapsed * 3.0 + this.idlePhase) * 0.03;
      scaleY = 1 + breath;
      scaleX = 1 - breath * 0.6;
      this.paws.forEach((p) => { p.rotation.x = 0; });
      this.tailPivot.rotation.z = Math.sin(elapsed * (this.purrTimer > 0 ? 11 : 3.4)) * (this.purrTimer > 0 ? 0.4 : 0.22);
      if (this.purrTimer > 0) {
        targetY = Math.abs(Math.sin(elapsed * 8)) * 0.05;
        this._setEyes('happy');
      } else {
        this._setEyes('normal');
      }
    }

    this.bodyRoot.position.y += (targetY - this.bodyRoot.position.y) * Math.min(1, dt * 10);
    this.bodyRoot.scale.set(scaleX, scaleY, scaleX);
    this.headGroup.rotation.x += (headPitch - this.headGroup.rotation.x) * Math.min(1, dt * 10);
    this.shadow.visible = this.activity !== 'bed' && this.activity !== 'catbed';

    if (this.normalEyes.visible) {
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.isBlinking = !this.isBlinking;
        this.blinkTimer = this.isBlinking ? 0.1 : 2.5 + Math.random() * 3.0;
      }
      this.normalEyes.scale.y = this.isBlinking ? 0.12 : 1;
    }
  }

  _setEyes(mode) {
    this.normalEyes.visible = mode === 'normal';
    this.happyEyes.visible = mode === 'happy';
    this.sleepyEyes.visible = mode === 'sleepy';
  }

  _lerpAngle(target, t) {
    let diff = target - this.facingAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.facingAngle += diff * Math.min(1, t);
  }
}
