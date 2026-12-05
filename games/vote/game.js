import * as THREE from "/vendor/three.module.min.js";
import { mountCareer } from "/career/panel.mjs";

const career = mountCareer("vote");
import { ADVISORS, BILLS, councilBooleans, TERMS as terms } from "./data.js";
import { buildHarborCity } from "./city3d.js";

if ("serviceWorker" in navigator) navigator.serviceWorker.register("/vote/sw.js", { scope: "/vote/" }).catch(() => {});
const $ = (id) => document.getElementById(id);

let ac = null, muted = false;
function playTone(freq, dur = 0.14, type = "triangle") {
  if (muted) return;
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume();
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch {}
}

// THREE.JS LIVING 3D HARBOR CITY
const canvas = $("cityViewport");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#68C8F6");
scene.fog = new THREE.Fog("#9ADCFB", 26, 66);
const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.5, 140);
let camBaseY = 11.4, camBaseZ = 21.5, camLookY = -0.8;
let userYaw = 0, userZoom = 1.0, deskCollapsed = false;
function updateResponsiveCamera() {
  const w = window.innerWidth, h = Math.max(1, window.innerHeight), aspect = w / h;
  camera.aspect = aspect;
  if (aspect < 0.85) {
    camera.fov = 48;
    camBaseY = deskCollapsed ? 13.5 : 16.2;
    camBaseZ = deskCollapsed ? 25.5 : 29.2;
    camLookY = deskCollapsed ? -0.4 : -3.5;
  } else {
    camera.fov = 35;
    camBaseY = deskCollapsed ? 10.6 : 11.4;
    camBaseZ = deskCollapsed ? 20.0 : 21.5;
    camLookY = deskCollapsed ? 0.2 : -0.9;
  }
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
updateResponsiveCamera();

const skyLight = new THREE.HemisphereLight("#FFF9E6", "#1D6FA3", 1.0);
scene.add(skyLight);
const sun = new THREE.DirectionalLight("#FFECC8", 1.95);
sun.position.set(15, 22, 13);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -17;
sun.shadow.camera.right = 17;
sun.shadow.camera.top = 13;
sun.shadow.camera.bottom = -13;
sun.shadow.camera.near = 4;
sun.shadow.camera.far = 55;
sun.shadow.bias = -0.0008;
scene.add(sun);

const city = buildHarborCity();
scene.add(city.root);
const fireworks = [];

function spawnFireworks() {
  const cols = ["#FACC15", "#4ADE80", "#38BDF8", "#F472B6"];
  for (let i = 0; i < 24; i++) {
    const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshBasicMaterial({ color: cols[i % 4] }));
    p.position.set((Math.random() - 0.5) * 14, 4.2, (Math.random() - 0.5) * 3);
    scene.add(p);
    fireworks.push({ mesh: p, vx: (Math.random() - 0.5) * 0.16, vy: 0.12 + Math.random() * 0.18, vz: (Math.random() - 0.5) * 0.12, ttl: 42 });
  }
}

let state = null;
function showWeather(storm) {
  scene.background.set(storm ? "#354c62" : "#7cd3f8");
  scene.fog.color.set(storm ? "#698c9e" : "#93ddfc");
  sun.color.set(storm ? "#b9cbea" : "#ffecc8");
  sun.intensity = storm ? 1.05 : 1.95;
  skyLight.intensity = storm ? .72 : 1;
}
let unlockedTerm = 0;
try { unlockedTerm = Math.floor(Math.max(0, Math.min(terms.length - 1, Number(localStorage.getItem("vote-unlocked-term")) || 0))); } catch {}
function resetGame(term = 0) {
  term = Math.min(unlockedTerm, Math.max(0, term));
  const [, kas, dermaga, pasar, bukit, swingScore] = terms[term];
  const crew = career.stats();
  state = {
    weekIdx: 0,
    term, kas: kas + crew.utility * 2, dermaga: clamp(dermaga + crew.defense), pasar: clamp(pasar + crew.defense),
    bukit: clamp(bukit + crew.defense), swingScore: clamp(swingScore + Math.floor((crew.hp + crew.attack) / 3)),
    flags: { waterTower: false, electricBus: false, clinicPlus: false, windTurbine: false },
    memories: [],
    log: ["Selamat datang, Wali Kota! Menangkan minimal 3 dari 5 Kursi Dewan di Sidang Pekan 5."],
    finished: false,
    outreachUsed: false,
    revision: 0,
  };
  city.refs.waterTower.visible = false;
  city.refs.buses[1].mesh.visible = false;
  city.refs.clinicPlus.visible = false;
  city.refs.turbines.forEach((t) => { t.group.visible = false; });
  showWeather(false);
  $("endModal").classList.remove("open");
  refreshTerms();
  renderUI();
}

