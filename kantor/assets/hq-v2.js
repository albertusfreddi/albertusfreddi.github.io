(() => {
  'use strict';

  const STATE = {
    token: sessionStorage.getItem('executive_session_token') || '',
    username: '',
    currentAuthUser: '',
    data: null,
    activeTab: 'overview',
    queueFilter: 'open',
    refreshTimer: null,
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

  async function apiFetch(url, opts = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    if (STATE.token) {
      headers['Authorization'] = `Bearer ${STATE.token}`;
    }
    const resp = await fetch(resolveApiUrl(url), { ...opts, headers });
    if (resp.status === 401 && !url.startsWith('/api/auth/')) {
      lockOffice('Sesi kedaluwarsa. Silakan login kembali.');
      throw new Error('Unauthorized');
    }
    return resp.json();
  }

  function formatIdr(n) {
    if (n === null || n === undefined) return 'Rp 0';
    return 'Rp ' + Number(n).toLocaleString('id-ID');
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function lockOffice(msg) {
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
    const password = $('auth-password').value.trim();
    if (!username || !password) {
      showAuthAlert('Username dan kata sandi wajib diisi.');
      return;
    }
    const btn = $('btn-login');
    btn.disabled = true;
    btn.textContent = 'Memverifikasi...';
    try {
      const d = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      if (!d.ok) {
        showAuthAlert(d.message || 'Kredensial tidak valid.');
        return;
      }
      STATE.currentAuthUser = username;
      $('auth-step-1').style.display = 'none';
      $('auth-step-2').style.display = 'block';
      showAuthAlert(d.telegram_message || 'Masukkan kode OTP 6-digit dari Telegram atau Authenticator.', 'info');
      $('auth-otp').focus();
    } catch (err) {
      showAuthAlert('Gagal menghubungi server: ' + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Verifikasi & Minta OTP';
    }
  }

  async function handleOtp(e) {
    e.preventDefault();
    clearAuthAlert();
    const otp = $('auth-otp').value.trim();
    if (otp.length < 6) {
      showAuthAlert('Masukkan 6 digit kode OTP.');
      return;
    }
    const btn = $('btn-otp');
    btn.disabled = true;
    btn.textContent = 'Memeriksa OTP...';
    try {
      const d = await apiFetch('/api/auth/verify_otp', {
        method: 'POST',
        body: JSON.stringify({ username: STATE.currentAuthUser, otp }),
      });
      if (!d.ok || !d.token) {
        showAuthAlert(d.message || 'Kode OTP salah atau kedaluwarsa.');
        return;
      }
      STATE.token = d.token;
      sessionStorage.setItem('executive_session_token', d.token);
      unlockOffice(d.username || STATE.currentAuthUser);
      showToast('Selamat datang di PT Connect Base Asia HQ');
    } catch (err) {
      showAuthAlert('Gagal verifikasi OTP: ' + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Buka Dasbor Eksekutif';
    }
  }

  async function handleLogout() {
    try {
      await apiFetch('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ token: STATE.token }),
      });
    } catch { /* ignore */ }
    lockOffice();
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
        <div class="kpi-label">Freelance & Blog SEO</div>
        <div class="kpi-val">${frl.url_blog_di_sitemap ?? '-'}</div>
        <div class="kpi-sub">Artikel di sitemap · albertusfreddi.github.io HTTP ${frl.situs_http ?? '-'}</div>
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

    renderPortfolioDonut(m, s.antrean_kerja || []);
    renderTaskHealthChart(s.tugas_terjadwal || {});
    renderActivityTimeline(s.recent_actions || []);
  }

  function renderPortfolioDonut(m, queue) {
    const units = [
      { label: 'Izzistack (Live SaaS)', val: (m.izzistack?.tenant_aktif || 1), color: '#2563eb' },
      { label: 'Bittybe (Live App)', val: (m.bittybe?.pengguna || 1), color: '#e11d48' },
      { label: 'Freelance (Live Web)', val: (m.freelance?.url_blog_di_sitemap || 1), color: '#059669' },
      { label: 'Kiddosia (Static Store)', val: 4, color: '#d97706' },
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

  function renderBusinessUnits(s) {
    const m = s.metrik || {};
    const izz = m.izzistack || {};
    const btb = m.bittybe || {};
    const kid = m.kiddosia || {};
    const frl = m.freelance || {};

    $('business-cards').innerHTML = `
      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">Izzistack (SaaS ERP 5 Vertikal)</div>
            <div class="card-sub">izzistack.com · demokantor.izzistack.com</div>
          </div>
          <span class="badge badge-emerald">HTTP ${izz.situs_http ?? '-'}</span>
        </div>
        <p class="card-sub">Tenant aktif: <strong>${izz.tenant_aktif ?? 0}/${izz.tenant ?? 0}</strong> · Pengguna: <strong>${izz.pengguna ?? 0}</strong> · Job Harian: <strong>${izz.job_harian ?? '-'}</strong></p>
        <p class="card-sub" style="margin-top:6px">Kontak Duitku: +6281337385758 · info@izzistack.com · Kadu, Banten 15810</p>
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">Bittybe (Safe Dating App)</div>
            <div class="card-sub">bittybe.com · Komunitas & Kreator</div>
          </div>
          <span class="badge badge-emerald">HTTP ${btb.situs_http ?? '-'}</span>
        </div>
        <p class="card-sub">Pengguna: <strong>${btb.pengguna ?? 0}</strong> · Premium: <strong>${btb.premium_aktif ?? 0}</strong> · Moderasi terbuka: <strong>${btb.laporan_moderasi_terbuka ?? 0}</strong></p>
        <p class="card-sub" style="margin-top:6px">Kontak Duitku: +6281337385758 · info@bittybe.com · Kadu, Banten 15810</p>
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">Freelance & Personal Brand CEO</div>
            <div class="card-sub">albertusfreddi.github.io</div>
          </div>
          <span class="badge badge-primary">HTTP ${frl.situs_http ?? '-'}</span>
        </div>
        <p class="card-sub">URL Blog di Sitemap: <strong>${frl.url_blog_di_sitemap ?? 0}</strong> · Build: <span class="mono">${escapeHtml(frl.pages_build || '-')}</span></p>
        <p class="card-sub" style="margin-top:6px">Siap integrasi etalase Game Studio & Portal Kantor Statis PT CBA.</p>
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">Kiddosia (Mainan Edukasi)</div>
            <div class="card-sub">kiddosia.netlify.app</div>
          </div>
          <span class="badge badge-amber">HTTP ${kid.situs_http ?? '-'}</span>
        </div>
        <p class="card-sub">Mode: Situs Statis (penjualan manual via Instagram -> WhatsApp).</p>
        <p class="card-sub" style="margin-top:6px">Patch legal & privasi anak siap di cabang lokal <code>t/kid-patch-legal-20261204</code>.</p>
      </div>
    `;
  }

  function renderGatesAndBoard(s) {
    const gates = s.approval_gates || [];
    const gatesEl = $('gates-list');
    if (gatesEl) {
      if (!gates.length) {
        gatesEl.innerHTML = '<p class="card-sub">Tidak ada item menunggu keputusan pemilik.</p>';
      } else {
        gatesEl.innerHTML = gates.map((g) => `
          <div class="gate-item">
            <div class="gate-head">
              <div>
                <div class="gate-title">${escapeHtml(g.title)}</div>
                <div class="card-sub">${escapeHtml(g.description || '')}</div>
              </div>
              <span class="badge badge-amber">${escapeHtml(g.id)}</span>
            </div>
            <div class="gate-detail">${escapeHtml(g.detail || '')}</div>
            <div class="gate-actions">
              <button class="btn btn-emerald" data-gate="${escapeHtml(g.id)}" data-title="${escapeHtml(g.title)}" data-action="approve">Setujui</button>
              <button class="btn btn-rose" data-gate="${escapeHtml(g.id)}" data-title="${escapeHtml(g.title)}" data-action="reject">Tolak</button>
            </div>
          </div>
        `).join('');
      }
    }

    const queue = s.antrean_kerja || [];
    const filtered = queue.filter((q) => (STATE.queueFilter === 'all' ? true : !q.done));
    const qEl = $('board-queue-body');
    if (qEl) {
      qEl.innerHTML = filtered.slice(0, 60).map((q) => `
        <tr>
          <td><span class="badge ${q.done ? 'badge-emerald' : 'badge-primary'}">${q.done ? 'Selesai' : 'Terbuka'}</span></td>
          <td><strong>${escapeHtml(q.business_unit)}</strong></td>
          <td>${escapeHtml(q.task)}</td>
        </tr>
      `).join('') || '<tr><td colspan="3" class="card-sub">Tidak ada item.</td></tr>';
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
          <td>${escapeHtml(it.text || it.perintah || '')}</td>
        </tr>
      `).join('') || '<tr><td colspan="3" class="card-sub">Antrean perintah kosong.</td></tr>';
    } catch { /* ignore */ }
  }

  async function loadBudget() {
    try {
      const d = await apiFetch('/api/anggaran');
      if (!d.ok) return;
      const el = $('budget-summary');
      if (el) {
        el.innerHTML = `<pre class="mono" style="font-size:12px;overflow:auto;">${escapeHtml(JSON.stringify(d.anggaran || d, null, 2))}</pre>`;
      }
    } catch { /* ignore */ }
  }

  async function loadMedia() {
    try {
      const [sos, yt, blog] = await Promise.allSettled([
        apiFetch('/api/sosmed'),
        apiFetch('/api/youtube'),
        apiFetch('/api/blog'),
      ]);
      if (sos.status === 'fulfilled' && sos.value.ok) {
        const items = sos.value.items || sos.value.posts || [];
        $('media-sosmed').innerHTML = `
          <p class="card-sub" style="margin-bottom:10px">Total entri jadwal terdeteksi: <strong>${items.length}</strong></p>
          <div class="table-wrap"><table><thead><tr><th>Akun/Merek</th><th>Kanal</th><th>Tanggal</th><th>Status</th></tr></thead>
          <tbody>${items.slice(0, 25).map((p) => `
            <tr>
              <td>${escapeHtml(p.merek || p.akun || '-')}</td>
              <td>${escapeHtml(p.jaringan || p.kanal || '-')}</td>
              <td class="mono">${escapeHtml(p.tanggal || p.jadwal || '-')}</td>
              <td><span class="badge badge-primary">${escapeHtml(p.status || '-')}</span></td>
            </tr>
          `).join('')}</tbody></table></div>`;
      }
      if (yt.status === 'fulfilled' && yt.value.ok) {
        const eps = yt.value.items || yt.value.episodes || [];
        $('media-youtube').innerHTML = `<p class="card-sub">Total paket video YouTube: <strong>${eps.length}</strong></p>`;
      }
      if (blog.status === 'fulfilled' && blog.value.ok) {
        const arts = blog.value.items || blog.value.articles || [];
        $('media-blog').innerHTML = `<p class="card-sub">Total artikel blog lokal: <strong>${arts.length}</strong></p>`;
      }
    } catch { /* ignore */ }
  }

  async function loadOrg() {
    try {
      const [pc, ag, mdl] = await Promise.allSettled([
        apiFetch('/api/paperclip'),
        apiFetch('/api/agents'),
        apiFetch('/api/office/model'),
      ]);
      if (pc.status === 'fulfilled' && pc.value.ok) {
        $('org-paperclip').innerHTML = `<pre class="mono" style="font-size:12px;overflow:auto;">${escapeHtml(JSON.stringify(pc.value, null, 2))}</pre>`;
      }
      if (ag.status === 'fulfilled' && ag.value.ok) {
        const list = ag.value.agents || [];
        $('org-agents').innerHTML = `<p class="card-sub" style="margin-bottom:8px">Total definisi agen terdaftar: <strong>${ag.value.total_berkas ?? list.length}</strong></p>
          <div style="display:flex;flex-wrap:wrap;gap:6px">${list.map((a) => `<span class="badge badge-muted">${escapeHtml(a)}</span>`).join('')}</div>`;
      }
      if (mdl.status === 'fulfilled' && mdl.value.ok) {
        $('org-model').innerHTML = `<pre class="mono" style="font-size:12px;overflow:auto;">${escapeHtml(JSON.stringify(mdl.value, null, 2))}</pre>`;
      }
    } catch { /* ignore */ }
  }

  async function sendCommand(e) {
    e.preventDefault();
    const input = $('cmd-input');
    const text = input.value.trim();
    if (!text) return;
    try {
      const d = await apiFetch('/api/command', {
        method: 'POST',
        body: JSON.stringify({ command: text }),
      });
      if (d.ok) {
        input.value = '';
        showToast('Perintah masuk antrean kantor.');
        loadQueue();
      } else {
        showToast(d.message || 'Gagal mengirim perintah.');
      }
    } catch (err) {
      showToast('Error: ' + err.message);
    }
  }

  async function handleGateClick(e) {
    const btn = e.target.closest('button[data-gate]');
    if (!btn) return;
    const gateId = btn.dataset.gate;
    const title = btn.dataset.title;
    const action = btn.dataset.action;
    btn.disabled = true;
    try {
      const d = await apiFetch('/api/gates/action', {
        method: 'POST',
        body: JSON.stringify({ gate_id: gateId, title, action, reason: `Diputuskan via HQ v2 (${action})` }),
      });
      if (d.ok) {
        showToast(`Keputusan ${action} tersimpan untuk ${gateId}`);
        loadState();
      } else {
        showToast(d.message || 'Gagal menyimpan keputusan.');
      }
    } catch (err) {
      showToast('Error: ' + err.message);
    }
  }

  function switchTab(tab) {
    STATE.activeTab = tab;
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.view-panel').forEach((p) => p.classList.toggle('active', p.id === `panel-${tab}`));
  }

  function init() {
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

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    $('filter-queue-open')?.addEventListener('click', () => {
      STATE.queueFilter = 'open';
      if (STATE.data) renderGatesAndBoard(STATE.data);
    });
    $('filter-queue-all')?.addEventListener('click', () => {
      STATE.queueFilter = 'all';
      if (STATE.data) renderGatesAndBoard(STATE.data);
    });

    checkSession();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
