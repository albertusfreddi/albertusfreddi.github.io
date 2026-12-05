import * as THREE from "/vendor/three.module.min.js";
import { mountCareer } from "/career/panel.mjs";

const career = mountCareer("ferry");
import { GALLEY_UPGRADES, INGREDIENTS, PASSENGERS, RECIPES, VOYAGES } from "./data.js";
import { buildFerryCabin, createPassengerMesh } from "./models.js";

if ("serviceWorker" in navigator) navigator.serviceWorker.register("/ferry/sw.js", { scope: "/ferry/" }).catch(() => {});
const $ = (id) => document.getElementById(id);

// Procedural Kitchen Audio (Sizzle, Bell Ding, Coin, Burn Alert!)
let ac = null, muted = false;
function playSfx(kind) {
  if (muted) return;
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume();
    const t = ac.currentTime;
    const o = ac.createOscillator(), g = ac.createGain();
    o.connect(g); g.connect(ac.destination);
    if (kind === "bell") {
      o.type = "sine"; o.frequency.setValueAtTime(1046, t); o.frequency.exponentialRampToValueAtTime(1568, t + 0.08);
      g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      o.start(t); o.stop(t + 0.36);
    } else if (kind === "drop") {
      o.type = "triangle"; o.frequency.setValueAtTime(380, t); o.frequency.exponentialRampToValueAtTime(620, t + 0.06);
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      o.start(t); o.stop(t + 0.08);
    } else if (kind === "cook") {
      o.type = "sawtooth"; o.frequency.setValueAtTime(180, t); o.frequency.linearRampToValueAtTime(340, t + 0.14);
      g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.start(t); o.stop(t + 0.17);
    } else if (kind === "bad") {
      o.type = "square"; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.22);
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      o.start(t); o.stop(t + 0.25);
    }
  } catch {}
}

const STORE_KEY = "cba_ferry_save_v2";
let profile = (() => {
  try { const r = localStorage.getItem(STORE_KEY); if (r) return JSON.parse(r); } catch {}
  return { tips: 120, unlockedVoyage: 1, upgrades: { stove: 1, nonstick: 1, violin: 1, plating: 1 }, revision: 0 };
})();
function saveProfile() { try { localStorage.setItem(STORE_KEY, JSON.stringify(profile)); } catch {} }

