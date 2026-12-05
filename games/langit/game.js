import { arenas, botAction, GEAR, moveBudget, newMatch, playTurn, rigs, TURN_MS } from "./rules.mjs";
import { makeArena } from "./scene.js";
import { makeAudio } from "./audio.js";
import { PILOTS } from "./pilots.js";
import { itemIcon, mountCareer } from "/career/panel.mjs";
import { careers, itemBonus, itemCatalog, SLOTS } from "/career/progress.mjs";

const $ = id => document.getElementById(id);
const career = mountCareer("langit", document.querySelector(".top"));
const audio = makeAudio();
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const number = id => Number($(id).value);
const now = () => Date.now();
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const sessionKey = "cba-langit-room-v1";
const rankKeyName = "cba-langit-ranked-key-v1";
let legacyRankKey = "";
try { legacyRankKey = localStorage.getItem(rankKeyName) || ""; } catch {}
let account;
let rankProfile;
let rankWaiting = false;
let rankBusy = false;
let rankedMatch = false;
let rivalRatings;
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/langit/sw.js", { scope: "/langit/" }).catch(() => {});
let maxArena = 0;
try { maxArena = Math.floor(Math.max(0, Math.min(arenas.length - 1, Number(localStorage.getItem("langit-unlocked")) || 0))); } catch {}
let display;
try { display = makeArena($("arena")); } catch { $("event").textContent = "WebGL tidak tersedia. Panel pertandingan tetap dapat digunakan."; }
let mode = "idle";
let session;
let match;
let deadline = 0;
let opensAt = 0;
let epoch = 0;
let busy = false;
let polling = false;
let awarded = false;
let flight;
let charging;
let focusPilot = false;
const labels = [...$("pion-labels").children];
const portraitSheet = new Image();
portraitSheet.src = "./pilot-portraits.webp";
portraitSheet.decode().then(() => document.body.classList.add("portraits-loaded")).catch(() => {});
const extendedPortraits = new Image();
extendedPortraits.src = "./pilot-roster.webp";
extendedPortraits.decode().then(() => document.body.classList.add("extended-portraits-loaded")).catch(() => {});

function portrait(rig) {
  const pilot = PILOTS[rig];
  const icon = document.createElement("span");
  icon.className = "avatar";
  if (rig < 3) icon.style.setProperty("--portrait", `${rig * 50}%`);
  else {
    icon.classList.add("extended");
    icon.style.setProperty("--portrait", `${((rig - 3) % 4) * 100 / 3}%`);
    icon.style.setProperty("--portrait-row", rig >= 7 ? "100%" : "0%");
  }
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = pilot.initials;
  return icon;
}

function populateStages() {
  const selection = Math.min(maxArena, number("stage"));
  $("stage").replaceChildren(...arenas.map((arena, i) => {
    const option = new Option(`${i + 1}. ${arena.name}${i > maxArena ? " · terkunci untuk solo" : ""}`, i);
    return option;
  }));
  $("stage").value = selection;
}

for (const id of ["rig", "opponent"]) $(id).replaceChildren(...rigs.map((rig, i) => new Option(`${rig.name} · ${rig.job}`, i)));
$("opponent").value = "1";
populateStages();
const roster = PILOTS.map((pilot, i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "pilot-card";
  button.style.setProperty("--pilot", pilot.color);
  button.title = pilot.build;
  const name = document.createElement("strong");
  name.textContent = pilot.name;
  const role = document.createElement("span");
  role.textContent = rigs[i].job;
  button.append(portrait(i), name, role);
  button.onclick = () => { $("rig").value = i; rigInfo(); };
  return button;
});
$("roster").replaceChildren(...roster);
$("pilot-job").replaceChildren(...careers.langit.jobs.map(([name], index) => new Option(name, index)));
$("lock-pilot").onclick = async () => {
  if (!account || rankProfile) return;
  const button = $("lock-pilot");
  button.disabled = true;
  try {
    showRank(await rankApi("profile", { rig: number("rig"), job: number("pilot-job") }));
    $("status").textContent = "Pilot dan job tersimpan pada akun.";
  } catch (error) { $("status").textContent = error.message; }
  finally { button.disabled = false; }
};

