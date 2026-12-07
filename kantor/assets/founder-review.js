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
    if (id === 'bittybe' && line.result?.state === 'done') return line.business;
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

  const completed = line => Boolean(line.done_receipt || line.result?.state === "done");

  const work = (p, index, line, snapshot) => `<div class="founder-quick action-sheet">
    <div class="action-now"><strong>Kondisi sekarang</strong><p>${safe(businessFact(index, line, snapshot))}</p></div>
    <section class="desk-advice"><h4>Saran Founder</h4><p>${safe(line.advice || p.move)}</p><h4>Target terdekat</h4><p>${safe(line.goal || line.proof)}</p></section>
    <div class="action-main">
      <section class="action-next">
        <div class="action-next-head"><h4>${completed(line) ? 'Langkah yang selesai' : 'Langkah berikutnya'}</h4><span class="action-who ${line.who === 'AI' ? 'action-who-ai' : ''}">${safe(line.who)}</span></div>
        <p>${safe(line.next)}</p>
        ${line.done_receipt ? `<strong>Selesai menurut pemilik · #${safe(line.done_receipt)}</strong>` : line.who !== 'AI' && line.task_ref ? '<button type="button" class="desk-back" data-owner-done>Tandai selesai</button>' : ''}
        ${line.result ? `<div class="task-evidence"><strong>${line.result.state === 'done' ? 'Selesai oleh AI' : 'Hasil sementara'}</strong><p>${safe(line.result.proof)}</p>
            ${line.result.file && index === 'affiliate' ? '<button class="desk-back" type="button" data-download-product>Unduh paket hasil AI</button>' : ''}</div>` : ''}
        ${line.ticket_status ? `<p><strong>Status tiket</strong> · ${safe(({in_progress:'AI sedang mengerjakan',todo:'Menunggu agen',blocked:'Terhambat',done:'Tiket ditutup',in_review:'Dalam tinjauan'})[line.ticket_status] || line.ticket_status)}</p>` : ''}
        ${line.eta ? `<p><strong>Perkiraan selesai</strong> · ${safe(line.eta)}</p>` : ''}
        ${line.ticket ? `<button class="desk-back" type="button" data-open-thread="${safe(line.ticket)}">Lihat percakapan ${safe(line.ticket_label)}</button>` : ''}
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
      <summary>Cara bisnis ini menghasilkan uang</summary>
      <div class="founder-body">
      ${line ? target(p) : ''}
      <div class="founder-evidence"><h4>Posisi dan hambatan</h4><p>${safe(p.evidence)}</p><p><strong>Yang menahan penjualan</strong> · ${safe(p.blocker)}</p></div>
      <div class="founder-two">
        <section><h4>Cara mendapatkan pembeli</h4><p>${safe(p.getting)}</p><p class="founder-assumption">${safe(p.target.condition)}</p></section>
        <section><h4>Jual di mana dan perlu iklan?</h4>${list(p.channels)}<p><strong>Iklan</strong> · ${safe(p.ads)}</p></section>
      </div>
      <div class="founder-two">
        <section><h4>Dikerjakan pemilik</h4>${list(p.owner, true)}</section>
        <section><h4>Rencana kerja AI</h4><ol>${p.team.map(([task, result]) => `<li>${safe(task)}<small>Hasil yang dicek · ${safe(result)}</small></li>`).join('')}</ol></section>
      </div>
      <p class="founder-risk"><strong>Tanda bahaya</strong> · ${safe(p.risk)} <strong>Keyakinan</strong> · ${safe(p.confidence)}</p>
      </div>
    </details>
  </section>`;

  const target = p => p.title === 'Izzistack' ? `<div class="founder-target"><span>Contoh bagian Izzistack</span><strong>Rp100.000</strong><p>1% dari Rp10 juta pembayaran berhasil lewat Duitku, sebelum biaya. Donasi dihitung terpisah.</p></div>` : `<div class="founder-target"><span>Target uji 30 hari</span><strong>${safe(rupiah.format(p.target.units * p.target.price))}</strong><p>${safe(p.target.units)} ${safe(p.target.unit)} × ${safe(rupiah.format(p.target.price))}</p></div>`;

  const overview = (report, paperclip) => {
    const board = report.board;
    const group = (who, title) => {
      const entries = Object.entries(board.lines).filter(([, line]) => who === 'selesai' ? completed(line) : line.who === who && !completed(line));
      if (!entries.length && who === 'selesai') return '';
      return `<section class="desk-group"><h3>${title}<small>${entries.length} bisnis</small></h3>
        ${entries.map(([id,line]) => `<button type="button" class="desk-row" data-action-line="${safe(id)}">
          <span><small>${safe(report.businesses[id].title)}</small><strong>${completed(line) ? '✓ Selesai · ' : line.ticket_status === 'in_progress' ? 'Dikerjakan · ' : line.result?.state === 'blocked' ? 'Terhambat · ' : ''}${safe(line.headline || line.next)}</strong></span><span aria-hidden="true">→</span>
        </button>`).join('')}</section>`;
    };
    const live = paperclip?.status?.online && Number.isInteger(paperclip.status.running_agents);
    return `<div class="founder-review desk">
      <header class="desk-head"><h2>Apa yang perlu dilakukan?</h2><p>${safe(board.priority)}</p></header>
      ${board.receipt_error ? '<p role="status">Riwayat konfirmasi belum bisa dibaca. Muat ulang untuk menandai tugas selesai.</p>' : ''}<div class="desk-columns">${group('Anda','Giliran Anda')}${group('AI','Antrean AI')}${group('selesai','Sudah selesai')}</div>
      <p class="action-snapshot">${live ? `Paperclip · ${safe(paperclip.recordedAt)} · ${paperclip.status.running_agents} agen sedang bekerja.` : `${safe(board.observed)} · ${safe(board.paperclip)}`}</p>
    </div>`;
  };

  window.renderFounderReview = (report, selected, snapshot, paperclip) => {
    if (report.board && !selected) return overview(report, paperclip);
    const p = report.businesses[selected] || Object.values(report.businesses)[0];
    const line = report.board?.lines[selected];
    return `<div class="founder-review desk-detail"><button type="button" class="desk-back" data-action-line="">← Semua bisnis</button>
      ${business(p, selected, line, snapshot)}
      <details class="founder-ads"><summary>Panduan iklan dan sumber</summary>${ads(report)}<p>${safe(report.targetNote)}</p><ul>${report.sources.map(src => `<li>${links(src.label,src.url)}</li>`).join('')}</ul></details></div>`;
  };

  document.addEventListener('click', async event => {
    const lineButton = event.target.closest('[data-action-line]');
    if (lineButton) {
      lineButton.dispatchEvent(new CustomEvent('kantor-pilih-bisnis', {bubbles:true, detail:lineButton.dataset.actionLine}));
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
