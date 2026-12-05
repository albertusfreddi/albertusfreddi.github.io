import * as THREE from "/vendor/three.module.min.js";
import { mountCareer } from "/career/panel.mjs";

const career = mountCareer("shellriot");
import {
  BLOONS,
  HERO_LEVELS,
  MAPS,
  PVP_RUSHES,
  REGROW_PARENT,
  TARGET_LABELS,
  TARGET_MODES,
  TOWERS,
  TOWER_ORDER,
  TOTAL_STAGES,
  canUpgradePath,
  campaignBossScale,
  computeTowerStats,
  getMapById,
  getRoundSpec,
} from "./data.js";
import { PORTRAITS } from "./portraits.js";
import {
  isMuted,
  playBoom,
  playClink,
  playCoin,
  playFlame,
  playGlue,
  playIce,
  playMoabHorn,
  playPlace,
  playPop,
  playSniper,
  playUpgrade,
  playZap,
  setBgmIntensity,
  setMuted,
  startAdaptiveBgm,
} from "./audio.js";
import {
  applyTowerVisualUpgrades,
  buildMapScene,
  createBananaMesh,
  createBloonMesh,
  createProjectileMesh,
  createSkyEnvironment,
  createTowerMesh,
} from "./models.js";
import { initJourneyUI, loadJourneyProgress, recordStageWin, saveJourneyProgress } from "./journey.js";

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/shellriot/sw.js", { scope: "/shellriot/" }).catch(() => {});
}

const $ = (id) => document.getElementById(id);

// ============================================================================
// THREE.JS RENDERER, LIGHTING & FULL-BLEED DIORAMA CAMERA
// ============================================================================
const isMobileDevice = window.innerWidth <= 860 || /Mobi|Android|iPhone/i.test(navigator.userAgent);
const canvas = $("viewport");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobileDevice || window.devicePixelRatio < 2, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());

const scene = new THREE.Scene();
scene.environment = createSkyEnvironment(renderer);
scene.fog = new THREE.FogExp2("#62C8F8", 0.0055);

const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.5, 220);
const camBase = new THREE.Vector3(2.2, 24.5, 22.8);
const camTarget = new THREE.Vector3(2.2, 0, 0.2);
let userZoom = 1.0;

function updateResponsiveCamera() {
  const w = window.innerWidth;
  const h = Math.max(1, window.innerHeight);
  const aspect = w / h;
  camera.aspect = aspect;
  if (w <= 640 || aspect < 0.85) {
    camera.fov = 50;
    const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const dist = Math.min(96, Math.max(44, 19.2 / (Math.max(0.35, aspect) * tanHalfV))) * userZoom;
    camTarget.set(0, 0, 1.8);
    camBase.set(0, dist * 0.90, camTarget.z + dist * 0.42);
  } else if (w <= 960) {
    camera.fov = 38;
    const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const needed = 22.5 / (Math.max(0.9, aspect) * tanHalfV);
    const scale = Math.max(1, needed / 34) * userZoom;
    camTarget.set(2.8, 0, 0.2);
    camBase.set(2.8, 25.5 * scale, 21.5 * scale);
  } else {
    camera.fov = 34;
    const scale = (aspect < 1.5 ? 1.5 / aspect : 1) * userZoom;
    camTarget.set(2.2, 0, 0.2);
    camBase.set(2.2, 24.5 * scale, 22.8 * scale);
  }
  camera.position.copy(camBase);
  camera.lookAt(camTarget);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
updateResponsiveCamera();

scene.add(new THREE.HemisphereLight("#FFFDF5", "#2B5E42", 0.96));
const sun = new THREE.DirectionalLight("#FFF5DC", 1.95);
sun.position.set(16, 34, 16);
sun.castShadow = true;
const shadowRes = isMobileDevice ? 1024 : 2048;
sun.shadow.mapSize.set(shadowRes, shadowRes);
sun.shadow.camera.left = -28; sun.shadow.camera.right = 28;
sun.shadow.camera.top = 22; sun.shadow.camera.bottom = -22;
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.02;
scene.add(sun);

const muzzleLight = new THREE.PointLight("#FEF08A", 0, 7.5, 2);
scene.add(muzzleLight);

const rimLight = new THREE.DirectionalLight("#7DD3FC", 0.45);
rimLight.position.set(-18, 12, -16);
scene.add(rimLight);

const mapGroup = new THREE.Group();
const entityGroup = new THREE.Group();
const fxGroup = new THREE.Group();
scene.add(mapGroup, entityGroup, fxGroup);

const ghostRing = new THREE.Mesh(
  new THREE.CircleGeometry(1, 56),
  new THREE.MeshBasicMaterial({ color: "#4ADE80", transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
);
ghostRing.rotation.x = -Math.PI / 2; ghostRing.position.y = 0.08; ghostRing.visible = false; scene.add(ghostRing);

const ghostBorder = new THREE.Mesh(
  new THREE.RingGeometry(0.96, 1.0, 56),
  new THREE.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false }),
);
ghostBorder.rotation.x = -Math.PI / 2; ghostBorder.position.y = 0.09; ghostBorder.visible = false; scene.add(ghostBorder);
const coverage = new THREE.InstancedMesh(
  new THREE.CircleGeometry(.32, 12).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: "#fef0ad", depthWrite: false }), 65,
);
coverage.count = 0;
coverage.frustumCulled = false;
scene.add(coverage);
const coverageTransform = new THREE.Matrix4();
let coveragePoints = [];

const selRing = new THREE.Mesh(
  new THREE.RingGeometry(0.96, 1.0, 60),
  new THREE.MeshBasicMaterial({ color: "#FEF08A", transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
);
selRing.rotation.x = -Math.PI / 2; selRing.position.y = 0.095; selRing.visible = false; scene.add(selRing);

const selFill = new THREE.Mesh(
  new THREE.CircleGeometry(1, 56),
  new THREE.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }),
);
selFill.rotation.x = -Math.PI / 2; selFill.position.y = 0.085; selFill.visible = false; scene.add(selFill);

let ghostMesh = null;
let ghostKind = null;
function setGhostKind(kind) {
  if (ghostKind === kind) return;
  if (ghostMesh) { scene.remove(ghostMesh); ghostMesh = null; }
  ghostKind = kind;
  if (!kind) { ghostRing.visible = false; ghostBorder.visible = false; coverage.count = 0; return; }
  ghostMesh = createTowerMesh(kind);
  ghostMesh.traverse((obj) => {
    if (obj.isMesh && obj.material && !obj.material.transparent) {
      obj.material = obj.material.clone();
      obj.material.transparent = true;
      obj.material.opacity = 0.72;
    }
  });
  ghostMesh.visible = false;
  scene.add(ghostMesh);
}

// ============================================================================
// GAME STATE, CAMPAIGN & LIVE PvP MODE
// ============================================================================
let currentMap = null;
let state = null;
let pvpPollHandle = null;
let journeyUI = null;

function stopPvpPolling() {
  if (pvpPollHandle) { clearInterval(pvpPollHandle); pvpPollHandle = null; }
}

function freshState(mapId = "meadow", mode = "campaign", pvpConfig = null) {
  const crew = mode === "campaign" ? career.stats() : null;
  return {
    mapId,
    mode, // "campaign" | "pvp_room" | "pvp_bot"
    round: 0,
    roundActive: false,
    lives: 150 + (crew ? crew.hp + crew.defense : 0),
    cash: crew ? 680 + crew.utility * 5 : 750,
    crew,
    totalPops: 0,
    autoStart: mode !== "campaign",
    sandbox: false,
    speed: 1,
    paused: false,
    freeplay: false,
    revision: 0,
    tick: 0,
    nextId: 1,
    shake: 0,
    placingKind: null,
    draggingShop: false,
    selectedTowerId: null,
    abRapidCd: 0,
    abRapidActive: 0,
    abStormCd: 0,
    abWaveCd: 0,
    towers: [],
    bloons: [],
    projectiles: [],
    bananas: [],
    particles: [],
    rings: [],
    beams: [],
    spawnQueue: [],
    autoStartTimer: mode !== "campaign" ? 45 : 0,
    // PvP Battle State (Bloons TD Battles 2 Eco & Rush!)
    pvp: pvpConfig
      ? {
          code: pvpConfig.code || "BOT",
          playerId: pvpConfig.playerId || "local",
          myName: pvpConfig.myName || "Komandan",
          eco: 250,
          ecoTimer: 180,
          oppName: pvpConfig.oppName || (mode === "pvp_bot" ? "Bot Rival" : "Lawan"),
          oppLives: 150,
          oppEco: 250,
          oppPops: 0,
          botRushTimer: 320,
          finished: false,
        }
      : null,
  };
}

function clearGroup(grp) { while (grp.children.length) grp.remove(grp.children[0]); }

function loadMap(mapId, mode = "campaign", pvpConfig = null) {
  stopPvpPolling();
  clearGroup(mapGroup);
  clearGroup(entityGroup);
  clearGroup(fxGroup);
  const mapDef = getMapById(mapId);
  scene.background = new THREE.Color(mapDef.sky);
  if (scene.fog) scene.fog.color.set(mapDef.sky);
  currentMap = { def: mapDef, ...buildMapScene(mapDef) };
  coveragePoints = currentMap.trackCurve.getSpacedPoints(64);
  mapGroup.add(currentMap.root);
  state = freshState(mapDef.id, mode, pvpConfig);
  setGhostKind(null);
  $("modalBackdrop").classList.remove("open");
  $("pvpHud").classList.toggle("open", mode !== "campaign");
  $("pvpDock").classList.toggle("open", mode !== "campaign");
  $("placeTip").style.display = mode === "campaign" ? "" : "none";

  if (mode === "pvp_room" && pvpConfig) {
    startPvpRoomPolling();
    spawnFloatText(0, 2.8, 0, `⚔️ DUEL PvP DIMULAI! (Room ${pvpConfig.code})`, "#FEF08A");
  } else if (mode === "pvp_bot") {
    spawnFloatText(0, 2.8, 0, "⚔️ DUEL VS BOT RIVAL DIMULAI!", "#FEF08A");
  } else {
    $("placeTip").textContent = `Stage ${mapDef.stageNum}: ${mapDef.name} — Pilih/seret Menara dari kanan, lalu klik ▶ MULAI!`;
  }

  renderShop();
  renderPvpDock();
  updateHud();
}

// ============================================================================
// SCREEN-SPACE JUICE + CHAIN LIGHTNING ARC + FLYING COINS
// ============================================================================
const fxLayer = $("fxLayer");
let lastStarMs = 0, lastCoinMs = 0;

function worldToScreen(x, y, z) {
  const v = new THREE.Vector3(x, y, z).project(camera);
  return { sx: (v.x * 0.5 + 0.5) * window.innerWidth, sy: (-v.y * 0.5 + 0.5) * window.innerHeight };
}

function spawnFloatText(x, y, z, text, color = "#FEF08A") {
  const { sx, sy } = worldToScreen(x, y, z);
  const el = document.createElement("div");
  el.className = "float-txt"; el.textContent = text;
  el.style.left = `${sx}px`; el.style.top = `${sy}px`; el.style.color = color;
  fxLayer.appendChild(el);
  setTimeout(() => el.remove(), 860);
}

function spawnPopStar(x, y, z, color = "#FEF08A") {
  const now = performance.now();
  if (now - lastStarMs < 26) return;
  lastStarMs = now;
  const { sx, sy } = worldToScreen(x, y, z);
  const el = document.createElement("div");
  el.className = "pop-star"; el.style.left = `${sx}px`; el.style.top = `${sy}px`;
  el.innerHTML = `<svg viewBox="0 0 40 40"><polygon points="20,2 25,13 38,14 28,22 31,35 20,28 9,35 12,22 2,14 15,13" fill="${color}" stroke="#1E1308" stroke-width="2.5"/></svg>`;
  fxLayer.appendChild(el);
  setTimeout(() => el.remove(), 240);
}

function spawnFlyingCoin(x, y, z) {
  const now = performance.now();
  if (now - lastCoinMs < 65) return;
  lastCoinMs = now;
  const { sx, sy } = worldToScreen(x, y, z);
  const r = $("cashPill").getBoundingClientRect();
  const el = document.createElement("div");
  el.className = "fly-coin"; el.style.left = `${sx}px`; el.style.top = `${sy}px`;
  fxLayer.appendChild(el);
  requestAnimationFrame(() => {
    el.style.transform = `translate(${r.left + r.width * 0.5 - sx}px, ${r.top + r.height * 0.5 - sy}px) scale(0.55)`;
    el.style.opacity = "0.25";
  });
  setTimeout(() => el.remove(), 500);
}

const SHARED_RING_GEO = new THREE.RingGeometry(0.25, 0.52, 28);
const SHARED_CONF_GEO = new THREE.OctahedronGeometry(0.14, 0);
const _fxMatCache = new Map();
function getFxBasicMat(color) {
  if (_fxMatCache.has(color)) return _fxMatCache.get(color);
  const m = new THREE.MeshBasicMaterial({ color });
  _fxMatCache.set(color, m);
  return m;
}

function spawnShockwave(x, z, color, maxR = 2.4, ttl = 16) {
  const m = new THREE.Mesh(
    SHARED_RING_GEO,
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.16, z); fxGroup.add(m);
  state.rings.push({ mesh: m, r: 0.35, maxR, ttl, maxTtl: ttl });
}

