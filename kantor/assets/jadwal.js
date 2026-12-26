// Panel Approval "Jadwal Tayang Menunggu Persetujuan" & "Pusat Laporan & Permintaan Pemilik" (Sinkron Telegram <-> Web).
// - Item yang sudah disetujui/diputuskan TIDAK meminta persetujuan ulang (dipindah ke daftar Sudah Diputuskan).
// - Item hasil revisi yang sudah jadi tampil dengan status: Sudah direvisi sesuai permintaan "xxx" + tombol Terima, Tolak, Revisi + Catatan.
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

  function badgeStatusJadwal(i, labels) {
    if (i.status === 'revisi_selesai') {
      const perm = (i.permintaan_revisi || '').trim();
      const ket = perm
        ? `Sudah direvisi sesuai permintaan "${esc(perm)}"`
        : 'Sudah direvisi sesuai permintaan';
      const ref = i.revisi_dari ? ` <span style="opacity:.75">(revisi #${esc(i.revisi_dari)})</span>` : '';
      return `<span style="color:#22d3ee;font-weight:600">${ket}</span>${ref}`;
    }
    if (i.status === 'setuju') {
      const via = i.diputuskan_lewat ? ` lewat ${esc(i.diputuskan_lewat)}` : '';
      return `<span style="color:#34d399;font-weight:600">Disetujui${via} · siap tayang sesuai jadwal</span>`;
    }
    if (i.status === 'terbit') {
      const link = i.tautan && /^https?:\/\//i.test(i.tautan)
        ? ` · <a href="${esc(i.tautan)}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline">lihat posting</a>`
        : '';
      return `<span style="color:#34d399;font-weight:600">Sudah tayang</span>${link}`;
    }
    if (i.status === 'tolak') return '<span style="color:#fb7185;font-weight:600">Ditolak</span>';
    if (i.status === 'revisi') return '<span style="color:#fbbf24;font-weight:600">Sedang direvisi</span>';
    if (i.status === 'diganti') {
      const oleh = i.diganti_oleh ? ` (diganti jadwal #${esc(i.diganti_oleh)})` : '';
      return `<span style="color:#94a3b8;font-weight:600">Diganti versi revisi${oleh}</span>`;
    }
    if (i.status === 'batal') return '<span style="color:#94a3b8;font-weight:600">Dibatalkan</span>';
    if (i.status === 'gagal') return '<span style="color:#fb7185;font-weight:600">Gagal tayang</span>';
    return `<span style="color:#60a5fa;font-weight:600">${esc((labels || {})[i.status] || i.status)}</span>`;
  }

  const sisaJam = (iso) => {
    if (!iso) return '';
    const diffH = (new Date(iso).getTime() - Date.now()) / 3600e3;
    if (Number.isNaN(diffH)) return '';
    if (diffH <= 0) return 'lewat jam tayang';
    if (diffH < 1) return `${Math.max(1, Math.round(diffH * 60))} mnt lagi`;
    if (diffH < 24) return `${diffH.toFixed(1)} jam lagi`;
    return `${(diffH / 24).toFixed(1)} hari lagi`;
  };

  function resolveGambarUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    if (s.startsWith('/assets/') && !s.includes('..')) return resolveUrl(s);
    return '';
  }

  function kunciGrupMedia(i) {
    const lini = String(i.lini || '').trim().toLowerCase();
    const media = String(i.media || '').trim();
    if (media && /^https?:\/\//i.test(media)) {
      return `media:${lini}:${media.split('?')[0].toLowerCase()}`;
    }
    const judulNorm = String(i.judul || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const tgl = String(i.jadwal || '').slice(0, 10);
    return `judul:${lini}:${judulNorm}:${tgl}`;
  }

  function renderGrupJadwal(members, labels, perluAksi) {
    const urut = [...members].sort((a, b) => new Date(a.jadwal).getTime() - new Date(b.jadwal).getTime());
    const i = urut[0];
    const multi = urut.length > 1;
    const nosCsv = urut.map((x) => x.no).join(',');
    const adaMediaPublik = Boolean(i.media && /^https?:\/\//i.test(i.media));
    const imgUrl = adaMediaPublik ? resolveGambarUrl(i.gambar) : '';
    const pratinjau = adaMediaPublik
      ? `<a href="${esc(i.media)}" target="_blank" rel="noopener noreferrer" style="margin-left:6px;text-decoration:underline">▶ tonton / pratinjau video</a>`
      : '';
    const catatanTxt = i.catatan && i.status !== 'revisi_selesai'
      ? ` · catatan: ${esc(i.catatan)}`
      : '';
    const sisa = sisaJam(i.jadwal);
    const batasAuto = i.batas_approval
      ? `<div style="margin-top:3px;font-size:12px;color:#fbbf24">⏱ Auto-approve &amp; jadwalkan otomatis bila tanpa jawaban: <b>${esc(jam(i.batas_approval))} WIB</b> (${esc(sisaJam(i.batas_approval))})</div>`
      : '';
    const infoTgFallback = !adaMediaPublik
      ? `<div style="margin-top:5px;padding:6px 10px;border-left:3px solid #60a5fa;background:rgba(96,165,250,.1);border-radius:4px;font-size:12.5px;color:#bfdbfe">🎬 <b>Tonton video &amp; approve di Telegram</b> (video belum masuk Buffer sehingga tidak di-host di web GitHub; begitu Anda approve di Telegram, status otomatis sinkron di Website Kantor ini dan langsung dijadwalkan tayang).</div>`
      : '';
    const hookTeks = (i.hook || '').trim();
    const deskTeks = (i.teks || '').trim();
    const isYt = String(i.platform || '').toLowerCase() === 'youtube' || String(i.lini || '').toLowerCase().includes('youtube');
    const lenJudul = (i.judul || '').length;
    const hookHtml = hookTeks
      ? `<div style="margin-top:6px;padding:6px 10px;border-left:3px solid #22d3ee;background:rgba(34,211,238,.08);border-radius:4px;font-size:13px">
          <span style="color:#67e8f9;font-weight:600">Hook:</span> ${esc(hookTeks)}
        </div>`
      : '';
    let deskHtml = '';
    if (deskTeks) {
      const potong = deskTeks.length > 260 ? deskTeks.slice(0, 260) + '...' : deskTeks;
      if (deskTeks.length > 260) {
        deskHtml = `<details style="margin-top:6px;font-size:12.5px;opacity:.92">
          <summary style="cursor:pointer;color:#cbd5e1"><b>Deskripsi</b> (${deskTeks.length} karakter) — klik untuk cek lengkap</summary>
          <div style="margin-top:6px;padding:8px 10px;background:rgba(255,255,255,.04);border-radius:6px;white-space:pre-wrap;line-height:1.45">${esc(deskTeks)}</div>
        </details>`;
      } else {
        deskHtml = `<div style="margin-top:6px;padding:6px 10px;background:rgba(255,255,255,.04);border-radius:6px;font-size:12.5px;white-space:pre-wrap;line-height:1.45"><span style="opacity:.75;font-weight:600">Deskripsi:</span> ${esc(potong)}</div>`;
      }
    }
    const headerJadwal = multi
      ? `<div style="font-size:13px"><b>1 Media untuk ${urut.length} Sosmed</b> · ${esc(i.lini)}</div>
         <div style="margin-top:4px;padding:6px 10px;background:rgba(253,230,138,.07);border-left:3px solid #fde68a;border-radius:4px;font-size:12.5px">
           ${urut.map((m) => `<div>• <b>#${esc(m.no)}</b> · <b>${esc((m.platform || '-').toUpperCase())}</b> (${esc(m.akun || '')}) — <span style="color:#fde68a;font-weight:600">${esc(jam(m.jadwal))} WIB</span> <span style="opacity:.75">(${esc(sisaJam(m.jadwal))})</span></div>`).join('')}
         </div>`
      : `<div style="font-size:13px">
          <b>#${esc(i.no)}</b> ·
          <span style="color:#fde68a;font-weight:600">Jadwal: ${esc(jam(i.jadwal))} WIB</span>${sisa ? ` <span style="opacity:.75">(${esc(sisa)})</span>` : ''} ·
          ${esc(i.lini)} · ${esc(i.akun || '')} ${i.platform ? '(' + esc(i.platform) + ')' : ''}
        </div>`;
    const lblTerima = multi ? `Terima Semua (${urut.length} kanal)` : 'Terima';
    const lblTolak = multi ? 'Tolak Semua' : 'Tolak';
    const lblRevisi = multi ? 'Revisi Semua + Catatan' : 'Revisi + Catatan';
    const aksiHtml = perluAksi
      ? `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px">
          <button class="btn btn-sm btn-emerald" style="min-height:38px" data-jdw="setuju" data-nos="${esc(nosCsv)}" type="button">${lblTerima}</button>
          <button class="btn btn-sm btn-rose" style="min-height:38px" data-jdw="tolak" data-nos="${esc(nosCsv)}" type="button">${lblTolak}</button>
          <input class="input" type="text" data-jdw-catatan="${esc(nosCsv)}" placeholder="Catatan revisi (hook/judul/deskripsi)..." style="flex:1;min-width:170px;min-height:38px;padding:6px 10px;font-size:13px" />
          <button class="btn btn-sm" style="min-height:38px" data-jdw="revisi" data-nos="${esc(nosCsv)}" type="button">${lblRevisi}</button>
        </div>`
      : '';
    const thumbHtml = imgUrl
      ? `<a href="${esc(imgUrl)}" target="_blank" rel="noopener noreferrer" title="Klik untuk lihat pratinjau penuh"><img src="${esc(imgUrl)}" alt="Pratinjau" style="width:116px;height:68px;object-fit:cover;border-radius:8px;border:1px solid rgba(255,255,255,.14)" onerror="this.parentElement.outerHTML='<div style=\\'font-size:11.5px;color:#93c5fd;max-width:120px\\'>🎬 Cek video &amp; approve di Telegram</div>'"></a>`
      : '';
    return `<div class="jdw-row" style="display:flex;gap:10px;align-items:flex-start;padding:12px 0;border-bottom:1px solid rgba(255,255,255,.08);flex-wrap:wrap">
      ${thumbHtml}
      <div style="flex:1;min-width:240px">
        ${headerJadwal}
        <div style="margin-top:4px;font-weight:600">${esc(i.judul)}${isYt ? ` <span style="font-weight:400;font-size:12px;opacity:.7">(${lenJudul} kar)</span>` : ''}</div>
        <div class="card-sub" style="margin-top:4px">${badgeStatusJadwal(i, labels)}${catatanTxt}${pratinjau}</div>
        ${perluAksi ? batasAuto : ''}
        ${perluAksi ? infoTgFallback : ''}
        ${hookHtml}
        ${deskHtml}
        ${aksiHtml}
      </div>
    </div>`;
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
    const perlu = items.filter((i) => ['menunggu', 'revisi_selesai'].includes(i.status) && new Date(i.jadwal).getTime() > kini);
    const selesai = items.filter((i) => !perlu.includes(i));
    const grupPerlu = new Map();
    for (const it of perlu) {
      const k = kunciGrupMedia(it);
      if (!grupPerlu.has(k)) grupPerlu.set(k, []);
      grupPerlu.get(k).push(it);
    }
    const grupSelesai = new Map();
    for (const it of selesai) {
      const k = `${it.status}:${kunciGrupMedia(it)}`;
      if (!grupSelesai.has(k)) grupSelesai.set(k, []);
      grupSelesai.get(k).push(it);
    }
    const bagian = [];
    if (grupPerlu.size) {
      // Tombol Approve Semua (perintah pemilik 27 Des 2026): setujui semua jadwal yang menunggu dalam 1 klik.
      const semuaNos = perlu.map((x) => x.no).join(',');
      bagian.push(`<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:6px">
          <div style="font-weight:600">Menunggu Persetujuan Anda (${grupPerlu.size} media · ${perlu.length} jadwal kanal)</div>
          <button class="btn btn-sm btn-emerald" style="min-height:44px" data-jdw-semua="${esc(semuaNos)}" type="button">Approve Semua (${perlu.length} jadwal)</button>
        </div>` +
        [...grupPerlu.values()].map((grp) => renderGrupJadwal(grp, d.label, true)).join(''));
    } else {
      bagian.push('<div class="card-sub" style="margin-bottom:10px">Semua jadwal tayang aktif sudah Anda putuskan. Tidak ada yang menunggu persetujuan.</div>');
    }
    if (grupSelesai.size) {
      bagian.push(`<details style="margin-top:12px">
        <summary style="cursor:pointer;font-weight:600;font-size:13px;opacity:.85">Sudah Diputuskan / Selesai (${grupSelesai.size} media · ${selesai.length} jadwal) — tidak perlu persetujuan ulang</summary>
        <div style="margin-top:6px">${[...grupSelesai.values()].map((grp) => renderGrupJadwal(grp, d.label, false)).join('')}</div>
      </details>`);
    }
    el.innerHTML = bagian.join('');
  }

  function badgeStatusReq(m) {
    if (m.status === 'revisi_selesai') {
      const perm = (m.permintaan_revisi || '').trim();
      return `<span style="color:#22d3ee;font-weight:600">${perm ? `Sudah direvisi sesuai permintaan "${esc(perm)}"` : 'Sudah direvisi sesuai permintaan'}</span>`;
    }
    if (m.status === 'setuju') return `<span style="color:#34d399;font-weight:600">Disetujui</span>${m.catatan ? ' · ' + esc(m.catatan) : ''}`;
    if (m.status === 'tolak') return `<span style="color:#fb7185;font-weight:600">Ditolak</span>${m.catatan ? ' · ' + esc(m.catatan) : ''}`;
    if (m.status === 'revisi') return `<span style="color:#fbbf24;font-weight:600">Sedang direvisi</span>${m.catatan ? ' · catatan: ' + esc(m.catatan) : ''}`;
    if (m.status === 'ditunda') return `<span style="color:#94a3b8;font-weight:600">Ditunda</span>${m.catatan ? ' · ' + esc(m.catatan) : ''}`;
    return '<span style="color:#60a5fa;font-weight:600">Menunggu keputusan</span>';
  }

  function renderNotifikasi(d) {
    if (!elNotif) return;
    if (!d || !d.ok) {
      elNotif.innerHTML = '<div class="card-sub">Belum bisa memuat pusat laporan &amp; permintaan.</div>';
      return;
    }
    const parts = [];
    const tunggu = d.menunggu || [];
    const selesaiReq = d.sudah_diputuskan || [];
    if (tunggu.length) {
      const semuaKode = tunggu.slice(0, 10).map((m) => m.kode).join(',');
      parts.push('<div style="margin-bottom:14px"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:6px"><div style="font-weight:600">Permintaan Menunggu Persetujuan Anda (' + tunggu.length + ')</div>' +
        `<button class="btn btn-sm btn-emerald" style="min-height:44px" data-req-semua="${esc(semuaKode)}" type="button">Approve Semua (${Math.min(tunggu.length, 10)} permintaan)</button></div>` +
        tunggu.slice(0, 10).map((m) =>
          `<div style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:13px">
            <div><b>[${esc(m.kode)}]</b> ${esc(m.ringkas)}</div>
            <div class="card-sub" style="margin-top:4px">${badgeStatusReq(m)}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px">
              <button class="btn btn-sm btn-emerald" style="min-height:36px" data-req="setuju" data-kode="${esc(m.kode)}" type="button">Terima</button>
              <button class="btn btn-sm btn-rose" style="min-height:36px" data-req="tolak" data-kode="${esc(m.kode)}" type="button">Tolak</button>
              <input class="input" type="text" data-req-catatan="${esc(m.kode)}" placeholder="Catatan revisi..." style="flex:1;min-width:170px;min-height:36px;padding:6px 10px;font-size:13px" />
              <button class="btn btn-sm" style="min-height:36px" data-req="revisi" data-kode="${esc(m.kode)}" type="button">Revisi + Catatan</button>
            </div>
          </div>`
        ).join('') + '</div>');
    } else {
      parts.push('<div class="card-sub" style="margin-bottom:12px">Tidak ada permintaan baru yang menunggu persetujuan.</div>');
    }
    if (selesaiReq.length) {
      parts.push(`<details style="margin-bottom:14px">
        <summary style="cursor:pointer;font-weight:600;font-size:13px;opacity:.85">Permintaan Sudah Diputuskan (${selesaiReq.length}) — tidak perlu persetujuan ulang</summary>
        <div style="margin-top:6px">${selesaiReq.map((m) =>
          `<div style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:13px">
            <div><b>[${esc(m.kode)}]</b> ${esc(m.ringkas)}</div>
            <div class="card-sub" style="margin-top:3px">${badgeStatusReq(m)}</div>
          </div>`
        ).join('')}</div>
      </details>`);
    }
    const list = d.notifikasi || [];
    if (list.length) {
      parts.push('<div><div style="font-weight:600;margin-bottom:6px">Arus Laporan &amp; Notifikasi Terbaru (Telegram &harr; Web)</div>' +
        list.slice(0, 15).map((n) => {
          const badge = n.jenis === 'permintaan'
            ? '<span style="color:#fbbf24;font-weight:600">[PERMINTAAN]</span>'
            : '<span style="color:#34d399;font-weight:600">[LAPORAN]</span>';
          const putus = n.keputusan ? ` <span style="color:#34d399;font-weight:600">· ${esc(n.keputusan)}</span>` : '';
          const teks = esc(n.teks || '').replace(/\n/g, '<br>');
          return `<div style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:13px">
            <div class="card-sub">${n.keputusan ? badge.replace('#fbbf24', '#94a3b8') : badge} · ${esc(jam(n.waktu))} WIB${putus}</div>
            <div style="margin-top:3px;white-space:normal">${teks}</div>
          </div>`;
        }).join('') + '</div>');
    } else if (!tunggu.length && !selesaiReq.length) {
      parts.push('<div class="card-sub">Belum ada notifikasi baru tercatat.</div>');
    }
    elNotif.innerHTML = parts.join('');
  }

  // ===== Balasan Threads: laporan per menu bisnis dan persetujuan (perintah pemilik 23 Des 2026) =====
  const NOMOR_THREADS = 9000000; // sama dengan NOMOR_THREADS di persetujuan_jadwal.py
  const STATUS_THREADS = {
    siap: ['Menunggu persetujuan Anda', 'badge-amber'], disetujui: ['Disetujui, antre tayang', 'badge-primary'], mengirim: ['Sedang dikirim', 'badge-primary'],
    tayang: ['Sudah tayang', 'badge-emerald'], sebagian: ['Tayang, link menyusul', 'badge-amber'], gagal: ['Gagal tayang', 'badge-rose'],
    periksa: ['Perlu dicek', 'badge-rose'], ditolak: ['Ditolak', 'badge-muted'],
  };
  const tautan = (url, teks) => (/^https:\/\//.test(url || '') ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 12px 12px 0;text-decoration:underline">${esc(teks)}</a>` : '');

  function kartuDrafThreads(d, akun, menu = '') {
    const [label, warna] = STATUS_THREADS[d.status] || [d.status, 'badge-muted'];
    const tombol = d.status === 'siap'
      ? `<div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-sm btn-emerald" style="min-height:44px;min-width:88px" data-threads="setuju" data-id="${esc(d.id)}" type="button">Terima</button>
          <button class="btn btn-sm btn-rose" style="min-height:44px;min-width:88px" data-threads="tolak" data-id="${esc(d.id)}" type="button">Tolak</button></div>` : '';
    return `<div style="padding:12px 0;border-bottom:1px solid rgba(148,163,184,.25);overflow-wrap:anywhere">
      <div><b>#${esc(d.id)}</b> ${menu ? esc(menu) + ' · ' : ''}@${esc(akun)} <span class="badge ${warna}">${esc(label)}</span>${d.tayang ? ` <span class="card-sub">${esc(d.tayang.slice(0, 16).replace('T', ' '))} WIB</span>` : ''}</div>
      <div class="card-sub" style="margin-top:4px">Utas: ${esc(d.utas)}</div>
      <div style="margin-top:6px;white-space:pre-wrap">${esc(d.komentar1)}</div>
      <div class="card-sub" style="margin-top:6px;white-space:pre-wrap">${esc(d.komentar2)}</div>
      <div class="card-sub">${tautan(d.target, 'Buka utas')}${tautan(d.url1, 'Buka balasan kita')}${tautan(d.sumber, 'Sumber fakta')}</div>
      ${tombol}</div>`;
  }

  function renderThreads(t) {
    const kotak = [...document.querySelectorAll('[data-threads-menu]')];
    const antre = document.getElementById('threads-persetujuan');
    if (!t || t.galat) {
      const pesan = '<p class="card-sub">Data balasan Threads belum bisa dibaca. Coba klik Segarkan Data.</p>';
      kotak.forEach((k) => { k.innerHTML = pesan; });
      if (antre) antre.innerHTML = pesan;
      return;
    }
    if (antre) {
      const siap = Object.values(t).flatMap((m) => m.akun.flatMap((a) => a.draf.filter((d) => d.status === 'siap').map((d) => ({ d, akun: a.akun, menu: m.nama }))));
      const tombolSemua = siap.length
        ? `<div style="margin-top:8px"><button class="btn btn-sm btn-emerald" style="min-height:44px" data-threads-semua="${esc(siap.map((x) => x.d.id).join(','))}" type="button">Approve Semua (${siap.length} balasan)</button></div>`
        : '';
      antre.innerHTML = siap.length
        ? tombolSemua + siap.map((x) => kartuDrafThreads(x.d, x.akun, x.menu)).join('')
        : '<p class="card-sub" style="margin-top:8px">Semua balasan Threads sudah Anda putuskan.</p>';
    }
    kotak.forEach((k) => {
      const m = t[k.dataset.threadsMenu];
      if (!m) { k.innerHTML = '<p class="card-sub">Belum ada akun Threads untuk bisnis ini.</p>'; return; }
      const terbuka = Boolean(k.querySelector('details[open]'));
      k.innerHTML = `<div class="card-title">Laporan balasan Threads: ${esc(m.nama)}</div>` + m.akun.map((a) => {
        const tunggu = a.draf.filter((d) => d.status === 'siap');
        const lain = a.draf.filter((d) => d.status !== 'siap');
        const angka = (l, v, s) => `<div class="kpi-card"><div class="kpi-label">${l}</div><div class="kpi-val">${esc(v)}</div><div class="kpi-sub">${s}</div></div>`;
        return `<div style="margin-top:12px"><b>@${esc(a.akun)}</b>${a.belum_login ? ' <span class="badge badge-rose">Belum login di komputer kantor</span>' : ''}
          <div class="kpi-grid" style="margin-top:8px;gap:8px;grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">
            ${angka('Tayang hari ini', `${a.tayang_hari_ini} dari ${a.target}`, '7 hari terakhir: ' + a.sepekan.map((h) => esc(h.tayang)).join(', '))}
            ${angka('Menunggu Anda', a.menunggu, 'Terima atau tolak di bawah')}
            ${angka('Antre tayang', a.disetujui, 'Sudah disetujui')}
            ${angka('Bermasalah hari ini', a.bermasalah, 'Gagal atau perlu dicek')}
          </div>
          ${a.catatan ? `<p class="card-sub" style="margin-top:8px;overflow-wrap:anywhere">Catatan robot terakhir: ${esc(a.catatan)}</p>` : ''}
          ${tunggu.map((d) => kartuDrafThreads(d, a.akun)).join('')}
          ${lain.length ? `<details${terbuka ? ' open' : ''} style="margin-top:8px"><summary style="cursor:pointer;min-height:44px;line-height:44px">Antrean dan riwayat (${lain.length})</summary>${lain.map((d) => kartuDrafThreads(d, a.akun)).join('')}</details>` : ''}
        </div>`;
      }).join('');
    });
  }

  document.addEventListener('click', async (ev) => {
    const bs = ev.target.closest('[data-threads-semua]');
    if (bs) {
      const ids = String(bs.dataset.threadsSemua || '').split(',').map((x) => Number(x)).filter((n) => n > 0);
      if (!ids.length || !window.confirm(`Setujui semua ${ids.length} balasan Threads yang menunggu?`)) return;
      bs.disabled = true;
      try {
        const r = await rawApi('/api/jadwal/putuskan', { nos: ids.map((n) => NOMOR_THREADS + n), aksi: 'setuju' });
        window.alert(r.data?.message || `Gagal (HTTP ${r.status})`);
      } catch {
        window.alert('Gagal menghubungi server dasbor.');
      } finally {
        bs.disabled = false;
        muatSemua(true);
      }
      return;
    }
    const b = ev.target.closest('[data-threads]');
    if (!b) return;
    if (b.dataset.threads === 'tolak' && !window.confirm(`Tolak balasan Threads #${b.dataset.id}?`)) return;
    b.disabled = true;
    try {
      const r = await rawApi('/api/jadwal/putuskan', { nos: [NOMOR_THREADS + Number(b.dataset.id)], aksi: b.dataset.threads });
      window.alert(r.data?.message || `Gagal (HTTP ${r.status})`);
    } catch {
      window.alert('Gagal menghubungi server dasbor.');
    } finally {
      b.disabled = false;
      muatSemua(true);
    }
  });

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
    renderThreads(ntf?.threads);
  }

  async function kirimKeputusanJadwal(nosCsv, aksi, catatan) {
    const nos = String(nosCsv).split(',').map((x) => Number(x)).filter((n) => n > 0);
    const r = await rawApi('/api/jadwal/putuskan', { no: nos[0], nos, aksi, catatan });
    if (r.ok && r.data && r.data.ok) return r.data.message || 'Keputusan tersimpan.';
    if (r.status === 404) {
      const cmd = `Keputusan jadwal #${nosCsv}: ${aksi}` + (catatan ? ` | CATATAN: ${catatan}` : '');
      const q = await rawApi('/api/command', {
        command: cmd,
        sumber: 'dasbor',
        ref: `jadwal:putuskan:${nosCsv}:${aksi}`,
      });
      if (!q.ok) throw new Error(q.data?.message || 'Gagal mengirim keputusan ke server.');
      const ex = await rawApi('/api/strategi/refresh', { sumber: 'dasbor' });
      if (ex.ok && ex.data?.message) return ex.data.message;
      return `Keputusan ${aksi} untuk jadwal #${nosCsv} berhasil dijalankan.`;
    }
    throw new Error(r.data?.message || `Gagal (HTTP ${r.status})`);
  }

  async function kirimKeputusanPermintaan(kode, aksi, catatan) {
    const cmd = `[KEPUTUSAN PEMILIK WEB] ${aksi.toUpperCase()} [${kode}]` + (catatan ? ` | CATATAN: ${catatan}` : '');
    const q = await rawApi('/api/command', {
      command: cmd,
      sumber: 'dasbor',
      ref: `req:putuskan:${kode}:${aksi}`,
    });
    if (!q.ok) throw new Error(q.data?.message || 'Gagal mengirim keputusan ke server.');
    const ex = await rawApi('/api/strategi/refresh', { sumber: 'dasbor' });
    if (ex.ok && ex.data?.message) return ex.data.message;
    return `Keputusan ${aksi} untuk [${kode}] tercatat.`;
  }

  el?.addEventListener('click', async (ev) => {
    const bs = ev.target.closest('[data-jdw-semua]');
    if (bs) {
      const nos = String(bs.dataset.jdwSemua || '').split(',').map((x) => Number(x)).filter((n) => n > 0);
      if (!nos.length || !window.confirm(`Setujui semua ${nos.length} jadwal tayang yang menunggu? Semuanya akan tayang sesuai jadwal.`)) return;
      bs.disabled = true;
      try {
        const r = await rawApi('/api/jadwal/putuskan', { no: nos[0], nos, aksi: 'setuju' });
        window.alert(r.ok && r.data?.ok ? `${nos.length} jadwal disetujui.` : (r.data?.message || `Gagal (HTTP ${r.status})`));
      } catch {
        window.alert('Gagal menghubungi server dasbor.');
      } finally {
        bs.disabled = false;
        muatSemua(true);
      }
      return;
    }
    const b = ev.target.closest('[data-jdw]');
    if (!b) return;
    const aksi = b.dataset.jdw;
    const nosCsv = b.dataset.nos || b.dataset.no || '';
    if (!nosCsv) return;
    const inp = el.querySelector(`[data-jdw-catatan="${CSS.escape(String(nosCsv))}"]`);
    let catatan = (inp?.value || '').trim();
    if (aksi === 'revisi' && !catatan) {
      catatan = (window.prompt(`Masukkan catatan revisi untuk jadwal #${nosCsv}:`) || '').trim();
      if (!catatan) {
        inp?.focus();
        return;
      }
    } else if (aksi === 'tolak' && !window.confirm(`Tolak jadwal #${nosCsv}? Semua posting kanal pada media ini akan dihapus dari antrean tayang.`)) {
      return;
    }
    b.disabled = true;
    try {
      const msg = await kirimKeputusanJadwal(nosCsv, aksi, catatan);
      window.alert(msg);
    } catch (e) {
      window.alert(e.message || 'Gagal menghubungi server dasbor.');
    } finally {
      b.disabled = false;
      muatSemua(true);
    }
  });

  elNotif?.addEventListener('click', async (ev) => {
    const bs = ev.target.closest('[data-req-semua]');
    if (bs) {
      const kodes = String(bs.dataset.reqSemua || '').split(',').map((x) => x.trim()).filter(Boolean);
      if (!kodes.length || !window.confirm(`Setujui semua ${kodes.length} permintaan (${kodes.join(', ')})? Kantor akan menjalankan rekomendasinya, termasuk yang menghapus berkas atau mengubah harga.`)) return;
      bs.disabled = true;
      let ok = 0;
      const gagal = [];
      for (const kode of kodes) {
        try {
          const q = await rawApi('/api/command', { command: `[KEPUTUSAN PEMILIK WEB] SETUJU [${kode}]`, sumber: 'dasbor', ref: `req:putuskan:${kode}:setuju` });
          if (q.ok) ok += 1; else gagal.push(kode);
        } catch {
          gagal.push(kode);
        }
      }
      try { await rawApi('/api/strategi/refresh', { sumber: 'dasbor' }); } catch {}
      window.alert(`${ok} dari ${kodes.length} permintaan disetujui.` + (gagal.length ? ` Gagal: ${gagal.join(', ')}` : ''));
      bs.disabled = false;
      muatSemua(true);
      return;
    }
    const b = ev.target.closest('[data-req]');
    if (!b) return;
    const aksi = b.dataset.req;
    const kode = b.dataset.kode;
    const inp = elNotif.querySelector(`[data-req-catatan="${CSS.escape(String(kode))}"]`);
    let catatan = (inp?.value || '').trim();
    if (aksi === 'revisi' && !catatan) {
      catatan = (window.prompt(`Masukkan catatan revisi untuk [${kode}]:`) || '').trim();
      if (!catatan) {
        inp?.focus();
        return;
      }
    } else if (aksi === 'tolak' && !window.confirm(`Tolak permintaan [${kode}]?`)) {
      return;
    }
    b.disabled = true;
    try {
      const msg = await kirimKeputusanPermintaan(kode, aksi, catatan);
      window.alert(msg);
    } catch (e) {
      window.alert(e.message || 'Gagal mengirim keputusan ke server.');
    } finally {
      b.disabled = false;
      muatSemua(true);
    }
  });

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
