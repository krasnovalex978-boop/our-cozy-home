import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MascotCharacter, CatPet } from './characters.js';

export const LIGHTING_MOODS = {
  morning: {
    label: 'Утро ☀️',
    bg: 0x262942,
    skyTop: '#7cc6fe',
    skyBot: '#ffe2b8',
    hemiSky: 0xfff5e4,
    hemiGround: 0xd8b89a,
    hemiInt: 1.05,
    sunColor: 0xffe4b5,
    sunInt: 1.55,
    sunPos: [9, 14, 7],
    lampInt: 0.25,
    fairyOn: false,
  },
  day: {
    label: 'День 🌤️',
    bg: 0x1f2438,
    skyTop: '#5cb3ff',
    skyBot: '#d9f2ff',
    hemiSky: 0xffffff,
    hemiGround: 0xc9b59c,
    hemiInt: 1.2,
    sunColor: 0xfffaf0,
    sunInt: 1.75,
    sunPos: [6, 15, 6],
    lampInt: 0.0,
    fairyOn: false,
  },
  sunset: {
    label: 'Закат 🌇',
    bg: 0x23192d,
    skyTop: '#4e2a66',
    skyBot: '#ff8a65',
    hemiSky: 0xffb899,
    hemiGround: 0x6b475c,
    hemiInt: 0.85,
    sunColor: 0xff7e5f,
    sunInt: 1.35,
    sunPos: [-9, 9, 6],
    lampInt: 1.85,
    fairyOn: true,
  },
  night: {
    label: 'Ночной уют 🌙',
    bg: 0x131020,
    skyTop: '#0c0f24',
    skyBot: '#242754',
    hemiSky: 0x6c75b5,
    hemiGround: 0x2b2338,
    hemiInt: 0.56,
    sunColor: 0x8ea4ff,
    sunInt: 0.45,
    sunPos: [-7, 12, -5],
    lampInt: 3.0,
    fairyOn: true,
  },
  romantic: {
    label: 'Романтика 🕯️',
    bg: 0x1a1021,
    skyTop: '#1c0f2e',
    skyBot: '#5c2448',
    hemiSky: 0xffa6c9,
    hemiGround: 0x3a2033,
    hemiInt: 0.52,
    sunColor: 0xff94b2,
    sunInt: 0.4,
    sunPos: [-6, 10, 4],
    lampInt: 3.3,
    fairyOn: true,
  },
};

export const FURNITURE_SPOTS = {
  bed: {
    him: { x: -5.65, z: -3.4, rot: 0 },
    her: { x: -4.55, z: -3.4, rot: 0 },
  },
  bed_cuddle: {
    him: { x: -5.36, z: -3.4, rot: 0.15 },
    her: { x: -4.84, z: -3.4, rot: -0.15 },
  },
  sofa: {
    him: { x: 0.0, z: -2.15, rot: Math.PI },
    her: { x: 1.0, z: -2.15, rot: Math.PI },
  },
  sofa_cuddle: {
    him: { x: 0.25, z: -2.15, rot: Math.PI - 0.18 },
    her: { x: 0.75, z: -2.15, rot: Math.PI + 0.18 },
  },
  dance: {
    him: { x: 0.12, z: -0.45, rot: Math.PI / 2 },
    her: { x: 0.88, z: -0.45, rot: -Math.PI / 2 },
  },
  desk: {
    him: { x: 5.45, z: -2.0, rot: Math.PI / 2 },
    her: { x: 5.45, z: -1.1, rot: Math.PI / 2 },
  },
  bookshelf: {
    him: { x: 4.5, z: -3.75, rot: Math.PI },
    her: { x: 5.75, z: -3.75, rot: Math.PI },
  },
  dining: {
    him: { x: -3.55, z: 2.85, rot: Math.PI / 2 },
    her: { x: -1.15, z: 2.85, rot: -Math.PI / 2 },
  },
  stove: {
    him: { x: -5.55, z: 2.55, rot: -Math.PI / 2 },
    her: { x: -5.55, z: 3.25, rot: -Math.PI / 2 },
  },
  coffee: {
    him: { x: -5.55, z: 3.9, rot: -Math.PI / 2 },
    her: { x: -5.55, z: 4.45, rot: -Math.PI / 2 },
  },
  sink: {
    him: { x: -5.55, z: 4.35, rot: -Math.PI / 2 },
    her: { x: -5.55, z: 4.35, rot: -Math.PI / 2 },
  },
  clean: {
    him: { x: 0.2, z: -0.35, rot: 0.2 },
    her: { x: 0.9, z: -0.35, rot: -0.2 },
  },
  fridge: {
    him: { x: -5.45, z: 1.0, rot: -Math.PI / 2 },
    her: { x: -5.45, z: 1.55, rot: -Math.PI / 2 },
  },
  bath: {
    him: { x: 5.45, z: 1.85, rot: 0 },
    her: { x: 6.05, z: 1.85, rot: 0 },
  },
  toilet: {
    him: { x: 6.28, z: 4.18, rot: -Math.PI / 2 },
    her: { x: 6.28, z: 4.18, rot: -Math.PI / 2 },
  },
  wash: {
    him: { x: 3.55, z: 3.65, rot: -Math.PI / 2 },
    her: { x: 3.55, z: 4.2, rot: -Math.PI / 2 },
  },
  plant_monstera: { x: -3.15, z: -3.85 },
  plant_blossom: { x: -1.1, z: 4.15 },
  plant_cactus: { x: 5.75, z: -4.15 },
  plant_herbs: { x: -5.55, z: 4.75 },
  tree: {
    him: { x: 1.85, z: -3.15, rot: 0.65 },
    her: { x: 2.85, z: -3.15, rot: -0.55 },
  },
  cat_bowl: { x: 0.55, z: 1.55, rot: Math.PI / 2 },
  cat_lounge: { x: -1.55, z: -2.85, rot: 0.55 },
  cat_bed: { x: -5.1, z: -2.55, rot: 0 },
};

export const ROOM_CAMERAS = {
  all: { target: [0, 0.2, 0.1], pos: [0.4, 15.2, 13.8] },
  top: { target: [0, 0.2, 0.0], pos: [0, 20.5, 4.2] },
  bedroom: { target: [-4.9, 0.2, -2.9], pos: [-4.6, 8.8, 4.2] },
  living: { target: [0.5, 0.2, -2.1], pos: [0.6, 8.6, 5.2] },
  study: { target: [5.2, 0.2, -2.4], pos: [4.8, 8.6, 4.8] },
  kitchen: { target: [-3.5, 0.2, 2.7], pos: [-3.2, 8.8, 10.2] },
  bathroom: { target: [4.8, 0.2, 3.0], pos: [4.6, 8.6, 10.4] },
};

export function detectRoomAt(x, z) {
  if (x < -2.2 && z < -0.15) return 'bedroom';
  if (x < 2.2 && z >= -0.15) return 'kitchen';
  if (x >= 2.2 && z >= 0.75) return 'bathroom';
  if (x >= 3.15 && z < 0.75) return 'study';
  return 'living';
}

export class ApartmentScene {
  constructor(container, callbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.interactiveObjects = [];
    this.particles = [];
    this.plantsMeshes = {};
    this.fridgeNotesGroup = new THREE.Group();
    this.vinylPlaying = false;
    this.tvPlaying = false;
    this.tvReelIndex = 0;
    this.tvMode = 'reels'; // 'reels' | 'cinema'
    this.candleLit = false;
    this.floorLampOn = true;
    this.bedLampOn = true;
    this.hasBouquet = false;
    this.treeLightsOn = true;
    this.mealType = 'none';
    this.currentMood = 'sunset';
    this.topDownMode = false;
    this.followRole = null;
    this.followPaused = false;

    this._initRenderer();
    this._initCamera();
    this._initLights();
    this._buildApartment();
    this._initCharacters();
    this._initPointerEvents();

    this.clock = new THREE.Clock();
    this._animate();
  }

  _initRenderer() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(LIGHTING_MOODS.sunset.bg);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.container.appendChild(this.renderer.domElement);