function spawnConfetti(x, y, z, color, count = 5) {
  if (state.particles.length > 80) return;
  const mat = getFxBasicMat(color);
  for (let i = 0; i < count; i++) {
    const p = new THREE.Mesh(SHARED_CONF_GEO, mat);
    p.position.set(x, y, z); fxGroup.add(p);
    state.particles.push({ mesh: p, x, y, z, prevX: x, prevY: y, prevZ: z, vx: (Math.random() - 0.5) * 0.28, vy: 0.16 + Math.random() * 0.18, vz: (Math.random() - 0.5) * 0.28, ttl: 16 });
  }
}

function spawnBeam(x1, y1, z1, x2, y2, z2, color = "#FEF08A") {
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x1, y1, z1), new THREE.Vector3(x2, y2, z2)]);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 }));
  fxGroup.add(line);
  state.beams.push({ mesh: line, ttl: 6 });
}

// Dramatic Jagged Chain Lightning Arc for Tesla Coil!
function spawnLightningArc(x1, y1, z1, x2, y2, z2, color = "#67E8F9") {
  const pts = [];
  const segs = 5;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const jitter = i === 0 || i === segs ? 0 : 0.42;
    pts.push(new THREE.Vector3(
      x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter,
      y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter * 0.6,
      z1 + (z2 - z1) * t + (Math.random() - 0.5) * jitter,
    ));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1.0 }));
  fxGroup.add(line);
  state.beams.push({ mesh: line, ttl: 8 });
}

// ============================================================================
// PLACEMENT VALIDATION
// ============================================================================
function isPointInWater(x, z) {
  return currentMap.def.waterZones.some(
    (wz) => ((x - wz.x) / (wz.rx - 0.2)) ** 2 + ((z - wz.z) / (wz.rz - 0.2)) ** 2 <= 1,
  );
}

function isValidSpot(x, z, kind) {
  const def = TOWERS[kind];
  if (!def || Math.abs(x) > 16.2 || Math.abs(z) > 10.0) return false;
  const inWater = isPointInWater(x, z);
  if (def.surface === "water" && !inWater) return false;
  if (def.surface === "land" && inWater) return false;
  if (currentMap.trackSamples.some((p) => Math.hypot(p.x - x, p.z - z) < def.footprint + 1.02)) return false;
  if (currentMap.def.obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + def.footprint * 0.85)) return false;
  if (state.towers.some((t) => Math.hypot(t.x - x, t.z - z) < (TOWERS[t.kind].footprint + def.footprint) * 0.88)) return false;
  return true;
}

function canAfford(cost) { return state.sandbox || state.cash >= cost; }

function placeTower(x, z, kind) {
  const def = TOWERS[kind];
  if (!def) return false;
  if (def.maxCount && state.towers.filter((t) => t.kind === kind).length >= def.maxCount) {
    spawnFloatText(x, 1.5, z, "Hero sudah terpasang!", "#FCA5A5");
    return false;
  }
  if (!isValidSpot(x, z, kind)) {
    spawnFloatText(x, 1.5, z, def.surface === "water" ? "Pasang di kolam AIR!" : "Lokasi terhalang!", "#FCA5A5");
    return false;
  }
  if (!canAfford(def.cost)) {
    spawnFloatText(x, 1.5, z, "Uang kurang!", "#FCA5A5");
    return false;
  }
  if (!state.sandbox) state.cash -= def.cost;

  const mesh = createTowerMesh(kind);
  mesh.position.set(x, def.surface === "water" ? 0.02 : 0, z);
  mesh.scale.setScalar(0.2);
  entityGroup.add(mesh);

  const tower = {
    id: state.nextId++,
    kind, x, z,
    invested: def.cost,
    tiers: [0, 0, 0],
    level: 1, xp: 0,
    targetMode: kind === "sniper" ? "strong" : "first",
    pops: 0, cashMade: 0, cd: 6, shotsFired: 0,
    farmTimer: 45, farmSpawnedThisRound: 0, spawnAnim: 1.0,
    mesh,
  };
  tower.stats = computeTowerStats(tower);
  state.towers.push(tower);
  state.placingKind = null;
  setGhostKind(null);
  state.selectedTowerId = tower.id;
  playPlace();
  spawnShockwave(x, z, "#FEF08A", 1.8, 12);
  spawnConfetti(x, 0.9, z, "#FEF08A", 5);
  renderShop();
  updateHud();
  return true;
}

// ============================================================================
// MONSTER / MINI-BOSS / BIOME BOSS SPAWNER & DAMAGE ENGINE
// ============================================================================
function spawnBloon(kind, tPos = 0, mods = {}) {
  const def = BLOONS[kind];
  if (!def) return null;
  const stageHpScale = state.mode === "campaign" && (def.isMiniBoss || def.isMoab) ? campaignBossScale(currentMap.def.stageNum) : 1;
  const hpMult = (mods.fortified ? 2 : 1) * stageHpScale;
  const maxHp = Math.max(1, Math.round(def.hp * hpMult));
  const clampedT = Math.min(0.999, Math.max(0, tPos));
  const p = currentMap.trackCurve.getPointAt(clampedT);
  const mesh = createBloonMesh(kind, { ...mods, family: currentMap.def.monsterFamily });
  mesh.position.set(p.x, 0, p.z);
  entityGroup.add(mesh);

  const b = {
    id: state.nextId++,
    kind,
    origKind: mods.origKind || kind,
    tPos: clampedT,
    prevTPos: clampedT,
    x: p.x, z: p.z,
    hp: maxHp, maxHp,
    camo: Boolean(mods.camo),
    regrow: Boolean(mods.regrow),
    fortified: Boolean(mods.fortified),
    phaseSpawned: false,
    regrowTimer: 78,
    glueTicks: 0, glueSlow: 1, glueSoak: false, glueDot: 0, glueDotRate: 30, glueDotTimer: 30, glueVuln: 0, glueSource: null,
    freezeTicks: 0, brittleBonus: 0,
    burnTicks: 0, burnDmg: 0, burnTimer: 22, burnSource: null,
    stunTicks: 0,
    dead: false,
    mesh,
  };
  state.bloons.push(b);
  return b;
}

function applyGlueToBloon(b, stats, sourceTower) {
  const def = BLOONS[b.kind];
  if ((def.isMoab || def.isMiniBoss) && !stats.canGlueMoab) return;
  b.glueTicks = Math.max(b.glueTicks, stats.glueDuration || 220);
  b.glueSlow = Math.min(b.glueSlow, stats.slowFactor || 0.52);
  b.glueSoak = b.glueSoak || Boolean(stats.glueSoak);
  if ((stats.glueDot || 0) > b.glueDot) {
    b.glueDot = stats.glueDot;
    b.glueDotRate = stats.glueDotRate || 28;
    b.glueDotTimer = b.glueDotRate;
    b.glueSource = sourceTower;
  }
  b.glueVuln = Math.max(b.glueVuln, stats.glueVulnerability || 0);
  if (b.mesh.userData.glueCoat) b.mesh.userData.glueCoat.visible = true;
}

function applyFreezeToBloon(b, stats) {
  const def = BLOONS[b.kind];
  if (def.immuneFrost || def.immuneStun) {
    if (def.immuneFrost && state.tick - (state.lastImmHintTick || -999) > 38) {
      state.lastImmHintTick = state.tick;
      spawnFloatText(b.x, 1.5, b.z, "❄️ KEBAL ES! Pakai 🏹Panah / 🔥Api", "#E2E8F0");
    }
    return;
  }
  if ((def.isMoab || def.isMiniBoss) && !stats.canFreezeMoab) return;
  b.freezeTicks = Math.max(b.freezeTicks, stats.freezeTicks || 46);
  b.brittleBonus = Math.max(b.brittleBonus, stats.brittleBonus || 0);
  if (b.mesh.userData.iceCube) b.mesh.userData.iceCube.visible = true;
}

function damageBloon(b, amount, opts = {}) {
  if (b.dead) return false;
  const def = BLOONS[b.kind];
  const {
    sourceTower = null,
    damageType = "sharp",
    canPopLead = false,
    stunTicks = 0,
    moabPush = false,
  } = opts;

  if (def.immuneSharp && damageType === "sharp" && !canPopLead) {
    playClink();
    spawnConfetti(b.x, 1.0, b.z, "#E2E8F0", 3);
    if (state.tick - (state.lastImmHintTick || -999) > 35) {
      state.lastImmHintTick = state.tick;
      spawnFloatText(b.x, 1.6, b.z, "🛡️ KEBAL TAJAM! Pakai 🔥Api/💣Bom/⚡Tesla", "#FCA5A5");
    }
    return false;
  }
  if (def.immuneBomb && damageType === "explosive") {
    playClink();
    if (state.tick - (state.lastImmHintTick || -999) > 35) {
      state.lastImmHintTick = state.tick;
      spawnFloatText(b.x, 1.6, b.z, "💣 KEBAL BOM! Pakai 🏹Panah/⚡Tesla", "#FDE047");
    }
    return false;
  }

  let totalDmg = amount + (b.glueVuln || 0) + (b.freezeTicks > 0 ? b.brittleBonus : 0);
  if (state.crew && sourceTower) totalDmg += Math.floor(amount * state.crew.attack * .06);
  if ((def.isMoab || def.isMiniBoss) && opts.moabBonus) totalDmg += opts.moabBonus;
  if ((def.isMoab || def.isMiniBoss) && opts.moabMult) totalDmg = Math.round(totalDmg * opts.moabMult);
  if (def.ceramic && opts.ceramicBonus) totalDmg += opts.ceramicBonus;
  if (b.camo && opts.camoBonus) totalDmg += opts.camoBonus;

  if (stunTicks > 0 && !def.immuneStun && (!def.isMoab || opts.canStunMoab)) {
    b.stunTicks = Math.max(b.stunTicks, stunTicks);
  }
  if (moabPush && (def.isMoab || def.isMiniBoss) && !def.immuneStun) {
    b.tPos = Math.max(0.02, b.tPos - 0.015);
  }
  if (opts.burnDmg && opts.burnTicks) {
    b.burnTicks = Math.max(b.burnTicks, opts.burnTicks);
    b.burnDmg = Math.max(b.burnDmg, opts.burnDmg);
    b.burnSource = sourceTower;
  }

  const dealt = Math.min(b.hp, totalDmg);
  b.hp -= dealt;
  const overflow = totalDmg - dealt;
  state.totalPops += dealt;
  if (sourceTower) sourceTower.pops += dealt;

  // Mini-Boss Phase Ability at 50% HP: summons 4 fast minions!
  if (def.isMiniBoss && !b.phaseSpawned && b.hp > 0 && b.hp <= b.maxHp * 0.5) {
    b.phaseSpawned = true;
    playMoabHorn();
    state.shake = Math.max(state.shake, 0.35);
    spawnShockwave(b.x, b.z, "#FACC15", 3.8, 18);
    spawnFloatText(b.x, 2.5, b.z, `👑 ${currentMap.def.miniBossName}: PANGGIL PASUKAN!`, "#FEF08A");
    for (let i = 0; i < 4; i++) {
      spawnBloon("yellow", Math.max(0.01, b.tPos - 0.02 - i * 0.01));
    }
  }

  if (b.hp > 0) {
    playPop(def.isMoab || def.isMiniBoss);
    return true;
  }

  // MONSTER DEFEATED!
  b.dead = true;
  entityGroup.remove(b.mesh);
  if (!state.sandbox) state.cash += def.cash;

  if (def.isMoab || def.isMiniBoss) {
    playBoom(true);
    state.shake = Math.max(state.shake, def.isMoab ? 0.58 : 0.42);
    spawnShockwave(b.x, b.z, def.isMiniBoss ? "#FACC15" : "#38BDF8", def.isMoab ? 5.0 : 3.8, 22);
    spawnConfetti(b.x, 1.4, b.z, def.color, 14);
    const label = def.isMiniBoss ? currentMap.def.miniBossName : currentMap.def.bossName;
    spawnFloatText(b.x, 2.4, b.z, `${label} TUMBANG! +$${def.cash}`, "#4ADE80");
  } else {
    playPop(false);
    spawnPopStar(b.x, 0.95, b.z, def.accent || "#FEF08A");
    spawnConfetti(b.x, 0.9, b.z, def.color, 4);
    if (!state.sandbox) spawnFlyingCoin(b.x, 0.95, b.z);
  }

  if (def.children.length > 0) {
    def.children.forEach((childKind, idx) => {
      const spread = (idx - (def.children.length - 1) / 2) * (def.isMoab ? 0.015 : 0.006);
      const child = spawnBloon(childKind, Math.max(0.002, b.tPos + spread), {
        camo: b.camo, regrow: b.regrow, origKind: b.origKind, fortified: false,
      });
      if (child && b.glueTicks > 0 && b.glueSoak) {
        child.glueTicks = b.glueTicks; child.glueSlow = b.glueSlow; child.glueSoak = true;
        child.glueDot = b.glueDot; child.glueDotRate = b.glueDotRate; child.glueSource = b.glueSource;
        if (child.mesh.userData.glueCoat) child.mesh.userData.glueCoat.visible = true;
      }
      if (child && overflow > 0) damageBloon(child, overflow, opts);
    });
  }
  return true;
}