// THREE.JS RENDERER & CABIN SCENE
const canvas = $("viewport");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#0A1D3B");
scene.fog = new THREE.Fog("#0A1D3B", 16, 38);
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.2, 80);
function updateResponsiveCamera() {
  const w = window.innerWidth, h = Math.max(1, window.innerHeight), aspect = w / h;
  camera.aspect = aspect;
  if (aspect < 0.85) {
    camera.fov = 50;
    camera.position.set(0, 6.1, 10.6);
    camera.lookAt(0, 0.35, -1.1);
  } else {
    camera.fov = 40;
    camera.position.set(0, 5.1, 9.4);
    camera.lookAt(0, 0.65, -1.3);
  }
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
updateResponsiveCamera();

scene.add(new THREE.HemisphereLight("#FDE68A", "#1E3A5F", 0.95));
const keyLight = new THREE.DirectionalLight("#FFF5DC", 1.35);
keyLight.position.set(5, 13, 8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
scene.add(keyLight);

const cabin = buildFerryCabin();
scene.add(cabin.root);
const burnerLights = cabin.stoveRefs.map(({ group }) => {
  const glow = new THREE.PointLight("#ffab47", 0, 3.1);
  glow.position.set(0, .55, 0);
  group.add(glow);
  return glow;
});
const seatGroup = new THREE.Group();
scene.add(seatGroup);
const steamPuffs = [];

const SEAT_X = [-4.2, -1.4, 1.4, 4.2];
let state = {
  voyageNum: 1,
  active: true,
  served: 0,
  missed: 0,
  combo: 0,
  earnedThisNight: 0,
  activeStove: 0,
  stoves: [
    { ings: [], phase: "idle", prog: 0, burn: 0, dish: null },
    { ings: [], phase: "idle", prog: 0, burn: 0, dish: null },
  ],
  seats: [null, null, null, null],
  spawnTimer: 25,
  tick: 0,
  chefBounce: 0,
  nextId: 1,
};

function floatText(sx, sy, txt, col = "#FEF08A") {
  const el = document.createElement("div");
  el.className = "float-txt"; el.textContent = txt; el.style.left = sx + "px"; el.style.top = sy + "px"; el.style.color = col;
  $("fxLayer").appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function matchRecipe(ings) {
  if (ings.length !== 2) return null;
  const sorted = [...ings].sort().join("+");
  return RECIPES.find((r) => [...r.ings].sort().join("+") === sorted) || null;
}

function spawnPassengerInSeat(seatIdx) {
  const v = VOYAGES[state.voyageNum - 1];
  const pDef = PASSENGERS[Math.floor(Math.random() * PASSENGERS.length)];
  const menu = RECIPES.filter(recipe => (recipe.from ?? 1) <= v.num);
  const recipe = menu[Math.floor(Math.random() * menu.length)];
  const maxPat = Math.round((v.patienceSec + state.crew.hp * .4) * 30 * (1 + (profile.upgrades.violin - 1) * 0.2));
  const mesh = createPassengerMesh(pDef);
  mesh.position.set(SEAT_X[seatIdx], -0.25, -2.6);
  mesh.scale.setScalar(0.2);
  seatGroup.add(mesh);
  state.seats[seatIdx] = {
    id: state.nextId++,
    seatIdx,
    pDef,
    recipe,
    patience: maxPat,
    maxPat,
    spawnAnim: 1,
    mesh,
  };
  renderTickets();
}

function startVoyage(num) {
  if (!VOYAGES[num - 1] || num > profile.unlockedVoyage) return;
  state.voyageNum = num;
  state.crew = career.stats();
  state.active = true;
  state.served = 0; state.missed = 0; state.combo = 0; state.earnedThisNight = 0;
  state.bestCombo = 0;
  state.stoves.forEach((st) => { st.ings = []; st.phase = "idle"; st.prog = 0; st.burn = 0; st.dish = null; });
  state.seats.forEach((s, i) => { if (s) seatGroup.remove(s.mesh); state.seats[i] = null; });
  state.spawnTimer = 18;
  $("voyageOverlay").classList.remove("open");
  spawnPassengerInSeat(0);
  spawnPassengerInSeat(2);
  renderStoves();
  updateHud();
}

function addIngredient(ingId) {
  if (!state.active) return;
  let st = state.stoves[state.activeStove];
  if (st.phase !== "idle" || st.ings.length >= 2) {
    // Auto-switch to other idle stove if available!
    const other = 1 - state.activeStove;
    if (state.stoves[other].phase === "idle" && state.stoves[other].ings.length < 2) {
      state.activeStove = other;
      st = state.stoves[other];
    } else return;
  }
  st.ings.push(ingId);
  state.chefBounce = 1.0;
  playSfx("drop");
  if (st.ings.length === 2) {
    startCooking(state.activeStove);
  }
  renderStoves();
}

function startCooking(idx) {
  const st = state.stoves[idx];
  if (st.phase !== "idle" || st.ings.length < 2) return;
  const dish = matchRecipe(st.ings);
  if (!dish) {
    playSfx("bad");
    floatText(window.innerWidth * 0.5, window.innerHeight * 0.68, "Kombinasi bahan tidak cocok! Coba cek resep tamu.", "#FCA5A5");
    st.ings = [];
    renderStoves();
    return;
  }
  st.dish = dish;
  st.phase = "cooking";
  st.prog = 0;
  st.burn = 0;
  state.chefBounce = 1.0;
  playSfx("cook");
  renderStoves();
}

function trashStove(idx) {
  const st = state.stoves[idx];
  st.ings = []; st.phase = "idle"; st.prog = 0; st.burn = 0; st.dish = null;
  playSfx("bad");
  renderStoves();
}

function serveToSeat(seatIdx, specificStoveIdx = null) {
  const guest = state.seats[seatIdx];
  if (!guest) return;
  let stoveIdx = specificStoveIdx;
  if (stoveIdx === null) {
    stoveIdx = state.stoves.findIndex((s) => s.phase === "ready" && s.dish && s.dish.id === guest.recipe.id);
  }
  if (stoveIdx === -1) {
    const demand = state.seats.filter(seat => seat?.recipe.id === guest.recipe.id).length;
    const cooking = state.stoves.filter(stove => stove.phase === "cooking" && stove.dish?.id === guest.recipe.id).length;
    if (cooking >= demand) {
      floatText(window.innerWidth * 0.5, window.innerHeight * 0.42, `${guest.recipe.name} sedang dimasak`, "#fce5a0");
      return;
    }
    const freeIdx = state.stoves.findIndex((s) => s.phase === "idle" && s.ings.length === 0);
    if (freeIdx !== -1) {
      state.activeStove = freeIdx;
      state.stoves[freeIdx].ings = [...guest.recipe.ings];
      startCooking(freeIdx);
      floatText(window.innerWidth * 0.5, window.innerHeight * 0.44, `🔥 Memasak ${guest.recipe.name} di Tungku #${freeIdx + 1}!`, "#FEF08A");
      renderTickets();
      return;
    }
    floatText(window.innerWidth * 0.5, window.innerHeight * 0.42, `Tunggu ${guest.recipe.name} matang!`, "#FCA5A5");
    return;
  }
  const st = state.stoves[stoveIdx];
  if (st.phase !== "ready" || !st.dish || st.dish.id !== guest.recipe.id) {
    playSfx("bad");
    floatText(window.innerWidth * 0.5, window.innerHeight * 0.42, "Menu tidak sesuai pesanan tamu!", "#FCA5A5");
    return;
  }

  // SERVED! Combo Fever + Gold Tips!
  state.combo += 1;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  const mult = Math.min(4, 1 + Math.floor(state.combo / 2));
  const vipMult = guest.pDef.vip ? 2 : 1;
  const plateMult = 1 + (profile.upgrades.plating - 1) * 0.3 + state.crew.utility * .007;
  const tip = Math.round(guest.recipe.tip * mult * vipMult * plateMult);
  profile.tips += tip;
  state.earnedThisNight += tip;
  state.served += 1;
  state.chefBounce = 1.2;
  saveProfile();

  st.ings = []; st.phase = "idle"; st.prog = 0; st.burn = 0; st.dish = null;
  seatGroup.remove(guest.mesh);
  state.seats[seatIdx] = null;
  playSfx("bell");
  floatText(window.innerWidth * (0.2 + seatIdx * 0.2), window.innerHeight * 0.32, `+$${tip} ${mult >= 2 ? `🔥×${mult} FEVER!` : "♥"}`, "#4ADE80");

  const v = VOYAGES[state.voyageNum - 1];
  if (state.served >= v.targetServe) {
    state.active = false;
    profile.unlockedVoyage = Math.max(profile.unlockedVoyage, Math.min(VOYAGES.length, state.voyageNum + 1));
    saveProfile();
    $("voyageSummary").textContent = `🎉 Pelayaran ${v.num} Selesai! ${state.served} tamu terlayani • Total Tip Malam Ini: +$${state.earnedThisNight}`;
    $("voyageSummary").style.display = "block";
    $("voyageSummary").textContent += " · " + career.complete({ won: true, stage: v.num,
      score: Math.max(0, state.earnedThisNight - state.missed * 50), combo: state.bestCombo, missed: state.missed });
    renderVoyageOverlay();
    $("voyageOverlay").classList.add("open");
  }
  renderTickets();
  renderStoves();
  updateHud();
}

function renderIngredients() {
  $("ingGrid").innerHTML = INGREDIENTS.map(
    (ing) => `<button type="button" class="ing-btn" data-ing="${ing.id}">${ing.svg}<span>${ing.name}</span></button>`,
  ).join("");
  $("ingGrid").querySelectorAll("[data-ing]").forEach((b) => {
    b.onclick = () => addIngredient(b.getAttribute("data-ing"));
  });
}

function renderStoves() {
  state.stoves.forEach((st, idx) => {
    const card = $(`stoveCard${idx}`);
    card.classList.toggle("active-stove", state.activeStove === idx);
    const label = st.phase === "idle"
      ? (st.ings.length ? `Bahan: ${st.ings.map((i) => INGREDIENTS.find((x) => x.id === i).name).join(" + ")}` : "Kosong — pilih 2 bahan")
      : st.phase === "cooking" ? `🔥 Memasak ${st.dish.name}...`
      : st.phase === "ready" ? `✅ SIAP! ${st.dish.name} (Klik Tamu!)`
      : "💀 GOSONG! Buang dulu!";
    $(`stoveTxt${idx}`).textContent = label;
    const fill = $(`stoveFill${idx}`);
    fill.className = "stove-fill" + (st.phase === "ready" ? " done" : st.phase === "burned" ? " burn" : "");
    fill.style.width = st.phase === "cooking" ? `${Math.round(st.prog)}%` : st.phase === "ready" ? "100%" : st.phase === "burned" ? "100%" : `${st.ings.length * 40}%`;
    $(`serveBtn${idx}`).disabled = st.phase !== "ready";

    // Sync 3D stove flames & glowing soup!
    const sr = cabin.stoveRefs[idx];
    sr.flame.visible = st.phase === "cooking" || st.phase === "ready";
    sr.flame.material.color.set(st.phase === "ready" ? "#F97316" : "#38BDF8");
    sr.soup.visible = st.phase !== "idle";
    if (st.dish) sr.soup.material.color.set(st.phase === "burned" ? "#1E293B" : st.dish.color);
  });
}

function renderTickets() {
  const row = $("ticketRow");
  const focused = row.contains(document.activeElement) ? document.activeElement.dataset.seat : undefined;
  const occupied = state.seats.flatMap((guest, idx) => guest ? [{ guest, idx }] : []);
  const priority = occupied.reduce((first, entry) => !first || entry.guest.patience < first.guest.patience ? entry : first, null);
  row.innerHTML = occupied.map(({ guest: g, idx }) => {
    const pct = Math.max(0, Math.round((g.patience / g.maxPat) * 100));
    const hasMatch = state.stoves.some((s) => s.phase === "ready" && s.dish && s.dish.id === g.recipe.id);
    const ingNames = g.recipe.ings.map((i) => INGREDIENTS.find((x) => x.id === i).name).join(" + ");
    const urgent = priority?.idx === idx && pct <= 55;
    const cooking = state.stoves.some(s => s.phase === "cooking" && s.dish?.id === g.recipe.id);
    const action = hasMatch ? "Sajikan" : cooking ? "Sedang dimasak" : "Masak pesanan";
    return `<button type="button" class="ticket ${g.pDef.vip ? "vip" : ""} ${hasMatch ? "ready-match" : ""} ${urgent ? "urgent" : ""}" data-seat="${idx}">
      <span class="t-hdr"><span>${g.pDef.vip ? "★ VIP " : ""}${g.pDef.name}</span><span>${Math.ceil(g.patience / 30)}d</span></span>
      <span class="t-dish">${g.recipe.name}</span>
      <span class="t-ings">Bahan: ${ingNames}</span>
      <span class="t-bar" aria-hidden="true"><span class="t-fill ${pct < 30 ? "crit" : pct < 55 ? "warn" : ""}" style="width:${pct}%"></span></span>
      <span class="t-action">${urgent ? "Prioritas · " : ""}${action}</span>
    </button>`;
  }).join("");
  row.querySelectorAll("[data-seat]").forEach((el) => {
    el.onclick = () => serveToSeat(Number(el.getAttribute("data-seat")));
  });
  if (focused !== undefined) row.querySelector(`[data-seat="${focused}"]`)?.focus({ preventScroll: true });
}

function renderVoyageOverlay() {
  $("voyTips").textContent = `$${profile.tips}`;
  $("voyageList").innerHTML = VOYAGES.map((v) => {
    const unlocked = v.num <= profile.unlockedVoyage;
    return `<div class="v-item">
      <div><strong style="color:#FEF08A">Malam ${v.num}: ${v.name}</strong><div style="font-size:.73rem;color:#CBD5E1">${v.desc} (Target ${v.targetServe} tamu)</div></div>
      <button class="btn serve" style="flex:none;padding:0 14px" data-voy="${v.num}" ${unlocked ? "" : "disabled"}>${unlocked ? "Berlayar ▶" : "🔒"}</button>
    </div>`;
  }).join("");
  $("voyageList").querySelectorAll("[data-voy]").forEach((b) => { b.onclick = () => startVoyage(Number(b.getAttribute("data-voy"))); });

  $("galleyUpgrades").innerHTML = GALLEY_UPGRADES.map((u) => {
    const lv = profile.upgrades[u.id] || 1;
    const cost = Math.round(u.baseCost * Math.pow(1.6, lv - 1));
    return `<div class="v-item">
      <div><strong style="color:#7DD3FC">${u.name} (Lv ${lv}/${u.maxLv})</strong><div style="font-size:.73rem;color:#CBD5E1">${u.desc}</div></div>
      <button class="btn" style="flex:none;padding:0 12px" data-gupg="${u.id}" ${lv >= u.maxLv || profile.tips < cost ? "disabled" : ""}>${lv >= u.maxLv ? "MAX" : `$${cost}`}</button>
    </div>`;
  }).join("");
  $("galleyUpgrades").querySelectorAll("[data-gupg]").forEach((b) => {
    b.onclick = () => {
      const u = GALLEY_UPGRADES.find((x) => x.id === b.getAttribute("data-gupg"));
      const lv = profile.upgrades[u.id] || 1;
      const cost = Math.round(u.baseCost * Math.pow(1.6, lv - 1));
      if (lv >= u.maxLv || profile.tips < cost) return;
      profile.tips -= cost; profile.upgrades[u.id] = lv + 1;
      saveProfile(); playSfx("bell"); renderVoyageOverlay();
    };
  });
}

function updateHud() {
  const v = VOYAGES[state.voyageNum - 1];
  $("hudTips").textContent = `$${profile.tips}`;
  $("hudServed").textContent = `${state.served}/${v.targetServe} Tamu`;
  $("hudVoyageBtn").textContent = window.innerWidth <= 640 ? `⛴ M${v.num}` : `⛴ Malam ${v.num}: ${v.name}`;
  const mult = Math.min(4, 1 + Math.floor(state.combo / 2));
  $("hudCombo").textContent = state.combo >= 2 ? `🔥 Combo ×${mult}` : `Rantai ${state.combo}`;
}

[0, 1].forEach((idx) => {
  $(`stoveCard${idx}`).onclick = () => { state.activeStove = idx; renderStoves(); };
  $(`serveBtn${idx}`).onclick = (e) => {
    e.stopPropagation();
    const st = state.stoves[idx];
    if (st.phase !== "ready" || !st.dish) return;
    const seatIdx = state.seats.reduce((first, guest, i) =>
      guest?.recipe.id === st.dish.id && (first < 0 || guest.patience < state.seats[first].patience) ? i : first, -1);
    if (seatIdx !== -1) serveToSeat(seatIdx, idx);
    else floatText(window.innerWidth * 0.5, window.innerHeight * 0.5, "Belum ada tamu memesan menu ini!", "#FCA5A5");
  };
  $(`trashBtn${idx}`).onclick = (e) => { e.stopPropagation(); trashStove(idx); };
});

function closeVoyageModal() {
  $("voyageOverlay").classList.remove("open");
  if (!state.active) startVoyage(Math.min(VOYAGES.length, profile.unlockedVoyage || state.voyageNum || 1));
}
$("hudVoyageBtn").onclick = () => { $("voyageSummary").style.display = "none"; renderVoyageOverlay(); $("voyageOverlay").classList.add("open"); };
$("closeVoyBtn").onclick = closeVoyageModal;
$("voyageOverlay").addEventListener("click", (e) => { if (e.target === $("voyageOverlay")) closeVoyageModal(); });
window.addEventListener("keydown", (e) => { if (e.key === "Escape" && $("voyageOverlay").classList.contains("open")) closeVoyageModal(); });
$("soundBtn").onclick = () => { muted = !muted; $("soundBtn").textContent = muted ? "🔇" : "🔊"; };
$("saveBtn").onclick = async () => {
  $("syncBadge").textContent = "Menunggu sinkron";
  try {
    const res = await fetch("/me/saves/ferry/slot-1/commit", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ base_revision: profile.revision, operation_id: `ferry-${Date.now()}`, schema_version: 2, payload: profile }),
    });
    if (res.ok) { const j = await res.json(); profile.revision = j.save.revision; saveProfile(); $("syncBadge").textContent = "Tersimpan di akun"; }
    else $("syncBadge").textContent = "Tersimpan di perangkat";
  } catch { $("syncBadge").textContent = "Tersimpan di perangkat"; }
};

