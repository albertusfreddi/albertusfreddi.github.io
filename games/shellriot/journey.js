// ============================================================================
// CANDY CRUSH-STYLE 1,000-MAP WORLD JOURNEY & LIVE PvP BATTLE LOBBY OVERLAY
// 100 Chapters × 10 Stages = 1,000 Unique Playable 3D Maps across 10 Biomes
// ============================================================================
import {
  BIOME_THEMES,
  STAGES_PER_CHAPTER,
  TOTAL_CHAPTERS,
  TOTAL_STAGES,
  getChapterStages,
  getMapById,
  parseStageNumber,
  renderMiniMapSvg,
  stageNumToId,
} from "./data.js";

const STORAGE_KEY = "cba_shellriot_journey_v3";
const LEGACY_KEY = "cba_shellriot_journey_v2";

export function loadJourneyProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        unlockedStage: Math.max(1, Math.min(TOTAL_STAGES, Number(parsed.unlockedStage) || 1)),
        unlockAll: Boolean(parsed.unlockAll),
        stars: parsed.stars || {},
        pvpWins: Number(parsed.pvpWins) || 0,
      };
    }
  } catch {}
  return { unlockedStage: 1, unlockAll: false, stars: {}, pvpWins: 0 };
}

export function saveJourneyProgress(prog) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
  } catch {}
}

export function recordStageWin(mapId, livesRemaining) {
  const prog = loadJourneyProgress();
  const mapDef = getMapById(mapId);
  if (!mapDef) return { prog, stars: 1 };
  const stars = livesRemaining >= 130 ? 3 : livesRemaining >= 80 ? 2 : 1;
  prog.stars[mapDef.id] = Math.max(prog.stars[mapDef.id] || 0, stars);
  prog.unlockedStage = Math.max(prog.unlockedStage, Math.min(TOTAL_STAGES, mapDef.stageNum + 1));
  saveJourneyProgress(prog);
  return { prog, stars };
}

// 10-node winding Candy Crush S-Curve coordinates (percentages inside chapter canvas)
const CHAPTER_NODE_POS = [
  { x: 11, y: 27 }, { x: 30, y: 19 }, { x: 50, y: 29 }, { x: 70, y: 19 }, { x: 89, y: 28 },
  { x: 89, y: 74 }, { x: 70, y: 82 }, { x: 50, y: 72 }, { x: 30, y: 82 }, { x: 11, y: 73 },
];

