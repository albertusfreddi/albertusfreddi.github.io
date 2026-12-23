import { mountBusinessEcosystem3D } from './hq-3d.js';

(() => {
  'use strict';

  const STATE = {
    token: sessionStorage.getItem('executive_session_token') || '',
    username: '',
    currentAuthUser: '',
    data: null,
    sosmedData: null,
    youtubeSeri: null,
    youtubeArchive: null,
    youtubeKids: null,
    activeSeason: 's1',
    activeTab: 'overview',
    selectedBizId: 'izzistack',
    clipFilter: 'all',
    gatesFilter: '',
    activeMediaSub: 'all',
    queueFilter: 'open',
    integrasiItems: [],
    brankasTerbuka: false,
    pendingIntegrasiPayload: null,
    refreshTimer: null,
    scene3d: null,
  };

  const TAB_META = {
    overview: ['Ringkasan Semua Bisnis', 'Uang, target, keputusan yang menunggu Anda, dan kondisi tiap bisnis dalam satu layar'],
    business: ['Lini Bisnis (6 Unit Mandiri)', 'Peta 3D dan bedah detail per unit usaha agar kategori, pendapatan, dan hambatan tidak tercampur'],
    clipper: ['Auto-Clipper & 6 Portal', 'Tracker klip MP4, upload Buffer, website campaign, views, estimasi pendapatan, dan submit'],
    media: ['Media, Berita & YouTube Studio', 'Pemisahan jelas akun konten harian, akun brand, YouTube Lumen Fidei, Kids Music, dan SEO Blog'],
    affiliate: ['Affiliate', 'Link produk, draf komentar, dan komentar tayang dari robot Threads @yuksa887'],
    board: ['Keputusan & Antrean', 'Approval gate pemilik, filter per lini, papan antrean kerja, dan perintah langsung'],
    org: ['Organisasi AI & Model', 'Status Paperclip Workforce (45 agen / 6 CEO), routing model, dan pengelompokan agen'],
    api: ['API, MCP dan login', 'Edit API dan uji koneksi layanan setiap lini bisnis'],
    target: ['Target & Rencana Uang', 'Per lini: kondisi sekarang, kapan mulai menghasilkan, target bulan depan, penghambat, dan yang perlu Anda lakukan'],
  };
  const SEKTOR_META = {
    izzistack: ['Izzistack', 'Aplikasi kasir, stok, dan karyawan untuk usaha. Uang masuk dari biaya langganan bulanan.'],
    bittybe: ['Bittybe', 'Aplikasi kenalan 18+. Uang masuk dari top up dan premium.'],
    kiddosia_com: ['Kiddosia', 'Toko mainan anak. Uang masuk dari pesanan.'],
    katolik: ['Lumen Fidei', 'Kanal YouTube Katolik, akun Katekese Katolik, dan balasan Threads-nya.'],
    sosmed: ['Media Sosial', 'Akun Fakta Jarang Tau dan Bedah Berita: jadwal konten dan balasan Threads.'],
    freelance: ['Freelance & Produk Digital', 'Jasa web/konten dan produk digital. Uang masuk dari proyek dan penjualan.'],
  };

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

  async function apiFetch(url, { rawResponse = false, ...opts } = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    if (STATE.token) {
      headers['Authorization'] = `Bearer ${STATE.token}`;
    }
    const resp = await fetch(resolveApiUrl(url), { ...opts, headers });
    if (resp.status === 401 && !url.startsWith('/api/auth/')) {
      lockOffice('Sesi kedaluwarsa. Silakan login kembali.');
      throw new Error('Unauthorized');
    }
    return rawResponse ? resp : resp.json();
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
    clearTimeout(STATE.pcTimer);
    pendingCommand = null;
    if ($('cmd-orders')) $('cmd-orders').replaceChildren();
    STATE.token = '';
    sessionStorage.removeItem('executive_session_token');
    document.body.classList.add('auth-locked');
    $('auth-security-gate')?.classList.remove('unlocked');
    if ($('auth-step-1')) $('auth-step-1').style.display = 'block';
    if ($('auth-step-2')) $('auth-step-2').style.display = 'none';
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
    STATE.refreshTimer = setInterval(() => { loadState(); loadOrders(); }, 15000);
    if (STATE.ringkasanTimer) clearInterval(STATE.ringkasanTimer);
    STATE.ringkasanTimer = setInterval(loadRingkasan, 120000);
    openKidsMusicLink();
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
      loadOrders(),
      loadBudget(),
      loadMedia(),
      loadAffiliate(),
      loadOrg(),
      loadIntegrasi(),
      loadRingkasan(),
    ]);
  }

  async function loadState() {
    try {
      const res = await apiFetch('/api/state');
      if (!res.ok || !res.state) return;
      STATE.data = res.state;
      try { renderLaguAnak(); } catch { /* tabel lagu anak opsional */ }
      renderOverview(res.state);
      renderBusinessSection(res.state);
      renderClipperPanel(res.state);
      renderSubmittedClips(res.state.clipforge_submitted || {});
      renderGatesAndBoard(res.state);
      renderMediaInfographic();
    } catch (err) {
      console.error('State load error:', err);
    }
  }

  /* ==================== MENU 1: RINGKASAN EKSEKUTIF ==================== */

  function renderOverview(s) {
    const m = s.metrik || {};
    const izz = m.izzistack || {};
    const btb = m.bittybe || {};
    const frl = m.freelance || {};
    const clp = m.clipper || {};
    const med = m.media_sosmed || {};
    const gates = s.approval_gates || [];
    const queue = s.antrean_kerja || [];
    const openQueue = queue.filter((q) => !q.done).length;

    const pauseBadge = $('office-status-badge');
    if (pauseBadge) {
      const stopped = Boolean(s.stop_aktif);
      pauseBadge.className = `badge ${stopped ? 'badge-rose' : 'badge-emerald'}`;
      const detak = (s.kantor || {}).detak;
      const tickLabel = detak ? ` · Detak #${detak}` : '';
      pauseBadge.textContent = stopped ? 'Kantor Dijeda (STOP)' : `Live Aktif${tickLabel}`;
    }

    const totalClpEarn = (clp.est_idr_earned || 0) || (clp.konten_earned_idr || 0);

    $('kpi-strip').innerHTML = `
      <div class="kpi-card kpi-tech">
        <div class="kpi-label">Izzistack (aplikasi usaha)</div>
        <div class="kpi-val">${izz.tenant_aktif ?? '-'} dari ${izz.tenant ?? '-'} usaha aktif</div>
        <div class="kpi-sub">${izz.pengguna ?? 0} orang memakai · situs ${Number(izz.situs_http) === 200 ? 'hidup' : 'bermasalah (' + (izz.situs_http ?? '-') + ')'}</div>
      </div>
      <div class="kpi-card" style="border-top-color:var(--rose)">
        <div class="kpi-label">Bittybe (aplikasi kenalan 18+)</div>
        <div class="kpi-val">${btb.pengguna ?? '-'} pengguna</div>
        <div class="kpi-sub">${btb.premium_aktif ?? 0} berlangganan premium · ${btb.waitlist ?? 0} daftar tunggu · situs ${Number(btb.situs_http) === 200 ? 'hidup' : 'bermasalah (' + (btb.situs_http ?? '-') + ')'}</div>
      </div>
      <div class="kpi-card kpi-clipper">
        <div class="kpi-label">Clipping (bayaran per views)</div>
        <div class="kpi-val">${formatIdr(totalClpEarn)}</div>
        <div class="kpi-sub">${clp.verified_views_total ?? 0} views tercatat · ${clp.link_submit_ok ?? 0} klip sudah diajukan · ${clp.total_rendered_mp4 ?? 0} klip siap</div>
      </div>
      <div class="kpi-card kpi-media">
        <div class="kpi-label">Media sosial &amp; YouTube</div>
        <div class="kpi-val">${med.video_terender ?? '-'} video dibuat</div>
        <div class="kpi-sub">${med.akun_aktif ?? 8} akun sosmed · ${med.youtube_katolik_episode ?? 0} episode Katolik · ${med.youtube_kids_tracks ?? 0} lagu anak</div>
      </div>
      <div class="kpi-card" style="border-top-color:var(--emerald)">
        <div class="kpi-label">Freelance (jasa IT &amp; blog)</div>
        <div class="kpi-val">${frl.url_blog_di_sitemap ?? 0} artikel terbit</div>
        <div class="kpi-sub">Pemikat calon klien di albertusfreddi.github.io · situs ${Number(frl.situs_http) === 200 ? 'hidup' : 'bermasalah (' + (frl.situs_http ?? '-') + ')'}</div>
      </div>
      <div class="kpi-card kpi-commerce">
        <div class="kpi-label">Menunggu keputusan Anda</div>
        <div class="kpi-val">${gates.length} keputusan</div>
        <div class="kpi-sub">${openQueue} pekerjaan kantor masih antre · diperbarui ${(s.timestamp || '').slice(11, 16) || '-'} WIB</div>
      </div>
    `;

    renderPortfolioFlowSvg(m, gates.length);
    renderTaskHealthChart(s.tugas_terjadwal || {});
    renderActivityTimeline(s.recent_actions || []);
  }

  function renderPortfolioFlowSvg(m, gatesCount) {
    const izz = m.izzistack || {};
    const btb = m.bittybe || {};
    const clp = m.clipper || {};
    const med = m.media_sosmed || {};
    const frl = m.freelance || {};
    const kid = m.kiddosia || {};

    $('infographic-portfolio').innerHTML = `
      <div class="flow-svg-wrap">
        <svg viewBox="0 0 640 270" width="100%" role="img" aria-label="Diagram Aliran Nilai 6 Lini Bisnis PT CBA">
          <defs>
            <linearGradient id="beamTech" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#2563eb"/><stop offset="100%" stop-color="#059669"/>
            </linearGradient>
            <linearGradient id="beamClip" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#7c3aed"/><stop offset="100%" stop-color="#0891b2"/>
            </linearGradient>
          </defs>

          <!-- Connectors -->
          <path d="M180 48 C 235 48, 235 65, 270 65" fill="none" stroke="url(#beamClip)" stroke-width="2.5" class="flow-beam-line"/>
          <path d="M180 128 C 235 128, 235 142, 270 142" fill="none" stroke="url(#beamTech)" stroke-width="2.5" class="flow-beam-line"/>
          <path d="M180 212 C 235 212, 235 216, 270 216" fill="none" stroke="#d97706" stroke-width="2" stroke-dasharray="5 5"/>
          <path d="M445 65 C 480 65, 480 65, 505 65" fill="none" stroke="#7c3aed" stroke-width="2.5" class="flow-beam-line"/>
          <path d="M445 142 C 480 142, 480 142, 505 142" fill="none" stroke="#2563eb" stroke-width="2.5"/>
          <path d="M445 216 C 480 216, 480 216, 505 216" fill="none" stroke="#d97706" stroke-width="2" stroke-dasharray="5 5"/>

          <!-- Column 1: Sumber Konten & SEO -->
          <rect x="8" y="16" width="172" height="64" rx="10" fill="rgba(8,145,178,0.10)" stroke="#0891b2" stroke-width="1.4"/>
          <text x="20" y="38" font-size="11.5" font-weight="800" fill="currentColor">Media &amp; YouTube</text>
          <text x="20" y="55" font-size="10.5" fill="#64748b">${med.video_terender ?? 0} MP4 · ${med.youtube_katolik_episode ?? 0}+${med.youtube_kids_tracks ?? 0} YT</text>
          <text x="20" y="70" font-size="10" fill="#0891b2">Bangun audiens harian</text>

          <rect x="8" y="96" width="172" height="64" rx="10" fill="rgba(5,150,105,0.10)" stroke="#059669" stroke-width="1.4"/>
          <text x="20" y="118" font-size="11.5" font-weight="800" fill="currentColor">Konsultasi IT &amp; SEO</text>
          <text x="20" y="135" font-size="10.5" fill="#64748b">${frl.url_blog_di_sitemap ?? 0} Artikel SEO aktif</text>
          <text x="20" y="150" font-size="10" fill="#059669">Jaring lead B2B &amp; SaaS</text>

          <rect x="8" y="180" width="172" height="64" rx="10" fill="rgba(217,119,6,0.10)" stroke="#d97706" stroke-width="1.4"/>
          <text x="20" y="202" font-size="11.5" font-weight="800" fill="currentColor">Kiddosia &amp; Store</text>
          <text x="20" y="219" font-size="10.5" fill="#64748b">Status: Persiapan</text>
          <text x="20" y="234" font-size="10" fill="#d97706">Menunggu Gerbang G-4</text>

          <!-- Column 2: Mesin Konversi & Produk -->
          <rect x="270" y="24" width="175" height="80" rx="10" fill="rgba(124,58,237,0.12)" stroke="#7c3aed" stroke-width="1.6"/>
          <text x="282" y="47" font-size="12" font-weight="800" fill="currentColor">ClipForge AI</text>
          <text x="282" y="64" font-size="10.5" fill="#64748b">${clp.provider_aktif ?? 0}/6 Portal · ${clp.total_rendered_mp4 ?? 0} MP4</text>
          <text x="282" y="81" font-size="10.5" fill="#64748b">${clp.link_submit_ok ?? 0} tersubmit · ${clp.verified_views_total ?? 0} views</text>
          <text x="282" y="96" font-size="10" fill="#7c3aed">Payout per views (RPM)</text>

          <rect x="270" y="114" width="175" height="68" rx="10" fill="rgba(37,99,235,0.12)" stroke="#2563eb" stroke-width="1.6"/>
          <text x="282" y="136" font-size="12" font-weight="800" fill="currentColor">Izzistack + Bittybe</text>
          <text x="282" y="153" font-size="10.5" fill="#64748b">Izzistack: ${izz.tenant_aktif ?? 0}/${izz.tenant ?? 0} tenant</text>
          <text x="282" y="169" font-size="10.5" fill="#64748b">Bittybe: ${btb.pengguna ?? 0} user (${btb.premium_aktif ?? 0} prem)</text>

          <rect x="270" y="192" width="175" height="52" rx="10" fill="rgba(100,116,139,0.10)" stroke="#64748b" stroke-width="1.2"/>
          <text x="282" y="214" font-size="11.5" font-weight="800" fill="currentColor">OrderDesk &amp; Game Lab</text>
          <text x="282" y="231" font-size="10" fill="#64748b">Inkubasi internal (${kid.formulir_masuk_total ?? 0} order)</text>

          <!-- Column 3: Hasil & Gate Pemilik -->
          <rect x="505" y="24" width="128" height="80" rx="10" fill="rgba(5,150,105,0.12)" stroke="#059669" stroke-width="1.5"/>
          <text x="515" y="48" font-size="11.5" font-weight="800" fill="currentColor">Payout Clipper</text>
          <text x="515" y="66" font-size="12" font-weight="800" fill="#059669">${formatIdr(clp.est_idr_earned ?? 0)}</text>
          <text x="515" y="83" font-size="9.5" fill="#64748b">Potensi 50K/klip:</text>
          <text x="515" y="96" font-size="10" font-weight="700" fill="#059669">${formatIdr(clp.potential_50k_idr ?? 0)}</text>

          <rect x="505" y="114" width="128" height="68" rx="10" fill="rgba(217,119,6,0.13)" stroke="#d97706" stroke-width="1.5"/>
          <text x="515" y="137" font-size="11.5" font-weight="800" fill="currentColor">Bagian Izzistack</text>
          <text x="515" y="154" font-size="10.5" fill="#64748b">${izz.duitku?.bagian == null ? 'Belum tersedia' : formatIdr(izz.duitku.bagian)}</text>
          <text x="515" y="170" font-size="10" fill="#d97706">Catatan Duitku</text>

          <rect x="505" y="192" width="128" height="52" rx="10" fill="rgba(225,29,72,0.10)" stroke="#e11d48" stroke-width="1.4"/>
          <text x="515" y="214" font-size="11.5" font-weight="800" fill="currentColor">Aksi Pemilik</text>
          <text x="515" y="232" font-size="10.5" font-weight="700" fill="#e11d48">${gatesCount} keputusan</text>
        </svg>
      </div>
    `;
  }

  function renderTaskHealthChart(tasks) {
    const entries = Object.entries(tasks);
    if (!entries.length) {
      $('infographic-tasks').innerHTML = '<p class="card-sub">Belum ada data tugas terjadwal.</p>';
      return;
    }
    const groups = [
      { title: 'Otomasi Pagi, Sosmed & Clipper', items: [] },
      { title: 'Sistem Kantor HQ', items: [] },
      { title: 'Server Produk (Izzistack & Bittybe)', items: [] },
    ];
    for (const [name, info] of entries) {
      if (name.startsWith('PT_CBA')) groups[0].items.push([name, info]);
      else if (name.startsWith('CBA-HQ')) groups[1].items.push([name, info]);
      else groups[2].items.push([name, info]);
    }
    $('infographic-tasks').innerHTML = groups.filter((g) => g.items.length).map((g) => `
      <div class="sub-group-title">${escapeHtml(g.title)}</div>
      ${g.items.map(([name, info]) => {
        const ok = info.hasil === 0 || info.status === 'Running';
        const badge = ok ? 'badge-emerald' : 'badge-amber';
        return `
          <div class="bar-meta" style="padding:4px 0;border-bottom:1px solid var(--border)">
            <span>${escapeHtml(name)}</span>
            <span class="badge ${badge}">${escapeHtml(info.status)} (exit ${info.hasil})</span>
          </div>
        `;
      }).join('')}
    `).join('');
  }

  function renderActivityTimeline(actions) {
    const el = $('recent-actions-list');
    if (!el) return;
    if (!actions.length) {
      el.innerHTML = '<p class="card-sub">Belum ada aktivitas kantor tercatat hari ini.</p>';
      return;
    }
    el.innerHTML = actions.slice(0, 10).map((a) => `
      <div class="gate-item">
        <div class="gate-head">
          <span class="gate-title">${escapeHtml(a.title || a.judul || 'Aktivitas')}</span>
          <span class="badge badge-muted mono">${escapeHtml(a.time || a.waktu || '')}</span>
        </div>
        <div class="card-sub">${escapeHtml(a.summary || a.ringkas || '')}</div>
      </div>
    `).join('');
  }

  /* ==================== MENU 2: LINI BISNIS (6 UNIT MANDIRI) ==================== */

  function matchBlockersForUnit(unitId, gates, queue) {
    const kwMap = {
      izzistack: ['izzistack', 'izzi-'],
      bittybe: ['bittybe', 'btb-'],
      clipforge: ['clipforge', 'clipper', 'contentrewards', 'buffer'],
      media_yt: ['yt-', 'lumen', 'lost ledger', 'sosmed', 'metricool'],
      freelance: ['freelance', 'frl-', 'brief-intake', 'worker'],
      kiddosia_com: ['kiddosia', 'kid-', 'oto-k1', 'netlify', 'duitku', 'merchant'],
    };
    const kws = kwMap[unitId] || [];
    const gHits = (gates || []).filter((g) => {
      const txt = `${g.id} ${g.title} ${g.description}`.toLowerCase();
      return kws.some((k) => txt.includes(k));
    });
    const qHits = (queue || []).filter((q) => {
      if (q.done) return false;
      const txt = `${q.business_unit} ${q.task}`.toLowerCase();
      return kws.some((k) => txt.includes(k));
    });
    return { gates: gHits, queue: qHits, total: gHits.length + qHits.length };
  }

  function buildSixBusinessUnits(s) {
    const rupiah = n => n == null ? 'Belum tersedia' : formatIdr(n);
    const m = s.metrik || {};
    const izz = m.izzistack || {};
    const btb = m.bittybe || {};
    const frl = m.freelance || {};
    const clp = m.clipper || {};
    const med = m.media_sosmed || {};
    const kid = m.kiddosia || {};
    const dig = m.digital_commerce || {};
    const gates = s.approval_gates || [];
    const queue = s.antrean_kerja || [];

    const raw = [
      {
        id: 'izzistack',
        name: 'Izzistack',
        category: 'B2B SaaS ERP',
        stage: izz.situs_http === 200 ? 'Situs aktif' : 'Periksa koneksi',
        stageBadge: izz.situs_http === 200 ? 'badge-emerald' : 'badge-amber',
        color: '#2563eb',
        url: 'https://izzistack.com',
        what: 'Kasir, stok, akuntansi dan pengelolaan pegawai gratis. Usaha dapat mendukung lewat donasi dan pembayaran terintegrasi.',
        headline: `${izz.tenant_aktif ?? '—'} / ${izz.tenant ?? '—'} usaha berstatus aktif`,
        revenueText: rupiah(izz.pendapatan_bulan_ini_idr),
        healthText: `HTTP ${izz.situs_http ?? '-'} (Job: ${izz.job_harian || '-'})`,
        metrics: [
          { k: 'Transaksi lunas di buku Duitku', v: izz.duitku?.transaksi ?? 'Belum tersedia' },
          { k: 'Nilai pokok transaksi', v: rupiah(izz.duitku?.pokok) },
          { k: 'Bagian Izzistack tercatat', v: rupiah(izz.duitku?.bagian) },
          { k: 'Bagian yang sudah diterima', v: rupiah(izz.bagian_diterima_idr) },
          { k: 'Simulasi target 1% dari pokok', v: rupiah(izz.duitku?.simulasi_satu_persen) },
          { k: 'Donasi QRIS', v: izz.donasi_idr == null ? 'Belum terhubung' : rupiah(izz.donasi_idr) },
          { k: 'Nilai faktur lunas', v: rupiah(izz.nilai_faktur_idr) },
          { k: 'Prospek unik setelah disaring', v: m.prospek?.izzistack?.unik ?? 'Belum tersedia' },
          { k: 'Perlu ditindaklanjuti dengan izin', v: m.prospek?.izzistack?.jatuh_tempo ?? 'Belum tersedia' },
          { k: 'Menjadi pelanggan', v: m.prospek?.izzistack?.konversi == null ? 'Belum dapat dihitung' : m.prospek.izzistack.konversi + '%' },
        ],
        subUnits: [
          { title: 'Duitku', desc: !izz.duitku ? 'Data buku transaksi belum terbaca.' : izz.duitku.perlu_cek ? `${izz.duitku.perlu_cek} transaksi perlu diperiksa dan belum dihitung.` : 'Cocokkan bagian tercatat dengan setoran bank. Tarif per metode bisa berbeda.' },
          { title: 'Donasi', desc: 'Cocokkan setoran QRIS dengan laporan penyedia sebelum menjumlahkan pemasukan.' },
          { title: 'Cadangan', desc: 'Lihat umur paket terenkripsi di Kondisi layanan pada menu Organisasi AI.' },
        ],
      },
      {
        id: 'bittybe',
        name: 'Bittybe',
        category: 'Consumer App 18+',
        stage: 'Live Produksi',
        stageBadge: 'badge-emerald',
        color: '#e11d48',
        url: 'https://bittybe.com',
        what: 'Aplikasi sosial & matching terverifikasi 18+ dengan sistem langganan Premium dan top-up Diamond.',
        headline: `${btb.pengguna ?? 0} User Terverifikasi`,
        revenueText: formatIdr(btb.topup_bulan_ini_idr || 0),
        healthText: `HTTP ${btb.situs_http ?? '-'} (Moderasi: ${btb.laporan_moderasi_terbuka ?? 0})`,
        metrics: [
          { k: 'Pengguna Terverifikasi', v: `${btb.pengguna ?? 0}` },
          { k: 'Anggota Premium', v: `${btb.premium_aktif ?? 0}` },
          { k: 'Waitlist', v: `${btb.waitlist ?? 0}` },
          { k: 'Topup Bulan Ini', v: formatIdr(btb.topup_bulan_ini_idr || 0) },
        ],
        subUnits: [
          { title: 'Aplikasi Web & Auth', desc: 'bittybe.com aktif 200 + halaman ketentuan pembelian 200' },
          { title: 'Monetisasi Diamond', desc: 'Menunggu persetujuan Merchant Duitku PT CBA agar top-up live' },
          { title: 'Funnel Sosmed', desc: 'Akun @bittybe.idn (Buffer + Metricool) mendorong trafik pengguna baru' },
        ],
      },
      {
        id: 'clipforge',
        name: 'ClipForge AI',
        category: 'Auto-Clipper (6 Portal)',
        stage: 'Live Aktif',
        stageBadge: 'badge-violet',
        color: '#7c3aed',
        url: 'http://127.0.0.1:8765/cba',
        what: 'Divisi AI pemotong klip podcast/brand berbayar per views (Content Rewards, Whop, Vyro, Clippo ID, Konten.com, Ternak Klip) dengan upload Buffer anti-duplikat TikTok vs YT Shorts.',
        headline: `${clp.link_submit_ok ?? 0} Submit · ${clp.verified_views_total ?? 0} Views`,
        revenueText: `${formatIdr(clp.est_idr_earned || 0)} (Potensi 50K: ${formatIdr(clp.potential_50k_idr || 0)})`,
        healthText: `${clp.provider_aktif ?? 0}/${clp.provider_total ?? 6} Sesi Portal Siap`,
        metrics: [
          { k: 'Klip MP4 Selesai', v: `${clp.total_rendered_mp4 ?? 0} MP4` },
          { k: 'Terjadwal TikTok / YT', v: `${clp.tiktok_terjadwal ?? 0} TT / ${clp.youtube_terjadwal ?? 0} YT` },
          { k: 'Link Tersubmit / Views', v: `${clp.link_submit_ok ?? 0} link / ${clp.verified_views_total ?? 0} views` },
          { k: 'Estimasi Saat Ini', v: `$${(clp.est_usd_earned ?? 0).toFixed(2)} (${formatIdr(clp.est_idr_earned || 0)})` },
        ],
        subUnits: [
          { title: 'Hunter & Compliance', desc: `${clp.campaign_terindeks ?? 0} campaign terindeks dari portal global & Indonesia` },
          { title: 'Auto-Submitter (<30m)', desc: 'YouTube RSS gratis + ContentRewards API aktif; Buffer API dalam jeda kuota 24h' },
        ],
        jumpTab: 'clipper',
        jumpLabel: 'Buka Tracker Lengkap 13 Klip',
      },
      {
        id: 'media_yt',
        name: 'Media, Berita & YouTube',
        category: 'Produksi Konten Organik',
        stage: 'Otomasi Harian',
        stageBadge: 'badge-cyan',
        color: '#0891b2',
        url: '',
        what: 'Mesin konten organik harian (8 akun sosmed multi-gaya Lemo-Opuscar + berita pagi 5W+1H) serta 3 kanal YouTube mandiri (terpisah dari Clipper & toko mainan).',
        headline: `${med.video_terender ?? 0} Video · ${(med.youtube_katolik_episode || 0) + (med.youtube_kids_tracks || 0)} YouTube`,
        revenueText: 'Target 100K Followers / Funnel Bio',
        healthText: `${med.akun_aktif ?? 8} Akun · ${med.entri_jadwal_v4 ?? 0} Jadwal Buffer`,
        metrics: [
          { k: 'Video Sosmed Terender', v: `${med.video_terender ?? 0} MP4` },
          { k: 'Bedah Berita Pagi (06:15)', v: `Episode #${med.bedah_berita_total ?? 0}` },
          { k: 'Albertus Biz/Mil (06:45)', v: `Episode #${med.albertus_biz_mil_total ?? 0}` },
          { k: 'YouTube Katolik + BloxTunes', v: `${med.youtube_katolik_episode ?? 0} ep + ${med.youtube_kids_tracks ?? 0} lagu` },
        ],
        subUnits: [
          { title: 'Konten Harian & Berita', desc: '@bedah.berita, @albertus.freddi, @fakta.jarangtau, @katekese.katolik (berjalan tiap pagi)' },
          { title: 'YouTube Lumen Fidei', desc: `${med.youtube_katolik_episode ?? 0} episode Katolik (3 musim) & 28 karakter siap; menunggu OAuth YouTube Anda` },
          { title: 'YouTube BloxTunes (Kids Music)', desc: `${med.youtube_kids_tracks ?? 0} lagu Roblox ID/EN (berdiri sendiri, terpisah dari Kiddosia)` },
          { title: 'Arsip The Lost Ledger', desc: '30 storyboard misteri panjang (arsip, menunggu putusan lanjut atau tutup)' },
        ],
        jumpTab: 'media',
        jumpLabel: 'Buka Jadwal Sosmed & YouTube',
      },
      {
        id: 'freelance',
        name: 'Produk digital & konsultasi IT',
        category: 'Gumroad, jasa dan blog',
        stage: 'Live Publik',
        stageBadge: 'badge-emerald',
        color: '#059669',
        url: 'https://albertusfreddi.github.io/',
        what: 'Layanan arsitektur software, otomasi AI, dan keamanan cloud untuk klien korporasi/UMKM (dipisah bersih dari konten TikTok harian & Game Studio).',
        headline: dig.gumroad ? `${dig.gumroad.terbit} produk Gumroad · laporan ${dig.gumroad.tanggal}` : 'Katalog belum terbaca',
        revenueText: dig.gumroad ? `${dig.gumroad.penjualan_berbayar} pembelian hingga ${dig.gumroad.tanggal}` : 'Belum ada laporan',
        healthText: `Situs konsultasi HTTP ${frl.situs_http ?? '-'}`,
        metrics: [
          { k: 'Status Situs Utama', v: `HTTP ${frl.situs_http ?? '-'}` },
          { k: 'Artikel di Sitemap SEO', v: `${frl.url_blog_di_sitemap ?? 0}` },
          { k: 'Build Terakhir', v: frl.pages_build ? String(frl.pages_build).slice(0, 16) : '-' },
          { k: 'Versi gratis', v: dig.gumroad?.gratis ?? 'Belum tersedia' },
          { k: 'Versi berbayar', v: dig.gumroad?.berbayar ?? 'Belum tersedia' },
          { k: 'Pembelian berbayar', v: dig.gumroad?.penjualan_berbayar ?? 'Belum tersedia' },
        ],
        subUnits: [
          { title: 'Langkah berikutnya', desc: 'Mulai dengan Profit Pocket gratis. Tunjukkan cara menghitung laba satu transaksi. Tautkan versi lengkap di halaman yang sama.' },
          { title: 'Cara menilai hasil', desc: 'Bandingkan pengambilan versi gratis dan pembelian pada laporan Gumroad berikutnya. Periksa bukti pembayaran sebelum mencatat uang masuk.' },
        ],
      },
      {
        id: 'kiddosia_com',
        name: 'Kiddosia & Commerce Lab',
        category: 'Mainan edukasi dan inkubasi',
        stage: 'Persiapan (Belum Jualan)',
        stageBadge: 'badge-amber',
        color: '#d97706',
        url: 'https://kiddosia.netlify.app',
        what: 'Kelompok lini perdagangan dan eksperimen produk yang masih dalam tahap persiapan internal (belum membuka transaksi publik).',
        headline: `${dig.modul_tersedia ?? 0}/5 Modul Siap · HTTP ${kid.situs_http ?? '-'}`,
        revenueText: 'Rp 0 (Fase Persiapan)',
        healthText: 'Menunggu Gerbang G-4 & Merchant',
        metrics: [
          { k: 'Kiddosia Web / Formulir', v: `HTTP ${kid.situs_http ?? '-'} / ${kid.formulir_masuk_total ?? 0} form` },
          { k: 'Konten IG @kiddosia.id', v: '48 draft ditahan revisi' },
          { k: 'Modul Toko & Utilitas', v: `${dig.modul_tersedia ?? 0} / 5 repositori lokal` },
          { k: 'Status Jualan Publik', v: 'Ditahan (Gerbang G-4)' },
        ],
        subUnits: [
          { title: '1. Kiddosia (Mainan Edukasi D2C)', desc: 'kiddosia.netlify.app hidup sebagai etalase statis; backend pesanan belum dibuat' },
          { title: '2. Digital Store & OrderDesk', desc: 'Katalog produk digital & manajemen order tersedia di lokal' },
          { title: '3. CekResi & Affiliate', desc: 'Utilitas lacak resi & cetak biru portal mitra (cba-partner) tahap persiapan' },
          { title: '4. CBA Game Studio', desc: 'Folder R&D game internal (terpisah dari Konsultasi IT)' },
        ],
      },
    ];

    return raw.map((u) => ({
      ...u,
      blockers: matchBlockersForUnit(u.id, gates, queue),
    }));
  }

  function renderBusinessSection(s) {
    const units = buildSixBusinessUnits(s);
    const blockersMap = Object.fromEntries(units.map((u) => [u.id, u.blockers.total]));

    const stageEl = $('biz-3d-stage');
    if (stageEl && !STATE.scene3d && $('panel-business')?.classList.contains('active')) {
      STATE.scene3d = mountBusinessEcosystem3D(stageEl, s.metrik || {}, {
        selectedId: STATE.selectedBizId,
        blockersMap,
        onSelectLine: (id) => {
          STATE.selectedBizId = id || 'izzistack';
          renderBusinessSection(STATE.data || s);
        },
      });
    } else if (STATE.scene3d) {
      STATE.scene3d.setSelected(STATE.selectedBizId);
    }

    const selEl = $('biz-selector-list');
    if (selEl) {
      selEl.innerHTML = units.map((u) => {
        const active = STATE.selectedBizId === u.id;
        const blkBadge = u.blockers.total > 0
          ? `<span class="badge badge-amber">${u.blockers.total} aksi Anda</span>`
          : `<span class="badge ${u.stageBadge}">${escapeHtml(u.stage)}</span>`;
        return `
          <button type="button" class="biz-select-item ${active ? 'active' : ''}" style="--unit-accent:${u.color}" data-biz-select="${escapeHtml(u.id)}" aria-selected="${active}">
            <div>
              <div class="biz-select-name">${escapeHtml(u.name)} <span class="card-sub">· ${escapeHtml(u.category)}</span></div>
              <div class="biz-select-sub">${escapeHtml(u.headline)}</div>
            </div>
            ${blkBadge}
          </button>
        `;
      }).join('');
    }

    const toggleBtn = $('btn-biz-show-all');
    if (toggleBtn) {
      toggleBtn.textContent = STATE.selectedBizId === 'all' ? 'Fokus 1 Lini Saja' : 'Lihat Ringkasan 6 Lini';
      toggleBtn.classList.toggle('active', STATE.selectedBizId === 'all');
    }

    // Deep-Dive Inspector (1 Unit Clean Focus or Compact All)
    const targetUnits = STATE.selectedBizId === 'all'
      ? units
      : [units.find((u) => u.id === STATE.selectedBizId) || units[0]];

    $('business-cards').innerHTML = targetUnits.map((u) => `
      <article class="inspector-card" style="--unit-accent:${u.color};margin-bottom:14px">
        <div class="card-head" style="margin-bottom:0">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <div class="card-title" style="font-size:17px">${escapeHtml(u.name)}</div>
              <span class="badge ${u.stageBadge}">${escapeHtml(u.stage)}</span>
              <span class="badge badge-muted">${escapeHtml(u.category)}</span>
            </div>
            <p class="card-sub" style="margin-top:4px">${escapeHtml(u.what)}</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${u.url ? `<a class="btn btn-sm" href="${escapeHtml(u.url)}" target="_blank" rel="noopener">Buka Situs / Hub</a>` : ''}
            ${u.jumpTab ? `<button class="btn btn-sm btn-primary" type="button" data-jump-tab="${escapeHtml(u.jumpTab)}">${escapeHtml(u.jumpLabel)}</button>` : ''}
          </div>
        </div>

        <div class="inspector-metrics">
          ${u.metrics.map((mt) => `
            <div class="unit-metric-cell">
              <div class="unit-metric-k">${escapeHtml(mt.k)}</div>
              <div class="unit-metric-v">${escapeHtml(mt.v)}</div>
            </div>
          `).join('')}
        </div>

        <div>
          <div class="card-sub" style="font-weight:700;margin-bottom:8px">Komponen di Dalam Lini Ini (Tanpa Tercampur Lini Lain):</div>
          <div class="inspector-subgrid">
            ${u.subUnits.map((su) => `
              <div class="mini-stat-box">
                <strong>${escapeHtml(su.title)}</strong>
                <span class="card-sub">${escapeHtml(su.desc)}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div>
          <div class="card-sub" style="font-weight:700;margin-bottom:8px">
            Hambatan / Menunggu Keputusan Pemilik (${u.blockers.total} item terdeteksi):
          </div>
          ${u.blockers.gates.length || u.blockers.queue.length ? `
            <div class="blocker-list">
              ${u.blockers.gates.slice(0, 4).map((g) => {
                const h = humanizeGate(g);
                return `
                  <div class="blocker-item">
                    <div><strong>${escapeHtml(h.headline)}</strong> <span class="badge badge-amber" style="margin-left:6px">${escapeHtml(h.unit)}</span></div>
                    <div class="gate-human-body" style="margin-top:6px;margin-bottom:0">
                      ${h.paragraphs.slice(0, 2).map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
                      ${h.steps.length ? `<ol class="gate-steps">${h.steps.map((st) => `<li>${escapeHtml(st)}</li>`).join('')}</ol>` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
              ${u.blockers.queue.slice(0, 4).map((q) => {
                const hq = humanizeTextBlock(q.task, q.business_unit);
                return `
                  <div class="blocker-item">
                    <div><strong>${escapeHtml(hq.headline)}</strong> <span class="badge badge-muted" style="margin-left:6px">Antrean ${escapeHtml(q.business_unit)}</span></div>
                    <div class="gate-human-body" style="margin-top:6px;margin-bottom:0">
                      ${hq.paragraphs.slice(0, 2).map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
                      ${hq.steps.length ? `<ol class="gate-steps">${hq.steps.map((st) => `<li>${escapeHtml(st)}</li>`).join('')}</ol>` : ''}
                    </div>
                    ${hq.paragraphs.length > 2 ? `
                      <details class="gate-details" style="margin-top:6px;margin-bottom:0">
                        <summary>Lihat lanjutan catatan antrean</summary>
                        <div class="gate-detail">${hq.paragraphs.slice(2).map((p) => `<p style="margin:0 0 6px">${escapeHtml(p)}</p>`).join('')}</div>
                      </details>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          ` : '<p class="card-sub">Tidak ada hambatan khusus yang menahan lini ini.</p>'}
        </div>
      </article>
    `).join('');

    // Infografis Progres & Prioritas Dampak (Tanpa angka fiktif)
    const matrixEl = $('biz-infographic-readiness');
    if (matrixEl) {
      const stage1 = units.filter((u) => u.id === 'izzistack' || u.id === 'bittybe');
      const stage2 = units.filter((u) => u.id === 'clipforge' || u.id === 'media_yt');
      const stage3 = units.filter((u) => u.id === 'freelance' || u.id === 'kiddosia_com');
      const renderStageBox = (title, badgeCls, badgeText, list) => `
        <div class="infog-stage-card">
          <div class="infog-stage-head">
            <span class="infog-stage-title">${title}</span>
            <span class="badge ${badgeCls}">${badgeText}</span>
          </div>
          <div class="infog-unit-list">
            ${list.map((u) => `
              <div class="infog-unit-pill">
                <div>
                  <strong>${escapeHtml(u.name)}</strong>
                  <div class="card-sub">${escapeHtml(u.headline)}</div>
                </div>
                <div class="infog-dots" title="${u.blockers.total ? `${u.blockers.total} item menunggu pemilik` : 'Lancar'}">
                  <span class="infog-dot done"></span>
                  <span class="infog-dot done"></span>
                  <span class="infog-dot ${u.blockers.total ? 'wait' : 'done'}"></span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;

      matrixEl.innerHTML = `
        <div class="infog-stage-grid">
          ${renderStageBox('1. Produk Utama & Monetisasi', 'badge-emerald', 'Live', stage1)}
          ${renderStageBox('2. Mesin Konten & Traffic', 'badge-violet', 'Aktif Harian', stage2)}
          ${renderStageBox('3. Jasa B2B & Toko Baru', 'badge-amber', 'Ekspansi', stage3)}
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Lini Bisnis</th>
                <th>Kategori &amp; Status</th>
                <th>Aset / Kinerja Nyata</th>
                <th>Pendapatan / Estimasi</th>
                <th>Butuh Aksi Pemilik</th>
              </tr>
            </thead>
            <tbody>
              ${units.map((u) => `
                <tr>
                  <td><strong>${escapeHtml(u.name)}</strong></td>
                  <td><span class="badge ${u.stageBadge}">${escapeHtml(u.stage)}</span><div class="card-sub">${escapeHtml(u.category)}</div></td>
                  <td class="mono">${escapeHtml(u.headline)}<div class="card-sub">${escapeHtml(u.healthText)}</div></td>
                  <td class="mono">${escapeHtml(u.revenueText)}</td>
                  <td><span class="badge ${u.blockers.total ? 'badge-amber' : 'badge-emerald'}">${u.blockers.total ? `${u.blockers.total} item tertahan` : 'Lancar'}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
  }

  /* ==================== MENU 3: AUTO-CLIPPER & PORTAL ==================== */

  async function triggerClipperSync(btn) {
    if (btn) { btn.disabled = true; btn.textContent = 'Menyinkronkan & Cek Submit...'; }
    try {
      const d = await apiFetch('/api/clipper/sync', { method: 'POST', body: '{}' });
      if (d.ok) {
        showToast(d.message || 'Clipper disinkronkan.');
        if (d.state) {
          STATE.data = d.state;
          renderOverview(d.state);
          renderBusinessSection(d.state);
          renderClipperPanel(d.state);
        } else {
          await loadState();
        }
      } else {
        showToast(d.message || 'Sinkronisasi gagal.');
      }
    } catch (err) {
      showToast('Info: ' + (err.message || 'Gunakan Segarkan Data.'));
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Cek & Submit Klip Sekarang'; }
    }
  }

  function renderClipperPanel(s) {
    const clp = ((s || {}).metrik || {}).clipper || {};
    const clips = clp.clips || [];
    const bufNote = clp.buffer_status || 'ok';
    const mp4Total = clp.total_rendered_mp4 ?? 0;
    const schedTotal = (clp.tiktok_terjadwal ?? 0) + (clp.youtube_terjadwal ?? 0);
    const subOk = clp.link_submit_ok ?? 0;
    const viewsTotal = clp.verified_views_total ?? 0;

    const funnelEl = $('clipper-funnel-svg');
    if (funnelEl) {
      const stages = [
        { step: '01 RENDER', val: `${mp4Total} MP4`, lbl: 'Klip siap dengan hook', pct: 100 },
        { step: '02 UPLOAD', val: `${clp.tiktok_terjadwal ?? 0} TT / ${clp.youtube_terjadwal ?? 0} YT`, lbl: 'Split anti-duplikat Buffer', pct: mp4Total ? Math.min(100, Math.round((schedTotal / (mp4Total * 1.5)) * 100)) : 0 },
        { step: '03 SUBMIT', val: `${subOk} Link`, lbl: 'Tersubmit (<30 menit)', pct: mp4Total ? Math.min(100, Math.round((subOk / mp4Total) * 100)) : 0 },
        { step: '04 VIEWS', val: `${viewsTotal} Views`, lbl: 'Analitik live ContentRewards', pct: viewsTotal > 0 ? Math.min(100, Math.max(15, Math.round((viewsTotal / 1000) * 100))) : 5 },
        { step: '05 HASIL', val: formatIdr(clp.est_idr_earned ?? 0), lbl: `Potensi 50K/klip: ${formatIdr(clp.potential_50k_idr ?? 0)}`, pct: 18 },
      ];
      funnelEl.innerHTML = `
        <div class="funnel-steps">
          ${stages.map((st) => `
            <div class="funnel-step">
              <div class="funnel-step-num">${escapeHtml(st.step)}</div>
              <div class="funnel-step-val">${escapeHtml(st.val)}</div>
              <div class="funnel-step-lbl">${escapeHtml(st.lbl)}</div>
              <div class="bar-track" style="margin-top:8px"><div class="bar-fill" style="width:${st.pct}%;background:var(--violet)"></div></div>
            </div>
          `).join('')}
        </div>
        <div class="mini-stat-box">
          <strong>Status Koneksi Buffer &amp; ContentRewards</strong>
          <span class="card-sub">ContentRewards API: <strong>${clp.cr_connected ? 'Terhubung' : 'Offline'}</strong> · Buffer: <code>${escapeHtml(bufNote)}</code> · Campaign Terindeks: <strong>${clp.campaign_terindeks ?? 0}</strong></span>
        </div>
      `;
    }

    const portalsEl = $('clipper-portals-grid');
    if (portalsEl) {
      const srcList = clp.portal_sources || [];
      const findFound = (key) => {
        const hit = srcList.find((x) => (x.key || '').toLowerCase() === key || (x.source || '').toLowerCase().includes(key));
        return hit ? hit.found : null;
      };
      const crCnt = findFound('contentrewards');
      const portals = [
        { name: 'Content Rewards', region: 'Global (USD)', url: 'https://contentrewards.com', note: `${crCnt !== null ? crCnt + ' campaign live · ' : ''}${subOk} link tersubmit` },
        { name: 'Whop', region: 'Global (USD)', url: 'https://whop.com', note: 'Sesi aktif (payout & discover)' },
        { name: 'Vyro', region: 'Global (USD)', url: 'https://vyro.com', note: `Sesi aktif (${findFound('vyro') ?? 0} campaign terbuka)` },
        { name: 'Clippo ID', region: 'Indonesia (IDR)', url: 'https://app.clippo.id', note: `Sesi aktif (${findFound('clippo') ?? 0} campaign terbuka)` },
        { name: 'Konten.com', region: 'Indonesia (IDR)', url: 'https://konten.com', note: `Sesi aktif · Earned: ${formatIdr(clp.konten_earned_idr ?? 0)}` },
        { name: 'Ternak Klip', region: 'Indonesia (IDR)', url: 'https://app.ternakklip.com', note: `Sesi aktif (${findFound('ternakklip') ?? 0} campaign terbuka)` },
      ];
      portalsEl.innerHTML = portals.map((pt) => `
        <div class="mini-stat-box">
          <strong><a href="${escapeHtml(pt.url)}" target="_blank" rel="noopener">${escapeHtml(pt.name)}</a></strong>
          <div class="card-sub">${escapeHtml(pt.region)} · ${escapeHtml(pt.note)}</div>
        </div>
      `).join('');
    }

    const liveSubList = (((s || {}).clipforge_submitted || {}).clips || []).map((c) => ({
      campaign: c.campaign || '-',
      filename: (c.url || '').split('/').pop() || 'live-post',
      website: 'Content Rewards',
      campaign_url: 'https://contentrewards.com',
      cpm_display: 'Live API',
      platform: (c.platform || '-').toUpperCase(),
      upload_status: 'Sudah Upload',
      post_url: c.url || '',
      views: Number(c.views || 0),
      est_usd: Number(c.est_usd || 0),
      est_idr: Math.round(Number(c.est_usd || 0) * 16000),
      potential_50k_idr: 0,
      submitted_ok: true,
      submit_status: `Submit OK (${c.status || 'tracking'})`,
    }));

    const seenPostUrls = new Set(liveSubList.map((x) => x.post_url).filter(Boolean));
    const activeClips = [...liveSubList];
    for (const c of clips) {
      if (c.post_url && !seenPostUrls.has(c.post_url)) {
        seenPostUrls.add(c.post_url);
        activeClips.push(c);
      }
    }

    const filteredClips = activeClips.filter((c) => {
      const st = String(c.submit_status || '').toLowerCase();
      if (STATE.clipFilter === 'submitted') return Boolean(c.submitted_ok);
      if (STATE.clipFilter === 'pending') return !c.submitted_ok && !st.includes('lewat');
      if (STATE.clipFilter === 'expired') return st.includes('lewat') || (!c.submitted_ok && st.includes('belum submit'));
      return true;
    });
    const activeViews = activeClips.reduce((acc, c) => acc + Number(c.views || 0), 0);
    const ytUploaded = activeClips.filter((c) => String(c.platform || '').toUpperCase().includes('YOUTUBE')).length;
    const ttUploaded = activeClips.filter((c) => String(c.platform || '').toUpperCase().includes('TIKTOK')).length;
    const activeSubOk = activeClips.filter((c) => Boolean(c.submitted_ok)).length;

    const subLbl = $('clipper-table-sub');
    if (subLbl) {
      subLbl.textContent = `Menampilkan ${filteredClips.length} dari ${activeClips.length} klip ter-upload (${ytUploaded} YouTube · ${ttUploaded} TikTok · ${activeSubOk} sudah submit) · ${activeViews.toLocaleString('id-ID')} views · ${formatIdr(clp.est_idr_earned ?? 0)} ($${(clp.est_usd_earned ?? 0).toFixed(2)})`;
    }

    const tableEl = $('media-youtube-arsip');
    if (!tableEl) return;
    const clipRowsHtml = filteredClips.map((c) => {
      const subBadge = c.submitted_ok
        ? 'badge-emerald'
        : (String(c.submit_status || '').includes('Menunggu') ? 'badge-primary' : 'badge-amber');
      const linkHtml = c.post_url
        ? `<a href="${escapeHtml(c.post_url)}" target="_blank" rel="noopener">Buka Link</a>`
        : '<span class="card-sub">-</span>';
      const campLink = c.campaign_url
        ? `<a href="${escapeHtml(c.campaign_url)}" target="_blank" rel="noopener">${escapeHtml(c.website || 'Portal')}</a>`
        : escapeHtml(c.website || '-');
      return `
        <tr>
          <td><strong>${escapeHtml(c.campaign || '-')}</strong><div class="card-sub"><code>${escapeHtml(c.filename || '-')}</code></div></td>
          <td>${campLink}<div class="card-sub mono">${escapeHtml(c.cpm_display || '-')}</div></td>
          <td><span class="badge badge-muted">${escapeHtml(c.platform || '-')}</span><div class="card-sub">${escapeHtml(c.upload_status || '-')}</div></td>
          <td>${linkHtml}</td>
          <td class="mono"><strong>${Number(c.views || 0).toLocaleString('id-ID')}</strong><div class="card-sub">$${Number(c.est_usd || 0).toFixed(2)} · ${formatIdr(c.est_idr || 0)}</div></td>
          <td><span class="badge ${subBadge}">${escapeHtml(c.submit_status || '-')}</span><div class="card-sub">Potensi 50K: ${formatIdr(c.potential_50k_idr || 0)}</div></td>
        </tr>
      `;
    }).join('');

    tableEl.innerHTML = filteredClips.length ? `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Campaign &amp; File MP4</th><th>Website &amp; CPM</th><th>Platform &amp; Upload</th><th>Link Tayang</th><th>Analitik &amp; Hasil</th><th>Status Submit</th></tr></thead>
          <tbody>${clipRowsHtml}</tbody>
        </table>
      </div>
    ` : '<p class="card-sub">Tidak ada klip untuk filter yang dipilih.</p>';
  }

  /* ==================== MENU 4: MEDIA, BERITA & YOUTUBE ==================== */

  async function loadMedia() {
    void loadKidsProduction();
    try {
      const [sos, ytSeri, ytOld, ytKids, blog] = await Promise.allSettled([
        apiFetch('/api/sosmed'),
        apiFetch('/api/youtube/seri'),
        apiFetch('/api/youtube'),
        apiFetch('/api/youtube/kids'),
        apiFetch('/api/blog'),
      ]);

      if (ytSeri.status === 'fulfilled' && ytSeri.value.ok) {
        STATE.youtubeSeri = ytSeri.value;
        renderYoutubeKatolik(ytSeri.value);
      }
      if (ytKids.status === 'fulfilled' && ytKids.value.ok) {
        STATE.youtubeKids = ytKids.value;
        renderKidsMusic(ytKids.value);
      }
      if (sos.status === 'fulfilled' && sos.value.ok) {
        STATE.sosmedData = sos.value;
        renderSosmedAccounts(sos.value);
        populateSosmedFilter(sos.value);
        renderSosmedTable();
      }
      if (blog.status === 'fulfilled' && blog.value.ok) {
        renderBlogList(blog.value);
      }
      renderSubmittedClips((STATE.data || {}).clipforge_submitted || {});
      renderMediaInfographic();
    } catch (err) {
      console.error('Media load error:', err);
    }
  }

  function renderMediaInfographic() {
    const el = $('media-svg-bars');
    if (!el) return;
    const med = ((STATE.data || {}).metrik || {}).media_sosmed || {};
    const seri = STATE.youtubeSeri;
    const totalEps = seri ? (seri.musim || []).reduce((acc, m) => acc + (m.episode || []).length, 0) : (med.youtube_katolik_episode ?? 32);
    const tracks = (STATE.youtubeKids?.tracks || []).length || (med.youtube_kids_tracks ?? 4);
    const submittedCnt = ((STATE.data || {}).clipforge_submitted || {}).total ?? 0;

    const bars = [
      { label: 'Video Sosmed 8 Akun Terender', val: med.video_terender ?? 0, max: 300, color: '#0891b2' },
      { label: 'Entri Jadwal Terposting (Buffer)', val: med.entri_jadwal_v4 ?? 0, max: 150, color: '#2563eb' },
      { label: 'YouTube Lumen Fidei (Episode)', val: totalEps, max: 50, color: '#4f46e5' },
      { label: 'Klip Ter-Upload & Ter-Submit (Live)', val: submittedCnt, max: 30, color: '#10b981' },
      { label: 'Kids Music BloxTunes (Lagu)', val: tracks, max: 20, color: '#d97706' },
    ];
    el.innerHTML = bars.map((b) => {
      const pct = Math.min(100, Math.max(6, Math.round((b.val / Math.max(1, b.max)) * 100)));
      return `
        <div class="bar-row">
          <div class="bar-meta">
            <span>${escapeHtml(b.label)}</span>
            <strong class="mono">${b.val}</strong>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${b.color}"></div></div>
        </div>
      `;
    }).join('');
  }

  const kidsFolder = 'kantor/lini/youtube/';
  async function kidsDoc(name) {
    const result = await apiFetch('/api/youtube/produksi-kids?' + new URLSearchParams({nama:name}));
    if (!result.ok) throw new Error('Laporan produksi belum tersedia.');
    return {value:JSON.parse(result.isi), modified:result.diubah};
  }
  async function loadKidsProduction() {
    const catalog = $('media-kids-music');
    if (!catalog || document.body.classList.contains('auth-locked')) return;
    let panel = $('kids-production');
    if (!panel) {
      panel = document.createElement('section');
      panel.id = 'kids-production';
      catalog.before(panel);
    }
    try {
      // Laporan jalur Flow Music (ditulis flowmusic_kantor.cjs tiap putaran, 14 Des 2026).
      const [report, control] = await Promise.all([kidsDoc('produksi-flowmusic.json'),kidsDoc('kontrol-produksi-kids.json')]);
      const queue = report.value;
      const songs = queue.songs || [];
      const count = st => songs.filter(s=>s.status===st).length;
      const ready = songs.filter(s=>['film_ready','uploaded','published'].includes(s.status)).length;
      const heading = catalog.closest('.card')?.querySelector('.card-title');
      if (heading) heading.textContent = 'YouTube Kids Music · Kecil Bersuara';
      const subtitle = $('yt-kids-sub');
      if (subtitle) subtitle.textContent = 'Google Flow Music · lagu, video HD, Telegram, YouTube';
      const badge = $('yt-kids-badge');
      if (badge) badge.textContent = songs.length+' lagu';
      const paused = control.value.flowMusicDijeda === true;
      const connection = lang => queue.accounts['kids-music-'+lang] ? 'tersambung' : 'belum tersambung';
      const credits = Object.entries(queue.kredit||{}).map(([a,k])=>`${escapeHtml(a)} ${Number(k.kredit)||0}`).join(' · ');
      const rows = songs.filter(s=>s.status!=='belum').sort((x,y)=>{
        const order=['published','uploaded','film_ready','gemini_klip','video_generating','needs_attention','song_ready'];
        return order.indexOf(x.status)-order.indexOf(y.status) || x.id.localeCompare(y.id);});
      const duration = d => d ? Math.floor(d/60)+':'+String(d%60).padStart(2,'0') : '';
      panel.innerHTML = `<div class="card-head"><div><h3>Produksi Kecil Bersuara</h3>
          <p><strong>${paused ? 'Produksi dijeda' : 'Produksi berjalan tiap 20 menit'}</strong></p></div>
          <span class="badge badge-primary">${ready} video siap · ${count('published')} tayang</span></div>
        <p>${count('published')} tayang, ${count('uploaded')} menunggu YouTube, ${count('film_ready')} video siap, ${count('gemini_klip')} lewat Gemini,
        ${count('video_generating')} dibuat di Flow, ${count('song_ready')} lagu menunggu video, ${count('needs_attention')} perlu perhatian.
        Kanal Indonesia ${connection('id')}, kanal Inggris ${connection('en')}.</p>
        <p class="card-sub">Kredit Flow: ${credits || 'belum terbaca'}. Semua film 1920x1080; transisi kasar diganti buku cerita.</p>
        <form data-settings><label>Video Flow per akun per hari <input name="limit" type="number" min="0" step="1" required value="${Number(control.value.flowMusicVideoPerHari)||0}" style="width:5em"></label>
        <button class="btn" type="submit">Simpan</button>
        <button class="btn" type="button" data-pause>${paused?'Lanjutkan produksi':'Jeda produksi'}</button>
        <button class="btn" type="button" data-refresh>Perbarui</button></form>
        <p class="card-sub">Diperbarui ${escapeHtml(new Date(queue.updated).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'}))} WIB.</p>
        <details><summary>Lihat ${rows.length} lagu yang sedang diproses</summary>
        <div class="table-wrap"><table><thead><tr><th>Lagu</th><th>Proses sekarang</th><th>Video</th></tr></thead><tbody>
        ${rows.map(s=>`<tr><td><details><summary>${escapeHtml(s.title)} · ${escapeHtml(s.id)}</summary><p>Akun Flow: <strong>${escapeHtml(s.akun)}</strong></p><p style="white-space:pre-line">${escapeHtml(s.description)}</p></details></td>
        <td>${escapeHtml(s.stage)}${/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(s.url||'')?` · <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">Tonton</a> · ${Number(s.views)||0} tayangan`:''}</td>
        <td>${[s.versi,s.sumber,s.hd,duration(s.detik),s.telegram?'terkirim ke Telegram':''].filter(Boolean).map(escapeHtml).join(' · ')}</td></tr>`).join('')}
        </tbody></table></div></details>`;
      const form=panel.querySelector('form');
      async function storeSettings(value) {
        try {
          const result=await apiFetch('/api/dokumen/simpan',{method:'POST',body:JSON.stringify({akar:'hq',
            path:kidsFolder+'kontrol-produksi-kids.json',isi:JSON.stringify(value,null,2),diubah_sebelumnya:control.modified})});
          if(!result.ok)throw Error(result.message||'Perubahan belum tersimpan.');
          await loadKidsProduction();
        } catch(error){showToast(error.message);}
      }
      form.onsubmit=e=>{e.preventDefault();const n=Number(form.elements.limit.value);
        if(Number.isSafeInteger(n)&&n>=0)void storeSettings({...control.value,flowMusicVideoPerHari:n});};
      form.querySelector('[data-pause]').onclick=()=>void storeSettings({...control.value,flowMusicDijeda:!paused});
      form.querySelector('[data-refresh]').onclick=()=>void loadKidsProduction();
    } catch(error) {
      if(error.message!=='Unauthorized')panel.textContent='Laporan produksi belum dapat dimuat. Buka kembali tab Media untuk mencoba lagi.';
    }
  }

  async function downloadKidsWorkbook(event) {
    const button = event.currentTarget;
    const filename = 'YouTube-Kids-Music-30-Lagu-Flow.xlsx';
    const query = new URLSearchParams({ akar: 'hq', path: 'kantor/lini/youtube/' + filename });
    button.disabled = true;
    try {
      const response = await apiFetch('/api/dokumen/unduh?' + query, { rawResponse: true });
      if (!response.ok) throw new Error('Unduhan gagal. Silakan coba lagi.');
      const blob = await response.blob();
      if (!blob.size || !/spreadsheetml|octet-stream/i.test(blob.type)) {
        throw new Error('Server belum mengirim file Excel. Silakan coba lagi.');
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (error) {
      if (error.message !== 'Unauthorized') showToast(error.message);
    } finally {
      button.disabled = false;
    }
  }

  function openKidsMusicLink() {
    if (document.body.classList.contains('auth-locked')) return;
    const h = (location.hash || '').toLowerCase();
    if (h === '#kids-music') {
      switchTab('media');
      applyMediaSubTab('kids');
    } else if (h === '#api' || h === '#mcp' || h === '#api-mcp') {
      switchTab('api');
    }
  }

  function renderKidsMusic(kids) {
    const el = $('media-kids-music');
    if (!el) return;
    const tracks = kids.tracks || [];
    const badge = $('yt-kids-badge');
    if (badge) {
      if (!$('kids-production')) badge.textContent = `${tracks.length} lagu di katalog Suno`;
    }
    el.innerHTML = `
      <p class="card-sub" style="margin-bottom:10px">${escapeHtml(kids.aturan_baku || '')}</p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Bahasa &amp; Format</th><th>Judul &amp; Tema Roblox</th><th>Status Visual &amp; Suno</th></tr></thead>
          <tbody>
            ${tracks.map((t) => {
              const lock = t.suno_lock || {};
              const sunoTxt = lock.owner_approved_suno ? 'Suno Disetujui' : 'Suno Terkunci (Aturan Baku)';
              const visTxt = lock.visual_theme_locked ? 'Visual 1:1 Terkunci' : 'Pratinjau Lokal';
              return `
                <tr>
                  <td class="mono"><strong>${escapeHtml(t.id)}</strong></td>
                  <td><span class="badge badge-primary">${escapeHtml((t.language || '').toUpperCase())} · ${escapeHtml(t.format || '')} (${escapeHtml(t.size || '')})</span></td>
                  <td><strong>${escapeHtml(t.title || '')}</strong><div class="card-sub">Tema: <code>${escapeHtml(t.theme_id || '')}</code> · Karakter: ${escapeHtml((t.visual_contract?.character || {}).name || '-')}</div></td>
                  <td><span class="badge ${lock.visual_theme_locked ? 'badge-emerald' : 'badge-amber'}">${visTxt}</span> <span class="badge badge-muted">${sunoTxt}</span></td>
                </tr>
              `;
            }).join('') || '<tr><td colspan="4" class="card-sub">Belum ada katalog lagu.</td></tr>'}
          </tbody>
        </table>
      </div>
    `;
    const archive=document.createElement('details');
    const summary=document.createElement('summary');
    summary.textContent='Katalog produksi Suno sebelumnya';
    archive.append(summary,...Array.from(el.childNodes));
    el.replaceChildren(archive);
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
      ${alurHtml ? `
        <div style="margin-top:16px">
          <div class="card-sub" style="font-weight:700;margin-bottom:8px">Alur Produksi Visual Lokal:</div>
          <div class="media-mini-grid">${alurHtml}</div>
        </div>
      ` : ''}
    `;

    const chars = Array.isArray(seri.karakter)
      ? seri.karakter.map((k) => (k && typeof k === 'object' ? k.nama : k)).filter(Boolean)
      : Object.keys(seri.karakter || {});
    const charEl = $('media-youtube-karakter');
    if (charEl) {
      charEl.innerHTML = `
        <p class="card-sub" style="margin-bottom:10px">Total <strong>${chars.length}</strong> karakter referensi siap di pustaka karakter lokal (+ <strong>${Object.keys(seri.perlu_dibuat || {}).length}</strong> karakter pendukung).</p>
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

  /* ==================== MENU AFFILIATE ==================== */

  async function loadAffiliate() {
    const el = $('affiliate-isi');
    if (!el) return;
    try {
      const d = await apiFetch('/api/affiliate');
      if (!d.ok) throw new Error(d.message || 'Data affiliate tidak terbaca');
      renderAffiliate(el, d);
    } catch (err) {
      el.innerHTML = `<div class="card"><p class="card-sub">Gagal memuat data affiliate: ${escapeHtml(err.message)}</p></div>`;
    }
  }

  function renderAffiliate(el, d) {
    const j = d.jumlah || {};
    const t = d.tugas || {};
    const tautan = (url, teks) => (/^https:\/\//.test(url || '')
      ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(teks)}</a>` : '-');
    const warna = { tayang: 'badge-emerald', disetujui: 'badge-primary', 'siap ditinjau': 'badge-amber' };
    const kpi = (label, nilai, sub) => `<div class="kpi-card"><div class="kpi-label">${escapeHtml(label)}</div>
      <div class="kpi-val">${escapeHtml(String(nilai))}</div><div class="kpi-sub">${escapeHtml(sub)}</div></div>`;
    const barang = (d.riset || {}).barang || [];
    el.innerHTML = `
      <div class="kpi-grid">
        ${kpi('Link produk masuk', j.kiriman ?? 0, `${j.menunggu_draf ?? 0} menunggu draf`)}
        ${kpi('Perlu persetujuan Anda', j.siap_ditinjau ?? 0, 'Setujui atau tolak di bot Telegram')}
        ${kpi('Disetujui, menunggu tayang', j.disetujui ?? 0, `Batas ${d.batas_harian ?? '-'} komentar per hari`)}
        ${kpi('Sudah tayang', j.tayang ?? 0, `${j.tayang_hari_ini ?? 0} hari ini dari ${d.akun || '-'}`)}
      </div>
      <div class="card">
        <div class="card-head"><div>
          <div class="card-title">Robot affiliate</div>
          <div class="card-sub">Terakhir jalan: ${escapeHtml(t.terakhir || '-')} · Berikutnya: ${escapeHtml(t.berikut || '-')}</div>
        </div><span class="badge ${t.ok ? 'badge-emerald' : 'badge-rose'}">${t.ok ? 'Berjalan normal' : 'Putaran terakhir gagal'}</span></div>
        ${t.ok ? '' : `<p class="card-sub">${escapeHtml(d.galat_terakhir || t.pesan || `Kode hasil ${t.kode || '-'}`)}</p>`}
        <p class="card-sub"><strong>Komisi:</strong> ${escapeHtml((d.komisi || {}).pesan || '-')}</p>
      </div>
      <div class="card">
        <div class="card-title">Link dan komentar</div>
        <div class="table-wrap"><table>
          <thead><tr><th>No</th><th>Produk</th><th>Status</th><th>Komentar</th><th>Tautan</th></tr></thead>
          <tbody>${(d.kiriman || []).map((k) => `<tr>
            <td class="mono">#${escapeHtml(String(k.id))}</td>
            <td>${escapeHtml(k.catatan || k.domain || '-')}</td>
            <td><span class="badge ${warna[k.status] || 'badge-muted'}">${escapeHtml(k.status || '-')}</span></td>
            <td>${escapeHtml(k.teks || 'Belum ada draf')}</td>
            <td>${tautan(k.url, 'Produk')}<br>${tautan(k.target, 'Utas')}<br>${tautan(k.url_tayang, 'Komentar tayang')}</td>
          </tr>`).join('') || '<tr><td colspan="5" class="card-sub">Belum ada link produk. Kirim lewat tombol "Kirim link affiliate" di Telegram.</td></tr>'}</tbody>
        </table></div>
      </div>
      <div class="card">
        <div class="card-title">Barang yang sedang ramai (riset ${escapeHtml((d.riset || {}).tanggal || 'belum ada')})</div>
        ${barang.map((b) => `<p class="card-sub" style="margin-top:8px"><strong>${escapeHtml(b.nama)}</strong> · cari di Shopee: ${escapeHtml(b.kata_kunci_shopee)}<br>${escapeHtml(b.alasan)}</p>`).join('') || '<p class="card-sub">Belum ada hasil riset.</p>'}
      </div>
      <div class="card">
        <div class="card-title">Catatan robot terbaru</div>
        ${(d.log || []).map((b) => `<div class="card-sub mono">${escapeHtml(b)}</div>`).join('') || '<p class="card-sub">Belum ada catatan.</p>'}
      </div>
    `;
  }

  function renderSosmedAccounts(sos) {
    const grid = $('media-accounts-grid');
    if (!grid) return;
    const list = sos.akun_detail || [];
    if (!list.length) {
      grid.innerHTML = '<p class="card-sub">Belum ada data akun.</p>';
      return;
    }

    const dailyKeys = new Set(['BEDAH.BERITA', 'ALBERTUSFREDDI', 'FAKTA.JARANGTAU', 'KATEKESE.KATOLIK']);
    const brandKeys = new Set(['IZZISTACK', 'BITTYBE.IDN', 'KIDDOSIA']);
    const ytClipKeys = new Set(['LUMEN.FIDEI', 'KIDS.MUSIC.ID', 'KIDS.MUSIC.EN', 'CLIPPING.ID', 'CLIPPING.EN']);
    // Exclude redundant legacy aliases ('BITTYBE', 'FREELANCE') from confusing main grid, show a tiny note
    const daily = list.filter((a) => dailyKeys.has(String(a.merek || '').toUpperCase()));
    const brand = list.filter((a) => brandKeys.has(String(a.merek || '').toUpperCase()));
    const ytClip = list.filter((a) => ytClipKeys.has(String(a.merek || '').toUpperCase()));

    const renderGroup = (title, items) => `
      <div class="sub-group-title">${escapeHtml(title)} (${items.length})</div>
      <div class="accounts-grid" style="margin-bottom:14px">
        ${items.map((a) => {
          const m = String(a.merek || '').toUpperCase();
          const h = a.hitungan || {};
          return `
            <div class="account-card">
              <div class="account-top">
                <div>
                  <div class="card-title">${escapeHtml(m)}</div>
                  <div class="card-sub">${escapeHtml(a.handle || '-')} · ${escapeHtml(a.platform || '-')}</div>
                </div>
                <span class="badge ${(a.keadaan ? a.keadaan === 'aktif' : a.tersambung) ? 'badge-emerald' : 'badge-amber'}">${escapeHtml(a.label_status || (a.tersambung ? 'Aktif' : 'Butuh Setup'))}</span>
              </div>
              <div class="card-sub"><strong>Jalur:</strong> ${escapeHtml(a.terhubung_di || '-')}</div>
              <div class="account-counts">
                <span class="badge badge-primary">Terjadwal: ${h.terjadwal ?? 0}</span>
                <span class="badge badge-muted">Rencana: ${h.rencana ?? 0}</span>
                ${(h.ditahan || 0) > 0 ? `<span class="badge badge-amber">Ditahan: ${h.ditahan}</span>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    grid.innerHTML =
      renderGroup('Grup A: Konten Harian, Berita Pagi & Personal Brand', daily) +
      renderGroup('Grup B: Akun Media Sosial Brand Produk', brand) +
      renderGroup('Grup C: Kanal YouTube & Clipping', ytClip);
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

  function renderSubmittedClips(subData) {
    const el = $('media-clipforge-submitted');
    if (!el) return;
    const clips = Array.isArray(subData?.clips) ? subData.clips : [];
    const badge = $('clipforge-submitted-badge');
    const sub = $('clipforge-submitted-sub');
    if (badge) badge.textContent = `${clips.length} klip`;
    if (sub) {
      sub.textContent = subData?.updated_at_wib
        ? `Khusus klip yang sudah tayang & masuk ContentRewards · diperbarui ${subData.updated_at_wib}`
        : 'Khusus klip yang sudah tayang dan sudah masuk ContentRewards';
    }
    if (!clips.length) {
      el.innerHTML = '<p class="card-sub">Belum ada klip yang sudah ter-upload dan ter-submit.</p>';
      return;
    }
    const fmtWib = (iso) => {
      if (!iso) return '-';
      try {
        return new Date(iso).toLocaleString('id-ID', {
          timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
        }) + ' WIB';
      } catch { return iso; }
    };
    el.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Campaign</th>
              <th>Platform</th>
              <th>Link Klip</th>
              <th>Views / Like</th>
              <th>Status</th>
              <th>Waktu Submit</th>
            </tr>
          </thead>
          <tbody>
            ${clips.map((c) => `
              <tr>
                <td><strong>${escapeHtml(c.campaign || '-')}</strong></td>
                <td><span class="badge badge-muted">${escapeHtml((c.platform || '-').toUpperCase())}</span></td>
                <td><a href="${escapeHtml(c.url || '#')}" target="_blank" rel="noopener noreferrer">Buka Video</a></td>
                <td class="mono">${Number(c.views || 0).toLocaleString('id-ID')} / ${Number(c.likes || 0).toLocaleString('id-ID')}</td>
                <td><span class="badge badge-emerald">${escapeHtml(c.status || 'submitted')}</span></td>
                <td class="mono">${escapeHtml(fmtWib(c.submitted_at || c.posted_at))}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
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

  /* ==================== MENU 5: KEPUTUSAN & ANTREAN ==================== */

  function friendlyUnitName(gateText) {
    const up = String(gateText || '').toUpperCase();
    if (up.includes('IZZI')) return 'Izzistack';
    if (up.includes('BITTYBE')) return 'Bittybe';
    if (up.includes('KIDDOSIA')) return 'Kiddosia';
    if (up.includes('CLAUDE-FABLE') || up.includes('MODEL_REVIEW') || up.includes('MODEL REVIEW')) return 'Organisasi AI';
    if (up.includes('YT') || up.includes('YOUTUBE') || up.includes('METRICOOL') || up.includes('LUMEN FIDEI')) return 'YouTube & Sosmed';
    if (up.includes('CYBER') || up.includes('KEAMANAN') || up.includes('ZERO-TRUST')) return 'Keamanan & Server';
    if (up.includes('DUITKU')) return 'Pembayaran PT CBA';
    if (up.includes('CLOUDFLARE') || up.includes('WORKER') || up.includes('PASANG') || up.includes('OTO')) return 'Otomasi & Server';
    return 'Operasional';
  }

  function cleanJargon(text) {
    return String(text || '')
      .replace(/\[PENDING-[^\]]+\]/gi, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/(?:[A-Za-z]:[\\/]|~[\\/]|[\w.-]+\/)[\w.\\/-]+\.(?:py|js|mjs|cjs|ts|tsx|md|json|yaml|yml|sql|bat|sh|local|txt)\b/gi, 'dokumen internal tim')
      .replace(/[A-Za-z]:\\[^\s,);`]+/g, 'dokumen internal tim')
      .replace(/~\/[^\s,);`]+/g, 'berkas pengaturan lokal')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\bizin\s+OAuth\b/gi, 'izin akses akun')
      .replace(/\bOAuth\b/gi, 'izin akses akun')
      .replace(/\bwebhook\b/gi, 'notifikasi pembayaran otomatis')
      .replace(/\bakun\s+merchant\b/gi, 'akun pembayaran bisnis')
      .replace(/\bmerchant\b/gi, 'akun pembayaran bisnis')
      .replace(/\bkredensial\b/gi, 'kunci akses')
      .replace(/(?<![.\w-])env(?![.\w-])/gi, 'pengaturan rahasia')
      .replace(/\.env\.production\.local/gi, 'berkas pengaturan produksi')
      .replace(/\.env\b/gi, 'berkas pengaturan rahasia')
      .replace(/\(\s*,\s*/g, '(')
      .replace(/,\s*\)/g, ')')
      .replace(/\(\s*\)/g, '')
      .replace(/\s+sesuai\s+(?=(?:agar|untuk|di|,|\.|$))/gi, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function findSplitIndexOutsideParens(str, sep) {
    let depth = 0;
    for (let i = 0; i <= str.length - sep.length; i += 1) {
      const ch = str[i];
      if (ch === '(') depth += 1;
      else if (ch === ')' && depth > 0) depth -= 1;
      else if (depth === 0 && str.slice(i, i + sep.length) === sep) {
        return i;
      }
    }
    return -1;
  }

  function humanizeTextBlock(rawHeadlineText, extraBodyText = '') {
    let combined = String(rawHeadlineText || '').trim();
    const extra = String(extraBodyText || '').trim();
    if (extra) {
      combined = combined ? `${combined} | ${extra}` : extra;
    }

    // Strip leading [TAG] badges and any leading long parenthetical like "(perintah #167, ...): "
    let stripped = combined.replace(/^(?:\[[A-Z0-9_./ -]+\]\s*)+/i, '').trim();
    const leadingParenMatch = stripped.match(/^\(([^)]{15,})\)\s*:\s*([\s\S]+)$/);
    if (leadingParenMatch) {
      const tagNote = leadingParenMatch[1].trim();
      const rest = leadingParenMatch[2].trim();
      // Move long leading paren context into bodyText so headline stays short & clear
      stripped = `${rest} (${tagNote})`;
    }

    let headline = stripped;
    let bodyText = '';

    // 1. Prefer splitting on top-level ' | ' outside parentheses
    const pipeIdx = findSplitIndexOutsideParens(stripped, ' | ');
    if (pipeIdx > 8 && pipeIdx < 240) {
      headline = stripped.slice(0, pipeIdx).trim();
      bodyText = stripped.slice(pipeIdx + 3).trim();
    } else {
      // 2. Otherwise split on top-level ': ' up to 240 chars
      const colonIdx = findSplitIndexOutsideParens(stripped, ': ');
      if (colonIdx > 10 && colonIdx < 240) {
        headline = stripped.slice(0, colonIdx).trim();
        bodyText = stripped.slice(colonIdx + 2).trim();
      } else {
        // 3. Fallback: split at first sentence or semicolon if text is very long
        const firstBreak = stripped.search(/[.;]\s+/);
        if (firstBreak > 15 && firstBreak < 180) {
          headline = stripped.slice(0, firstBreak).trim();
          bodyText = stripped.slice(firstBreak + 1).trim();
        } else if (stripped.length > 140) {
          const cut = stripped.lastIndexOf(' ', 110);
          const idx = cut > 30 ? cut : 110;
          headline = stripped.slice(0, idx).trim() + '...';
          bodyText = stripped;
        }
      }
    }

    // Remove trailing category/status tags like "(PEMBAYARAN & HUKUM)"
    headline = headline
      .replace(/\(\s*[A-Z0-9 &/_-]+(?:,\s*\[PENDING-[^\]]+\])?\s*\)\s*$/g, '')
      .trim();
    headline = cleanJargon(headline).replace(/\.$/, '');

    // Clean bodyText & strip remaining inline [TAG] markers outside headlines
    let cleaned = cleanJargon(bodyText)
      .replace(/\[[A-Z0-9_.-]{3,}\]/g, '')
      .replace(/\s*\|\s*(?:Grup|Izzistack|Bittybe|Kiddosia|Media|ClipForge|Freelance)\s*$/i, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

    // Extract numbered steps (1) ... (2) ... (3) ...
    const stepMatches = [...cleaned.matchAll(/\(\d+\)\s*([\s\S]+?)(?=(?:,\s*|\s+)\(\d+\)\s|$)/g)];
    let introText = cleaned;
    const steps = [];
    if (stepMatches.length >= 2) {
      const firstIdx = cleaned.indexOf(stepMatches[0][0]);
      introText = cleaned.slice(0, firstIdx).trim();
      stepMatches.forEach((m) => {
        const s = m[1].trim().replace(/[,.;]+$/, '');
        if (s) steps.push(s.charAt(0).toUpperCase() + s.slice(1));
      });
    }

    // Remove trailing lead-in phrases so they never duplicate "Yang perlu Anda lakukan:"
    introText = introText
      .replace(/\s*(?:Tindakan pemilik|Yang perlu Anda lakukan|Langkah(?:\s+pemilik)?|Caranya|Tugas)\s*:?\s*$/i, '')
      .trim();

    // Force fresh paragraph breaks before key transition words and long semicolons
    introText = introText
      .replace(/\s+(Rekomendasi:|Catatan:|CATATAN PENUNDAAN|Opsi:|Dampak:|Tugas:|Untuk cadangan|Setelah pemilik|Perbaikan sementara|Agar\s+dapat|Pendaftaran\s+akun|Tambahan\s+dari)/g, '\n$1')
      .replace(/;\s+(?=[a-zA-Z0-9])/g, '.\n');

    const paragraphs = [];
    introText.split('\n').forEach((chunk) => {
      const sentences = chunk
        .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
        .map((s) => s.trim())
        .filter((s) => s.length > 2);
      sentences.forEach((s) => paragraphs.push(s));
    });

    if (!paragraphs.length && !steps.length) {
      paragraphs.push('Tim sudah menyiapkan seluruh bagian teknisnya dan menunggu keputusan Anda untuk langkah berikutnya.');
    }

    return { headline, paragraphs, steps };
  }

  function humanizeGate(g) {
    const rawTitle = String(g.title || '').trim();
    const rawDesc = String(g.description || '').trim();
    const parsed = humanizeTextBlock(rawTitle, rawDesc);
    const rawTechnical = [g.id, g.title, g.description, g.detail].filter(Boolean).join('\n');
    return {
      headline: parsed.headline,
      unit: friendlyUnitName(`${g.id} ${rawTitle} ${rawDesc}`),
      paragraphs: parsed.paragraphs,
      steps: parsed.steps,
      rawTechnical,
    };
  }

  function renderGatesAndBoard(s) {
    const gates = s.approval_gates || [];
    const fKey = (STATE.gatesFilter || '').toUpperCase();
    const filteredGates = fKey
      ? gates.filter((g) => {
          const idUp = `${g.id} ${g.title}`.toUpperCase();
          if (fKey === 'CYBER') return idUp.includes('CYBER') || idUp.includes('KEAMANAN') || idUp.includes('MODEL');
          if (fKey === 'YT') return idUp.includes('YT') || idUp.includes('METRICOOL');
          return idUp.includes(fKey);
        })
      : gates;

    const sumEl = $('gates-summary-sub');
    if (sumEl) {
      sumEl.textContent = `Menampilkan ${filteredGates.length} dari ${gates.length} item menunggu keputusan pemilik`;
    }

    const gatesEl = $('gates-list');
    if (gatesEl) {
      if (!filteredGates.length) {
        gatesEl.innerHTML = '<p class="card-sub">Tidak ada item menunggu keputusan pemilik untuk filter ini.</p>';
      } else {
        gatesEl.innerHTML = filteredGates.map((g) => {
          const h = humanizeGate(g);
          return `
            <div class="gate-item">
              <div class="gate-head">
                <div>
                  <div class="gate-title">${escapeHtml(h.headline)}</div>
                </div>
                <span class="badge badge-amber">${escapeHtml(h.unit)}</span>
              </div>
              <div class="gate-human-body">
                ${h.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
                ${h.steps.length ? `
                  <p><strong>Yang perlu Anda lakukan:</strong></p>
                  <ol class="gate-steps">
                    ${h.steps.map((st) => `<li>${escapeHtml(st)}</li>`).join('')}
                  </ol>
                ` : ''}
              </div>
              <details class="gate-details">
                <summary>Lihat catatan teknis tim (${escapeHtml(g.id)})</summary>
                <div class="gate-detail">${escapeHtml(h.rawTechnical)}</div>
              </details>
              <div class="gate-actions">
                <button class="btn btn-sm btn-emerald" data-gate="${escapeHtml(g.id)}" data-title="${escapeHtml(g.title)}" data-action="approved" type="button">Setujui</button>
                <button class="btn btn-sm btn-rose" data-gate="${escapeHtml(g.id)}" data-title="${escapeHtml(g.title)}" data-action="rejected" type="button">Tolak</button>
              </div>
              <div class="gate-answer-row">
                <input type="text" class="input input-sm" placeholder="Atau tulis jawaban langsung dengan bahasa Anda..." data-gate-input="${escapeHtml(g.id)}" aria-label="Jawaban untuk ${escapeHtml(g.id)}">
                <button class="btn btn-sm btn-primary" data-gate="${escapeHtml(g.id)}" data-title="${escapeHtml(g.title)}" data-action="answer" type="button">Kirim Jawaban</button>
              </div>
            </div>
          `;
        }).join('');
      }
    }

    const queue = s.antrean_kerja || [];
    const filteredQ = queue.filter((q) => (STATE.queueFilter === 'all' ? true : !q.done));
    const qEl = $('board-queue-body');
    if (qEl) {
      qEl.innerHTML = filteredQ.slice(0, 60).map((q) => {
        const hq = humanizeTextBlock(q.task);
        return `
          <tr>
            <td><span class="badge ${q.done ? 'badge-emerald' : 'badge-primary'}">${q.done ? 'Selesai' : 'Terbuka'}</span></td>
            <td><strong>${escapeHtml(q.business_unit)}</strong></td>
            <td>
              <div style="font-weight:700;margin-bottom:4px">${escapeHtml(hq.headline)}</div>
              <div class="gate-human-body" style="margin-bottom:4px">
                ${hq.paragraphs.slice(0, 2).map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
                ${hq.steps.length ? `<ol class="gate-steps">${hq.steps.map((st) => `<li>${escapeHtml(st)}</li>`).join('')}</ol>` : ''}
              </div>
              <details class="gate-details" style="margin-bottom:0">
                <summary>Lihat rincian lengkap</summary>
                <div class="gate-detail">${escapeHtml(q.task)}</div>
              </details>
            </td>
          </tr>
        `;
      }).join('') || '<tr><td colspan="3" class="card-sub">Tidak ada item.</td></tr>';
    }
  }

  async function handleGateClick(e) {
    const btn = e.target.closest('button[data-gate]');
    if (!btn) return;
    const gateId = btn.dataset.gate;
    const title = btn.dataset.title;
    const action = btn.dataset.action;
    let reason = `Diputuskan via Command Center (${action})`;
    if (action === 'answer') {
      const inp = document.querySelector(`input[data-gate-input="${CSS.escape(gateId)}"]`);
      const txt = inp ? inp.value.trim() : '';
      if (!txt) {
        showToast('Tulis jawaban Anda terlebih dahulu.');
        inp?.focus();
        return;
      }
      reason = txt;
    }
    btn.disabled = true;
    try {
      const d = await apiFetch('/api/gates/action', {
        method: 'POST',
        body: JSON.stringify({ gate_id: gateId, title, action, reason }),
      });
      if (d.ok) {
        showToast(`Keputusan '${action}' tersimpan untuk ${gateId}`);
        loadState();
      } else {
        showToast(d.message || 'Gagal menyimpan keputusan.');
      }
    } catch (err) {
      showToast('Error: ' + err.message);
    } finally {
      btn.disabled = false;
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

  /* ==================== MENU 6: ORGANISASI AI & MODEL ==================== */

  async function loadPaperclip() {
    clearTimeout(STATE.pcTimer);
    const session = STATE.token;
    if (!session) return;
    let delay = 35000;
    try {
      const p = await apiFetch('/api/paperclip/status', { cache: 'no-store' });
      if (session !== STATE.token) return;
      if (!p.ok) throw new Error();
      if (p.loading) delay = 5000;
      const issues = Array.isArray(p.open_issues) ? p.open_issues : [];
      const sectors = Array.isArray(p.sectors) ? p.sectors.length : Number(p.sectors || 0);
      const statusLabels = { backlog: 'Antrean', todo: 'Siap dikerjakan', in_progress: 'Dikerjakan', in_review: 'Ditinjau', blocked: 'Terhambat' };
      const issueRows = issues.map((issue) => `
        <tr><td>${escapeHtml(issue.identifier)}</td><td>${escapeHtml(issue.title)}</td>
        <td>${escapeHtml(issue.owner || 'Belum ditugaskan')}</td>
        <td>${escapeHtml(issue.status === 'in_progress' && !issue.executing ? 'Belum ada proses aktif' : statusLabels[issue.status] || issue.status)}</td></tr>`).join('');
      $('org-paperclip').innerHTML = `
        <p class="card-sub">${p.observed_at ? 'Diperiksa ' + new Date(p.observed_at * 1000).toLocaleTimeString('id-ID', {timeZone:'Asia/Jakarta'}) + ' WIB' : 'Menghubungkan ke Paperclip…'}
        ${p.stale && p.observed_at ? ' · Data belum lengkap atau belum diperbarui' : ''}${p.loading && p.observed_at ? ' · Memperbarui…' : ''}</p>
        <div class="media-mini-grid">
          <div class="mini-stat-box"><strong>Status server</strong><span class="badge ${p.online ? 'badge-emerald' : 'badge-amber'}">${p.online ? 'Terhubung' : p.loading ? 'Memeriksa' : 'Belum terhubung'}</span></div>
          <div class="mini-stat-box"><strong>Agen siap / total</strong><span class="mono" style="font-size:16px;font-weight:800">${p.ready_agents ?? '?'} / ${p.total_agents ?? '?'}</span></div>
          <div class="mini-stat-box"><strong>CEO Lini / Sektor</strong><span class="mono" style="font-size:16px;font-weight:800">${p.ceos ?? 0} CEO · ${sectors} Sektor</span></div>
          <div class="mini-stat-box"><strong>Tiket terbuka ditampilkan</strong><span class="mono" style="font-size:16px;font-weight:800">${p.issues_available ? issues.length : 'Belum terbaca'}</span></div>
        </div>
        ${issueRows ? `<div class="table-wrap" style="margin-top:12px"><table aria-label="Tiket Paperclip terbuka">
          <thead><tr><th scope="col">Tiket</th><th scope="col">Perintah</th><th scope="col">Agen</th><th scope="col">Status</th></tr></thead>
          <tbody>${issueRows}</tbody>
        </table></div>` : ''}
      `;
    } catch {
      if (session === STATE.token) $('org-paperclip').textContent = 'Status belum terbaca. Akan diperiksa lagi.';
    } finally {
      if (session === STATE.token) {
        clearTimeout(STATE.pcTimer);
        STATE.pcTimer = setTimeout(loadPaperclip, delay);
      }
    }
  }

  async function loadOrg() {
    loadPaperclip();
    try {
      const [ag, mdl, kuota] = await Promise.allSettled([
        apiFetch('/api/agents'),
        apiFetch('/api/office/model'),
        apiFetch('/api/kuota'),
      ]);
      if (mdl.status === 'fulfilled' && mdl.value.ok) {
        const m = mdl.value;
        const k = kuota.status === 'fulfilled' && kuota.value.ok ? kuota.value : {};
        $('org-model').innerHTML = `
          <div class="media-mini-grid">
            <div class="mini-stat-box"><strong>Model aktif</strong><span class="badge badge-primary">${escapeHtml(m.model || m.aktif || m.mode || 'Belum terkonfirmasi')}</span></div>
            <div class="mini-stat-box"><strong>Ketersediaan</strong><span class="card-sub">${escapeHtml(k.status || m.catatan || 'Belum ada laporan')}</span></div>
          </div>
        `;
      }

      if (ag.status === 'fulfilled' && ag.value.ok) {
        const list = ag.value.agents || [];
        const ceos = list.filter((x) => x.includes('ceo') || x.includes('coo') || x.includes('cfo'));
        const cyberAudit = list.filter((x) => x.includes('cyber') || x.includes('review') || x.includes('audit') || x.includes('legal'));
        const builders = list.filter((x) => !ceos.includes(x) && !cyberAudit.includes(x));
        const chipGroup = (lbl, arr, cls) => `
          <div class="sub-group-title">${escapeHtml(lbl)} (${arr.length})</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
            ${arr.map((a) => `<span class="badge ${cls}">${escapeHtml(a)}</span>`).join('')}
          </div>
        `;
        $('org-agents').innerHTML = `
          <p class="card-sub" style="margin-bottom:8px">Total definisi agen terdaftar: <strong>${ag.value.total_berkas ?? list.length}</strong> (${escapeHtml(ag.value.catatan || '')})</p>
          ${chipGroup('Pimpinan & Koordinasi (CEO / COO / CFO)', ceos, 'badge-primary')}
          ${chipGroup('Cyber, Legal & Mutu', cyberAudit, 'badge-amber')}
          ${chipGroup('Tim Operasional, Produk & Media', builders, 'badge-muted')}
        `;
      }
    } catch { /* ignore */ }
  }

  let pendingCommand;
  async function loadOrders() {
    const box = $('cmd-orders');
    const health = $('org-health');
    if (!box || !health || !STATE.token) return;
    try {
      const session = STATE.token;
      const data = await apiFetch('/api/paperclip/orders');
      if (session !== STATE.token) return;
      if (!data.ok) throw new Error();
      const labels = { waiting: 'Menunggu pengiriman', paused: 'Dijeda', sending: 'Mengirim',
        uncertain: 'Konfirmasi tertunda · jangan kirim ulang', rejected: 'Ditolak Paperclip',
        canceled: 'Dibatalkan', sent: 'Tiket diterima', todo: 'Menunggu agen', in_progress: 'Dikerjakan',
        in_review: 'Ditinjau', blocked: 'Terhambat', done: 'Tiket ditutup', cancelled: 'Dibatalkan' };
      box.innerHTML = data.orders.map(o => {
        const button = (action, label) => `<button type="button" style="min-height:44px" class="btn" data-ref="${escapeHtml(o.ref)}" data-action="${action}">${label}</button>`;
        const controls = o.state === 'waiting' ? button('pause','Jeda') :
          o.state === 'paused' ? button('resume','Lanjutkan') + button('cancel','Batalkan') : '';
        return `<div class="mini-stat-box"><strong>${escapeHtml(o.sector)} · ${escapeHtml(o.ticket || o.ref.slice(0,8))}</strong>
          <span>${escapeHtml(labels[o.state] || o.state)} · ${Math.max(0, Math.floor((Date.now()/1000-o.updated)/60))} menit lalu</span>
          ${controls ? '<div>'+controls+'</div>' : ''}</div>`;
      }).join('');
      health.innerHTML = '<h3>Kondisi layanan</h3><div class="media-mini-grid">' + data.health.map(h =>
        `<div class="mini-stat-box"><strong>${escapeHtml(h.label)}</strong>
        <span class="badge badge-${h.state === 'ok' ? 'emerald' : h.state === 'down' ? 'rose' : 'amber'}">${h.state === 'ok' ? 'Sehat' : h.state === 'down' ? 'Perlu diperiksa' : 'Data belum tersedia'}</span>
        ${escapeHtml(h.note || '')}</div>`).join('') + '</div>';
    } catch {
      box.textContent = 'Status perintah belum tersedia. Periksa koneksi sebelum mengirim ulang.';
      health.textContent = 'Data layanan belum tersedia.';
    }
  }

  $('cmd-orders')?.addEventListener('click', async e => {
    const btn = e.target.closest('button[data-ref]');
    if (!btn) return;
    btn.disabled = true;
    try {
      const r = await apiFetch('/api/paperclip/control', { method: 'POST',
        body: JSON.stringify({request_id: btn.dataset.ref, action: btn.dataset.action}) });
      if (!r.ok) showToast('Status sudah berubah. Periksa antrean.');
    } catch { showToast('Belum ada konfirmasi. Periksa koneksi.'); }
    finally { btn.disabled = false; loadOrders(); }
  });

  async function sendCommand(e) {
    e.preventDefault();
    const input = $('cmd-input');
    const target = $('cmd-target');
    const result = $('cmd-result');
    const submit = e.currentTarget.querySelector('button[type="submit"]');
    const text = input.value.trim();
    if (!text || submit.disabled) return;
    const local = target.value === 'local';
    submit.disabled = true;
    target.disabled = true;
    input.readOnly = true;
    result.hidden = false;
    result.textContent = 'Mengirim perintah...';
    try {
      if (!local && (pendingCommand?.command !== text || pendingCommand?.sektor !== target.value)) {
        const payload = new TextEncoder().encode(JSON.stringify([target.value, text]));
        const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', payload))).join('-');
        const saved = sessionStorage.getItem('hq-retry')?.split(':');
        const request_id = saved?.[0] === digest && saved[1] ? saved[1] : crypto.randomUUID();
        sessionStorage.setItem('hq-retry', digest + ':' + request_id);
        pendingCommand = { request_id, command: text, sektor: target.value };
      }
      const d = await apiFetch(local ? '/api/command/local' : '/api/paperclip/orders', {
        method: 'POST',
        body: JSON.stringify(local ? { command: text } : pendingCommand),
      });
      if (d.ok) {
        input.value = '';
        result.textContent = local
          ? d.result?.report || 'Perintah masuk antrean lokal HQ.'
          : d.message || 'Tiket tersimpan di Paperclip.';
        if (local) loadQueue();
        else { pendingCommand = null; sessionStorage.removeItem('hq-retry'); loadOrders(); loadPaperclip(); }
      } else {
        result.textContent = d.message || 'Gagal mengirim perintah.';
      }
    } catch {
      result.textContent = 'Jawaban tidak diterima. Periksa antrean sebelum mengirim ulang.';
    } finally {
      input.readOnly = false;
      target.disabled = false;
      submit.disabled = false;
    }
  }

  function applyMediaSubTab(subKey) {
    STATE.activeMediaSub = subKey || 'all';
    document.querySelectorAll('#media-subtabs .pill-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.mediaSub === STATE.activeMediaSub);
    });
    document.querySelectorAll('.media-group').forEach((grp) => {
      grp.hidden = STATE.activeMediaSub !== 'all' && grp.dataset.mediaGroup !== STATE.activeMediaSub;
    });
  }

  /* ==================== MENU 7: API & MCP MANAGEMENT ==================== */

  function updateApiProviderUi() {
    const input=$('api-endpoint');
    if(input)input.placeholder='https://api.layanan.com/v1';
  }

  function newApiForm() {
    $('form-api-integrasi')?.reset();
    if ($('api-key')) $('api-key').type='password';
    if ($('btn-api-toggle-key')) $('btn-api-toggle-key').textContent='Lihat';
    $('card-api-form')?.scrollIntoView({behavior:'smooth',block:'start'});
    $('api-id')?.focus();
  }

  function renderIntegrasi() {
    const allItems = Array.isArray(STATE.integrasiItems) ? STATE.integrasiItems : [];
    const sumEl = $('api-summary-grid');
    const listEl = $('api-connections-list');

    const total = allItems.length;
    const connected = allItems.filter((x) => x.status === 'connected').length;
    const mcpLive = allItems.filter((x) => x.mcp_connected).length;
    const mcpSynced = allItems.filter((x) => x.terdaftar_mcp).length;
    const needsOauth = allItems.filter((x) => x.status === 'needs_oauth' || x.needs_oauth).length;
    const noKey = allItems.filter((x) => x.status === 'no_key').length;
    const errCount = allItems.filter((x) => x.status === 'error').length;

    const navBadge = $('nav-api-badge');
    if (navBadge) {
      navBadge.textContent = total ? `${connected} OK · ${mcpLive} MCP` : 'API';
      navBadge.className = `badge ${connected > 0 ? 'badge-emerald' : 'badge-amber'}`;
    }

    if (!listEl) return;

    const katFilter = $('filter-api-kategori')?.value || 'all';
    const liniFilter = $('filter-api-lini')?.value || 'all';
    const items = allItems.filter((x) => {
      if (liniFilter !== 'all' && x.lini !== liniFilter) return false;
      if (katFilter === 'buffer' && x.provider !== 'buffer') return false;
      if (katFilter === 'postzen' && x.provider !== 'postzen') return false;
      if (katFilter === 'mcp' && x.kategori !== 'mcp' && !x.terdaftar_mcp) return false;
      if (katFilter === 'api' && x.web_editable !== true) return false;
      if (katFilter === 'login' && x.kategori !== 'login' && !x.needs_oauth && x.provider !== 'youtube_oauth' && !x.supports_oauth) return false;
      return true;
    });

    if (sumEl) {
      sumEl.innerHTML = `
        <div class="mini-stat-box"><strong>Total koneksi</strong><span class="mono" style="font-size:16px;font-weight:800">${total}</span></div>
        <div class="mini-stat-box"><strong>Aktif / Terhubung</strong><span class="badge badge-emerald">${connected}</span></div>
        <div class="mini-stat-box"><strong>MCP Live (Claude+AGY+Codex)</strong><span class="badge badge-primary">${mcpLive} aktif / ${mcpSynced} terdaftar</span></div>
        <div class="mini-stat-box"><strong>Memerlukan login</strong><span class="badge badge-amber">${needsOauth} OAuth</span></div>
        <div class="mini-stat-box"><strong>Belum Isi Key / Cek</strong><span class="badge ${errCount ? 'badge-rose' : 'badge-muted'}">${noKey} kosong · ${errCount} cek</span></div>
      `;
    }

    const badgeMap = {
      connected: ['badge-emerald', 'Terhubung'],
      needs_oauth: ['badge-amber', 'Login lewat terminal'],
      busy: ['badge-muted', 'Profil sedang digunakan'],
      error: ['badge-rose', 'Perlu Cek / Auth'],
      no_key: ['badge-amber', 'Belum Ada Key'],
      unknown: ['badge-muted', 'Belum Dicek'],
    };

    const srcLabelMap = {
      brankas_hq: 'Brankas HQ',
      oauth_mcp: 'OAuth 2.1',
      clipforge_env: 'clipforge/.env',
      mcp_json: '.mcp.json',
    };

    const rows = items.map((c) => {
      const [bCls, bTxt] = badgeMap[c.status] || ['badge-muted', c.status || 'Belum Dicek'];
      const channels = Array.isArray(c.discovered_channels) ? c.discovered_channels : [];
      const chHtml = channels.length
        ? channels.map((ch) => `<span class="badge badge-primary" style="margin:2px 4px 2px 0">${escapeHtml(ch.service || '')}: ${escapeHtml(ch.name || ch.id || '')}</span>`).join('')
        : '<span class="muted-xs">Belum ada channel terdeteksi</span>';
      const errColor = c.status === 'needs_oauth' ? 'var(--amber,#d97706)' : 'var(--rose,#f43f5e)';
      const errHtml = c.last_error ? `<div class="muted-xs" style="color:${errColor};margin-top:4px">${escapeHtml(c.last_error)}</div>` : '';
      const srcInfo = c.sumber_kunci ? ` · ${srcLabelMap[c.sumber_kunci] || c.sumber_kunci}` : '';
      const keyInfo = c.provider === 'flow_browser' ? 'Profil browser lokal' : c.ada_kunci
        ? `<span class="badge badge-emerald">Kunci tersimpan${escapeHtml(srcInfo)}</span>`
        : `<span class="badge badge-muted">Tanpa Key</span>`;
      const targets = [];
      if (c.terdaftar_claude_mcp) targets.push('Claude');
      if (c.terdaftar_agy_mcp) targets.push('AGY');
      if (c.terdaftar_codex_mcp) targets.push('Codex');
      const targetsLabel = targets.join('+') || 'MCP';
      const mcpBadge = c.terdaftar_mcp
        ? `<span class="badge badge-violet" title="Tersinkron ke konfigurasi MCP AI (${targetsLabel})">${targetsLabel}: ${escapeHtml(c.mcp_server_name || c.id)}</span>`
        : '';
      const toolsArr = Array.isArray(c.mcp_tools) ? c.mcp_tools : [];
      const toolsBadge = c.mcp_connected
        ? `<span class="badge badge-emerald" title="${escapeHtml(toolsArr.join(', ') || 'MCP Handshake OK')}">MCP Live${c.mcp_tools_count ? ` (${c.mcp_tools_count} tools)` : ''}</span>`
        : '';
      return `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <strong>${escapeHtml(c.nama)}</strong>
              <span class="badge ${c.kategori === 'mcp' ? 'badge-primary' : 'badge-muted'}">${escapeHtml((c.kategori || 'api').toUpperCase())}</span>
              ${mcpBadge}
              ${toolsBadge}
            </div>
            <div class="muted-xs mono">${escapeHtml(c.id)} · ${escapeHtml(c.provider)} · lini: ${escapeHtml(c.lini)}</div>
            ${c.endpoint_or_cmd ? `<div class="muted-xs mono" style="opacity:0.85;word-break:break-all">${escapeHtml(c.endpoint_or_cmd)}</div>` : ''}
            ${c.catatan ? `<div class="muted-xs">${escapeHtml(c.catatan)}</div>` : ''}
          </td>
          <td>
            <div>${escapeHtml(c.target_akun || '-')}</div>
            <div style="margin-top:4px">${chHtml}</div>
          </td>
          <td>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span class="badge ${bCls}">${escapeHtml(bTxt)}</span> ${keyInfo}</div>
            ${c.organization_name ? `<div class="muted-xs" style="margin-top:4px">Info: ${escapeHtml(c.organization_name)}</div>` : ''}
            ${toolsArr.length ? `<div class="muted-xs mono" style="margin-top:3px">Tools: ${escapeHtml(toolsArr.slice(0, 6).join(', '))}${toolsArr.length > 6 ? ` +${toolsArr.length - 6}` : ''}</div>` : ''}
            ${c.last_checked ? `<div class="muted-xs">Cek: ${escapeHtml(String(c.last_checked).replace('T', ' ').slice(0, 19))}</div>` : ''}
            ${errHtml}
          </td>
          <td style="white-space:nowrap">
            <button class="btn btn-sm btn-primary" type="button" data-api-refresh="${escapeHtml(c.id)}">Uji koneksi</button>
            ${c.web_editable === true ? `<button class="btn btn-sm" type="button" data-api-edit="${escapeHtml(c.id)}">Edit API</button>
              ${c.ada_kunci ? `<button class="btn btn-sm" type="button" data-api-clear="${escapeHtml(c.id)}">Hapus kunci</button>` : ''}
              <button class="btn btn-sm" type="button" data-api-delete="${escapeHtml(c.id)}">Hapus API</button>` : ''}
          </td>
        </tr>
      `;
    }).join('');

    listEl.innerHTML = `
      <div class="table-wrap">
        <table aria-label="Daftar Koneksi API & MCP">
          <thead>
            <tr>
              <th scope="col">Koneksi, Lini &amp; MCP</th>
              <th scope="col">Terhubung ke Akun &amp; Channel</th>
              <th scope="col">Status Live</th>
              <th scope="col">Aksi</th>
            </tr>
          </thead>
          <tbody>${rows || '<tr><td colspan="4" class="muted-xs">Belum ada koneksi terdaftar untuk filter ini.</td></tr>'}</tbody>
        </table>
      </div>
    `;
  }

  async function refreshBrankasStatus() {
    const badge = $('api-brankas-badge');
    const btnUnlock = $('btn-api-unlock');
    try {
      const d = await apiFetch('/api/brankas/status');
      STATE.brankasTerbuka = Boolean(d.terbuka);
      if (badge) {
        badge.className = `badge ${STATE.brankasTerbuka ? 'badge-emerald' : 'badge-amber'}`;
        badge.textContent = STATE.brankasTerbuka
          ? `Brankas Terbuka (${Math.ceil((d.sisa_detik || 0) / 60)}m)`
          : 'Brankas Terkunci';
      }
      if (btnUnlock) btnUnlock.textContent = STATE.brankasTerbuka ? 'Kunci Brankas' : 'Buka Brankas';
      if (STATE.brankasTerbuka && $('api-brankas-box')) $('api-brankas-box').style.display = 'none';
    } catch { /* ignore */ }
  }

  async function loadIntegrasi() {
    const listEl = $('api-connections-list');
    if (listEl && (!Array.isArray(STATE.integrasiItems) || !STATE.integrasiItems.length)) {
      listEl.innerHTML = '<div class="muted-xs" style="padding:12px 0">Memuat daftar koneksi API &amp; MCP...</div>';
    }
    try {
      const [res] = await Promise.allSettled([
        apiFetch('/api/integrasi'),
        refreshBrankasStatus(),
      ]);
      if (res.status === 'fulfilled' && res.value && res.value.ok) {
        STATE.integrasiItems = Array.isArray(res.value.items) ? res.value.items : [];
        renderIntegrasi();
      } else {
        const msg = res.status === 'rejected'
          ? (res.reason?.message || 'Gagal terhubung ke /api/integrasi')
          : (res.value?.message || 'Respon /api/integrasi tidak valid');
        if (listEl) {
          listEl.innerHTML = `<div style="padding:12px;border:1px solid var(--rose,#f43f5e);border-radius:10px;color:var(--rose,#f43f5e)">
            <strong>Gagal memuat daftar koneksi:</strong> ${escapeHtml(msg)}
            <div style="margin-top:8px"><button class="btn btn-sm btn-primary" type="button" id="btn-api-retry-load">Muat Ulang Daftar</button></div>
          </div>`;
          $('btn-api-retry-load')?.addEventListener('click', loadIntegrasi);
        }
      }
    } catch (err) {
      console.error('loadIntegrasi error:', err);
      if (listEl) {
        listEl.innerHTML = `<div style="padding:12px;border:1px solid var(--rose,#f43f5e);border-radius:10px;color:var(--rose,#f43f5e)">
          <strong>Error render koneksi:</strong> ${escapeHtml(err?.message || String(err))}
          <div style="margin-top:8px"><button class="btn btn-sm btn-primary" type="button" id="btn-api-retry-load">Muat Ulang Daftar</button></div>
        </div>`;
        $('btn-api-retry-load')?.addEventListener('click', loadIntegrasi);
      }
    }
  }

  async function triggerIntegrasiRefresh(connId = '') {
    try {
      showToast(connId ? `Menguji koneksi ${connId}...` : 'Menguji semua koneksi API & MCP...');
      const d = await apiFetch('/api/integrasi/refresh', {
        method: 'POST',
        body: JSON.stringify(connId ? { id: connId } : {}),
      });
      if (Array.isArray(d.items)) {
        STATE.integrasiItems = d.items;
        renderIntegrasi();
      }
      showToast(d.message || (d.ok ? 'Refresh selesai.' : 'Refresh gagal.'));
    } catch (err) {
      showToast(err.message || 'Gagal menguji koneksi.');
    }
  }

  function fillIntegrasiForm(connId) {
    const item = (STATE.integrasiItems || []).find((x) => x.id === connId);
    if (!item || item.web_editable !== true) return;
    if ($('api-id')) $('api-id').value = item.id || '';
    if ($('api-nama')) $('api-nama').value = item.nama || '';
    if ($('api-lini')) $('api-lini').value = item.lini || 'grup';
    if ($('api-provider')) $('api-provider').value = item.provider || 'buffer';
    updateApiProviderUi();
    if ($('api-endpoint')) $('api-endpoint').value = item.endpoint_or_cmd || '';
    if ($('api-target')) $('api-target').value = item.target_akun || '';
    if ($('api-catatan')) $('api-catatan').value = item.catatan || '';
    if ($('api-key')) {
      $('api-key').value = '';
      $('api-key').type = 'password';
      $('api-key').focus();
    }
    if ($('btn-api-toggle-key')) $('btn-api-toggle-key').textContent = 'Lihat';
    $('card-api-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast(`Form diisi untuk ${item.nama}. Tempel API key baru lalu klik Simpan & Uji.`);
  }

  async function submitIntegrasiPayload(payload) {
    const btn = $('btn-api-submit');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Menyimpan & Menguji...';
    }
    try {
      const d = await apiFetch('/api/integrasi/simpan', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (Array.isArray(d.items)) {
        STATE.integrasiItems = d.items;
        renderIntegrasi();
      }
      if (d.ok) {
        STATE.pendingIntegrasiPayload = null;
        if ($('api-key')) $('api-key').value = '';
        showToast(d.message || 'Koneksi disimpan & diuji.');
      } else if (d.brankas_terkunci) {
        STATE.pendingIntegrasiPayload = payload;
        if ($('api-brankas-box')) {
          $('api-brankas-box').style.display = 'block';
          $('api-brankas-box').scrollIntoView({ behavior: 'smooth', block: 'center' });
          $('api-brankas-kode')?.focus();
        }
        showToast('Verifikasi OTP Brankas di kotak kuning untuk menyimpan kunci API.');
      } else {
        showToast(d.message || 'Gagal menyimpan koneksi.');
      }
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan koneksi.');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Simpan & Uji Koneksi';
      }
    }
  }

  async function handleIntegrasiSubmit(e) {
    e.preventDefault();
    const payload = {
      id: $('api-id')?.value.trim() || '',
      nama: $('api-nama')?.value.trim() || '',
      lini: $('api-lini')?.value || 'grup',
      kategori: 'api',
      provider: $('api-provider')?.value || 'custom',
      sync_mcp: false,
      endpoint_or_cmd: $('api-endpoint')?.value.trim() || '',
      target_akun: $('api-target')?.value.trim() || '',
      catatan: $('api-catatan')?.value.trim() || '',
      api_key: $('api-key')?.value.trim() || '',
      auto_test: true,
    };
    await submitIntegrasiPayload(payload);
  }

  async function handleClearIntegrasiKey(connId, hapusEntri = false) {
    if (hapusEntri && !window.confirm(`Hapus koneksi "${connId}" beserta kunci API-nya?`)) {
      return;
    }
    try {
      const d = await apiFetch('/api/integrasi/hapus', {
        method: 'POST',
        body: JSON.stringify({ id: connId, hapus_entri: hapusEntri }),
      });
      if (Array.isArray(d.items)) {
        STATE.integrasiItems = d.items;
        renderIntegrasi();
      }
      if (!d.ok && d.brankas_terkunci) {
        if ($('api-brankas-box')) {
          $('api-brankas-box').style.display = 'block';
          $('api-brankas-box').scrollIntoView({ behavior: 'smooth', block: 'center' });
          $('api-brankas-kode')?.focus();
        }
      }
      showToast(d.message || (d.ok ? 'Berhasil dihapus.' : 'Gagal menghapus.'));
    } catch (err) {
      showToast(err.message || 'Gagal menghapus.');
    }
  }

  // ===== Info uang & langkah per sektor (perintah pemilik 13 Des 2026: tiap info lebih informatif) =====
  const LINI_BIZ = {
    clipforge: ['clipper'], izzistack: ['izzistack'], bittybe: ['bittybe'], media_yt: ['lagu_anak'],
    freelance: ['freelance', 'digital_commerce'], kiddosia_com: ['kiddosia'],
  };
  const KEYAKINAN = { tinggi: ['Keyakinan tinggi', 'badge-emerald'], sedang: ['Keyakinan sedang', 'badge-amber'], rendah: ['Keyakinan rendah', 'badge-muted'] };

  async function loadRingkasan() {
    try {
      const d = await apiFetch('/api/ringkasan');
      if (d && d.ok) { STATE.ringkasan = d; renderInfoUang(); }
    } catch { /* panel lain tetap jalan */ }
  }

  function liniStrategi(id) {
    return ((STATE.ringkasan?.strategi?.lini) || []).find((l) => l.id === id);
  }

  function kartuLini(l, { edit = false } = {}) {
    if (!l) return '';
    const yk = KEYAKINAN[l.keyakinan] || KEYAKINAN.rendah;
    const baris = (label, isi, kelas = '') => isi ? `<div class="info-row ${kelas}"><div class="info-k">${label}</div><div class="info-v">${escapeHtml(isi)}</div></div>` : '';
    const target = Number(l.target_bulan_depan_idr || 0);
    return `
      <article class="card info-card" data-lini-id="${escapeHtml(l.id)}">
        <div class="card-head" style="margin-bottom:6px">
          <div>
            <div class="card-title">${escapeHtml(l.nama)}: uang &amp; langkah berikutnya</div>
            <div class="card-sub">Perkiraan kantor dari data nyata, bukan janji. ${edit ? 'Bisa Anda ubah.' : 'Ubah di menu Target &amp; Rencana Uang.'}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <span class="badge ${yk[1]}">${yk[0]}</span>
            <span class="badge badge-muted">Target bulan depan: ${target ? formatIdr(target) : 'belum ditetapkan'}</span>
          </div>
        </div>
        <div class="info-list">
          ${baris('Kondisi sekarang', l.status_sekarang)}
          ${baris('Kapan mulai menghasilkan', l.perkiraan_mulai)}
          ${baris('Penghambat', l.penghambat)}
          ${baris('Yang perlu Anda lakukan', l.aksi_pemilik, 'info-aksi')}
          ${baris('Yang dikerjakan kantor otomatis', l.aksi_kantor)}
          ${baris('Dasar hitungan target', l.asumsi)}
        </div>
        ${edit ? `
          <details class="info-edit"><summary class="btn btn-sm">Ubah target dan rencana</summary>
            <form class="info-form" data-simpan-lini="${escapeHtml(l.id)}">
              <label>Target bulan depan (Rp)<input class="input" name="target_bulan_depan_idr" type="number" min="0" step="1000" value="${target}"></label>
              <label>Kapan mulai menghasilkan<input class="input" name="perkiraan_mulai" maxlength="600" value="${escapeHtml(l.perkiraan_mulai || '')}"></label>
              <label>Yang perlu Anda lakukan<textarea class="input" name="aksi_pemilik" maxlength="600" rows="2">${escapeHtml(l.aksi_pemilik || '')}</textarea></label>
              <label>Dasar hitungan target<textarea class="input" name="asumsi" maxlength="600" rows="2">${escapeHtml(l.asumsi || '')}</textarea></label>
              <label>Keyakinan<select class="input" name="keyakinan">${['rendah', 'sedang', 'tinggi'].map((k) => `<option value="${k}" ${k === l.keyakinan ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
              <button class="btn btn-primary" type="submit">Simpan</button>
            </form>
          </details>` : ''}
      </article>`;
  }

  function renderLaguAnak() {
    const tabel = $('lagu-anak-tabel');
    const la = (((STATE.data || {}).metrik || {}).media_sosmed || {}).lagu_anak;
    if (!tabel || !la) return;
    const L = la.lagu || [];
    const film = L.filter((x) => x.status === 'film_ready');
    const laguSaja = L.filter((x) => x.lagu_flow && x.status !== 'film_ready');
    const gagal = L.filter((x) => x.status === 'needs_attention');
    const tayang = L.filter((x) => x.youtube);
    const views = L.reduce((a, x) => a + Number(x.views || 0), 0);
    $('lagu-anak-sub').textContent = `${la.total_rencana || 0} lagu direncanakan (50 Indonesia, 50 Inggris). Lagu dibuat di Flow Music, video dirender sendiri di Blender dengan tempo tenang.`;
    const kotak = (label, val, sub) => `<div class="kpi-card"><div class="kpi-label">${label}</div><div class="kpi-val">${val}</div><div class="kpi-sub">${sub}</div></div>`;
    $('lagu-anak-ringkas').innerHTML =
      kotak('Lagu + video jadi', `${film.length} lagu`, film.map((x) => escapeHtml(x.judul)).join(', ') || '-') +
      kotak('Baru lagunya saja', `${laguSaja.length} lagu`, 'Menunggu dibuatkan video') +
      kotak('Belum dibuat', `${Math.max(0, (la.total_rencana || 0) - L.length)} lagu`, 'Antre di Flow Music') +
      kotak('Di YouTube', `${tayang.length} video · ${views} views`, tayang.length ? 'Tayang' : 'Kanal YouTube anak belum tersambung');
    const akun = la.akun_flow || [];
    const totalKredit = akun.reduce((a, x) => a + Number(x.kredit || 0), 0);
    $('lagu-anak-ringkas').innerHTML += kotak('Kredit Flow Music', `${totalKredit} kredit`,
      akun.map((x) => `${escapeHtml(x.alias)}: ${x.login ? (x.kredit ?? '?') + (x.dicek ? ' (cek ' + escapeHtml(x.dicek) + ')' : '') : 'belum login'}`).join(' · ') + ' · 1 video penuh sekitar 1.750 kredit');
    const st = (x) => x.status === 'film_ready' ? '<span class="badge badge-emerald">Lagu + video jadi</span>'
      : x.status === 'needs_attention' ? '<span class="badge badge-rose">Video gagal</span>'
      : '<span class="badge badge-amber">Lagu jadi, video belum</span>';
    tabel.innerHTML = `<thead><tr><th>Kode</th><th>Judul</th><th>Status</th><th>Lagu</th><th>Video</th><th>Durasi</th><th>Telegram</th><th>YouTube</th><th>Views</th></tr></thead><tbody>` +
      L.map((x) => `<tr><td>${escapeHtml(x.id)}</td><td>${escapeHtml(x.judul)}</td><td>${st(x)}${x.catatan ? `<div class="card-sub">${escapeHtml(x.catatan)}</div>` : ''}</td>
        <td>${x.lagu_flow ? 'Flow Music' : '-'}</td><td>${escapeHtml(x.video || '-')}</td><td>${x.durasi_detik ? `${Math.floor(x.durasi_detik / 60)}:${String(x.durasi_detik % 60).padStart(2, '0')}` : '-'}</td>
        <td>${x.telegram ? 'Terkirim' : '-'}</td><td>${x.youtube ? `<a href="${escapeHtml(x.youtube)}" target="_blank" rel="noopener">Buka</a>` : 'Belum'}</td><td>${Number(x.views || 0)}</td></tr>`).join('') + '</tbody>';
  }

  function renderInfoUang() {
    const R = STATE.ringkasan;
    if (!R) return;
    const uang = R.uang || {};
    const lini = (R.strategi && R.strategi.lini) || [];
    const targetTotal = lini.reduce((a, l) => a + Number(l.target_bulan_depan_idr || 0), 0);
    const menunggu = ((R.papan || {}).menunggu_pemilik || []);
    const auto = R.autopilot || {};
    const ringkasUang = `
      <div class="card uang-card">
        <div class="uang-grid">
          <div><div class="unit-metric-k">Uang masuk bulan ini</div><div class="uang-besar">${formatIdr(uang.total_bulan_ini_idr || 0)}</div>
            <div class="card-sub">${(uang.rincian || []).map((r) => `${escapeHtml(r.sumber)}: ${formatIdr(r.idr || 0)}`).join(' · ')}</div></div>
          <div><div class="unit-metric-k">Target gabungan bulan depan</div><div class="uang-besar">${formatIdr(targetTotal)}</div>
            <div class="card-sub">Jumlah target semua lini. Rinciannya di menu Target &amp; Rencana Uang.</div></div>
          <div><div class="unit-metric-k">Menunggu keputusan Anda</div><div class="uang-besar">${menunggu.length} hal</div>
            <div class="card-sub">${menunggu.slice(0, 2).map((m) => escapeHtml(String(m.judul || '').replace(/^\[[^\]]*\]\s*/, '').slice(0, 70))).join(' · ')}${menunggu.length > 2 ? ' · dan lainnya' : ''}</div>
            <button class="btn btn-sm" type="button" data-jump-tab="board" style="margin-top:6px">Lihat keputusan</button></div>
          <div><div class="unit-metric-k">Berjalan otomatis</div><div class="uang-besar">${auto.persen ?? 0}%</div>
            <div class="card-sub">${(auto.jalur || []).filter((j) => !j.ok).map((j) => 'Belum: ' + escapeHtml(j.nama)).join(' · ') || 'Semua jalur berjalan sendiri.'}</div></div>
        </div>
      </div>`;
    if ($('uang-ringkas')) $('uang-ringkas').innerHTML = ringkasUang;

    document.querySelectorAll('.sektor-info[data-lini]').forEach((el) => { el.innerHTML = kartuLini(liniStrategi(el.dataset.lini)); });
    const bizEl = $('sektor-info-biz');
    if (bizEl) {
      const ids = LINI_BIZ[STATE.selectedBizId] || [];
      bizEl.innerHTML = ids.map((id) => kartuLini(liniStrategi(id))).join('');
    }

    const tEl = $('target-isi');
    if (tEl) {
      tEl.innerHTML = ringkasUang + `
        <div class="card"><div class="card-sub">${escapeHtml((R.strategi || {}).catatan_umum || '')}</div>
        <div class="card-sub" style="margin-top:4px">Terakhir diubah: ${escapeHtml(String((R.strategi || {}).diperbarui || '-').replace('T', ' ').slice(0, 16))} oleh ${escapeHtml((R.strategi || {}).oleh || '-')}</div></div>
        ${lini.map((l) => kartuLini(l, { edit: true })).join('')}`;
    }
  }

  async function simpanLini(form) {
    const ubah = Object.fromEntries(new FormData(form).entries());
    const btn = form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan...'; }
    try {
      const d = await apiFetch('/api/ringkasan/strategi', { method: 'POST', body: JSON.stringify({ lini: form.dataset.simpanLini, ubah }) });
      showToast(d.ok ? 'Tersimpan.' : (d.message || 'Gagal menyimpan.'));
      if (d.ok) await loadRingkasan();
    } catch (err) { showToast(err.message); }
    finally { if (btn) { btn.disabled = false; btn.textContent = 'Simpan'; } }
  }

  function switchTab(tab, biz = '') {
    STATE.activeTab = tab;
    // Menu per sektor (perintah pemilik 13 Des 2026): tab "business" dengan satu lini terpilih dari sidebar.
    if (tab === 'business') STATE.selectedBizId = biz || 'all';
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active',
      b.dataset.tab === tab && (b.dataset.biz || '') === biz));
    document.querySelectorAll('.view-panel').forEach((p) => p.classList.toggle('active', p.id === `panel-${tab}`));
    $('panel-business')?.classList.toggle('fokus-sektor', tab === 'business' && Boolean(biz));
    const meta = TAB_META[tab];
    if (meta) {
      if ($('page-title')) $('page-title').textContent = meta[0];
      if ($('page-subtitle')) $('page-subtitle').textContent = meta[1];
    }
    const sektor = SEKTOR_META[biz];
    // Tiap menu bisnis hanya menampilkan laporan Threads miliknya; tanpa pilihan bisnis, semuanya tampil.
    document.querySelectorAll(`#panel-${tab} [data-threads-menu]`).forEach((k) => {
      k.style.display = ['business', 'media'].includes(tab) && biz && k.dataset.threadsMenu !== biz ? 'none' : '';
    });
    if (tab === 'media') {
      applyMediaSubTab(biz || 'all');
      document.querySelectorAll('#lagu-anak-card, #panel-media > .sektor-info').forEach((k) => { k.style.display = biz ? 'none' : ''; });
    }
    if (sektor) {
      if ($('page-title')) $('page-title').textContent = sektor[0];
      if ($('page-subtitle')) $('page-subtitle').textContent = sektor[1];
    }
    renderInfoUang();
    if (tab === 'business' && STATE.data) {
      renderBusinessSection(STATE.data);
    }
    if (tab === 'api') {
      loadIntegrasi();
    }
    if (tab === 'affiliate') {
      loadAffiliate();
    }
  }

  function init() {
    startClock();
    updateApiProviderUi();
    $('btn-kids-flow-excel')?.addEventListener('click', downloadKidsWorkbook);
    window.addEventListener('hashchange', openKidsMusicLink);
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
    $('btn-toggle-office')?.addEventListener('click', async () => {
      try {
        const d = await apiFetch('/api/office/toggle', { method: 'POST', body: '{}' });
        if (d.ok) { showToast('Status kantor diubah.'); loadState(); }
      } catch (err) { showToast(err.message); }
    });
    $('btn-clipper-sync-now')?.addEventListener('click', (e) => triggerClipperSync(e.currentTarget));
    $('form-command')?.addEventListener('submit', sendCommand);
    $('gates-list')?.addEventListener('click', handleGateClick);

    document.addEventListener('submit', (e) => {
      const f = e.target.closest('form[data-simpan-lini]');
      if (f) { e.preventDefault(); simpanLini(f); }
    });
    $('btn-nav-toggle')?.addEventListener('click', () => {
      const buka = document.body.classList.toggle('nav-open');
      $('btn-nav-toggle').setAttribute('aria-expanded', String(buka));
    });
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!btn.dataset.tab) return; // tautan biasa (misal Target & Rencana Uang)
        if ($('nav-toggle-label')) $('nav-toggle-label').textContent = btn.textContent.trim().replace(/\s*API$/, '');
        $('btn-nav-toggle')?.setAttribute('aria-expanded', 'false');
        switchTab(btn.dataset.tab, btn.dataset.biz || '');
        document.body.classList.remove('nav-open');
        window.scrollTo({ top: 0 });
      });
    });

    document.addEventListener('click', (e) => {
      const jump = e.target.closest('button[data-jump-tab]');
      if (jump && jump.dataset.jumpTab) {
        switchTab(jump.dataset.jumpTab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    $('biz-selector-list')?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-biz-select]');
      if (!btn) return;
      STATE.selectedBizId = btn.dataset.bizSelect || 'izzistack';
      if (STATE.data) renderBusinessSection(STATE.data);
    });

    $('btn-biz-show-all')?.addEventListener('click', () => {
      STATE.selectedBizId = STATE.selectedBizId === 'all' ? 'izzistack' : 'all';
      if (STATE.data) renderBusinessSection(STATE.data);
    });

    $('clipper-filter-bar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-clip-filter]');
      if (!btn) return;
      STATE.clipFilter = btn.dataset.clipFilter || 'all';
      document.querySelectorAll('#clipper-filter-bar .pill-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.clipFilter === STATE.clipFilter);
      });
      if (STATE.data) renderClipperPanel(STATE.data);
    });

    $('media-subtabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-media-sub]');
      if (btn) applyMediaSubTab(btn.dataset.mediaSub);
    });

    $('filter-gates-unit')?.addEventListener('change', (e) => {
      STATE.gatesFilter = e.target.value || '';
      if (STATE.data) renderGatesAndBoard(STATE.data);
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

    $('btn-api-refresh-all')?.addEventListener('click', () => triggerIntegrasiRefresh(''));
    $('btn-api-new-jump')?.addEventListener('click',newApiForm);
    $('api-provider')?.addEventListener('change',updateApiProviderUi);
    $('btn-api-toggle-key')?.addEventListener('click', () => {
      const inp = $('api-key');
      const btn = $('btn-api-toggle-key');
      if (!inp || !btn) return;
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      btn.textContent = show ? 'Sembunyikan' : 'Lihat';
    });
    $('btn-api-unlock')?.addEventListener('click', async () => {
      if (STATE.brankasTerbuka) {
        try {
          await apiFetch('/api/brankas/kunci', { method: 'POST', body: '{}' });
          await refreshBrankasStatus();
          showToast('Brankas dikunci.');
        } catch { /* ignore */ }
      } else if ($('api-brankas-box')) {
        const box = $('api-brankas-box');
        box.style.display = box.style.display === 'none' ? 'block' : 'none';
        if (box.style.display === 'block') $('api-brankas-kode')?.focus();
      }
    });
    $('btn-api-minta-otp')?.addEventListener('click', async () => {
      try {
        const d = await apiFetch('/api/brankas/minta_kode', { method: 'POST', body: '{}' });
        showToast(d.message || 'Permintaan OTP diproses.');
        $('api-brankas-kode')?.focus();
      } catch (err) { showToast(err.message); }
    });
    const doUnlockBrankas = async () => {
      const kode = $('api-brankas-kode')?.value.trim() || '';
      if (!kode) { showToast('Masukkan kode OTP / Authenticator.'); return; }
      try {
        const d = await apiFetch('/api/brankas/buka', { method: 'POST', body: JSON.stringify({ kode }) });
        if (d.ok) {
          if ($('api-brankas-kode')) $('api-brankas-kode').value = '';
          await refreshBrankasStatus();
          showToast(d.message || 'Brankas terbuka.');
          if (STATE.pendingIntegrasiPayload) {
            const pending = STATE.pendingIntegrasiPayload;
            STATE.pendingIntegrasiPayload = null;
            await submitIntegrasiPayload(pending);
          }
        } else {
          showToast(d.message || 'Kode salah.');
        }
      } catch (err) { showToast(err.message); }
    };
    $('btn-api-buka-brankas')?.addEventListener('click', doUnlockBrankas);
    $('api-brankas-kode')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        doUnlockBrankas();
      }
    });
    $('form-api-integrasi')?.addEventListener('submit', handleIntegrasiSubmit);
    $('btn-api-reset-form')?.addEventListener('click', () => {
      $('form-api-integrasi')?.reset();
      updateApiProviderUi();
    });
    $('filter-api-kategori')?.addEventListener('change', renderIntegrasi);
    $('filter-api-lini')?.addEventListener('change', renderIntegrasi);
    $('api-connections-list')?.addEventListener('click', (e) => {
      const btnRef = e.target.closest('button[data-api-refresh]');
      if (btnRef) { triggerIntegrasiRefresh(btnRef.dataset.apiRefresh); return; }
      const btnEdit = e.target.closest('button[data-api-edit]');
      if (btnEdit) { fillIntegrasiForm(btnEdit.dataset.apiEdit); return; }
      const btnClear = e.target.closest('button[data-api-clear]');
      if (btnClear) { handleClearIntegrasiKey(btnClear.dataset.apiClear, false); return; }
      const btnDel = e.target.closest('button[data-api-delete]');
      if (btnDel) { handleClearIntegrasiKey(btnDel.dataset.apiDelete, true); }
    });

    checkSession();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
