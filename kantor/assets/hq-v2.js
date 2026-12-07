(() => {
  'use strict';

  const STATE = {
    token: sessionStorage.getItem('executive_session_token') || '',
    username: '',
    currentAuthUser: '',
    data: null,
    sosmedData: null,
    youtubeSeri: null,
    activeSeason: 's1',
    activeTab: 'overview',
    queueFilter: 'open',
    gateUnitFilter: 'all',
    refreshTimer: null,
  };

  const TAB_META = {
    overview: ['Beranda', ''],
    board: ['Keputusan Anda', 'Semua hal yang butuh izin atau jawaban Anda, ditulis singkat per paragraf'],
    business: ['Lini Bisnis', '8 perusahaan otonom PT CBA (Paperclip + MetaGPT): kekurangan, target, kerja AI & keputusan per lini'],
    chat: ['Ruang Kerja AI', 'Diskusi live 45 agen Paperclip, papan Kanban & status routing model'],
    uang: ['Keuangan & Target', 'Anggaran riil (/api/anggaran) & target pertumbuhan PT CBA'],
    media: ['Media & Konten', 'YouTube Katolik Lumen Fidei, Kids Music, Sosmed & Clipping'],
    catatan: ['Catatan & Review', 'Catatan strategi per lini, review mingguan & kalender operasional'],
    setelan: ['Setelan & Backup', 'Backup catatan & sesi keamanan eksekutif'],
  };
  let paperclipChat = null;

  const $ = (id) => document.getElementById(id);

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 3200);
  }

  function showAuthAlert(msg, type = 'error') {
    const el = $('auth-alert');
    if (!el) return;
    el.textContent = msg;
    el.className = `auth-alert show ${type}`;
  }

  function clearAuthAlert() {
    const el = $('auth-alert');
    if (el) el.className = 'auth-alert';
  }

  function getApiBaseUrl() {
    const meta = document.querySelector('meta[name="cba-api-base"]')?.getAttribute('content') || '';
    const raw = (window.CBA_API_BASE || meta || localStorage.getItem('cba_api_base') || '').trim().replace(/\/+$/, '');
    if (!raw) return '';
    if (/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(raw) || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(raw)) {
      return raw;
    }
    return '';
  }

  function resolveApiUrl(url) {
    const base = getApiBaseUrl();
    return base && url.startsWith('/') ? `${base}${url}` : url;
  }

  async function apiFetch(url, { raw = false, ...opts } = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    if (STATE.token) {
      headers['Authorization'] = `Bearer ${STATE.token}`;
    }
    const resp = await fetch(resolveApiUrl(url), { ...opts, headers });
    if (resp.status === 401 && !url.startsWith('/api/auth/') && url !== '/api/brankas/buka') {
      lockOffice('Sesi kedaluwarsa. Silakan login kembali.');
      throw new Error('Unauthorized');
    }
    return raw ? resp : resp.json();
  }

  function formatIdr(n) {
    if (n === null || n === undefined || Number.isNaN(Number(n))) return 'Rp 0';
    return 'Rp ' + Number(n).toLocaleString('id-ID');
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function startClock() {
    const update = () => {
      const el = $('clock-wib');
      if (!el) return;
      const now = new Date();
      el.textContent = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) + ' WIB';
    };
    update();
    setInterval(update, 30000);
  }

  function lockOffice(msg) {
    updateBusinessReview?.clearFounder();
    STATE.token = '';
    sessionStorage.removeItem('executive_session_token');
    document.body.classList.add('auth-locked');
    $('auth-security-gate')?.classList.remove('unlocked');
    $('auth-step-1').style.display = 'block';
    $('auth-step-2').style.display = 'none';
    if (STATE.refreshTimer) clearInterval(STATE.refreshTimer);
    if (msg) showAuthAlert(msg, 'error');
  }

  function unlockOffice(username) {
    STATE.username = username || 'CEO';
    document.body.classList.remove('auth-locked');
    $('auth-security-gate')?.classList.add('unlocked');
    const pill = $('user-pill');
    if (pill) pill.textContent = `CEO: ${STATE.username}`;
    loadAllData();
    if (STATE.refreshTimer) clearInterval(STATE.refreshTimer);
    STATE.refreshTimer = setInterval(loadState, 30000);
  }

  async function checkSession() {
    document.body.classList.add('auth-locked');
    const token = sessionStorage.getItem('executive_session_token');
    if (!token) return;
    STATE.token = token;
    try {
      const d = await apiFetch('/api/auth/verify_session', {
        method: 'POST',
        body: JSON.stringify({ token }),
      });
      if (d.ok && d.valid) {
        unlockOffice(d.username || 'Executive');
      } else {
        lockOffice();
      }
    } catch {
      lockOffice();
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    clearAuthAlert();
    const username = $('auth-username').value.trim();
    const password = $('auth-password').value;
    const btn = $('btn-login');
    btn.disabled = true;
    btn.textContent = 'Memverifikasi...';
    try {
      const d = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      if (!d.ok) {
        showAuthAlert(d.message || 'Username atau kata sandi salah.', 'error');
        return;
      }
      if (d.mfa_required || d.require_otp) {
        STATE.currentAuthUser = username;
        $('auth-step-1').style.display = 'none';
        $('auth-step-2').style.display = 'block';
        $('auth-otp').focus();
        const message = d.telegram_sent === false
          ? (d.totp_configured ? 'Kode Telegram gagal dikirim. Masukkan kode dari aplikasi Authenticator.'
            : 'Kode Telegram gagal dikirim. Muat ulang halaman untuk meminta kode baru.')
          : d.message || 'Kode OTP telah dikirim ke Telegram eksekutif.';
        showAuthAlert(message, 'info');
      } else if (d.token) {
        STATE.token = d.token;
        sessionStorage.setItem('executive_session_token', d.token);
        unlockOffice(username);
      } else {
        showAuthAlert('Server belum mengembalikan permintaan OTP atau sesi login.', 'error');
      }
    } catch (err) {
      showAuthAlert('Gagal terhubung ke server HQ: ' + err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Verifikasi & Minta OTP';
    }
  }

  async function handleOtp(e) {
    e.preventDefault();
    clearAuthAlert();
    const otp = $('auth-otp').value.trim();
    const btn = $('btn-otp');
    btn.disabled = true;
    btn.textContent = 'Membuka...';
    try {
      const d = await apiFetch('/api/auth/verify_otp', {
        method: 'POST',
        body: JSON.stringify({ username: STATE.currentAuthUser, otp }),
      });
      if (!d.ok || !d.token) {
        showAuthAlert(d.message || 'Kode OTP tidak valid atau kedaluwarsa.', 'error');
        return;
      }
      STATE.token = d.token;
      sessionStorage.setItem('executive_session_token', d.token);
      unlockOffice(STATE.currentAuthUser);
    } catch (err) {
      showAuthAlert('Error verifikasi OTP: ' + err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Buka Command Center';
    }
  }

  async function handleLogout() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST', body: JSON.stringify({ token: STATE.token }) });
    } catch { /* ignore */ }
    lockOffice('Anda telah keluar.');
  }

  async function loadAllData() {
    await Promise.allSettled([
      loadState(),
      loadQueue(),
      loadBudget(),
      loadMedia(),
      loadOrg(),
    ]);
  }

  async function loadState() {
    try {
      const res = await apiFetch('/api/state');
      if (!res.ok || !res.state) return;
      STATE.data = res.state;
      window.cbaSyncRealDashboard?.(res.state);
      renderOverview(res.state);
      renderBusinessUnits(res.state);
      renderGatesAndBoard(res.state);
    } catch (err) {
      console.error('State load error:', err);
    }
  }

  function renderOverview(s) {
    const m = s.metrik || {};
    const izz = m.izzistack || {};
    const btb = m.bittybe || {};
    const frl = m.freelance || {};
    const gates = s.approval_gates || [];
    const queue = s.antrean_kerja || [];
    const openQueue = queue.filter((q) => !q.done).length;

    const pauseBadge = $('office-status-badge');
    if (pauseBadge) {
      const stopped = Boolean(s.stop_aktif);
      pauseBadge.className = `badge ${stopped ? 'badge-rose' : 'badge-emerald'}`;
      pauseBadge.textContent = stopped ? 'Kantor Dijeda (STOP)' : 'Operasional Aktif';
    }

    $('kpi-strip').innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">Izzistack SaaS</div>
        <div class="kpi-val">${izz.tenant_aktif ?? '-'} / ${izz.tenant ?? '-'}</div>
        <div class="kpi-sub">Tenant aktif · ${izz.pengguna ?? 0} pengguna · HTTP ${izz.situs_http ?? '-'}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Bittybe Safe Dating</div>
        <div class="kpi-val">${btb.pengguna ?? '-'}</div>
        <div class="kpi-sub">${btb.premium_aktif ?? 0} premium · ${btb.waitlist ?? 0} waitlist · HTTP ${btb.situs_http ?? '-'}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Freelance &amp; SEO Blog</div>
        <div class="kpi-val">${frl.url_blog_di_sitemap ?? '-'}</div>
        <div class="kpi-sub">URL di sitemap · albertusfreddi.github.io HTTP ${frl.situs_http ?? '-'}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Pendapatan Bulan Ini</div>
        <div class="kpi-val">${formatIdr((izz.pendapatan_bulan_ini_idr || 0) + (btb.topup_bulan_ini_idr || 0))}</div>
        <div class="kpi-sub">Faktur terbuka Izzistack: ${izz.faktur_terbuka ?? 0}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Antrean Keputusan CEO</div>
        <div class="kpi-val">${gates.length}</div>
        <div class="kpi-sub">${openQueue} tugas terbuka di papan kantor</div>
      </div>
    `;

    renderPortfolioDonut(m, queue);
    renderTaskHealthChart(s.tugas_terjadwal || {});
    renderActivityTimeline(s.recent_actions || []);
  }

  function renderPortfolioDonut(m, queue) {
    const units = [
      { label: 'Izzistack (Live SaaS)', val: (m.izzistack?.tenant_aktif || 1), color: '#2563eb' },
      { label: 'Bittybe (Live App)', val: (m.bittybe?.pengguna || 1), color: '#e11d48' },
      { label: 'Freelance & Game Web', val: (m.freelance?.url_blog_di_sitemap || 1), color: '#059669' },
      { label: 'Kiddosia (D2C Store)', val: 4, color: '#d97706' },
      { label: 'Task Terbuka', val: Math.max(1, queue.filter((q) => !q.done).length), color: '#7c3aed' },
    ];
    const total = units.reduce((a, b) => a + b.val, 0) || 1;
    const r = 56;
    const c = 2 * Math.PI * r;
    let offset = 0;

    const circles = units.map((u) => {
      const len = (u.val / total) * c;
      const seg = `<circle cx="75" cy="75" r="${r}" fill="none" stroke="${u.color}" stroke-width="18" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-offset}" />`;
      offset += len;
      return seg;
    }).join('');

    const legend = units.map((u) => `
      <div class="legend-item">
        <span><span class="legend-dot" style="background:${u.color}"></span>${escapeHtml(u.label)}</span>
        <strong class="mono">${u.val}</strong>
      </div>
    `).join('');

    $('infographic-portfolio').innerHTML = `
      <div class="donut-wrap">
        <svg width="150" height="150" viewBox="0 0 150 150" aria-label="Infografis Portofolio PT CBA">
          <g transform="rotate(-90 75 75)">${circles}</g>
          <text x="75" y="72" text-anchor="middle" fill="currentColor" font-size="18" font-weight="800" font-family="var(--font-mono)">${total}</text>
          <text x="75" y="90" text-anchor="middle" fill="var(--ink-muted)" font-size="10" font-weight="600">UNIT METRIK</text>
        </svg>
        <div class="legend-list">${legend}</div>
      </div>
    `;
  }

  function renderTaskHealthChart(tasks) {
    const entries = Object.entries(tasks);
    if (!entries.length) {
      $('infographic-tasks').innerHTML = '<p class="card-sub">Belum ada data tugas terjadwal.</p>';
      return;
    }
    $('infographic-tasks').innerHTML = entries.map(([name, info]) => {
      const ok = info.hasil === 0 || info.status === 'Running';
      const pct = ok ? 100 : 45;
      const color = ok ? 'var(--emerald)' : 'var(--amber)';
      const badge = ok ? 'badge-emerald' : 'badge-amber';
      return `
        <div class="bar-row">
          <div class="bar-meta">
            <span>${escapeHtml(name)}</span>
            <span class="badge ${badge}">${escapeHtml(info.status)} (exit ${info.hasil})</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${pct}%;background:${color}"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderActivityTimeline(actions) {
    const el = $('recent-actions-list');
    if (!el) return;
    if (!actions.length) {
      el.innerHTML = '<p class="card-sub">Belum ada aktivitas kantor tercatat hari ini.</p>';
      return;
    }
    el.innerHTML = actions.slice(0, 12).map((a) => `
      <div class="gate-item">
        <div class="gate-head">
          <span class="gate-title">${escapeHtml(a.title || a.judul || 'Aktivitas')}</span>
          <span class="badge badge-muted mono">${escapeHtml(a.time || a.waktu || '')}</span>
        </div>
        <div class="card-sub">${escapeHtml(a.summary || a.ringkas || '')}</div>
      </div>
    `).join('');
  }

  let updateBusinessReview;
  function renderBusinessUnits(state) {
    const root = $('business-cards');
    if (!root || !window.createBusinessReview) return;
    updateBusinessReview ||= window.createBusinessReview(root, apiFetch);
    updateBusinessReview(state);
  }

  function formatAwamHtml(raw) {
    const txt = String(raw || '').trim();
    if (!txt) return '';
    const rawLines = txt.split(/\r?\n+/).map((l) => l.trim()).filter(Boolean);
    const paragraphs = [];
    for (const line of rawLines) {
      if (line.length > 130 && /[.!?]\s+/.test(line)) {
        const sentences = line.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
        for (let i = 0; i < sentences.length; i += 2) {
          paragraphs.push(sentences.slice(i, i + 2).join(' '));
        }
      } else if (line.includes(' — ') && line.length > 110) {
        line.split(' — ').map((p) => p.trim()).filter(Boolean).forEach((p) => paragraphs.push(p));
      } else {
        paragraphs.push(line);
      }
    }
    return paragraphs.map((p) => `<p class="awam-p">${escapeHtml(p)}</p>`).join('');
  }

  function renderGatesAndBoard(s) {
    const H = window.CBAHumanizer;
    const gates = s.approval_gates || [];
    const filterEl = $('gates-filter-bar');
    const gatesEl = $('gates-list');

    if (H && filterEl) {
      const parsed = gates.map((g) => ({ raw: g, info: H.parseGate(g) }));
      const counts = {};
      for (const item of parsed) counts[item.info.unitId] = (counts[item.info.unitId] || 0) + 1;
      const pills = [
        `<button type="button" class="lc-pill ${STATE.gateUnitFilter === 'all' ? 'is-on' : ''}" data-gunit="all">Semua (${gates.length})</button>`,
        ...H.UNITS.filter((u) => counts[u.id]).map((u) =>
          `<button type="button" class="lc-pill ${STATE.gateUnitFilter === u.id ? 'is-on' : ''}" data-gunit="${u.id}">${escapeHtml(u.title)} (${counts[u.id]})</button>`
        ),
      ];
      filterEl.innerHTML = pills.join('');
    }

    if (gatesEl) {
      if (!gates.length) {
        gatesEl.innerHTML = '<div class="cba-calm-box"><strong>Semua keputusan sudah beres!</strong><p>Belum ada hal yang menunggu izin atau jawaban Anda saat ini.</p></div>';
      } else if (H) {
        const visible = gates.filter((g) => STATE.gateUnitFilter === 'all' || H.parseGate(g).unitId === STATE.gateUnitFilter);
        gatesEl.innerHTML = visible.length
          ? visible.map((g) => H.renderDecisionCard(g)).join('')
          : '<div class="cba-calm-box"><p>Tidak ada keputusan tertunda pada lini ini.</p></div>';
        H.bindDecisionContainer(gatesEl, apiFetch, {
          toast: showToast,
          onDone: () => loadState(),
        });
      }
    }

    const queue = s.antrean_kerja || [];
    const filtered = queue.filter((q) => (STATE.queueFilter === 'all' ? true : !q.done));
    const cardsEl = $('board-queue-cards');
    if (cardsEl) {
      if (!filtered.length) {
        cardsEl.innerHTML = '<div class="cba-calm-box"><p>Tidak ada tugas terbuka saat ini.</p></div>';
      } else {
        const groups = new Map();
        for (const q of filtered.slice(0, 60)) {
          const unit = q.business_unit || 'Grup';
          if (!groups.has(unit)) groups.set(unit, []);
          groups.get(unit).push(q);
        }
        cardsEl.innerHTML = [...groups.entries()].map(([unit, items]) => `
          <div class="cba-q-group">
            <div class="cba-q-group-head">
              <strong>${escapeHtml(unit)}</strong>
              <span class="badge badge-muted">${items.length} tugas</span>
            </div>
            <div class="cba-q-group-list">
              ${items.map((q) => `
                <div class="cba-task-card ${q.done ? 'is-done' : ''}">
                  <div class="cba-task-top">
                    <span class="badge ${q.done ? 'badge-emerald' : 'badge-primary'}">${q.done ? '✓ Selesai' : 'Sedang Jalan / Menunggu'}</span>
                  </div>
                  <div class="cba-task-body">${H ? H.formatReadableHtml(q.task) : formatAwamHtml(q.task)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('');
      }
    }
  }

  async function loadQueue() {
    try {
      const d = await apiFetch('/api/queue');
      if (!d.ok) return;
      const body = $('cmd-queue-body');
      if (!body) return;
      body.innerHTML = (d.items || []).slice(0, 20).map((it) => `
        <tr>
          <td class="mono">${escapeHtml(it.id || '-')}</td>
          <td><span class="badge badge-muted">${escapeHtml(it.status || '-')}</span></td>
          <td>${escapeHtml(it.teks || it.text || it.perintah || '')}</td>
        </tr>
      `).join('') || '<tr><td colspan="3" class="card-sub">Antrean perintah kosong.</td></tr>';
    } catch { /* ignore */ }
  }

  async function loadBudget() {
    try {
      const d = await apiFetch('/api/anggaran');
      if (!d.ok) return;
      const el = $('budget-summary');
      if (!el) return;
      const a = d.anggaran || d;
      const items = a.item || a.pos || a.rincian || [];
      const rows = Array.isArray(items) && items.length
        ? `<div class="table-wrap" style="margin-top:12px"><table><thead><tr><th>Pos / Layanan</th><th>Batas</th><th>Terpakai</th><th>Catatan</th></tr></thead><tbody>
            ${items.map((x) => `<tr><td><strong>${escapeHtml(x.nama || x.pos || '-')}</strong></td><td class="mono">${escapeHtml(x.batas ?? x.limit ?? '-')}</td><td class="mono">${escapeHtml(x.terpakai ?? x.used ?? 0)}</td><td class="card-sub">${escapeHtml(x.catatan || x.keterangan || '-')}</td></tr>`).join('')}
          </tbody></table></div>`
        : '';
      el.innerHTML = `
        <div class="media-mini-grid">
          <div class="mini-stat-box"><strong>Total Anggaran AI Berbayar</strong><span class="badge badge-emerald">Rp 0 (Zero Paid API)</span></div>
          <div class="mini-stat-box"><strong>Periode</strong><span class="card-sub">${escapeHtml(a.periode || a.bulan || 'Bulan Berjalan')}</span></div>
          <div class="mini-stat-box"><strong>Status Kebijakan</strong><span class="card-sub">${escapeHtml(a.aturan || '100% Perkakas Lokal Gratis (HyperFrames, FFmpeg, faster-whisper, Three.js)')}</span></div>
        </div>
        ${rows}
      `;
    } catch { /* ignore */ }
  }

  async function loadMedia() {
    try {
      const [sos, ytSeri, ytOld, blog] = await Promise.allSettled([
        apiFetch('/api/sosmed'),
        apiFetch('/api/youtube/seri'),
        apiFetch('/api/youtube'),
        apiFetch('/api/blog'),
      ]);

      if (ytSeri.status === 'fulfilled' && ytSeri.value.ok) {
        STATE.youtubeSeri = ytSeri.value;
        renderYoutubeKatolik(ytSeri.value);
      }

      if (sos.status === 'fulfilled' && sos.value.ok) {
        STATE.sosmedData = sos.value;
        renderSosmedAccounts(sos.value);
        populateSosmedFilter(sos.value);
        renderSosmedTable();
      }

      if (ytOld.status === 'fulfilled' && ytOld.value.ok) {
        renderArchiveAndClipping(ytOld.value);
      }

      if (blog.status === 'fulfilled' && blog.value.ok) {
        renderBlogList(blog.value);
      }

      renderOverviewMediaStrip();
    } catch (err) {
      console.error('Media load error:', err);
    }
  }

  function renderOverviewMediaStrip() {
    const el = $('overview-media-strip');
    if (!el) return;
    const seri = STATE.youtubeSeri;
    const sos = STATE.sosmedData;
    const totalEps = seri ? (seri.musim || []).reduce((acc, m) => acc + (m.episode || []).length, 0) : 32;
    const totalAkun = sos ? (sos.akun_detail || []).length : 12;
    const totalPosting = sos ? (sos.posting || []).length : 0;

    el.innerHTML = `
      <div class="mini-stat-box">
        <strong>YouTube Katolik (Lumen Fidei)</strong>
        <span class="card-sub">${seri ? seri.musim.length : 3} Musim · ${totalEps} Episode · ${seri ? Object.keys(seri.karakter || {}).length : 28} Karakter siap</span>
      </div>
      <div class="mini-stat-box">
        <strong>Akun Sosmed &amp; Dakwah/Berita</strong>
        <span class="card-sub">katekese.katolik, bedah.berita, fakta.jarangtau, albertusfreddi, bittybe.idn, izzistack, kiddosia</span>
      </div>
      <div class="mini-stat-box">
        <strong>Kanal Clipping (ID + EN)</strong>
        <span class="card-sub">clipping.id (Indonesia) &amp; clipping.en (International) — 100% gratis via ffmpeg + faster-whisper</span>
      </div>
      <div class="mini-stat-box">
        <strong>Jadwal Terdeteksi</strong>
        <span class="card-sub">${totalAkun} akun terdaftar · ${totalPosting} entri konten di papan jadwal</span>
      </div>
    `;
  }

  function renderYoutubeKatolik(seri) {
    const sub = $('yt-katolik-sub');
    const badge = $('yt-katolik-badge');
    const musim = seri.musim || [];
    const totalEps = musim.reduce((a, m) => a + (m.episode || []).length, 0);
    if (sub) sub.textContent = seri.konsep || 'Seri animasi keluarga Katolik Indonesia';
    if (badge) badge.textContent = `${musim.length} Musim · ${totalEps} Episode`;

    const alurHtml = (seri.alur || []).map((step) => `
      <div class="mini-stat-box">
        <strong>${escapeHtml(step.langkah)}</strong>
        <span class="card-sub">${escapeHtml(step.isi)}</span>
      </div>
    `).join('');

    const tabsHtml = musim.map((m) => `
      <button class="btn btn-sm ${STATE.activeSeason === m.kode ? 'active' : ''}" data-season="${escapeHtml(m.kode)}" type="button">
        ${escapeHtml(m.kode.toUpperCase())}: ${escapeHtml(m.judul)} (${(m.episode || []).length})
      </button>
    `).join('');

    const cur = musim.find((m) => m.kode === STATE.activeSeason) || musim[0];
    const epsHtml = cur ? (cur.episode || []).map((ep) => `
      <div class="ep-card" data-ep-season="${escapeHtml(cur.kode)}" data-ep-no="${escapeHtml(ep.no)}">
        <div class="ep-no">${escapeHtml(cur.kode.toUpperCase())} · Episode ${escapeHtml(ep.no)}</div>
        <div class="ep-title">${escapeHtml(ep.judul)}</div>
        <div class="ep-ref">${escapeHtml(ep.ayat || '')}</div>
      </div>
    `).join('') : '';

    $('media-youtube-katolik').innerHTML = `
      <div class="season-tabs" id="yt-season-tabs">${tabsHtml}</div>
      <div class="ep-grid" id="yt-ep-grid">${epsHtml}</div>
      <div style="margin-top:16px">
        <div class="card-sub" style="font-weight:700;margin-bottom:8px">Alur Produksi Google Flow + Veo (Zero Paid API — Pakai Aset &amp; Render Lokal/Flow):</div>
        <div class="media-mini-grid">${alurHtml}</div>
      </div>
    `;

    // Render characters
    const chars = Object.keys(seri.karakter || {});
    const charEl = $('media-youtube-karakter');
    if (charEl) {
      charEl.innerHTML = `
        <p class="card-sub" style="margin-bottom:10px">Total <strong>${chars.length}</strong> karakter referensi siap di <code>D:\\CBA\\youtube\\katolik\\Karakter</code> (+ <strong>${Object.keys(seri.perlu_dibuat || {}).length}</strong> karakter pendukung).</p>
        <div class="char-grid">
          ${chars.slice(0, 18).map((name) => `
            <div class="char-card">
              <img data-char-img="${escapeHtml(name)}" alt="${escapeHtml(name)}">
              <div class="char-name">${escapeHtml(name)}</div>
            </div>
          `).join('')}
        </div>
      `;
      loadCharacterThumbnails();
    }
  }

  async function loadCharacterThumbnails() {
    const imgs = document.querySelectorAll('img[data-char-img]');
    for (const img of imgs) {
      const name = img.getAttribute('data-char-img');
      try {
        const resp = await fetch(resolveApiUrl(`/api/youtube/karakter?nama=${encodeURIComponent(name)}`), {
          headers: STATE.token ? { Authorization: `Bearer ${STATE.token}` } : {},
        });
        if (resp.ok) {
          const blob = await resp.blob();
          img.src = URL.createObjectURL(blob);
        }
      } catch { /* ignore */ }
    }
  }

  async function openEpisodeModal(season, epNo) {
    const modal = $('episode-modal');
    const title = $('ep-modal-title');
    const sub = $('ep-modal-sub');
    const body = $('ep-modal-body');
    if (!modal || !body) return;
    modal.style.display = 'flex';
    title.textContent = `Memuat ${season.toUpperCase()} Episode ${epNo}...`;
    sub.textContent = '';
    body.innerHTML = '<p class="card-sub">Mengambil naskah dari server HQ...</p>';
    try {
      const d = await apiFetch(`/api/youtube/episode?m=${encodeURIComponent(season)}&e=${encodeURIComponent(epNo)}`);
      if (!d.ok || !d.episode) {
        body.innerHTML = `<p class="card-sub">${escapeHtml(d.message || 'Naskah episode belum tersedia.')}</p>`;
        return;
      }
      const ep = d.episode;
      title.textContent = `${season.toUpperCase()} E${epNo}: ${ep.judul || ''}`;
      sub.textContent = ep.ayat || ep.referensi || '';
      const scenes = ep.adegan || ep.scenes || [];
      body.innerHTML = `
        ${ep.ringkasan ? `<p class="card-sub" style="margin-bottom:12px">${escapeHtml(ep.ringkasan)}</p>` : ''}
        ${scenes.map((sc, idx) => `
          <div class="scene-box">
            <div class="gate-head">
              <strong>Adegan ${sc.no || idx + 1}: ${escapeHtml(sc.judul || sc.lokasi || '')}</strong>
              <span class="badge badge-muted">${escapeHtml((sc.karakter || []).join(', ') || '-')}</span>
            </div>
            ${sc.narasi ? `<p style="margin-bottom:6px">${escapeHtml(sc.narasi)}</p>` : ''}
            ${sc.prompt_gambar ? `<div class="card-sub"><strong>Prompt Gambar:</strong> ${escapeHtml(sc.prompt_gambar)}</div>` : ''}
            ${sc.prompt_video ? `<div class="card-sub"><strong>Prompt Video:</strong> ${escapeHtml(sc.prompt_video)}</div>` : ''}
          </div>
        `).join('') || '<p class="card-sub">Belum ada daftar adegan.</p>'}
      `;
    } catch (err) {
      body.innerHTML = `<p class="card-sub">Gagal memuat episode: ${escapeHtml(err.message)}</p>`;
    }
  }

  function renderSosmedAccounts(sos) {
    const grid = $('media-accounts-grid');
    if (!grid) return;
    const list = sos.akun_detail || [];
    grid.innerHTML = list.map((a) => {
      const m = String(a.merek || '').toUpperCase();
      const cls = m.includes('KATEKESE') || m.includes('LUMEN') ? 'highlight-katolik' : (m.includes('CLIPPING') ? 'highlight-clipping' : '');
      const h = a.hitungan || {};
      return `
        <div class="account-card ${cls}">
          <div class="account-top">
            <div>
              <div class="card-title">${escapeHtml(m)}</div>
              <div class="card-sub">${escapeHtml(a.handle || '-')} · ${escapeHtml(a.platform || '-')}</div>
            </div>
            <span class="badge ${a.tersambung ? 'badge-emerald' : 'badge-amber'}">${a.tersambung ? 'Terdaftar' : 'Perlu Setup'}</span>
          </div>
          <div class="card-sub"><strong>PIC:</strong> ${escapeHtml(a.pic || '-')}</div>
          <div class="card-sub"><strong>Jalur:</strong> ${escapeHtml(a.terhubung_di || '-')}</div>
          <div class="account-counts">
            <span class="badge badge-primary">Terjadwal: ${h.terjadwal ?? 0}</span>
            <span class="badge badge-muted">Rencana: ${h.rencana ?? 0}</span>
            ${(h.ditahan || 0) > 0 ? `<span class="badge badge-amber">Ditahan: ${h.ditahan}</span>` : ''}
          </div>
        </div>
      `;
    }).join('') || '<p class="card-sub">Belum ada data akun.</p>';
  }

  function populateSosmedFilter(sos) {
    const sel = $('filter-sosmed-akun');
    if (!sel) return;
    const names = [...new Set((sos.posting || []).map((p) => p.merek || p.akun).filter(Boolean))].sort();
    sel.innerHTML = `<option value="">Semua Akun (${names.length})</option>` + names.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
  }

  function renderSosmedTable() {
    const sos = STATE.sosmedData;
    const el = $('media-sosmed');
    const sub = $('sosmed-count-sub');
    if (!sos || !el) return;

    const fAkun = ($('filter-sosmed-akun')?.value || '').toUpperCase();
    const fPlat = ($('filter-sosmed-platform')?.value || '').toLowerCase();
    const all = sos.posting || [];
    const filtered = all.filter((p) => {
      const ak = String(p.merek || p.akun || '').toUpperCase();
      const pl = String(p.jaringan || p.kanal || '').toLowerCase();
      if (fAkun && ak !== fAkun) return false;
      if (fPlat && pl !== fPlat) return false;
      return true;
    });

    if (sub) sub.textContent = `Menampilkan ${Math.min(filtered.length, 40)} dari ${filtered.length} entri cocok (Total semua: ${all.length})`;

    el.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Akun/Merek</th><th>Platform</th><th>Tanggal &amp; Jam</th><th>Judul / Hook</th><th>Status</th></tr></thead>
          <tbody>
            ${filtered.slice(0, 40).map((p) => `
              <tr>
                <td><strong>${escapeHtml(p.merek || p.akun || '-')}</strong></td>
                <td><span class="badge badge-muted">${escapeHtml(p.jaringan || p.kanal || '-')}</span></td>
                <td class="mono">${escapeHtml(p.tanggal || '-')} ${escapeHtml(p.jam || '')}</td>
                <td>${escapeHtml(p.hook || p.judul || (p.teks || '').slice(0, 80) || '-')}</td>
                <td><span class="badge badge-primary">${escapeHtml(p.status || p.tanda_jadwal || '-')}</span></td>
              </tr>
            `).join('') || '<tr><td colspan="5" class="card-sub">Tidak ada jadwal yang cocok dengan filter.</td></tr>'}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderArchiveAndClipping(ytOld) {
    const el = $('media-youtube-arsip');
    if (!el) return;
    const videos = ytOld.video || [];
    el.innerHTML = `
      <div class="mini-stat-box" style="margin-bottom:10px">
        <strong>Pipeline Clipping 100% Gratis &amp; Lokal (Tanpa Watermark)</strong>
        <span class="card-sub">Perkakas sudah terpasang di server ini: <code>ffmpeg 9.0.2</code> + <code>faster-whisper</code> (transkrip &amp; timestamp otomatis) + <code>OpenCV</code> (crop vertikal 9:16). Siap dipakai untuk <strong>CLIPPING.ID</strong> &amp; <strong>CLIPPING.EN</strong> tanpa biaya langganan OpusClip/Klap.</span>
      </div>
      <div class="mini-stat-box">
        <strong>Arsip Kanal Lama: The Lost Ledger (${videos.length} video uji)</strong>
        <span class="card-sub">Digantikan oleh kanal utama YouTube Katolik <strong>Lumen Fidei</strong>; slot &amp; aset lama disimpan sebagai arsip.</span>
      </div>
    `;
  }

  function renderBlogList(blog) {
    const el = $('media-blog');
    if (!el) return;
    const merekObj = blog.merek || blog.daftar || {};
    const entries = Object.entries(merekObj);
    if (!entries.length) {
      el.innerHTML = `<p class="card-sub">Total artikel blog lokal: <strong>${blog.total ?? 0}</strong></p>`;
      return;
    }
    el.innerHTML = `
      <p class="card-sub" style="margin-bottom:10px">Total artikel lintas merek: <strong>${blog.total ?? 0}</strong></p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Merek</th><th>Jumlah Artikel</th><th>Contoh Judul Terbaru</th></tr></thead>
          <tbody>
            ${entries.map(([m, list]) => {
              const arr = Array.isArray(list) ? list : [];
              const first = arr[0] ? (arr[0].judul || arr[0].slug || '-') : '-';
              return `<tr><td><strong>${escapeHtml(m.toUpperCase())}</strong></td><td class="mono">${arr.length}</td><td class="card-sub">${escapeHtml(first)}</td></tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  async function loadOrg() {
    try {
      const [pc, ag, mdl, kuota] = await Promise.allSettled([
        apiFetch('/api/paperclip/status'),
        apiFetch('/api/agents'),
        apiFetch('/api/office/model'),
        apiFetch('/api/kuota'),
      ]);

      if (pc.status === 'fulfilled' && pc.value.ok) {
        const p = pc.value;
        updateBusinessReview?.setPaperclip(p);
        $('org-paperclip').innerHTML = `
          <div class="media-mini-grid">
            <div class="mini-stat-box"><strong>Status Server</strong><span class="badge ${p.online ? 'badge-emerald' : 'badge-rose'}">${p.online ? 'Online (' + escapeHtml(p.version || '') + ')' : 'Offline'}</span></div>
            <div class="mini-stat-box"><strong>Total Agen / Siap</strong><span class="mono" style="font-size:16px;font-weight:800">${p.ready_agents ?? 0} / ${p.total_agents ?? 0}</span></div>
            <div class="mini-stat-box"><strong>CEO Lini / Sektor</strong><span class="mono" style="font-size:16px;font-weight:800">${p.ceos ?? 6} CEO · ${p.sectors ?? 6} Sektor</span></div>
            <div class="mini-stat-box"><strong>Tiket Terbuka</strong><span class="mono" style="font-size:16px;font-weight:800">${p.open_issues ?? 0}</span></div>
          </div>
        `;
      }

      if (mdl.status === 'fulfilled' && mdl.value.ok) {
        const m = mdl.value;
        const k = kuota.status === 'fulfilled' && kuota.value.ok ? kuota.value : {};
        $('org-model').innerHTML = `
          <div class="media-mini-grid">
            <div class="mini-stat-box"><strong>Model Aktif</strong><span class="badge badge-primary">${escapeHtml(m.model || m.aktif || m.mode || 'Belum ada data')}</span></div>
            <div class="mini-stat-box"><strong>Status Proxy 9Router</strong><span class="card-sub">${escapeHtml(k.status || m.catatan || 'Belum ada data')}</span></div>
          </div>
        `;
      }

      if (ag.status === 'fulfilled' && ag.value.ok) {
        const list = ag.value.agents || [];
        $('org-agents').innerHTML = `<p class="card-sub" style="margin-bottom:8px">Total definisi agen terdaftar: <strong>${ag.value.total_berkas ?? list.length}</strong></p>
          <div style="display:flex;flex-wrap:wrap;gap:6px">${list.map((a) => `<span class="badge badge-muted">${escapeHtml(a)}</span>`).join('')}</div>`;
      }
    } catch { /* ignore */ }
  }

  async function sendCommand(e) {
    e.preventDefault();
    const input = $('cmd-input');
    const text = input.value.trim();
    if (!text) return;
    try {
      const d = await apiFetch('/api/paperclip/dispatch', {
        method: 'POST',
        body: JSON.stringify({ sektor:"grup", command:text }),
      });
      if (d.ok) {
        input.value = '';
        showToast(d.message);
        switchTab('business');
        $('business-cards')?.dispatchEvent(new CustomEvent('kantor-buka-tiket',{bubbles:true,detail:d.issue_id}));
      } else {
        showToast(d.message || 'Gagal mengirim perintah.');
      }
    } catch (err) {
      showToast('Error: ' + err.message);
    }
  }

  window.cbaOpenBusinessUnit = (unitId) => {
    switchTab('business');
    updateBusinessReview?.selectUnit?.(unitId);
  };

  function switchTab(tab) {
    STATE.activeTab = tab;
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.view-panel').forEach((p) => p.classList.toggle('active', p.id === `panel-${tab}`));
    const meta = TAB_META[tab];
    if (meta) {
      if ($('page-title')) $('page-title').textContent = meta[0];
      if ($('page-subtitle')) $('page-subtitle').textContent = meta[1];
    }
    if (tab === 'chat' && $('paperclip-chat-root') && window.createOfficeWorkflow) {
      paperclipChat ||= window.createOfficeWorkflow($('paperclip-chat-root'), apiFetch);
      paperclipChat.show(2);
    }
  }

  function init() {
    startClock();
    renderBusinessUnits(null);
    switchTab('overview');
    $('form-login')?.addEventListener('submit', handleLogin);
    $('form-otp')?.addEventListener('submit', handleOtp);
    $('btn-logout')?.addEventListener('click', handleLogout);
    $('btn-refresh')?.addEventListener('click', () => { loadAllData(); showToast('Data diperbarui.'); });
    $('btn-theme')?.addEventListener('click', () => document.body.classList.toggle('theme-dark'));
    $('btn-cycle')?.addEventListener('click', async () => {
      try {
        const d = await apiFetch('/api/run_cycle', { method: 'POST', body: '{}' });
        showToast(d.ok ? 'Siklus kantor dipicu.' : (d.message || 'Gagal memicu siklus.'));
      } catch (err) { showToast(err.message); }
    });
    $('btn-toggle-office')?.addEventListener('click', () => {
      switchTab('business');
      updateBusinessReview?.openControls();
    });
    $('form-command')?.addEventListener('submit', sendCommand);
    $('gates-filter-bar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-gunit]');
      if (!btn) return;
      STATE.gateUnitFilter = btn.dataset.gunit;
      if (STATE.data) renderGatesAndBoard(STATE.data);
    });

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    $('filter-queue-open')?.addEventListener('click', () => {
      STATE.queueFilter = 'open';
      $('filter-queue-open')?.classList.add('active');
      $('filter-queue-all')?.classList.remove('active');
      if (STATE.data) renderGatesAndBoard(STATE.data);
    });
    $('filter-queue-all')?.addEventListener('click', () => {
      STATE.queueFilter = 'all';
      $('filter-queue-all')?.classList.add('active');
      $('filter-queue-open')?.classList.remove('active');
      if (STATE.data) renderGatesAndBoard(STATE.data);
    });

    $('filter-sosmed-akun')?.addEventListener('change', renderSosmedTable);
    $('filter-sosmed-platform')?.addEventListener('change', renderSosmedTable);

    $('media-youtube-katolik')?.addEventListener('click', (e) => {
      const seasonBtn = e.target.closest('button[data-season]');
      if (seasonBtn && STATE.youtubeSeri) {
        STATE.activeSeason = seasonBtn.dataset.season;
        renderYoutubeKatolik(STATE.youtubeSeri);
        return;
      }
      const epCard = e.target.closest('.ep-card[data-ep-season]');
      if (epCard) {
        openEpisodeModal(epCard.dataset.epSeason, epCard.dataset.epNo);
      }
    });

    $('btn-close-ep-modal')?.addEventListener('click', () => {
      if ($('episode-modal')) $('episode-modal').style.display = 'none';
    });
    $('episode-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'episode-modal') e.target.style.display = 'none';
    });

    checkSession();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