export function initJourneyUI({ onStartCampaignStage, onStartPvpBot, onStartPvpRoom }) {
  const overlay = document.getElementById("journeyOverlay");
  const nodesWrap = document.getElementById("journeyNodes");
  const roadSvg = document.getElementById("journeyRoadSvg");
  const journeyCanvas = document.getElementById("journeyCanvas");
  const chapterLabel = document.getElementById("chapterLabel");
  const chapterPrevBtn = document.getElementById("chapterPrevBtn");
  const chapterNextBtn = document.getElementById("chapterNextBtn");
  const jumpStageInput = document.getElementById("jumpStageInput");
  const jumpStageBtn = document.getElementById("jumpStageBtn");
  const biomeFilterBar = document.getElementById("biomeFilterBar");

  const cardTitle = document.getElementById("stageCardTitle");
  const cardSub = document.getElementById("stageCardSub");
  const cardMiniMap = document.getElementById("stageMiniMap");
  const cardMonsters = document.getElementById("stageCardMonsters");
  const cardMini = document.getElementById("stageCardMini");
  const cardBoss = document.getElementById("stageCardBoss");
  const cardStars = document.getElementById("stageCardStars");
  const playStageBtn = document.getElementById("playStageBtn");
  const unlockAllBtn = document.getElementById("unlockAllBtn");

  // PvP Lobby elements
  const tabJourney = document.getElementById("tabJourney");
  const tabPvp = document.getElementById("tabPvp");
  const journeyView = document.getElementById("journeyView");
  const pvpView = document.getElementById("pvpView");
  const pvpNameInput = document.getElementById("pvpNameInput");
  const pvpStageInput = document.getElementById("pvpStageInput");
  const pvpRandomMapBtn = document.getElementById("pvpRandomMapBtn");
  const pvpMapPreview = document.getElementById("pvpMapPreview");
  const pvpCodeInput = document.getElementById("pvpCodeInput");
  const pvpStatusBox = document.getElementById("pvpStatusBox");
  const pvpOpenRooms = document.getElementById("pvpOpenRooms");

  let selectedStageNum = 1;
  let activeChapter = 1;
  let waitingPollTimer = null;
  let quickTicket = null;
  let quickGeneration = 0;
  const quickButton = document.getElementById("quickPvpBtn");
  const quickRequest = data => fetch("/pvp/quick", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });

  function stopWaitingPoll() {
    quickGeneration++;
    if (quickTicket) {
      quickRequest({ cancel: true, code: quickTicket.code, playerId: quickTicket.playerId }).catch(() => {});
      quickTicket = null;
    }
    quickButton.textContent = "Cari lawan otomatis";
    if (waitingPollTimer) {
      clearInterval(waitingPollTimer);
      waitingPollTimer = null;
    }
  }

  quickButton.onclick = async () => {
    if (quickTicket) { stopWaitingPoll(); pvpStatusBox.textContent = "Pencarian dibatalkan."; return; }
    stopWaitingPoll();
    const generation = quickGeneration;
    const myName = pvpNameInput.value || "Komandan";
    pvpStatusBox.textContent = "Mencari komandan lain…";
    quickButton.disabled = true;
    const launch = ticket => {
      quickTicket = null;
      stopWaitingPoll();
      hide();
      onStartPvpRoom({ ...ticket, myName });
    };
    try {
      const response = await quickRequest({ name: myName });
      const ticket = await response.json();
      if (!response.ok) throw new Error(ticket.error);
      if (generation !== quickGeneration) {
        if (ticket.status === "waiting") await quickRequest({ cancel: true, code: ticket.code, playerId: ticket.playerId });
        return;
      }
      if (ticket.status === "playing") { launch(ticket); return; }
      quickTicket = ticket;
      quickButton.textContent = "Batal cari lawan";
      waitingPollTimer = setInterval(async () => {
        try {
          const state = await fetch(`/pvp/rooms/${ticket.code}/state?playerId=${ticket.playerId}`).then(r => r.json());
          if (generation === quickGeneration && state.status === "playing") launch(ticket);
        } catch {}
      }, 1000);
    } catch { if (generation === quickGeneration) pvpStatusBox.textContent = "Antrean PvP tidak tersedia."; }
    finally { quickButton.disabled = false; }
  };

  function updatePvpMapPreview() {
    const n = parseStageNumber(Number(pvpStageInput.value) || 1);
    const m = getMapById(n);
    pvpMapPreview.textContent = `Map #${m.stageNum}/1000 — ${m.name} (${m.difficulty})`;
  }

  // Render 10 Biome quick-jump chips (each jumps to the chapter showcasing that biome!)
  function renderBiomeBar() {
    biomeFilterBar.innerHTML = BIOME_THEMES.map((b, idx) => {
      const targetStage = idx < 10 ? idx + 1 : idx * 10 + 1;
      const isCur = getMapById(selectedStageNum).theme === b.theme;
      return `<button type="button" class="biome-chip ${isCur ? "active" : ""}" data-bidx="${idx}" style="--bcol:${b.badgeColor}">${b.name}</button>`;
    }).join("");

    biomeFilterBar.querySelectorAll("[data-bidx]").forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.getAttribute("data-bidx"));
        // Jump to first dedicated chapter for this biome (Ch 1 for 0..9 or Ch idx+1)
        const targetStage = idx < 6 ? idx + 1 : idx === 6 ? 7 : idx === 7 ? 8 : idx === 8 ? 9 : 10;
        // If already on that stage in chapter 1, cycle to next chapter of that biome (e.g. Ch 11, 21...)!
        const curStage = selectedStageNum;
        if (getMapById(curStage).theme === BIOME_THEMES[idx].theme) {
          const nextCh = activeChapter + 10 <= TOTAL_CHAPTERS ? activeChapter + 10 : idx + 1;
          activeChapter = nextCh;
          selectedStageNum = (activeChapter - 1) * STAGES_PER_CHAPTER + 1;
        } else {
          selectedStageNum = targetStage;
          activeChapter = Math.floor((selectedStageNum - 1) / STAGES_PER_CHAPTER) + 1;
        }
        renderJourney();
      };
    });
  }

  function renderJourney() {
    const prog = loadJourneyProgress();
    const totalStars = Object.values(prog.stars).reduce((a, b) => a + b, 0);
    document.getElementById("journeyTotalStars").textContent = `${totalStars} / ${(TOTAL_STAGES * 3).toLocaleString("id-ID")}`;
    document.getElementById("journeyPvpWins").textContent = String(prog.pvpWins);
    unlockAllBtn.textContent = prog.unlockAll ? "🔓 Semua 1.000 Map Terbuka" : "🔓 Buka Semua 1.000 Map";

    const stages = getChapterStages(activeChapter);
    const chFirst = stages[0].stageNum;
    const chLast = stages[stages.length - 1].stageNum;
    const chBiomeName = activeChapter === 1 ? "Pengenalan 10 Bioma" : stages[0].subtitle.split("•")[1]?.trim() || stages[0].name;
    chapterLabel.textContent = `Bab ${activeChapter}/${TOTAL_CHAPTERS} (Map ${chFirst}–${chLast}) • ${chBiomeName}`;
    chapterPrevBtn.disabled = activeChapter <= 1;
    chapterNextBtn.disabled = activeChapter >= TOTAL_CHAPTERS;
    jumpStageInput.value = String(selectedStageNum);

    // Subtle biome tint on chapter map canvas
    const leadCol = stages[0].badgeColor;
    const tailCol = stages[stages.length - 1].badgeColor;
    journeyCanvas.style.background = `
      radial-gradient(circle at 20% 25%, ${leadCol}66 0, transparent 42%),
      radial-gradient(circle at 80% 75%, ${tailCol}66 0, transparent 45%),
      linear-gradient(180deg, #1E5D94 0%, #0E3A64 55%, #092442 100%)
    `;

    // Draw Candy Crush S-Curve winding golden road connecting all 10 stage nodes in this chapter!
    let pathD = `M ${CHAPTER_NODE_POS[0].x * 10} ${CHAPTER_NODE_POS[0].y * 5}`;
    for (let i = 0; i < CHAPTER_NODE_POS.length - 1; i++) {
      const a = CHAPTER_NODE_POS[i];
      const b = CHAPTER_NODE_POS[i + 1];
      if (i === 4) {
        // Right-edge sweeping U-bend from row 1 to row 2
        pathD += ` C 990 ${a.y * 5 + 35}, 990 ${b.y * 5 - 35}, ${b.x * 10} ${b.y * 5}`;
      } else {
        const cx = ((a.x + b.x) / 2) * 10;
        const cy = ((a.y + b.y) / 2 + (i % 2 === 0 ? -9 : 9)) * 5;
        pathD += ` Q ${cx} ${cy}, ${b.x * 10} ${b.y * 5}`;
      }
    }
    roadSvg.innerHTML = `
      <path d="${pathD}" fill="none" stroke="rgba(15,23,42,.6)" stroke-width="24" stroke-linecap="round"/>
      <path d="${pathD}" fill="none" stroke="#FDE68A" stroke-width="14" stroke-linecap="round" stroke-dasharray="18 14"/>
    `;

    nodesWrap.innerHTML = "";
    stages.forEach((m, idx) => {
      const pos = CHAPTER_NODE_POS[idx];
      const unlocked = prog.unlockAll || m.stageNum <= prog.unlockedStage;
      const earned = prog.stars[m.id] || 0;
      const isCurrent = m.stageNum === prog.unlockedStage;
      const isBossNode = m.stageNum % 10 === 0;

      const node = document.createElement("button");
      node.type = "button";
      node.className = `j-node ${unlocked ? "unlocked" : "locked"} ${selectedStageNum === m.stageNum ? "selected" : ""} ${isCurrent ? "pulse" : ""} ${isBossNode ? "boss-node" : ""}`;
      node.style.left = `${pos.x}%`;
      node.style.top = `${pos.y}%`;
      node.style.setProperty("--node-col", m.badgeColor);
      node.dataset.stage = m.id;
      node.dataset.stagenum = String(m.stageNum);
      node.innerHTML = `
        <div class="j-stars">${isBossNode ? "👑 " : ""}${[1, 2, 3].map((s) => `<span class="${s <= earned ? "lit" : ""}">★</span>`).join("")}</div>
        <div class="j-circle">${unlocked ? m.stageNum : "🔒"}</div>
      `;
      node.onclick = () => {
        selectedStageNum = m.stageNum;
        renderJourney();
      };
      nodesWrap.appendChild(node);
    });

    // Update Selected Stage Detail Card + Live SVG Mini-Map Path Preview
    const cur = getMapById(selectedStageNum);
    const isUnlocked = prog.unlockAll || cur.stageNum <= prog.unlockedStage;
    const earned = prog.stars[cur.id] || 0;
    cardTitle.textContent = `Map #${cur.stageNum} — ${cur.name}`;
    cardSub.textContent = `${cur.subtitle} • Tingkat: ${cur.difficulty}`;
    cardMiniMap.innerHTML = renderMiniMapSvg(cur);
    cardMonsters.textContent = cur.monsterSummary;
    cardMini.textContent = `R10: ${cur.miniBossName}`;
    cardBoss.textContent = `R20: ${cur.bossName}`;
    cardStars.innerHTML = [1, 2, 3].map((s) => `<span class="${s <= earned ? "lit" : ""}">★</span>`).join("");
    playStageBtn.disabled = !isUnlocked;
    playStageBtn.textContent = isUnlocked ? `▶ MAIN MAP #${cur.stageNum}` : `🔒 Selesaikan Map #${cur.stageNum - 1} / Klik Buka 1.000 Map`;

    renderBiomeBar();
  }

  chapterPrevBtn.onclick = () => {
    if (activeChapter > 1) {
      activeChapter -= 1;
      selectedStageNum = (activeChapter - 1) * STAGES_PER_CHAPTER + 1;
      renderJourney();
    }
  };
  chapterNextBtn.onclick = () => {
    if (activeChapter < TOTAL_CHAPTERS) {
      activeChapter += 1;
      selectedStageNum = (activeChapter - 1) * STAGES_PER_CHAPTER + 1;
      renderJourney();
    }
  };

  function jumpToStageInput() {
    const val = parseStageNumber(Number(jumpStageInput.value) || 1);
    selectedStageNum = val;
    activeChapter = Math.floor((val - 1) / STAGES_PER_CHAPTER) + 1;
    renderJourney();
  }
  jumpStageBtn.onclick = jumpToStageInput;
  jumpStageInput.addEventListener("keydown", (e) => { if (e.key === "Enter") jumpToStageInput(); });

  async function refreshOpenRooms() {
    try {
      const res = await fetch("/pvp/rooms");
      if (!res.ok) return;
      const j = await res.json();
      if (!j.rooms || !j.rooms.length) {
        pvpOpenRooms.innerHTML = `<div style="font-size:.76rem;color:#CBD5E1">Belum ada room menunggu. Buat room baru atau lawan Bot Rival!</div>`;
        return;
      }
      pvpOpenRooms.replaceChildren(...j.rooms.map((r) => {
        const m = getMapById(r.mapId);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "room-chip";
        button.dataset.join = r.code;
        const code = document.createElement("strong");
        code.textContent = r.code;
        button.append(code, ` • ${r.hostName} (Map #${m.stageNum}: ${m.name}) — Gabung`);
        button.onclick = () => joinRoomByCode(r.code);
        return button;
      }));
    } catch {}
  }

  async function joinRoomByCode(code) {
    stopWaitingPoll();
    const clean = (code || "").trim().toUpperCase();
    if (!clean) {
      pvpStatusBox.textContent = "Masukkan kode room terlebih dahulu!";
      return;
    }
    pvpStatusBox.textContent = `Menghubungkan ke room ${clean}...`;
    try {
      const res = await fetch(`/pvp/rooms/${clean}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: pvpNameInput.value || "Komandan 2" }),
      });
      const j = await res.json();
      if (!res.ok) {
        pvpStatusBox.textContent = `Gagal gabung: ${j.error || res.status}`;
        return;
      }
      hide();
      onStartPvpRoom({ code: j.code, playerId: j.playerId, mapId: j.mapId, myName: pvpNameInput.value || "Komandan 2" });
    } catch {
      pvpStatusBox.textContent = "Server lokal tidak merespons.";
    }
  }

  pvpStageInput.addEventListener("input", updatePvpMapPreview);
  pvpRandomMapBtn.onclick = () => {
    const rnd = 1 + Math.floor(Math.random() * TOTAL_STAGES);
    pvpStageInput.value = String(rnd);
    updatePvpMapPreview();
  };

  document.getElementById("createRoomBtn").onclick = async () => {
    stopWaitingPoll();
    const myName = pvpNameInput.value || "Komandan 1";
    const mapId = stageNumToId(Number(pvpStageInput.value) || 1);
    pvpStatusBox.textContent = "Membuat Room PvP...";
    try {
      const res = await fetch("/pvp/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: myName, mapId }),
      });
      const j = await res.json();
      if (!res.ok) {
        pvpStatusBox.textContent = `Gagal buat room: ${j.error}`;
        return;
      }
      pvpStatusBox.innerHTML = `Room Aktif! Kode: <strong style="color:#FEF08A;font-size:1.1rem">${j.code}</strong> — Bagikan kode ke pemain lain untuk memulai duel!`;
      refreshOpenRooms();

      waitingPollTimer = setInterval(async () => {
        try {
          const stRes = await fetch(`/pvp/rooms/${j.code}/state?playerId=${j.playerId}`);
          if (!stRes.ok) return;
          const st = await stRes.json();
          if (st.status === "playing") {
            stopWaitingPoll();
            hide();
            onStartPvpRoom({ code: j.code, playerId: j.playerId, mapId: st.mapId, myName });
          }
        } catch {}
      }, 600);
    } catch {
      pvpStatusBox.textContent = "Gagal menghubungi server PvP.";
    }
  };

  document.getElementById("joinRoomBtn").onclick = () => joinRoomByCode(pvpCodeInput.value);
  document.getElementById("refreshRoomsBtn").onclick = refreshOpenRooms;
  document.getElementById("playBotPvpBtn").onclick = () => {
    stopWaitingPoll();
    hide();
    const mapId = stageNumToId(Number(pvpStageInput.value) || 3);
    onStartPvpBot(mapId, pvpNameInput.value || "Komandan");
  };

  playStageBtn.onclick = () => {
    stopWaitingPoll();
    hide();
    onStartCampaignStage(stageNumToId(selectedStageNum));
  };
  unlockAllBtn.onclick = () => {
    const prog = loadJourneyProgress();
    prog.unlockAll = !prog.unlockAll;
    saveJourneyProgress(prog);
    renderJourney();
  };
  document.getElementById("closeJourneyBtn").onclick = () => {
    stopWaitingPoll();
    hide();
  };
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) {
      stopWaitingPoll();
      hide();
    }
  });

  tabJourney.onclick = () => {
    tabJourney.classList.add("active"); tabPvp.classList.remove("active");
    journeyView.style.display = "grid"; pvpView.style.display = "none";
  };
  tabPvp.onclick = async () => {
    tabPvp.classList.add("active"); tabJourney.classList.remove("active");
    journeyView.style.display = "none"; pvpView.style.display = "grid";
    updatePvpMapPreview();
    const notices = document.getElementById("pvpLoginNotice");
    const onlineButtons = [quickButton, ...["createRoomBtn", "joinRoomBtn", "refreshRoomsBtn"].map(id => document.getElementById(id))];
    onlineButtons.forEach(button => { button.disabled = true; });
    let loggedIn = false;
    try {
      const response = await fetch("/api/players/me", { cache: "no-store" });
      loggedIn = !!(await response.json()).player;
    } catch { /* Offline players can still use the local opponent. */ }
    notices.hidden = loggedIn;
    if (loggedIn) {
      onlineButtons.forEach(button => { button.disabled = false; });
      refreshOpenRooms();
    }
  };

  function show(tab = "journey") {
    renderJourney();
    updatePvpMapPreview();
    overlay.classList.add("open");
    if (tab === "pvp") tabPvp.click();
    else tabJourney.click();
  }
  function hide() {
    overlay.classList.remove("open");
  }

  updatePvpMapPreview();
  renderJourney();
  return { show, hide, renderJourney };
}
