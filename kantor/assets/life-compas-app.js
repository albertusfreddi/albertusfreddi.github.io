(() => {
  'use strict';

  const STORE_KEY = 'cba_kingdom_notes_v2';
  const NOTE_CATS = [
    { id: 'izzistack', label: 'Izzistack', color: '#60a5fa' },
    { id: 'bittybe', label: 'Bittybe', color: '#a78bfa' },
    { id: 'kiddosia', label: 'Kiddosia', color: '#4ade80' },
    { id: 'media', label: 'YouTube & Media', color: '#fb923c' },
    { id: 'freelance', label: 'Freelance & Digital', color: '#2dd4bf' },
    { id: 'strategi', label: 'Strategi & Rapat', color: '#facc15' },
    { id: 'ide', label: 'Ide Baru', color: '#f472b6' },
  ];

  const todayIso = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const esc = (s) => String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const uid = (p) => p + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);

  const defaultStore = () => ({
    notes: [
      { id: 'n1', title: 'Prioritas Kerajaan PT CBA', body: '1. Izzistack: pastikan semua sektor stabil & daftar karyawan sinkron.\n\n2. Paperclip: 45 agen (Codex + AGY) fokus menuntaskan tiket tanpa tabrakan.\n\n3. Media: Lumen Fidei & Kids Music konsisten tayang.', cat: 'strategi', updated: 'Hari ini' },
      { id: 'n2', title: 'Ide Paket Affiliate & Produk Digital', body: 'Bundling SOP UMKM + webhook Duitku otomatis agar konversi lebih cepat.', cat: 'freelance', updated: 'Hari ini' },
    ],
    targets: [
      { id: 'g1', title: 'Tenant Aktif Izzistack', current: 12, target: 50, unit: 'tenant' },
      { id: 'g2', title: 'Video YouTube Katolik & Kids Music', current: 8, target: 30, unit: 'video' },
      { id: 'g3', title: 'Klien & Proyek Freelance Aktif', current: 3, target: 10, unit: 'proyek' },
    ],
  });

  let LOCAL = (() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return { ...defaultStore(), ...JSON.parse(raw) };
    } catch {}
    return defaultStore();
  })();

  let LIVE = null; // Real HQ state from /api/state
  let qbMode = 'perintah'; // perintah | catatan | target
  let noteCat = 'all';
  let activeNoteId = LOCAL.notes[0]?.id || null;

  const saveLocal = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(LOCAL)); } catch {}
    renderAll();
  };
  const openTab = (tab) => document.querySelector(`.nav-btn[data-tab="${tab}"]`)?.click();

  const shortPlain = (txt, max = 110) => {
    const clean = String(txt || '').replace(/\[[^\]]+\]\s*/g, '').replace(/\s+/g, ' ').trim();
    return clean.length > max ? clean.slice(0, max - 1) + '…' : clean;
  };

  function renderBerandaReal() {
    const s = LIVE || {};
    const m = s.metrik || {};
    const izz = m.izzistack || {};
    const gates = Array.isArray(s.approval_gates) ? s.approval_gates : [];
    const queue = Array.isArray(s.antrean_kerja) ? s.antrean_kerja : [];
    const openQueue = queue.filter((q) => !q.done);
    const doneQueue = queue.filter((q) => q.done);
    const actions = Array.isArray(s.recent_actions) ? s.recent_actions : [];
    const runningAgents = Number(m.paperclip?.running || 0);
    const totalAgents = Number(m.paperclip?.total || 45);

    const bt = document.getElementById('lc-badge-tugas');
    if (bt) bt.textContent = (gates.length + openQueue.length) ? String(gates.length || openQueue.length) : '';

    const kpi = document.getElementById('lc-home-kpis');
    if (kpi) {
      kpi.innerHTML = `
        <div class="lc-kpi-card" data-jump="board">
          <div class="lc-kpi-lbl">Butuh persetujuan Anda</div>
          <div class="lc-kpi-val ${gates.length ? 'is-amber' : 'is-green'}">${gates.length}</div>
          <div class="lc-kpi-sub">${gates.length ? 'klik untuk putuskan' : 'semua sudah diputuskan'}</div>
        </div>
        <div class="lc-kpi-card" data-jump="chat">
          <div class="lc-kpi-lbl">Agen AI Paperclip</div>
          <div class="lc-kpi-val">${runningAgents} <small style="font-size:13px;color:var(--ink-muted)">/ ${totalAgents}</small></div>
          <div class="lc-kpi-sub">Codex &amp; AGY siap jalan</div>
        </div>
        <div class="lc-kpi-card" data-jump="business">
          <div class="lc-kpi-lbl">Tenant aktif Izzistack</div>
          <div class="lc-kpi-val is-green">${izz.tenant_aktif ?? (LIVE ? 0 : '—')}</div>
          <div class="lc-kpi-sub">${izz.faktur_terbuka ?? 0} faktur terbuka</div>
        </div>
        <div class="lc-kpi-card" data-jump="review">
          <div class="lc-kpi-lbl">Tugas selesai / terbuka</div>
          <div class="lc-kpi-val">${doneQueue.length} <small style="font-size:13px;color:var(--ink-muted)">/ ${openQueue.length}</small></div>
          <div class="lc-kpi-sub">lintas 7 lini PT CBA</div>
        </div>
      `;
      kpi.querySelectorAll('[data-jump]').forEach((el) => el.addEventListener('click', () => openTab(el.dataset.jump)));
    }

    // Col 1: Butuh Keputusan Anda & Tugas Hari Ini (Real HQ data, bahasa awam!)
    const tList = document.getElementById('lc-today-tasks');
    const tCnt = document.getElementById('lc-today-count');
    const combinedCount = gates.length + openQueue.length;
    if (tCnt) tCnt.textContent = String(combinedCount);
    if (tList) {
      const items = [];
      for (const g of gates.slice(0, 4)) {
        items.push(`
          <div class="lc-task-item" data-jump-item="board">
            <span class="lc-radio is-warn"></span>
            <span class="lc-task-txt"><strong>Perlu Izin:</strong> ${esc(shortPlain(g.title, 85))}</span>
            <span class="lc-task-tag"><i style="background:#fbbf24"></i>Persetujuan</span>
          </div>`);
      }
      const colors = ['#60a5fa', '#4ade80', '#a78bfa', '#2dd4bf', '#fb923c'];
      for (let i = 0; i < Math.min(5 - items.length, openQueue.length); i++) {
        const q = openQueue[i];
        items.push(`
          <div class="lc-task-item" data-jump-item="board">
            <span class="lc-radio"></span>
            <span class="lc-task-txt">${esc(shortPlain(q.task, 90))}</span>
            <span class="lc-task-tag"><i style="background:${colors[i % colors.length]}"></i>${esc(q.business_unit || 'PT CBA')}</span>
          </div>`);
      }
      tList.innerHTML = items.length
        ? items.join('')
        : '<div class="lc-muted-empty">Belum ada tugas terbuka dari HQ. Masuk terlebih dahulu atau kirim perintah di atas.</div>';
      tList.querySelectorAll('[data-jump-item]').forEach((el) => el.addEventListener('click', () => openTab(el.dataset.jumpItem)));
    }

    // Col 3: Aktivitas & Laporan Terbaru PT CBA (Real HQ data)
    const feed = document.getElementById('lc-home-ideas');
    const fCnt = document.getElementById('lc-ideas-count');
    if (fCnt) fCnt.textContent = String(actions.length || LOCAL.notes.length);
    if (feed) {
      if (actions.length) {
        feed.innerHTML = actions.slice(0, 4).map((a) => `
          <button type="button" class="lc-idea-card" data-jump-act="chat">
            <strong>${esc(shortPlain(a.title || a.unit || 'Aktivitas Kantor', 52))}</strong>
            <span>${esc(shortPlain(a.summary || a.detail || a.text || '', 82))}</span>
          </button>`).join('');
      } else {
        feed.innerHTML = LOCAL.notes.slice(0, 3).map((n) => `
          <button type="button" class="lc-idea-card" data-open-note="${n.id}">
            <strong>${esc(n.title)}</strong>
            <span>${esc(shortPlain(n.body, 82))}</span>
          </button>`).join('');
      }
      feed.querySelectorAll('[data-jump-act]').forEach((b) => b.addEventListener('click', () => openTab('chat')));
      feed.querySelectorAll('[data-open-note]').forEach((b) => b.addEventListener('click', () => { activeNoteId = b.dataset.openNote; openTab('catatan'); renderNotes(); }));
    }
  }

  function renderCalendar() {
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth(), today = now.getDate();
    const monthLabel = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const firstDay = (new Date(y, m, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const prevDays = new Date(y, m, 0).getDate();
    let grid = `<div class="lc-cal-month">${monthLabel}</div><div class="lc-cal-grid">`;
    for (let i = firstDay - 1; i >= 0; i--) grid += `<span class="lc-cal-day is-out">${prevDays - i}</span>`;
    for (let day = 1; day <= daysInMonth; day++) {
      const cls = day === today ? 'is-today' : (day > today && day <= today + 4) ? 'is-active' : '';
      grid += `<span class="lc-cal-day ${cls}">${day}</span>`;
    }
    grid += '</div>';
    const small = document.getElementById('lc-calendar');
    if (small) small.innerHTML = grid;
    const big = document.getElementById('lc-calendar-full');
    if (big) big.innerHTML = `<div class="card lc-bento-card">${grid}</div>`;
  }

  function renderNotes() {
    const root = document.getElementById('lc-notes-root');
    if (!root) return;
    const q = (root.querySelector('[data-note-q]')?.value || '').trim().toLowerCase();
    const list = LOCAL.notes.filter((n) => (noteCat === 'all' || n.cat === noteCat) && (!q || (n.title + ' ' + n.body).toLowerCase().includes(q)));
    const active = LOCAL.notes.find((n) => n.id === activeNoteId) || list[0] || null;
    if (active) activeNoteId = active.id;

    root.innerHTML = `
      <div class="lc-notes-grid">
        <aside class="lc-n-cats">
          <div class="lc-n-head"><span>Lini &amp; Kategori</span><button type="button" class="lc-mini-plus" data-new-note>+</button></div>
          <button type="button" class="lc-n-cat ${noteCat === 'all' ? 'is-on' : ''}" data-ncat="all"><span>Semua</span><b>${LOCAL.notes.length}</b></button>
          ${NOTE_CATS.map((c) => {
            const cnt = LOCAL.notes.filter((n) => n.cat === c.id).length;
            return `<button type="button" class="lc-n-cat ${noteCat === c.id ? 'is-on' : ''}" data-ncat="${c.id}"><span><i style="background:${c.color}"></i>${c.label}</span><b>${cnt}</b></button>`;
          }).join('')}
        </aside>
        <div class="lc-n-list">
          <input type="search" class="lc-n-search" data-note-q value="${esc(q)}" placeholder="Cari catatan PT CBA…">
          <div class="lc-n-items">
            ${list.map((n) => {
              const c = NOTE_CATS.find((x) => x.id === n.cat) || NOTE_CATS[0];
              return `<button type="button" class="lc-n-item ${active?.id === n.id ? 'is-on' : ''}" data-nid="${n.id}">
                <div class="lc-n-itop"><strong>${esc(n.title || 'Tanpa judul')}</strong><small>${esc(n.updated || '')}</small></div>
                <p>${esc(shortPlain(n.body, 74))}</p>
                <span class="lc-n-tag"><i style="background:${c.color}"></i>${c.label}</span>
              </button>`;
            }).join('') || '<div class="lc-muted-empty">Belum ada catatan pada kategori ini.</div>'}
          </div>
        </div>
        <div class="lc-n-editor">
          ${active ? `
            <input class="lc-n-title-in" data-edit-title value="${esc(active.title)}" placeholder="Judul catatan…">
            <div class="lc-n-bar">
              <select data-edit-cat>${NOTE_CATS.map((c) => `<option value="${c.id}" ${active.cat === c.id ? 'selected' : ''}>${c.label}</option>`).join('')}</select>
              <button type="button" class="btn btn-sm btn-rose" data-del-note>Hapus</button>
            </div>
            <textarea class="lc-n-body-in" data-edit-body placeholder="Tulis strategi, hasil rapat, atau ide PT CBA di sini…">${esc(active.body)}</textarea>
          ` : '<div class="lc-muted-empty">Pilih atau buat catatan baru.</div>'}
        </div>
      </div>`;

    root.querySelector('[data-new-note]')?.addEventListener('click', () => {
      const n = { id: uid('n'), title: 'Catatan baru', body: '', cat: noteCat === 'all' ? 'strategi' : noteCat, updated: 'Baru saja' };
      LOCAL.notes.unshift(n); activeNoteId = n.id; saveLocal();
    });
    root.querySelectorAll('[data-ncat]').forEach((b) => b.addEventListener('click', () => { noteCat = b.dataset.ncat; renderNotes(); }));
    root.querySelectorAll('[data-nid]').forEach((b) => b.addEventListener('click', () => { activeNoteId = b.dataset.nid; renderNotes(); }));
    root.querySelector('[data-note-q]')?.addEventListener('input', renderNotes);
    root.querySelector('[data-edit-title]')?.addEventListener('input', (e) => { if (active) { active.title = e.target.value; localStorage.setItem(STORE_KEY, JSON.stringify(LOCAL)); } });
    root.querySelector('[data-edit-body]')?.addEventListener('input', (e) => { if (active) { active.body = e.target.value; localStorage.setItem(STORE_KEY, JSON.stringify(LOCAL)); } });
    root.querySelector('[data-edit-cat]')?.addEventListener('change', (e) => { if (active) { active.cat = e.target.value; saveLocal(); } });
    root.querySelector('[data-del-note]')?.addEventListener('click', () => {
      if (!active) return;
      LOCAL.notes = LOCAL.notes.filter((x) => x.id !== active.id);
      activeNoteId = LOCAL.notes[0]?.id || null;
      saveLocal();
    });
  }

  function renderFinanceAndTargets() {
    const root = document.getElementById('lc-money-root');
    if (!root) return;
    root.innerHTML = `
      <div class="lc-subhead">
        <span>Target pertumbuhan &amp; skala kerajaan PT Connect Base Asia</span>
        <button type="button" class="btn btn-primary" data-add-target>+ Tambah Target</button>
      </div>
      <div class="lc-book-grid">
        ${LOCAL.targets.map((g) => {
          const p = Math.min(100, Math.round((g.current / Math.max(1, g.target)) * 100));
          return `<article class="card lc-wish-card">
            <strong>${esc(g.title)}</strong>
            <div class="lc-bar"><i style="width:${p}%"></i></div>
            <div class="lc-wish-nums">${g.current} / ${g.target} ${esc(g.unit)} (${p}%)</div>
            <div class="lc-book-acts"><button type="button" class="btn btn-sm" data-ginc="${g.id}">+1 Progres</button></div>
          </article>`;
        }).join('')}
      </div>`;
    root.querySelectorAll('[data-ginc]').forEach((b) => b.addEventListener('click', () => {
      const g = LOCAL.targets.find((x) => x.id === b.dataset.ginc); if (g) { g.current += 1; saveLocal(); }
    }));
    root.querySelector('[data-add-target]')?.addEventListener('click', () => {
      const title = window.prompt('Nama target bisnis PT CBA:'); if (!title) return;
      const target = Number(window.prompt('Angka target:', '10') || 10);
      const unit = window.prompt('Satuan (mis. tenant, klien, video):', 'item') || 'item';
      LOCAL.targets.unshift({ id: uid('g'), title, current: 0, target: Math.max(1, target), unit }); saveLocal();
    });
  }

  function renderReviewReal() {
    const root = document.getElementById('lc-review-root');
    if (!root) return;
    const queue = Array.isArray(LIVE?.antrean_kerja) ? LIVE.antrean_kerja : [];
    const gates = Array.isArray(LIVE?.approval_gates) ? LIVE.approval_gates : [];
    const done = queue.filter((q) => q.done);
    const open = queue.filter((q) => !q.done);

    root.innerHTML = `
      <div class="lc-kpi-3">
        <div class="lc-kpi-card"><div class="lc-kpi-lbl">Tugas selesai</div><div class="lc-kpi-val is-green">${done.length}</div><div class="lc-kpi-sub">${open.length} masih terbuka</div></div>
        <div class="lc-kpi-card" data-jump="board"><div class="lc-kpi-lbl">Menunggu izin Anda</div><div class="lc-kpi-val ${gates.length ? 'is-amber' : ''}">${gates.length}</div><div class="lc-kpi-sub">approval gate pemilik</div></div>
        <div class="lc-kpi-card" data-jump="chat"><div class="lc-kpi-lbl">Total antrean kerja</div><div class="lc-kpi-val">${queue.length}</div><div class="lc-kpi-sub">lintas seluruh lini PT CBA</div></div>
      </div>
      <div class="lc-book-grid">
        <div class="card lc-bento-card">
          <div class="lc-bento-head"><strong>Selesai (${done.length})</strong></div>
          <div class="lc-task-list">${done.slice(0, 12).map((q) => `<div class="lc-task-item"><span class="is-green">✓</span><span class="lc-task-txt">${esc(shortPlain(q.task, 95))}</span><small>${esc(q.business_unit)}</small></div>`).join('') || '<div class="lc-muted-empty">Belum ada tugas selesai yang dimuat dari HQ.</div>'}</div>
        </div>
        <div class="card lc-bento-card">
          <div class="lc-bento-head"><strong>Belum selesai (${open.length})</strong><button type="button" class="lc-arrow" data-jump="board">→</button></div>
          <div class="lc-task-list">${open.slice(0, 12).map((q) => `<div class="lc-task-item"><span class="lc-radio"></span><span class="lc-task-txt">${esc(shortPlain(q.task, 95))}</span><small>${esc(q.business_unit)}</small></div>`).join('') || '<div class="lc-muted-empty">Semua tugas terbuka sudah tuntas!</div>'}</div>
        </div>
      </div>`;
    root.querySelectorAll('[data-jump]').forEach((el) => el.addEventListener('click', () => openTab(el.dataset.jump)));
  }

  function renderBackup() {
    const bk = document.getElementById('lc-backup-root');
    if (!bk) return;
    bk.innerHTML = `<div class="card lc-bento-card">
      <div class="lc-bento-head"><strong>Setelan &amp; Backup PT CBA HQ</strong></div>
      <p class="lc-date-line">Data bisnis &amp; agen diambil langsung dari server HQ dan Paperclip. Catatan &amp; target lokal dapat diunduh sebagai backup JSON kapan saja.</p>
      <div class="lc-book-acts">
        <button type="button" class="btn btn-primary" data-dl-json>Unduh Backup Catatan JSON</button>
        <button type="button" class="btn btn-rose" data-do-logout>Keluar dari Kantor</button>
      </div>
    </div>`;
    bk.querySelector('[data-dl-json]')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(LOCAL, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `pt-cba-catatan-${todayIso()}.json`; a.click();
    });
    bk.querySelector('[data-do-logout]')?.addEventListener('click', () => document.getElementById('btn-logout')?.click());
  }

  function renderAll() {
    renderBerandaReal();
    renderCalendar();
    renderNotes();
    renderFinanceAndTargets();
    renderReviewReal();
    renderBackup();
  }

  window.cbaSyncRealDashboard = (state) => {
    LIVE = state || null;
    renderAll();
  };

  window.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-qb-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        qbMode = btn.dataset.qbMode;
        document.querySelectorAll('[data-qb-mode]').forEach((b) => b.classList.toggle('is-on', b === btn));
        const inp = document.getElementById('lc-qb-input');
        if (inp) {
          inp.placeholder = qbMode === 'catatan' ? 'Tulis catatan rapat atau ide bisnis PT CBA…'
            : qbMode === 'target' ? 'Tambah target bisnis baru, mis. 50 tenant Izzistack…'
            : 'Beri perintah ke agen Paperclip / HQ…';
        }
      });
    });

    document.getElementById('lc-quick-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('lc-qb-input');
      const val = (inp?.value || '').trim();
      if (!val) return;
      if (qbMode === 'catatan') {
        const n = { id: uid('n'), title: val.slice(0, 60), body: val, cat: 'ide', updated: 'Baru saja' };
        LOCAL.notes.unshift(n); activeNoteId = n.id; saveLocal();
        openTab('catatan');
      } else if (qbMode === 'target') {
        LOCAL.targets.unshift({ id: uid('g'), title: val, current: 0, target: 10, unit: 'target' }); saveLocal();
        openTab('uang');
      } else {
        // Kirim langsung ke antrean HQ / Paperclip lewat #form-command yang sudah terautentikasi!
        const cmdIn = document.getElementById('cmd-input');
        const cmdForm = document.getElementById('form-command');
        if (cmdIn && cmdForm) {
          cmdIn.value = val;
          cmdForm.requestSubmit();
        }
      }
      inp.value = '';
    });

    renderAll();
  });
})();
