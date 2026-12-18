// Panel Approval "Jadwal Tayang Menunggu Persetujuan" & "Pusat Laporan & Permintaan Pemilik" (Sinkron Telegram <-> Web).
// Mendukung lokal (127.0.0.1:8090) DAN publik (albertusfreddi.github.io/kantor via meta cba-api-base),
// serta fallback otomatis ke /api/strategi/daily + /api/command + /api/strategi/refresh agar langsung aktif tanpa restart server.
(() => {
  'use strict';

  const el = document.getElementById('jadwal-tayang');
  const elNotif = document.getElementById('pusat-notifikasi');
  if (!el && !elNotif) return;

  const token = () => sessionStorage.getItem('executive_session_token') || '';

  const getApiBase = () => {
    const meta = document.querySelector('meta[name="cba-api-base"]')?.getAttribute('content') || '';
    const raw = (window.CBA_API_BASE || meta || localStorage.getItem('cba_api_base') || '').trim().replace(/\/+$/, '');
    if (!raw) return '';
    if (/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(raw) || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(raw)) {
      return raw;
    }
    return '';
  };

  const resolveUrl = (url) => {
    const base = getApiBase();
    return base && url.startsWith('/') ? `${base}${url}` : url;
  };

  const rawApi = async (url, body) => {
    const r = await fetch(resolveUrl(url), {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = null;
    try { data = await r.json(); } catch { data = null; }
    return { status: r.status, ok: r.ok, data };
  };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const jam = (iso) => {
    if (!iso) return '-';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString('id-ID', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
  };

  let strategiCache = null;
  async function ambilStrategiFallback(paksa = false) {
    if (!paksa && strategiCache && Date.now() - strategiCache.ts < 8000) return strategiCache.data;
    const r = await rawApi('/api/strategi/daily');
    if (r.ok && r.data) {
      strategiCache = { ts: Date.now(), data: r.data };
      return r.data;
    }
    return null;
  }

  function renderJadwal(d) {
    if (!el) return;
    if (!d || !d.ok) {
      el.innerHTML = '<div class="card-sub">Belum bisa memuat antrean persetujuan jadwal. Coba klik Segarkan Data.</div>';
      return;
    }
    const kini = Date.now();
    const items = (d.item || []).filter((i) => new Date(i.jadwal).getTime() > kini - 12 * 3600e3);
    if (!items.length) {
      el.innerHTML = '<div class="card-sub">Tidak ada jadwal tayang dalam antrean saat ini.</div>';
      return;
    }
    el.innerHTML = items.map((i) => {
      const bisa = ['menunggu', 'setuju'].includes(i.status) && new Date(i.jadwal).getTime() > kini;
      const pratinjau = i.media && /^https?:\/\//i.test(i.media)
        ? `<a href="${esc(i.media)}" target="_blank" rel="noopener noreferrer" style="margin-left:6px;text-decoration:underline">pratinjau</a>`
        : '';
      const statusBadge = i.status === 'setuju'
        ? '<span style="color:#34d399;font-weight:600">Disetujui</span>'
        : i.status === 'tolak'
          ? '<span style="color:#fb7185;font-weight:600">Ditolak</span>'
          : i.status === 'revisi'
            ? '<span style="color:#fbbf24;font-weight:600">Revisi</span>'
            : '<span style="color:#60a5fa;font-weight:600">' + esc((d.label || {})[i.status] || i.status) + '</span>';
      return `<div class="jdw-row" style="display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.08);flex-wrap:wrap">
        ${i.gambar && /^https?:\/\//i.test(i.gambar) ? `<img src="${esc(i.gambar)}" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:8px">` : ''}
        <div style="flex:1;min-width:220px">
          <div><b>#${esc(i.no)}</b> · ${esc(jam(i.jadwal))} WIB · ${esc(i.lini)} · ${esc(i.akun || '')} ${i.platform ? '(' + esc(i.platform) + ')' : ''}</div>
          <div style="margin-top:2px">${esc(i.judul)}</div>
          <div class="card-sub" style="margin-top:3px">${statusBadge}${i.catatan ? ' · catatan: ' + esc(i.catatan) : ''}${pratinjau}</div>
        </div>
        ${bisa ? `<div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn btn-sm btn-emerald" style="min-height:40px" data-jdw="setuju" data-no="${esc(i.no)}" type="button">Terima</button>
          <button class="btn btn-sm btn-rose" style="min-height:40px" data-jdw="tolak" data-no="${esc(i.no)}" type="button">Tolak</button>
          <button class="btn btn-sm" style="min-height:40px" data-jdw="revisi" data-no="${esc(i.no)}" type="button">Revisi</button>
        </div>` : ''}
      </div>`;
    }).join('');
  }

  function renderNotifikasi(d) {
    if (!elNotif) return;
    if (!d || !d.ok) {
      elNotif.innerHTML = '<div class="card-sub">Belum bisa memuat pusat laporan &amp; permintaan.</div>';
      return;
    }
    const parts = [];
    const tunggu = d.menunggu || [];
    if (tunggu.length) {
      parts.push('<div style="margin-bottom:14px"><div style="font-weight:600;margin-bottom:6px">Permintaan &amp; Keputusan Menunggu Pemilik (' + tunggu.length + ')</div>' +
        tunggu.slice(0, 8).map((m) =>
          `<div style="display:flex;gap:10px;align-items:flex-start;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:13px;flex-wrap:wrap">
            <div style="flex:1;min-width:220px"><b>[${esc(m.kode)}]</b> ${esc(m.ringkas)}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button class="btn btn-sm btn-emerald" data-req="SETUJUI" data-kode="${esc(m.kode)}" type="button">Setujui</button>
              <button class="btn btn-sm btn-rose" data-req="TOLAK" data-kode="${esc(m.kode)}" type="button">Tolak</button>
              <button class="btn btn-sm" data-req="CATATAN" data-kode="${esc(m.kode)}" type="button">Catatan</button>
            </div>
          </div>`
        ).join('') + '</div>');
    }
    const list = d.notifikasi || [];
    if (list.length) {
      parts.push('<div><div style="font-weight:600;margin-bottom:6px">Arus Laporan &amp; Notifikasi Terbaru (Telegram &harr; Web)</div>' +
        list.slice(0, 15).map((n) => {
          const badge = n.jenis === 'permintaan'
            ? '<span style="color:#fbbf24;font-weight:600">[PERMINTAAN]</span>'
            : '<span style="color:#34d399;font-weight:600">[LAPORAN]</span>';
          const teks = esc(n.teks || '').replace(/\n/g, '<br>');
          return `<div style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:13px">
            <div class="card-sub">${badge} · ${esc(jam(n.waktu))} WIB</div>
            <div style="margin-top:3px;white-space:normal">${teks}</div>
          </div>`;
        }).join('') + '</div>');
    } else if (!tunggu.length) {
      parts.push('<div class="card-sub">Belum ada notifikasi baru tercatat.</div>');
    }
    elNotif.innerHTML = parts.join('');
  }

  async function muatSemua(paksa = false) {
    if (!token()) return;
    let jdw = null;
    let ntf = null;
    try {
      const r1 = await rawApi('/api/jadwal');
      if (r1.ok && r1.data && r1.data.ok) jdw = r1.data;
    } catch {}
    try {
      const r2 = await rawApi('/api/notifikasi');
      if (r2.ok && r2.data && r2.data.ok) ntf = r2.data;
    } catch {}
    if (!jdw || !ntf) {
      try {
        const fb = await ambilStrategiFallback(paksa);
        if (fb) {
          if (!jdw && fb.jadwal_tayang) jdw = fb.jadwal_tayang;
          if (!ntf && fb.notifikasi_kantor) ntf = fb.notifikasi_kantor;
        }
      } catch {}
    }
    renderJadwal(jdw);
    renderNotifikasi(ntf);
  }

  async function kirimKeputusanJadwal(no, aksi, catatan) {
    const r = await rawApi('/api/jadwal/putuskan', { no, aksi, catatan });
    if (r.ok && r.data && r.data.ok) return r.data.message || 'Keputusan tersimpan.';
    if (r.status === 404) {
      // Fallback langsung pada server aktif: masukkan ke antrean dengan ref khusus lalu jalankan hot-reload strategi/refresh
      const cmd = `Keputusan jadwal #${no}: ${aksi}` + (catatan ? ` | CATATAN: ${catatan}` : '');
      const q = await rawApi('/api/command', {
        command: cmd,
        sumber: 'dasbor',
        ref: `jadwal:putuskan:${no}:${aksi}`,
      });
      if (!q.ok) throw new Error(q.data?.message || 'Gagal mengirim keputusan ke server.');
      const ex = await rawApi('/api/strategi/refresh', { sumber: 'dasbor' });
      if (ex.ok && ex.data?.message) return ex.data.message;
      return `Keputusan ${aksi} untuk jadwal #${no} berhasil dijalankan.`;
    }
    throw new Error(r.data?.message || `Gagal (HTTP ${r.status})`);
  }

  el?.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-jdw]');
    if (!b) return;
    const aksi = b.dataset.jdw;
    const no = Number(b.dataset.no);
    let catatan = '';
    if (aksi === 'revisi') {
      catatan = (window.prompt(`Catatan revisi untuk jadwal #${no}:`) || '').trim();
      if (!catatan) return;
    } else if (aksi === 'tolak' && !window.confirm(`Tolak jadwal #${no}? Posting akan dihapus dari antrean tayang.`)) {
      return;
    }
    b.disabled = true;
    try {
      const msg = await kirimKeputusanJadwal(no, aksi, catatan);
      window.alert(msg);
    } catch (e) {
      window.alert(e.message || 'Gagal menghubungi server dasbor.');
    } finally {
      b.disabled = false;
      muatSemua(true);
    }
  });

  elNotif?.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-req]');
    if (!b) return;
    const aksi = b.dataset.req;
    const kode = b.dataset.kode;
    let catatan = '';
    if (aksi === 'CATATAN') {
      catatan = (window.prompt(`Catatan / arahan untuk [${kode}]:`) || '').trim();
      if (!catatan) return;
    } else if (!window.confirm(`${aksi} permintaan [${kode}]?`)) {
      return;
    }
    b.disabled = true;
    try {
      const cmd = `[KEPUTUSAN PEMILIK WEB] ${aksi} ${kode}` + (catatan ? ` — Catatan: ${catatan}` : '');
      const r = await rawApi('/api/command', { command: cmd, sumber: 'dasbor', ref: kode });
      window.alert(r.data?.result?.report || r.data?.message || `Keputusan ${aksi} untuk ${kode} tercatat.`);
    } catch {
      window.alert('Gagal mengirim keputusan ke server.');
    } finally {
      b.disabled = false;
      muatSemua(true);
    }
  });

  // Muat segera begitu sesi login tersedia (tidak menunggu 60 detik sesudah login)
  let sudahMuatAwal = false;
  const cekLoginDanMuat = () => {
    if (token()) {
      if (!sudahMuatAwal) {
        sudahMuatAwal = true;
        muatSemua(true);
      }
    } else {
      sudahMuatAwal = false;
    }
  };
  cekLoginDanMuat();
  setInterval(cekLoginDanMuat, 1200);
  setInterval(() => { if (token()) muatSemua(true); }, 60000);
  document.getElementById('btn-refresh')?.addEventListener('click', () => muatSemua(true));
})();