// ============================================================================
// PHYSICAL PROJECTILES + EXPLOSIONS
// ============================================================================
function fireProjectile(tower, opts) {
  const mesh = createProjectileMesh(opts.type, opts.hot);
  mesh.position.set(opts.x, opts.y || 1.0, opts.z);
  mesh.rotation.y = Math.atan2(opts.vx, opts.vz);
  if (opts.scale) mesh.scale.setScalar(opts.scale);
  entityGroup.add(mesh);

  state.projectiles.push({
    mesh, tower, type: opts.type,
    x: opts.x, y: opts.y || 1.0, z: opts.z,
    prevX: opts.x, prevZ: opts.z,
    vx: opts.vx, vz: opts.vz,
    speed: Math.hypot(opts.vx, opts.vz) || 0.6,
    damage: opts.damage ?? 1, pierce: opts.pierce ?? 2,
    ttl: opts.ttl ?? 36, maxTtl: opts.ttl ?? 36,
    radius: opts.radius ?? 0.65,
    damageType: opts.damageType || "sharp",
    canPopLead: Boolean(opts.canPopLead), canSeeCamo: Boolean(opts.canSeeCamo), hot: Boolean(opts.hot),
    blastR: opts.blastR || 0, frags: opts.frags || 0, cluster: opts.cluster || 0, recursive: Boolean(opts.recursive),
    ricochet: opts.ricochet || 0, splitBalls: opts.splitBalls || 0,
    stunTicks: opts.stunTicks || 0, moabBonus: opts.moabBonus || 0, moabMult: opts.moabMult || 1,
    moabPush: Boolean(opts.moabPush), ceramicBonus: opts.ceramicBonus || 0,
    burnDmg: opts.burnDmg || 0, burnTicks: opts.burnTicks || 0,
    glueStats: opts.glueStats || null, frostStats: opts.frostStats || null,
    arcCenter: opts.arcCenter || null, arcRadius: opts.arcRadius || 0, arcStartAng: opts.arcStartAng || 0,
    kylieTurned: false, hitIds: new Set(), dead: false,
  });
}

function explodeAt(x, z, proj, isSecondary = false) {
  const blastR = isSecondary ? 1.55 : proj.blastR || 2.1;
  playBoom(!isSecondary && blastR > 2.4);
  if (!isSecondary) state.shake = Math.max(state.shake, 0.16);
  spawnShockwave(x, z, isSecondary ? "#FACC15" : "#F97316", blastR, 14);
  spawnConfetti(x, 0.9, z, "#F97316", isSecondary ? 4 : 7);

  let hits = 0;
  const maxHits = isSecondary ? 8 : proj.pierce || 16;
  for (const b of state.bloons) {
    if (b.dead || hits >= maxHits) continue;
    if (b.camo && !proj.canSeeCamo) continue;
    if (Math.hypot(b.x - x, b.z - z) <= blastR + BLOONS[b.kind].r) {
      damageBloon(b, proj.damage, {
        sourceTower: proj.tower,
        damageType: proj.damageType === "fire" ? "fire" : "explosive",
        canPopLead: true,
        stunTicks: proj.stunTicks,
        moabBonus: proj.moabBonus,
        burnDmg: proj.burnDmg,
        burnTicks: proj.burnTicks,
      });
      hits++;
    }
  }

  if (!isSecondary && proj.frags > 0) {
    for (let i = 0; i < proj.frags; i++) {
      const a = (i / proj.frags) * Math.PI * 2;
      fireProjectile(proj.tower, { type: "tack", x, z, vx: Math.cos(a) * 0.65, vz: Math.sin(a) * 0.65, damage: 1, pierce: 2, ttl: 14, canSeeCamo: proj.canSeeCamo });
    }
  }
  if (!isSecondary && proj.cluster > 0) {
    for (let i = 0; i < proj.cluster; i++) {
      const a = (i / proj.cluster) * Math.PI * 2 + 0.25;
      explodeAt(x + Math.cos(a) * 1.45, z + Math.sin(a) * 1.45, { ...proj, damage: proj.recursive ? proj.damage : 1 }, true);
    }
  }
}

// ============================================================================
// CRYSTAL FARM COLLECTIBLES + HERO XP & SKILLS
// ============================================================================
function spawnBanana(farmTower, isCrate = false) {
  const ang = Math.random() * Math.PI * 2;
  const dist = 1.2 + Math.random() * 1.25;
  const tx = Math.max(-15.5, Math.min(15.5, farmTower.x + Math.cos(ang) * dist));
  const tz = Math.max(-9.2, Math.min(9.2, farmTower.z + Math.sin(ang) * dist));
  const val = farmTower.stats.bananaValue || 28;
  if (farmTower.stats.autoCollect) {
    if (!state.sandbox) state.cash += val;
    farmTower.cashMade += val;
    playCoin();
    spawnFloatText(farmTower.x, 2.0, farmTower.z, `+$${val}`, "#FEF08A");
    spawnFlyingCoin(farmTower.x, 1.8, farmTower.z);
    return;
  }
  const mesh = createBananaMesh(isCrate);
  mesh.position.set(farmTower.x, 1.8, farmTower.z);
  entityGroup.add(mesh);
  state.bananas.push({ id: state.nextId++, farmTower, sx: farmTower.x, sz: farmTower.z, tx, tz, x: farmTower.x, z: farmTower.z, val, hop: 0, ttl: 280 * (farmTower.stats.bananaLifeMult || 1), mesh });
}

function collectBanana(idx) {
  const bn = state.bananas[idx];
  if (!bn) return;
  if (!state.sandbox) state.cash += bn.val;
  bn.farmTower.cashMade += bn.val;
  playCoin();
  spawnFloatText(bn.x, 1.2, bn.z, `+$${bn.val}`, "#FEF08A");
  spawnFlyingCoin(bn.x, 0.8, bn.z);
  entityGroup.remove(bn.mesh);
  state.bananas.splice(idx, 1);
}

function grantHeroXp(amount) {
  const hero = state.towers.find((t) => t.kind === "hero");
  if (!hero || hero.level >= 10) return;
  hero.xp += amount;
  let leveled = false;
  while (hero.level < 10 && hero.xp >= HERO_LEVELS[hero.level].xp) { hero.level += 1; leveled = true; }
  if (leveled) {
    hero.stats = computeTowerStats(hero);
    applyTowerVisualUpgrades(hero.mesh, hero);
    playUpgrade();
    spawnShockwave(hero.x, hero.z, "#FACC15", 3.5, 22);
    spawnFloatText(hero.x, 2.4, hero.z, `★ KAPTEN KOKO LV ${hero.level}!`, "#FEF08A");
  }
}

function activateRapidVolley() {
  const hero = state.towers.find((t) => t.kind === "hero");
  if (!hero || hero.level < 3 || state.abRapidCd > 0) return;
  state.abRapidActive = 180; state.abRapidCd = 720;
  playUpgrade(); spawnShockwave(hero.x, hero.z, "#F97316", 3.8, 18);
  spawnFloatText(hero.x, 2.3, hero.z, "⚡ HUJAN CEPAT 3×!", "#FDE047");
  updateHud();
}

function activateArrowStorm() {
  const hero = state.towers.find((t) => t.kind === "hero");
  if (!hero || hero.level < 7 || state.abStormCd > 0) return;
  state.abStormCd = 1050;
  const target = [...state.bloons].filter((b) => !b.dead).sort((a, b) => BLOONS[b.kind].rbe - BLOONS[a.kind].rbe || b.tPos - a.tPos)[0];
  const cx = target ? target.x : 0, cz = target ? target.z : 0;
  playBoom(true); state.shake = 0.42;
  spawnShockwave(cx, cz, "#38BDF8", 5.2, 22);
  spawnFloatText(cx, 2.5, cz, "🏹 BADAI PANAH!", "#38BDF8");
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, rad = Math.random() * 4.2;
    explodeAt(cx + Math.cos(a) * rad, cz + Math.sin(a) * rad, { tower: hero, damage: 4, pierce: 8, blastR: 1.5, canSeeCamo: true, moabBonus: 8 }, true);
  }
  updateHud();
}

function activateSapuOmbak() {
  if (state.abWaveCd > 0) return;
  state.abWaveCd = 660;
  playBoom(false); state.shake = 0.3;
  spawnShockwave(0, 0, "#38BDF8", 16.5, 24);
  spawnFloatText(0, 2.8, 0, "🌊 SAPU OMBAK!", "#7DD3FC");
  for (const b of state.bloons) {
    if (b.dead) continue;
    const def = BLOONS[b.kind];
    if (!def.immuneStun) b.tPos = Math.max(0.01, b.tPos - (def.isMoab ? 0.03 : 0.1));
    damageBloon(b, 1, { damageType: "normal", canPopLead: true });
  }
  updateHud();
}

// ============================================================================
// TOWER TARGETING & COMBAT (INCL. FROST NOVA, CHAIN LIGHTNING, FLAME DRAGON!)
// ============================================================================
function pickTargets(tower, stats) {
  const r = stats.range;
  const visible = state.bloons.filter((b) => {
    if (b.dead) return false;
    if (b.camo && !stats.canSeeCamo) return false;
    return Math.hypot(b.x - tower.x, b.z - tower.z) <= r + BLOONS[b.kind].r;
  });
  if (tower.targetMode === "first") visible.sort((a, b) => b.tPos - a.tPos);
  else if (tower.targetMode === "last") visible.sort((a, b) => a.tPos - b.tPos);
  else if (tower.targetMode === "strong") visible.sort((a, b) => BLOONS[b.kind].rbe - BLOONS[a.kind].rbe || b.tPos - a.tPos);
  else visible.sort((a, b) => Math.hypot(a.x - tower.x, a.z - tower.z) - Math.hypot(b.x - tower.x, b.z - tower.z));
  return visible;
}

