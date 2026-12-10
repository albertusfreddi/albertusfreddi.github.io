(() => {
  'use strict';
  const LANES = [
    { id: 'queue', title: 'Antrean', states: ['todo', 'backlog'] },
    { id: 'doing', title: 'Dikerjakan', states: ['in_progress', 'in_review'] },
    { id: 'blocked', title: 'Terhambat', states: ['blocked'] },
    { id: 'done', title: 'Selesai', states: ['done'] }
  ];
  const STATUS_LABEL = {
    todo: 'Antrean', backlog: 'Antrean', in_progress: 'Dikerjakan',
    in_review: 'Tinjauan', blocked: 'Terhambat', done: 'Selesai'
  };
  const RUN_LABEL = {
    running: 'Sedang bekerja', queued: 'Menunggu giliran',
    succeeded: 'Selesai sukses', failed: 'Gagal / timeout', cancelled: 'Dibatalkan'
  };

  const el = (tag, cls, text) => {
    const item = document.createElement(tag);
    if (cls) item.className = cls;
    if (text != null && text !== '') item.textContent = text;
    return item;
  };

  const fmtTime = (iso) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('id-ID', {
        timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short',
        hour: '2-digit', minute: '2-digit'
      }) + ' WIB';
    } catch { return ''; }
  };

  const cleanTitle = (s) => String(s || '').replace(/^(?:\[[^\]]+\]\s*)+/, '') || String(s || '');
  const initials = (name) => {
    const parts = String(name || 'AI').replace(/[^A-Za-z0-9]+/g, ' ').trim().split(/\s+/);
    return ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase() || 'AI';
  };
  const engShort = (e) => e === 'Antigravity' ? 'AGY' : (e || '');

  window.createOfficeWorkflow = (host, api) => {
    host.innerHTML = `
      <header class="wf-header">
        <div class="wf-head-copy">
          <div class="wf-kicker">AGENTIC COMMAND · PAPERCLIP LIVE</div>
          <h2>Ruang Kerja &amp; Chat Agen AI</h2>
          <p data-wf-state role="status">Menghubungkan ke Paperclip…</p>
        </div>
        <div class="wf-head-actions">
          <div class="wf-view-switch" role="tablist" aria-label="Mode tampilan">
            <button type="button" class="wf-tab is-active" data-view="chat" role="tab" aria-selected="true">💬 Ruang Chat</button>
            <button type="button" class="wf-tab" data-view="board" role="tab" aria-selected="false">📋 Papan Alur</button>
          </div>
          <button type="button" class="wf-primary" data-compose>＋ Perintah Baru</button>
        </div>
      </header>

      <div class="wf-kpis" data-wf-kpis>
        <div class="wf-kpi"><span>Agen berjalan</span><strong data-kpi-running>0</strong><small data-kpi-total>0 agen siap</small></div>
        <div class="wf-kpi"><span>Sedang dikerjakan</span><strong data-kpi-doing>0</strong><small>di Codex / AGY</small></div>
        <div class="wf-kpi"><span>Antrean &amp; terhambat</span><strong data-kpi-queue>0</strong><small>menunggu giliran</small></div>
        <div class="wf-kpi"><span>Laporan selesai</span><strong data-kpi-done>0</strong><small>siap ditinjau</small></div>
      </div>

      <ol class="wf-route" aria-label="Alur penugasan">
        <li>Kantor <small>Beri perintah</small></li>
        <li>Paperclip <small>Orkestrasi agen</small></li>
        <li>Codex / AGY <small>Kerja &amp; diskusi</small></li>
        <li>Kantor <small>Laporan &amp; review</small></li>
      </ol>

      <div class="wf-roster" data-wf-roster aria-label="Agen aktif"></div>

      <form class="wf-form" hidden>
        <div class="wf-form-head">
          <strong>Kirim Perintah Baru ke Paperclip</strong>
          <button type="button" class="wf-ghost" data-close-compose>Tutup</button>
        </div>
        <label>Instruksi / tugas untuk agen
          <textarea required maxlength="3000" rows="3" placeholder="Contoh: Audit halaman checkout Izzistack, lalu laporkan hasilnya ke Kantor…"></textarea>
        </label>
        <div class="wf-form-row">
          <label>Penanggung jawab
            <select required></select>
          </label>
          <button class="wf-primary" type="submit">Kirim ke Paperclip</button>
        </div>
      </form>
      <p class="wf-reply-banner" data-wf-reply role="status"></p>

      <section class="wf-chat-shell" data-chat-shell>
        <aside class="wf-sidebar">
          <div class="wf-side-top">
            <input type="search" data-chat-search placeholder="Cari tiket atau agen…">
            <div class="wf-filter-pills" data-chat-filters>
              <button type="button" class="is-active" data-filter="all">Semua</button>
              <button type="button" data-filter="doing">Jalan</button>
              <button type="button" data-filter="queue">Antrean</button>
              <button type="button" data-filter="blocked">Hambat</button>
              <button type="button" data-filter="done">Selesai</button>
            </div>
          </div>
          <button type="button" class="wf-channel wf-channel-live is-active" data-select-channel="live">
            <span class="wf-dot wf-dot-live"></span>
            <span class="wf-ch-body">
              <strong># Aktivitas Semua Agen</strong>
              <small data-live-sub>Pantau kerja &amp; diskusi real-time</small>
            </span>
          </button>
          <div class="wf-channel-list" data-channel-list></div>
        </aside>

        <div class="wf-main-pane">
          <div class="wf-pane-head" data-pane-head></div>
          <div class="wf-stream" data-stream></div>
          <form class="wf-composer" data-composer>
            <select class="wf-composer-agent" data-composer-agent aria-label="Pilih agen tujuan"></select>
            <textarea rows="2" maxlength="3000" data-composer-input placeholder="Tulis perintah atau balasan untuk agen… (Ctrl+Enter kirim)"></textarea>
            <button type="submit" class="wf-primary" data-composer-send>Kirim</button>
          </form>
        </div>
      </section>

      <section class="wf-board-shell" data-board-shell hidden>
        <div class="wf-tools">
          <h3>Papan Alur Tiket</h3>
          <label>Cari tiket <input type="search" data-board-search placeholder="Nomor, agen, atau judul"></label>
        </div>
        <div class="wf-lanes"></div>
      </section>
    `;

    const find = (s) => host.querySelector(s);
    const form = find('.wf-form');
    const field = form.querySelector('textarea');
    const pick = form.querySelector('select');
    const boardSearch = find('[data-board-search]');
    const chatSearch = find('[data-chat-search]');
    const board = find('.wf-lanes');
    const rosterEl = find('[data-wf-roster]');
    const channelList = find('[data-channel-list]');
    const paneHead = find('[data-pane-head]');
    const streamEl = find('[data-stream]');
    const composer = find('[data-composer]');
    const composerAgent = find('[data-composer-agent]');
    const composerInput = find('[data-composer-input]');
    const composerSend = find('[data-composer-send]');
    const chatShell = find('[data-chat-shell]');
    const boardShell = find('[data-board-shell]');

    const more = new Set();
    let tickets = [];
    let workers = [];
    let activity = [];
    let activeView = 'chat';
    let activeFilter = 'all';
    let selectedChannel = 'live'; // 'live' or ticket.id
    let threadCache = new Map();
    let threadLoading = false;
    let generation = 0;
    let loading = false;
    let enabled = false;
    let sending = false;
    let pollTimer = null;

    const report = (text) => { find('[data-wf-reply]').textContent = text || ''; };

    const laneForStatus = (st) => (LANES.find((l) => l.states.includes(st)) || LANES[0]).id;

    const renderRoster = () => {
      rosterEl.replaceChildren();
      const sorted = [...workers].filter((w) => w.engine).sort((a, b) => {
        const rank = (w) => (w.status === 'running' ? 0 : (w.name || '').endsWith('-CEO') ? 1 : w.status === 'idle' ? 2 : 3);
        return rank(a) - rank(b) || String(a.name).localeCompare(String(b.name));
      });
      const shown = sorted.slice(0, 14);
      for (const w of shown) {
        const chip = el('span', 'wf-agent-chip wf-st-' + (w.status || 'idle'));
        chip.append(el('span', 'wf-dot'));
        chip.append(el('span', 'wf-agent-name', w.name));
        chip.append(el('span', 'wf-eng wf-eng-' + engShort(w.engine).toLowerCase(), engShort(w.engine)));
        rosterEl.append(chip);
      }
      if (sorted.length > shown.length) {
        rosterEl.append(el('span', 'wf-agent-more', '+' + (sorted.length - shown.length) + ' agen lain'));
      }
    };

    const renderChannels = () => {
      const liveBtn = find('[data-select-channel="live"]');
      liveBtn.classList.toggle('is-active', selectedChannel === 'live');
      const runningCount = workers.filter((w) => w.status === 'running').length;
      find('[data-live-sub]').textContent = runningCount
        ? `${runningCount} agen sedang bekerja · ${activity.length} log terbaru`
        : `${activity.length} aktivitas & ${tickets.length} tiket Paperclip`;

      const term = chatSearch.value.trim().toLowerCase();
      const filtered = tickets
        .filter((t) => {
          if (activeFilter !== 'all' && laneForStatus(t.status) !== activeFilter) return false;
          if (term && ![t.code, t.name, t.worker?.name, t.worker?.engine].join(' ').toLowerCase().includes(term)) return false;
          return true;
        })
        .sort((a, b) => String(b.updated || '').localeCompare(String(a.updated || '')));

      channelList.replaceChildren();
      if (!filtered.length) {
        channelList.append(el('p', 'wf-empty-side', 'Belum ada tiket pada filter ini.'));
        return;
      }
      for (const t of filtered) {
        const lid = laneForStatus(t.status);
        const btn = el('button', 'wf-channel' + (selectedChannel === t.id ? ' is-active' : ''));
        btn.type = 'button';
        btn.dataset.selectChannel = t.id;
        btn.dataset.openThread = t.id;
        const isRunning = t.run?.status === 'running' || t.run?.status === 'queued';
        btn.append(el('span', 'wf-dot wf-dot-' + (isRunning ? 'live' : lid)));
        const body = el('span', 'wf-ch-body');
        const top = el('span', 'wf-ch-top');
        top.append(el('span', 'wf-code', t.code || 'TIKET'));
        if (t.worker?.engine) top.append(el('span', 'wf-eng wf-eng-' + engShort(t.worker.engine).toLowerCase(), engShort(t.worker.engine)));
        body.append(top);
        body.append(el('strong', 'wf-ch-title', cleanTitle(t.name)));
        const sub = (t.worker?.name || 'Belum ditugaskan') + ' · ' + (isRunning ? '⚡ berjalan' : (STATUS_LABEL[t.status] || t.status));
        body.append(el('small', '', sub));
        btn.append(body);
        btn.onclick = () => selectChannel(t.id);
        channelList.append(btn);
      }
    };

    const renderLiveFeed = () => {
      paneHead.innerHTML = '';
      const left = el('div');
      left.append(el('h3', '', '# Aktivitas Semua Agen (Live)'));
      left.append(el('p', '', 'Pantau agen yang sedang bekerja di Codex / AGY atau langsung kirim perintah baru di bawah.'));
      const refBtn = el('button', 'wf-ghost', '↻ Segarkan');
      refBtn.type = 'button';
      refBtn.onclick = () => void poll();
      paneHead.append(left, refBtn);

      composerAgent.hidden = false;
      composerInput.placeholder = 'Beri perintah baru ke agen terpilih… (otomatis buat tiket Paperclip & jalankan)';

      const prevScroll = streamEl.scrollTop;
      streamEl.replaceChildren();
      if (!activity.length && !tickets.length) {
        streamEl.append(el('div', 'wf-stream-empty', 'Belum ada aktivitas agen. Kirim perintah di bawah untuk mulai bekerja.'));
        return;
      }

      const feedWrap = el('div', 'wf-feed');
      for (const act of activity) {
        const card = el('article', 'wf-bubble wf-bubble-agent wf-act-' + (act.status || 'idle'));
        const av = el('div', 'wf-avatar wf-av-' + engShort(act.engine).toLowerCase(), initials(act.agent));
        const box = el('div', 'wf-b-content');
        const meta = el('div', 'wf-b-meta');
        meta.append(el('strong', '', act.agent));
        if (act.engine) meta.append(el('span', 'wf-eng wf-eng-' + engShort(act.engine).toLowerCase(), engShort(act.engine)));
        meta.append(el('span', 'wf-pill wf-pill-' + (act.status || 'idle'), RUN_LABEL[act.status] || act.status || 'Aktivitas'));
        if (act.time) meta.append(el('time', '', fmtTime(act.time)));
        box.append(meta);

        const body = el('div', 'wf-b-text');
        if (act.issue_code) {
          body.textContent = `${act.issue_code}: ${cleanTitle(act.issue_name)}`;
        } else {
          body.textContent = `Heartbeat rutin ${act.agent}`;
        }
        box.append(body);
        if (act.error) {
          box.append(el('div', 'wf-b-err', 'Catatan: ' + act.error));
        }
        if (act.issue_id && tickets.some((t) => t.id === act.issue_id)) {
          const openBtn = el('button', 'wf-inline-link', `Buka ruang diskusi ${act.issue_code || 'tiket'} →`);
          openBtn.type = 'button';
          openBtn.onclick = () => selectChannel(act.issue_id);
          box.append(openBtn);
        }
        card.append(av, box);
        feedWrap.append(card);
      }
      streamEl.append(feedWrap);
      streamEl.scrollTop = prevScroll;
    };

    const renderTicketChat = () => {
      const t = tickets.find((x) => x.id === selectedChannel);
      if (!t) {
        selectedChannel = 'live';
        renderLiveFeed();
        return;
      }
      paneHead.innerHTML = '';
      const left = el('div', 'wf-pane-title');
      const row1 = el('div', 'wf-pane-row');
      row1.append(el('span', 'wf-code', t.code || 'TIKET'));
      row1.append(el('span', 'wf-pill wf-pill-' + laneForStatus(t.status), STATUS_LABEL[t.status] || t.status));
      if (t.worker?.name) {
        row1.append(el('span', 'wf-pane-assignee', t.worker.name + (t.worker.engine ? ' · ' + engShort(t.worker.engine) : '')));
      }
      left.append(row1, el('h3', '', cleanTitle(t.name)));
      const refBtn = el('button', 'wf-ghost', '↻ Muat ulang');
      refBtn.type = 'button';
      refBtn.onclick = () => void loadThread(t.id, true);
      paneHead.append(left, refBtn);

      composerAgent.hidden = true;
      composerInput.placeholder = `Balas di ruang diskusi ${t.code || 'tiket'}… (Ctrl+Enter kirim)`;

      streamEl.replaceChildren();
      const cached = threadCache.get(t.id);
      if (!cached && threadLoading) {
        streamEl.append(el('div', 'wf-stream-empty', 'Memuat percakapan agen…'));
        return;
      }

      const feedWrap = el('div', 'wf-feed');
      if (cached?.description) {
        const brief = el('article', 'wf-bubble wf-bubble-owner');
        const av = el('div', 'wf-avatar wf-av-owner', 'OW');
        const box = el('div', 'wf-b-content');
        const meta = el('div', 'wf-b-meta');
        meta.append(el('strong', '', 'Owner · Brief Tiket'));
        box.append(meta, el('div', 'wf-b-text', cached.description));
        brief.append(av, box);
        feedWrap.append(brief);
      }

      const comments = cached?.comments || [];
      if (!comments.length) {
        feedWrap.append(el('div', 'wf-stream-empty', 'Belum ada balasan di tiket ini. Agen akan melaporkan progres dan diskusinya di sini.'));
      }
      for (const c of comments) {
        const isAgent = c.author === 'agent' || Boolean(c.agent_name);
        const card = el('article', 'wf-bubble ' + (isAgent ? 'wf-bubble-agent' : 'wf-bubble-owner'));
        const who = isAgent ? (c.agent_name || 'Agen AI') : 'Owner (Kantor)';
        const av = el('div', 'wf-avatar ' + (isAgent ? 'wf-av-' + engShort(c.engine).toLowerCase() : 'wf-av-owner'), isAgent ? initials(who) : 'OW');
        const box = el('div', 'wf-b-content');
        const meta = el('div', 'wf-b-meta');
        meta.append(el('strong', '', who));
        if (isAgent && c.engine) meta.append(el('span', 'wf-eng wf-eng-' + engShort(c.engine).toLowerCase(), engShort(c.engine)));
        if (c.time) meta.append(el('time', '', fmtTime(c.time)));
        box.append(meta, el('div', 'wf-b-text', c.text || ''));
        card.append(av, box);
        feedWrap.append(card);
      }

      if (t.run?.status === 'running' || t.run?.status === 'queued') {
        const typing = el('div', 'wf-typing');
        typing.append(el('span', 'wf-dot wf-dot-live'));
        typing.append(document.createTextNode(` ${t.run.name || t.worker?.name || 'Agen'} sedang mengerjakan tiket ini${t.run.engine ? ' via ' + t.run.engine : ''}…`));
        feedWrap.append(typing);
      }
      streamEl.append(feedWrap);
      streamEl.scrollTop = streamEl.scrollHeight;
    };

    const loadThread = async (ticketId, force = false) => {
      if (!enabled || !ticketId) return;
      if (!force && threadCache.has(ticketId)) {
        renderTicketChat();
      }
      const gen = generation;
      threadLoading = true;
      if (!threadCache.has(ticketId)) renderTicketChat();
      try {
        const res = await api('/api/paperclip/dispatch', {
          method: 'POST',
          body: JSON.stringify({ sektor: 'diskusi', command: ticketId })
        });
        if (gen !== generation) return;
        if (res.ok) {
          threadCache.set(ticketId, res);
        }
      } catch {
        // biarkan cache lama jika ada
      } finally {
        if (gen === generation) {
          threadLoading = false;
          if (selectedChannel === ticketId) renderTicketChat();
        }
      }
    };

    const selectChannel = (channelId) => {
      selectedChannel = channelId || 'live';
      renderChannels();
      if (selectedChannel === 'live') {
        renderLiveFeed();
      } else {
        void loadThread(selectedChannel, true);
      }
    };

    const renderBoard = () => {
      const term = boardSearch.value.trim().toLowerCase();
      board.replaceChildren();
      for (const lane of LANES) {
        const rows = tickets
          .filter((t) => lane.states.includes(t.status) && (!term || [t.code, t.name, t.worker?.name, t.worker?.engine].join(' ').toLowerCase().includes(term)))
          .sort((a, b) => String(b.updated || '').localeCompare(String(a.updated || '')));
        const col = el('section', 'wf-lane wf-' + lane.id);
        const title = el('h4', '', lane.title);
        title.append(el('span', 'wf-count', String(rows.length)));
        col.append(title);
        for (const t of (more.has(lane.id) || term ? rows : rows.slice(0, 5))) {
          const card = el('button', 'wf-ticket');
          card.type = 'button';
          card.dataset.openThread = t.id;
          const head = el('span', 'wf-ticket-head');
          head.append(el('span', 'wf-code', t.code));
          if (t.priority === 'urgent') head.append(el('span', 'wf-urgent', 'Mendesak'));
          card.append(head, el('strong', '', cleanTitle(t.name)));
          const owner = el('span', 'wf-owner', t.worker?.name || 'Belum ditugaskan');
          if (t.worker?.engine) owner.append(el('small', '', t.worker.engine));
          card.append(owner);
          if (t.status === 'in_review') card.append(el('small', 'wf-run', 'Menunggu tinjauan'));
          else if (t.run?.status && lane.id !== 'done') {
            const label = RUN_LABEL[t.run.status];
            if (label) card.append(el('small', 'wf-run', label + (t.run.engine ? ' · ' + t.run.engine : '')));
          }
          card.onclick = () => {
            setView('chat');
            selectChannel(t.id);
          };
          col.append(card);
        }
        if (!rows.length) col.append(el('p', 'wf-empty', term ? 'Tidak ada yang cocok.' : 'Belum ada tiket.'));
        if (rows.length > 5 && !term) {
          const btn = el('button', 'wf-more', more.has(lane.id) ? 'Ringkas' : 'Lihat ' + (rows.length - 5) + ' lainnya');
          btn.type = 'button';
          btn.onclick = () => { more.has(lane.id) ? more.delete(lane.id) : more.add(lane.id); renderBoard(); };
          col.append(btn);
        }
        board.append(col);
      }
    };

    const setView = (mode) => {
      activeView = mode === 'board' ? 'board' : 'chat';
      chatShell.hidden = activeView !== 'chat';
      boardShell.hidden = activeView !== 'board';
      for (const tab of host.querySelectorAll('[data-view]')) {
        const on = tab.dataset.view === activeView;
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
      }
      if (activeView === 'board') renderBoard();
      else {
        renderChannels();
        if (selectedChannel === 'live') renderLiveFeed();
        else renderTicketChat();
      }
    };

    const renderAll = () => {
      renderRoster();
      renderChannels();
      if (activeView === 'board') renderBoard();
      else if (selectedChannel === 'live') renderLiveFeed();
      else renderTicketChat();
    };

    const populateSelects = () => {
      const choices = workers
        .filter((a) => a.engine)
        .sort((a, b) => {
          const ceoA = (a.name || '').endsWith('-CEO') ? 0 : 1;
          const ceoB = (b.name || '').endsWith('-CEO') ? 0 : 1;
          return ceoA - ceoB || String(a.name).localeCompare(String(b.name));
        });
      for (const sel of [pick, composerAgent]) {
        const last = sel.value || 'CBA-CEO';
        sel.replaceChildren(...choices.map((a) => new Option(`${a.name} · ${engShort(a.engine)}`, a.name)));
        if (choices.some((a) => a.name === last)) sel.value = last;
      }
    };

    const poll = async () => {
      if (!enabled || loading) return;
      loading = true;
      const gen = generation;
      try {
        const res = await api('/api/paperclip/dispatch', {
          method: 'POST',
          body: JSON.stringify({ sektor: 'diskusi', command: 'workflow' })
        });
        if (gen !== generation) return;
        if (!res.ok || !Array.isArray(res.tickets)) throw Error(res.message || 'Papan gagal dimuat.');
        tickets = res.tickets;
        workers = res.workers || [];
        activity = res.activity || [];
        populateSelects();
        const running = workers.filter((w) => w.status === 'running').length;
        const doingCnt = tickets.filter((t) => laneForStatus(t.status) === 'doing').length;
        const queueCnt = tickets.filter((t) => ['queue', 'blocked'].includes(laneForStatus(t.status))).length;
        const doneCnt = tickets.filter((t) => laneForStatus(t.status) === 'done').length;
        find('[data-kpi-running]').textContent = String(running);
        find('[data-kpi-total]').textContent = `${workers.length} agen terdaftar`;
        find('[data-kpi-doing]').textContent = String(doingCnt);
        find('[data-kpi-queue]').textContent = String(queueCnt);
        find('[data-kpi-done]').textContent = String(doneCnt);
        find('[data-wf-state]').textContent =
          `Paperclip aktif · ${workers.length} agen (${running} berjalan) · ${tickets.length} tiket · ` +
          new Date().toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }) + ' WIB';
        renderAll();
        if (activeView === 'chat' && selectedChannel !== 'live') {
          void loadThread(selectedChannel, true);
        }
      } catch (err) {
        if (gen === generation) find('[data-wf-state]').textContent = 'Pembaruan gagal. ' + (err.message || 'Periksa koneksi HQ.');
      } finally {
        if (gen === generation) loading = false;
      }
    };

    const dispatchNewTask = async (agentName, text) => {
      if (!enabled || sending || !agentName || !text.trim()) return;
      const gen = generation;
      sending = true;
      form.querySelector('button[type="submit"]').disabled = true;
      composerSend.disabled = true;
      try {
        const res = await api('/api/paperclip/dispatch', {
          method: 'POST',
          body: JSON.stringify({ sektor: agentName, command: text.trim() })
        });
        if (gen !== generation) return;
        if (!res.ok || !res.issue_id) throw Error(res.message || 'Periksa daftar tiket sebelum mengirim ulang.');
        field.value = '';
        composerInput.value = '';
        form.hidden = true;
        report(`${res.identifier} dikirim ke ${res.agent_name}.`);
        await poll();
        if (gen !== generation) return;
        setView('chat');
        selectChannel(res.issue_id);
      } catch (err) {
        if (gen === generation) report(err.message || 'Gagal mengirim perintah.');
      } finally {
        if (gen === generation) {
          sending = false;
          form.querySelector('button[type="submit"]').disabled = false;
          composerSend.disabled = false;
        }
      }
    };

    const sendReply = async (ticketId, text) => {
      if (!enabled || sending || !ticketId || !text.trim()) return;
      const gen = generation;
      sending = true;
      composerSend.disabled = true;
      try {
        const res = await api('/api/paperclip/dispatch', {
          method: 'POST',
          body: JSON.stringify({ sektor: 'balas:' + ticketId, command: text.trim() })
        });
        if (gen !== generation) return;
        if (!res.ok) throw Error(res.message || 'Balasan gagal terkirim.');
        composerInput.value = '';
        report(res.message || 'Balasan terkirim ke tiket Paperclip.');
        await loadThread(ticketId, true);
      } catch (err) {
        if (gen === generation) report(err.message || 'Gagal mengirim balasan.');
      } finally {
        if (gen === generation) {
          sending = false;
          composerSend.disabled = false;
        }
      }
    };

    // Event wiring
    for (const tab of host.querySelectorAll('[data-view]')) {
      tab.onclick = () => setView(tab.dataset.view);
    }
    find('[data-select-channel="live"]').onclick = () => selectChannel('live');
    for (const fbtn of host.querySelectorAll('[data-filter]')) {
      fbtn.onclick = () => {
        activeFilter = fbtn.dataset.filter;
        for (const b of host.querySelectorAll('[data-filter]')) b.classList.toggle('is-active', b === fbtn);
        renderChannels();
      };
    }
    const compose = () => { form.hidden = false; field.focus(); };
    find('[data-compose]').onclick = () => { if (form.hidden) compose(); else form.hidden = true; };
    find('[data-close-compose]').onclick = () => { form.hidden = true; };
    boardSearch.oninput = renderBoard;
    chatSearch.oninput = renderChannels;

    form.onsubmit = (e) => {
      e.preventDefault();
      void dispatchNewTask(pick.value, field.value);
    };
    composer.onsubmit = (e) => {
      e.preventDefault();
      if (selectedChannel === 'live') void dispatchNewTask(composerAgent.value, composerInput.value);
      else void sendReply(selectedChannel, composerInput.value);
    };
    composerInput.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        composer.requestSubmit();
      }
    });

    const startAutoPoll = () => {
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = setInterval(() => {
        if (enabled && !document.hidden && !sending) void poll();
      }, 15000);
    };

    return {
      show(version) {
        enabled = version >= 2;
        host.hidden = !enabled;
        if (enabled) {
          void poll();
          startAutoPoll();
        } else if (pollTimer) {
          clearInterval(pollTimer);
          pollTimer = null;
        }
      },
      poll,
      compose,
      reset() {
        generation++;
        enabled = false;
        loading = false;
        sending = false;
        if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
        host.hidden = true;
        form.hidden = true;
        form.reset();
        tickets = [];
        workers = [];
        activity = [];
        selectedChannel = 'live';
        threadCache.clear();
        pick.replaceChildren();
        composerAgent.replaceChildren();
        boardSearch.value = '';
        chatSearch.value = '';
        board.replaceChildren();
        channelList.replaceChildren();
        streamEl.replaceChildren();
        rosterEl.replaceChildren();
        more.clear();
        report('');
        find('[data-wf-state]').textContent = 'Menghubungkan ke Paperclip…';
      }
    };
  };
})();
