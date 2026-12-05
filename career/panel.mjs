import { careerStats, careers, contractFor, dayNumber, itemBonus, itemCatalog, levelFloor, levelFor, LEVEL_CAP, readProfile, settle, SLOTS } from "./progress.mjs";

export function itemIcon(item) {
  const icon = document.createElement("span");
  const family = Number(item.id[0]);
  icon.className = "avatar-inventory-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.style.setProperty("--item-col", `${family % 4 * 100 / 3}%`);
  icon.style.setProperty("--item-row", family < 4 ? "0%" : "100%");
  return icon;
}

export function mountCareer(game, anchor = document.body) {
  const config = careers[game];
  const catalog = itemCatalog(game);
  const key = `cba_career_${game}`;
  let profile = readProfile();
  let saved = true;
  try { profile = readProfile(JSON.parse(localStorage.getItem(key))); } catch { saved = false; }
  let notice = "";
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = "/career/panel.css";
  if (!document.head.querySelector(`[href="${stylesheet.href}"], [href="/career/panel.css"]`)) document.head.append(stylesheet);

  const button = document.createElement("button");
  button.className = "career-toggle";
  button.type = "button";
  const panel = document.createElement("dialog");
  panel.className = "career-panel";
  panel.setAttribute("aria-label", "Karier");
  panel.innerHTML = `<form method="dialog"><button aria-label="Tutup karier">Tutup</button></form>
    <h2>Karier</h2><p data-summary></p><progress></progress><p data-notice role="status"></p>
    <label>Job aktif <select data-job></select></label> <button type="button" data-lock-job>Kunci job</button><p data-job-hint></p>
    <p data-stats></p><div data-loadout class="career-items"></div>
    <h3>Kontrak harian</h3><p data-contract></p><p data-record></p>
    <label>Kode skor teman <input data-rival autocomplete="off" maxlength="60"></label>
    <div class="career-actions"><button type="button" data-compare>Bandingkan</button><button type="button" data-share>Kode skor saya</button></div>
    <p data-comparison role="status"></p>
    <div class="career-collection-head"><h3 data-collection></h3><label>Lihat <select data-filter><option value="all">Semua item</option><option value="owned">Milik saya</option></select></label></div><div data-items class="career-items"></div>`;
  const find = selector => panel.querySelector(selector);
  const jobSelect = find("[data-job]");
  config.jobs.forEach(([name], index) => jobSelect.add(new Option(name, index)));

  function persist() {
    try { localStorage.setItem(key, JSON.stringify(profile)); saved = true; } catch { saved = false; }
  }

  function render() {
    const level = levelFor(profile.xp);
    const day = dayNumber();
    const worn = catalog.find(item => profile.gear.includes(item.id));
    const stats = careerStats(profile);
    const masteryXp = Math.max(0, profile.xp - levelFloor(LEVEL_CAP));
    const mastery = Math.floor(masteryXp / 800);
    button.textContent = mastery ? `Karier · ★${mastery}` : `Karier · Lv ${level}`;
    button.title = worn?.name || "Buka karier";
    find("[data-summary]").textContent = `Level ${level}/${LEVEL_CAP} · ${profile.xp.toLocaleString("id-ID")} XP · ${profile.wins}/${profile.runs} menang${level === LEVEL_CAP ? ` · ${mastery} bintang penguasaan` : ""}${worn ? ` · ${worn.name}` : ""}`;
    const bar = find("progress");
    bar.max = level === LEVEL_CAP ? 800 : levelFloor(level + 1) - levelFloor(level);
    bar.value = level === LEVEL_CAP ? masteryXp % 800 : profile.xp - levelFloor(level);
    bar.setAttribute("aria-label", level === LEVEL_CAP ? "XP menuju bintang penguasaan berikutnya" : "XP menuju level berikutnya");
    find("[data-notice]").textContent = [notice, saved ? "" : "Penyimpanan perangkat tidak tersedia."].filter(Boolean).join(" ");
    if (profile.job !== null) jobSelect.value = profile.job;
    const lockJob = find("[data-lock-job]");
    lockJob.hidden = profile.job !== null || game === "langit";
    find("form button").disabled = game !== "langit" && profile.job === null;
    jobSelect.disabled = profile.job !== null || game === "langit";
    find("[data-job-hint]").textContent = profile.job === null
      ? (game === "langit" ? "Pilih dan kunci job di ruang duel." : "Job yang dikunci berlaku permanen untuk karier ini.")
      : `${config.jobs[profile.job][1]} untuk bonus 25 XP. Job terkunci.`;
    find("[data-stats]").textContent = `Power ${stats.power} · Vitalitas +${stats.hp} · Serangan +${stats.attack} · Proteksi +${stats.defense} · Utilitas +${stats.utility}`;
    find("[data-loadout]").replaceChildren(...SLOTS.map((slot, index) => {
      const item = catalog.find(item => item.id === profile.gear[index]);
      const entry = document.createElement("button");
      entry.type = "button";
      entry.textContent = `${slot} · ${item?.name ?? "kosong"}`;
      entry.disabled = !item;
      entry.title = "Lepas perlengkapan";
      entry.onclick = () => { profile.gear[index] = null; persist(); render(); };
      return entry;
    }));
    const [contract] = contractFor(game, day);
    find("[data-contract]").textContent = `${contract} · ${profile.contractDay === day ? "Selesai" : "+90 XP sekali hari ini"}. Berganti pukul 07.00 WIB.`;
    find("[data-record]").textContent = `${config.metric} · Hari ini ${profile.recordDay === day ? profile.dailyBest : 0} · Rekor ${profile.best}`;
    find("[data-collection]").textContent = `Koleksi ${profile.collection.length}/${catalog.length}`;
    const visible = find("[data-filter]").value === "owned" ? catalog.filter(item => profile.collection.includes(item.id)) : catalog;
    find("[data-items]").classList.toggle("career-item-grid", game === "langit");
    find("[data-items]").replaceChildren(...visible.map(item => {
      const entry = document.createElement("button");
      entry.type = "button";
      entry.textContent = `${item.name}${profile.gear.includes(item.id) ? " ✓" : ""}`;
      entry.disabled = !profile.collection.includes(item.id);
      entry.dataset.tier = item.tier;
      entry.title = entry.disabled ? `Peluang drop mulai level ${item.unlock}` : `Pakai pada slot ${SLOTS[item.slot]}`;
      if (game === "langit") {
        entry.prepend(itemIcon(item));
        const bonus = document.createElement("small");
        bonus.textContent = entry.disabled ? `${itemBonus(item)} · Lv ${item.unlock}` : itemBonus(item);
        entry.append(bonus);
      }
      entry.setAttribute("aria-pressed", String(profile.gear.includes(item.id)));
      entry.onclick = () => { profile.gear[item.slot] = item.id; persist(); render(); };
      return entry;
    }));
  }

  find("[data-lock-job]").onclick = () => { if (profile.job === null) { profile.job = Number(jobSelect.value); persist(); render(); } };
  find("[data-filter]").onchange = render;
  button.onclick = () => { render(); panel.showModal(); };
  panel.addEventListener("cancel", event => { if (game !== "langit" && profile.job === null) event.preventDefault(); });
  panel.addEventListener("close", () => { if (game !== "langit" && profile.job === null) panel.showModal(); });
  find("[data-share]").onclick = () => {
    const day = dayNumber();
    const score = profile.recordDay === day ? profile.dailyBest : 0;
    const input = find("[data-rival]");
    input.value = `CBA-${game}-${day}-${score}-${levelFor(profile.xp)}-${profile.collection.length}`;
    input.select();
    find("[data-comparison]").textContent = "Bagikan kode untuk membandingkan skor, level, dan koleksi. Data berasal dari perangkat pemain.";
  };
  find("[data-compare]").onclick = () => {
    const day = dayNumber();
    const match = find("[data-rival]").value.trim().match(/^CBA-([a-z]+)-(\d{1,8})-(\d{1,9})-(\d{1,2})-(\d{1,2})$/);
    const output = find("[data-comparison]");
    if (!match || match[1] !== game || Number(match[2]) !== day || Number(match[4]) < 1 || Number(match[4]) > LEVEL_CAP || Number(match[5]) > catalog.length) {
      output.textContent = "Masukkan kode untuk game dan hari yang sama.";
      return;
    }
    const playerScore = profile.recordDay === day ? profile.dailyBest : 0;
    const rivalScore = Number(match[3]);
    const lead = playerScore === rivalScore ? "Seri" : playerScore > rivalScore ? "Anda unggul pada skor" : "Rival unggul pada skor";
    output.textContent = `${lead}. Anda ${playerScore} · Lv ${levelFor(profile.xp)} · ${profile.collection.length} item. Rival ${rivalScore} · Lv ${match[4]} · ${match[5]} item. Data perangkat.`;
  };
  anchor.append(button);
  document.body.append(panel);
  render();
  if (game !== "langit" && profile.job === null) queueMicrotask(() => panel.showModal());

  return {
    isOpen: () => panel.open,
    identity: () => ({ job: profile.job, pilot: profile.pilot }),
    gear: () => [...profile.gear],
    stats: () => careerStats(profile),
    lockIdentity(pilot, job) {
      profile.pilot ??= pilot;
      profile.job ??= job;
      persist();
      render();
    },
    complete(result) {
      try {
        const latest = JSON.parse(localStorage.getItem(key));
        if (latest?.version === 1 || latest?.version === 2) profile = readProfile(latest);
      } catch { /* Current in-memory progress is still usable. */ }
      const award = settle(game, profile, result, dayNumber());
      profile = award.profile;
      notice = `+${award.earned} XP · Lv ${award.level}${award.contract ? " · Kontrak tuntas" : ""}${award.drop ? ` · Drop: ${award.drop.name}` : ""}`;
      persist();
      render();
      return notice;
    },
  };
}