function triggerTowerFire(tower, target, stats) {
  tower.shotsFired += 1;
  tower.mesh.userData.poseVelocity = 0.62;
  if ((!tower.mesh.userData.isTurret && !tower.mesh.userData.isFarm) || tower.kind === "bomb" || tower.kind === "dragon") {
    tower.aimYaw = Math.atan2(target.x - tower.x, target.z - tower.z);
  }
  muzzleLight.position.set(tower.x, 1.45, tower.z);
  muzzleLight.color.set(tower.kind === "frost" ? "#7DD3FC" : tower.kind === "tesla" ? "#67E8F9" : "#FEF08A");
  muzzleLight.intensity = 2.8;
  const baseAng = Math.atan2(target.z - tower.z, target.x - tower.x);

  // 1. NEW: FROST MAGE (360° Frost Nova freezing monsters in Ice Cubes + optional Icicles!)
  if (stats.projType === "frostnova") {
    playIce();
    spawnShockwave(tower.x, tower.z, "#7DD3FC", stats.range, 16);
    let hits = 0;
    for (const b of state.bloons) {
      if (b.dead || hits >= stats.pierce) continue;
      if (b.camo && !stats.canSeeCamo) continue;
      if (Math.hypot(b.x - tower.x, b.z - tower.z) <= stats.range + BLOONS[b.kind].r) {
        applyFreezeToBloon(b, stats);
        damageBloon(b, stats.damage, { sourceTower: tower, damageType: "normal", canPopLead: stats.canPopLead });
        hits++;
      }
    }
    if (stats.icicleShot) {
      fireProjectile(tower, {
        type: "icicle", x: tower.x, z: tower.z,
        vx: Math.cos(baseAng) * 0.78, vz: Math.sin(baseAng) * 0.78,
        damage: stats.icicleDmg || 3, pierce: 4, ttl: 26,
        canPopLead: stats.canPopLead, canSeeCamo: stats.canSeeCamo,
        moabBonus: stats.moabBonus || 0, frostStats: stats,
      });
    }
    return;
  }

  // 2. NEW: TESLA COIL (Jagged Chain Lightning jumping 4->18 monsters instantaneously!)
  if (stats.projType === "lightning") {
    playZap();
    let curX = tower.x, curY = 2.02, curZ = tower.z;
    let curTarget = target;
    const visited = new Set();
    const maxJumps = stats.chainCount || 4;
    for (let j = 0; j < maxJumps && curTarget; j++) {
      visited.add(curTarget.id);
      spawnLightningArc(curX, curY, curZ, curTarget.x, 0.95, curTarget.z, j % 2 === 0 ? "#67E8F9" : "#FEF08A");
      const hitX = curTarget.x, hitZ = curTarget.z;
      damageBloon(curTarget, stats.damage, {
        sourceTower: tower, damageType: "normal", canPopLead: true,
        stunTicks: stats.stunTicks || 0, canStunMoab: Boolean(stats.canStunMoab),
        moabBonus: stats.moabBonus || 0,
      });
      if (stats.plasmaBlast && j === 0) {
        explodeAt(hitX, hitZ, { tower, damage: Math.ceil(stats.damage * 0.7), pierce: 8, blastR: stats.plasmaBlast, canSeeCamo: stats.canSeeCamo, damageType: "normal" }, true);
      }
      curX = hitX; curY = 0.95; curZ = hitZ;
      curTarget = state.bloons
        .filter((b) => !b.dead && !visited.has(b.id) && (!b.camo || stats.canSeeCamo) && Math.hypot(b.x - curX, b.z - curZ) <= (stats.chainRange || 3.4))
        .sort((a, c) => Math.hypot(a.x - curX, a.z - curZ) - Math.hypot(c.x - curX, c.z - curZ))[0];
    }
    return;
  }

  // 3. NEW: FLAME DRAGON (Multi-shot Fireballs + Searing Burn DoT + Meteor AoE!)
  if (stats.projType === "fireball") {
    playFlame();
    const shots = stats.multiShot || 1;
    const spread = stats.spread || 0.2;
    for (let i = 0; i < shots; i++) {
      const a = baseAng + (i - (shots - 1) / 2) * spread;
      fireProjectile(tower, {
        type: "fireball", x: tower.x, z: tower.z,
        vx: Math.cos(a) * stats.projSpeed, vz: Math.sin(a) * stats.projSpeed,
        damage: stats.damage, pierce: stats.pierce, ttl: 24,
        blastR: stats.blastR || 0, hot: true, canPopLead: true, canSeeCamo: stats.canSeeCamo,
        damageType: "fire", burnDmg: stats.burnDmg, burnTicks: stats.burnTicks,
        moabBonus: stats.moabBonus || 0,
      });
    }
    if (stats.fireWall && tower.shotsFired % 3 === 0) {
      spawnShockwave(target.x, target.z, "#F97316", 2.4, 14);
    }
    return;
  }

  // 4. SNIPER
  if (stats.projType === "sniper") {
    playSniper();
    spawnBeam(tower.x, 1.15, tower.z, target.x, 0.95, target.z, "#FEF08A");
    const hitOpts = {
      sourceTower: tower, damageType: stats.canPopLead ? "normal" : "sharp", canPopLead: stats.canPopLead,
      ceramicBonus: stats.ceramicBonus || 0, camoBonus: stats.camoBonus || 0, moabBonus: stats.moabBonus || 0,
      stunTicks: stats.moabStun || 0, canStunMoab: Boolean(stats.moabStun),
    };
    damageBloon(target, stats.damage, hitOpts);
    if (stats.sniperBounce) {
      let cx = target.x, cz = target.z; const vis = new Set([target.id]);
      for (let i = 0; i < stats.sniperBounce; i++) {
        const nxt = state.bloons.filter((b) => !b.dead && !vis.has(b.id) && (!b.camo || stats.canSeeCamo)).sort((a, c) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(c.x - cx, c.z - cz))[0];
        if (!nxt || Math.hypot(nxt.x - cx, nxt.z - cz) > 5.5) break;
        vis.add(nxt.id); spawnBeam(cx, 0.95, cz, nxt.x, 0.95, nxt.z, "#7DD3FC");
        damageBloon(nxt, stats.damage, hitOpts); cx = nxt.x; cz = nxt.z;
      }
    }
    if (stats.shrapnel) {
      for (let i = 0; i < stats.shrapnel; i++) {
        const a = baseAng + (i - (stats.shrapnel - 1) / 2) * 0.24;
        fireProjectile(tower, { type: "tack", x: target.x, z: target.z, vx: Math.cos(a) * 0.72, vz: Math.sin(a) * 0.72, damage: 2, pierce: 2, ttl: 12, canPopLead: stats.canPopLead, canSeeCamo: stats.canSeeCamo });
      }
    }
    return;
  }

  // 5. RING OF FIRE / TACK / BLADE
  if (stats.projType === "firering") {
    playBoom(false); spawnShockwave(tower.x, tower.z, "#F97316", stats.range, 14);
    let hits = 0;
    for (const b of state.bloons) {
      if (b.dead || hits >= stats.pierce || (b.camo && !stats.canSeeCamo)) continue;
      if (Math.hypot(b.x - tower.x, b.z - tower.z) <= stats.range + BLOONS[b.kind].r) {
        damageBloon(b, stats.damage, { sourceTower: tower, damageType: "fire", canPopLead: true }); hits++;
      }
    }
    return;
  }
  if (stats.projType === "tack" || stats.projType === "blade") {
    const n = stats.tackCount || 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      fireProjectile(tower, { type: stats.projType, x: tower.x, z: tower.z, vx: Math.cos(a) * stats.projSpeed, vz: Math.sin(a) * stats.projSpeed, damage: stats.damage, pierce: stats.pierce, ttl: Math.ceil(stats.range / stats.projSpeed) + 2, hot: stats.hot, canPopLead: stats.canPopLead, canSeeCamo: stats.canSeeCamo, damageType: stats.hot ? "fire" : "sharp" });
    }
    return;
  }

  // 6. BOOMERANG / GLAIVE / KYLIE
  if (stats.projType === "boomerang" || stats.projType === "glaive" || stats.projType === "kylie") {
    if (stats.projType === "boomerang") {
      const rad = Math.max(1.8, stats.range * 0.48);
      fireProjectile(tower, { type: "boomerang", x: tower.x, z: tower.z, vx: Math.cos(baseAng) * stats.projSpeed, vz: Math.sin(baseAng) * stats.projSpeed, damage: stats.damage, pierce: stats.pierce, ttl: 32, scale: stats.projScale || 1, hot: stats.hot, canPopLead: stats.canPopLead, canSeeCamo: stats.canSeeCamo, moabBonus: stats.moabBonus || 0, moabPush: stats.moabPush, arcCenter: { x: tower.x + Math.cos(baseAng) * rad, z: tower.z + Math.sin(baseAng) * rad }, arcRadius: rad, arcStartAng: baseAng + Math.PI });
    } else {
      fireProjectile(tower, { type: stats.projType, x: tower.x, z: tower.z, vx: Math.cos(baseAng) * stats.projSpeed, vz: Math.sin(baseAng) * stats.projSpeed, damage: stats.damage, pierce: stats.pierce, ttl: 42, ricochet: stats.ricochet || 0, hot: stats.hot, canPopLead: stats.canPopLead, canSeeCamo: stats.canSeeCamo, moabBonus: stats.moabBonus || 0, moabPush: stats.moabPush });
    }
    return;
  }

  // 7. SLIME ALCHEMIST
  if (stats.projType === "glue") {
    playGlue();
    fireProjectile(tower, { type: "glue", x: tower.x, z: tower.z, vx: Math.cos(baseAng) * stats.projSpeed, vz: Math.sin(baseAng) * stats.projSpeed, damage: stats.damage || 0, pierce: stats.pierce, ttl: 26, canPopLead: stats.canPopLead, canSeeCamo: stats.canSeeCamo, glueStats: stats });
    return;
  }

  // 8. BOMB / MISSILE
  if (stats.projType === "bomb" || stats.projType === "missile") {
    fireProjectile(tower, { type: stats.projType, x: tower.x, z: tower.z, vx: Math.cos(baseAng) * stats.projSpeed, vz: Math.sin(baseAng) * stats.projSpeed, damage: stats.damage, pierce: stats.pierce, ttl: 34, blastR: stats.blastR, frags: stats.frags || 0, cluster: stats.cluster || 0, recursive: stats.recursive, stunTicks: stats.stunTicks || 0, moabBonus: stats.moabBonus || 0, canPopLead: true, canSeeCamo: stats.canSeeCamo, damageType: "explosive" });
    return;
  }

  // 9. ARCHER / HERO / BOAT
  const shots = stats.multiShot || 1, spread = stats.spread || 0.18;
  const isCrit = stats.critEvery && tower.shotsFired % stats.critEvery === 0;
  const isHeroBlast = stats.explosiveEvery && tower.shotsFired % stats.explosiveEvery === 0;
  const dmg = isCrit ? stats.critDamage : stats.damage;
  if (isCrit) spawnFloatText(target.x, 1.8, target.z, `KRITIS -${dmg}!`, "#FACC15");

  for (let i = 0; i < shots; i++) {
    const a = baseAng + (i - (shots - 1) / 2) * spread;
    fireProjectile(tower, { type: stats.projType, x: tower.x, z: tower.z, vx: Math.cos(a) * stats.projSpeed, vz: Math.sin(a) * stats.projSpeed, damage: dmg, pierce: stats.pierce, ttl: Math.ceil((stats.range + 2.5) / stats.projSpeed), radius: stats.projType === "juggernaut" ? 1.0 : 0.65, canPopLead: stats.canPopLead || isHeroBlast, canSeeCamo: stats.canSeeCamo, blastR: isHeroBlast ? 1.9 : 0, splitBalls: stats.splitBalls || 0, moabBonus: stats.moabBonus || 0, moabMult: stats.moabMult || 1, ceramicBonus: stats.ceramicBonus || 0, damageType: isHeroBlast ? "normal" : "sharp" });
  }
  if (stats.grapes) {
    for (let i = 0; i < stats.grapes; i++) {
      const a = baseAng + (i - (stats.grapes - 1) / 2) * 0.22;
      fireProjectile(tower, { type: "grape", x: tower.x, z: tower.z, vx: Math.cos(a) * 0.66, vz: Math.sin(a) * 0.66, damage: stats.hot ? 2 : 1, pierce: 2, ttl: 20, hot: stats.hot, canPopLead: stats.hot, canSeeCamo: stats.canSeeCamo, damageType: stats.hot ? "fire" : "sharp" });
    }
  }
  if (stats.boatBomb && tower.shotsFired % 2 === 0) {
    fireProjectile(tower, { type: "bomb", x: tower.x, z: tower.z, vx: Math.cos(baseAng) * 0.58, vz: Math.sin(baseAng) * 0.58, damage: 2, pierce: 14, blastR: 2.1, ttl: 28, canPopLead: true, canSeeCamo: stats.canSeeCamo, damageType: "explosive" });
  }
}

// ============================================================================
// LIVE PvP NETWORKING & BOT RIVAL ENGINE (BLOONS TD BATTLES 2 LOOP)
// ============================================================================
function startPvpRoomPolling() {
  stopPvpPolling();
  pvpPollHandle = setInterval(async () => {
    if (!state || state.mode !== "pvp_room" || !state.pvp || state.pvp.finished) return;
    try {
      // 1. Push my telemetry
      await fetch(`/pvp/rooms/${state.pvp.code}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId: state.pvp.playerId,
          lives: state.lives,
          eco: state.pvp.eco,
          pops: state.totalPops,
          round: state.round,
        }),
      });
      // 2. Poll opponent state + incoming monster rushes!
      const res = await fetch(`/pvp/rooms/${state.pvp.code}/state?playerId=${state.pvp.playerId}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.opponent) {
        state.pvp.oppName = data.opponent.name;
        state.pvp.oppLives = data.opponent.lives;
        state.pvp.oppEco = data.opponent.eco;
        state.pvp.oppPops = data.opponent.pops;
      }
      if (Array.isArray(data.incoming) && data.incoming.length) {
        for (const rush of data.incoming) {
          receivePvpRush(rush);
        }
      }
      if (data.status === "finished" && !state.pvp.finished) {
        state.pvp.finished = true;
        stopPvpPolling();
        const won = data.winnerId === state.pvp.playerId;
        if (won) {
          const prog = loadJourneyProgress();
          prog.pvpWins += 1;
          saveJourneyProgress(prog);
        }
        showEndModal(won, true);
      }
      updateHud();
    } catch {}
  }, 650);
}

function receivePvpRush(rush) {
  playMoabHorn();
  spawnFloatText(0, 2.7, 0, `🚨 SERBUAN LAWAN: ${rush.count}× ${BLOONS[rush.kind]?.name || rush.kind}!`, "#FCA5A5");
  const mods = { camo: rush.camo, regrow: rush.regrow, fortified: rush.fortified };
  for (let i = 0; i < rush.count; i++) {
    state.spawnQueue.push({ t: state.tick + i * (rush.kind === "moab" ? 30 : 9), k: rush.kind, mods });
  }
}