function refreshIdentity() {
  const pilot = rankProfile?.rig ?? null;
  const job = rankProfile?.job ?? null;
  if (pilot !== null) $("rig").value = pilot;
  if (job !== null) $("pilot-job").value = job;
  $("rig").disabled = pilot !== null;
  $("pilot-job").disabled = job !== null;
  $("role-choice").hidden = !account;
  $("lock-pilot").hidden = pilot !== null && job !== null;
  $("player-account").textContent = account?.name || "Masuk / Daftar";
  $("login-callout").hidden = !!account;
  $("pilot-lock-note").textContent = pilot !== null ? "Pilot dan job terkunci pada akun." : account ? "Pilih pilot dan job untuk membuka duel." : "Trial gratis. Coba pilot mana saja melawan AI.";
  roster.forEach((button, i) => { button.disabled = pilot !== null && i !== pilot; });
  for (const id of ["local", "host", "ranked"]) $(id).disabled = !account || !rankProfile || rankWaiting;
  $("join-form").querySelector("button").disabled = !account || !rankProfile || rankWaiting;
  $("solo").disabled = $("start-demo").disabled = rankWaiting;
  rigInfo();
}

function rigInfo() {
  const index = number("rig");
  const rig = rigs[index];
  const pilot = PILOTS[index];
  roster.forEach((card, i) => card.setAttribute("aria-pressed", String(i === index)));
  $("pilot-feature").style.setProperty("--pilot", pilot.color);
  $("pilot-insignia").replaceChildren(portrait(index));
  $("pilot-title").textContent = `${pilot.name} · ${rig.name}`;
  $("rig-info").textContent = `${rig.hp} HP · Geser ${rig.move} m. ${pilot.build}.`;
  if (!match) previewArena();
}
$("rig").onchange = rigInfo;
$("opponent").onchange = $("stage").onchange = () => { if (!match) previewArena(); };
refreshIdentity();

function renderFighters(state) {
  $("fighters").replaceChildren(...state.players.map((player, i) => {
    const pilot = PILOTS[player.rig];
    const tile = document.createElement("div");
    tile.className = state.active === i && state.winner === null ? "fighter is-active" : "fighter";
    tile.style.setProperty("--pilot", pilot.color);
    const copy = document.createElement("div");
    copy.className = "fighter-copy";
    const text = document.createElement("strong");
    text.textContent = `${player.name} · ${player.hp} HP${player.shield ? " · perisai" : ""}`;
    const avatarName = document.createElement("small");
    avatarName.textContent = `${pilot.name} / ${rigs[player.rig].name}`;
    const meter = document.createElement("meter");
    meter.max = player.maxHp ?? rigs[player.rig].hp;
    meter.value = player.hp;
    meter.setAttribute("aria-label", `Daya pemain ${i + 1}`);
    copy.append(text, avatarName, meter);
    if (rivalRatings?.[i]) {
      const { mmr, winRate, power } = rivalRatings[i];
      const badge = document.createElement("small");
      badge.textContent = `${mmr} MMR · WR ${winRate}% · PWR ${power}`;
      badge.title = `Win rate ${winRate}% · Power ${power}`;
      copy.append(badge);
    }
    tile.append(portrait(player.rig), copy);
    labels[i].textContent = `${pilot.name} · ${player.hp} HP`;
    labels[i].style.setProperty("--pilot", pilot.color);
    return tile;
  }));
}

function canAct() {
  return match?.winner === null && !flight && !busy && now() >= opensAt && now() < deadline
    && (mode === "local" || match.active === (mode === "online" ? session.seat : 0));
}

