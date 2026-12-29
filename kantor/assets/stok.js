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
      baris.push(['Naskah, belum jadi video', angka(v.naskah)]);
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

  // Empat bisnis (Personal Branding tidak punya stok) tampil di Ringkasan, Katekese di menunya sendiri, sisanya di Bisnis Discontinue.
  const BISNIS = ['izzistack', 'bittybe', 'kiddosia'];

  function renderLain(d) {
    const kat = d.merek.find((m) => m.id === 'katekese' && m.video);
    const elKat = document.getElementById('stok-katekese');
    if (elKat && kat) elKat.innerHTML = kartuMerek(kat, Math.max(1, kat.video.video + kat.video.naskah));
    const elLain = document.getElementById('stok-lain');
    if (!elLain) return;
    const isi = d.merek.filter((m) => !BISNIS.includes(m.id) && m.id !== 'katekese' && m.video).map((m) => [m.nama, m.video.video, 'video'])
      .concat(d.youtube.map((y) => [y.nama, (y.video || 0) + (y.terjadwal || 0), y.satuan]));
    elLain.innerHTML = `<dl class="stok-rinci">${isi.map(([n, j, sat]) => `<div><dt>${esc(n)}</dt><dd>${angka(j)} ${esc(sat)}</dd></div>`).join('')}</dl>`;
  }

  function tabel(d) {
    const br = d.merek.map((m) => `<tr><th scope="row">${esc(m.nama)}</th>
      <td>${m.video ? angka(m.video.video) : '-'}</td><td>${m.video ? angka(m.video.naskah) : '-'}</td>
      <td>${m.blog ? angka(m.blog.draf) : '-'}</td><td>${m.blog ? angka(m.blog.topik) : '-'}</td>
      <td>${m.threads ? angka(m.threads.siap) : '-'}</td></tr>`).join('');
    return `<details class="stok-tabel"><summary>Lihat sebagai tabel</summary><div class="table-wrap"><table>
      <thead><tr><th scope="col">Merek</th><th scope="col">Video siap</th><th scope="col">Naskah</th><th scope="col">Draf blog</th><th scope="col">Topik blog</th><th scope="col">Threads siap</th></tr></thead>
      <tbody>${br}</tbody></table></div></details>`;
  }

  function render(d) {
    // Angka naskah dari server mencakup yang videonya sudah jadi; yang ditampilkan hanya yang belum dirender.
    d = { ...d, merek: d.merek.map((m) => (m.video ? { ...m, video: { ...m.video, naskah: Math.max(0, m.video.naskah - m.video.video) } } : m)) };
    renderLain(d);
    d = { ...d, merek: d.merek.filter((m) => BISNIS.includes(m.id)) };
    const jml = (f) => d.merek.reduce((n, m) => n + Number(f(m) || 0), 0);
    const skalaMedsos = Math.max(1, ...d.merek.filter((m) => m.video).map((m) => m.video.video + m.video.naskah));
    const ubin = [
      ['Video medsos siap tayang', jml((m) => m.video?.video), '3 akun, 1 video per akun per hari'],
      ['Naskah belum jadi video', jml((m) => m.video?.naskah), 'pembuatan video baru sedang dihentikan'],
      ['Draf blog terjadwal', jml((m) => m.blog?.draf), `${angka(jml((m) => m.blog?.topik))} topik lagi di antrean`],
      ['Balasan Threads disetujui', jml((m) => m.threads?.siap), 'menunggu giliran tayang'],
    ];
    el.innerHTML = `
      <div class="stok-ubin">${ubin.map(([j, n, k]) => `<div class="stok-ubin-isi"><div class="muted-xs">${j}</div><div class="stok-ubin-angka">${angka(n)}</div><div class="muted-xs">${k}</div></div>`).join('')}</div>
      <div class="stok-legenda" aria-hidden="true"><span><i class="stok-kotak stok-seg-siap"></i>Siap tayang</span><span><i class="stok-kotak stok-seg-naskah"></i>Naskah, belum jadi video</span><span class="muted-xs">Panjang batang memakai skala yang sama dalam satu bagian.</span></div>
      <h3 class="stok-bagian">Media sosial dan blog</h3>
      <div class="stok-grid">${d.merek.map((m) => kartuMerek(m, skalaMedsos)).join('')}</div>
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
      el.innerHTML = '<div class="card-sub">Server kantor tidak bisa dihubungi. Coba Segarkan Data.</div>';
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