    window.addEventListener('resize', () => this._onResize());
  }

  _initCamera() {
    const aspect = this.container.clientWidth / Math.max(1, this.container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.1, 120);
    this.camera.position.set(0.4, 11.2, 9.5);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.09;
    this.controls.target.set(0.4, 0.35, -0.5);
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 24;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = 1.08;
    // Full smooth 360° orbit around your character's axis so you can always look behind your back
    this.controls.minAzimuthAngle = -Infinity;
    this.controls.maxAzimuthAngle = Infinity;
    this.controls.rotateSpeed = 0.58;
    this.controls.zoomSpeed = 0.75;
    this.controls.enablePan = false;
  }

  setFollowRole(role) {
    this.followRole = role;
    this.followPaused = false;
  }

  focusCamera(presetKey) {
    const preset = ROOM_CAMERAS[presetKey];
    if (!preset) return;
    this.topDownMode = presetKey === 'top';
    this.followPaused = presetKey === 'all' || presetKey === 'top';
    if (presetKey === 'all' || presetKey === 'top') {
      this._cameraGoal = new THREE.Vector3(...preset.pos);
      this._targetGoal = new THREE.Vector3(...preset.target);
    } else {
      // Shift target smoothly to room center WITHOUT spinning the user's current camera angle!
      const nextTarget = new THREE.Vector3(...preset.target);
      const offset = this.camera.position.clone().sub(this.controls.target);
      // Keep comfortable viewing distance if zoomed way out
      if (offset.length() > 14) offset.setLength(11.5);
      this._targetGoal = nextTarget;
      this._cameraGoal = nextTarget.clone().add(offset);
    }
  }

  setTopDownView(enabled) {
    this.focusCamera(enabled ? 'top' : 'all');
  }

  _initLights() {
    this.hemiLight = new THREE.HemisphereLight(0xffb899, 0x6b475c, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xff9b71, 1.4);
    this.sunLight.position.set(-9, 11, 6);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1536, 1536);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 36;
    const d = 10.5;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0003;
    this.sunLight.shadow.normalBias = 0.045;
    this.sunLight.shadow.radius = 3;
    this.scene.add(this.sunLight);

    // Living floor lamp
    this.floorLampLight = new THREE.PointLight(0xffc978, 1.8, 11, 1.6);
    this.floorLampLight.position.set(-1.6, 2.55, -4.45);
    this.scene.add(this.floorLampLight);

    // Bedroom bedside lamp
    this.bedLampLight = new THREE.PointLight(0xffb870, 1.1, 7.5, 1.7);
    this.bedLampLight.position.set(-6.5, 1.35, -4.4);
    this.scene.add(this.bedLampLight);

    // Study desk lamp
    this.deskLampLight = new THREE.PointLight(0xffe7b8, 1.1, 6.5, 1.7);
    this.deskLampLight.position.set(6.2, 1.7, -2.55);
    this.scene.add(this.deskLampLight);

    // Bathroom soft mirror light
    this.bathLight = new THREE.PointLight(0xd9f4ff, 1.0, 7.5, 1.6);
    this.bathLight.position.set(4.5, 2.4, 3.0);
    this.scene.add(this.bathLight);

    // Dining candle flickering light
    this.candleLight = new THREE.PointLight(0xffa73b, 0, 6.5, 1.7);
    this.candleLight.position.set(-2.35, 1.32, 2.85);
    this.scene.add(this.candleLight);

    // TV ambient glow
    this.tvLight = new THREE.PointLight(0x8be9fd, 0, 6.5, 1.7);
    this.tvLight.position.set(0.5, 1.5, -4.2);
    this.scene.add(this.tvLight);

    // Christmas tree warm festive glow
    this.treeLight = new THREE.PointLight(0xffd27d, 1.5, 6.5, 1.7);
    this.treeLight.position.set(2.42, 1.85, -4.15);
    this.scene.add(this.treeLight);
  }

  _makeWoodTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#d9b589';
    ctx.fillRect(0, 0, 512, 512);
    const planks = 8;
    const ph = 512 / planks;
    for (let i = 0; i < planks; i++) {
      const shade = 205 + ((i * 19) % 24) - 12;
      ctx.fillStyle = `rgb(${shade + 12}, ${shade - 22}, ${shade - 62})`;
      ctx.fillRect(0, i * ph + 2, 512, ph - 3);
      ctx.fillStyle = 'rgba(92, 58, 33, 0.16)';
      ctx.fillRect(0, i * ph, 512, 2);
      const seamX = ((i * 167 + 90) % 440) + 30;
      ctx.fillRect(seamX, i * ph, 2, ph);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.6, 2.6);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _makeTileTexture(colorA, colorB, repeatX, repeatY) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const step = 64;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
        ctx.fillRect(x * step, y * step, step, step);
        ctx.strokeStyle = 'rgba(80,70,90,0.12)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x * step + 1, y * step + 1, step - 2, step - 2);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildApartment() {
    const roomW = 14.4;
    const roomD = 10.6;
    const wallH = 3.25;

    // Outer diorama base slab
    const baseSlab = new THREE.Mesh(
      new RoundedBoxGeometry(roomW + 0.8, 0.48, roomD + 0.8, 4, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x352e47, roughness: 0.72 })
    );
    baseSlab.position.y = -0.25;
    baseSlab.receiveShadow = true;
    this.scene.add(baseSlab);

    // Main oak floor (clickable to walk!)
    const floorMat = new THREE.MeshStandardMaterial({
      map: this._makeWoodTexture(),
      roughness: 0.78,
      metalness: 0.02,
    });
    this.floor = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.06, roomD), floorMat);
    this.floor.position.y = -0.03;
    this.floor.receiveShadow = true;
    this.floor.userData = { interactive: true, type: 'floor' };
    this.scene.add(this.floor);
    this.interactiveObjects.push(this.floor);

    // Kitchen warm checkerboard tile floor (Front-Left & Front-Center)
    const kitchenTile = new THREE.Mesh(
      new THREE.BoxGeometry(9.0, 0.02, 5.15),
      new THREE.MeshStandardMaterial({
        map: this._makeTileTexture('#f7eee1', '#ead9c5', 4.2, 2.5),
        roughness: 0.62,
      })
    );
    kitchenTile.position.set(-2.7, 0.01, 2.72);
    kitchenTile.receiveShadow = true;
    kitchenTile.userData = { interactive: true, type: 'floor' };
    this.scene.add(kitchenTile);
    this.interactiveObjects.push(kitchenTile);

    // Bathroom sky-mint ceramic tile floor (Front-Right)
    const bathTile = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 0.02, 4.55),
      new THREE.MeshStandardMaterial({
        map: this._makeTileTexture('#e8f6fb', '#d0ecf6', 2.8, 2.6),
        roughness: 0.45,
      })
    );
    bathTile.position.set(4.7, 0.01, 3.02);
    bathTile.receiveShadow = true;
    bathTile.userData = { interactive: true, type: 'floor' };
    this.scene.add(bathTile);
    this.interactiveObjects.push(bathTile);

    // Outer Walls
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf7efe4, roughness: 0.85 });
    const innerWallMat = new THREE.MeshStandardMaterial({ color: 0xf2e7da, roughness: 0.84 });
    const bathWallMat = new THREE.MeshStandardMaterial({ color: 0xe3f1f6, roughness: 0.72 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xe2d2bf, roughness: 0.75 });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.48, wallH, 0.24), wallMat);
    backWall.position.set(0, wallH / 2, -roomD / 2 - 0.12);
    backWall.receiveShadow = true;
    this.backWallMesh = backWall;
    this.scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, wallH, roomD + 0.24), wallMat);
    leftWall.position.set(-roomW / 2 - 0.12, wallH / 2, 0);
    leftWall.receiveShadow = true;
    this.leftWallMesh = leftWall;
    this.scene.add(leftWall);

    // Right cutaway wall (higher in back study, lower in front bathroom for clear visibility)
    const rightBackWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.4, 5.9), wallMat);
    rightBackWall.position.set(roomW / 2 + 0.12, 1.2, -2.35);
    rightBackWall.receiveShadow = true;
    this.rightBackWallMesh = rightBackWall;
    const rightFrontWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.45, 4.7), bathWallMat);
    rightFrontWall.position.set(roomW / 2 + 0.12, 0.725, 2.95);
    rightFrontWall.receiveShadow = true;
    this.scene.add(rightBackWall, rightFrontWall);

    // Interior Partition Walls (cutaway height ~1.75 so rooms are distinct yet top-down view stays super open!)
    const partH = 1.72;
    const addPartition = (w, d, x, z, mat = innerWallMat, h = partH) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.03), mat);
      m.position.set(x, h / 2, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.scene.add(m);
    };

    // Bedroom <-> Living divider (open doorway Z = -2.2..0)
    addPartition(0.2, 3.1, -2.2, -3.75);
    // Bedroom <-> Kitchen divider (open doorway X = -4.2..-2.2)
    addPartition(3.0, 0.2, -5.7, -0.15);
    // Living <-> Study accent divider (keeps open studio feel)
    addPartition(0.2, 2.4, 3.15, -4.1);
    // Bathroom Top divider (open doorway X = 2.2..3.9)
    addPartition(3.3, 0.2, 5.55, 0.75, bathWallMat, 1.65);
    // Bathroom Left divider (open doorway Z = 0.75..1.95)
    addPartition(0.2, 3.35, 2.2, 3.62, bathWallMat, 1.55);

    // Baseboards on outer back & left walls
    const bbBack = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.18, 0.05), trimMat);
    bbBack.position.set(0, 0.09, -roomD / 2 + 0.025);
    const bbLeft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, roomD), trimMat);
    bbLeft.position.set(-roomW / 2 + 0.025, 0.09, 0);
    this.scene.add(bbBack, bbLeft);

    // Cozy rugs
    const livingRug = new THREE.Mesh(
      new THREE.CylinderGeometry(2.0, 2.0, 0.03, 40),
      new THREE.MeshStandardMaterial({ color: 0xf4dfd0, roughness: 0.95 })
    );
    livingRug.position.set(0.5, 0.015, -1.1);
    livingRug.receiveShadow = true;
    this.scene.add(livingRug);

    const rugRing = new THREE.Mesh(
      new THREE.RingGeometry(1.52, 1.68, 40),
      new THREE.MeshBasicMaterial({ color: 0xe6b8a2, side: THREE.DoubleSide })
    );
    rugRing.rotation.x = -Math.PI / 2;
    rugRing.position.set(0.5, 0.033, -1.1);
    this.scene.add(rugRing);

    const bedRug = new THREE.Mesh(
      new RoundedBoxGeometry(2.9, 0.03, 1.25, 3, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xdbeee3, roughness: 0.95 })
    );
    bedRug.position.set(-5.1, 0.015, -1.35);
    bedRug.receiveShadow = true;
    this.scene.add(bedRug);

    this._buildWindowsAndFairyLights(roomW, roomD, wallH);
    this._buildBedZone();
    this._buildLivingRoomZone();
    this._buildStudyZone();
    this._buildKitchenAndDiningZone();
    this._buildBathroomZone();
    this._buildChristmasTree();
    this._buildCatCorner();
    this._buildPlants();
    this._buildWalkRipple();
  }

  _buildWindowsAndFairyLights(roomW, roomD, wallH) {
    this.skyCanvas = document.createElement('canvas');
    this.skyCanvas.width = 256;
    this.skyCanvas.height = 160;
    this.skyTex = new THREE.CanvasTexture(this.skyCanvas);
    this.skyTex.colorSpace = THREE.SRGBColorSpace;

    const makeWindow = (x, w = 2.2) => {
      const winGroup = new THREE.Group();
      winGroup.position.set(x, 1.9, -roomD / 2 + 0.03);
      const frameMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });

      const skyPane = new THREE.Mesh(
        new THREE.PlaneGeometry(w, 1.38),
        new THREE.MeshBasicMaterial({ map: this.skyTex })
      );
      winGroup.add(skyPane);

      const topBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.1, 0.12), frameMat);
      topBar.position.y = 0.72;
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.11, 0.24), frameMat);
      botBar.position.set(0, -0.72, 0.05);
      const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.12), frameMat);
      leftBar.position.x = -w / 2 - 0.05;
      const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.12), frameMat);
      rightBar.position.x = w / 2 + 0.05;
      const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.44, 0.08), frameMat);
      winGroup.add(topBar, botBar, leftBar, rightBar, midBar);

      const curtainMat = new THREE.MeshStandardMaterial({ color: 0xfff4eb, roughness: 0.9 });
      [-w / 2 - 0.04, w / 2 + 0.04].forEach((cx) => {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 1.72, 12), curtainMat);
        c.position.set(cx, -0.02, 0.11);
        winGroup.add(c);
      });

      winGroup.userData = { interactive: true, type: 'window_sky' };
      this.windowGroup = winGroup;
      this.scene.add(winGroup);
      this.interactiveObjects.push(winGroup);
    };

    // Bedroom panoramic window
    makeWindow(-5.1, 2.3);

    // Warm fairy lights spanning across bedroom, living room & study back wall
    this.fairyBulbs = [];
    const bulbGeo = new THREE.SphereGeometry(0.055, 10, 10);
    for (let i = 0; i < 23; i++) {
      const t = i / 22;
      const x = -6.6 + t * 13.2;
      const sag = Math.sin(t * Math.PI * 5) * 0.16;
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffe9a8,
        emissive: 0xffc864,
        emissiveIntensity: 1.5,
      });
      const bulb = new THREE.Mesh(bulbGeo, mat);
      bulb.position.set(x, wallH - 0.24 - Math.abs(sag), -roomD / 2 + 0.08);
      this.scene.add(bulb);
      this.fairyBulbs.push(bulb);
    }
  }

  _updateSkyCanvas(moodKey) {
    const mood = LIGHTING_MOODS[moodKey] || LIGHTING_MOODS.sunset;
    const ctx = this.skyCanvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 160);
    grad.addColorStop(0, mood.skyTop);
    grad.addColorStop(1, mood.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 160);

    if (moodKey === 'night' || moodKey === 'romantic') {
      ctx.fillStyle = moodKey === 'romantic' ? '#ffd6eb' : '#fff9d6';
      for (let i = 0; i < 32; i++) {
        const sx = (i * 47 + 19) % 244 + 6;
        const sy = (i * 31 + 11) % 98 + 8;
        ctx.beginPath();
        ctx.arc(sx, sy, i % 3 === 0 ? 2.1 : 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(198, 42, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mood.skyTop;
      ctx.beginPath();
      ctx.arc(204, 38, 13, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = moodKey === 'sunset' ? '#ffe082' : '#fff8cc';
      ctx.beginPath();
      ctx.arc(185, moodKey === 'sunset' ? 92 : 45, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      [[64, 48, 22], [86, 48, 18], [46, 52, 15], [142, 65, 16], [160, 66, 14]].forEach(([x, y, r]) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    this.skyTex.needsUpdate = true;
  }

  _buildBedZone() {
    const bed = new THREE.Group();
    bed.position.set(-5.1, 0, -3.55);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb9855a, roughness: 0.65 });
    const mattressMat = new THREE.MeshStandardMaterial({ color: 0xfffaf3, roughness: 0.85 });
    const blanketMat = new THREE.MeshStandardMaterial({ color: 0x9c89d6, roughness: 0.85 });
    const greenPillowMat = new THREE.MeshStandardMaterial({ color: 0xa7f3c8, roughness: 0.8 });
    const pinkPillowMat = new THREE.MeshStandardMaterial({ color: 0xffc2df, roughness: 0.8 });

    const frame = new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.34, 2.6, 4, 0.06), woodMat);
    frame.position.y = 0.2;
    frame.castShadow = true;
    frame.receiveShadow = true;

    const headboard = new THREE.Mesh(new RoundedBoxGeometry(2.55, 1.15, 0.16, 4, 0.06), woodMat);
    headboard.position.set(0, 0.62, -1.26);
    headboard.castShadow = true;

    const mattress = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.28, 2.4, 4, 0.08), mattressMat);
    mattress.position.set(0, 0.44, 0.02);
    mattress.receiveShadow = true;

    const blanket = new THREE.Mesh(new RoundedBoxGeometry(2.34, 0.26, 1.5, 5, 0.1), blanketMat);
    blanket.position.set(0, 0.48, 0.46);
    blanket.castShadow = true;
    blanket.receiveShadow = true;

    const p1 = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.2, 0.52, 4, 0.09), greenPillowMat);
    p1.position.set(-0.56, 0.64, -0.8);
    p1.rotation.x = 0.12;
    p1.castShadow = true;

    const p2 = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.2, 0.52, 4, 0.09), pinkPillowMat);
    p2.position.set(0.56, 0.64, -0.8);
    p2.rotation.x = 0.12;
    p2.castShadow = true;

    bed.add(frame, headboard, mattress, blanket, p1, p2);
    bed.userData = { interactive: true, type: 'bed', label: 'Кровать' };
    this.scene.add(bed);
    this.interactiveObjects.push(bed);

    // Nightstand + warm clickable bedside lamp (ночник)
    const nightGroup = new THREE.Group();
    const stand = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.56, 0.58, 3, 0.04), woodMat);
    stand.position.set(-6.68, 0.28, -4.42);
    stand.castShadow = true;

    const miniLampBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.12, 0.2, 12),
      new THREE.MeshStandardMaterial({ color: 0xe6c8a8 })
    );
    miniLampBase.position.set(-6.68, 0.66, -4.42);
    const miniLampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.22, 0.24, 16),
      new THREE.MeshStandardMaterial({ color: 0xffe6b8, emissive: 0xffb347, emissiveIntensity: 0.7 })
    );
    miniLampShade.position.set(-6.68, 0.86, -4.42);
    this.miniLampShadeMat = miniLampShade.material;
    nightGroup.add(stand, miniLampBase, miniLampShade);
    nightGroup.userData = { interactive: true, type: 'bed_lamp', label: 'Ночник' };
    this.scene.add(nightGroup);
    this.interactiveObjects.push(nightGroup);
  }

  _buildLivingRoomZone() {
    // Plush loveseat sofa facing back-wall TV
    const sofa = new THREE.Group();
    sofa.position.set(0.5, 0, -2.15);

    const fabricMat = new THREE.MeshStandardMaterial({ color: 0x7a8fa6, roughness: 0.88 });
    const base = new THREE.Mesh(new RoundedBoxGeometry(2.55, 0.38, 1.05, 4, 0.12), fabricMat);
    base.position.y = 0.24;
    base.castShadow = true;
    base.receiveShadow = true;

    const back = new THREE.Mesh(new RoundedBoxGeometry(2.55, 0.7, 0.28, 4, 0.12), fabricMat);
    back.position.set(0, 0.56, 0.4);
    back.castShadow = true;

    const armL = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.54, 1.0, 4, 0.1), fabricMat);
    armL.position.set(-1.14, 0.44, 0.02);
    armL.castShadow = true;
    const armR = armL.clone();
    armR.position.x = 1.14;

    const c1 = new THREE.Mesh(
      new RoundedBoxGeometry(0.36, 0.34, 0.16, 3, 0.07),
      new THREE.MeshStandardMaterial({ color: 0x7bf1a8, roughness: 0.8 })
    );
    c1.position.set(-0.85, 0.56, 0.2);
    c1.rotation.z = 0.18;
    const c2 = new THREE.Mesh(
      new RoundedBoxGeometry(0.36, 0.34, 0.16, 3, 0.07),
      new THREE.MeshStandardMaterial({ color: 0xff9ec7, roughness: 0.8 })
    );
    c2.position.set(0.85, 0.56, 0.2);
    c2.rotation.z = -0.18;

    sofa.add(base, back, armL, armR, c1, c2);
    sofa.userData = { interactive: true, type: 'sofa', label: 'Диван — Рилсы и Кино в обнимку' };
    this.scene.add(sofa);
    this.interactiveObjects.push(sofa);

    // Big Home Cinema TV + Console
    const tvGroup = new THREE.Group();
    tvGroup.position.set(0.5, 0, -4.85);

    const consoleMesh = new THREE.Mesh(
      new RoundedBoxGeometry(2.7, 0.5, 0.56, 4, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xc8996e, roughness: 0.65 })
    );
    consoleMesh.position.y = 0.25;
    consoleMesh.castShadow = true;
    tvGroup.add(consoleMesh);

    const tvBezel = new THREE.Mesh(
      new RoundedBoxGeometry(2.55, 1.46, 0.09, 3, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x222030, roughness: 0.35 })
    );
    tvBezel.position.set(0, 1.56, -0.2);
    tvBezel.castShadow = true;
    tvGroup.add(tvBezel);

    this.tvCanvas = document.createElement('canvas');
    this.tvCanvas.width = 256;
    this.tvCanvas.height = 144;
    this.tvTex = new THREE.CanvasTexture(this.tvCanvas);
    this.tvTex.colorSpace = THREE.SRGBColorSpace;
    this.tvScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(2.38, 1.3),
      new THREE.MeshBasicMaterial({ map: this.tvTex })
    );
    this.tvScreen.position.set(0, 1.56, -0.145);
    tvGroup.add(this.tvScreen);

    tvGroup.userData = { interactive: true, type: 'sofa', label: 'Телевизор / Кино' };
    this.scene.add(tvGroup);
    this.interactiveObjects.push(tvGroup);

    // Coffee Table + Popcorn Bowl + Gift Flower Bouquet!
    const cTableGroup = new THREE.Group();
    cTableGroup.position.set(0.5, 0, -3.45);
    const cTable = new THREE.Mesh(
      new RoundedBoxGeometry(1.4, 0.32, 0.72, 3, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xdeb68a, roughness: 0.65 })
    );
    cTable.position.y = 0.16;
    cTable.castShadow = true;
    cTable.receiveShadow = true;
    cTableGroup.add(cTable);

    // Cute popcorn bucket
    const popcornBucket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.085, 0.16, 12),
      new THREE.MeshStandardMaterial({ color: 0xff6b81 })
    );
    popcornBucket.position.set(-0.35, 0.4, 0.02);
    const popcornTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff0b3 })
    );
    popcornTop.scale.set(1, 0.6, 1);
    popcornTop.position.set(-0.35, 0.49, 0.02);
    cTableGroup.add(popcornBucket, popcornTop);

    // Romantic Flower Bouquet in glass vase (appears when gifted!)
    this.bouquetGroup = new THREE.Group();
    this.bouquetGroup.position.set(0.28, 0.32, 0);
    const vase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 0.22, 14),
      new THREE.MeshStandardMaterial({ color: 0xd9f4ff, roughness: 0.15, transparent: true, opacity: 0.75 })
    );
    vase.position.y = 0.11;
    this.bouquetGroup.add(vase);
    const roseColors = [0xff4d88, 0xff85bc, 0xffd166, 0xff5c8a, 0xffa6d1];
    roseColors.forEach((col, i) => {
      const a = (i / roseColors.length) * Math.PI * 2;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.01, 0.012, 0.28, 6),
        new THREE.MeshStandardMaterial({ color: 0x2e9c58 })
      );
      stem.position.set(Math.cos(a) * 0.04, 0.22, Math.sin(a) * 0.04);
      stem.rotation.z = -Math.cos(a) * 0.25;
      stem.rotation.x = Math.sin(a) * 0.25;
      const bud = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 10, 10),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 })
      );
      bud.position.set(Math.cos(a) * 0.09, 0.36 + (i % 2) * 0.04, Math.sin(a) * 0.09);
      this.bouquetGroup.add(stem, bud);
    });
    this.bouquetGroup.visible = false;
    cTableGroup.add(this.bouquetGroup);

    cTableGroup.userData = { interactive: true, type: 'romance' };
    this.scene.add(cTableGroup);
    this.interactiveObjects.push(cTableGroup);

    // Floor Lamp
    const lamp = new THREE.Group();
    lamp.position.set(-1.6, 0, -4.55);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xe6c88a, metalness: 0.5, roughness: 0.35 });
    const lbase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 18), poleMat);
    lbase.position.y = 0.03;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 2.35, 10), poleMat);
    pole.position.y = 1.2;
    pole.castShadow = true;
    this.floorLampShadeMat = new THREE.MeshStandardMaterial({
      color: 0xfff1d6,
      emissive: 0xffb85c,
      emissiveIntensity: 0.85,
      roughness: 0.7,
    });
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 0.44, 20), this.floorLampShadeMat);
    shade.position.y = 2.42;
    lamp.add(lbase, pole, shade);
    lamp.userData = { interactive: true, type: 'floor_lamp', label: 'Торшер' };
    this.scene.add(lamp);
    this.interactiveObjects.push(lamp);

    // Vinyl Player Corner
    const vinyl = new THREE.Group();
    vinyl.position.set(-1.45, 0, -0.55);
    const credenza = new THREE.Mesh(
      new RoundedBoxGeometry(1.05, 0.65, 0.6, 3, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xa67452, roughness: 0.7 })
    );
    credenza.position.y = 0.33;
    credenza.castShadow = true;
    const deck = new THREE.Mesh(
      new RoundedBoxGeometry(0.6, 0.1, 0.48, 3, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x2c283c, roughness: 0.4 })
    );
    deck.position.set(-0.08, 0.7, 0);
    this.vinylDisc = new THREE.Group();
    this.vinylDisc.position.set(-0.1, 0.76, 0);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.015, 24),
      new THREE.MeshStandardMaterial({ color: 0x12101a, roughness: 0.25 })
    );
    const label = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.018, 16),
      new THREE.MeshStandardMaterial({ color: 0xff85bc })
    );
    const dot = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.02, 0.09),
      new THREE.MeshBasicMaterial({ color: 0x7bf1a8 })
    );
    dot.position.set(0.1, 0.005, 0);
    this.vinylDisc.add(disc, label, dot);
    vinyl.add(credenza, deck, this.vinylDisc);
    vinyl.userData = { interactive: true, type: 'vinyl' };
    this.scene.add(vinyl);
    this.interactiveObjects.push(vinyl);
  }

  _buildStudyZone() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xc29368, roughness: 0.62 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x996b47, roughness: 0.68 });

    // 1. Tall Bookshelf packed with colorful 3D books!
    const shelf = new THREE.Group();
    shelf.position.set(5.0, 0, -4.85);

    const frameBack = new THREE.Mesh(new RoundedBoxGeometry(2.1, 2.35, 0.08, 2, 0.02), darkWoodMat);
    frameBack.position.set(0, 1.18, -0.22);
    const sideL = new THREE.Mesh(new RoundedBoxGeometry(0.1, 2.35, 0.52, 2, 0.02), woodMat);
    sideL.position.set(-1.02, 1.18, 0);
    sideL.castShadow = true;
    const sideR = sideL.clone();
    sideR.position.x = 1.02;
    shelf.add(frameBack, sideL, sideR);

    const bookColors = [0xff7eb6, 0x4ade80, 0x60a5fa, 0xfbbf24, 0xc084fc, 0xf87171, 0x34d399, 0xfb923c];
    const shelfHeights = [0.1, 0.64, 1.18, 1.72, 2.28];
    shelfHeights.forEach((sy, rowIdx) => {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.08, 0.5), woodMat);
      plank.position.set(0, sy, 0);
      plank.castShadow = true;
      plank.receiveShadow = true;
      shelf.add(plank);

      if (rowIdx < 4) {
        // Populate row with neat colorful books
        let cursorX = -0.86;
        for (let b = 0; b < 9; b++) {
          if (cursorX > 0.78) break;
          // Leave occasional cute gap for decor
          if ((rowIdx === 1 && b === 4) || (rowIdx === 2 && b === 6)) {
            const decor = new THREE.Mesh(
              new THREE.SphereGeometry(0.11, 12, 12),
              new THREE.MeshStandardMaterial({ color: rowIdx === 1 ? 0xffe066 : 0xff9ec7, roughness: 0.3 })
            );
            decor.position.set(cursorX + 0.08, sy + 0.15, 0.02);
            shelf.add(decor);
            cursorX += 0.25;
            continue;
          }
          const bw = 0.09 + ((b * 7 + rowIdx * 3) % 4) * 0.022;
          const bh = 0.3 + ((b * 13 + rowIdx * 5) % 5) * 0.032;
          const book = new THREE.Mesh(
            new RoundedBoxGeometry(bw, bh, 0.3, 2, 0.01),
            new THREE.MeshStandardMaterial({
              color: bookColors[(b + rowIdx * 3) % bookColors.length],
              roughness: 0.6,
            })
          );
          book.position.set(cursorX + bw / 2, sy + 0.04 + bh / 2, 0.02);
          if (b === 8 && rowIdx === 0) book.rotation.z = 0.18;
          book.castShadow = true;
          shelf.add(book);
          cursorX += bw + 0.025;
        }
      }
    });

    shelf.userData = { interactive: true, type: 'bookshelf', label: 'Стеллаж с книгами' };
    this.scene.add(shelf);
    this.interactiveObjects.push(shelf);

    // 2. Full Home Office Desk with Laptop, Monitor, Desk Lamp & Chair
    const desk = new THREE.Group();
    desk.position.set(6.4, 0, -1.9);

    const top = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.09, 2.55, 3, 0.03), woodMat);
    top.position.y = 0.84;
    top.castShadow = true;
    top.receiveShadow = true;
    desk.add(top);

    // Side drawer cabinet on left end of desk
    const drawers = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.8, 0.56, 3, 0.04), darkWoodMat);
    drawers.position.set(0, 0.4, 0.92);
    drawers.castShadow = true;
    desk.add(drawers);

    [[-0.42, -1.12], [0.42, -1.12]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.84, 8), darkWoodMat);
      leg.position.set(lx, 0.42, lz);
      desk.add(leg);
    });

    // Laptop
    const lapMat = new THREE.MeshStandardMaterial({ color: 0xd9dce6, metalness: 0.3, roughness: 0.35 });
    const lapBase = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.03, 0.52, 2, 0.01), lapMat);
    lapBase.position.set(-0.08, 0.9, -0.35);
    const lapLid = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.34, 0.5, 2, 0.01), lapMat);
    lapLid.position.set(0.11, 1.06, -0.35);
    lapLid.rotation.z = -0.18;
    const lapScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 0.28),
      new THREE.MeshBasicMaterial({ color: 0x9be7ff })
    );
    lapScreen.position.set(0.09, 1.06, -0.35);
    lapScreen.rotation.y = -Math.PI / 2;
    desk.add(lapBase, lapLid, lapScreen);

    // Secondary Widescreen Monitor
    const monStand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.09, 0.22, 10),
      new THREE.MeshStandardMaterial({ color: 0x2b283a })
    );
    monStand.position.set(0.25, 0.99, 0.32);
    const monFrame = new THREE.Mesh(
      new RoundedBoxGeometry(0.05, 0.48, 0.82, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x232030 })
    );
    monFrame.position.set(0.25, 1.28, 0.32);
    const monScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.41),
      new THREE.MeshBasicMaterial({ color: 0xb5e8c3 })
    );
    monScreen.position.set(0.22, 1.28, 0.32);
    monScreen.rotation.y = -Math.PI / 2;
    desk.add(monStand, monFrame, monScreen);

    // Cute Desk Lamp
    const dlBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.12, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: 0xffe066 })
    );
    dlBase.position.set(0.2, 0.9, -0.95);
    const dlStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.46, 8),
      new THREE.MeshStandardMaterial({ color: 0xffe066 })
    );
    dlStem.position.set(0.2, 1.12, -0.95);
    const dlHead = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffc857, emissiveIntensity: 0.7 })
    );
    dlHead.position.set(0.1, 1.34, -0.92);
    dlHead.rotation.z = 0.6;
    desk.add(dlBase, dlStem, dlHead);

    // Swivel Office Chair
    const chairSeat = new THREE.Mesh(
      new RoundedBoxGeometry(0.62, 0.12, 0.62, 3, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xffc6d9, roughness: 0.75 })
    );
    chairSeat.position.set(-0.95, 0.46, -0.1);
    const chairBack = new THREE.Mesh(
      new RoundedBoxGeometry(0.12, 0.56, 0.58, 3, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xffc6d9, roughness: 0.75 })
    );
    chairBack.position.set(-1.24, 0.76, -0.1);
    const chairStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.45, 8),
      new THREE.MeshStandardMaterial({ color: 0x3a374b })
    );
    chairStem.position.set(-0.95, 0.22, -0.1);
    desk.add(chairSeat, chairBack, chairStem);

    desk.userData = { interactive: true, type: 'desk', label: 'Рабочее место' };
    this.scene.add(desk);
    this.interactiveObjects.push(desk);
  }

  _buildKitchenAndDiningZone() {
    // 1. Retro Mint Fridge with 3D sticky notes
    const fridge = new THREE.Group();
    fridge.position.set(-6.5, 0, 1.0);
    const fridgeMat = new THREE.MeshStandardMaterial({ color: 0xcbeee6, roughness: 0.35, metalness: 0.08 });
    const fBody = new THREE.Mesh(new RoundedBoxGeometry(0.95, 2.08, 0.92, 5, 0.12), fridgeMat);
    fBody.position.y = 1.04;
    fBody.castShadow = true;
    const handleMat = new THREE.MeshStandardMaterial({ color: 0xffe4b5, roughness: 0.3, metalness: 0.35 });
    const h1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.35, 6, 10), handleMat);
    h1.position.set(0.5, 1.38, 0.26);
    const h2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.22, 6, 10), handleMat);
    h2.position.set(0.5, 0.62, 0.26);
    this.fridgeNotesGroup.position.set(0.485, 1.25, -0.05);
    fridge.add(fBody, h1, h2, this.fridgeNotesGroup);
    fridge.userData = { interactive: true, type: 'fridge', label: 'Холодильник с записками' };
    this.scene.add(fridge);
    this.interactiveObjects.push(fridge);

    // 2. Stove / Cooktop Counter
    const stoveGroup = new THREE.Group();
    stoveGroup.position.set(-6.45, 0, 2.55);
    const cabMat = new THREE.MeshStandardMaterial({ color: 0xf6ebd8, roughness: 0.65 });
    const topMat = new THREE.MeshStandardMaterial({ color: 0xc8996e, roughness: 0.55 });
    const stoveCab = new THREE.Mesh(new RoundedBoxGeometry(0.98, 0.92, 1.65, 3, 0.04), cabMat);
    stoveCab.position.y = 0.46;
    stoveCab.castShadow = true;
    const stoveTop = new THREE.Mesh(new RoundedBoxGeometry(1.04, 0.08, 1.7, 3, 0.03), topMat);
    stoveTop.position.y = 0.95;

    // Induction cooktop & simmering pot
    const cooktop = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.03, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x222030, roughness: 0.25 })
    );
    cooktop.position.set(0.05, 1.0, -0.08);
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.17, 0.18, 16),
      new THREE.MeshStandardMaterial({ color: 0xff7b89, roughness: 0.35, metalness: 0.25 })
    );
    pot.position.set(0.04, 1.1, -0.2);
    const pan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.15, 0.06, 16),
      new THREE.MeshStandardMaterial({ color: 0x3b384c, roughness: 0.4 })
    );
    pan.position.set(0.08, 1.05, 0.2);
    stoveGroup.add(stoveCab, stoveTop, cooktop, pot, pan);
    stoveGroup.userData = { interactive: true, type: 'stove', label: 'Плита — Приготовить ужин' };
    this.scene.add(stoveGroup);
    this.interactiveObjects.push(stoveGroup);

    // 3. Coffee & Sink Counter
    const coffeeCounter = new THREE.Group();
    coffeeCounter.position.set(-6.45, 0, 4.18);
    const cCab = new THREE.Mesh(new RoundedBoxGeometry(0.98, 0.92, 1.58, 3, 0.04), cabMat);
    cCab.position.y = 0.46;
    cCab.castShadow = true;
    const cTop = new THREE.Mesh(new RoundedBoxGeometry(1.04, 0.08, 1.62, 3, 0.03), topMat);
    cTop.position.y = 0.95;

    // Espresso machine
    const machine = new THREE.Mesh(
      new RoundedBoxGeometry(0.42, 0.44, 0.42, 3, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xe86b7e, roughness: 0.35 })
    );
    machine.position.set(-0.08, 1.2, -0.35);
    machine.castShadow = true;

    // Sink basin + chrome faucet
    const sinkBasin = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.06, 0.56),
      new THREE.MeshStandardMaterial({ color: 0xd0d8e0, metalness: 0.55, roughness: 0.25 })
    );
    sinkBasin.position.set(0.05, 0.99, 0.28);
    const faucet = new THREE.Mesh(
      new THREE.TorusGeometry(0.09, 0.018, 8, 14, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.2 })
    );
    faucet.position.set(-0.22, 1.15, 0.28);
    coffeeCounter.add(cCab, cTop, machine, sinkBasin, faucet);
    coffeeCounter.userData = { interactive: true, type: 'coffee', label: 'Кофейный уголок' };
    this.scene.add(coffeeCounter);
    this.interactiveObjects.push(coffeeCounter);

    // 4. Separate Dining Table for Two + Romantic Candle + Dynamic Dinner Dishes!
    const dining = new THREE.Group();
    dining.position.set(-2.35, 0, 2.85);
    const tableWood = new THREE.MeshStandardMaterial({ color: 0xbd895c, roughness: 0.62 });

    const tableTop = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.1, 1.25, 4, 0.04), tableWood);
    tableTop.position.y = 0.78;
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    dining.add(tableTop);

    [[-0.74, -0.5], [0.74, -0.5], [-0.74, 0.5], [0.74, 0.5]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.78, 8), tableWood);
      leg.position.set(lx, 0.39, lz);
      dining.add(leg);
    });

    // Two dining chairs (Left & Right)
    const chairMat = new THREE.MeshStandardMaterial({ color: 0xf4e4d4, roughness: 0.7 });
    [[-1.18, 1], [1.18, -1]].forEach(([cx, dir]) => {
      const seat = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.09, 0.55, 3, 0.04), chairMat);
      seat.position.set(cx, 0.45, 0);
      seat.castShadow = true;
      const back = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.56, 0.52, 3, 0.04), tableWood);
      back.position.set(cx - dir * 0.24, 0.75, 0);
      const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 8), tableWood);
      cLeg.position.set(cx, 0.22, 0);
      dining.add(seat, back, cLeg);
    });

    // Plates & glasses
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    [-0.5, 0.5].forEach((px) => {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.03, 18), plateMat);
      plate.position.set(px, 0.85, 0);
      dining.add(plate);
      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.035, 0.14, 12),
        new THREE.MeshStandardMaterial({ color: 0xffc2d4, transparent: true, opacity: 0.75, roughness: 0.15 })
      );
      glass.position.set(px * 0.75, 0.91, px > 0 ? -0.25 : 0.25);
      dining.add(glass);
    });

    // Dynamic cooked meal group on table
    this.mealGroup = new THREE.Group();
    this.mealGroup.position.set(0, 0.87, 0);
    dining.add(this.mealGroup);

    // Center Romantic Candle!
    const holder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 0.04, 14),
      new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.5, roughness: 0.3 })
    );
    holder.position.set(0, 0.85, 0);
    const candleWax = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.052, 0.22, 12),
      new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.6 })
    );
    candleWax.position.set(0, 0.97, 0);
    this.candleFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.035, 0.1, 10),
      new THREE.MeshBasicMaterial({ color: 0xffbe3b })
    );
    this.candleFlame.position.set(0, 1.13, 0);
    this.candleFlame.visible = false;
    dining.add(holder, candleWax, this.candleFlame);

    dining.userData = { interactive: true, type: 'dining', label: 'Обеденный стол — Ужин при свечах' };
    this.scene.add(dining);
    this.interactiveObjects.push(dining);
  }

  updateDiningVisuals(mealType, candleLit) {
    this.candleLit = !!candleLit;
    this.candleFlame.visible = this.candleLit;
    this.candleLight.intensity = this.candleLit ? 2.2 : 0;

    if (this.mealType === mealType) return;
    this.mealType = mealType;
    while (this.mealGroup.children.length) {
      this.mealGroup.remove(this.mealGroup.children[0]);
    }
    if (!mealType || mealType === 'none') return;

    const addFood = (px) => {
      if (mealType === 'pasta') {
        const noodles = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0xffd479 })
        );
        noodles.scale.set(1, 0.45, 1);
        noodles.position.set(px, 0.03, 0);
        const sauce = new THREE.Mesh(
          new THREE.SphereGeometry(0.07, 10, 8),
          new THREE.MeshStandardMaterial({ color: 0xe64a3b })
        );
        sauce.scale.set(1, 0.4, 1);
        sauce.position.set(px, 0.06, 0);
        this.mealGroup.add(noodles, sauce);
      } else if (mealType === 'pizza') {
        const slice = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.15, 0.03, 12),
          new THREE.MeshStandardMaterial({ color: 0xf6b93b })
        );
        slice.position.set(px, 0.02, 0);
        const pep = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, 0.035, 8),
          new THREE.MeshStandardMaterial({ color: 0xd63031 })
        );
        pep.position.set(px + 0.04, 0.025, 0.03);
        this.mealGroup.add(slice, pep);
      } else if (mealType === 'sushi') {
        for (let i = -1; i <= 1; i++) {
          const roll = new THREE.Mesh(
            new THREE.CylinderGeometry(0.042, 0.042, 0.05, 10),
            new THREE.MeshStandardMaterial({ color: 0x22222e })
          );
          roll.position.set(px + i * 0.09, 0.03, 0);
          const rice = new THREE.Mesh(
            new THREE.CylinderGeometry(0.034, 0.034, 0.055, 10),
            new THREE.MeshStandardMaterial({ color: 0xffffff })
          );
          rice.position.set(px + i * 0.09, 0.03, 0);
          this.mealGroup.add(roll, rice);
        }
      } else if (mealType === 'custom') {
        // Warm homemade gourmet dish on plate
        const dish = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.1, 0.06, 14),
          new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.6 })
        );
        dish.position.set(px, 0.035, 0);
        const garnish = new THREE.Mesh(
          new THREE.SphereGeometry(0.045, 8, 8),
          new THREE.MeshStandardMaterial({ color: 0x52d681 })
        );
        garnish.scale.set(1.2, 0.5, 1.2);
        garnish.position.set(px, 0.072, 0);
        this.mealGroup.add(dish, garnish);
      } else {
        // Pancakes & berries
        for (let l = 0; l < 3; l++) {
          const p = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.11, 0.025, 14),
            new THREE.MeshStandardMaterial({ color: 0xe6a15c })
          );
          p.position.set(px, 0.02 + l * 0.026, 0);
          this.mealGroup.add(p);
        }
        const berry = new THREE.Mesh(
          new THREE.SphereGeometry(0.035, 8, 8),
          new THREE.MeshStandardMaterial({ color: 0xff4d79 })
        );
        berry.position.set(px, 0.11, 0);
        this.mealGroup.add(berry);
      }
    };
    addFood(-0.5);
    addFood(0.5);
  }

  _buildBathroomZone() {
    const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.05 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.2 });

    // 1. Cozy Bathtub with glowing turquoise water
    const tub = new THREE.Group();
    tub.position.set(5.75, 0, 1.85);
    const outerTub = new THREE.Mesh(new RoundedBoxGeometry(2.15, 0.62, 1.15, 5, 0.18), porcelainMat);
    outerTub.position.y = 0.31;
    outerTub.castShadow = true;
    const water = new THREE.Mesh(
      new RoundedBoxGeometry(1.88, 0.06, 0.88, 3, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.15, transparent: true, opacity: 0.82 })
    );
    water.position.y = 0.56;
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 10), chromeMat);
    tap.position.set(0.95, 0.72, 0);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.2, 8), chromeMat);
    spout.rotation.z = Math.PI / 2;
    spout.position.set(0.86, 0.78, 0);
    // Cute rubber ducky in the bath!
    const duckBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xffd166 })
    );
    duckBody.scale.set(1.2, 0.85, 0.9);
    duckBody.position.set(-0.55, 0.62, 0.15);
    const duckHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xffd166 })
    );
    duckHead.position.set(-0.48, 0.69, 0.15);

    tub.add(outerTub, water, tap, spout, duckBody, duckHead);
    tub.userData = { interactive: true, type: 'bath', label: 'Ванна с пеной' };
    this.scene.add(tub);
    this.interactiveObjects.push(tub);

    // 2. Cute Stylized Toilet + Toilet Paper Holder
    const toilet = new THREE.Group();
    toilet.position.set(6.45, 0, 4.18);
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.42, 16), porcelainMat);
    pedestal.position.set(-0.1, 0.21, 0);
    pedestal.castShadow = true;
    const bowl = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.2, 0.48, 4, 0.1), porcelainMat);
    bowl.position.set(-0.14, 0.44, 0);
    bowl.castShadow = true;
    const tank = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.65, 0.48, 3, 0.06), porcelainMat);
    tank.position.set(0.22, 0.66, 0);
    tank.castShadow = true;
    const flushBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 10), chromeMat);
    flushBtn.position.set(0.22, 1.0, 0);
    // Tiny TP roll
    const tpRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.11, 12), porcelainMat);
    tpRoll.rotation.x = Math.PI / 2;
    tpRoll.position.set(0.18, 0.56, 0.44);

    toilet.add(pedestal, bowl, tank, flushBtn, tpRoll);
    toilet.userData = { interactive: true, type: 'toilet', label: 'Туалет' };
    this.scene.add(toilet);
    this.interactiveObjects.push(toilet);

    // 3. Vanity Sink + Mirror (along left bathroom divider wall)
    const vanity = new THREE.Group();
    vanity.position.set(2.75, 0, 3.65);
    const cabinet = new THREE.Mesh(
      new RoundedBoxGeometry(0.75, 0.78, 1.28, 3, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x9ecae1, roughness: 0.55 })
    );
    cabinet.position.y = 0.39;
    cabinet.castShadow = true;
    const sinkTop = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.08, 1.32, 3, 0.03), porcelainMat);
    sinkTop.position.y = 0.82;
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.17, 0.1, 16), porcelainMat);
    basin.position.set(0.06, 0.88, 0);
    const sFaucet = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 8, 12, Math.PI), chromeMat);
    sFaucet.position.set(-0.18, 0.98, 0);
    // Mirror on partition wall
    const mirrorFrame = new THREE.Mesh(
      new RoundedBoxGeometry(0.06, 0.72, 0.9, 3, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xffe4b5, roughness: 0.4 })
    );
    mirrorFrame.position.set(-0.39, 1.48, 0);
    const mirrorGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 0.62),
      new THREE.MeshStandardMaterial({ color: 0xcbefff, metalness: 0.75, roughness: 0.08 })
    );
    mirrorGlass.position.set(-0.355, 1.48, 0);
    mirrorGlass.rotation.y = Math.PI / 2;

    vanity.add(cabinet, sinkTop, basin, sFaucet, mirrorFrame, mirrorGlass);
    vanity.userData = { interactive: true, type: 'wash', label: 'Раковина и зеркало' };
    this.scene.add(vanity);
    this.interactiveObjects.push(vanity);

    // Fluffy Pink Bath Mat
    const bathMat = new THREE.Mesh(
      new RoundedBoxGeometry(1.4, 0.035, 0.95, 3, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xffc6df, roughness: 0.95 })
    );
    bathMat.position.set(4.55, 0.025, 3.25);
    bathMat.receiveShadow = true;
    this.scene.add(bathMat);
  }

  _buildChristmasTree() {
    const tree = new THREE.Group();
    tree.position.set(2.42, 0, -4.15);

    // Festive red tree skirt & wooden trunk
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.72, 0.04, 24),
      new THREE.MeshStandardMaterial({ color: 0xc93b52, roughness: 0.85 })
    );
    skirt.position.y = 0.02;
    skirt.receiveShadow = true;
    tree.add(skirt);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 0.42, 12),
      new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 })
    );
    trunk.position.y = 0.22;
    trunk.castShadow = true;
    tree.add(trunk);

    // 4 lush evergreen tiers
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x1f6e43, roughness: 0.72 });
    const tiers = [
      { r: 0.72, h: 0.86, y: 0.78 },
      { r: 0.58, h: 0.76, y: 1.24 },
      { r: 0.43, h: 0.64, y: 1.66 },
      { r: 0.27, h: 0.5, y: 2.02 },
    ];
    tiers.forEach((t) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 14), pineMat);
      cone.position.y = t.y;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);
    });

    // Glowing golden topper star
    this.treeStarMat = new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xffbf36,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    });
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), this.treeStarMat);
    star.position.y = 2.34;
    star.scale.set(1, 1.15, 0.55);
    this.treeStar = star;
    tree.add(star);

    // Colorful ornaments & twinkling garland lights spiralling up the tree
    this.treeBulbs = [];
    const ornamentColors = [0xff4d6d, 0xffd166, 0x7bf1a8, 0xff85bc, 0x60a5fa];
    for (let i = 0; i < 20; i++) {
      const frac = i / 19;
      const y = 0.54 + frac * 1.56;
      const radius = (0.68 * (1 - frac) + 0.14) * 0.96;
      const angle = frac * Math.PI * 6.5;
      const isBulb = i % 2 === 0;
      if (isBulb) {
        const bMat = new THREE.MeshStandardMaterial({
          color: 0xfff3b0,
          emissive: i % 4 === 0 ? 0xffc857 : 0xff85bc,
          emissiveIntensity: 1.8,
        });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), bMat);
        bulb.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        tree.add(bulb);
        this.treeBulbs.push(bulb);
      } else {
        const bauble = new THREE.Mesh(
          new THREE.SphereGeometry(0.068, 10, 10),
          new THREE.MeshStandardMaterial({
            color: ornamentColors[i % ornamentColors.length],
            roughness: 0.22,
            metalness: 0.35,
          })
        );
        bauble.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        tree.add(bauble);
      }
    }

    // Dynamic gifts group under the tree (base festive boxes + user-placed gifts!)
    this.treeGiftsGroup = new THREE.Group();
    tree.add(this.treeGiftsGroup);
    this.updateTreeGifts([]);

    tree.userData = { interactive: true, type: 'tree', label: 'Новогодняя ёлка и подарки' };
    this.scene.add(tree);
    this.interactiveObjects.push(tree);
  }

  updateTreeGifts(gifts = []) {
    if (!this.treeGiftsGroup) return;
    while (this.treeGiftsGroup.children.length) {
      this.treeGiftsGroup.remove(this.treeGiftsGroup.children[0]);
    }
    const slots = [
      [-0.42, 0.36, 0.27, 0.22, 0.27, 0.3],
      [0.36, 0.4, 0.25, 0.2, 0.25, -0.25],
      [0.0, 0.54, 0.23, 0.17, 0.23, 0.15],
      [-0.54, -0.1, 0.22, 0.19, 0.22, 0.5],
      [0.54, 0.06, 0.23, 0.2, 0.23, -0.4],
      [-0.22, 0.58, 0.2, 0.16, 0.2, -0.15],
      [0.24, 0.62, 0.2, 0.17, 0.2, 0.35],
    ];
    const palette = [
      [0x4ade80, 0xfff3b0],
      [0xff85bc, 0xffffff],
      [0xffd166, 0xff4d6d],
      [0x60a5fa, 0xfff3b0],
      [0xc084fc, 0xffd6e8],
    ];

    // Always show at least 2 cozy decorative boxes plus every user gift (up to 7 visible boxes)
    const totalCount = Math.min(slots.length, Math.max(2, gifts.length + 1));
    for (let i = 0; i < totalCount; i++) {
      const [x, z, w, h, d, rotY] = slots[i];
      const userGift = gifts[i];
      const [boxCol, ribCol] = userGift
        ? userGift.from === 'him'
          ? [0x4ade80, 0xfff3b0]
          : [0xff85bc, 0xffffff]
        : palette[i % palette.length];

      const g = new THREE.Group();
      g.position.set(x, h / 2 + 0.04, z);
      g.rotation.y = rotY;
      const box = new THREE.Mesh(
        new RoundedBoxGeometry(w, h, d, 2, 0.02),
        new THREE.MeshStandardMaterial({
          color: boxCol,
          roughness: 0.42,
          emissive: userGift && !userGift.opened ? boxCol : 0x000000,
          emissiveIntensity: userGift && !userGift.opened ? 0.18 : 0,
        })
      );
      box.castShadow = true;
      const r1 = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.042),
        new THREE.MeshStandardMaterial({ color: ribCol, roughness: 0.3 })
      );
      const r2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.042, h + 0.02, d + 0.02),
        new THREE.MeshStandardMaterial({ color: ribCol, roughness: 0.3 })
      );
      g.add(box, r1, r2);
      if (userGift?.opened) {
        g.scale.set(0.95, 0.72, 0.95);
      }
      this.treeGiftsGroup.add(g);
    }
  }

  _buildCatCorner() {
    // Cute cat food & water bowls near the living/kitchen passage
    const corner = new THREE.Group();
    corner.position.set(1.05, 0, 1.55);

    const mat = new THREE.Mesh(
      new RoundedBoxGeometry(0.65, 0.02, 0.42, 2, 0.01),
      new THREE.MeshStandardMaterial({ color: 0xffd6e8, roughness: 0.9 })
    );
    mat.position.y = 0.01;

    const bowl1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.15, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0xff85bc, roughness: 0.35 })
    );
    bowl1.position.set(-0.14, 0.05, 0);
    this.catKibble = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 12, 8),
      new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.85 })
    );
    this.catKibble.scale.set(1, 0.35, 1);
    this.catKibble.position.set(-0.14, 0.085, 0);

    const bowl2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.14, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0x7bf1a8, roughness: 0.35 })
    );
    bowl2.position.set(0.15, 0.05, 0);
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(0.105, 14),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(0.15, 0.088, 0);

    corner.add(mat, bowl1, this.catKibble, bowl2, water);
    corner.userData = { interactive: true, type: 'cat_bowl', label: 'Миска кошки' };
    this.scene.add(corner);
    this.interactiveObjects.push(corner);

    // Plush Cozy Cat Bed (лежанка) right past the floor lamp next to the sofa!
    const lounge = new THREE.Group();
    lounge.position.set(-1.55, 0, -2.85);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.13, 12, 28),
      new THREE.MeshStandardMaterial({ color: 0xf9b8d0, roughness: 0.88 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.13;
    rim.castShadow = true;
    rim.receiveShadow = true;

    const cushion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.43, 0.46, 0.12, 24),
      new THREE.MeshStandardMaterial({ color: 0xfff3e2, roughness: 0.92 })
    );
    cushion.position.y = 0.07;
    cushion.receiveShadow = true;

    // Cute tiny plush fish toy on the rim
    const toy = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x7bf1a8, roughness: 0.7 })
    );
    toy.scale.set(1.3, 0.6, 0.7);
    toy.position.set(0.32, 0.19, 0.24);

    lounge.add(rim, cushion, toy);
    lounge.userData = { interactive: true, type: 'cat_lounge', label: 'Лежанка кошки' };
    this.scene.add(lounge);
    this.interactiveObjects.push(lounge);
  }

  _buildPlants() {
    const configs = [
      { id: 'plant_monstera', x: -2.85, z: -4.6, potColor: 0xd97d54, kind: 'monstera' },
      { id: 'plant_blossom', x: -0.75, z: 4.55, potColor: 0x84c9b8, kind: 'blossom' },
      { id: 'plant_cactus', x: 6.5, z: -4.45, potColor: 0xf4a6b8, kind: 'cactus' },
      { id: 'plant_herbs', x: -6.4, z: 4.82, potColor: 0xf6d365, kind: 'herbs', yOffset: 0.98 },
    ];

    configs.forEach((cfg) => {
      const g = new THREE.Group();
      g.position.set(cfg.x, cfg.yOffset || 0, cfg.z);
      const scaleAll = cfg.kind === 'herbs' ? 0.65 : 1;
      g.scale.setScalar(scaleAll);

      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.21, 0.42, 16),
        new THREE.MeshStandardMaterial({ color: cfg.potColor, roughness: 0.65 })
      );
      pot.position.y = 0.21;
      pot.castShadow = true;
      g.add(pot);

      const soil = new THREE.Mesh(
        new THREE.CircleGeometry(0.25, 16),
        new THREE.MeshStandardMaterial({ color: 0x4b3621, roughness: 0.95 })
      );
      soil.rotation.x = -Math.PI / 2;
      soil.position.y = 0.425;
      g.add(soil);

      const foliage = new THREE.Group();
      foliage.position.y = 0.42;
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x3ec473, roughness: 0.55 });
      const bloomGroup = new THREE.Group();

      if (cfg.kind === 'monstera') {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.48, 8), leafMat);
          stem.position.set(Math.cos(a) * 0.14, 0.22, Math.sin(a) * 0.14);
          stem.rotation.z = -Math.cos(a) * 0.45;
          stem.rotation.x = Math.sin(a) * 0.45;
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), leafMat);
          leaf.scale.set(1.2, 0.22, 0.95);
          leaf.position.set(Math.cos(a) * 0.3, 0.46 + (i % 2) * 0.1, Math.sin(a) * 0.3);
          leaf.rotation.y = -a;
          leaf.castShadow = true;
          foliage.add(stem, leaf);
        }
      } else if (cfg.kind === 'cactus') {
        const trunk = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.42, 8, 14), leafMat);
        trunk.position.y = 0.32;
        trunk.castShadow = true;
        const arm1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.18, 8, 10), leafMat);
        arm1.position.set(0.19, 0.36, 0);
        arm1.rotation.z = -0.4;
        const arm2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.15, 8, 10), leafMat);
        arm2.position.set(-0.18, 0.28, 0.04);
        arm2.rotation.z = 0.45;
        foliage.add(trunk, arm1, arm2);
        const topFlower = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 10, 10),
          new THREE.MeshStandardMaterial({ color: 0xff7aa8, roughness: 0.4 })
        );
        topFlower.position.y = 0.65;
        bloomGroup.add(topFlower);
      } else {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const bush = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), leafMat);
          bush.position.set(Math.cos(a) * 0.16, 0.22 + (i % 2) * 0.08, Math.sin(a) * 0.16);
          bush.castShadow = true;
          foliage.add(bush);
          const flower = new THREE.Mesh(
            new THREE.SphereGeometry(0.065, 10, 10),
            new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xff9ec7 : 0xffe066, roughness: 0.4 })
          );
          flower.position.set(Math.cos(a) * 0.22, 0.38 + (i % 2) * 0.08, Math.sin(a) * 0.22);
          bloomGroup.add(flower);
        }
      }
      foliage.add(bloomGroup);
      g.add(foliage);

      const drop = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.22, 12),
        new THREE.MeshBasicMaterial({ color: 0x56ccf2 })
      );
      drop.position.set(0, 1.35, 0);
      drop.visible = false;
      g.add(drop);

      g.userData = { interactive: true, type: 'plant', id: cfg.id };
      this.scene.add(g);
      this.interactiveObjects.push(g);
      this.plantsMeshes[cfg.id] = { group: g, foliage, leafMat, bloomGroup, drop };
    });
  }

  updatePlantsVisuals(plantsState, elapsed) {
    Object.entries(this.plantsMeshes).forEach(([id, entry]) => {
      const level = plantsState[id]?.water ?? 75;
      const healthy = level / 100;
      const c = new THREE.Color(0x9a9c5a).lerp(new THREE.Color(0x36c770), healthy);
      entry.leafMat.color.copy(c);
      const scale = 0.84 + healthy * 0.22;
      entry.foliage.scale.set(scale, 0.78 + healthy * 0.26, scale);
      entry.bloomGroup.visible = level >= 60;
      entry.drop.visible = level < 45;
      if (entry.drop.visible) {
        entry.drop.position.y = 1.3 + Math.sin(elapsed * 4.5) * 0.1;
      }
    });
  }

  updateFridgeNotesVisual(notes = []) {
    while (this.fridgeNotesGroup.children.length) {
      this.fridgeNotesGroup.remove(this.fridgeNotesGroup.children[0]);
    }
    const colors = [0xfff08a, 0xffb3d9, 0xa8f0c6, 0xb3e5fc, 0xffcc99];
    notes.slice(0, 6).forEach((_, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const note = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.2, 0.2),
        new THREE.MeshStandardMaterial({ color: colors[idx % colors.length], roughness: 0.7 })
      );
      note.position.set(0, 0.35 - row * 0.27, -0.15 + col * 0.26);
      note.rotation.x = ((idx % 3) - 1) * 0.1;
      this.fridgeNotesGroup.add(note);
    });
  }

  _updateTVScreen(elapsed) {
    const ctx = this.tvCanvas.getContext('2d');
    if (!this.tvPlaying) {
      ctx.fillStyle = '#181624';
      ctx.fillRect(0, 0, 256, 144);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▶ Рилсы и Кино вдвоём', 128, 78);
      this.tvLight.intensity = 0;
    } else if (this.tvMode === 'cinema') {
      const g = ctx.createLinearGradient(0, 0, 256, 144);
      g.addColorStop(0, '#1e1342');
      g.addColorStop(0.55, '#6b2d5c');
      g.addColorStop(1, '#ff85a2');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 144);
      // Twinkling romantic cinema stars & moon
      ctx.fillStyle = 'rgba(255,245,215,0.85)';
      for (let i = 0; i < 14; i++) {
        const sx = (i * 41 + Math.sin(elapsed + i) * 4) % 240 + 8;
        const sy = (i * 23) % 85 + 10;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.5 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🎬 В ОБНИМКУ • КИНО 💚🩷', 128, 126);
      this.tvLight.color.set('#ff85bc');
      this.tvLight.intensity = 1.4;
    } else {
      const palettes = [
        ['#ff758c', '#ff7eb3'],
        ['#43e97b', '#38f9d7'],
        ['#a18cd1', '#fbc2eb'],
        ['#f6d365', '#fda085'],
      ];
      const [c1, c2] = palettes[this.tvReelIndex % palettes.length];
      const g = ctx.createLinearGradient(0, 0, 256, 144);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 144);
      for (let i = 0; i < 4; i++) {
        const bx = 42 + i * 56;
        const by = 72 + Math.sin(elapsed * 3.5 + i * 1.4) * 24;
        ctx.fillStyle = 'rgba(255,255,255,0.38)';
        ctx.beginPath();
        ctx.arc(bx, by, 14 + (i % 2) * 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('REELS • ВМЕСТЕ', 128, 128);
      this.tvLight.color.set(c1);
      this.tvLight.intensity = 1.25;
    }
    this.tvTex.needsUpdate = true;
  }

  _buildWalkRipple() {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.15, 0.24, 28),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    this.walkRipple = ring;
    this.walkRippleLife = 0;
    this.scene.add(ring);
  }

  showWalkRipple(x, z, colorHex = '#ffffff') {
    this.walkRipple.position.set(x, 0.05, z);
    this.walkRipple.material.color.set(colorHex);
    this.walkRipple.material.opacity = 0.85;
    this.walkRipple.scale.setScalar(0.6);
    this.walkRippleLife = 0.55;
  }

  _initCharacters() {
    this.characters = {
      him: new MascotCharacter('him', { x: -0.2, z: -0.5, rot: 0.25 }),
      her: new MascotCharacter('her', { x: 1.2, z: -0.5, rot: -0.25 }),
    };
    Object.values(this.characters).forEach((ch) => {
      this.scene.add(ch.group);
      this.interactiveObjects.push(ch.group);
    });

    this.cat = new CatPet({ x: 0.75, z: 0.95 });
    this.scene.add(this.cat.group);
    this.interactiveObjects.push(this.cat.group);
  }

  setLightingMood(moodKey) {
    if (!LIGHTING_MOODS[moodKey]) return;
    this.currentMood = moodKey;
    const m = LIGHTING_MOODS[moodKey];
    this.scene.background.setHex(m.bg);
    this.hemiLight.color.setHex(m.hemiSky);
    this.hemiLight.groundColor.setHex(m.hemiGround);
    this.hemiLight.intensity = m.hemiInt;
    this.sunLight.color.setHex(m.sunColor);
    this.sunLight.intensity = m.sunInt;
    this.sunLight.position.set(...m.sunPos);
    this.deskLampLight.intensity = m.lampInt > 0.5 ? 1.4 : 0.4;
    this.fairyBulbs.forEach((b) => {
      b.material.emissiveIntensity = m.fairyOn ? 1.9 : 0.08;
    });
    this._applyLampStates();
    this._updateSkyCanvas(moodKey);
  }

  setLamps(floorOn, bedOn) {
    this.floorLampOn = !!floorOn;
    this.bedLampOn = !!bedOn;
    this._applyLampStates();
  }

  _applyLampStates() {
    const m = LIGHTING_MOODS[this.currentMood] || LIGHTING_MOODS.sunset;
    const baseFloor = Math.max(1.85, m.lampInt);
    this.floorLampLight.intensity = this.floorLampOn ? baseFloor : 0;
    this.floorLampShadeMat.emissiveIntensity = this.floorLampOn ? 1.25 : 0.02;

    const baseBed = Math.max(1.15, m.lampInt * 0.65);
    this.bedLampLight.intensity = this.bedLampOn ? baseBed : 0;
    this.miniLampShadeMat.emissiveIntensity = this.bedLampOn ? 1.05 : 0.02;
  }

  spawnParticles(kind, x, y, z, count = 8) {
    for (let i = 0; i < count; i++) {
      let mesh;
      if (kind === 'water') {
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.05, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0x56ccf2, transparent: true, opacity: 0.9 })
        );
      } else if (kind === 'bubble') {
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.06 + Math.random() * 0.05, 10, 10),
          new THREE.MeshStandardMaterial({
            color: 0xe0f7ff,
            transparent: true,
            opacity: 0.65,
            roughness: 0.1,
            metalness: 0.2,
          })
        );
      } else if (kind === 'heart') {
        const color = i % 2 === 0 ? 0xff7eb6 : 0x52d681;
        mesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.085, 1),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 })
        );
      } else if (kind === 'note') {
        mesh = new THREE.Mesh(
          new THREE.TorusGeometry(0.06, 0.02, 6, 10),
          new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9 })
        );
      } else {
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.06, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.62 })
        );
      }
      mesh.position.set(
        x + (Math.random() - 0.5) * 0.5,
        y + Math.random() * 0.25,
        z + (Math.random() - 0.5) * 0.5
      );
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        kind,
        vx: (Math.random() - 0.5) * (kind === 'water' ? 1.1 : 0.35),
        vy: kind === 'water' ? 0.6 + Math.random() * 0.7 : 0.65 + Math.random() * 0.55,
        vz: (Math.random() - 0.5) * (kind === 'water' ? 1.1 : 0.35),
        life: 0.9 + Math.random() * 0.7,
      });
    }
  }

  _initPointerEvents() {
    this.raycaster = new THREE.Raycaster();
    this.pointerDown = null;
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      this.pointerDown = { x: e.clientX, y: e.clientY, time: performance.now() };
      this._cameraGoal = null;
      this._targetGoal = null;
    });

    dom.addEventListener('pointerup', (e) => {
      if (!this.pointerDown) return;
      const dist = Math.hypot(e.clientX - this.pointerDown.x, e.clientY - this.pointerDown.y);
      const elapsed = performance.now() - this.pointerDown.time;
      this.pointerDown = null;
      if (dist > 10 || elapsed > 450) return;

      const rect = dom.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      this.raycaster.setFromCamera(ndc, this.camera);
      const hits = this.raycaster.intersectObjects(this.interactiveObjects, true);
      if (!hits.length) return;

      let picked = null;
      for (const hit of hits) {
        let obj = hit.object;
        while (obj && !obj.userData?.interactive) {
          obj = obj.parent;
        }
        if (obj && obj.userData?.type !== 'floor') {
          picked = { userData: obj.userData, point: hit.point };
          break;
        }
        if (!picked && obj) {
          picked = { userData: obj.userData, point: hit.point };
        }
      }
      if (picked && this.callbacks?.onTap) {
        this.callbacks.onTap(picked.userData, picked.point);
      }
    });
  }

  projectToScreen(worldPos) {
    const v = worldPos.clone().project(this.camera);
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
      visible: v.z < 1,
    };
  }

  _onResize() {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    // Smooth camera preset transitions OR smooth character-follow (preserving your exact rotation angle!)
    if (this._cameraGoal && this._targetGoal) {
      this.camera.position.lerp(this._cameraGoal, Math.min(1, dt * 5.2));
      this.controls.target.lerp(this._targetGoal, Math.min(1, dt * 5.2));
      if (
        this.camera.position.distanceTo(this._cameraGoal) < 0.08 &&
        this.controls.target.distanceTo(this._targetGoal) < 0.06
      ) {
        this._cameraGoal = null;
        this._targetGoal = null;
      }
    } else if (this.followRole && !this.followPaused && !this.topDownMode) {
      const ch = this.characters[this.followRole];
      if (ch) {
        const goalX = Math.max(-5.8, Math.min(5.8, ch.position.x));
        const goalZ = Math.max(-4.3, Math.min(4.3, ch.position.z));
        const lerpT = Math.min(1, dt * 4.5);
        const dx = (goalX - this.controls.target.x) * lerpT;
        const dz = (goalZ - this.controls.target.z) * lerpT;
        this.controls.target.x += dx;
        this.controls.target.z += dz;
        this.camera.position.x += dx;
        this.camera.position.z += dz;
      }
    }

    // Clamp target inside apartment footprint
    this.controls.target.x = Math.max(-6.5, Math.min(6.5, this.controls.target.x));
    this.controls.target.z = Math.max(-4.8, Math.min(4.8, this.controls.target.z));
    this.controls.target.y = 0.35;
    this.controls.update();

    // Sims-style auto-cutaway outer walls when rotating 360° behind your character!
    if (this.backWallMesh) {
      const hideBack = this.camera.position.z < -4.4;
      const targetScaleY = hideBack ? 0.14 : 1;
      this.backWallMesh.scale.y += (targetScaleY - this.backWallMesh.scale.y) * Math.min(1, dt * 10);
      this.backWallMesh.position.y = (3.25 * this.backWallMesh.scale.y) / 2;
      if (this.windowGroup) this.windowGroup.visible = !hideBack;
      if (this.fairyBulbs) this.fairyBulbs.forEach((b) => { b.visible = !hideBack; });
    }
    if (this.leftWallMesh) {
      const hideLeft = this.camera.position.x < -6.3;
      const targetScaleY = hideLeft ? 0.14 : 1;
      this.leftWallMesh.scale.y += (targetScaleY - this.leftWallMesh.scale.y) * Math.min(1, dt * 10);
      this.leftWallMesh.position.y = (3.25 * this.leftWallMesh.scale.y) / 2;
    }
    if (this.rightBackWallMesh) {
      const hideRight = this.camera.position.x > 6.3;
      const targetScaleY = hideRight ? 0.2 : 1;
      this.rightBackWallMesh.scale.y += (targetScaleY - this.rightBackWallMesh.scale.y) * Math.min(1, dt * 10);
      this.rightBackWallMesh.position.y = (2.4 * this.rightBackWallMesh.scale.y) / 2;
    }

    Object.values(this.characters).forEach((ch) => ch.update(dt, elapsed));
    if (this.cat) {
      this.cat.update(dt, elapsed);
      if (this.cat.purrTimer > 0 && Math.random() < dt * 2.2) {
        this.spawnParticles('heart', this.cat.position.x, 0.8, this.cat.position.z, 1);
      } else if ((this.cat.activity === 'bed' || this.cat.activity === 'catbed') && Math.random() < dt * 0.7) {
        this.spawnParticles('steam', this.cat.position.x, this.cat.activity === 'bed' ? 1.05 : 0.65, this.cat.position.z, 1);
      }
    }

    // Bouquet visibility
    this.bouquetGroup.visible = !!this.hasBouquet;

    // Christmas tree twinkling lights & gentle star spin
    if (this.treeStar) {
      this.treeStar.rotation.y = elapsed * 0.9;
      this.treeStarMat.emissiveIntensity = this.treeLightsOn ? 1.3 + Math.sin(elapsed * 3.5) * 0.4 : 0.15;
    }
    if (this.treeBulbs) {
      this.treeBulbs.forEach((b, i) => {
        b.material.emissiveIntensity = this.treeLightsOn
          ? 1.1 + Math.abs(Math.sin(elapsed * 2.8 + i * 0.9)) * 1.4
          : 0.05;
      });
    }
    if (this.treeLight) {
      this.treeLight.intensity = this.treeLightsOn ? 1.45 + Math.sin(elapsed * 3.2) * 0.25 : 0;
    }

    // Candle flicker
    if (this.candleLit) {
      const f = 1 + Math.sin(elapsed * 14) * 0.12 + Math.cos(elapsed * 23) * 0.08;
      this.candleLight.intensity = 2.2 * f;
      this.candleFlame.scale.set(1, f, 1);
    }

    // Vinyl disc spin & ambient notes
    if (this.vinylPlaying) {
      this.vinylDisc.rotation.y -= dt * 2.6;
      if (Math.random() < dt * 1.4) {
        this.spawnParticles('note', -1.55, 0.9, -0.55, 1);
      }
    }

    // Ambient activity particles (hearts while cuddling/dancing, bubbles in bath, steam on stove/coffee!)
    Object.values(this.characters).forEach((ch) => {
      if ((ch.activity === 'sofa_cuddle' || ch.activity === 'bed_cuddle' || ch.activity === 'dance') && Math.random() < dt * 1.2) {
        this.spawnParticles('heart', ch.position.x, 1.05, ch.position.z, 1);
      } else if (ch.activity === 'bath' && Math.random() < dt * 2.4) {
        this.spawnParticles('bubble', ch.position.x, 0.72, ch.position.z, 1);
      } else if ((ch.activity === 'coffee' || ch.activity === 'cook' || ch.activity === 'dining') && Math.random() < dt * 1.4) {
        this.spawnParticles('steam', ch.position.x, 0.95, ch.position.z, 1);
      } else if (ch.activity === 'dishes' && Math.random() < dt * 2.0) {
        this.spawnParticles('bubble', ch.position.x - 0.5, 1.05, ch.position.z, 1);
      } else if (ch.activity === 'clean' && Math.random() < dt * 1.6) {
        this.spawnParticles('note', ch.position.x, 0.85, ch.position.z, 1);
      } else if (ch.activity === 'bed' && !ch.holdingPhone && Math.random() < dt * 0.8) {
        this.spawnParticles('steam', ch.position.x, 1.0, ch.position.z - 0.1, 1);
      }
    });

    if (!this._lastTvDraw || elapsed - this._lastTvDraw > 0.065) {
      this._lastTvDraw = elapsed;
      this._updateTVScreen(elapsed);
    }

    if (this.walkRippleLife > 0) {
      this.walkRippleLife = Math.max(0, this.walkRippleLife - dt);
      const t = 1 - this.walkRippleLife / 0.55;
      this.walkRipple.scale.setScalar(0.6 + t * 1.5);
      this.walkRipple.material.opacity = (1 - t) * 0.75;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'water') p.vy -= dt * 3.8;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.material.opacity = Math.min(1, p.life / 0.6);
      p.mesh.rotation.y += dt * 3;
    }

    if (this.callbacks?.onFrame) this.callbacks.onFrame(elapsed);
    this.renderer.render(this.scene, this.camera);
  }
}