function updateSliders() {
  $("angle-val").value = `${number("angle")}°`;
  $("power-val").value = `${number("power")}%`;
  $("move-val").value = `${number("move")} m`;
  $("power").style.setProperty("--shot-power", `${(number("power") - 15) / .85}%`);
}
["angle", "power", "move"].forEach(id => $(id).oninput = updateSliders);
function moveLimit() {
  const active = match.players[match.active];
  const limit = moveBudget(active, number("gear"));
  $("move").min = -limit;
  $("move").max = limit;
  updateSliders();
}
$("gear").onchange = moveLimit;

function renderGear(player) {
  const select = $("gear");
  select.replaceChildren(new Option("Tanpa item", -1), ...GEAR.map((item, i) => {
    const option = new Option(item.name, i);
    option.disabled = !player.items[i];
    return option;
  }));
  const shortcuts = [null, ...GEAR].map((item, index) => {
    const i = index - 1;
    const count = player.items[i] ?? 0;
    const button = document.createElement("button");
    button.type = "button";
    button.disabled = Boolean(item && !count);
    button.title = item ? `${item.name}: ${item.effect}` : "Tanpa item";
    button.setAttribute("aria-label", item ? `${item.name}, ${count} tersedia` : "Tanpa item");
    button.setAttribute("aria-pressed", String(!item));
    if (item) {
      const preview = document.createElement("span");
      preview.className = "tactic-icon";
      preview.style.setProperty("--item-col", `${i % 4 * 100 / 3}%`);
      preview.style.setProperty("--item-row", i < 4 ? "0%" : "100%");
      const quantity = document.createElement("small");
      quantity.textContent = count;
      button.append(preview, quantity);
    } else button.textContent = "Ø";
    button.onclick = () => {
      if (!canAct()) return;
      select.value = i;
      shortcuts.forEach((entry, k) => entry.setAttribute("aria-pressed", String(k === index)));
      $("gear-info").textContent = item ? `${item.name} · ${item.effect} · Jeda +${item.delay}` : "Tanpa item taktis";
      moveLimit();
    };
    return button;
  });
  $("gear-deck").replaceChildren(...shortcuts);
  $("gear-info").textContent = "Tanpa item taktis";
}

function chooseAmmo(index) {
  const option = $("ammo").options[index];
  if (!option || option.disabled || !canAct()) return;
  $("ammo").value = index;
  [...$("shot-buttons").children].forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
}

function result() {
  if (awarded || match.winner === null) return;
  awarded = true;
  const seat = mode === "online" ? session.seat : 0;
  const youWon = match.winner === seat;
  const player = match.players[seat];
  audio.finish(youWon);
  $("turn").textContent = match.winner === -1 ? "Seri" : `${match.players[match.winner].name} menang`;
  $("next").textContent = `Daya akhir ${match.players.map(p => p.hp).join(" – ")}`;
  $("lobby").open = true;
  if (mode === "solo" && youWon && maxArena === match.arena && maxArena < arenas.length - 1) {
    maxArena++;
    try { localStorage.setItem("langit-unlocked", String(maxArena)); } catch {}
    populateStages();
    $("stage").value = maxArena;
  }
  if (mode === "local") { $("status").textContent = "Duel lokal selesai. Pilih mode untuk tanding ulang."; return; }
  if (mode === "solo" && !account) { $("status").textContent = "Trial selesai. Masuk untuk duel dan MMR."; return; }
  if (rankedMatch) refreshRank().catch(() => {});
  if (mode === "online") {
    try {
      const awardKey = `cba-langit-award-${session.code}`;
      if (sessionStorage.getItem(awardKey)) return;
      sessionStorage.setItem(awardKey, "1");
    } catch {}
  }
  $("status").textContent = career.complete({ won: youWon, pvp: mode === "online", stage: match.arena + 1,
    score: player.damage, hits: player.hits, shots: player.shots, hp: player.hp });
}