function clamp(v) { return Math.max(0, Math.min(100, Math.round(v))); }
function calcSeats(snapshot = state) {
  let yes = 2; // Your base coalition seats (#1 & #2)
  const [s3, s4, s5] = councilBooleans(snapshot);
  if (s3) yes++;
  if (s4) yes++;
  if (s5) yes++;
  return { yes, seats: ["yes", "yes", s3 ? "yes" : "swing", s4 ? "yes" : "no", s5 ? "yes" : "no"] };
}

function projectPolicy(snapshot, opt) {
  return {
    kas: snapshot.kas - opt.cost,
    dermaga: clamp(snapshot.dermaga + (opt.effects.dermaga || 0)),
    pasar: clamp(snapshot.pasar + (opt.effects.pasar || 0)),
    bukit: clamp(snapshot.bukit + (opt.effects.bukit || 0)),
    swingScore: clamp(snapshot.swingScore + (opt.effects.swing || 0)),
  };
}

function chooseOption(opt) {
  if (state.finished) return;
  if (opt.cost > 0 && state.kas < opt.cost) return;
  Object.assign(state, projectPolicy(state, opt));
  state.memories.push(opt.memory);
  state.log.unshift(`Pekan ${state.weekIdx + 1}: ${opt.label} → ${opt.reply}`);

  // Visibly transform the 3D Harbor City in real time!
  if (opt.cityFlag === "waterTower") { state.flags.waterTower = true; city.refs.waterTower.visible = true; spawnFireworks(); }
  if (opt.cityFlag === "electricBus") { state.flags.electricBus = true; city.refs.buses[1].mesh.visible = true; spawnFireworks(); }
  if (opt.cityFlag === "clinicPlus") { state.flags.clinicPlus = true; city.refs.clinicPlus.visible = true; spawnFireworks(); }
  if (opt.cityFlag === "windTurbine") { state.flags.windTurbine = true; city.refs.turbines.forEach((t) => { t.group.visible = true; }); spawnFireworks(); }
  if (opt.cityFlag === "fireworks") spawnFireworks();

  playTone(opt.effects.swing >= 0 ? 587 : 260, 0.16);
  const bill = BILLS[state.weekIdx];
  if (bill.finalVote || state.weekIdx >= BILLS.length - 1) {
    state.finished = true;
    const { yes } = calcSeats();
    const avg = Math.round((state.dermaga + state.pasar + state.bukit) / 3);
    let ending = "Lengser Oleh Satu Suara";
    let desc = `Hasil Sidang Paripurna: ${yes}/5 Kursi. dr. Sinta belum yakin pada janji Anda. Coba penuhi kebutuhan Air & Klinik di putaran berikutnya!`;
    if (yes === 5) {
      ending = "🏆 Pemimpin Legendaris (5/5 Suara Mutlak!)";
      desc = `Luar biasa! Seluruh 5 kursi dewan bersatu mendukung Anda (Rata-rata dukungan ${avg}%). Kota Pelabuhan memasuki zaman keemasan!`;
      spawnFireworks(); playTone(880, 0.35);
    } else if (yes === 4) {
      ending = "🌟 Wali Kota Reformis (4/5 Kursi!)";
      desc = `Koalisi kuat terbangun (Rata-rata ${avg}%). Menara Air, Bus Listrik, dan Klinik menjadi warisan abadi Anda!`;
      spawnFireworks(); playTone(784, 0.3);
    } else if (yes === 3) {
      ending = "⚖️ Menang Dengan SATU SUARA! (3/5 — By One Vote!)";
      desc = `Dramatis! Kursi Penentu #3 (dr. Sinta) mengetok palu SETUJU di detik terakhir. Anda bertahan dan terpilih kembali dengan selisih tepat 1 suara!`;
      spawnFireworks(); playTone(659, 0.3);
    }
    const target = terms[state.term][6];
    const won = yes >= target;
    if (won) {
      unlockedTerm = Math.min(terms.length - 1, Math.max(unlockedTerm, state.term + 1));
      try { localStorage.setItem("vote-unlocked-term", String(unlockedTerm)); } catch {}
    }
    $("nextTermBtn").hidden = !(state.term < unlockedTerm);
    refreshTerms();
    $("endTitle").textContent = won ? ending : `Target ${target} kursi belum tercapai`;
    const projects = Object.values(state.flags).filter(Boolean).length;
    $("endDesc").textContent = desc + ` · Target ${target} kursi · ` + career.complete({ won, seats: yes,
      stage: state.term + 1, support: avg, lowSupport: Math.min(state.dermaga, state.pasar, state.bukit), cash: state.kas,
      projects, score: yes * 100 + avg + projects * 10 });
    $("endModal").classList.add("open");
  } else {
    state.weekIdx += 1;
    const nextBill = BILLS[state.weekIdx];
    showWeather(nextBill.storm);
  }
  renderUI();
}

