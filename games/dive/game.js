import * as THREE from "/vendor/three.module.min.js";
import { mountCareer } from "/career/panel.mjs";

const career = mountCareer("dive");
import { LOOT_TYPES, UPGRADES, ZONES, upgradeCost } from "./data.js";
import { isMuted, playBubble, playHarpoon, playHeartbeat, playLoot, playSonar, playZapHit, setMuted } from "./audio.js";
import { buildUnderwaterZone, createDiverRig, createHazardMesh, createLootMesh } from "./models.js";

if ("serviceWorker" in navigator) navigator.serviceWorker.register("/dive/sw.js", { scope: "/dive/" }).catch(() => {});
const $ = (id) => document.getElementById(id);

const STORE_KEY = "cba_dive_save_v2";
function loadProfile() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { cash: 180, totalRelics: 0, unlockedZones: ["reef"], upgrades: { tank: 1, fins: 1, harpoon: 1, bag: 1, lamp: 1 }, revision: 0 };
}
let profile = loadProfile();
function saveProfile() { try { localStorage.setItem(STORE_KEY, JSON.stringify(profile)); } catch {} }

// THREE.JS RENDERER & UNDERWATER CAMERA
const isMobile = window.innerWidth <= 860 || /Mobi|Android|iPhone/i.test(navigator.userAgent);
const canvas = $("viewport");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile || window.devicePixelRatio < 2, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2("#0B4F78", 0.022);
const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.2, 120);
const hemi = new THREE.HemisphereLight("#A5F3FC", "#082F49", 0.95);
const sun = new THREE.DirectionalLight("#FFF8E0", 1.8);
sun.position.set(10, 26, 12);
scene.add(hemi, sun);

const worldGroup = new THREE.Group();
const entityGroup = new THREE.Group();
const fxGroup = new THREE.Group();
scene.add(worldGroup, entityGroup, fxGroup);

const diver = createDiverRig();
scene.add(diver);

let activeZone = ZONES[0];
let zoneScene = null;
let state = {
  inDive: false,
  selectedZoneId: "reef",
  x: 0, z: 7.5, vx: 0, vz: 0, yaw: Math.PI,
  o2: 80, maxO2: 80,
  uvOn: false, dashTicks: 0, sonarCd: 0, harpoonCd: 0, hitCd: 0, heartbeatCd: 0,
  bag: [], safePocket: [],
  loots: [], hazards: [], spears: [], bubbles: [], rings: [],
  boss: null, tick: 0, shake: 0,
};

function clearGrp(g) { while (g.children.length) g.remove(g.children[0]); }
function worldToScreen(x, y, z) {
  const v = new THREE.Vector3(x, y, z).project(camera);
  return { sx: (v.x * 0.5 + 0.5) * window.innerWidth, sy: (-v.y * 0.5 + 0.5) * window.innerHeight };
}
function floatText(x, y, z, text, color = "#FEF08A") {
  const { sx, sy } = worldToScreen(x, y, z);
  const el = document.createElement("div");
  el.className = "float-txt"; el.textContent = text; el.style.left = `${sx}px`; el.style.top = `${sy}px`; el.style.color = color;
  $("fxLayer").appendChild(el);
  setTimeout(() => el.remove(), 860);
}

function bagCapacity() { return 4 + (profile.upgrades.bag - 1) * 2; }
function safeCapacity() { return 1 + Math.floor((profile.upgrades.bag - 1) / 2); }
function bagValue() { return [...state.bag, ...state.safePocket].reduce((a, b) => a + b.value, 0); }
function ropeDistance() { return Math.hypot(state.x, state.z - 8.5); }
const ROPE_RADIUS = 4.5;
const ropeMarker = new THREE.Mesh(
  new THREE.RingGeometry(ROPE_RADIUS - .13, ROPE_RADIUS, 64).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: "#81faec", transparent: true, opacity: .52, depthWrite: false }),
);
ropeMarker.position.set(0, -3.55, 8.5);
scene.add(ropeMarker);