function renderTurn() {
  if (!match) return;
  const { players, active } = match;
  $("location").textContent = arenas[match.arena].name;
  $("wind").textContent = match.wind ? String(Math.abs(match.wind)) : "Tenang";
  $("wind-arrow").textContent = match.wind ? (match.wind > 0 ? "➜" : "⬅") : "◆";
  $("wind").setAttribute("aria-label", match.wind ? `Angin ${Math.abs(match.wind)} ke ${match.wind > 0 ? "kanan" : "kiri"}` : "Angin tenang");
  renderFighters(match);
  if (match.winner !== null) { result(); return; }
  const player = players[active];
  $("turn").textContent = `Giliran ${match.turn + 1} · ${player.name}`;
  $("next").textContent = `Jeda ${players[0].readyAt} : ${players[1].readyAt} · Jurus ${player.charge}/3`;
  $("ammo").replaceChildren(...rigs[player.rig].shots.map((name, i) => {
    const option = new Option(name + (i === 2 && player.charge < 3 ? " · belum siap" : ""), i);
    option.disabled = i === 2 && player.charge < 3;
    return option;
  }));
  $("shot-buttons").replaceChildren(...rigs[player.rig].shots.map((name, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.disabled = $("ammo").options[i].disabled;
    button.setAttribute("aria-pressed", String(i === 0));
    const type = document.createElement("span");
    type.textContent = ["1 · Ringan", "2 · Berat", "3 · Jurus"][i];
    button.append(type, name);
    button.onclick = () => chooseAmmo(i);
    return button;
  }));
  renderGear(player);
  $("move").value = 0;
  moveLimit();
}

function present(incoming) {
  if (!incoming || (match && incoming.turn <= match.turn)) return;
  document.body.classList.add("match-view");
  const replay = match && incoming.turn > match.turn && incoming.last?.shots.length;
  match = incoming;
  if (replay && !reducedMotion.matches) {
    flight = { start: performance.now(), shots: incoming.last.shots, actor: incoming.last.actor };
    audio.fire();
    $("event").textContent = "";
  } else {
    display?.set(match);
    renderTurn();
    showImpact(incoming.last);
  }
}

function showImpact(last) {
  if (!last) return;
  const event = $("event");
  event.classList.toggle("has-impact", last.damage > 0);
  const action = last.passed ? "Giliran dilewati" : last.falls?.length ? "Pion terperosok!" : last.damage ? `−${last.damage} HP · KENA!` : "Proyektil meleset";
  const ricochet = last.shots.some(shot => shot.bounces > 0) ? "Pantulan" : "";
  const supplies = last.taken?.map(id => `+ ${GEAR[id].name}`) ?? [];
  event.textContent = [action, ricochet, ...supplies].filter(Boolean).join(" · ");
}

function start(modeName) {
  if (rankWaiting || (modeName !== "solo" && (!account || !rankProfile))) return;
  if (modeName === "solo" && number("stage") > maxArena) {
    $("status").textContent = "Menangkan arena sebelumnya untuk membuka arena solo ini.";
    return;
  }
  try { sessionStorage.removeItem(sessionKey); } catch {}
  reset(modeName);
  const name = account?.name || $("name").value.trim() || "Pilot Trial";
  const names = [name, modeName === "solo" ? "Pilot AI" : "Pemain 2"];
  const loadout = account ? [{ ...career.stats(), gear: career.gear() }] : [];
  present(newMatch(number("stage"), [number("rig"), number("opponent")], seed(), names, loadout));
  opensAt = now();
  deadline = opensAt + TURN_MS;
  $("lobby").open = false;
  $("arena").focus({ preventScroll: true });
  $("status").textContent = modeName === "solo" ? "Latihan melawan pilot AI" : "Duel lokal · serahkan perangkat saat berganti pemain";
}

function reset(nextMode) {
  mode = nextMode;
  epoch++;
  awarded = false;
  rankedMatch = false;
  rivalRatings = undefined;
  busy = false;
  charging = undefined;
  flight = match = session = undefined;
  $("event").textContent = "";
  $("status").textContent = "";
  $("next").textContent = "";
  $("turn").textContent = "Menunggu pertandingan";
  $("fighters").replaceChildren();
  labels.forEach(label => { label.textContent = ""; });
  document.body.classList.remove("match-view");
}

function localAction(action) {
  const updated = structuredClone(match);
  if (!playTurn(updated, updated.active, action)) return;
  opensAt = now() + (action.pass ? 250 : 1400);
  deadline = opensAt + TURN_MS;
  present(updated);
}

