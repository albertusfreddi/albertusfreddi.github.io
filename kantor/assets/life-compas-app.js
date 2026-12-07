(() => {
  'use strict';

  const STORE_KEY = 'cba_life_compas_v1';
  const NOTE_CATS = [
    { id: 'kantor', label: 'Kantor', color: '#60a5fa' },
    { id: 'project', label: 'Project', color: '#a78bfa' },
    { id: 'pribadi', label: 'Pribadi', color: '#4ade80' },
    { id: 'ide', label: 'Ide', color: '#fb923c' },
    { id: 'todo', label: 'To-do', color: '#f472b6' },
    { id: 'link', label: 'Link & referensi', color: '#2dd4bf' },
    { id: 'belajar', label: 'Belajar', color: '#facc15' },
    { id: 'konten', label: 'Konten', color: '#f472b6' },
    { id: 'jurnal', label: 'Jurnal', color: '#818cf8' },
    { id: 'keuangan', label: 'Keuangan', color: '#a3e635' },
    { id: 'lainnya', label: 'Lainnya', color: '#94a3b8' },
  ];

  const todayIso = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const last7Days = () => {
    const out = [];
    const dayLetters = ['M', 'S', 'S', 'R', 'K', 'J', 'S'];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      out.push({
        iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
        num: d.getDate(),
        letter: dayLetters[d.getDay()],
      });
    }
    return out;
  };
  const fmtRp = (n) => 'Rp' + Math.round(Number(n || 0)).toLocaleString('id-ID');
  const esc = (s) => String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const uid = (p) => p + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);

  const defaultData = () => {
    const days = last7Days();
    const d0 = days[6].iso;
    return {
      tasks: [
        { id: 't1', text: 'Cek laporan harian Izzistack & Paperclip', tag: 'Kantor', color: '#60a5fa', done: false, date: d0 },
        { id: 't2', text: 'Review video Kids Music Suno & Lumen Fidei', tag: 'Konten', color: '#4ade80', done: false, date: d0 },
        { id: 't3', text: 'Tindak lanjut prospek & penawaran klien', tag: 'Project', color: '#fbbf24', done: false, date: d0 },
      ],
      notes: [
        { id: 'n1', title: 'Roadmap PT Connect Base Asia', body: 'Fokus minggu ini:\n- Izzistack stabilisasi produksi\n- Paperclip orkestrasi 45 agen (Codex + AGY)\n- YouTube Kids Music & Lumen Fidei', cat: 'kantor', updated: 'Hari ini' },
        { id: 'n2', title: 'Ide Produk Digital & Affiliate', body: 'Bundling template SOP UMKM + integrasi Duitku webhook otomatis.', cat: 'ide', updated: 'Hari ini' },
        { id: 'n3', title: 'Link referensi dashboard', body: 'Acuan desain gelap minimalis ala Life Compas + Ruang Chat Agen Paperclip.', cat: 'link', updated: 'Hari ini' },
      ],
      screenshots: [
        { id: 's1', title: 'Referensi UI Life Compas', desc: 'Sidebar lipat + Bento gelap + quick capture bar', cat: 'Ide', color: '#2b3048', date: d0 },
        { id: 's2', title: 'Alur Paperclip -> Codex/AGY', desc: 'Kantor -> Paperclip -> Agen -> Laporan Kantor', cat: 'Tutorial', color: '#1f4d3a', date: d0 },
        { id: 's3', title: 'Checklist Rilis Izzistack', desc: 'gerbang.cjs -> deploy:live -> verifikasi /api/health', cat: 'PR', color: '#5b2235', date: d0 },
      ],
      booksTarget: 12,
      books: [
        { id: 'b1', title: 'Atomic Habits', author: 'James Clear', page: 42, total: 320, status: 'reading', color: '#f47280' },
        { id: 'b2', title: 'Zero to One', author: 'Peter Thiel', page: 18, total: 210, status: 'reading', color: '#4ade80' },
        { id: 'b3', title: 'The Lean Startup', author: 'Eric Ries', page: 336, total: 336, status: 'done', color: '#60a5fa' },
      ],
      transactions: [
        { id: 'tx1', title: 'Operasional server & domain', type: 'out', amount: 450000, date: d0 },
        { id: 'tx2', title: 'Langganan klien SaaS', type: 'in', amount: 2500000, date: d0 },
      ],
      wishlists: [
        { id: 'w1', title: 'Upgrade workstation render 3D & AI lokal', kind: 'Kebutuhan', urgency: 'Segera', saved: 8500000, target: 25000000, deadline: 'Okt 2026' },
        { id: 'w2', title: 'Dana cadangan operasional PT CBA 6 bulan', kind: 'Kebutuhan', urgency: 'Mendesak', saved: 42000000, target: 120000000, deadline: 'Des 2026' },
      ],
      habits: [
        { id: 'h1', name: 'Review laporan agen Paperclip', checks: [days[4].iso, days[5].iso, days[6].iso] },
        { id: 'h2', name: 'Olahraga / jalan pagi 30 menit', checks: [days[3].iso, days[5].iso, days[6].iso] },
        { id: 'h3', name: 'Baca buku 20 menit', checks: [days[5].iso, days[6].iso] },
      ],
      targets: [
        { id: 'g1', title: '50 Tenant Aktif Izzistack', current: 12, target: 50, unit: 'tenant' },
        { id: 'g2', title: '30 Video Kids Music & Lumen Fidei tayang', current: 8, target: 30, unit: 'video' },
      ],
      trash: [],
    };
  };

  let DB = (() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return { ...defaultData(), ...JSON.parse(raw) };
    } catch {}
    return defaultData();
  })();

  const save = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(DB)); } catch {}
    renderAll();
  };

  let qbMode = 'tugas'; // tugas | catatan | uang
  let noteCat = 'all';
  let activeNoteId = DB.notes[0]?.id || null;
  let shotCat = 'Semua';
  let bookTab = 'reading';
  let moneyTab = 'wishlist'; // transaksi | wishlist
  let moneyFilter = 'Semua';

  const openTab = (tab) => document.querySelector(`.nav-btn[data-tab="${tab}"]`)?.click();

  function renderBadges() {
    const openTasks = DB.tasks.filter((t) => !t.done).length;
    const today = todayIso();
    const pendingHabits = DB.habits.filter((h) => !(h.checks || []).includes(today)).length;
    const bt = document.getElementById('lc-badge-tugas');
    if (bt) bt.textContent = openTasks || '';
    const bh = document.getElementById('lc-badge-habit');
    if (bh) bh.textContent = pendingHabits || '';
  }

  function renderBerandaWidgets() {
    const today = todayIso();
    const openTasks = DB.tasks.filter((t) => !t.done);
    const doneTasks = DB.tasks.filter((t) => t.done);
    const monthOut = DB.transactions.filter((t) => t.type === 'out').reduce((s, x) => s + Number(x.amount || 0), 0);
    const habitsDone = DB.habits.filter((h) => (h.checks || []).includes(today)).length;

    const kpi = document.getElementById('lc-home-kpis');
    if (kpi) {
      kpi.innerHTML = `
        <div class="lc-kpi-card" data-jump="board"><div class="lc-kpi-lbl">Tugas belum dicentang</div><div class="lc-kpi-val">${openTasks.length}</div><div class="lc-kpi-sub">minggu ini</div></div>
        <div class="lc-kpi-card" data-jump="review"><div class="lc-kpi-lbl">Selesai minggu ini</div><div class="lc-kpi-val is-green">${doneTasks.length}</div><div class="lc-kpi-sub">semua peran</div></div>
        <div class="lc-kpi-card" data-jump="uang"><div class="lc-kpi-lbl">Pengeluaran bulan ini</div><div class="lc-kpi-val">${fmtRp(monthOut)}</div><div class="lc-kpi-sub">catatan uang</div></div>
        <div class="lc-kpi-card" data-jump="habit"><div class="lc-kpi-lbl">Habit hari ini</div><div class="lc-kpi-val">${habitsDone}/${DB.habits.length}</div><div class="lc-kpi-sub">${habitsDone === DB.habits.length ? 'semua selesai' : 'belum semua'}</div></div>
      `;
      kpi.querySelectorAll('[data-jump]').forEach((el) => el.addEventListener('click', () => openTab(el.dataset.jump)));
    }

    const tList = document.getElementById('lc-today-tasks');
    const tCnt = document.getElementById('lc-today-count');
    if (tCnt) tCnt.textContent = String(openTasks.length);
    if (tList) {
      if (!openTasks.length) {
        tList.innerHTML = '<div class="lc-muted-empty">Semua tugas selesai. Tambah tugas lewat kotak atas.</div>';
      } else {
        tList.innerHTML = openTasks.slice(0, 6).map((t) => `
          <div class="lc-task-item" data-toggle-task="${t.id}">
            <span class="lc-radio"></span>
            <span class="lc-task-txt">${esc(t.text)}</span>
            <span class="lc-task-tag"><i style="background:${t.color || '#60a5fa'}"></i>${esc(t.tag || 'Kantor')}</span>
          </div>`).join('');
        tList.querySelectorAll('[data-toggle-task]').forEach((el) => {
          el.addEventListener('click', () => {
            const item = DB.tasks.find((x) => x.id === el.dataset.toggleTask);
            if (item) { item.done = !item.done; save(); }
          });
        });
      }
    }

    const ideas = document.getElementById('lc-home-ideas');
    const iCnt = document.getElementById('lc-ideas-count');
    if (iCnt) iCnt.textContent = String(DB.notes.length);
    if (ideas) {
      ideas.innerHTML = DB.notes.slice(0, 4).map((n) => `
        <button type="button" class="lc-idea-card" data-open-note="${n.id}">
          <strong>${esc(n.title)}</strong>
          <span>${esc((n.body || '').replace(/\s+/g, ' ').slice(0, 68))}</span>
        </button>`).join('');
      ideas.querySelectorAll('[data-open-note]').forEach((b) => {
        b.addEventListener('click', () => { activeNoteId = b.dataset.openNote; openTab('catatan'); renderNotes(); });
      });
    }
  }

  function renderNotes() {
    const root = document.getElementById('lc-notes-root');
    if (!root) return;
    const q = (root.querySelector('[data-note-q]')?.value || '').trim().toLowerCase();
    const list = DB.notes.filter((n) => (noteCat === 'all' || n.cat === noteCat) && (!q || (n.title + ' ' + n.body).toLowerCase().includes(q)));
    const active = DB.notes.find((n) => n.id === activeNoteId) || list[0] || null;
    if (active) activeNoteId = active.id;

    root.innerHTML = `
      <div class="lc-notes-grid">
        <aside class="lc-n-cats">
          <div class="lc-n-head"><span>Kategori</span><button type="button" class="lc-mini-plus" data-new-note>+</button></div>
          <button type="button" class="lc-n-cat ${noteCat === 'all' ? 'is-on' : ''}" data-ncat="all"><span>Semua</span><b>${DB.notes.length}</b></button>
          ${NOTE_CATS.map((c) => {
            const cnt = DB.notes.filter((n) => n.cat === c.id).length;
            return `<button type="button" class="lc-n-cat ${noteCat === c.id ? 'is-on' : ''}" data-ncat="${c.id}"><span><i style="background:${c.color}"></i>${c.label}</span><b>${cnt}</b></button>`;
          }).join('')}
        </aside>
        <div class="lc-n-list">
          <input type="search" class="lc-n-search" data-note-q value="${esc(q)}" placeholder="Cari catatan">
          <div class="lc-n-items">
            ${list.map((n) => {
              const c = NOTE_CATS.find((x) => x.id === n.cat) || NOTE_CATS[0];
              return `<button type="button" class="lc-n-item ${active?.id === n.id ? 'is-on' : ''}" data-nid="${n.id}">
                <div class="lc-n-itop"><strong>${esc(n.title || 'Tanpa judul')}</strong><small>${esc(n.updated || '')}</small></div>
                <p>${esc((n.body || '').replace(/\s+/g, ' ').slice(0, 72))}</p>
                <span class="lc-n-tag"><i style="background:${c.color}"></i>${c.label}</span>
              </button>`;
            }).join('') || '<div class="lc-muted-empty">Belum ada catatan.</div>'}
          </div>
        </div>
        <div class="lc-n-editor">
          ${active ? `
            <input class="lc-n-title-in" data-edit-title value="${esc(active.title)}" placeholder="Judul catatan…">
            <div class="lc-n-bar">
              <select data-edit-cat>${NOTE_CATS.map((c) => `<option value="${c.id}" ${active.cat === c.id ? 'selected' : ''}>${c.label}</option>`).join('')}</select>
              <button type="button" class="btn btn-sm btn-rose" data-del-note>Hapus</button>
            </div>
            <textarea class="lc-n-body-in" data-edit-body placeholder="Tulis ide kamu di sini…">${esc(active.body)}</textarea>
          ` : '<div class="lc-muted-empty">Pilih atau buat catatan baru.</div>'}
        </div>
      </div>`;

    root.querySelector('[data-new-note]')?.addEventListener('click', () => {
      const n = { id: uid('n'), title: 'Catatan baru', body: '', cat: noteCat === 'all' ? 'ide' : noteCat, updated: 'Baru saja' };
      DB.notes.unshift(n); activeNoteId = n.id; save();
    });
    root.querySelectorAll('[data-ncat]').forEach((b) => b.addEventListener('click', () => { noteCat = b.dataset.ncat; renderNotes(); }));
    root.querySelectorAll('[data-nid]').forEach((b) => b.addEventListener('click', () => { activeNoteId = b.dataset.nid; renderNotes(); }));
    root.querySelector('[data-note-q]')?.addEventListener('input', renderNotes);
    root.querySelector('[data-edit-title]')?.addEventListener('input', (e) => { if (active) { active.title = e.target.value; localStorage.setItem(STORE_KEY, JSON.stringify(DB)); } });
    root.querySelector('[data-edit-body]')?.addEventListener('input', (e) => { if (active) { active.body = e.target.value; localStorage.setItem(STORE_KEY, JSON.stringify(DB)); } });
    root.querySelector('[data-edit-cat]')?.addEventListener('change', (e) => { if (active) { active.cat = e.target.value; save(); } });
    root.querySelector('[data-del-note]')?.addEventListener('click', () => {
      if (!active) return;
      DB.trash.unshift({ type: 'Catatan', title: active.title, date: todayIso() });
      DB.notes = DB.notes.filter((x) => x.id !== active.id);
      activeNoteId = DB.notes[0]?.id || null;
      save();
    });
  }

  function renderScreenshots() {
    const root = document.getElementById('lc-shots-root');
    if (!root) return;
    const cats = ['Semua', 'Ide', 'Tutorial', 'PR'];
    const items = DB.screenshots.filter((s) => shotCat === 'Semua' || s.cat === shotCat);
    root.innerHTML = `
      <div class="lc-subhead">
        <span>${DB.screenshots.length} tersimpan</span>
        <button type="button" class="btn btn-primary" data-add-shot>+ Simpan Referensi</button>
      </div>
      <div class="lc-pills">${cats.map((c) => `<button type="button" class="lc-pill ${shotCat === c ? 'is-on' : ''}" data-scat="${c}">${c}</button>`).join('')}</div>
      <div class="lc-shot-grid">
        ${items.map((s) => `
          <article class="lc-shot-card">
            <div class="lc-shot-preview" style="background:${s.color || '#252936'}">
              <strong>${esc(s.title)}</strong>
              <p>${esc(s.desc)}</p>
            </div>
            <div class="lc-shot-foot">
              <span class="lc-badge-mini">${esc(s.cat)}</span>
              <h4>${esc(s.title)}</h4>
              <small>${esc(s.date)}</small>
            </div>
          </article>`).join('')}
      </div>`;
    root.querySelectorAll('[data-scat]').forEach((b) => b.addEventListener('click', () => { shotCat = b.dataset.scat; renderScreenshots(); }));
    root.querySelector('[data-add-shot]')?.addEventListener('click', () => {
      const title = window.prompt('Judul screenshot / referensi:');
      if (!title) return;
      const desc = window.prompt('Catatan singkat:') || '';
      const palette = ['#2b3048', '#1f4d3a', '#5b2235', '#3d331d', '#1e3a4c'];
      DB.screenshots.unshift({ id: uid('s'), title, desc, cat: shotCat === 'Semua' ? 'Ide' : shotCat, color: palette[DB.screenshots.length % palette.length], date: todayIso() });
      save();
    });
  }

  function renderCalendarFull() {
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

  function renderBooks() {
    const root = document.getElementById('lc-books-root');
    if (!root) return;
    const doneCnt = DB.books.filter((b) => b.status === 'done').length;
    const readCnt = DB.books.filter((b) => b.status === 'reading').length;
    const pct = Math.min(100, Math.round((doneCnt / Math.max(1, DB.booksTarget)) * 100));
    const list = DB.books.filter((b) => bookTab === 'all' || b.status === bookTab);
    root.innerHTML = `
      <div class="lc-subhead">
        <span>${DB.books.length} buku · ${readCnt} sedang dibaca · ${doneCnt} selesai tahun ini</span>
        <button type="button" class="btn btn-primary" data-add-book>+ Buku</button>
      </div>
      <div class="card lc-target-banner">
        <div class="lc-kpi-lbl">Target baca ${new Date().getFullYear()}</div>
        <div class="lc-target-num"><strong>${doneCnt}</strong> <span>/ ${DB.booksTarget} buku</span></div>
        <div class="lc-bar"><i style="width:${pct}%"></i></div>
        <small>Kurang ${Math.max(0, DB.booksTarget - doneCnt)} buku lagi</small>
      </div>
      <div class="lc-pills">
        <button type="button" class="lc-pill ${bookTab === 'reading' ? 'is-on' : ''}" data-btab="reading">Sedang dibaca ${readCnt}</button>
        <button type="button" class="lc-pill ${bookTab === 'done' ? 'is-on' : ''}" data-btab="done">Selesai ${doneCnt}</button>
        <button type="button" class="lc-pill ${bookTab === 'all' ? 'is-on' : ''}" data-btab="all">Semua ${DB.books.length}</button>
      </div>
      <div class="lc-book-grid">
        ${list.map((b) => {
          const bp = Math.min(100, Math.round((b.page / Math.max(1, b.total)) * 100));
          const ini = b.title.split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
          return `<article class="card lc-book-card">
            <div class="lc-book-cover" style="background:${b.color || '#4ade80'}">${esc(ini)}</div>
            <div class="lc-book-body">
              <strong>${esc(b.title)}</strong>
              <small>${esc(b.author)}</small>
              <div class="lc-bar"><i style="width:${bp}%"></i></div>
              <div class="lc-book-meta">Hal. ${b.page} / ${b.total} · ${bp}%</div>
              <div class="lc-book-acts">
                <button type="button" class="btn btn-sm" data-bstep="${b.id}">+10 Hal</button>
                <button type="button" class="btn btn-sm" data-bdone="${b.id}">${b.status === 'done' ? 'Baca lagi' : 'Tandai selesai'}</button>
              </div>
            </div>
          </article>`;
        }).join('')}
      </div>`;
    root.querySelectorAll('[data-btab]').forEach((b) => b.addEventListener('click', () => { bookTab = b.dataset.btab; renderBooks(); }));
    root.querySelector('[data-add-book]')?.addEventListener('click', () => {
      const title = window.prompt('Judul buku:'); if (!title) return;
      const author = window.prompt('Penulis:') || 'Anonim';
      const total = Number(window.prompt('Total halaman:', '250') || 250);
      DB.books.unshift({ id: uid('b'), title, author, page: 0, total: Math.max(1, total), status: 'reading', color: '#a78bfa' });
      save();
    });
    root.querySelectorAll('[data-bstep]').forEach((b) => b.addEventListener('click', () => {
      const item = DB.books.find((x) => x.id === b.dataset.bstep);
      if (item) { item.page = Math.min(item.total, item.page + 10); if (item.page >= item.total) item.status = 'done'; save(); }
    }));
    root.querySelectorAll('[data-bdone]').forEach((b) => b.addEventListener('click', () => {
      const item = DB.books.find((x) => x.id === b.dataset.bdone);
      if (item) { item.status = item.status === 'done' ? 'reading' : 'done'; if (item.status === 'done') item.page = item.total; save(); }
    }));
  }

  function renderMoney() {
    const root = document.getElementById('lc-money-root');
    if (!root) return;
    const totSaved = DB.wishlists.reduce((s, w) => s + Number(w.saved || 0), 0);
    const totNeed = DB.wishlists.reduce((s, w) => s + Math.max(0, Number(w.target || 0) - Number(w.saved || 0)), 0);
    const perMonth = Math.round(totNeed / 12);
    const wList = DB.wishlists.filter((w) => moneyFilter === 'Semua' || w.kind === moneyFilter);

    root.innerHTML = `
      <div class="lc-subhead">
        <div class="lc-pills">
          <button type="button" class="lc-pill ${moneyTab === 'transaksi' ? 'is-on' : ''}" data-mtab="transaksi">Transaksi</button>
          <button type="button" class="lc-pill ${moneyTab === 'wishlist' ? 'is-on' : ''}" data-mtab="wishlist">Wishlist &amp; Tabungan</button>
        </div>
        <button type="button" class="btn btn-primary" data-add-money>${moneyTab === 'wishlist' ? '+ Wishlist' : '+ Transaksi'}</button>
      </div>
      <div class="lc-kpi-3">
        <div class="lc-kpi-card"><div class="lc-kpi-lbl">Terkumpul</div><div class="lc-kpi-val is-green">${fmtRp(totSaved)}</div></div>
        <div class="lc-kpi-card"><div class="lc-kpi-lbl">Kurang</div><div class="lc-kpi-val">${fmtRp(totNeed)}</div></div>
        <div class="lc-kpi-card"><div class="lc-kpi-lbl">Perlu per bulan</div><div class="lc-kpi-val">${fmtRp(perMonth)}</div><div class="lc-kpi-sub">dari ${DB.wishlists.length} target aktif</div></div>
      </div>
      ${moneyTab === 'wishlist' ? `
        <div class="lc-pills">${['Semua', 'Kebutuhan', 'Keinginan'].map((f) => `<button type="button" class="lc-pill ${moneyFilter === f ? 'is-on' : ''}" data-mf="${f}">${f}</button>`).join('')}</div>
        <div class="lc-book-grid">
          ${wList.map((w) => {
            const p = Math.min(100, Math.round((w.saved / Math.max(1, w.target)) * 100));
            return `<article class="card lc-wish-card">
              <strong>${esc(w.title)}</strong>
              <div class="lc-wish-tags"><span>${esc(w.kind)}</span><span class="is-urg">${esc(w.urgency)}</span></div>
              <div class="lc-bar"><i style="width:${p}%"></i></div>
              <div class="lc-wish-nums">${fmtRp(w.saved)} dari ${fmtRp(w.target)} (${p}%)</div>
              <small>Tenggat ${esc(w.deadline)} · kurang ${fmtRp(Math.max(0, w.target - w.saved))}</small>
              <div class="lc-book-acts"><button type="button" class="btn btn-primary btn-sm" data-setor="${w.id}">+ Setor</button></div>
            </article>`;
          }).join('')}
        </div>
      ` : `
        <div class="card lc-bento-card">
          ${DB.transactions.map((tx) => `<div class="lc-task-item"><span class="lc-task-txt">${esc(tx.title)}</span><strong class="${tx.type === 'in' ? 'is-green' : ''}">${tx.type === 'in' ? '+' : '-'}${fmtRp(tx.amount)}</strong></div>`).join('')}
        </div>
      `}`;

    root.querySelectorAll('[data-mtab]').forEach((b) => b.addEventListener('click', () => { moneyTab = b.dataset.mtab; renderMoney(); }));
    root.querySelectorAll('[data-mf]').forEach((b) => b.addEventListener('click', () => { moneyFilter = b.dataset.mf; renderMoney(); }));
    root.querySelectorAll('[data-setor]').forEach((b) => b.addEventListener('click', () => {
      const w = DB.wishlists.find((x) => x.id === b.dataset.setor);
      const amt = Number(window.prompt(`Nominal setor untuk "${w?.title}":`, '1000000') || 0);
      if (w && amt > 0) { w.saved += amt; save(); }
    }));
    root.querySelector('[data-add-money]')?.addEventListener('click', () => {
      if (moneyTab === 'wishlist') {
        const title = window.prompt('Nama wishlist / tabungan:'); if (!title) return;
        const target = Number(window.prompt('Target nominal (Rp):', '10000000') || 0);
        if (target > 0) { DB.wishlists.unshift({ id: uid('w'), title, kind: 'Kebutuhan', urgency: 'Segera', saved: 0, target, deadline: '2026' }); save(); }
      } else {
        const title = window.prompt('Keterangan transaksi:'); if (!title) return;
        const amount = Number(window.prompt('Nominal pengeluaran (Rp):', '100000') || 0);
        if (amount > 0) { DB.transactions.unshift({ id: uid('tx'), title, type: 'out', amount, date: todayIso() }); save(); }
      }
    });
  }

  function renderHabits() {
    const root = document.getElementById('lc-habits-root');
    if (!root) return;
    const days = last7Days();
    root.innerHTML = `
      <div class="lc-subhead">
        <span>7 hari terakhir. Ketuk kotak untuk mengisi atau membatalkan.</span>
        <button type="button" class="btn btn-primary" data-add-habit>Habit baru</button>
      </div>
      <div class="card lc-habit-box">
        <div class="lc-h-head"><span></span><div class="lc-h-days">${days.map((d) => `<span>${d.letter}</span>`).join('')}</div></div>
        ${DB.habits.map((h) => {
          const checks = new Set(h.checks || []);
          const count7 = days.filter((d) => checks.has(d.iso)).length;
          return `<div class="lc-h-row">
            <div><strong>${esc(h.name)}</strong><small>${count7}/7 hari</small></div>
            <div class="lc-h-days">
              ${days.map((d) => `<button type="button" class="lc-h-cell ${checks.has(d.iso) ? 'is-on' : ''}" data-htog="${h.id}|${d.iso}">${d.num}</button>`).join('')}
            </div>
          </div>`;
        }).join('')}
      </div>
      <div class="lc-pills">
        ${['Olahraga', 'Belajar', 'Membaca', 'Tidur cukup'].map((p) => `<button type="button" class="lc-pill" data-qhabit="${p}">+ ${p}</button>`).join('')}
      </div>`;
    root.querySelectorAll('[data-htog]').forEach((b) => b.addEventListener('click', () => {
      const [hid, iso] = b.dataset.htog.split('|');
      const h = DB.habits.find((x) => x.id === hid);
      if (!h) return;
      h.checks = Array.isArray(h.checks) ? h.checks : [];
      if (h.checks.includes(iso)) h.checks = h.checks.filter((x) => x !== iso);
      else h.checks.push(iso);
      save();
    }));
    root.querySelector('[data-add-habit]')?.addEventListener('click', () => {
      const name = window.prompt('Nama habit baru:'); if (name) { DB.habits.push({ id: uid('h'), name, checks: [] }); save(); }
    });
    root.querySelectorAll('[data-qhabit]').forEach((b) => b.addEventListener('click', () => {
      DB.habits.push({ id: uid('h'), name: b.dataset.qhabit, checks: [todayIso()] }); save();
    }));
  }

  function renderTargets() {
    const root = document.getElementById('lc-targets-root');
    if (!root) return;
    root.innerHTML = `
      <div class="lc-subhead"><span>Target strategis pribadi &amp; perusahaan</span><button type="button" class="btn btn-primary" data-add-target>+ Target</button></div>
      <div class="lc-book-grid">
        ${DB.targets.map((g) => {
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
      const g = DB.targets.find((x) => x.id === b.dataset.ginc); if (g) { g.current += 1; save(); }
    }));
    root.querySelector('[data-add-target]')?.addEventListener('click', () => {
      const title = window.prompt('Nama target:'); if (!title) return;
      const target = Number(window.prompt('Angka target:', '10') || 10);
      DB.targets.unshift({ id: uid('g'), title, current: 0, target: Math.max(1, target), unit: 'item' }); save();
    });
  }

  function renderReview() {
    const root = document.getElementById('lc-review-root');
    if (!root) return;
    const done = DB.tasks.filter((t) => t.done);
    const open = DB.tasks.filter((t) => !t.done);
    const days = last7Days();
    const totalSlots = Math.max(1, DB.habits.length * 7);
    const hitSlots = DB.habits.reduce((s, h) => s + days.filter((d) => (h.checks || []).includes(d.iso)).length, 0);
    const habitPct = Math.round((hitSlots / totalSlots) * 100);
    const outSum = DB.transactions.filter((t) => t.type === 'out').reduce((s, x) => s + Number(x.amount || 0), 0);

    root.innerHTML = `
      <div class="lc-kpi-3">
        <div class="lc-kpi-card"><div class="lc-kpi-lbl">Tugas selesai</div><div class="lc-kpi-val">${done.length}</div><div class="lc-kpi-sub">${open.length} masih terbuka</div></div>
        <div class="lc-kpi-card"><div class="lc-kpi-lbl">Habit</div><div class="lc-kpi-val">${habitPct}%</div><div class="lc-kpi-sub">dari target harian</div></div>
        <div class="lc-kpi-card"><div class="lc-kpi-lbl">Keluar</div><div class="lc-kpi-val">${fmtRp(outSum)}</div><div class="lc-kpi-sub">catatan uang</div></div>
      </div>
      <div class="lc-book-grid">
        <div class="card lc-bento-card">
          <div class="lc-bento-head"><strong>Selesai minggu ini (${done.length})</strong></div>
          <div class="lc-task-list">${done.map((t) => `<div class="lc-task-item"><span class="is-green">✓</span><span class="lc-task-txt">${esc(t.text)}</span><small>${esc(t.tag)}</small></div>`).join('') || '<div class="lc-muted-empty">Belum ada yang ditandai selesai.</div>'}</div>
        </div>
        <div class="card lc-bento-card">
          <div class="lc-bento-head"><strong>Belum selesai (${open.length})</strong></div>
          <div class="lc-task-list">${open.map((t) => `<div class="lc-task-item"><span class="lc-radio"></span><span class="lc-task-txt">${esc(t.text)}</span><small>${esc(t.tag)}</small></div>`).join('') || '<div class="lc-muted-empty">Semua tugas tuntas!</div>'}</div>
        </div>
      </div>`;
  }

  function renderTrashAndBackup() {
    const tr = document.getElementById('lc-trash-root');
    if (tr) {
      tr.innerHTML = `<div class="card lc-bento-card">
        <div class="lc-bento-head"><strong>Sampah (${DB.trash.length})</strong><button type="button" class="btn btn-sm" data-empty-trash>Kosongkan</button></div>
        ${DB.trash.map((x) => `<div class="lc-task-item"><span class="lc-task-txt">[${esc(x.type)}] ${esc(x.title)}</span><small>${esc(x.date)}</small></div>`).join('') || '<div class="lc-muted-empty">Sampah kosong.</div>'}
      </div>`;
      tr.querySelector('[data-empty-trash]')?.addEventListener('click', () => { DB.trash = []; save(); });
    }
    const bk = document.getElementById('lc-backup-root');
    if (bk) {
      bk.innerHTML = `<div class="card lc-bento-card">
        <div class="lc-bento-head"><strong>Setelan &amp; Backup Lokal</strong></div>
        <p class="lc-date-line">Semua catatan, habit, buku, wishlist, dan tugas tersimpan di browser Anda. Unduh JSON untuk backup kapan saja.</p>
        <div class="lc-book-acts">
          <button type="button" class="btn btn-primary" data-dl-json>Unduh Backup JSON</button>
          <button type="button" class="btn btn-rose" data-do-logout>Keluar dari Kantor</button>
        </div>
      </div>`;
      bk.querySelector('[data-dl-json]')?.addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(DB, null, 2)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `cba-life-compas-${todayIso()}.json`; a.click();
      });
      bk.querySelector('[data-do-logout]')?.addEventListener('click', () => document.getElementById('btn-logout')?.click());
    }
  }

  function renderAll() {
    renderBadges();
    renderBerandaWidgets();
    renderCalendarFull();
    renderNotes();
    renderScreenshots();
    renderBooks();
    renderMoney();
    renderHabits();
    renderTargets();
    renderReview();
    renderTrashAndBackup();
  }

  window.addEventListener('DOMContentLoaded', () => {
    // Quick capture mode switcher (Tugas | Catatan | Uang)
    document.querySelectorAll('[data-qb-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        qbMode = btn.dataset.qbMode;
        document.querySelectorAll('[data-qb-mode]').forEach((b) => b.classList.toggle('is-on', b === btn));
        const inp = document.getElementById('lc-qb-input');
        if (inp) {
          inp.placeholder = qbMode === 'catatan' ? 'Tulis catatan atau ide cepat…'
            : qbMode === 'uang' ? 'Catat pengeluaran, mis. Kopi 35000'
            : 'Tugas baru, mis. kirim penawaran besok…';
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
        DB.notes.unshift(n); activeNoteId = n.id;
      } else if (qbMode === 'uang') {
        const m = val.match(/(\d[\d.,]*)/);
        const amt = m ? Number(m[1].replace(/[.,]/g, '')) : 0;
        DB.transactions.unshift({ id: uid('tx'), title: val, type: 'out', amount: amt, date: todayIso() });
      } else {
        DB.tasks.unshift({ id: uid('t'), text: val, tag: 'Kantor', color: '#60a5fa', done: false, date: todayIso() });
      }
      inp.value = '';
      save();
    });

    renderAll();
  });
})();