function spawnDiveEntities(zone) {
  clearGrp(entityGroup); clearGrp(fxGroup);
  state.loots = []; state.hazards = []; state.spears = []; state.bubbles = []; state.rings = []; state.boss = null;

  const biome = zone.baseNum ?? zone.num;
  const relicPool = zone.relicPool ?? [["pearl", "amphora", "compass"], ["amphora", "compass", "chest"],
    ["compass", "chest", "spectral", "spectral"], ["chest", "spectral", "crown"]][biome - 1];
  const fishPool = biome === 1 ? ["clownfish", "tuna"] : ["tuna", "manta"];

  // Spawn 8 Relics / Chests / Spectral Treasures across the reef floor
  for (let i = 0; i < 8; i++) {
    const id = relicPool[i % relicPool.length];
    const def = LOOT_TYPES[id];
    const ang = (i / 8) * Math.PI * 2 + 0.35 + (zone.baseNum ? zone.num * .94 : 0);
    const rad = 5.5 + (i % 3) * 4.2;
    const x = Math.cos(ang) * rad, z = Math.sin(ang) * rad - 2.0;
    const mesh = createLootMesh(def);
    mesh.position.set(x, -2.8, z);
    mesh.visible = !def.uvOnly;
    entityGroup.add(mesh);
    state.loots.push({ id: i + 1, def, x, z, isFish: false, revealed: !def.uvOnly, taken: false, mesh });
  }

  // Spawn 5 Swimming Rare Fish (Catch with Harpoon!)
  for (let i = 0; i < 5; i++) {
    const def = LOOT_TYPES[fishPool[i % fishPool.length]];
    const mesh = createLootMesh(def);
    const x = (i - 2) * 5.2, z = -3.5 + (i % 2) * 4.5;
    mesh.position.set(x, -1.2, z);
    entityGroup.add(mesh);
    state.loots.push({ id: 100 + i, def, x, z, vx: (i % 2 ? 1 : -1) * 0.08, vz: 0.04, isFish: true, hp: biome, revealed: true, taken: false, mesh });
  }

  // Spawn Patrol Hazards (Jellyfish, Sharks, Anglerfish)
  const hCount = 3 + biome + (zone.baseNum ? 1 : 0);
  for (let i = 0; i < hCount; i++) {
    const hk = zone.hazards[i % zone.hazards.length];
    const mesh = createHazardMesh(hk);
    const ang = (i / hCount) * Math.PI * 2;
    const cx = Math.cos(ang) * 8.5, cz = Math.sin(ang) * 7.5 - 2.0;
    mesh.position.set(cx, -1.5, cz);
    entityGroup.add(mesh);
    state.hazards.push({ kind: hk, cx, cz, x: cx, z: cz, r: 3.2 + (i % 2) * 1.5, phase: i * 1.4, stun: 0, mesh });
  }

  // Zone 4 BOSS: Giant Abyssal Kraken!
  if (zone.boss) {
    const bMesh = createHazardMesh("kraken");
    bMesh.position.set(0, -1.2, -10.5);
    entityGroup.add(bMesh);
    state.boss = { name: zone.boss.name, hp: zone.boss.hp, maxHp: zone.boss.hp, reward: zone.boss.reward, x: 0, z: -10.5, stun: 0, dead: false, mesh: bMesh };
  }
}

function startDive(zoneId) {
  activeZone = ZONES.find((z) => z.id === zoneId) || ZONES[0];
  state.selectedZoneId = activeZone.id;
  clearGrp(worldGroup);
  scene.background = new THREE.Color(activeZone.bgTop);
  scene.fog = new THREE.FogExp2(activeZone.fogColor, activeZone.fogDensity);
  hemi.color.set(activeZone.ambient);
  hemi.groundColor.set("#041E36");
  sun.intensity = activeZone.sunIntensity;

  zoneScene = buildUnderwaterZone({ ...activeZone, num: activeZone.baseNum ?? activeZone.num });
  worldGroup.add(zoneScene.root);

  state.crew = career.stats();
  state.maxO2 = 75 + (profile.upgrades.tank - 1) * 22 + state.crew.hp + Math.floor(state.crew.utility / 2);
  state.o2 = state.maxO2;
  state.x = 0; state.z = 6.2; state.prevX = 0; state.prevZ = 6.2;
  state.vx = 0; state.vz = 0; state.yaw = Math.PI; state.prevYaw = Math.PI;
  state.bag = []; state.safePocket = [];
  state.uvOn = false; state.sonarCd = 0; state.harpoonCd = 0; state.hitCd = 0;
  state.inDive = true;
  state.deckOpen = false;
  spawnDiveEntities(activeZone);
  $("deckOverlay").classList.remove("open");
  playBubble();
  floatText(0, 0.5, 6.5, `MENYELAM: ${activeZone.name}!`, "#7DD3FC");
  updateHud();
}

function finishDive(extracted) {
  if (!state.inDive) return;
  state.inDive = false;
  $("lowO2Vignette").classList.remove("warn");
  const kept = extracted ? [...state.bag, ...state.safePocket] : [...state.safePocket];
  const earned = kept.reduce((a, b) => a + b.value, 0);
  const lostCount = extracted ? 0 : state.bag.length;
  profile.cash += earned;
  profile.totalRelics += kept.length;
  saveProfile();

  const banner = $("haulBanner");
  banner.classList.add("show");
  if (extracted) {
    banner.style.borderColor = "#4ADE80";
    banner.textContent = `⚓ EKSTRAKSI SUKSES! ${kept.length} temuan diamankan → +$${earned} koin masuk kas kapal!`;
    playLoot();
  } else {
    banner.style.borderColor = "#F87171";
    banner.textContent = `💨 O₂ HABIS! ${lostCount} barang tas hilang — ${kept.length} barang di Kantong Aman terselamatkan (+$${earned}).`;
    playZapHit();
  }
  renderDeck();
  banner.textContent += " · " + career.complete({ won: extracted && kept.length > 0, stage: activeZone.num,
    score: earned, items: kept.length, oxygen: state.o2, distinct: new Set(kept.map(item => item.id ?? item.name)).size });
  state.deckOpen = true;
  $("deckOverlay").classList.add("open");
}

