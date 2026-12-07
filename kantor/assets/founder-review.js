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

  const quick = (p, index) => `<div class="founder-quick">
    <p class="founder-now">${safe(p.quick.now)}</p>
    <section class="founder-how"><h4>Caranya</h4>${list(p.quick.how, true)}</section>
    <div class="founder-two">
      <section><h4>Bagian Anda</h4><p>${safe(p.quick.owner)}</p></section>
      <section class="founder-made"><h4>Sudah saya kerjakan</h4><p>${safe(p.quick.done)}</p></section>
    </div>
    <details class="founder-draft">
      <summary>${safe(p.quick.draftLabel)}</summary>
      <label class="founder-draft-label" for="founder-draft-${safe(index)}">Teks siap disalin</label>
      <textarea id="founder-draft-${safe(index)}" readonly rows="6">${safe(p.quick.draft)}</textarea>
      <div class="founder-actions"><button class="founder-copy" type="button" data-copy-founder>Salin teks</button><span role="status" data-copy-message></span></div>
    </details>
  </div>`;

  const business = (p, index) => `<section class="founder-business" aria-labelledby="founder-title-${safe(index)}">
    <header class="founder-heading">
      <div><span class="br-eyebrow">${safe(p.title)}</span><h3 id="founder-title-${safe(index)}">${safe(p.quick?.idea || p.title)}</h3><p>${safe(p.move)}</p></div>
      <div class="founder-target"><span>Target uji 30 hari</span><strong>${safe(rupiah.format(p.target.units * p.target.price))}</strong><p>${safe(p.target.units)} ${safe(p.target.unit)} × ${safe(rupiah.format(p.target.price))}</p></div>
    </header>
    ${p.quick ? quick(p, index) : ''}
    <details class="founder-details" ${p.quick ? '' : 'open'}>
      <summary>Rincian target, jual di mana, dan kapan mulai iklan</summary>
      <div class="founder-body">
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

  window.renderFounderReview = (report, selected) => {
    const picks = selected ? [[selected, report.businesses[selected]]].filter(([, p]) => p) : Object.entries(report.businesses);
    const summary = !selected ? `<nav class="founder-jump" aria-label="Lini bisnis">${picks.map(([id, p]) => `<a href="#founder-title-${safe(id)}">${safe(p.title)}</a>`).join('')}</nav>` : '';
    return `<div class="founder-review"><header class="founder-lead"><span class="br-eyebrow">Rekomendasi Founder · ${safe(report.date)}</span><h2>Jalur menuju penjualan</h2><p>${safe(report.vision || report.intro)}</p>${report.first ? `<p class="founder-first"><strong>Mulai hari ini</strong> · ${safe(report.first)}</p>` : ''}</header>${summary}
      ${picks.map(([id, p]) => business(p, id)).join('')}${ads(report)}
      <details class="founder-ads"><summary>Dasar perhitungan dan sumber</summary><p>${safe(report.targetNote)}</p><ul>${report.sources.map(src => `<li>${links(src.label, src.url)}</li>`).join('')}</ul><p>Posisi internal berasal dari metrik HQ, papan kantor, dan catatan Founder 6 Desember 2026.</p></details></div>`;
  };

  document.addEventListener('click', async event => {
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
