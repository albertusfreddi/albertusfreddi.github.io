// Infografis "Stok Konten per Merek" di Ringkasan (perintah pemilik 24 Des 2026).
// Data dari /api/stok (hanya baca). Biru = sudah siap tayang, oranye = naskah yang belum dirender.
(() => {
  'use strict';

  const el = document.getElementById('stok-konten');
  const elWaktu = document.getElementById('stok-waktu');
  if (!el) return;

  const token = () => sessionStorage.getItem('executive_session_token') || '';
  const apiBase = () => {
    const meta = document.querySelector('meta[name="cba-api-base"]')?.getAttribute('content') || '';
    const raw = (window.CBA_API_BASE || meta || localStorage.getItem('cba_api_base') || '').trim().replace(/\/+$/, '');
    if (/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(raw) || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(raw)) return raw;
    return '';
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const angka = (n) => Number(n || 0).toLocaleString('id-ID');
  const tgl = (iso) => {
    if (!iso) return '';
    const d = new Date(`${iso}T00:00:00+07:00`);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });
  };

  // Satu batang bertumpuk: siap (biru) + naskah (oranye), skala bersama per bagian agar merek bisa dibandingkan.
  function batang(siap, naskah, skala, nama) {
    const total = siap + naskah;
    const p = (n) => (skala > 0 ? Math.max((n / skala) * 100, n > 0 ? 1.5 : 0) : 0);
    const label = `${nama}: ${angka(siap)} siap tayang, ${angka(naskah)} naskah menunggu render`;
    return `<div class="stok-bar" role="img" aria-label="${esc(label)}">
      ${siap ? `<span class="stok-seg stok-seg-siap" style="width:${p(siap)}%" title="${angka(siap)} siap tayang"></span>` : ''}
      ${naskah ? `<span class="stok-seg stok-seg-naskah" style="width:${p(naskah)}%" title="${angka(naskah)} naskah menunggu render"></span>` : ''}
      ${total ? '' : '<span class="stok-bar-kosong">Belum ada stok</span>'}
    </div>`;
  }

  function hari(n) {
    if (!n) return '<span class="stok-hari stok-hari-nol">0 hari</span>';
    return `<span class="stok-hari">${angka(n)} hari</span>`;
  }

  function kartuMerek(m, skala) {
    const v = m.video || { video: 0, naskah: 0 };
    const baris = [];
    if (m.video) {
      baris.push(['Video siap tayang', angka(v.video)]);
      baris.push(['Naskah menunggu render', angka(v.naskah)]);
    }
    if (m.blog) {
      baris.push(['Draf blog terjadwal', `${angka(m.blog.draf)}${m.blog.sampai ? ` (sampai ${esc(tgl(m.blog.sampai))})` : ''}`]);
      baris.push(['Topik blog tersisa', angka(m.blog.topik)]);
    }
    if (m.threads) {
      baris.push([`Threads @${esc(m.threads.akun)}`, `${angka(m.threads.siap)} disetujui${m.threads.menunggu ? `, ${angka(m.threads.menunggu)} menunggu jawaban` : ''}`]);
    }
    const kepala = m.video
      ? `<div class="stok-kepala-angka">${hari(v.video)}<span class="muted-xs">video medsos siap, target 30</span></div>`
      : `<div class="stok-kepala-angka"><span class="muted-xs">khusus Threads</span></div>`;
    return `<article class="stok-merek">
      <div class="stok-kepala"><h4 class="stok-nama">${esc(m.nama)}</h4>${kepala}</div>
      ${m.video ? batang(v.video, v.naskah, skala, m.nama) : ''}
      <dl class="stok-rinci">${baris.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
    </article>`;
  }

  function kartuYoutube(y, skala) {
    const siap = (y.video || 0) + (y.terjadwal || 0);
    const baris = [
      ['Sudah terjadwal di Buffer', `${angka(y.terjadwal)} ${esc(y.satuan)}`],
      ['Siap, belum dijadwalkan', `${angka(y.video)} ${esc(y.satuan)}`],
      ['Naskah menunggu render', angka(y.naskah)],
    ];
    if (y.sedang) baris.push(['Sedang dirender', angka(y.sedang)]);
    if (y.gagal) baris.push(['Gagal, perlu diulang', angka(y.gagal)]);
    return `<article class="stok-merek">
      <div class="stok-kepala"><h4 class="stok-nama">${esc(y.nama)}</h4>
        <div class="stok-kepala-angka">${hari(siap)}<span class="muted-xs">1 ${esc(y.satuan)} per hari</span></div></div>
      ${batang(siap, y.naskah || 0, skala, y.nama)}
      <dl class="stok-rinci">${baris.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
    </article>`;
  }

  function tabel(d) {
    const br = d.merek.map((m) => `<tr><th scope="row">${esc(m.nama)}</th>
      <td>${m.video ? angka(m.video.video) : '-'}</td><td>${m.video ? angka(m.video.naskah) : '-'}</td>
      <td>${m.blog ? angka(m.blog.draf) : '-'}</td><td>${m.blog ? angka(m.blog.topik) : '-'}</td>
      <td>${m.threads ? angka(m.threads.siap) : '-'}</td></tr>`).join('');
    const yt = d.youtube.map((y) => `<tr><th scope="row">${esc(y.nama)}</th>
      <td>${angka((y.video || 0) + (y.terjadwal || 0))}</td><td>${angka(y.naskah)}</td><td>-</td><td>-</td><td>-</td></tr>`).join('');
    return `<details class="stok-tabel"><summary>Lihat sebagai tabel</summary><div class="table-wrap"><table>
      <thead><tr><th scope="col">Merek</th><th scope="col">Video siap</th><th scope="col">Naskah</th><th scope="col">Draf blog</th><th scope="col">Topik blog</th><th scope="col">Threads siap</th></tr></thead>
      <tbody>${br}${yt}</tbody></table></div></details>`;
  }

  function render(d) {
    const t = d.total || {};
    const a = d.aktivitas || {};
    const skalaMedsos = Math.max(1, ...d.merek.filter((m) => m.video).map((m) => m.video.video + m.video.naskah));
    const skalaYt = Math.max(1, ...d.youtube.map((y) => (y.video || 0) + (y.terjadwal || 0) + (y.naskah || 0)));
    const ubin = [
      ['Video medsos siap tayang', t.video, '5 akun, 1 video per akun per hari'],
      ['Naskah medsos menunggu render', t.naskah, 'dirender otomatis tiap 3 jam'],
      ['Draf blog terjadwal', t.blog, `${angka(t.topik_blog)} topik lagi di antrean`],
      ['Video YouTube siap', t.youtube, 'Lumen Fidei dan lagu anak'],
      ['Dibuat hari ini', a.video_jadi_hari_ini, `video jadi; ${angka(a.naskah_hari_ini)} naskah baru${a.video_gagal_hari_ini ? `, ${angka(a.video_gagal_hari_ini)} render gagal` : ''}`],
    ];
    el.innerHTML = `
      <div class="stok-ubin">${ubin.map(([j, n, k]) => `<div class="stok-ubin-isi"><div class="muted-xs">${j}</div><div class="stok-ubin-angka">${angka(n)}</div><div class="muted-xs">${k}</div></div>`).join('')}</div>
      <div class="stok-legenda" aria-hidden="true"><span><i class="stok-kotak stok-seg-siap"></i>Siap tayang</span><span><i class="stok-kotak stok-seg-naskah"></i>Naskah menunggu render</span><span class="muted-xs">Panjang batang memakai skala yang sama dalam satu bagian.</span></div>
      <h3 class="stok-bagian">Media sosial dan blog</h3>
      <div class="stok-grid">${d.merek.map((m) => kartuMerek(m, skalaMedsos)).join('')}</div>
      <h3 class="stok-bagian">YouTube</h3>
      <div class="stok-grid">${d.youtube.map((y) => kartuYoutube(y, skalaYt)).join('')}</div>
      <p class="card-sub stok-catatan">${esc(d.catatan || '')}</p>
      ${tabel(d)}`;
    if (elWaktu) elWaktu.textContent = d.waktu ? `Dihitung ${d.waktu} WIB` : '';
  }

  let sedang = false;
  async function muat() {
    if (!token() || sedang) return;
    sedang = true;
    try {
      const base = apiBase();
      const r = await fetch(`${base}/api/stok`, { headers: { Authorization: `Bearer ${token()}` } });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok) render(d);
      else el.innerHTML = `<div class="card-sub">Stok belum bisa dihitung: ${esc((d && d.message) || `kode ${r.status}`)}</div>`;
    } catch {
      el.innerHTML = '<div class="card-sub">Server kantor tidak terjangkau. Coba Segarkan Data.</div>';
    } finally {
      sedang = false;
    }
  }

  let sudah = false;
  setInterval(() => {
    if (token() && !sudah) { sudah = true; muat(); }
    if (!token()) sudah = false;
  }, 1200);
  setInterval(muat, 120000);
  document.getElementById('btn-refresh')?.addEventListener('click', muat);
})();