const SHARED_SPEAR_GEO = new THREE.ConeGeometry(0.09, 0.88, 6);
const SHARED_SPEAR_MAT = new THREE.MeshBasicMaterial({ color: "#FEF08A" });
const SHARED_BUBBLE_GEO = new THREE.SphereGeometry(0.1, 6, 6);
const SHARED_BUBBLE_MAT = new THREE.MeshBasicMaterial({ color: "#E0F2FE", transparent: true, opacity: 0.68 });

function fireHarpoon() {
  if (!state.inDive || state.deckOpen || state.harpoonCd > 0) return;
  state.harpoonCd = 14;
  playHarpoon();
  // Soft front-cone aim-assist on mobile/desktop so nearby swimming fish & hazards feel responsive!
  let aimYaw = state.yaw;
  const fwdX = Math.sin(state.yaw), fwdZ = Math.cos(state.yaw);
  let bestDist = 10.2;
  const candidates = [
    ...state.loots.filter((l) => !l.taken && l.isFish),
    ...state.hazards.filter((h) => h.stun <= 0),
    ...(state.boss && !state.boss.dead ? [state.boss] : []),
  ];
  for (const c of candidates) {
    const dx = c.x - state.x, dz = c.z - state.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.3 && d < bestDist) {
      const dot = (dx / d) * fwdX + (dz / d) * fwdZ;
      if (dot > 0.6) { bestDist = d; aimYaw = Math.atan2(dx, dz); }
    }
  }
  const dirX = Math.sin(aimYaw), dirZ = Math.cos(aimYaw);
  state.yaw = aimYaw;
  const spear = new THREE.Mesh(SHARED_SPEAR_GEO, SHARED_SPEAR_MAT);
  spear.rotation.x = Math.PI / 2;
  spear.rotation.y = aimYaw;
  const sx = state.x + dirX * 0.9, sz = state.z + dirZ * 0.9;
  spear.position.set(sx, -1.2, sz);
  fxGroup.add(spear);
  state.spears.push({
    x: sx, z: sz, prevX: sx, prevZ: sz,
    vx: dirX * 0.62, vz: dirZ * 0.62,
    dmg: profile.upgrades.harpoon + Math.floor(state.crew.attack / 2),
    ttl: 20 + profile.upgrades.harpoon * 4,
    mesh: spear,
  });
}

function triggerSonar() {
  if (!state.inDive || state.sonarCd > 0) return;
  state.sonarCd = Math.max(90, 210 - (profile.upgrades.lamp - 1) * 26);
  playSonar();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.85, 36),
    new THREE.MeshBasicMaterial({ color: "#38BDF8", transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(state.x, -2.5, state.z);
  fxGroup.add(ring);
  const maxR = 13 + profile.upgrades.lamp * 3;
  state.rings.push({ mesh: ring, r: 0.5, maxR, ttl: 28 });

  let found = 0;
  for (const l of state.loots) {
    if (!l.taken && Math.hypot(l.x - state.x, l.z - state.z) <= maxR) {
      l.revealed = true; l.mesh.visible = true; found++;
    }
  }
  floatText(state.x, 0.2, state.z, `📡 SONAR: ${found} target terdeteksi!`, "#7DD3FC");
}

function toggleUv() {
  if (!state.inDive) return;
  state.uvOn = !state.uvOn;
  diver.userData.beam.material.color.set(state.uvOn ? "#C084FC" : "#E0F2FE");
  diver.userData.beam.material.opacity = state.uvOn ? 0.28 : 0.16;
  playBubble();
  updateHud();
}

function collectLootItem(item) {
  if (state.safePocket.length < safeCapacity()) {
    state.safePocket.push(item.def);
    floatText(item.x, -0.4, item.z, `🔒 AMAN: ${item.def.name} ($${item.def.value})`, "#4ADE80");
  } else if (state.bag.length < bagCapacity()) {
    const least = state.safePocket.reduce((index, kept, i) => kept.value < state.safePocket[index].value ? i : index, 0);
    if (state.safePocket[least].value < item.def.value) {
      state.bag.push(state.safePocket[least]);
      state.safePocket[least] = item.def;
      floatText(item.x, -0.4, item.z, `Diamankan: ${item.def.name}`, "#4ADE80");
    } else {
      state.bag.push(item.def);
      floatText(item.x, -0.4, item.z, `+${item.def.name} ($${item.def.value})`, "#FEF08A");
    }
  } else {
    floatText(state.x, 0.2, state.z, "Tas penuh! Naik ke Tali Kapal!", "#FCA5A5");
    return false;
  }
  item.taken = true;
  entityGroup.remove(item.mesh);
  playLoot();
  updateHud();
  return true;
}

// INPUT (360° Smooth Analog Thumb Joystick + WASD + Arrows + Harpoon + Sonar + UV + Dash)
const keys = {};
const joyVec = { x: 0, z: 0 };
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("deckOverlay").classList.contains("open")) { closeDeckModal(); return; }
  keys[e.key.toLowerCase()] = true;
  if (e.key === " " && state.inDive && !state.deckOpen) { e.preventDefault(); fireHarpoon(); }
  if (e.key.toLowerCase() === "q") triggerSonar();
  if (e.key.toLowerCase() === "f") toggleUv();
  if (e.key.toLowerCase() === "r" && state.inDive) {
    if (Math.hypot(state.x, state.z - 8.5) < 4.5) finishDive(true);
    else floatText(state.x, 0.2, state.z, "Berenang ke Lonceng Selam di selatan untuk naik!", "#FEF08A");
  }
});
window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener("pointerdown", () => { if (state.inDive && !state.deckOpen) fireHarpoon(); });