async function sendPvpRush(rushSpec) {
  if (!state.pvp || state.pvp.finished) return;
  if (!canAfford(rushSpec.cost)) {
    spawnFloatText(0, 2.2, 0, `Uang kurang ($${rushSpec.cost})!`, "#FCA5A5");
    return;
  }
  if (!state.sandbox) state.cash -= rushSpec.cost;
  state.pvp.eco = Math.max(100, state.pvp.eco + rushSpec.ecoDelta);
  playPlace();
  spawnFloatText(0, 2.2, 0, `⚔️ KIRIM ${rushSpec.name}! (${rushSpec.ecoDelta >= 0 ? "+" : ""}$${rushSpec.ecoDelta} Eco)`, "#4ADE80");

  if (state.mode === "pvp_room") {
    try {
      await fetch(`/pvp/rooms/${state.pvp.code}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId: state.pvp.playerId,
          lives: state.lives,
          eco: state.pvp.eco,
          pops: state.totalPops,
          round: state.round,
          send: { kind: rushSpec.kind, count: rushSpec.count, ...rushSpec.mods },
        }),
      });
    } catch {}
  } else if (state.mode === "pvp_bot") {
    // Simulate Bot Rival taking damage from your rush!
    const leak = Math.max(4, Math.round((BLOONS[rushSpec.kind].rbe * rushSpec.count) / 14));
    setTimeout(() => {
      if (!state.pvp || state.pvp.finished) return;
      state.pvp.oppLives = Math.max(0, state.pvp.oppLives - leak);
      if (state.pvp.oppLives <= 0) {
        state.pvp.finished = true;
        const prog = loadJourneyProgress();
        prog.pvpWins += 1;
        saveJourneyProgress(prog);
        showEndModal(true, true);
      }
      updateHud();
    }, 1800);
  }
  updateHud();
}

function renderPvpDock() {
  const dock = $("pvpDock");
  dock.innerHTML = PVP_RUSHES.map(
    (r) => `<button type="button" class="pvp-rush-btn" data-rush="${r.id}" style="--rcol:${r.color}">
      <span class="r-key">${r.key}</span>
      <strong>${r.name}</strong>
      <span class="r-meta">$${r.cost} • ${r.ecoDelta >= 0 ? `+$${r.ecoDelta} Eco` : `${r.ecoDelta} Eco`}</span>
    </button>`,
  ).join("");
  dock.querySelectorAll("[data-rush]").forEach((btn) => {
    btn.onclick = () => {
      const spec = PVP_RUSHES.find((x) => x.id === btn.getAttribute("data-rush"));
      if (spec) sendPvpRush(spec);
    };
  });
}

// ============================================================================
// MAIN 30 TPS FIXED-STEP SIMULATION TICK
// ============================================================================
function stepTick() {
  if (state.paused || state.lives <= 0) return;
  state.tick += 1;
  if (state.abRapidCd > 0) state.abRapidCd -= 1;
  if (state.abRapidActive > 0) state.abRapidActive -= 1;
  if (state.abStormCd > 0) state.abStormCd -= 1;
  if (state.abWaveCd > 0) state.abWaveCd -= 1;

  // PvP Eco Payout every 6 seconds (180 ticks) + Bot Rival aggression!
  if (state.pvp && !state.pvp.finished) {
    state.pvp.ecoTimer -= 1;
    if (state.pvp.ecoTimer <= 0) {
      state.pvp.ecoTimer = 180;
      state.cash += state.pvp.eco;
      playCoin();
      spawnFloatText(0, 2.4, 0, `💰 ECO +$${state.pvp.eco}!`, "#FEF08A");
    }
    if (state.mode === "pvp_bot") {
      state.pvp.botRushTimer -= 1;
      if (state.pvp.botRushTimer <= 0) {
        state.pvp.botRushTimer = Math.max(180, 380 - state.round * 14);
        state.pvp.oppEco += 24;
        const pick = state.round >= 8 ? PVP_RUSHES[3] : state.round >= 5 ? PVP_RUSHES[1] : PVP_RUSHES[0];
        receivePvpRush({ kind: pick.kind, count: Math.max(2, pick.count - 1), ...pick.mods });
      }
    }
  }

  while (state.spawnQueue.length && state.spawnQueue[0].t <= state.tick) {
    const item = state.spawnQueue.shift();
    spawnBloon(item.k, 0, item.mods);
    if (item.k === "moab" || item.k === "bfb" || item.k === "zomg" || item.k === "bad" || item.k === "miniboss") playMoabHorn();
  }

  for (const b of state.bloons) {
    if (b.dead) continue;
    const def = BLOONS[b.kind];

    if (b.glueTicks > 0) {
      b.glueTicks -= 1;
      if (b.glueDot > 0) {
        b.glueDotTimer -= 1;
        if (b.glueDotTimer <= 0) {
          b.glueDotTimer = b.glueDotRate;
          damageBloon(b, b.glueDot, { sourceTower: b.glueSource, damageType: "acid", canPopLead: true });
          if (b.dead) continue;
        }
      }
      if (b.glueTicks <= 0) { b.glueSlow = 1; if (b.mesh.userData.glueCoat) b.mesh.userData.glueCoat.visible = false; }
    }

    // Flame Dragon Burn DoT
    if (b.burnTicks > 0) {
      b.burnTicks -= 1;
      b.burnTimer -= 1;
      if (b.burnTimer <= 0) {
        b.burnTimer = 22;
        damageBloon(b, b.burnDmg, { sourceTower: b.burnSource, damageType: "fire", canPopLead: true });
        if (b.dead) continue;
      }
    }

    // Frost Mage Freeze Cube
    if (b.freezeTicks > 0) {
      b.freezeTicks -= 1;
      if (b.freezeTicks <= 0 && b.mesh.userData.iceCube) b.mesh.userData.iceCube.visible = false;
    }

    if (b.regrow && b.kind !== b.origKind) {
      b.regrowTimer -= 1;
      if (b.regrowTimer <= 0) {
        b.regrowTimer = 78;
        const parentKind = REGROW_PARENT[b.kind];
        if (parentKind) {
          b.dead = true; entityGroup.remove(b.mesh);
          spawnBloon(parentKind, b.tPos, { camo: b.camo, regrow: true, origKind: b.origKind });
          continue;
        }
      }
    }

    if (b.stunTicks > 0) {
      b.prevTPos = b.tPos;
      b.stunTicks -= 1;
    } else if (b.freezeTicks > 0) {
      b.prevTPos = b.tPos;
      if (def.isMoab || def.isMiniBoss) b.tPos += 0.00145 * def.speed * 0.35;
    } else {
      b.prevTPos = b.tPos;
      const slow = b.glueTicks > 0 ? b.glueSlow : 1;
      b.tPos += 0.00145 * def.speed * slow;
    }

    if (b.tPos >= 1) {
      b.dead = true; entityGroup.remove(b.mesh);
      if (!state.sandbox) {
        const leakCost = Math.min(state.lives, def.rbe);
        state.lives = Math.max(0, state.lives - leakCost);
        state.shake = 0.4;
        spawnFloatText(b.x, 1.8, b.z, `-${leakCost} ❤`, "#FCA5A5");
        if (state.lives <= 0) {
          if (state.pvp) {
            state.pvp.finished = true;
            if (state.mode === "pvp_room") {
              fetch(`/pvp/rooms/${state.pvp.code}/action`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ playerId: state.pvp.playerId, lives: 0 }) }).catch(() => {});
            }
          }
          showEndModal(false, state.mode !== "campaign");
        }
      }
      continue;
    }

    const pt = currentMap.trackCurve.getPointAt(b.tPos);
    b.x = pt.x; b.z = pt.z;
  }

  for (const t of state.towers) {
    if (t.spawnAnim > 0) {
      t.spawnAnim = Math.max(0, t.spawnAnim - 0.14);
      const ease = 1 - t.spawnAnim * t.spawnAnim;
      const baseSc = t.kind === "hero" ? 1.16 : 1 + Math.min(0.24, (t.tiers[0] + t.tiers[1] + t.tiers[2]) * 0.036);
      t.mesh.scale.setScalar(baseSc * (0.2 + ease * 0.8 + Math.sin(ease * Math.PI) * 0.16));
    }
    const ud = t.mesh.userData;
    ud.poseRecoil = (ud.poseRecoil || 0) + (ud.poseVelocity || 0);
    ud.poseVelocity = ((ud.poseVelocity || 0) - ud.poseRecoil * 0.38) * 0.62;
    if (ud.weaponPivot && !ud.isTurret && !ud.isFarm) ud.weaponPivot.rotation.x = -ud.poseRecoil * 0.85;
    else if (ud.isTurret) { const sc = 1 + Math.abs(ud.poseRecoil) * 0.12; ud.bodyPivot.scale.set(sc, 1 / sc, sc); }

    if (t.stats.isFarm) {
      if (state.roundActive && t.stats.bananasPerRound > 0 && t.farmSpawnedThisRound < t.stats.bananasPerRound) {
        t.farmTimer -= 1;
        if (t.farmTimer <= 0) {
          t.farmTimer = Math.max(24, Math.floor(220 / t.stats.bananasPerRound));
          t.farmSpawnedThisRound += 1;
          spawnBanana(t, t.tiers[0] >= 4);
        }
      }
      continue;
    }
    if (t.stats.orbitBlades && state.tick % 4 === 0) {
      for (const b of state.bloons) {
        if (!b.dead && Math.hypot(b.x - t.x, b.z - t.z) <= 2.3 + BLOONS[b.kind].r) damageBloon(b, 1, { sourceTower: t, damageType: "normal", canPopLead: true });
      }
    }
    if (t.stats.miniPlanes && state.tick % 16 === 0 && state.bloons.length) {
      const bt = state.bloons.find((b) => !b.dead);
      if (bt) {
        const ang = Math.atan2(bt.z - t.z, bt.x - t.x);
        fireProjectile(t, { type: "dart", x: t.x, y: 2.2, z: t.z, vx: Math.cos(ang) * 0.85, vz: Math.sin(ang) * 0.85, damage: 2, pierce: 4, ttl: 34, canSeeCamo: true });
      }
    }
    if (t.cd > 0) { t.cd -= t.kind === "hero" && state.abRapidActive > 0 ? 3 : 1; continue; }
    const targets = pickTargets(t, t.stats);
    if (!targets.length) continue;
    triggerTowerFire(t, targets[0], t.stats);
    t.cd = t.stats.cd;
  }

  for (const p of state.projectiles) {
    if (p.dead) continue;
    p.prevX = p.x; p.prevZ = p.z;
    p.ttl -= 1;
    if (p.arcCenter) {
      const ang = p.arcStartAng + (1 - p.ttl / p.maxTtl) * Math.PI * 2;
      p.x = p.arcCenter.x + Math.cos(ang) * p.arcRadius;
      p.z = p.arcCenter.z + Math.sin(ang) * p.arcRadius;
    } else {
      if (p.type === "kylie" && !p.kylieTurned && p.ttl < p.maxTtl * 0.5) { p.vx = -p.vx; p.vz = -p.vz; p.hitIds.clear(); p.kylieTurned = true; }
      p.x += p.vx; p.z += p.vz;
    }

    for (const b of state.bloons) {
      if (b.dead || p.hitIds.has(b.id) || (b.camo && !p.canSeeCamo)) continue;
      if (Math.hypot(b.x - p.x, b.z - p.z) <= p.radius + BLOONS[b.kind].r) {
        p.hitIds.add(b.id);
        if (p.blastR > 0) { explodeAt(p.x, p.z, p, false); p.dead = true; break; }
        if (p.glueStats) {
          applyGlueToBloon(b, p.glueStats, p.tower);
          if (p.glueStats.damage > 0) damageBloon(b, p.glueStats.damage, { sourceTower: p.tower, damageType: "acid", canPopLead: p.canPopLead });
          if (p.glueStats.glueSplash > 0) {
            spawnShockwave(p.x, p.z, "#A3E635", p.glueStats.glueSplash, 10);
            for (const nb of state.bloons) if (!nb.dead && Math.hypot(nb.x - p.x, nb.z - p.z) <= p.glueStats.glueSplash) applyGlueToBloon(nb, p.glueStats, p.tower);
          }
        } else {
          if (p.frostStats) applyFreezeToBloon(b, p.frostStats);
          damageBloon(b, p.damage, {
            sourceTower: p.tower, damageType: p.damageType, canPopLead: p.canPopLead,
            moabBonus: p.moabBonus, moabMult: p.moabMult, moabPush: p.moabPush, ceramicBonus: p.ceramicBonus,
            burnDmg: p.burnDmg, burnTicks: p.burnTicks,
          });
        }
        p.pierce -= 1;
        if (p.ricochet > 0 && p.pierce > 0) {
          p.ricochet -= 1;
          const next = state.bloons.filter((nb) => !nb.dead && !p.hitIds.has(nb.id) && (!nb.camo || p.canSeeCamo)).sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z))[0];
          if (next && Math.hypot(next.x - p.x, next.z - p.z) < 6.0) {
            const na = Math.atan2(next.z - p.z, next.x - p.x);
            p.vx = Math.cos(na) * p.speed; p.vz = Math.sin(na) * p.speed; p.ttl = Math.max(p.ttl, 16);
          }
        }
        if (p.pierce <= 0) {
          if (p.splitBalls > 0) {
            for (let s = 0; s < p.splitBalls; s++) {
              const a = (s / p.splitBalls) * Math.PI * 2 + 0.35;
              fireProjectile(p.tower, { type: "spikeball", x: p.x, z: p.z, vx: Math.cos(a) * 0.55, vz: Math.sin(a) * 0.55, damage: 2, pierce: 6, ttl: 18, canPopLead: true, canSeeCamo: p.canSeeCamo });
            }
          }
          p.dead = true; break;
        }
      }
    }
    if (p.ttl <= 0 || Math.abs(p.x) > 22 || Math.abs(p.z) > 15) p.dead = true;
    if (p.dead) entityGroup.remove(p.mesh);
  }

  for (let i = state.bananas.length - 1; i >= 0; i--) {
    const bn = state.bananas[i];
    bn.ttl -= 1;
    if (bn.hop < 1) {
      bn.hop = Math.min(1, bn.hop + 0.08);
      bn.x = bn.sx + (bn.tx - bn.sx) * bn.hop; bn.z = bn.sz + (bn.tz - bn.sz) * bn.hop;
      bn.mesh.position.set(bn.x, 0.35 + Math.sin(bn.hop * Math.PI) * 1.45, bn.z);
    } else bn.mesh.position.y = 0.38 + Math.sin(state.tick * 0.2 + bn.id) * 0.09;
    bn.mesh.rotation.y += 0.1;
    if (bn.ttl <= 0) { entityGroup.remove(bn.mesh); state.bananas.splice(i, 1); }
  }

  for (const pt of state.particles) { pt.prevX = pt.x; pt.prevY = pt.y; pt.prevZ = pt.z; pt.ttl -= 1; pt.vy -= 0.02; pt.x += pt.vx; pt.y = Math.max(0.05, pt.y + pt.vy); pt.z += pt.vz; if (pt.ttl <= 0) fxGroup.remove(pt.mesh); }
  state.particles = state.particles.filter((p) => p.ttl > 0);
  for (const rg of state.rings) { rg.ttl -= 1; rg.r += (rg.maxR - rg.r) * 0.24; rg.mesh.scale.setScalar(rg.r); rg.mesh.material.opacity = Math.max(0, rg.ttl / rg.maxTtl); if (rg.ttl <= 0) fxGroup.remove(rg.mesh); }
  state.rings = state.rings.filter((r) => r.ttl > 0);
  for (const bm of state.beams) { bm.ttl -= 1; bm.mesh.material.opacity = bm.ttl / 8; if (bm.ttl <= 0) fxGroup.remove(bm.mesh); }
  state.beams = state.beams.filter((b) => b.ttl > 0);

  state.bloons = state.bloons.filter((b) => !b.dead);
  state.projectiles = state.projectiles.filter((p) => !p.dead);

  if (state.roundActive && state.spawnQueue.length === 0 && state.bloons.length === 0) {
    state.roundActive = false;
    const spec = getRoundSpec(state.round, currentMap.def);
    let bonus = spec.reward, heal = 0;
    for (const t of state.towers) {
      if (t.stats.endRoundCash) { bonus += t.stats.endRoundCash; t.cashMade += t.stats.endRoundCash; }
      if (t.stats.healLives) heal += t.stats.healLives;
      t.farmSpawnedThisRound = 0;
    }
    if (!state.sandbox) { state.cash += bonus; if (heal > 0) state.lives = Math.min(200, state.lives + heal); }
    grantHeroXp(110 + state.round * 28);
    playUpgrade();
    spawnFloatText(0, 2.8, 0, `RONDE ${state.round} SELESAI! +$${bonus}`, "#4ADE80");

    if (state.mode === "campaign" && state.round === 20 && !state.freeplay) {
      const { stars } = state.usedSandbox ? { stars: 0 } : recordStageWin(state.mapId, state.lives);
      showEndModal(true, false, stars);
    } else if (state.autoStart && state.lives > 0) {
      state.autoStartTimer = 36;
    }
    updateHud();
  }

  if (!state.roundActive && state.autoStart && state.autoStartTimer > 0) {
    state.autoStartTimer -= 1;
    if (state.autoStartTimer === 0) startNextRound();
  }
  if (state.tick % 6 === 0) updateHud();
}

function startNextRound() {
  if (state.roundActive || state.lives <= 0) return;
  state.round += 1;
  state.roundActive = true;
  const spec = getRoundSpec(state.round, currentMap.def);
  for (const t of state.towers) { t.farmSpawnedThisRound = 0; t.farmTimer = 30; }
  let delay = 8;
  for (const g of spec.groups) {
    const mods = { camo: g.camo, regrow: g.regrow, fortified: g.fortified };
    for (let i = 0; i < g.n; i++) state.spawnQueue.push({ t: state.tick + delay + i * g.iv, k: g.k, mods });
    delay += g.n * g.iv + 22;
  }
  playPlace();
  updateHud();
}

// ============================================================================
// UI RENDERING: 12-TOWER SHOP, ELEMENT COUNTER BADGES, 3-PATH INSPECTOR
// ============================================================================
const TOWER_ELEMENT_BADGE = {
  hero: "🏹 Energi/Ledak",
  archer: "🏹 Tajam",
  boomerang: "🪃 Tajam/Bara",
  tack: "📌 Tajam/Api",
  bomb: "💣 Ledakan",
  sniper: "🎯 Tajam/Baja",
  alchemist: "🧪 Asam",
  frost: "❄️ Es/Beku",
  tesla: "⚡ Listrik",
  dragon: "🔥 Api",
  boat: "⛵ Air/Api",
  farm: "💰 Uang",
};

function getWaveElementCounterTip(spec) {
  const kinds = new Set((spec.groups || []).map((g) => g.k));
  const hasCamo = (spec.groups || []).some((g) => g.camo);
  const hasRegrow = (spec.groups || []).some((g) => g.regrow);
  const tips = [];
  if (kinds.has("lead")) tips.push("🛡️Baja→🔥Api/💣Bom/⚡Tesla");
  if (kinds.has("black")) tips.push("⚫Kebal Bom→🏹Panah/⚡Tesla");
  if (kinds.has("white")) tips.push("⚪Kebal Es→🏹Panah/🔥Api");
  if (kinds.has("zebra")) tips.push("🦓Kebal Bom&Es→🏹Panah/⚡Tesla");
  if (kinds.has("ceramic")) tips.push("🏺Keramik→🎯Sniper/❄️Es/🔥Api");
  if (kinds.has("miniboss") || kinds.has("moab") || kinds.has("bfb") || kinds.has("zomg") || kinds.has("bad")) {
    tips.push("👑Boss→💣MOAB/🎯Sniper/🔥Naga");
  }
  if (hasCamo) tips.push("👁️Camo→⚡Radar/🏹Elang/❄️Es");
  if (hasRegrow && tips.length < 2) tips.push("❤️Regrow→🔥Naga/⚡Tesla");
  return tips.length ? ` [${tips.slice(0, 2).join(" • ")}]` : " (Ketuk 📖 Info)";
}

function selectShopTower(kind, startDrag = false) {
  const def = TOWERS[kind];
  if (!def) return;
  const heroPlaced = state.towers.some((t) => t.kind === "hero");
  if (kind === "hero" && heroPlaced) {
    const h = state.towers.find((t) => t.kind === "hero");
    if (h) { state.selectedTowerId = h.id; updateHud(); }
    return;
  }
  if (!canAfford(def.cost)) {
    $("placeTip").textContent = `Uang belum cukup untuk ${def.name} ($${def.cost})!`;
    return;
  }
  if (!startDrag && state.placingKind === kind) {
    state.placingKind = null;
    state.draggingShop = false;
    setGhostKind(null);
    updateHud();
    return;
  }
  state.placingKind = kind;
  state.draggingShop = startDrag;
  state.selectedTowerId = null;
  setGhostKind(kind);
  $("placeTip").textContent = `Pasang ${def.name} (${TOWER_ELEMENT_BADGE[kind]}) di ${def.surface === "water" ? "kolam AIR" : "daratan"} • Ketuk peta untuk pasang!`;
  updateHud(); // NOTE: Does NOT wipe grid.innerHTML, preserving mobile scrollLeft!
}

function renderShop() {
  const grid = $("towerGrid");
  const prevScrollLeft = grid.scrollLeft;
  const prevScrollTop = grid.scrollTop;
  grid.innerHTML = "";
  const heroPlaced = state.towers.some((t) => t.kind === "hero");
  for (const kind of TOWER_ORDER) {
    const def = TOWERS[kind];
    const isHero = kind === "hero";
    const card = document.createElement("button");
    card.type = "button";
    card.className = "t-card" + (isHero ? " hero-card" : "");
    if (state.placingKind === kind) card.classList.add("active");
    if (!canAfford(def.cost)) card.classList.add("poor");
    if (isHero && heroPlaced) card.classList.add("placed-max");
    card.dataset.kind = kind;
    card.innerHTML = `
      ${def.surface === "water" ? `<span class="water-tag">AIR</span>` : ""}
      <div class="t-portrait">${PORTRAITS[kind]}</div>
      <div>
        <div class="t-label">${def.name}</div>
        <div class="elem-tag">${TOWER_ELEMENT_BADGE[kind] || "🏹 Tajam"}</div>
        ${isHero ? `<div class="t-role">${heroPlaced ? "Aktif di peta!" : def.tagline}</div>` : ""}
        <div class="t-cost">$${def.cost}</div>
      </div>
    `;
    let pDown = null;
    card.addEventListener("pointerdown", (ev) => {
      pDown = { x: ev.clientX, y: ev.clientY, pointerType: ev.pointerType };
    });
    card.addEventListener("pointermove", (ev) => {
      if (!pDown || state.draggingShop) return;
      const dx = ev.clientX - pDown.x;
      const dy = ev.clientY - pDown.y;
      const isPortrait = window.innerWidth <= 640;
      // Only trigger drag-to-map if dragging OUT of the shop perpendicular to scroll!
      const dragOut = isPortrait ? (dy < -18 && Math.abs(dy) > Math.abs(dx) * 1.3) : (dx < -18 && Math.abs(dx) > Math.abs(dy) * 1.3);
      if (dragOut) {
        pDown = null;
        selectShopTower(kind, true);
      }
    });
    card.addEventListener("pointerup", () => { pDown = null; });
    card.addEventListener("pointercancel", () => { pDown = null; });
    card.addEventListener("click", (ev) => {
      ev.stopPropagation();
      selectShopTower(kind, false);
    });
    grid.appendChild(card);
  }
  grid.scrollLeft = prevScrollLeft;
  grid.scrollTop = prevScrollTop;
}

let lastInspectorRenderKey = "";
function updateInspector(force = false) {
  const t = state.towers.find((x) => x.id === state.selectedTowerId);
  const drawer = $("inspector");
  if (!t) {
    drawer.classList.remove("open"); selRing.visible = false; selFill.visible = false; lastInspectorRenderKey = ""; return;
  }
  drawer.classList.add("open");
  const def = TOWERS[t.kind];
  const r = t.stats.displayRange || t.stats.range;
  selRing.scale.set(r, r, 1); selRing.position.set(t.x, 0.095, t.z); selRing.visible = true;
  selFill.scale.set(r, r, 1); selFill.position.set(t.x, 0.085, t.z); selFill.visible = true;

  $("inspStats").textContent = t.stats.isFarm
    ? `💰 Total hasil: $${t.cashMade} • ${t.stats.endRoundCash ? `+$${t.stats.endRoundCash}/ronde` : `${t.stats.bananasPerRound} kristal/ronde`}`
    : `${TOWER_ELEMENT_BADGE[t.kind] || "🏹"} • 🎯 ${t.pops.toLocaleString("id-ID")} pop • Jangkauan ${t.kind === "sniper" ? "GLOBAL" : t.stats.range.toFixed(1)}${t.stats.canSeeCamo ? " • 👁 Kamuflase" : ""}${t.stats.canPopLead ? " • 🔥 Tembus Baja" : ""}`;

  let affordKey = "";
  if (t.kind === "hero") {
    const nextLv = HERO_LEVELS[t.level];
    const tc = nextLv ? Math.max(120, Math.round((nextLv.xp - t.xp) * 1.4)) : 0;
    affordKey = `${t.level}:${Math.floor(t.xp / 20)}:${canAfford(tc)}`;
  } else {
    affordKey = [0, 1, 2].map((pIdx) => { const chk = canUpgradePath(t, pIdx); return chk.ok ? (canAfford(chk.upgrade.cost) ? "1" : "0") : chk.reason; }).join(",");
  }
  const renderKey = `${t.id}|${t.tiers.join("-")}|${t.targetMode}|${t.invested}|${affordKey}`;
  if (!force && renderKey === lastInspectorRenderKey) return;
  lastInspectorRenderKey = renderKey;

  $("inspAvatar").innerHTML = PORTRAITS[t.kind];
  $("inspName").textContent = def.name;
  $("inspCode").textContent = t.kind === "hero" ? `HERO LV ${t.level}` : t.tiers.join("-");
  $("targetBtn").style.display = t.stats.isFarm ? "none" : "";
  $("targetBtn").textContent = `◀ ${TARGET_LABELS[t.targetMode]} ▶`;
  $("sellBtn").textContent = `Jual +$${Math.floor(t.invested * (t.stats.sellBonus || 0.7))}`;

  const pathsWrap = $("pathsWrap");
  if (t.kind === "hero") {
    const curLv = HERO_LEVELS[t.level - 1], nextLv = HERO_LEVELS[t.level];
    const pct = nextLv ? Math.min(100, Math.round(((t.xp - curLv.xp) / (nextLv.xp - curLv.xp)) * 100)) : 100;
    const trainCost = nextLv ? Math.max(120, Math.round((nextLv.xp - t.xp) * 1.4)) : 0;
    pathsWrap.className = "";
    pathsWrap.innerHTML = `<div class="hero-panel"><div style="flex:1"><div style="font-weight:900;color:#FEF08A;font-size:.85rem">Level ${t.level}/10 — ${curLv.title}</div><div style="font-size:.72rem;color:#E2E8F0">${nextLv ? `Berikutnya Lv ${nextLv.lv}: ${nextLv.title} — ${nextLv.desc}` : "Level Maksimal!"}</div><div class="hero-xp-bar"><div class="hero-xp-fill" style="width:${pct}%"></div></div></div>${nextLv ? `<button id="heroTrainBtn" class="btn" style="flex:none;height:40px;background:linear-gradient(180deg,#F59E0B,#B45309)" type="button">Latih ($${trainCost})</button>` : ""}</div>`;
    const tb = $("heroTrainBtn");
    if (tb) {
      tb.disabled = !canAfford(trainCost);
      tb.onclick = () => { if (!canAfford(trainCost)) return; if (!state.sandbox) state.cash -= trainCost; t.invested += trainCost; grantHeroXp(nextLv.xp - t.xp + 2); updateHud(); };
    }
    return;
  }

  pathsWrap.className = "paths-grid";
  pathsWrap.innerHTML = [0, 1, 2].map((pIdx) => {
    const tier = t.tiers[pIdx], chk = canUpgradePath(t, pIdx);
    const pips = [0, 1, 2, 3].map((i) => `<span class="pip ${i < tier ? "filled" : ""}"></span>`).join("");
    if (chk.reason === "MAX") { const last = def.paths[pIdx][3]; return `<div class="path-card maxed"><div class="pips">${pips}</div><div class="path-title">★ ${last.name}</div><div class="path-desc">${last.desc}</div><div class="path-price">MAKSIMAL</div></div>`; }
    if (chk.reason === "TERKUNCI") return `<div class="path-card locked"><div class="pips">${pips}</div><div class="path-title">Jalur Terkunci</div><div class="path-desc">Maks 2 jalur aktif (crosspath).</div><div class="path-price">🔒 TERKUNCI</div></div>`;
    const upg = chk.upgrade;
    return `<button type="button" class="path-card ${canAfford(upg.cost) ? "can-buy" : ""}" data-path="${pIdx}"><div class="pips">${pips}</div><div class="path-title">${upg.name}</div><div class="path-desc">${upg.desc}</div><div class="path-price">$${upg.cost}</div></button>`;
  }).join("");

  pathsWrap.querySelectorAll("[data-path]").forEach((btn) => {
    btn.onclick = () => {
      const pIdx = Number(btn.getAttribute("data-path")), chk = canUpgradePath(t, pIdx);
      if (!chk.ok || !canAfford(chk.upgrade.cost)) return;
      if (!state.sandbox) state.cash -= chk.upgrade.cost;
      t.invested += chk.upgrade.cost; t.tiers[pIdx] += 1;
      t.stats = computeTowerStats(t); applyTowerVisualUpgrades(t.mesh, t);
      playUpgrade(); spawnShockwave(t.x, t.z, "#4ADE80", 2.8, 16);
      spawnFloatText(t.x, 2.1, t.z, `★ ${chk.upgrade.name}!`, "#FEF08A");
      renderShop(); updateHud();
    };
  });
}

function updateHud() {
  $("hudLives").textContent = state.lives;
  $("hudCash").textContent = state.sandbox ? "∞" : `$${state.cash.toLocaleString("id-ID")}`;
  $("hudRound").textContent = `${state.round}/${state.freeplay || state.mode !== "campaign" ? "∞" : 20}`;
  $("hudStageBtn").textContent = window.innerWidth <= 640
    ? `🗺 Map #${currentMap.def.stageNum}/1000`
    : `🗺 Map #${currentMap.def.stageNum}: ${currentMap.def.name}`;

  const nextSpec = getRoundSpec(state.round + 1, currentMap.def);
  $("waveHint").textContent = state.roundActive
    ? `Ronde ${state.round} • ${state.bloons.length + state.spawnQueue.length} monster • ${state.totalPops.toLocaleString("id-ID")} pop (📖 Info)`
    : `Berikutnya R${state.round + 1}: ${nextSpec.hint}${getWaveElementCounterTip(nextSpec)}`;

  const cancelBtn = $("cancelPlaceBtn");
  if (cancelBtn) {
    cancelBtn.classList.toggle("show", Boolean(state.placingKind));
    if (state.placingKind && TOWERS[state.placingKind]) {
      cancelBtn.textContent = `✕ Batal Pasang ${TOWERS[state.placingKind].name}`;
    }
  }

  // Boss & Mini-Boss Health Bar
  const boss = state.bloons.find((b) => BLOONS[b.kind].isMoab || BLOONS[b.kind].isMiniBoss);
  if (boss) {
    const def = BLOONS[boss.kind];
    $("bossBar").classList.add("show");
    $("bossBar").classList.toggle("miniboss", Boolean(def.isMiniBoss));
    $("bossLabel").textContent = def.isMiniBoss ? `👑 MINI-BOSS: ${currentMap.def.miniBossName}` : `💀 BOSS: ${currentMap.def.bossName}`;
    $("bossHpTxt").textContent = `${boss.hp} / ${boss.maxHp} HP`;
    $("bossFill").style.width = `${Math.max(2, Math.round((boss.hp / boss.maxHp) * 100))}%`;
  } else {
    $("bossBar").classList.remove("show");
  }

  // PvP Versus HUD
  if (state.pvp) {
    $("pvpMeName").textContent = state.pvp.myName;
    $("pvpMeStats").textContent = `❤ ${state.lives} • Eco +$${state.pvp.eco}`;
    $("pvpOppName").textContent = state.pvp.oppName;
    $("pvpOppStats").textContent = `❤ ${state.pvp.oppLives} • Eco +$${state.pvp.oppEco}`;
    $("pvpCodeTag").textContent = state.mode === "pvp_room" ? `ROOM ${state.pvp.code}` : "VS BOT";
    document.querySelectorAll(".pvp-rush-btn").forEach((el) => {
      const sp = PVP_RUSHES.find((x) => x.id === el.dataset.rush);
      if (sp) el.disabled = !canAfford(sp.cost);
    });
  }

  const hero = state.towers.find((t) => t.kind === "hero");
  $("abRapidBtn").style.display = hero && hero.level >= 3 ? "" : "none";
  $("abRapidBtn").disabled = state.abRapidCd > 0;
  $("abRapidBtn").querySelector(".ab-cd").textContent = state.abRapidActive > 0 ? "AKTIF 3×!" : state.abRapidCd > 0 ? `${Math.ceil(state.abRapidCd / 30)}d` : "Siap!";
  $("abStormBtn").style.display = hero && hero.level >= 7 ? "" : "none";
  $("abStormBtn").disabled = state.abStormCd > 0;
  $("abStormBtn").querySelector(".ab-cd").textContent = state.abStormCd > 0 ? `${Math.ceil(state.abStormCd / 30)}d` : "Siap!";
  $("abWaveBtn").disabled = state.abWaveCd > 0;
  $("abWaveBtn").querySelector(".ab-cd").textContent = state.abWaveCd > 0 ? `${Math.ceil(state.abWaveCd / 30)}d` : "Siap!";

  $("playBtn").textContent = state.roundActive ? (state.paused ? "▶ LANJUT" : "⏸ JEDA") : "▶ MULAI";
  $("speedBtn").textContent = `${state.speed}×`;
  $("autoBtn").classList.toggle("on", state.autoStart);
  $("sandboxBtn").classList.toggle("on", state.sandbox);
  $("sandboxBar").classList.toggle("open", state.sandbox);

  document.querySelectorAll(".t-card").forEach((el) => {
    const k = el.dataset.kind;
    if (!k) return;
    el.classList.toggle("poor", !canAfford(TOWERS[k].cost));
    el.classList.toggle("active", state.placingKind === k);
  });
  updateInspector();
}

function showEndModal(victory, isPvp = false, stars = 3) {
  if (isPvp) {
    $("modalTitle").textContent = victory ? "🏆 MENANG DUEL PvP!" : "💥 KALAH DUEL PvP!";
    $("modalBody").textContent = victory
      ? `Luar biasa! Anda menumbangkan ${state.pvp.oppName} dengan Eco $${state.pvp.eco} dan ${state.totalPops.toLocaleString("id-ID")} total pop!`
      : `Pertahanan ditembus lawan di Ronde ${state.round}. Perkuat kombinasi Penyihir Es + Menara Tesla + Naga Api!`;
    $("freeplayBtn").style.display = "none";
  } else {
    const starStr = victory ? "★".repeat(stars) + "☆".repeat(3 - stars) : "";
    $("modalTitle").textContent = victory ? `🏆 STAGE ${currentMap.def.stageNum} TAKLUK! ${starStr}` : "💥 MARKAS DITEMBUS!";
    $("modalBody").textContent = victory
      ? (state.usedSandbox ? "Latihan sandbox selesai. Pilih mode kampanye untuk membuka tahap berikutnya."
        : `${currentMap.def.bossName} berhasil dikalahkan! Stage berikutnya di Peta Petualangan sudah terbuka!`)
      : `Monster menembus pertahanan di Ronde ${state.round}. Coba pasang Penyihir Es + Menara Tesla!`;
    $("freeplayBtn").style.display = victory ? "" : "none";
  }
  if (!state.careerAwarded && !state.usedSandbox) {
    state.careerAwarded = true;
    $("modalBody").textContent += " · " + career.complete({ won: victory, pvp: isPvp && state.mode === "pvp_room",
      stars: victory && !isPvp ? stars : 0, stage: isPvp ? 1 : currentMap.def.stageNum, pops: state.totalPops, lives: state.lives,
      score: isPvp ? 0 : currentMap.def.stageNum * 100 * Number(victory) + (victory ? stars * 25 : 0) + state.totalPops });
  }
  $("modalBackdrop").classList.add("open");
}

// ============================================================================
// RAYCASTING, DRAG-AND-DROP PLACEMENT, HOVER CRYSTAL PICKUP & HOTKEYS
// ============================================================================
const raycaster = new THREE.Raycaster(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitPt = new THREE.Vector3();
function screenToGround(clientX, clientY) {
  const ptr = new THREE.Vector2((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(ptr, camera);
  return raycaster.ray.intersectPlane(groundPlane, hitPt) ? hitPt : null;
}

window.addEventListener("pointermove", (ev) => {
  const pt = screenToGround(ev.clientX, ev.clientY);
  if (!pt) return;
  for (let i = state.bananas.length - 1; i >= 0; i--) {
    if (Math.hypot(state.bananas[i].x - pt.x, state.bananas[i].z - pt.z) < 1.35) collectBanana(i);
  }
  if (state.placingKind && ghostMesh) {
    const def = TOWERS[state.placingKind], valid = isValidSpot(pt.x, pt.z, state.placingKind);
    const range = def.base.range;
    const r = def.base.displayRange || range;
    ghostMesh.position.set(pt.x, def.surface === "water" ? 0.02 : 0, pt.z); ghostMesh.visible = true;
    ghostRing.scale.set(r, r, 1); ghostRing.position.set(pt.x, 0.08, pt.z); ghostRing.material.color.set(valid ? "#4ADE80" : "#EF4444"); ghostRing.visible = true;
    ghostBorder.scale.set(r, r, 1); ghostBorder.position.set(pt.x, 0.09, pt.z); ghostBorder.material.color.set(valid ? "#BBF7D0" : "#FCA5A5"); ghostBorder.visible = true;
    let covered = 0;
    for (const point of coveragePoints) {
      if (!valid || !range || Math.hypot(point.x - pt.x, point.z - pt.z) > range) continue;
      coverage.setMatrixAt(covered++, coverageTransform.makeTranslation(point.x, point.y + .20, point.z));
    }
    coverage.count = covered;
    coverage.instanceMatrix.needsUpdate = true;
    if (range) $("placeTip").textContent = valid
      ? `${def.name} · ${Math.round(covered / coveragePoints.length * 100)}% jalur dalam jangkauan`
      : `${def.name} · Cari petak ${def.surface === "water" ? "air" : "darat"} yang kosong`;
  }
});

window.addEventListener("pointerup", (ev) => {
  if (!state.draggingShop || !state.placingKind) return;
  state.draggingShop = false;
  const r = $("shopDock").getBoundingClientRect();
  if (ev.clientX < r.left - 8 || ev.clientY < r.top - 8) {
    const pt = screenToGround(ev.clientX, ev.clientY);
    if (pt) placeTower(pt.x, pt.z, state.placingKind);
  }
});

canvas.addEventListener("pointerdown", (ev) => {
  if (ev.button === 2) { state.placingKind = null; setGhostKind(null); renderShop(); return; }
  const pt = screenToGround(ev.clientX, ev.clientY);
  if (!pt) return;
  const bi = state.bananas.findIndex((b) => Math.hypot(b.x - pt.x, b.z - pt.z) < 1.35);
  if (bi !== -1) { collectBanana(bi); return; }
  if (state.placingKind) { placeTower(pt.x, pt.z, state.placingKind); return; }
  const clicked = state.towers.find((t) => Math.hypot(t.x - pt.x, t.z - pt.z) < 1.25);
  state.selectedTowerId = clicked ? clicked.id : null;
  updateHud();
});
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

window.addEventListener("keydown", (ev) => {
  if (ev.target && (ev.target.tagName === "INPUT" || ev.target.tagName === "SELECT")) return;
  if (ev.key === "Escape") { state.placingKind = null; state.selectedTowerId = null; setGhostKind(null); renderShop(); updateHud(); }
  else if (ev.key === " ") { ev.preventDefault(); if (!state.roundActive) startNextRound(); else { state.speed = state.speed === 1 ? 2 : 1; updateHud(); } }
  else if (ev.key === "1") activateRapidVolley();
  else if (ev.key === "2") activateArrowStorm();
  else if (ev.key === "3") activateSapuOmbak();
  else if (state.pvp) {
    const k = ev.key.toUpperCase();
    const rush = PVP_RUSHES.find((r) => r.key === k);
    if (rush) sendPvpRush(rush);
  }
});

// ============================================================================
// BUTTONS + SANDBOX + JOURNEY MAP + CLOUD SAVE
// ============================================================================
$("hudStageBtn").onclick = () => journeyUI.show("journey");
$("hudPvpBtn").onclick = () => journeyUI.show("pvp");
$("modalJourneyBtn").onclick = () => { $("modalBackdrop").classList.remove("open"); journeyUI.show("journey"); };
$("closeModalBtn").onclick = () => { $("modalBackdrop").classList.remove("open"); };
$("modalBackdrop").addEventListener("click", (e) => { if (e.target === $("modalBackdrop")) $("modalBackdrop").classList.remove("open"); });

// Element Counter Codex Guide Modal + Mobile 1-Tap Cancel Placement
function openCodex(tab = "monsters") {
  $("codexOverlay").classList.add("open");
  const isM = tab !== "towers";
  $("codexTabMonsters").classList.toggle("active", isM);
  $("codexTabTowers").classList.toggle("active", !isM);
  $("codexMonstersBody").style.display = isM ? "grid" : "none";
  $("codexTowersBody").style.display = isM ? "none" : "grid";
}
function closeCodex() { $("codexOverlay").classList.remove("open"); }
$("hudCodexBtn").onclick = () => openCodex("monsters");
$("waveHint").onclick = () => openCodex("monsters");
$("closeCodexBtn").onclick = closeCodex;
$("codexTabMonsters").onclick = () => openCodex("monsters");
$("codexTabTowers").onclick = () => openCodex("towers");
$("codexOverlay").addEventListener("click", (e) => { if (e.target === $("codexOverlay")) closeCodex(); });
$("cancelPlaceBtn").onclick = () => {
  state.placingKind = null; state.draggingShop = false;
  setGhostKind(null); updateHud();
};
$("playBtn").onclick = () => { if (!state.roundActive) startNextRound(); else { state.paused = !state.paused; updateHud(); } };
$("speedBtn").onclick = () => { state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 3 : 1; updateHud(); };
$("autoBtn").onclick = () => {
  state.autoStart = !state.autoStart;
  if (!state.roundActive) state.autoStartTimer = state.autoStart ? 45 : 0;
  updateHud();
};
$("sandboxBtn").onclick = () => {
  if (state.mode !== "campaign") return;
  state.sandbox = !state.sandbox;
  if (state.sandbox) { state.cash = 99999; state.usedSandbox = true; }
  updateHud();
};
$("soundBtn").onclick = () => { setMuted(!isMuted()); $("soundBtn").textContent = isMuted() ? "🔇" : "🔊"; };
$("targetBtn").onclick = () => {
  const t = state.towers.find((x) => x.id === state.selectedTowerId); if (!t) return;
  t.targetMode = TARGET_MODES[(TARGET_MODES.indexOf(t.targetMode) + 1) % TARGET_MODES.length]; updateHud();
};
$("sellBtn").onclick = () => {
  const idx = state.towers.findIndex((x) => x.id === state.selectedTowerId); if (idx === -1) return;
  const t = state.towers[idx], refund = Math.floor(t.invested * (t.stats.sellBonus || 0.7));
  if (!state.sandbox) state.cash += refund;
  playCoin(); spawnFloatText(t.x, 1.8, t.z, `+$${refund}`, "#FEF08A");
  entityGroup.remove(t.mesh); state.towers.splice(idx, 1); state.selectedTowerId = null; renderShop(); updateHud();
};
$("closeInspBtn").onclick = () => { state.selectedTowerId = null; updateHud(); };
$("abRapidBtn").onclick = activateRapidVolley;
$("abStormBtn").onclick = activateArrowStorm;
$("abWaveBtn").onclick = activateSapuOmbak;
$("restartBtn").onclick = () => loadMap(state.mapId, state.mode === "campaign" ? "campaign" : "pvp_bot");
$("freeplayBtn").onclick = () => { state.freeplay = true; $("modalBackdrop").classList.remove("open"); updateHud(); };

const SANDBOX_CHIPS = [
  ["red", "Merah", "#EF233C", {}], ["yellow", "Kuning", "#CA8A04", {}], ["lead", "Baja", "#64748B", {}],
  ["green", "Kamuflase", "#15803D", { camo: true }], ["rainbow", "Pelangi", "#F97316", {}], ["ceramic", "Keramik", "#C2713A", {}],
  ["miniboss", "Mini-Boss", "#D97706", {}], ["moab", "M.O.A.B.", "#0284C7", {}], ["bfb", "B.F.B.", "#B91C1C", {}], ["bad", "B.A.D.", "#7E22CE", {}],
];
const sbBar = $("sandboxBar");
SANDBOX_CHIPS.forEach(([k, lbl, col, mods]) => {
  const b = document.createElement("button"); b.type = "button"; b.className = "sb-chip"; b.style.background = col; b.textContent = `+ ${lbl}`;
  b.onclick = () => {
    const count = BLOONS[k].isMoab || BLOONS[k].isMiniBoss ? 1 : 6;
    for (let i = 0; i < count; i++) state.spawnQueue.push({ t: state.tick + i * 10, k, mods });
    if (BLOONS[k].isMoab || BLOONS[k].isMiniBoss) playMoabHorn();
  };
  sbBar.appendChild(b);
});
const clrBtn = document.createElement("button"); clrBtn.type = "button"; clrBtn.className = "sb-chip"; clrBtn.style.background = "#334155"; clrBtn.textContent = "Bersihkan";
clrBtn.onclick = () => { state.bloons.forEach((b) => entityGroup.remove(b.mesh)); state.bloons = []; state.spawnQueue = []; updateHud(); };
sbBar.appendChild(clrBtn);

$("saveBtn").onclick = async () => {
  $("syncBadge").textContent = "Menunggu sinkron";
  try {
    const res = await fetch("/me/saves/shellriot/slot-1/commit", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        base_revision: state.revision, operation_id: `shellriot-${Date.now()}`, schema_version: 3,
        payload: { mapId: state.mapId, round: state.round, lives: state.lives, cash: state.cash, totalPops: state.totalPops, journey: loadJourneyProgress() },
      }),
    });
    if (res.ok) { const j = await res.json(); state.revision = j.save.revision; $("syncBadge").textContent = "Tersimpan di akun"; }
    else $("syncBadge").textContent = "Tersimpan di perangkat";
  } catch { $("syncBadge").textContent = "Tersimpan di perangkat"; }
};

window.addEventListener("resize", () => { updateResponsiveCamera(); updateHud(); });

// ============================================================================
// BOOT + JOURNEY WORLD MAP INITIALIZATION + 60 FPS RENDER LOOP
// ============================================================================
journeyUI = initJourneyUI({
  onStartCampaignStage: (mapId) => loadMap(mapId, "campaign"),
  onStartPvpBot: (mapId, myName) => loadMap(mapId, "pvp_bot", { myName, oppName: "Bot Rival" }),
  onStartPvpRoom: (cfg) => loadMap(cfg.mapId, "pvp_room", cfg),
});

loadMap("meadow", "campaign");
journeyUI.show("journey"); // Launch straight into the vibrant Candy-Crush Journey World Map!

window.__SHELLRIOT = {
  getState: () => state,
  placeTower, startNextRound, spawnBloon, loadMap, sendPvpRush,
  showJourney: (tab) => journeyUI.show(tab),
  hideJourney: () => journeyUI.hide(),
};

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

// Mouse-wheel & 2-finger pinch zoom so players can inspect 3D realism up close!
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  userZoom = Math.max(0.55, Math.min(1.22, userZoom + (e.deltaY > 0 ? 0.07 : -0.07)));
  updateResponsiveCamera();
}, { passive: false });

let pinchDist0 = 0, pinchZoom0 = 1;
canvas.addEventListener("touchstart", (e) => {
  startAdaptiveBgm();
  if (e.touches.length === 2) {
    pinchDist0 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    pinchZoom0 = userZoom;
  }
}, { passive: true });
canvas.addEventListener("touchmove", (e) => {
  if (e.touches.length === 2 && pinchDist0 > 10) {
    const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    userZoom = Math.max(0.55, Math.min(1.22, pinchZoom0 * (pinchDist0 / Math.max(20, d))));
    updateResponsiveCamera();
  }
}, { passive: true });
window.addEventListener("pointerdown", () => startAdaptiveBgm(), { once: true });

let acc = 0, last = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
  const TICK_DT = 1 / 30;
  while (acc >= TICK_DT) {
    const steps = state.paused || (career.isOpen() && state.mode !== "pvp_room") ? 0 : state.speed;
    for (let i = 0; i < steps; i++) stepTick();
    acc -= TICK_DT;
  }
  const alpha = state.paused ? 1 : Math.min(1, acc / TICK_DT);
  const timeSec = now * 0.001;

  // Update adaptive ACE-Step 1.5 soundtrack intensity dynamically
  const hasBoss = state.bloons.some((b) => BLOONS[b.kind].isMoab || BLOONS[b.kind].isMiniBoss);
  setBgmIntensity(hasBoss ? 2 : state.roundActive ? 1 : 0);

  // Decay 3D muzzle flash light smoothly
  if (muzzleLight.intensity > 0.02) muzzleLight.intensity *= Math.pow(0.01, dt * 6);
  else muzzleLight.intensity = 0;

  // Smooth 60/120 FPS Sub-Frame Interpolation for ALL Monsters (MotionBricks squash-stretch + uniform arc-length!)
  for (const b of state.bloons) {
    if (b.dead) continue;
    const def = BLOONS[b.kind];
    const rt = Math.min(0.9999, Math.max(0, b.prevTPos + (b.tPos - b.prevTPos) * alpha));
    const pt = currentMap.trackCurve.getPointAt(rt);
    const tan = currentMap.trackCurve.getTangentAt(rt);
    const phase = timeSec * (4.5 + def.speed * 2.2) + b.id * 1.3;
    const bob = b.freezeTicks > 0 ? 0 : Math.abs(Math.sin(phase)) * 0.14;
    b.mesh.position.set(pt.x, bob, pt.z);
    const targetYaw = Math.atan2(tan.x, tan.z);
    b.mesh.rotation.y = b.hasYaw ? lerpAngle(b.mesh.rotation.y, targetYaw, 1 - Math.exp(-18 * dt)) : targetYaw;
    b.hasYaw = true;

    // MotionBricks organic squash-and-stretch while hopping!
    if (b.mesh.userData.body && !def.isMoab && !def.isMiniBoss && b.freezeTicks <= 0) {
      const baseSc = def.r / 0.44;
      const stretch = 1 + Math.sin(phase * 2) * 0.065;
      b.mesh.userData.body.scale.set(baseSc / Math.sqrt(stretch), baseSc * stretch, baseSc / Math.sqrt(stretch));
    }
    if (b.mesh.userData.props) b.mesh.userData.props.forEach((pr) => { pr.rotation.z = timeSec * 18; });
  }

  // Smooth 60/120 FPS Sub-Frame Interpolation for ALL Projectiles & Particles
  for (const p of state.projectiles) {
    if (p.dead) continue;
    const rx = p.prevX + (p.x - p.prevX) * alpha;
    const rz = p.prevZ + (p.z - p.prevZ) * alpha;
    p.mesh.position.set(rx, p.y, rz);
    if (p.arcCenter || p.type === "glaive" || p.type === "blade" || p.type === "kylie" || p.type === "spikeball" || p.type === "juggernaut") {
      p.mesh.rotation.y = timeSec * 16 + p.ttl;
    } else {
      p.mesh.rotation.y = Math.atan2(p.vx, p.vz);
    }
  }
  for (const pt of state.particles) {
    pt.mesh.position.set(
      pt.prevX + (pt.x - pt.prevX) * alpha,
      pt.prevY + (pt.y - pt.prevY) * alpha,
      pt.prevZ + (pt.z - pt.prevZ) * alpha,
    );
    pt.mesh.scale.setScalar(Math.max(0.01, (pt.ttl - alpha) / 16));
  }

  // Animate GLSL Water/Lava Caustic Shaders, Instanced Grass Wind, Windmills & Props at Native Refresh Rate!
  const an = currentMap.animatables;
  an.waterShaders?.forEach((sh) => { sh.uniforms.uTime.value = timeSec; });
  an.windShaders?.forEach((sh) => { sh.uniforms.uTime.value = timeSec; });
  an.windmills.forEach((wm) => { wm.rotation.z = -timeSec * 0.9; });
  an.waters.forEach((wt) => { wt.offset.x = now * 0.00008; wt.offset.y = now * 0.00005; });
  an.lilies.forEach((l) => { l.mesh.position.y = 0.07 + Math.sin(timeSec * 2.5 + l.phase) * 0.025; });
  an.lighthouseBeams.forEach((b) => { b.rotation.y = timeSec * 1.8; });
  an.trees.forEach((tr) => { tr.mesh.rotation.z = Math.sin(timeSec * 1.6 + tr.phase) * 0.028; });
  an.crystals.forEach((cr) => { cr.mesh.rotation.y = timeSec * 1.8 + cr.phase; });
  an.clouds.forEach((c) => { c.position.x += dt * 0.45; if (c.position.x > 28) c.position.x = -28; });

  // MotionBricks Smooth Aiming Yaw Spring + Breathing Idle for ALL 12 Towers!
  const aimAlpha = 1 - Math.exp(-16 * dt);
  for (const t of state.towers) {
    if (typeof t.aimYaw === "number") {
      t.mesh.rotation.y = lerpAngle(t.mesh.rotation.y, t.aimYaw, aimAlpha);
    } else if (!t.stats.isFarm && !t.mesh.userData.isTurret && state.bloons.length) {
      // Continuous proactive target tracking even between shots!
      const near = pickTargets(t, t.stats)[0];
      if (near) t.aimYaw = Math.atan2(near.x - t.x, near.z - t.z);
    }
    const ud = t.mesh.userData;
    if (ud.spinPart) { ud.spinPart.rotation.y = timeSec * 2.8 + t.id; ud.spinPart.position.y = (t.kind === "frost" ? 1.78 : t.kind === "tesla" ? 2.02 : 1.15) + Math.sin(timeSec * 4 + t.id) * 0.06; }
    if (ud.isBoat) { ud.bodyPivot.rotation.z = Math.sin(timeSec * 3 + t.id) * 0.06; ud.bodyPivot.position.y = Math.sin(timeSec * 4 + t.id) * 0.05; }
    else if (!ud.isTurret && !ud.isFarm) ud.bodyPivot.position.y = Math.abs(Math.sin(timeSec * 4.2 + t.id)) * 0.04;
  }

  if (state.shake > 0) {
    state.shake = Math.max(0, state.shake - dt * 1.2);
    camera.position.set(camBase.x + (Math.random() - 0.5) * state.shake, camBase.y + (Math.random() - 0.5) * state.shake, camBase.z);
  } else camera.position.copy(camBase);
  camera.lookAt(camTarget);
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