function stepTick() {
  if (!state.active) return;
  state.tick += 1;
  const v = VOYAGES[state.voyageNum - 1];

  // Spawn hungry travelers into empty seats
  state.spawnTimer -= 1;
  if (state.spawnTimer <= 0) {
    const empty = state.seats.findIndex((s) => s === null);
    if (empty !== -1) { spawnPassengerInSeat(empty); state.spawnTimer = v.spawnIv; }
    else state.spawnTimer = 45;
  }

  // Update passengers patience
  let dirtyTickets = false;
  state.seats.forEach((g, i) => {
    if (!g) return;
    if (g.spawnAnim > 0) { g.spawnAnim = Math.max(0, g.spawnAnim - 0.12); g.mesh.scale.setScalar(0.2 + (1 - g.spawnAnim) * 0.8); }
    g.patience -= 1;
    if (g.patience <= 0) {
      seatGroup.remove(g.mesh); state.seats[i] = null; state.missed += 1; state.combo = 0; playSfx("bad");
      floatText(window.innerWidth * (0.2 + i * 0.2), window.innerHeight * 0.34, "Tamu pergi!", "#FCA5A5");
      dirtyTickets = true;
    }
  });

  // Update 2 stoves (Cooking + Anti-Burn grace window!)
  const cookRate = 1.45 * (1 + (profile.upgrades.stove - 1) * 0.22 + state.crew.attack * .025);
  const burnLimit = 290 * (1 + (profile.upgrades.nonstick - 1) * 0.45) + state.crew.defense * 16;
  let dirtyStoves = false;
  state.stoves.forEach((st, idx) => {
    if (st.phase === "cooking") {
      st.prog = Math.min(100, st.prog + cookRate);
      if (state.tick % 9 === 0) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), new THREE.MeshBasicMaterial({ color: "#FFFBEB", transparent: true, opacity: 0.6 }));
        puff.position.set(idx === 0 ? -2.6 : 2.6, 1.1, 2.6); scene.add(puff); steamPuffs.push({ mesh: puff, ttl: 26 });
      }
      if (st.prog >= 100) { st.phase = "ready"; playSfx("bell"); dirtyTickets = true; }
      dirtyStoves = true;
    } else if (st.phase === "ready") {
      st.burn += 1;
      if (st.burn >= burnLimit) { st.phase = "burned"; playSfx("bad"); dirtyStoves = true; dirtyTickets = true; }
    }
  });

  for (const p of steamPuffs) { p.ttl -= 1; p.mesh.position.y += 0.05; p.mesh.scale.setScalar(1 + (26 - p.ttl) * 0.03); p.mesh.material.opacity = p.ttl / 36; if (p.ttl <= 0) scene.remove(p.mesh); }
  while (steamPuffs.length && steamPuffs[0].ttl <= 0) steamPuffs.shift();

  if (dirtyStoves || state.tick % 6 === 0) renderStoves();
  if (dirtyTickets || state.tick % 12 === 0) { renderTickets(); updateHud(); }
}

