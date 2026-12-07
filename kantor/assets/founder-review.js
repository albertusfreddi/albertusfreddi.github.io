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

  const business = (p, index) => `<section class="founder-business" aria-labelledby="founder-title-${safe(index)}">
    <header class="founder-heading">
      <div><span class="br-eyebrow">${safe(p.decision)}</span><h3 id="founder-title-${safe(index)}">${safe(p.title)}</h3><p>${safe(p.move)}</p></div>
      <div class="founder-target"><span>Target uji 30 hari</span><strong>${safe(rupiah.format(p.target.units * p.target.price))}</strong><p>${safe(p.target.units)} ${safe(p.target.unit)} × ${safe(rupiah.format(p.target.price))}</p></div>
    </header>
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
  </section>`;

  window.renderFounderReview = (report, selected) => {
    const picks = selected ? [[selected, report.businesses[selected]]].filter(([, p]) => p) : Object.entries(report.businesses);
    const summary = !selected ? `<nav class="founder-jump" aria-label="Lini bisnis">${picks.map(([id, p]) => `<a href="#founder-title-${safe(id)}">${safe(p.title)}</a>`).join('')}</nav>` : '';
    return `<div class="founder-review"><header class="founder-lead"><span class="br-eyebrow">Rekomendasi Founder · ${safe(report.date)}</span><h2>Jalur menuju penjualan</h2><p>${safe(report.intro)}</p><small>${safe(report.targetNote)}</small></header>${summary}
      ${picks.map(([id, p]) => business(p, id)).join('')}${ads(report)}
      <details class="founder-ads"><summary>Rujukan kanal dan kebijakan</summary><ul>${report.sources.map(src => `<li>${links(src.label, src.url)}</li>`).join('')}</ul><p>Posisi internal berasal dari metrik HQ, papan kantor, dan catatan Founder 6 Desember 2026.</p></details></div>`;
  };
})();