// 360° Virtual Analog Thumb Joystick with Pointer Capture (never drops input on thumb slide!)
const joyZone = $("joyZone");
const joyKnob = $("joyKnob");
let joyPtrId = null;
function updateJoyFromEvent(ev) {
  const rect = joyZone.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  const maxR = rect.width * 0.36;
  let dx = ev.clientX - cx;
  let dy = ev.clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  joyKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
  joyVec.x = dist > 5 ? dx / maxR : 0;
  joyVec.z = dist > 5 ? dy / maxR : 0;
}
function resetJoy() {
  joyPtrId = null;
  joyVec.x = 0; joyVec.z = 0;
  joyZone.classList.remove("active");
  joyKnob.style.transform = "translate(0px, 0px)";
}
joyZone.addEventListener("pointerdown", (ev) => {
  ev.preventDefault(); ev.stopPropagation();
  joyPtrId = ev.pointerId;
  joyZone.classList.add("active");
  try { joyZone.setPointerCapture(ev.pointerId); } catch {}
  updateJoyFromEvent(ev);
});
joyZone.addEventListener("pointermove", (ev) => {
  if (ev.pointerId !== joyPtrId) return;
  updateJoyFromEvent(ev);
});
joyZone.addEventListener("pointerup", (ev) => { if (ev.pointerId === joyPtrId) resetJoy(); });
joyZone.addEventListener("pointercancel", (ev) => { if (ev.pointerId === joyPtrId) resetJoy(); });

function openDeckModal() {
  renderDeck();
  state.deckOpen = true;
  $("haulBanner").classList.remove("show");
  $("deckOverlay").classList.add("open");
}
function closeDeckModal() {
  state.deckOpen = false;
  $("deckOverlay").classList.remove("open");
  if (!state.inDive) startDive(state.selectedZoneId || "reef");
}

$("sonarBtn").onclick = triggerSonar;
$("uvBtn").onclick = toggleUv;
$("harpoonBtn").onclick = fireHarpoon;
$("dashBtn").onclick = () => { state.dashTicks = 24; playBubble(); };
$("extractBtn").onclick = () => {
  if (!state.inDive || state.deckOpen) return;
  if (ropeDistance() <= ROPE_RADIUS) finishDive(true);
  else floatText(state.x, .2, state.z, "Kembali ke tali kapal", "#fce59d");
};
$("deckBtn").onclick = openDeckModal;
$("closeDeckBtn").onclick = closeDeckModal;
$("deckOverlay").addEventListener("click", (e) => { if (e.target === $("deckOverlay")) closeDeckModal(); });
$("soundBtn").onclick = () => { setMuted(!isMuted()); $("soundBtn").textContent = isMuted() ? "🔇" : "🔊"; };
$("saveBtn").onclick = async () => {
  $("syncBadge").textContent = "Menunggu sinkron";
  try {
    const res = await fetch("/me/saves/dive/slot-1/commit", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ base_revision: profile.revision, operation_id: `dive-${Date.now()}`, schema_version: 2, payload: profile }),
    });
    if (res.ok) { const j = await res.json(); profile.revision = j.save.revision; saveProfile(); $("syncBadge").textContent = "Tersimpan di akun"; }
    else $("syncBadge").textContent = "Tersimpan di perangkat";
  } catch { $("syncBadge").textContent = "Tersimpan di perangkat"; }
};