async function api(route, data, key) {
  const response = await fetch(`/api/langit/rooms${route}`, {
    method: data ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout(6000),
    headers: { ...(data ? { "Content-Type": "application/json" } : {}), ...(key ? { "X-Duel-Key": key } : {}) },
    body: data ? JSON.stringify(data) : undefined,
  });
  const json = await response.json();
  if (!response.ok) throw Object.assign(new Error(json.error || "Koneksi gagal"), { status: response.status });
  return json;
}

async function rankApi(operation, data) {
  const response = await fetch(`/api/langit/rank/${operation}`, {
    method: data ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout(6000),
    headers: { ...(operation === "profile" && data && legacyRankKey ? { "X-Rank-Key": legacyRankKey } : {}), ...(data ? { "Content-Type": "application/json" } : {}) },
    body: data ? JSON.stringify(data) : undefined,
  });
  const json = await response.json();
  if (!response.ok) throw new Error(json.error || "Server ranked tidak tersedia.");
  return json;
}

const rankItems = itemCatalog("langit");
function showRank(profile) {
  rankProfile = profile;
  if (legacyRankKey) {
    try { localStorage.removeItem(rankKeyName); } catch {}
    legacyRankKey = "";
  }
  career.lockIdentity(profile.rig, profile.job);
  refreshIdentity();
  $("rank-stats").textContent = `MMR ${profile.mmr.toLocaleString("id-ID")} · ${profile.winRate.toLocaleString("id-ID")}% menang (${profile.wins}/${profile.played}) · Power ${profile.stats.power} · Level ${profile.level}`;
  $("rank-gear").hidden = false;
  $("rank-gear").querySelector(".rank-equipment").replaceChildren(...SLOTS.map((slot, index) => {
    const label = document.createElement("label");
    label.textContent = slot;
    const list = document.createElement("select");
    list.replaceChildren(new Option("Kosong", ""), ...rankItems.filter(item => item.slot === index && profile.career.collection.includes(item.id))
      .map(item => new Option(item.name, item.id)));
    list.value = profile.career.gear[index] ?? "";
    const equipped = rankItems.find(item => item.id === list.value);
    if (equipped) {
      label.append(itemIcon(equipped));
      const detail = document.createElement("small");
      detail.textContent = itemBonus(equipped);
      label.append(detail);
    }
    list.onchange = async () => {
      list.disabled = true;
      try { showRank(await rankApi("equip", { slot: index, item: list.value || null })); }
      catch (error) { list.value = rankProfile.career.gear[index] ?? ""; $("status").textContent = error.message; }
      finally { list.disabled = false; }
    };
    label.append(list);
    return label;
  }));
}

async function refreshRank() {
  if (!account) return;
  const profile = await rankApi("profile");
  if (profile) showRank(profile);
  else if (legacyRankKey) {
    try { showRank(await rankApi("profile", {})); } catch { /* The former guest profile may belong to a retired server. */ }
  }
}

function showQueue(packet) {
  rankWaiting = packet.status === "waiting";
  $("rank-cancel").hidden = !rankWaiting;
  refreshIdentity();
  if (rankWaiting) $("status").textContent = `Mencari rival setara · ${packet.waited} dtk`;
  if (packet.status === "matched") {
    reset("online");
    session = packet.ticket;
    try { sessionStorage.setItem(sessionKey, JSON.stringify(session)); } catch {}
    $("status").textContent = "Rival ranked ditemukan.";
    poll();
  }
}

async function ranked(enter) {
  if (rankBusy || (!enter && !rankWaiting) || !account || !rankProfile) return;
  rankBusy = true;
  try {
    showQueue(await rankApi("queue", enter ? {} : undefined));
  } catch (error) { $("status").textContent = error.message; }
  finally { rankBusy = false; }
}

