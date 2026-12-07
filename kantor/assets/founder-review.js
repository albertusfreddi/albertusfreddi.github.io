(() => {
  'use strict';

  const safe = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]);
  const rupiah = new Intl.NumberFormat('id-ID', {style:'currency', currency:'IDR', maximumFractionDigits:0});
  const links = (label, url) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:') return `<a href="${safe(parsed.href)}" target="_blank" rel="noopener noreferrer">${safe(label)}</a>`;
    } catch { /* Invalid links are displayed as text. */ }
    return safe(label);
  };
  const list = (items, ordered = false) => {
    const tag = ordered ? 'ol' : 'ul';
    return `<${tag}>${items.map(item => `<li>${safe(item)}</li>`).join('')}</${tag}>`;
  };

  const ads = report => `<details class="founder-ads"><summary>Panduan pasang iklan sendiri</summary>
    <p>Pemilik memegang akses akun, metode bayar, dan tombol terbit. Tim AI dapat menyiapkan materi, rancangan kampanye, serta laporan untuk ditinjau.</p>
    <div class="founder-ads-grid">${report.adsGuide.map(guide => `<section><h5>${safe(guide.name)}</h5><p>${safe(guide.use)}</p>${list(guide.steps, true)}<p>${links('Panduan resmi', guide.source)}</p></section>`).join('')}</div>
    <p>Biaya per pesanan lunas = belanja iklan ÷ pesanan lunas dari iklan. Hitung margin dari harga dikurangi barang, kemasan, biaya kanal, subsidi, dan cadangan retur sebelum menetapkan batas iklan.</p>
  </details>`;

  const draft = (p, index) => `<details class="founder-draft">
    <summary>${safe(p.quick.draftLabel)}</summary>
    <label class="founder-draft-label" for="founder-draft-${safe(index)}">Teks siap disalin</label>
    <textarea id="founder-draft-${safe(index)}" readonly rows="6">${safe(p.quick.draft)}</textarea>
    <div class="founder-actions"><button class="founder-copy" type="button" data-copy-founder>Salin teks</button><span role="status" data-copy-message></span></div>
  </details>`;

  const quick = (p, index) => `<div class="founder-quick">
    <p class="founder-now">${safe(p.quick.now)}</p>
    <section class="founder-how"><h4>Caranya</h4>${list(p.quick.how, true)}</section>
    <div class="founder-two">
      <section><h4>Bagian Anda</h4><p>${safe(p.quick.owner)}</p></section>
      <section class="founder-made"><h4>Sudah saya kerjakan</h4><p>${safe(p.quick.done)}</p></section>
    </div>
    ${draft(p, index)}
  </div>`;

  const businessFact = (id, line, snapshot) => {
    const m = snapshot?.metrik?.[id];
    const allNumbers = (...keys) => keys.every(key => typeof m?.[key] === 'number' && Number.isFinite(m[key]));
    if (id === 'izzistack' && allNumbers('tenant_aktif','tenant')) {
      return `${m.tenant_aktif} dari ${m.tenant} toko aktif. Total donasi dan nilai pembayaran Duitku belum terukur terpisah di HQ.`;
    }
    if (id === 'bittybe' && allNumbers('pengguna','premium_aktif','topup_bulan_ini_idr')) {
      return `${m.pengguna} pengguna, ${m.premium_aktif} Premium aktif, dan ${rupiah.format(m.topup_bulan_ini_idr)} top-up bulan ini. Asal status Premium perlu dicek.`;
    }
    if (id === 'kiddosia' && allNumbers('formulir_masuk_total')) {
      return `HQ mencatat ${m.formulir_masuk_total} formulir masuk. Pesanan di luar situs belum terukur di dasbor.`;
    }
    if (id === 'freelance' && allNumbers('situs_http') && m.situs_http === 200) {
      return 'Situs bisa dibuka. Jumlah calon klien, proposal, dan uang muka belum masuk metrik HQ.';
    }
    return line.business;
  };

  const work = (p, index, line, snapshot) => `<div class="founder-quick action-sheet">
    <div class="action-now"><strong>Posisi bisnis</strong><p>${safe(businessFact(index, line, snapshot))}</p></div>
    <div class="action-main">
      <section class="action-next">
        <div class="action-next-head"><h4>Langkah berikutnya</h4><span class="action-who ${line.who === 'AI' ? 'action-who-ai' : ''}">${safe(line.who)}</span></div>
        <p>${safe(line.next)}</p>
        <p class="action-proof"><strong>Tanda selesai</strong> · ${safe(line.proof)}</p>
      </section>
      <section class="action-done">
        <h4>Sudah dikerjakan AI</h4>
        <ul>${line.done.map(item => {
          const [name, proof] = item.split(' | ');
          const open = proof === 'Draf siap salin' ? 'draft' : proof === 'Berkas bisa diunduh' ? 'workbook' : '';
          return `<li><span>${safe(name)}</span>${open
            ? `<button type="button" data-action-proof="${open}">${open === 'draft' ? 'Buka draf' : 'Unduh Excel'}</button>`
            : `<small>${safe(proof)}</small>`}</li>`;
        }).join('')}</ul>
      </section>
    </div>
    <div class="action-after"><strong>Setelah itu</strong><p>${safe(line.then)}</p></div>
    ${p.quick ? draft(p, index) : ''}
  </div>`;

  const business = (p, index, line, snapshot) => `<section class="founder-business" aria-labelledby="founder-title-${safe(index)}">
    <header class="founder-heading">
      <div><span class="br-eyebrow">${safe(p.title)}</span><h3 id="founder-title-${safe(index)}">${safe(p.quick?.idea || p.title)}</h3><p>${safe(p.move)}</p></div>
      ${line ? '' : target(p)}
    </header>
    ${line ? work(p, index, line, snapshot) : p.quick ? quick(p, index) : ''}
    <details class="founder-details" ${line || p.quick ? '' : 'open'}>
      <summary>Lihat target uang, cara jual, dan rincian iklan</summary>
      <div class="founder-body">
      ${line ? target(p) : ''}
      <div class="founder-evidence"><h4>Posisi dan hambatan</h4><p>${safe(p.evidence)}</p><p><strong>Yang menahan penjualan</strong> · ${safe(p.blocker)}</p></div>
      <div class="founder-two">
        <section><h4>Cara mendapatkan pembeli</h4><p>${safe(p.getting)}</p><p class="founder-assumption">${safe(p.target.condition)}</p></section>
        <section><h4>Jual di mana dan perlu iklan?</h4>${list(p.channels)}<p><strong>Iklan</strong> · ${safe(p.ads)}</p></section>
      </div>
      <div class="founder-two">
        <section><h4>Dikerjakan pemilik</h4>${list(p.owner, true)}</section>
        <section><h4>Dikerjakan tim AI dalam 24 jam</h4><ol>${p.team.map(([task, result]) => `<li>${safe(task)}<small>Hasil yang dicek · ${safe(result)}</small></li>`).join('')}</ol></section>
      </div>
      <p class="founder-risk"><strong>Tanda bahaya</strong> · ${safe(p.risk)} <strong>Keyakinan</strong> · ${safe(p.confidence)}</p>
      </div>
    </details>
  </section>`;

  const target = p => p.title === 'Izzistack' ? `<div class="founder-target"><span>Contoh bagian Izzistack</span><strong>Rp100.000</strong><p>1% dari Rp10 juta pembayaran berhasil lewat Duitku, sebelum biaya. Donasi dihitung terpisah.</p></div>` : `<div class="founder-target"><span>Target uji 30 hari</span><strong>${safe(rupiah.format(p.target.units * p.target.price))}</strong><p>${safe(p.target.units)} ${safe(p.target.unit)} × ${safe(rupiah.format(p.target.price))}</p></div>`;

  const statusGroups = (report, selected, paperclip) => {
    const board = report.board;
    const groups = ['Anda', 'AI'].map(who => {
      const items = Object.entries(board.lines).filter(([, line]) => line.who === who);
      return `<div><strong>${who === 'AI' ? 'Berikutnya untuk AI' : 'Perlu tindakan Anda'}</strong><div class="action-line-links">${items.map(([id]) =>
        selected
          ? `<button type="button" data-action-line="${safe(id)}" aria-pressed="${id === selected}">${safe(report.businesses[id].title)}</button>`
          : `<a href="#founder-title-${safe(id)}">${safe(report.businesses[id].title)}</a>`
      ).join('')}</div></div>`;
    }).join('');
    const live = paperclip?.status?.online && Number.isInteger(paperclip.status.running_agents);
    return `<div class="action-overview">
      <div class="action-priority"><h3>Prioritas hari ini</h3><p>${safe(board.priority)}</p></div>
      <div class="action-groups">${groups}</div>
      <p class="action-snapshot">${live
        ? `Paperclip · ${safe(paperclip.recordedAt)} · ${paperclip.status.running_agents} agen sedang menjalankan tugas.`
        : `${safe(board.observed)} · ${safe(board.paperclip)}`}</p>
    </div>`;
  };

  window.renderFounderReview = (report, selected, snapshot, paperclip) => {
    const picks = selected ? [[selected, report.businesses[selected]]].filter(([, p]) => p) : Object.entries(report.businesses);
    const summary = report.board ? statusGroups(report, selected, paperclip) : !selected
      ? `<nav class="founder-jump" aria-label="Lini bisnis">${picks.map(([id, p]) => `<a href="#founder-title-${safe(id)}">${safe(p.title)}</a>`).join('')}</nav>` : '';
    return `<div class="founder-review"><header class="founder-lead"><span class="br-eyebrow">PT Connect Base Asia</span><h2>${report.board ? 'Papan Kerja' : 'Jalur menuju penjualan'}</h2><p>${report.board ? 'Hasil AI yang sudah ada, keadaan bisnis, dan satu langkah berikutnya per lini.' : safe(report.vision || report.intro)}</p></header>${summary}
      ${picks.map(([id, p]) => business(p, id, report.board?.lines[id], snapshot)).join('')}${ads(report)}
      ${report.board && report.vision ? `<details class="founder-ads"><summary>Arah bisnis ke depan</summary><p>${safe(report.vision)}</p></details>` : ''}
      <details class="founder-ads"><summary>Dasar perhitungan dan sumber</summary><p>${safe(report.targetNote)}</p><ul>${report.sources.map(src => `<li>${links(src.label, src.url)}</li>`).join('')}</ul><p>Posisi internal berasal dari metrik HQ, papan kantor, dan catatan Founder 6 Desember 2026.</p></details></div>`;
  };

  document.addEventListener('click', async event => {
    const lineButton = event.target.closest('[data-action-line]');
    if (lineButton) {
      const topButton = [...document.querySelectorAll('[data-br-id]')].find(b => b.dataset.brId === lineButton.dataset.actionLine);
      topButton?.click();
      [...document.querySelectorAll('[data-action-line]')].find(b => b.dataset.actionLine === lineButton.dataset.actionLine)?.focus();
      return;
    }
    const proofButton = event.target.closest('[data-action-proof]');
    if (proofButton?.dataset.actionProof === 'draft') {
      const details = proofButton.closest('.founder-business').querySelector('.founder-draft');
      details.open = true;
      details.querySelector('summary').focus();
      return;
    }
    if (proofButton?.dataset.actionProof === 'workbook') {
      document.querySelector('[data-founder-download] button, a.workbook')?.click();
      return;
    }
    const button = event.target.closest('[data-copy-founder]');
    if (!button) return;
    const draft = button.closest('.founder-draft');
    const field = draft.querySelector('textarea');
    const message = draft.querySelector('[data-copy-message]');
    try {
      await navigator.clipboard.writeText(field.value);
      message.textContent = 'Teks disalin.';
    } catch {
      field.focus();
      field.select();
      message.textContent = 'Teks dipilih. Gunakan menu Salin pada perangkat Anda.';
    }
  });
})();
