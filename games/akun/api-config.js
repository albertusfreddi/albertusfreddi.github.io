(() => {
  'use strict';

  function getMeta(name) {
    return (document.querySelector(`meta[name="${name}"]`)?.getAttribute('content') || '').trim();
  }

  function getApiBaseUrl() {
    const raw = (window.CBA_GAME_API_BASE || getMeta('cba-api-base') || localStorage.getItem('cba_game_api_base') || '')
      .trim()
      .replace(/\/+$/, '');
    if (!raw) return '';
    if (/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(raw) || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(raw)) {
      return raw;
    }
    return '';
  }

  const API_BASE_URL = getApiBaseUrl();
  const API_PREFIXES = ['/api/', '/auth/', '/pvp/', '/me/', '/health'];

  function resolveApiUrl(url) {
    if (!API_BASE_URL || typeof url !== 'string') return url;
    if (API_PREFIXES.some((prefix) => url === prefix || url.startsWith(prefix))) {
      return `${API_BASE_URL}${url}`;
    }
    return url;
  }

  // Patch fetch so relative game/auth API calls automatically use API_BASE_URL when hosted statically (e.g. github.io).
  const TOKEN_KEY = 'cba_game_player_token';
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    if (typeof input === 'string') {
      const resolved = resolveApiUrl(input);
      const isApi = API_BASE_URL && resolved !== input;
      const headers = new Headers(init.headers || {});
      if (isApi) {
        const tok = localStorage.getItem(TOKEN_KEY) || '';
        if (tok && !headers.has('X-Player-Token')) headers.set('X-Player-Token', tok);
      }
      const nextInit = isApi
        ? { ...init, credentials: 'include', headers }
        : init;
      const resp = await nativeFetch(resolved, nextInit);
      if (isApi && (input === '/api/players/login' || input === '/api/players/register' || input === '/api/players/logout')) {
        try {
          const clone = resp.clone();
          const data = await clone.json();
          if (input === '/api/players/logout') localStorage.removeItem(TOKEN_KEY);
          else if (data && typeof data.token === 'string' && data.token) localStorage.setItem(TOKEN_KEY, data.token);
        } catch {}
      }
      return resp;
    }
    return nativeFetch(input, init);
  };

  function renderLoginGate(loginUrl, reason) {
    if (document.getElementById('cba-login-gate')) return;
    const gate = document.createElement('div');
    gate.id = 'cba-login-gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:999999',
      'display:flex', 'align-items:center', 'justify-content:center',
      'padding:20px', 'background:rgba(7,13,24,0.96)', 'color:#f8fafc',
      'font-family:"Segoe UI",system-ui,sans-serif', 'backdrop-filter:blur(8px)',
    ].join(';');

    const card = document.createElement('div');
    card.style.cssText = [
      'max-width:420px', 'width:100%', 'padding:24px', 'border-radius:18px',
      'border:2px solid #fef08a', 'background:#0f172a',
      'box-shadow:0 20px 50px rgba(0,0,0,0.65)', 'text-align:center',
    ].join(';');

    const title = document.createElement('h2');
    title.textContent = 'Login Wajib untuk Bermain';
    title.style.cssText = 'margin:0 0 10px;font-size:1.35rem;color:#fef08a;';

    const desc = document.createElement('p');
    desc.textContent = reason || 'Masuk dengan akun CBA Game Studio terlebih dahulu untuk membuka game dan menyimpan progres.';
    desc.style.cssText = 'margin:0 0 18px;font-size:0.92rem;line-height:1.5;color:#cbd5e1;';

    const btn = document.createElement('a');
    btn.href = loginUrl;
    btn.textContent = 'Masuk / Daftar Akun';
    btn.style.cssText = [
      'display:inline-flex', 'align-items:center', 'justify-content:center',
      'min-height:44px', 'padding:0 20px', 'border-radius:10px',
      'background:#f4d69a', 'color:#1e293b', 'font-weight:800',
      'text-decoration:none', 'font-size:0.95rem',
    ].join(';');

    card.append(title, desc, btn);
    gate.appendChild(card);
    document.body.appendChild(gate);
  }

  async function requireSession() {
    const mustLogin = window.CBA_REQUIRE_LOGIN === true || getMeta('cba-require-login') === 'true';
    if (!mustLogin) return;

    const seg = location.pathname.split('/').filter(Boolean).pop() || 'hub';
    const allowedNext = ['langit', 'shellriot', 'dive', 'ferry', 'vote', 'hub'];
    const nextGame = allowedNext.includes(seg) ? seg : 'hub';
    const loginBase = getMeta('cba-login-url') || '/akun/';
    const loginUrl = `${loginBase}?next=${encodeURIComponent(nextGame)}`;

    try {
      const resp = await window.fetch('/api/players/me', { cache: 'no-store' });
      if (!resp.ok) {
        renderLoginGate(loginUrl, 'Sesi tidak ditemukan. Silakan login terlebih dahulu.');
        return;
      }
      const data = await resp.json();
      if (!data?.player) {
        renderLoginGate(loginUrl);
      }
    } catch {
      renderLoginGate(
        loginUrl,
        API_BASE_URL
          ? 'Server akun belum merespons. Pastikan backend game aktif lalu login untuk bermain.'
          : 'Backend akun belum dikonfigurasi (API_BASE_URL kosong). Login wajib diperlukan untuk bermain.'
      );
    }
  }

  window.CBA_GAME_AUTH = {
    getApiBaseUrl,
    resolveApiUrl,
    requireSession,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', requireSession, { once: true });
  } else {
    requireSession();
  }
})();