function renderUI() {
  const bill = BILLS[Math.min(state.weekIdx, BILLS.length - 1)];
  const adv = ADVISORS[bill.advisor];
  const { yes, seats } = calcSeats();

  $("hudWeek").textContent = `Mandat ${state.term + 1} · Pekan ${bill.week}/5`;
  $("hudKas").textContent = `Kas $${state.kas}`;
  $("hudSeats").textContent = `Kursi ${yes}/5`;
  $("valDermaga").textContent = `${state.dermaga}%`; $("barDermaga").style.width = `${state.dermaga}%`;
  $("valPasar").textContent = `${state.pasar}%`;     $("barPasar").style.width = `${state.pasar}%`;
  $("valBukit").textContent = `${state.bukit}%`;     $("barBukit").style.width = `${state.bukit}%`;

  $("councilSeats").innerHTML = seats
    .map((st, i) => `<div class="seat-dot ${st}" title="Kursi #${i + 1}">${st === "yes" ? "✓" : st === "swing" ? "?" : "✕"}</div>`)
    .join("");

  $("newsEdition").textContent = `KORAN PELABUHAN • PEKAN ${bill.week} ${bill.storm ? "• ⚠️ SIAGA MONSUN" : ""}`;
  $("newsHeadline").textContent = `${terms[state.term][0]} · target ${terms[state.term][6]} kursi — ${bill.headline}`;
  $("advAvatar").innerHTML = adv.svg;
  $("advName").textContent = `${adv.name} — ${adv.role}`;
  // Choices-remembered flavor note!
  const memNote = state.memories.includes("air_dibangun") && bill.week === 3
    ? " (Saya ingat Anda menepati janji Menara Air di Pekan 1!)"
    : state.memories.includes("air_ditunda") && bill.week === 3
    ? " (Warga masih mengingat Anda menunda Air Bersih di Pekan 1...)"
    : "";
  $("advQuote").textContent = `"${bill.quote}${memNote}"`;

  $("choicesCol").innerHTML = bill.options
    .map((o, i) => {
      const cantAfford = o.cost > 0 && state.kas < o.cost;
      const badge = o.cost > 0 ? `-$${o.cost}` : `+$${Math.abs(o.cost)}`;
      const projectedSeats = calcSeats(projectPolicy(state, o)).yes;
      return `<button type="button" class="choice-btn" data-opt="${i}" ${cantAfford || state.finished ? "disabled" : ""}>
        <div><strong>${o.label}</strong><div style="font-size:.72rem;color:#CBD5E1;margin-top:2px">Dermaga ${o.effects.dermaga >= 0 ? "+" : ""}${o.effects.dermaga}% • Pasar ${o.effects.pasar >= 0 ? "+" : ""}${o.effects.pasar}% • Bukit ${o.effects.bukit >= 0 ? "+" : ""}${o.effects.bukit}%</div></div>
        <span class="choice-outcome"><span class="choice-cost ${o.cost <= 0 ? "gain" : ""}">${badge}</span><small>${projectedSeats}/5 kursi</small></span>
      </button>`;
    })
    .join("");

  $("choicesCol").querySelectorAll("[data-opt]").forEach((btn) => {
    btn.onclick = () => chooseOption(bill.options[Number(btn.getAttribute("data-opt"))]);
  });

  $("logBox").innerHTML = state.log.slice(0, 4).map((l) => `<div>• ${l}</div>`).join("");
  $("outreachBtn").disabled = state.finished || state.outreachUsed || state.kas < 18;
  $("outreachBtn").textContent = state.outreachUsed ? "Sudah diadakan" : "Adakan";
}

$("outreachBtn").onclick = () => {
  if (state.finished || state.outreachUsed || state.kas < 18) return;
  const select = $("outreachDistrict");
  const district = select.value;
  state.kas -= 18;
  state[district] = clamp(state[district] + 7);
  state.outreachUsed = true;
  state.log.unshift(`Pekan ${state.weekIdx + 1}: Temu warga di ${select.selectedOptions[0].textContent}.`);
  playTone(523);
  renderUI();
};

function setDeskCollapsed(v) {
  deskCollapsed = Boolean(v);
  $("mayorDesk").classList.toggle("collapsed", deskCollapsed);
  $("reopenDeskBtn").classList.toggle("show", deskCollapsed);
  $("toggleDeskBtn").textContent = deskCollapsed ? "📋 Meja" : "👁 Kota 3D";
  updateResponsiveCamera();
}
$("toggleDeskBtn").onclick = () => setDeskCollapsed(!deskCollapsed);
$("minDeskBtn").onclick = () => setDeskCollapsed(true);
$("reopenDeskBtn").onclick = () => setDeskCollapsed(false);