// DECK HUB & UPGRADE SHOP UI
function renderDeck() {
  $("deckCash").textContent = `$${profile.cash.toLocaleString("id-ID")}`;
  $("deckRelics").textContent = `${profile.totalRelics} Temuan`;
  const zWrap = $("zoneList");
  zWrap.innerHTML = ZONES.map((z) => {
    const unlocked = profile.unlockedZones.includes(z.id);
    return `<div class="zone-item ${state.selectedZoneId === z.id ? "selected" : ""}">
      <div>
        <strong style="color:#FEF08A">Zona ${z.num}: ${z.name} (${z.depthLabel})</strong>
        <div style="font-size:.74rem;color:#CBD5E1">${z.desc}</div>
      </div>
      ${unlocked
        ? `<button class="btn-go" style="height:36px;font-size:.8rem" data-dive="${z.id}">Selam ▶</button>`
        : `<button class="btn-buy" data-unlock="${z.id}" ${profile.cash < z.unlockCost ? "disabled" : ""}>Buka $${z.unlockCost}</button>`}
    </div>`;
  }).join("");

  zWrap.querySelectorAll("[data-dive]").forEach((b) => { b.onclick = () => startDive(b.getAttribute("data-dive")); });
  zWrap.querySelectorAll("[data-unlock]").forEach((b) => {
    b.onclick = () => {
      const z = ZONES.find((x) => x.id === b.getAttribute("data-unlock"));
      if (!z || profile.cash < z.unlockCost) return;
      profile.cash -= z.unlockCost;
      profile.unlockedZones.push(z.id);
      saveProfile(); playLoot(); renderDeck();
    };
  });

  const uWrap = $("upgList");
  uWrap.innerHTML = UPGRADES.map((u) => {
    const lv = profile.upgrades[u.id] || 1;
    const cost = upgradeCost(u, lv);
    return `<div class="upg-item">
      <div>
        <strong style="color:#7DD3FC">${u.name} (Lv ${lv}/${u.maxLv})</strong>
        <div style="font-size:.73rem;color:#CBD5E1">${u.desc}</div>
      </div>
      <button class="btn-buy" data-upg="${u.id}" ${lv >= u.maxLv || profile.cash < cost ? "disabled" : ""}>${lv >= u.maxLv ? "MAX" : `$${cost}`}</button>
    </div>`;
  }).join("");

  uWrap.querySelectorAll("[data-upg]").forEach((b) => {
    b.onclick = () => {
      const u = UPGRADES.find((x) => x.id === b.getAttribute("data-upg"));
      const lv = profile.upgrades[u.id] || 1;
      const cost = upgradeCost(u, lv);
      if (lv >= u.maxLv || profile.cash < cost) return;
      profile.cash -= cost; profile.upgrades[u.id] = lv + 1;
      saveProfile(); playLoot(); renderDeck();
    };
  });
}

function updateHud() {
  $("hudCash").textContent = `$${profile.cash.toLocaleString("id-ID")}`;
  $("hudBag").textContent = `Tas ${state.bag.length}/${bagCapacity()} (🔒${state.safePocket.length}) • $${bagValue()}`;
  $("hudZone").textContent = `${activeZone.name} (${activeZone.depthLabel})`;
  const pct = Math.max(0, Math.round((state.o2 / state.maxO2) * 100));
  $("o2Txt").textContent = `${Math.ceil(state.o2)}d`;
  $("o2Fill").style.width = `${pct}%`;
  $("o2Fill").classList.toggle("low", pct <= 25);
  $("lowO2Vignette").classList.toggle("warn", state.inDive && pct <= 22);
  $("uvBtn").classList.toggle("on", state.uvOn);
  $("uvBtn").textContent = state.uvOn ? "UV: NYALA (F)" : "Lampu UV (F)";
  $("sonarBtn").disabled = state.sonarCd > 0;
  $("sonarBtn").textContent = state.sonarCd > 0 ? `Sonar (${Math.ceil(state.sonarCd / 30)}d)` : "Sonar (Q)";
  const dx = -state.x, dz = 8.5 - state.z;
  const towardRope = ropeDistance();
  const arrow = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? "→" : "←") : (dz > 0 ? "↓" : "↑");
  $("extractBtn").textContent = towardRope <= ROPE_RADIUS ? "Naik kapal (R)" : `${arrow} Tali kapal · ${Math.ceil(towardRope)} m`;
  $("extractBtn").classList.toggle("in-reach", towardRope <= ROPE_RADIUS);
  ropeMarker.material.opacity = towardRope <= ROPE_RADIUS ? .72 : .38;

  if (state.boss && !state.boss.dead) {
    $("bossBar").classList.add("show");
    $("bossName").textContent = `🐙 BOSS: ${state.boss.name}`;
    $("bossHp").textContent = `${state.boss.hp} / ${state.boss.maxHp} HP`;
    $("bossFill").style.width = `${Math.round((state.boss.hp / state.boss.maxHp) * 100)}%`;
  } else $("bossBar").classList.remove("show");
}