function sync(packet) {
  if (match && packet.match && packet.match.turn < match.turn) return;
  opensAt = now() + packet.opensAt - packet.serverTime;
  deadline = now() + packet.deadline - packet.serverTime;
  rankedMatch = Boolean(packet.ranked);
  rivalRatings = packet.ratings;
  if (packet.match && !match) {
    $("lobby").open = false;
    $("arena").focus({ preventScroll: true });
  }
  if (packet.match) present(packet.match);
}

async function online(code) {
  if (!account || !rankProfile || rankWaiting) return;
  reset("online");
  const round = epoch;
  try { sessionStorage.removeItem(sessionKey); } catch {}
  $("status").textContent = "Menghubungi server duel…";
  try {
    const data = await api(code ? `/${code}/join` : "", { name: $("name").value, rig: number("rig"), arena: number("stage") });
    if (epoch !== round) return;
    session = data;
    try { sessionStorage.setItem(sessionKey, JSON.stringify(session)); } catch {}
    $("code").value = data.code;
    $("status").textContent = `Kode ruang ${data.code} · kirim ke pemain kedua`;
    await poll();
  } catch (error) { if (epoch === round) $("status").textContent = error.message; }
}

async function poll() {
  if (!session || mode !== "online" || polling || busy || match?.winner != null) return;
  polling = true;
  const round = epoch;
  try {
    const packet = await api(`/${session.code}/state`, null, session.key);
    if (epoch === round) sync(packet);
  } catch (error) {
    if (epoch !== round) return;
    $("status").textContent = error.message;
    if (error.status === 404 || error.status === 403) {
      session = undefined;
      try { sessionStorage.removeItem(sessionKey); } catch {}
    }
  } finally { polling = false; }
}

async function submit(pass) {
  if (!canAct()) return;
  const action = pass ? { turn: match.turn, pass: true } : { turn: match.turn, ammo: number("ammo"), item: number("gear"),
    angle: number("angle"), power: number("power"), move: number("move") };
  if (mode !== "online") { localAction(action); return; }
  busy = true;
  const round = epoch;
  try {
    const packet = await api(`/${session.code}/shot`, action, session.key);
    if (epoch === round) sync(packet);
  } catch (error) { if (epoch === round) $("status").textContent = error.message; }
  finally { if (epoch === round) busy = false; }
}

