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

  const esc = (s) => String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const uid = (p) => p + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);

  const defaultStore = () => ({
    notes: [
      { id: 'n1', title: 'Prioritas Kerajaan PT CBA', body: '1. Daftar akun merchant Duitku PT agar Izzistack & Bittybe bisa menerima transaksi nyata.\n\n2. Pantau 45 agen Paperclip (6 CEO + 39 pekerja) agar tuntas per tiket tanpa tabrakan.\n\n3. Tinjau pratinjau Lumen Fidei & Kids Music sebelum publikasi.', cat: 'strategi', updated: 'Hari ini' },
      { id: 'n2', title: 'Ide Paket Affiliate & Produk Digital', body: 'Uji 1 paket produk digital (Paket Catat Jualan Rapi) sampai terjual dulu, baru buka mitra afiliasi.', cat: 'freelance', updated: 'Hari ini' },
    ],
    targets: [
      { id: 'g1', title: 'Toko Aktif Izzistack', current: 9, target: 50, unit: 'toko' },
      { id: 'g2', title: 'Video YouTube Lumen Fidei & Kids Music', current: 4, target: 30, unit: 'video' },
      { id: 'g3', title: 'Proyek Klien Freelance & AI', current: 1, target: 10, unit: 'proyek' },
    ],
  });

  let LOCAL = (() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return { ...defaultStore(), ...JSON.parse(raw) };
    } catch {}
    return defaultStore();
  })();

  let LIVE = null;
  let qbMode = 'perintah';
  let noteCat = 'all';
  let activeNoteId = LOCAL.notes[0]?.id || null;

  const saveLocal = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(LOCAL)); } catch {}
    renderAll();
  };
  const openTab = (tab) => document.querySelector(`.nav-btn[data-tab="${tab}"]`)?.click();

  const shortPlain = (txt, max = 95) => {
    const clean = String(txt || '').replace(/\[[^\]]+\]\s*/g, '').replace(/\s+/g, ' ').trim();
    return clean.length > max ? clean.slice(0, max - 1) + '…' : clean;
  };

  function renderBerandaReal() {
    const H = window.CBAHumanizer;
    const s = LIVE || {};
    const m = s.metrik || {};
    const izz = m.izzistack || {};
    const gates = Array.isArray(s.approval_gates) ? s.approval_gates : [];
    const queue = Array.isArray(s.antrean_kerja) ? s.antrean_kerja : [];
    const openQueue = queue.filter((q) => !q.done);
    const doneQueue = queue.filter((q) => q.done);
    const actions = Array.isArray(s.recent_actions) ? s.recent_actions : [];
    const liniCfg = s.lini_cfg?.lini || {};
    const activeUnits = Object.values(liniCfg).filter((x) => x?.status === 'aktif').length || 5;

    const bt = document.getElementById('lc-badge-tugas');
    if (bt) bt.textContent = gates.length ? String(gates.length) : '';

    const kpi = document.getElementById('lc-home-kpis');
    if (kpi) {
      kpi.innerHTML = `
        <div class="lc-kpi-card" data-jump="board">
          <div class="lc-kpi-lbl">Butuh keputusan Anda</div>
          <div class="lc-kpi-val ${gates.length ? 'is-amber' : 'is-green'}">${gates.length}</div>
          <div class="lc-kpi-sub">${gates.length ? 'klik untuk jawab & putuskan' : 'tidak ada yang tertahan'}</div>
        </div>
        <div class="lc-kpi-card" data-jump="business">
          <div class="lc-kpi-lbl">Lini bisnis PT CBA</div>
          <div class="lc-kpi-val">8 <small style="font-size:13px;color:var(--ink-muted)">(${activeUnits} aktif)</small></div>
          <div class="lc-kpi-sub">termasuk ClipForge AI · Paperclip</div>
        </div>
        <div class="lc-kpi-card" data-jump="business" data-jump-unit="izzistack">
          <div class="lc-kpi-lbl">Toko aktif Izzistack</div>
          <div class="lc-kpi-val is-green">${izz.tenant_aktif ?? (LIVE ? 0 : '—')}</div>
          <div class="lc-kpi-sub">${izz.faktur_terbuka ?? 0} faktur terbuka</div>
        </div>
        <div class="lc-kpi-card" data-jump="catatan">
          <div class="lc-kpi-lbl">Tugas selesai / terbuka</div>
          <div class="lc-kpi-val">${doneQueue.length} <small style="font-size:13px;color:var(--ink-muted)">/ ${openQueue.length}</small></div>
          <div class="lc-kpi-sub">biaya API AI: Rp0 (lokal)</div>
        </div>
      `;
      kpi.querySelectorAll('[data-jump]').forEach((el) => el.addEventListener('click', () => {
        if (el.dataset.jumpUnit && window.cbaOpenBusinessUnit) window.cbaOpenBusinessUnit(el.dataset.jumpUnit);
        else openTab(el.dataset.jump);
      }));
    }

    // Col 1: Keputusan Terpenting Hari Ini (bahasa awam 1 baris bersih!)
    const tList = document.getElementById('lc-today-tasks');
    const tCnt = document.getElementById('lc-today-count');
    if (tCnt) tCnt.textContent = String(gates.length);
    if (tList) {
      if (gates.length && H) {
        const parsed = gates.map((g) => H.parseGate(g));
        // Prioritize non-deferred gates first
        parsed.sort((a, b) => Number(a.isDeferred) - Number(b.isDeferred));
        tList.innerHTML = parsed.slice(0, 5).map((p) => `
          <div class="lc-task-item" data-jump-dec>
            <span class="lc-radio ${p.isDeferred ? '' : 'is-warn'}"></span>
            <span class="lc-task-txt">${esc(p.cleanTitle)}</span>
            <span class="lc-task-tag"><i style="background:${p.priorityTone === 'rose' ? '#fb7185' : p.isDeferred ? '#717886' : '#fbbf24'}"></i>${esc(p.unitLabel)}</span>
          </div>`).join('');
      } else if (openQueue.length) {
        tList.innerHTML = openQueue.slice(0, 5).map((q) => `
          <div class="lc-task-item" data-jump-dec>
            <span class="lc-radio"></span>
            <span class="lc-task-txt">${esc(shortPlain(q.task, 78))}</span>
            <span class="lc-task-tag"><i style="background:#60a5fa"></i>${esc(q.business_unit || 'PT CBA')}</span>
          </div>`).join('');
      } else {
        tList.innerHTML = '<div class="lc-muted-empty">Masuk untuk memuat daftar keputusan &amp; tugas riil dari HQ.</div>';
      }
      tList.querySelectorAll('[data-jump-dec]').forEach((el) => el.addEventListener('click', () => openTab('board')));
    }

    // Col 2: Peta 7 Perusahaan Otonom PT CBA (Klik langsung masuk Lini Bisnis!)
    const pulseEl = document.getElementById('lc-units-pulse');
    if (pulseEl && H) {
      const units = H.UNITS.filter((u) => u.id !== 'grup');
      pulseEl.innerHTML = units.map((u) => {
        const gCnt = gates.filter((g) => H.parseGate(g).unitId === u.id).length;
        const st = liniCfg[u.id]?.status || (u.id === 'affiliate' || u.id === 'kids_music' ? 'persiapan' : 'aktif');
        return `
          <button type="button" class="cba-pulse-row" data-open-unit="${u.id}">
            <span class="cba-pulse-left">
              <i class="cba-ut-dot ${st === 'aktif' ? 'is-green' : 'is-amber'}"></i>
              <strong>${esc(u.title)}</strong>
              <small>${esc(u.ceo)}</small>
            </span>
            <span class="cba-pulse-right">
              ${gCnt ? `<span class="cba-ut-warn">${gCnt} izin</span>` : `<span class="cba-ut-ok">${st === 'aktif' ? 'Jalan' : 'Siap'}</span>`}
            </span>
          </button>`;
      }).join('');
      pulseEl.querySelectorAll('[data-open-unit]').forEach((b) => b.addEventListener('click', () => {
        if (window.cbaOpenBusinessUnit) window.cbaOpenBusinessUnit(b.dataset.openUnit);
        else openTab('business');
      }));
    }

    // Col 3: Aktivitas Terbaru Kantor & Agen
    const feed = document.getElementById('lc-home-ideas');
    const fCnt = document.getElementById('lc-ideas-count');
    if (fCnt) fCnt.textContent = String(actions.length || LOCAL.notes.length);
    if (feed) {
      if (actions.length) {
        feed.innerHTML = actions.slice(0, 4).map((a) => `
          <button type="button" class="lc-idea-card" data-jump-act="chat">
            <strong>${esc(shortPlain(a.business_unit || a.agent_name || 'Kantor Grup', 42))}</strong>
            <span>${esc(shortPlain(a.summary || a.title || '', 86))}</span>
          </button>`).join('');
      } else {
        feed.innerHTML = LOCAL.notes.slice(0, 3).map((n) => `
          <button type="button" class="lc-idea-card" data-open-note="${n.id}">
            <strong>${esc(n.title)}</strong>
            <span>${esc(shortPlain(n.body, 86))}</span>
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
        <button type="button" class="btn btn-primary btn-sm" data-add-target>+ Tambah Target</button>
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
      const unit = window.prompt('Satuan (mis. toko, klien, video):', 'item') || 'item';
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
        <div class="lc-kpi-card" data-jump="board"><div class="lc-kpi-lbl">Menunggu keputusan Anda</div><div class="lc-kpi-val ${gates.length ? 'is-amber' : ''}">${gates.length}</div><div class="lc-kpi-sub">izin &amp; jawaban pemilik</div></div>
        <div class="lc-kpi-card" data-jump="business"><div class="lc-kpi-lbl">Total antrean kerja</div><div class="lc-kpi-val">${queue.length}</div><div class="lc-kpi-sub">lintas seluruh lini PT CBA</div></div>
      </div>
      <div class="lc-book-grid">
        <div class="card lc-bento-card">
          <div class="lc-bento-head"><strong>Selesai (${done.length})</strong></div>
          <div class="lc-task-list">${done.slice(0, 12).map((q) => `<div class="lc-task-item"><span class="is-green">✓</span><span class="lc-task-txt">${esc(shortPlain(q.task, 85))}</span><small>${esc(q.business_unit)}</small></div>`).join('') || '<div class="lc-muted-empty">Belum ada tugas selesai yang dimuat dari HQ.</div>'}</div>
        </div>
        <div class="card lc-bento-card">
          <div class="lc-bento-head"><strong>Belum selesai (${open.length})</strong><button type="button" class="lc-arrow" data-jump="board">→</button></div>
          <div class="lc-task-list">${open.slice(0, 12).map((q) => `<div class="lc-task-item"><span class="lc-radio"></span><span class="lc-task-txt">${esc(shortPlain(q.task, 85))}</span><small>${esc(q.business_unit)}</small></div>`).join('') || '<div class="lc-muted-empty">Semua tugas terbuka sudah tuntas!</div>'}</div>
        </div>
      </div>`;
    root.querySelectorAll('[data-jump]').forEach((el) => el.addEventListener('click', () => openTab(el.dataset.jump)));
  }

  function renderBackup() {
    const bk = document.getElementById('lc-backup-root');
    if (!bk) return;
    bk.innerHTML = `<div class="card lc-bento-card">
      <div class="lc-bento-head"><strong>Setelan &amp; Backup PT CBA HQ</strong></div>
      <p class="lc-date-line">Seluruh data bisnis, keputusan &amp; agen diambil langsung dari server HQ dan Paperclip. Catatan &amp; target lokal dapat diunduh sebagai backup JSON kapan saja.</p>
      <div class="lc-book-acts">
        <button type="button" class="btn btn-primary" data-dl-json>Unduh Backup Catatan JSON</button>
        <button type="button" class="btn btn-rose" data-do-logout>Keluar dari Kantor</button>
      </div>
    </div>`;
    bk.querySelector('[data-dl-json]')?.addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(LOCAL, null, 2)], { type: 'application/json' }));
      a.download = 'pt-cba-hq-backup.json';
      a.click();
    });
    bk.querySelector('[data-do-logout]')?.addEventListener('click', () => document.getElementById('btn-logout')?.click());
  }

  function initSubtabs() {
    document.querySelectorAll('[data-subtab-group]').forEach((group) => {
      const name = group.dataset.subtabGroup;
      group.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-subtab]');
        if (!btn) return;
        const target = btn.dataset.subtab;
        group.querySelectorAll('button[data-subtab]').forEach((b) => b.classList.toggle('is-on', b === btn));
        document.querySelectorAll(`[data-subpanel-group="${name}"]`).forEach((p) => {
          p.hidden = p.dataset.subpanel !== target;
        });
      });
    });
  }

  function bindQuickBar() {
    const form = document.getElementById('lc-quick-form');
    const input = document.getElementById('lc-qb-input');
    const pills = [...document.querySelectorAll('[data-qb-mode]')];
    const ph = {
      perintah: 'Tulis arahan langsung ke agen / HQ PT CBA…',
      catatan: 'Catat ide atau strategi bisnis PT CBA…',
      target: 'Tambah target baru, mis. 50 toko Izzistack…',
    };
    pills.forEach((b) => b.addEventListener('click', () => {
      qbMode = b.dataset.qbMode;
      pills.forEach((x) => x.classList.toggle('is-on', x === b));
      if (input) input.placeholder = ph[qbMode] || ph.perintah;
    }));
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = (input?.value || '').trim();
      if (!val) return;
      if (qbMode === 'perintah') {
        const cmd = document.getElementById('cmd-input');
        const cf = document.getElementById('form-command');
        if (cmd && cf) { cmd.value = val; cf.requestSubmit(); }
      } else if (qbMode === 'catatan') {
        const n = { id: uid('n'), title: val.slice(0, 60), body: val, cat: 'strategi', updated: 'Baru saja' };
        LOCAL.notes.unshift(n); activeNoteId = n.id; saveLocal(); openTab('catatan');
      } else {
        LOCAL.targets.unshift({ id: uid('g'), title: val, current: 0, target: 10, unit: 'item' });
        saveLocal(); openTab('uang');
      }
      if (input) input.value = '';
    });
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
    initSubtabs();
    bindQuickBar();
    renderAll();
  });
})();