// 30 TPS SIMULATION TICK
function stepTick() {
  if (!state.inDive || state.deckOpen) return;
  state.tick += 1;
  if (state.sonarCd > 0) state.sonarCd -= 1;
  if (state.harpoonCd > 0) state.harpoonCd -= 1;
  if (state.hitCd > 0) state.hitCd -= 1;
  if (state.dashTicks > 0) state.dashTicks -= 1;

  // Diver Movement + 360° Analog Joystick + Keyboard Smooth Swimming Velocity!
  let ix = joyVec.x, iz = joyVec.z;
  if (keys["w"] || keys["arrowup"]) iz -= 1;
  if (keys["s"] || keys["arrowdown"]) iz += 1;
  if (keys["a"] || keys["arrowleft"]) ix -= 1;
  if (keys["d"] || keys["arrowright"]) ix += 1;
  const dashing = keys["shift"] || state.dashTicks > 0;
  const spd = (0.165 + (profile.upgrades.fins - 1) * 0.028 + state.crew.mobility * .03) * (dashing ? 1.65 : 1.0);
  const mag = Math.hypot(ix, iz);
  if (mag > 0.04) {
    const scale = Math.min(1, mag);
    state.vx += ((ix / mag) * spd * scale - state.vx) * 0.28;
    state.vz += ((iz / mag) * spd * scale - state.vz) * 0.28;
    const targetYaw = Math.atan2(ix, iz);
    let diff = targetYaw - state.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    state.yaw += diff * 0.24;
  } else {
    state.vx *= 0.86; state.vz *= 0.86;
  }
  state.prevX = state.x; state.prevZ = state.z; state.prevYaw = state.yaw;
  state.x = Math.max(-18, Math.min(18, state.x + state.vx));
  state.z = Math.max(-16, Math.min(11, state.z + state.vz));

  // Oxygen drain + bubble vent refill!
  const drain = (1 / 30) * activeZone.oxygenDrain * (dashing ? 1.65 : 1.0) * (state.uvOn ? 1.15 : 1.0);
  state.o2 = Math.max(0, state.o2 - drain);
  if (state.o2 <= state.maxO2 * 0.22) {
    state.heartbeatCd -= 1;
    if (state.heartbeatCd <= 0) { state.heartbeatCd = 28; playHeartbeat(); }
  }
  if (state.o2 <= 0) { finishDive(false); return; }

  // Oxygen vents refill!
  for (const v of zoneScene.anim.vents) {
    if (Math.hypot(state.x - v.x, state.z - v.z) < 2.0 && state.tick % 18 === 0) {
      state.o2 = Math.min(state.maxO2, state.o2 + 12);
      playBubble();
      floatText(v.x, -0.5, v.z, "+12 O₂!", "#4ADE80");
    }
  }

  // Rising diver bubbles (Pooled Geometry!)
  if (state.tick % 6 === 0 && state.bubbles.length < 40) {
    const bm = new THREE.Mesh(SHARED_BUBBLE_GEO, SHARED_BUBBLE_MAT);
    bm.position.set(state.x, -0.8, state.z);
    fxGroup.add(bm);
    state.bubbles.push({ mesh: bm, y: -0.8, prevY: -0.8, ttl: 38 });
  }
  for (const b of state.bubbles) { b.prevY = b.y; b.ttl -= 1; b.y += 0.08; if (b.ttl <= 0) fxGroup.remove(b.mesh); }
  state.bubbles = state.bubbles.filter((b) => b.ttl > 0);

  // Loot pickup & Fish swimming
  for (const l of state.loots) {
    if (l.taken) continue;
    if (l.def.uvOnly) {
      const inBeam = state.uvOn && Math.hypot(l.x - state.x, l.z - state.z) < 9.5;
      l.mesh.visible = l.revealed || inBeam;
      if (inBeam) l.revealed = true;
    }
    if (l.isFish) {
      l.prevX = l.x; l.prevZ = l.z;
      l.x += l.vx; l.z += l.vz;
      if (Math.abs(l.x) > 15) l.vx = -l.vx;
      if (l.z > 6 || l.z < -13) l.vz = -l.vz;
      if (l.mesh.visible && Math.hypot(l.x - state.x, l.z - state.z) < 1.35) collectLootItem(l);
    } else {
      if (l.mesh.visible && Math.hypot(l.x - state.x, l.z - state.z) < 1.85) collectLootItem(l);
    }
  }

  // Harpoon Spears hitting Fish, Hazards, and Kraken Boss!
  for (const sp of state.spears) {
    sp.prevX = sp.x; sp.prevZ = sp.z;
    sp.ttl -= 1; sp.x += sp.vx; sp.z += sp.vz;
    for (const l of state.loots) {
      if (!l.taken && l.isFish && Math.hypot(l.x - sp.x, l.z - sp.z) < 1.2) {
        l.hp -= sp.dmg; sp.ttl = 0;
        if (l.hp <= 0) collectLootItem(l);
        break;
      }
    }
    for (const h of state.hazards) {
      if (sp.ttl > 0 && Math.hypot(h.x - sp.x, h.z - sp.z) < 1.35) {
        h.stun = 95; sp.ttl = 0; playZapHit();
        floatText(h.x, -0.3, h.z, "STUN!", "#7DD3FC");
      }
    }
    if (state.boss && !state.boss.dead && sp.ttl > 0 && Math.hypot(state.boss.x - sp.x, state.boss.z - sp.z) < 2.2) {
      state.boss.hp -= sp.dmg; state.boss.stun = 20; sp.ttl = 0; state.shake = 0.28; playZapHit();
      floatText(state.boss.x, 0.5, state.boss.z, `-${sp.dmg} HP!`, "#FEF08A");
      if (state.boss.hp <= 0) {
        state.boss.dead = true; entityGroup.remove(state.boss.mesh);
        state.safePocket.push({ name: "Mahkota Kraken", value: state.boss.reward });
        playLoot(); floatText(state.boss.x, 1.0, state.boss.z, `🏆 KRAKEN KALAH! +$${state.boss.reward}!`, "#4ADE80");
      }
    }
    if (sp.ttl <= 0) fxGroup.remove(sp.mesh);
  }
  state.spears = state.spears.filter((s) => s.ttl > 0);

  // Hazards Patrol & Collision
  for (const h of state.hazards) {
    if (h.stun > 0) { h.stun -= 1; h.mesh.rotation.z = Math.sin(state.tick) * 0.25; continue; }
    h.mesh.rotation.z = 0;
    const ang = state.tick * 0.025 + h.phase;
    h.x = h.cx + Math.cos(ang) * h.r;
    h.z = h.cz + Math.sin(ang) * h.r;
    h.mesh.position.set(h.x, -1.3 + Math.sin(state.tick * 0.1 + h.phase) * 0.3, h.z);
    h.mesh.rotation.y = Math.atan2(-Math.sin(ang), Math.cos(ang));
    if (state.hitCd <= 0 && Math.hypot(h.x - state.x, h.z - state.z) < 1.55) {
      state.hitCd = 45; state.o2 = Math.max(0, state.o2 - 12 + state.crew.defense); state.shake = 0.38; playZapHit();
      floatText(state.x, 0.2, state.z, "-12 O₂ TERSENGAT!", "#FCA5A5");
    }
  }

  // Boss Kraken movement
  if (state.boss && !state.boss.dead) {
    state.boss.x = Math.sin(state.tick * 0.02) * 7.5;
    state.boss.z = -9.5 + Math.cos(state.tick * 0.015) * 2.5;
    state.boss.mesh.position.set(state.boss.x, -0.8 + Math.sin(state.tick * 0.08) * 0.35, state.boss.z);
    state.boss.mesh.userData.tents?.forEach((tn, i) => { tn.rotation.x = Math.sin(state.tick * 0.12 + i) * 0.35; });
    if (state.hitCd <= 0 && Math.hypot(state.boss.x - state.x, state.boss.z - state.z) < 2.6) {
      state.hitCd = 55; state.o2 = Math.max(0, state.o2 - 18 + state.crew.defense); state.shake = 0.5; playZapHit();
      floatText(state.x, 0.3, state.z, "-18 O₂ TENTAKEL KRAKEN!", "#FCA5A5");
    }
  }

  // Sonar Rings
  for (const r of state.rings) { r.ttl -= 1; r.r += (r.maxR - r.r) * 0.16; r.mesh.scale.setScalar(r.r); r.mesh.material.opacity = r.ttl / 28; if (r.ttl <= 0) fxGroup.remove(r.mesh); }
  state.rings = state.rings.filter((r) => r.ttl > 0);

  if (state.tick % 4 === 0) updateHud();
}

