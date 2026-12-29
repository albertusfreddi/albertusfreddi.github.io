import { mountBusinessEcosystem3D } from './hq-3d.js?v=20261229-4bisnis-d';

(() => {
  'use strict';

  const STATE = {
    token: sessionStorage.getItem('executive_session_token') || '',
    username: '',
    currentAuthUser: '',
    data: null,
    activeTab: 'overview',
    selectedBizId: 'izzistack',
    gatesFilter: '',
    queueFilter: 'open',
    integrasiItems: [],
    brankasTerbuka: false,
    pendingIntegrasiPayload: null,
    refreshTimer: null,
    scene3d: null,
  };

  const TAB_META = {
    overview: ['Ringkasan Semua Bisnis', 'Uang, target, keputusan yang menunggu Anda, dan kondisi tiap bisnis dalam satu layar'],
    business: ['Peta 4 Bisnis', 'Izzistack, Bittybe, Kiddosia, dan Personal Branding: angka, uang, dan hambatan tiap bisnis'],
    statistik: ['Statistik Medsos', 'Views, like, komentar, dan jumlah video tiap akun, termasuk YouTube Shorts, YouTube lagu anak, dan Lumen Fidei'],
    katekese: ['Katekese Katolik', 'Misi ibadah: tetap dipertahankan, produksi video baru sedang dijeda'],
    discontinue: ['Bisnis Discontinue', 'Tidak dikembangkan lagi. Sisa video tetap diunggah dan angkanya tetap dipantau'],
    board: ['Keputusan & Antrean', 'Approval gate pemilik, filter per lini, papan antrean kerja, dan perintah langsung'],
    org: ['Organisasi AI & Model', 'Status Paperclip Workforce (45 agen / 6 CEO), routing model, dan pengelompokan agen'],
    api: ['API, MCP dan login', 'Edit API dan uji koneksi layanan setiap lini bisnis'],
    target: ['Target & Rencana Uang', 'Per lini: kondisi sekarang, kapan mulai menghasilkan, target bulan depan, penghambat, dan yang perlu Anda lakukan'],
  };
  const SEKTOR_META = {
    izzistack: ['Izzistack', 'Aplikasi kasir, stok, dan karyawan untuk usaha. Uang masuk dari biaya langganan bulanan.'],
    bittybe: ['Bittybe', 'Aplikasi kenalan 18+. Uang masuk dari top up dan premium.'],
    kiddosia_com: ['Kiddosia', 'Toko mainan anak. Uang masuk dari pesanan.'],
    personal_branding: ['Personal Branding', 'Situs dan artikel Albertus Freddi: tempat calon klien mengenal keahlian IT dan AI.'],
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
    bukaTautanHash();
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
      loadBlog(),
      loadOrg(),
      loadIntegrasi(),
      loadRingkasan(),
    ]);
  }

  // Keputusan dan antrean milik bisnis yang dimatikan dipindah ke menu Bisnis Discontinue (perintah pemilik 29 Des 2026).
  const UNIT_MATI = /^(affiliate|lini 6|kids music)/i;
  const KODE_MATI = /^\[?(YT|KIDS)-/i;
  function tanpaBisnisMati(s) {
    const gates = (s.approval_gates || []).filter((g) => !KODE_MATI.test(g.title || ''));
    const queue = (s.antrean_kerja || []).filter((q) => !UNIT_MATI.test(q.business_unit || ''));
    const buka = (l) => l.filter((q) => !q.done).length;
    const mati = (s.approval_gates || []).filter((g) => KODE_MATI.test(g.title || '')).map((g) => ['Keputusan', g.title])
      .concat((s.antrean_kerja || []).filter((q) => !q.done && UNIT_MATI.test(q.business_unit || '')).map((q) => [q.business_unit, q.title || q.task]));
    return { ...s, approval_gates: gates, antrean_kerja: queue, pekerjaan_mati: mati,
      disembunyikan: (s.approval_gates || []).length - gates.length + buka(s.antrean_kerja || []) - buka(queue) };
  }

  async function loadState() {
    try {
      const res = await apiFetch('/api/state');
      if (!res.ok || !res.state) return;
      STATE.data = tanpaBisnisMati(res.state);
      res.state = STATE.data;
      renderOverview(res.state);
      renderBusinessSection(res.state);
      renderGatesAndBoard(res.state);
      renderStatistik(res.state);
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
    const kid = m.kiddosia || {};
    const sos = jumlahStatistik(m.statistik_medsos);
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
      <div class="kpi-card kpi-commerce">
        <div class="kpi-label">Kiddosia (toko mainan anak)</div>
        <div class="kpi-val">${kid.formulir_masuk_total ?? '-'} formulir pesanan</div>
        <div class="kpi-sub">${kid.formulir_masuk_7_hari ?? '-'} dalam 7 hari terakhir · situs ${Number(kid.situs_http) === 200 ? 'hidup' : 'bermasalah (' + (kid.situs_http ?? '-') + ')'}</div>
      </div>
      <div class="kpi-card" style="border-top-color:var(--emerald)">
        <div class="kpi-label">Personal Branding</div>
        <div class="kpi-val">${frl.url_blog_di_sitemap ?? '-'} artikel terbit</div>
        <div class="kpi-sub">albertusfreddi.github.io · situs ${Number(frl.situs_http) === 200 ? 'hidup' : 'bermasalah (' + (frl.situs_http ?? '-') + ')'}</div>
      </div>
      <div class="kpi-card kpi-media">
        <div class="kpi-label">Statistik medsos semua akun</div>
        <div class="kpi-val">${sos ? `${angkaId(sos.views)} views` : 'Belum tersedia'}</div>
        <div class="kpi-sub">${sos ? `${angkaId(sos.suka)} like · ${angkaId(sos.video)} video tayang` : 'Angka pertama sedang diambil'}</div>
        <button class="btn btn-sm" type="button" data-jump-tab="statistik" style="margin-top:8px;min-height:44px">Lihat statistik</button>
      </div>
      <div class="kpi-card kpi-commerce">
        <div class="kpi-label">Menunggu keputusan Anda</div>
        <div class="kpi-val">${gates.length} keputusan</div>
        <div class="kpi-sub">${openQueue} pekerjaan kantor masih antre · diperbarui ${(s.timestamp || '').slice(11, 16) || '-'} WIB</div>
      </div>
    `;

    renderTaskHealthChart(s.tugas_terjadwal || {});
    renderActivityTimeline(s.recent_actions || []);
  }

  function renderTaskHealthChart(tasks) {
    const entries = Object.entries(tasks);
    if (!entries.length) {
      $('infographic-tasks').innerHTML = '<p class="card-sub">Belum ada data tugas terjadwal.</p>';
      return;
    }
    const groups = [
      { title: 'Unggah konten dan medsos', items: [] },
      { title: 'Sistem Kantor HQ', items: [] },
      { title: 'Server Produk (Izzistack & Bittybe)', items: [] },
    ];
    const mati = entries.filter(([, info]) => info.status === 'Disabled').length;
    for (const [name, info] of entries) {
      if (info.status === 'Disabled') continue;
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
    `).join('') + (mati ? `<p class="card-sub" style="margin-top:10px">${mati} otomasi lain sengaja dimatikan dan tidak ditampilkan.</p>` : '');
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

  /* ==================== MENU 2: EMPAT BISNIS ==================== */

  function matchBlockersForUnit(unitId, gates, queue) {
    const kwMap = {
      izzistack: ['izzistack', 'izzi-'],
      bittybe: ['bittybe', 'btb-'],
      personal_branding: ['freelance', 'frl-', 'brief-intake', 'worker'],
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

  function buildBusinessUnits(s) {
    const rupiah = n => n == null ? 'Belum tersedia' : formatIdr(n);
    const m = s.metrik || {};
    const izz = m.izzistack || {};
    const btb = m.bittybe || {};
    const frl = m.freelance || {};
    const kid = m.kiddosia || {};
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
        id: 'kiddosia_com',
        name: 'Kiddosia',
        category: 'Mainan edukasi anak',
        stage: 'Persiapan (Belum Jualan)',
        stageBadge: 'badge-amber',
        color: '#d97706',
        url: 'https://kiddosia.netlify.app',
        what: 'Toko mainan edukasi anak. Etalase sudah tayang, penjualan ke umum belum dibuka.',
        headline: `${kid.formulir_masuk_total ?? 0} formulir pesanan masuk`,
        revenueText: 'Rp 0 (Fase Persiapan)',
        healthText: `HTTP ${kid.situs_http ?? '-'}`,
        metrics: [
          { k: 'Status situs', v: `HTTP ${kid.situs_http ?? '-'}` },
          { k: 'Formulir masuk (total)', v: `${kid.formulir_masuk_total ?? 0}` },
          { k: 'Formulir masuk (7 hari)', v: `${kid.formulir_masuk_7_hari ?? 0}` },
          { k: 'Terakhir ditayangkan', v: kid.deploy_terakhir ? String(kid.deploy_terakhir).slice(0, 10) : '-' },
        ],
        subUnits: [
          { title: 'Situs dan pesanan', desc: kid.backend_pesanan || 'Data belum terbaca.' },
          { title: 'Konten medsos', desc: 'Stok video ada di menu Ringkasan, angka tayang ada di menu Statistik Medsos.' },
        ],
      },
      {
        id: 'personal_branding',
        name: 'Personal Branding',
        category: 'Situs, artikel, dan jasa IT',
        stage: Number(frl.situs_http) === 200 ? 'Situs aktif' : 'Periksa koneksi',
        stageBadge: Number(frl.situs_http) === 200 ? 'badge-emerald' : 'badge-amber',
        color: '#059669',
        url: 'https://albertusfreddi.github.io/',
        what: 'Situs dan artikel Albertus Freddi tentang software, otomasi AI, dan keamanan, tempat calon klien mengenal keahliannya.',
        headline: `${frl.url_blog_di_sitemap ?? 0} artikel terbit`,
        revenueText: 'Belum ada catatan',
        healthText: `HTTP ${frl.situs_http ?? '-'}`,
        metrics: [
          { k: 'Status situs', v: `HTTP ${frl.situs_http ?? '-'}` },
          { k: 'Artikel di peta situs', v: `${frl.url_blog_di_sitemap ?? 0}` },
          { k: 'Situs terakhir dibangun', v: (String(frl.pages_build || '').match(/\d{4}-\d\d-\d\d/) || ['-'])[0] },
        ],
        subUnits: [
          { title: 'Medsos pribadi', desc: 'Posting otomatis dimatikan sejak 24 Des 2026 dan hanya menyala lagi atas perintah Anda.' },
          { title: 'LinkedIn', desc: 'Belum ada posting otomatis.' },
        ],
      },
    ];

    return raw.map((u) => ({
      ...u,
      blockers: matchBlockersForUnit(u.id, gates, queue),
    }));
  }

  function renderBusinessSection(s) {
    const units = buildBusinessUnits(s);
    const blockersMap = Object.fromEntries(units.map((u) => [u.id, u.blockers.total]));

    const stageEl = $('biz-3d-stage');
    if (stageEl && !STATE.scene3d && stageEl.offsetParent) { // hanya bila peta benar-benar terlihat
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
      toggleBtn.textContent = STATE.selectedBizId === 'all' ? 'Fokus 1 Bisnis Saja' : 'Lihat Ringkasan 4 Bisnis';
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
      const stage2 = units.filter((u) => u.id === 'kiddosia_com' || u.id === 'personal_branding');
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
          ${renderStageBox('2. Toko & Personal Branding', 'badge-amber', 'Persiapan', stage2)}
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

  /* ==================== ARTIKEL BLOG ==================== */

  // Artikel hanya untuk merek yang masih tampil di website kantor.
  const MEREK_BLOG = /izzistack|bittybe|kiddosia|freelance|albertus/i;
  async function loadBlog() {
    try {
      const blog = await apiFetch('/api/blog');
      if (blog && blog.ok) renderBlogList(blog);
    } catch { /* panel lain tetap jalan */ }
  }

  function renderBlogList(blog) {
    const el = $('media-blog');
    if (!el) return;
    const merekObj = blog.merek || blog.daftar || {};
    const entries = Object.entries(merekObj).filter(([m]) => MEREK_BLOG.test(m));
    const total = entries.reduce((a, [, l]) => a + (Array.isArray(l) ? l.length : 0), 0);
    if (!entries.length) {
      el.innerHTML = `<p class="card-sub">Total artikel blog lokal: <strong>${blog.total ?? 0}</strong></p>`;
      return;
    }
    el.innerHTML = `
      <p class="card-sub" style="margin-bottom:10px">Total artikel: <strong>${total}</strong></p>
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
      sumEl.textContent = `Menampilkan ${filteredGates.length} dari ${gates.length} item menunggu keputusan pemilik${s.disembunyikan ? ` · ${s.disembunyikan} item lain ada di menu Bisnis Discontinue` : ''}`;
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
    izzistack: ['izzistack'], bittybe: ['bittybe'], kiddosia_com: ['kiddosia'], personal_branding: ['freelance'],
  };
  // Hanya empat bisnis ini yang tampil di website kantor (perintah pemilik 29 Des 2026). Data lini lain tetap tersimpan di server.
  const LINI_TAMPIL = ['izzistack', 'bittybe', 'kiddosia', 'freelance'];
  const JALUR_SEMBUNYI = /^(clipping|lagu anak)/i;
  const KEYAKINAN = { tinggi: ['Keyakinan tinggi', 'badge-emerald'], sedang: ['Keyakinan sedang', 'badge-amber'], rendah: ['Keyakinan rendah', 'badge-muted'] };

  /* ==================== MENU STATISTIK MEDSOS ==================== */

  const angkaId = (n) => (n === null || n === undefined ? '-' : Number(n).toLocaleString('id-ID'));

  function jumlahStatistik(d) {
    if (!d || !d.ok) return null;
    const jml = (k) => d.akun.reduce((a, x) => a + Number(x[k] || 0), 0);
    return { views: jml('views'), suka: jml('suka'), komentar: jml('komentar'), dibagikan: jml('dibagikan'), video: jml('video') };
  }

  function tglWib(iso, jam = false) {
    const d = new Date(iso || '');
    if (Number.isNaN(d.getTime())) return '-';
    return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', ...(jam ? { hour: '2-digit', minute: '2-digit' } : {}), timeZone: 'Asia/Jakarta' });
  }

  const tautanAman = (u) => (/^https:\/\/www\.(tiktok|youtube)\.com\//.test(u || '') ? u : '');

  function barisKanal(k) {
    const url = tautanAman(k.tautan);
    const sel = (label, n) => `<div><dt>${label}</dt><dd>${angkaId(n)}</dd></div>`;
    const ket = [`Diukur ${tglWib(k.waktu, true)}`];
    if (k.tambah) ket.push(`${k.tambah > 0 ? 'naik' : 'turun'} ${angkaId(Math.abs(k.tambah))} views`);
    if (k.pengikut !== null && k.pengikut !== undefined) ket.push(`${angkaId(k.pengikut)} subscriber`);
    if (k.galat) ket.push('pengambilan terakhir gagal, ini angka lama');
    return `<div class="stat-kanal">
      <div class="stat-kanal-kepala"><strong>${escapeHtml(k.platform)}</strong>${url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(k.handle)}</a>` : ''}</div>
      <dl class="stat-angka">${sel('Views', k.views)}${sel('Like', k.suka)}${sel('Komentar', k.komentar)}${sel('Video', k.video)}</dl>
      <div class="muted-xs">${escapeHtml(ket.join(' · '))}</div>
    </div>`;
  }

  function kartuStatistik(a) {
    const teratas = a.teratas.map((v) => {
      const url = tautanAman(v.tautan);
      const judul = escapeHtml(v.judul || 'Tanpa judul');
      return `<li>${url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${judul}</a>` : `<span>${judul}</span>`}<span class="mono">${angkaId(v.views)}</span></li>`;
    }).join('');
    return `<article class="stok-merek">
      <div class="stok-kepala"><h4 class="stok-nama">${escapeHtml(a.nama)}</h4>
        <div class="stok-kepala-angka"><span class="stok-hari">${angkaId(a.views)}</span><span class="muted-xs">views</span></div></div>
      ${a.catatan ? `<p class="card-sub">${escapeHtml(a.catatan)}</p>` : ''}
      ${a.kanal.map(barisKanal).join('')}
      ${a.belum.length ? `<p class="card-sub">Belum terbaca: ${escapeHtml(a.belum.join(', '))}.</p>` : ''}
      ${teratas ? `<details class="stat-teratas"><summary>Video paling banyak ditonton</summary><ol>${teratas}</ol></details>` : ''}
    </article>`;
  }

  // Bisnis discontinue tanpa akun video, jadi tidak punya angka views.
  const TANPA_VIDEO = [
    ['Affiliate', 'Tidak punya akun video. Pembuatan balasan Threads @yuksa887 sudah berhenti.'],
    ['Produk digital (Gumroad dan Lynk.id)', 'Tidak punya akun video. Toko dan berkas produknya tidak diubah.'],
  ];

  const ubinStatistik = (akun) => {
    const t = jumlahStatistik({ ok: true, akun });
    return `<div class="stok-ubin">${[['Views', t.views], ['Like', t.suka], ['Komentar', t.komentar], ['Dibagikan', t.dibagikan], ['Video tayang', t.video]]
      .map(([j, n]) => `<div class="stok-ubin-isi"><div class="muted-xs">${j}</div><div class="stok-ubin-angka">${angkaId(n)}</div></div>`).join('')}</div>`;
  };

  // Halaman disegarkan berkala; daftar yang sedang dibuka pemilik tidak boleh tertutup sendiri.
  function isiTetapTerbuka(el, html) {
    if (!el) return;
    const buka = new Set([...el.querySelectorAll('details[open]')].map((x) => x.dataset.kunci));
    el.innerHTML = html;
    el.querySelectorAll('details').forEach((x, i) => { x.dataset.kunci = String(i); if (buka.has(String(i))) x.open = true; });
  }

  function renderKelompok(s, d) {
    const pilih = (kelompok) => d.akun.filter((a) => a.kelompok === kelompok).sort((a, b) => b.views - a.views);
    const waktu = `Diperbarui ${tglWib(d.diperbarui, true)} WIB. Instagram dan Threads: views 30 hari terakhir dari Buffer.`;
    const misi = pilih('misi');
    isiTetapTerbuka($('katekese-isi'), `<div class="card"><div class="card-title">Views, like, dan komentar</div><div class="card-sub">${waktu}</div>
      ${ubinStatistik(misi)}<div class="stok-grid" style="margin-top:12px">${misi.map(kartuStatistik).join('')}</div></div>`);
    const mati = pilih('discontinue');
    const kerja = s.pekerjaan_mati || [];
    isiTetapTerbuka($('discontinue-isi'), `<div class="card"><div class="card-title">Views, like, dan komentar</div><div class="card-sub">${waktu}</div>
      ${ubinStatistik(mati)}<div class="stok-grid" style="margin-top:12px">${mati.map(kartuStatistik).join('')}
      ${TANPA_VIDEO.map(([n, k]) => `<article class="stok-merek"><h4 class="stok-nama">${escapeHtml(n)}</h4><p class="card-sub">${escapeHtml(k)}</p></article>`).join('')}</div></div>
      ${kerja.length ? `<div class="card stat-teratas"><details><summary>${kerja.length} keputusan dan pekerjaan lama, tidak dikerjakan lagi</summary><ol>${kerja.map(([u, j]) => `<li><span class="stat-kerja"><strong>${escapeHtml(u)}</strong><br>${escapeHtml(String(j || '').slice(0, 220))}</span></li>`).join('')}</ol></details></div>` : ''}`);
  }

  function renderStatistik(s) {
    const el = $('statistik-isi');
    if (!el) return;
    const d = ((s || {}).metrik || {}).statistik_medsos;
    const t = jumlahStatistik(d);
    if (!t) {
      el.innerHTML = '<div class="card"><p class="card-sub">Angka pertama sedang diambil dari TikTok dan YouTube. Coba Segarkan Data beberapa menit lagi.</p></div>';
      return;
    }
    renderKelompok(s, d);
    const urut = [...d.akun].sort((a, b) => b.views - a.views);
    const maks = Math.max(1, ...urut.map((a) => a.views));
    const grup = (judul, sub, kelompok) => `<div class="card"><div class="card-title">${judul}</div><div class="card-sub" style="margin-bottom:12px">${sub}</div>
      <div class="stok-grid">${urut.filter((a) => a.kelompok === kelompok).map(kartuStatistik).join('')}</div></div>`;
    isiTetapTerbuka(el, `
      <div class="card">
        <div class="card-head"><div><div class="card-title">Total semua akun</div>
          <div class="card-sub">Angka TikTok dan YouTube diambil dari halaman publik ${tglWib(d.diperbarui, true)} WIB. Instagram dan Threads: views 30 hari terakhir dari Buffer.</div></div></div>
        ${ubinStatistik(d.akun)}
        <h3 class="stok-bagian">Views per akun</h3>
        <div class="stat-batang">${urut.map((a) => `<div class="stat-batang-baris" title="${escapeHtml(a.nama)}: ${angkaId(a.views)} views, ${angkaId(a.suka)} like, ${angkaId(a.video)} video">
          <span>${escapeHtml(a.nama)}</span><div class="stat-jalur"><i style="width:${a.views ? Math.max(0.6, (a.views / maks) * 100) : 0}%"></i></div><strong>${angkaId(a.views)}</strong></div>`).join('')}</div>
      </div>
      ${grup('Akun empat bisnis', 'Izzistack, Bittybe, Kiddosia, dan Personal Branding. Rincian Katekese Katolik dan Bisnis Discontinue ada di menunya masing-masing.', 'bisnis')}
      <p class="card-sub">Tanda - berarti platform tidak menampilkan angkanya. Like dan komentar Instagram serta Threads tidak tersedia per kanal.${d.banding_sejak && d.banding_sejak !== d.diperbarui ? ` Kenaikan dihitung sejak ${tglWib(d.banding_sejak)}.` : ''}</p>`);
  }

  async function loadRingkasan() {
    try {
      const d = await apiFetch('/api/ringkasan');
      if (d && d.ok) { STATE.ringkasan = d; renderInfoUang(); }
    } catch { /* panel lain tetap jalan */ }
  }

  function liniTampil(R) {
    return ((R && R.strategi && R.strategi.lini) || []).filter((l) => LINI_TAMPIL.includes(l.id))
      .map((l) => (l.id === 'freelance' ? { ...l, nama: 'Personal Branding' } : l));
  }

  function liniStrategi(id) {
    return liniTampil(STATE.ringkasan).find((l) => l.id === id);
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

  function renderInfoUang() {
    const R = STATE.ringkasan;
    if (!R) return;
    const rincian = ((R.uang || {}).rincian || []).filter((r) => !JALUR_SEMBUNYI.test(r.sumber));
    const uangMasuk = rincian.reduce((a, r) => a + Number(r.idr || 0), 0);
    const lini = liniTampil(R);
    const targetTotal = lini.reduce((a, l) => a + Number(l.target_bulan_depan_idr || 0), 0);
    const menunggu = ((R.papan || {}).menunggu_pemilik || []).filter((m) => !KODE_MATI.test(m.kode || ''));
    const jalur = ((R.autopilot || {}).jalur || []).filter((j) => !JALUR_SEMBUNYI.test(j.nama));
    const persenAuto = jalur.length ? Math.round((100 * jalur.filter((j) => j.ok).length) / jalur.length) : 0;
    const ringkasUang = `
      <div class="card uang-card">
        <div class="uang-grid">
          <div><div class="unit-metric-k">Uang masuk bulan ini</div><div class="uang-besar">${formatIdr(uangMasuk)}</div>
            <div class="card-sub">${rincian.map((r) => `${escapeHtml(r.sumber)}: ${formatIdr(r.idr || 0)}`).join(' · ')}</div></div>
          <div><div class="unit-metric-k">Target gabungan bulan depan</div><div class="uang-besar">${formatIdr(targetTotal)}</div>
            <div class="card-sub">Jumlah target empat bisnis. Rinciannya di menu Target &amp; Rencana Uang.</div></div>
          <div><div class="unit-metric-k">Menunggu keputusan Anda</div><div class="uang-besar">${menunggu.length} hal</div>
            <div class="card-sub">${menunggu.slice(0, 2).map((m) => escapeHtml((String(m.judul || '').replace(/^\[[^\]]*\]\s*/, '') || m.kode || '').slice(0, 70))).join(' · ')}${menunggu.length > 2 ? ' · dan lainnya' : ''}</div>
            <button class="btn btn-sm" type="button" data-jump-tab="board" style="margin-top:6px">Lihat keputusan</button></div>
          <div><div class="unit-metric-k">Berjalan otomatis</div><div class="uang-besar">${persenAuto}%</div>
            <div class="card-sub">${jalur.filter((j) => !j.ok).map((j) => 'Belum: ' + escapeHtml(j.nama)).join(' · ') || 'Semua jalur berjalan sendiri.'}</div></div>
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

  // Tautan lama (misal dari Telegram) ke menu media dan lagu anak sekarang membuka Bisnis Discontinue.
  function bukaTautanHash() {
    if (document.body.classList.contains('auth-locked')) return;
    const h = (location.hash || '').toLowerCase();
    if (['#kids-music', '#media', '#clipper', '#affiliate', '#discontinue'].includes(h)) switchTab('discontinue');
    else if (['#statistik', '#katekese'].includes(h)) switchTab(h.slice(1));
    else if (['#api', '#mcp', '#api-mcp'].includes(h)) switchTab('api');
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
      k.style.display = tab === 'business' && biz && k.dataset.threadsMenu !== biz ? 'none' : '';
    });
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
  }

  function init() {
    startClock();
    updateApiProviderUi();
    window.addEventListener('hashchange', bukaTautanHash);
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