$("fire").onclick = () => submit(false);
function startCharge() {
  if (!canAct()) return;
  charging = performance.now();
  $("power").value = 15;
  updateSliders();
}
function releaseCharge() {
  if (charging === undefined) return;
  charging = undefined;
  submit(false);
}
$("charge").onpointerdown = event => {
  if (event.button !== 0) return;
  event.currentTarget.setPointerCapture(event.pointerId);
  startCharge();
};
$("charge").onpointerup = releaseCharge;
$("charge").onpointercancel = () => { charging = undefined; };
$("charge").onkeydown = event => {
  if (event.code === "Space" || event.code === "Enter") { event.preventDefault(); if (!event.repeat) startCharge(); }
};
$("charge").onkeyup = event => {
  if (event.code === "Space" || event.code === "Enter") { event.preventDefault(); releaseCharge(); }
};
$("charge").onblur = () => { charging = undefined; };
function adjustControl(id, difference) {
  const input = $(id);
  input.value = Math.min(Number(input.max), Math.max(Number(input.min), Number(input.value) + difference));
  updateSliders();
}
window.addEventListener("keydown", event => {
  if (!canAct() || career.isOpen() || event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.("input, select, button, textarea, summary")) return;
  if (event.code === "Space") { event.preventDefault(); if (!event.repeat) startCharge(); }
  if (["ArrowUp", "ArrowDown"].includes(event.key)) { event.preventDefault(); adjustControl("angle", event.key === "ArrowUp" ? 1 : -1); }
  if (["ArrowLeft", "ArrowRight"].includes(event.key)) { event.preventDefault(); adjustControl("move", event.key === "ArrowLeft" ? -.5 : .5); }
  if (/^[1-3]$/.test(event.key)) chooseAmmo(Number(event.key) - 1);
});
window.addEventListener("keyup", event => { if (event.code === "Space" && charging !== undefined && !career.isOpen()) releaseCharge(); });
window.addEventListener("blur", () => { charging = undefined; });
$("pass").onclick = () => submit(true);
$("solo").onclick = () => start("solo");
$("start-demo").onclick = () => start("solo");
$("local").onclick = () => start("local");
$("host").onclick = () => online();
$("ranked").onclick = () => ranked(true);
$("rank-cancel").onclick = async () => {
  if (rankBusy) return;
  rankBusy = true;
  try {
    const packet = await rankApi("cancel", {});
    showQueue(packet);
    if (packet.status === "idle") $("status").textContent = "Antrean dibatalkan.";
  }
  catch (error) { $("status").textContent = error.message; }
  finally { rankBusy = false; }
};
$("focus-pion").onclick = () => {
  focusPilot = !focusPilot;
  $("focus-pion").setAttribute("aria-pressed", String(focusPilot));
  $("focus-pion").textContent = focusPilot ? "Lihat arena" : "Fokus pion";
};
$("join-form").onsubmit = event => { event.preventDefault(); online($("code").value.trim().toUpperCase()); };
$("sound").onclick = async ({ currentTarget }) => {
  currentTarget.disabled = true;
  try {
    const enabled = await audio.toggle();
    currentTarget.textContent = enabled ? "Suara aktif" : "Suara mati";
    currentTarget.setAttribute("aria-pressed", String(enabled));
  } finally {
    currentTarget.disabled = false;
  }
};
async function loadAccount() {
  const response = await fetch("/api/players/me", { cache: "no-store" });
  account = (await response.json()).player;
  refreshIdentity();
  if (!account) return;
  $("rank-stats").textContent = "Ranked · 1.000 MMR awal";
  await refreshRank();
  try {
    const remembered = JSON.parse(sessionStorage.getItem(sessionKey));
    if (remembered && /^[A-F0-9]{8}$/.test(remembered.code) && /^[a-f0-9]{48}$/.test(remembered.key)) {
      session = remembered;
      mode = "online";
      $("code").value = session.code;
      $("status").textContent = `Memulihkan ruang ${session.code}…`;
      poll();
    }
  } catch { /* A guest trial remains playable without storage. */ }
}

function previewArena() {
  const preview = newMatch(number("stage"), [number("rig"), number("opponent")], 164, undefined, [{ ...career.stats(), gear: career.gear() }]);
  preview.winner = -1;
  $("location").textContent = arenas[preview.arena].name;
  display?.set(preview);
  renderFighters(preview);
}
updateSliders();
loadAccount().catch(() => {});
setInterval(poll, 850);
setInterval(() => ranked(false), 1600);
function frame(time) {
  if (flight && time - flight.start >= 1180) {
    flight = undefined;
    display?.set(match);
    audio.impact(match.last.damage > 0);
    renderTurn();
    showImpact(match.last);
  }
  if (match?.winner === null && !flight && now() >= opensAt) {
    if (mode === "solo" && match.active === 1 && now() >= opensAt + 420) localAction(botAction(match));
    else if (mode !== "online" && now() >= deadline) localAction({ turn: match.turn, pass: true });
  }
  const ready = canAct();
  $("controls").disabled = !ready;
  if (!ready) charging = undefined;
  if (charging !== undefined) {
    const phase = Math.max(0, (time - charging) / 890) % 2;
    $("power").value = Math.round(15 + (phase <= 1 ? phase : 2 - phase) * 85);
    updateSliders();
  }
  $("clock").value = match?.winner === null ? `${Math.max(0, Math.ceil((deadline - Math.max(now(), opensAt)) / 1000))} dtk` : "";
  display?.aim(flight ? null : match, ready, number("angle"), number("move"), number("gear"), number("power"), number("ammo"));
  display?.frame(flight?.shots, flight ? Math.max(0, (time - flight.start) / 1180) : 1,
    focusPilot ? (match?.active ?? 0) : undefined, flight?.actor);
  labels.forEach((label, seat) => display?.labelPosition(seat, label));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