// BOOT & 60 FPS RENDER LOOP
startDive("reef"); // Start immediately in sunlit coral reef so players see live 3D action right away!
window.__DIVE = { getState: () => state, startDive, triggerSonar, toggleUv, fireHarpoon, finishDive };

function lerpYaw(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

let acc = 0, last = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
  const TICK_DT = 1 / 30;
  while (acc >= TICK_DT) { if (!career.isOpen()) stepTick(); acc -= TICK_DT; }
  const alpha = Math.min(1, acc / TICK_DT);
  const tSec = now * 0.001;

  // True 60/120 FPS Interpolated Diver Position, Yaw & MotionBricks Banking!
  const rx = (state.prevX ?? state.x) + (state.x - (state.prevX ?? state.x)) * alpha;
  const rz = (state.prevZ ?? state.z) + (state.z - (state.prevZ ?? state.z)) * alpha;
  const ryaw = lerpYaw(state.prevYaw ?? state.yaw, state.yaw, alpha);
  const speedMag = Math.hypot(state.vx, state.vz);
  diver.position.set(rx, -1.2 + Math.sin(tSec * 3.2) * 0.12, rz);
  diver.rotation.y = ryaw;
  diver.userData.body.rotation.z = THREE.MathUtils.lerp(diver.userData.body.rotation.z, -state.vx * 1.4, 1 - Math.exp(-10 * dt));
  diver.userData.flippers.forEach((f, i) => {
    f.rotation.x = Math.sin(tSec * (7 + speedMag * 48) + i * Math.PI) * (0.24 + speedMag * 1.6);
  });

  // Interpolate Loot, Fish, Spears & Bubbles smoothly at 60/120 FPS!
  for (const l of state.loots) {
    if (l.taken) continue;
    if (l.isFish) {
      const lx = (l.prevX ?? l.x) + (l.x - (l.prevX ?? l.x)) * alpha;
      const lz = (l.prevZ ?? l.z) + (l.z - (l.prevZ ?? l.z)) * alpha;
      l.mesh.position.set(lx, -1.2 + Math.sin(tSec * 3.4 + l.id) * 0.24, lz);
      l.mesh.rotation.y = Math.atan2(l.vx, l.vz);
      if (l.mesh.userData.tail) l.mesh.userData.tail.rotation.y = Math.sin(tSec * 14 + l.id) * 0.45;
      if (l.mesh.userData.wings) {
        const flap = Math.sin(tSec * 6.5 + l.id) * 0.36;
        l.mesh.userData.wings[0].rotation.y = flap;
        l.mesh.userData.wings[1].rotation.y = -flap;
      }
    } else {
      l.mesh.rotation.y = tSec * 1.2 + l.id;
    }
  }
  for (const sp of state.spears) {
    sp.mesh.position.set(sp.prevX + (sp.x - sp.prevX) * alpha, -1.2, sp.prevZ + (sp.z - sp.prevZ) * alpha);
  }
  for (const b of state.bubbles) {
    b.mesh.position.y = b.prevY + (b.y - b.prevY) * alpha;
  }
  for (const h of state.hazards) {
    if (h.stun <= 0 && h.mesh.userData.tail) h.mesh.userData.tail.rotation.y = Math.sin(tSec * 11 + h.phase) * 0.42;
  }

  // Update GLSL Seabed Caustics, Swaying Kelp, Submersible Bell & Ambient 28-Fish School!
  if (zoneScene) {
    if (zoneScene.anim.seabedShader) zoneScene.anim.seabedShader.uniforms.uTime.value = tSec;
    if (zoneScene.anim.bell) zoneScene.anim.bell.position.y = -2.85 + Math.sin(tSec * 1.8) * 0.14;
    zoneScene.anim.kelps.forEach((k) => { k.mesh.rotation.z = Math.sin(tSec * 2.1 + k.phase) * 0.14; });
    if (zoneScene.anim.school) {
      const { mesh, dummy, count } = zoneScene.anim.school;
      const cx = Math.cos(tSec * 0.35) * 9.5, cz = Math.sin(tSec * 0.35) * 6.5 - 3.0;
      const heading = Math.atan2(-Math.sin(tSec * 0.35) * 9.5, Math.cos(tSec * 0.35) * 6.5);
      for (let i = 0; i < count; i++) {
        const row = Math.floor(i / 6), col = (i % 6) - 2.5;
        dummy.position.set(cx + col * 0.75 + Math.sin(tSec * 3 + i) * 0.18, -0.4 - (i % 3) * 0.45, cz - row * 0.85);
        dummy.rotation.set(0, heading + Math.sin(tSec * 8 + i) * 0.12, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  const isPort = window.innerWidth < window.innerHeight;
  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.1);
  const camLerp = 1 - Math.exp(-6.5 * dt);
  camera.position.lerp(new THREE.Vector3(rx * 0.65 + shakeX, isPort ? 14.5 : 10.5, rz + (isPort ? 15.8 : 12.2)), camLerp);
  camera.lookAt(rx * 0.85, -1.4, rz - 1.2);
  renderer.render(scene, camera);
}
window.addEventListener("resize", () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
requestAnimationFrame(animate);