$("restartBtn").onclick = () => resetGame(state.term);
$("nextTermBtn").onclick = () => resetGame(state.term + 1);
const termSelect = $("termSelect");
function refreshTerms() {
  termSelect.replaceChildren(...terms.map(([name], i) => {
    const option = new Option(`${i + 1}. ${name}`, i);
    option.disabled = i > unlockedTerm;
    return option;
  }));
  termSelect.value = state.term;
}
termSelect.onchange = () => resetGame(Number(termSelect.value));
$("closeEndBtn").onclick = () => $("endModal").classList.remove("open");
$("endModal").addEventListener("click", (e) => { if (e.target === $("endModal")) $("endModal").classList.remove("open"); });
window.addEventListener("keydown", (e) => { if (e.key === "Escape") $("endModal").classList.remove("open"); });

// Touch & Mouse 3D City Orbit + Pinch/Wheel Zoom!
let dragX = null;
canvas.addEventListener("pointerdown", (ev) => { dragX = ev.clientX; });
window.addEventListener("pointermove", (ev) => {
  if (dragX === null) return;
  const dx = ev.clientX - dragX;
  dragX = ev.clientX;
  userYaw = Math.max(-0.55, Math.min(0.55, userYaw - dx * 0.0045));
});
window.addEventListener("pointerup", () => { dragX = null; });
window.addEventListener("pointercancel", () => { dragX = null; });
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  userZoom = Math.max(0.68, Math.min(1.22, userZoom + (e.deltaY > 0 ? 0.06 : -0.06)));
}, { passive: false });

$("soundBtn").onclick = () => { muted = !muted; $("soundBtn").textContent = muted ? "🔇" : "🔊"; };
$("saveBtn").onclick = async () => {
  $("syncBadge").textContent = "Menunggu sinkron";
  try {
    const res = await fetch("/me/saves/vote/slot-1/commit", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ base_revision: state.revision, operation_id: `vote-${Date.now()}`, schema_version: 2, payload: state }),
    });
    if (res.ok) { const j = await res.json(); state.revision = j.save.revision; $("syncBadge").textContent = "Tersimpan di akun"; }
    else $("syncBadge").textContent = "Tersimpan di perangkat";
  } catch { $("syncBadge").textContent = "Tersimpan di perangkat"; }
};

resetGame(unlockedTerm);
window.__VOTE = { getState: () => state, chooseOption, setDeskCollapsed };

let lastNow = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.1, (now - lastNow) / 1000); lastNow = now;
  const tSec = now * 0.001;

  if (city.refs.seaShader) city.refs.seaShader.uniforms.uTime.value = tSec;
  if (city.refs.craneArm) city.refs.craneArm.rotation.y = Math.sin(tSec * 0.7) * 0.55;
  if (city.refs.lighthouseBeam) city.refs.lighthouseBeam.rotation.y = tSec * 1.65;
  city.refs.clouds?.forEach((c) => { c.position.x += dt * 0.28; if (c.position.x > 22) c.position.x = -22; });
  city.refs.boats.forEach((b) => {
    b.mesh.position.y = -0.1 + Math.sin(tSec * 2.6 + b.phase) * 0.07;
    b.mesh.rotation.z = Math.sin(tSec * 2.0 + b.phase) * 0.04;
  });
  city.refs.turbines.forEach((t) => { if (t.group.visible) t.hub.rotation.z -= dt * 2.6; });
  city.refs.buses.forEach((b) => {
    if (!b.mesh.visible) return;
    b.mesh.position.x += b.dir * dt * 3.8;
    if (b.mesh.position.x > 10.6) b.dir = -1;
    if (b.mesh.position.x < -10.6) b.dir = 1;
  });
  for (let i = fireworks.length - 1; i >= 0; i--) {
    const f = fireworks[i]; f.ttl -= dt * 30; f.vy -= dt * 0.3;
    f.mesh.position.x += f.vx * dt * 30; f.mesh.position.y += f.vy * dt * 30; f.mesh.position.z += f.vz * dt * 30;
    if (f.ttl <= 0) { scene.remove(f.mesh); fireworks.splice(i, 1); }
  }
  const idleSway = Math.sin(tSec * 0.32) * 0.045;
  const ang = userYaw + idleSway;
  const dist = camBaseZ * userZoom;
  camera.position.set(Math.sin(ang) * dist, camBaseY * userZoom, Math.cos(ang) * dist);
  camera.lookAt(0, camLookY, -1.0);
  renderer.render(scene, camera);
}
window.addEventListener("resize", updateResponsiveCamera);
requestAnimationFrame(animate);