renderIngredients();
startVoyage(1);
window.__FERRY = { getState: () => state, addIngredient, serveToSeat, startVoyage };

let acc = 0, last = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
  while (acc >= 1 / 30) { if (!career.isOpen()) stepTick(); acc -= 1 / 30; }

  const tSec = now * 0.001;
  const v = VOYAGES[state.voyageNum - 1];
  const sway = Math.sin(tSec * 1.4) * v.sway;
  cabin.root.rotation.z = sway;
  if (cabin.anim.seaShader) cabin.anim.seaShader.uniforms.uTime.value = tSec;
  if (cabin.anim.beaconRot) cabin.anim.beaconRot.rotation.y = tSec * 1.6;
  cabin.anim.island.position.x -= dt * 0.35; if (cabin.anim.island.position.x < -16) cabin.anim.island.position.x = 16;
  cabin.anim.lanterns.forEach((l) => { l.mesh.rotation.z = Math.sin(tSec * 2.0 + l.phase) * 0.14; });

  // MotionBricks Smooth Chef Glide between Stoves + Stirring Spatula Kinematics!
  const targetChefX = state.activeStove === 0 ? -1.85 : 1.85;
  cabin.chef.position.x = THREE.MathUtils.lerp(cabin.chef.position.x, targetChefX, 1 - Math.exp(-8 * dt));
  if (state.chefBounce > 0) state.chefBounce = Math.max(0, state.chefBounce - dt * 2.5);
  cabin.chef.position.y = -0.35 + Math.sin(state.chefBounce * Math.PI) * 0.25 + Math.sin(tSec * 4) * 0.04;
  const isCooking = state.stoves.some((s) => s.phase === "cooking");
  if (cabin.chef.userData.rightArm) {
    cabin.chef.userData.rightArm.rotation.y = isCooking ? Math.sin(tSec * 12) * 0.45 : Math.sin(tSec * 2) * 0.08;
    cabin.chef.userData.rightArm.rotation.x = isCooking ? Math.cos(tSec * 12) * 0.25 : 0;
  }
  cabin.stoveRefs.forEach((sr, idx) => {
    const phase = state.stoves[idx].phase;
    if (sr.soup.visible) sr.soup.rotation.y = tSec * (phase === "cooking" ? 2.8 : 0.6);
    const glow = burnerLights[idx];
    const heat = phase === "cooking" ? 1.65 : phase === "ready" ? .45 : 0;
    glow.intensity = THREE.MathUtils.lerp(glow.intensity, heat, 1 - Math.exp(-7 * dt));
  });
  state.seats.forEach((g, i) => { if (g) g.mesh.position.y = -0.25 + Math.sin(tSec * 4.2 + i * 1.4) * 0.05; });

  renderer.render(scene, camera);
}
window.addEventListener("resize", updateResponsiveCamera);
requestAnimationFrame(animate);
