(() => {
  'use strict';

  const plans = [
    {
      id: 'izzistack', title: 'Izzistack', segment: 'Kasir gratis', window: 'Uji berikutnya', unit: 'pembayaran',
      promise: 'Toko memakai kasir gratis. Izzistack menerima donasi sukarela dan 1% dari pembayaran berhasil lewat Duitku.',
      steps: ['Toko memakai kasir gratis', 'Pelanggan memilih pembayaran lewat Duitku', 'Pembayaran berhasil', 'Catat bagian 1% dan pisahkan donasi'],
      checks: [['tenant_aktif', 'Toko aktif']],
      needs: ['Satu toko contoh dan lingkungan uji Duitku.', 'Catatan pembayaran berhasil dan catatan donasi.'],
      offer: 'Pembayaran Duitku Rp100.000 menghasilkan bagian Rp1.000 sebelum biaya. Penjualan tunai menghasilkan Rp0 bagi Izzistack.',
      next: ['AI menguji satu pembayaran contoh.', 'AI mencocokkan bagian 1%.', 'Pemilik memilih toko pertama setelah hasil uji tersedia.'],
      limit: 'Selesai ketika pembayaran uji dan bagian 1% bisa dicocokkan.',
    },
    {
      id: 'freelance', title: 'Freelance', segment: 'Jasa software dan AI', window: '3–10 hari', unit: 'paket jasa',
      promise: 'Jadikan portofolio dan artikel sebagai pintu masuk proyek.',
      steps: ['Artikel dan portofolio', 'Brief dan kualifikasi kebutuhan', 'Penawaran lingkup dan uang muka', 'Pengerjaan, serah terima, dan pelunasan'],
      checks: [['url_blog_di_sitemap', 'URL dalam sitemap'], ['situs_http', 'Kode HTTP situs']],
      needs: ['Formulir brief dan notifikasi yang berhasil sampai ke tim.', 'Satu paket jasa dengan harga, contoh hasil, batas revisi, dan waktu serah terima.', 'Penanggung jawab yang membalas setiap prospek dan mencatat tindak lanjut.'],
      offer: 'Jual paket audit atau prototipe berlingkup tetap. Tagih uang muka setelah lingkup disepakati, lalu tawarkan retainer bila ada kebutuhan berulang.',
      next: ['Hari 1–2 · Uji brief dan siapkan contoh proposal.', 'Hari 3–5 · Tawarkan paket pada prospek yang memenuhi kriteria.', 'Hari 6–10 · Tutup satu penawaran pilot dan catat jika uang muka masuk.'],
      limit: 'Estimasi mengasumsikan ada prospek yang bisa diajak bicara. Ukur brief valid, proposal terkirim, dan uang muka yang diterima.',
    },
    {
      id: 'kiddosia', title: 'Kiddosia', segment: 'Mainan edukasi', window: '5–14 hari', unit: 'paket mainan',
      promise: 'Hubungkan konten produk ke pesanan dan margin yang tercatat.',
      steps: ['Konten dan katalog', 'Tanya produk lewat WhatsApp', 'Konfirmasi stok, ongkir, dan pembayaran', 'Kirim, minta ulasan, dan tawarkan paket berikutnya'],
      checks: [['formulir_masuk_7_hari', 'Formulir masuk 7 hari'], ['formulir_masuk_total', 'Total formulir masuk']],
      needs: ['Pilih produk andalan. Cek stok, harga beli, ongkir, dan batas diskon.', 'Uji jalur katalog ke WhatsApp dan catat pesanan hingga barang dikirim.', 'Periksa klaim produk dan materi promosi anak sebelum digunakan.'],
      offer: 'Jual bundel menurut umur atau kebutuhan, misalnya paket aktivitas akhir pekan. Hitung margin setelah barang, kemasan, ongkir subsidi, dan biaya kanal.',
      next: ['Hari 1–3 · Pilih bundel dan hitung margin.', 'Hari 4–7 · Uji satu proses pesan sampai pengiriman.', 'Hari 8–14 · Terbitkan konten produk yang siap dan ukur pesanan yang dibayar.'],
      limit: 'Waktu bergantung pada stok dan kesiapan pemenuhan. Formulir masuk adalah sinyal minat, bukan jumlah pesanan dibayar.',
    },
    {
      id: 'bittybe', title: 'Bittybe', segment: 'Aplikasi sosial 18+', window: '10–21 hari', unit: 'pembelian premium',
      promise: 'Tingkatkan penggunaan yang aman sebelum memperluas penjualan premium.',
      steps: ['Akuisisi dan pendaftaran', 'Verifikasi profil dan keamanan', 'Pengguna mulai berinteraksi', 'Tawarkan fitur premium dan pantau perpanjangan'],
      checks: [['pengguna', 'Pengguna'], ['premium_aktif', 'Premium aktif'], ['topup_bulan_ini_idr', 'Top-up bulan ini', true]],
      needs: ['Peta titik gagal dari pendaftaran sampai interaksi pertama.', 'Moderasi, dukungan, dan manfaat premium yang bisa dijelaskan dengan singkat.', 'Alur beli, konfirmasi pembayaran, dan ketentuan pemulihan yang sudah diuji.'],
      offer: 'Uji satu manfaat premium yang mudah dipahami pada kelompok pengguna aktif. Pantau pembelian, pemakaian fitur, pengembalian dana, dan laporan moderasi.',
      next: ['Hari 1–4 · Identifikasi bagian onboarding yang paling banyak ditinggalkan.', 'Hari 5–10 · Uji manfaat premium dan pembayaran.', 'Hari 11–21 · Jalankan uji terbatas dan tinjau konversi serta moderasi.'],
      limit: 'Penjualan bergantung pada kesiapan pembayaran dan moderasi. Top-up berbeda dari laba bersih.',
    },
    {
      id: 'affiliate', title: 'Affiliate & Produk Digital', segment: 'Mitra dan produk unduhan', window: '7–21 hari', unit: 'unit produk digital',
      promise: 'Buktikan produk laku dan komisi bisa ditelusuri.',
      steps: ['Pilih produk dan siapkan halaman', 'Buat tautan mitra yang bisa diukur', 'Tuntaskan pembelian dan pengiriman file', 'Rekonsiliasi penjualan dan komisi'],
      checks: [],
      needs: ['Satu produk dengan contoh isi, lisensi, dan halaman beli.', 'Pembayaran serta pengiriman file yang sudah diuji.', 'Aturan atribusi, pengembalian dana, dan pencairan komisi.'],
      offer: 'Mulai dengan penjualan langsung satu produk digital. Buka akses untuk beberapa mitra setelah atribusi dan komisi lolos uji. Masukkan komisi dan biaya platform dalam biaya per unit.',
      next: ['Hari 1–4 · Pilih satu produk dan rancang penawaran.', 'Hari 5–10 · Uji pembelian dan pengiriman file.', 'Hari 11–21 · Undang mitra terbatas dan cocokkan transaksi.'],
      limit: 'Waktu dihitung setelah halaman beli dan metode pembayaran tersedia. Ukur klik, bayar, pengembalian, dan komisi yang tervalidasi.',
    },
    {
      id: 'youtube', title: 'YouTube & Media', segment: 'Lumen Fidei, klip, dan kanal sosial', window: '7–14 hari', unit: 'paket sponsor atau produk',
      promise: 'Uji format yang menarik penonton dan jalur tindak lanjutnya.',
      steps: ['Riset topik, sumber, dan hak pakai', 'Produksi episode serta klip', 'Tinjau dan tayangkan pada kanal', 'Ukur retensi, klik, dan tindak lanjut'],
      checks: [],
      needs: ['Akses kanal, inventaris aset dengan hak yang jelas, dan satu episode yang lolos QA.', 'Judul, thumbnail, deskripsi, serta tautan yang dapat diukur.', 'Analitik per kanal dan proses peninjauan sebelum tayang.'],
      offer: 'Uji rujukan ke produk yang relevan atau paket sponsor yang sesuai audiens. Nilai iklan setelah kelayakan kanal dan performa terbukti.',
      next: ['Hari 1–3 · Pilih satu seri dan cek kesiapan aset.', 'Hari 4–8 · Siapkan episode, klip, dan kemasan publikasi.', 'Hari 9–14 · Ukur hasil tayang jika sudah diizinkan dan pilih format berikutnya.'],
      limit: 'Ini estimasi uji konten setelah akses dan izin siap. Waktu menuju pendapatan iklan belum bisa dihitung dari data HQ.',
    },
    {
      id: 'kids_music', title: 'Kids Music Studio', segment: 'Lagu dan animasi anak', window: '7–14 hari', unit: 'paket lagu atau lisensi',
      promise: 'Uji lagu dan animasi lokal dari satu pilot hingga seri yang konsisten.',
      steps: ['Pilih bahasa, tema, dan lirik', 'Buat audio serta animasi', 'Tinjau durasi, sinkronisasi, dan hak aset', 'Siapkan distribusi dan ukur respons'],
      checks: [],
      needs: ['Pilih versi bahasa pertama dan catat hak pakai audio, suara, dan visual.', 'Persetujuan pemilik atas pilot dan identitas kanal.', 'Templat animasi, jadwal, dan pemeriksaan kualitas untuk setiap episode.'],
      offer: 'Uji bundel unduhan edukasi atau lisensi materi kepada pihak yang relevan setelah hak pakai jelas. Jalur iklan mengikuti hasil kanal dan kelayakan platform.',
      next: ['Hari 1–3 · Tinjau satu pilot dan catat revisi yang spesifik.', 'Hari 4–8 · Finalkan satu video dengan audio lokal.', 'Hari 9–14 · Siapkan paket seri dan data yang akan diukur setelah tayang.'],
      limit: 'Produksi uji menggunakan jalur lokal tanpa kredit Suno. Estimasi pendapatan menunggu data audiens dan hak penggunaan yang terverifikasi.',
    },
  ];

  const number = new Intl.NumberFormat('id-ID');
  const money = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
  const safe = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]);
  const hasNumber = value => typeof value === 'number' && Number.isFinite(value);
  const groupKey = (label) => String(label || '').toLowerCase().replace(/[ _-]+/g, ' ');
  const gateKeywords = {
    izzistack: ['izzistack', 'tenant', 'duitku'],
    bittybe: ['bittybe'],
    kiddosia: ['kiddosia'],
    freelance: ['freelance', 'brief intake'],
    affiliate: ['affiliate', 'produk digital'],
    youtube: ['lumen fidei', 'youtube', 'clipping'],
    kids_music: ['kids music', 'lagu anak', 'suno'],
  };
  const progress = (id, metrics) => {
    if (id === 'izzistack') return 'Lihat jumlah toko aktif. Total donasi dan nilai pembayaran lewat Duitku belum terukur terpisah.';
    if (id === 'freelance' && metrics.situs_http === 200) return 'Situs untuk akuisisi bisa dijangkau. Progres brief, proposal, dan uang muka belum dihitung di panel ini.';
    if (id === 'kiddosia' && metrics.formulir_masuk_total > 0) return 'Minat pelanggan sudah masuk lewat formulir. Konfirmasi pembayaran perlu dicek di catatan pesanan.';
    if (id === 'bittybe' && metrics.premium_aktif > 0) return 'Basis pengguna premium sudah tercatat. Cek nilai top-up dan retensi.';
    if (id === 'bittybe' && metrics.pengguna > 0) return 'Tahap pendaftaran sudah terukur. Periksa penggunaan dan pembelian premium.';
    return 'Tahap penjualan atau distribusi belum terverifikasi dari metrik yang tersedia.';
  };

  window.createBusinessReview = (root, apiFetch) => {
    let snapshot = null;
    let paperclip = null;
    let selected = 'freelance';
    let detailOpen = false;
    let founderReport = null;
    let accessGeneration = 0;
    const scenarios = new Map();
    const model = () => snapshot?.lini_cfg?.lini || {};
    const planStatus = id => ({ aktif: 'Aktif', persiapan: 'Persiapan', jeda: 'Dijeda' })[model()[id]?.status] || 'Status belum tersedia';
    const panels = (plan) => {
      const metrics = snapshot?.metrik?.[plan.id] || {};
      const checklist = plan.checks.map(([key, label, rupiah]) => `<div><dt>${safe(label)}</dt><dd>${hasNumber(metrics[key]) ? (rupiah ? money : number).format(metrics[key]) : 'Belum ada data'}</dd></div>`).join('');
      const queue = (Array.isArray(snapshot?.antrean_kerja) ? snapshot.antrean_kerja : []).filter(item => groupKey(item.business_unit).includes(plan.id.replaceAll('_', ' ')));
      const open = queue.filter(item => !item.done);
      const done = queue.filter(item => item.done);
      const gates = (Array.isArray(snapshot?.approval_gates) ? snapshot.approval_gates : []).filter(item =>
        gateKeywords[plan.id].some(keyword => groupKey(item.title).includes(keyword))
      );
      const list = values => values.map(value => `<li>${safe(value)}</li>`).join('');
      const scenario = scenarios.get(plan.id) || {};
      return `<article class="br-detail" aria-labelledby="br-title">
        <header class="br-detail-head"><div><p class="br-eyebrow">${safe(plan.segment)}</p><h3 id="br-title">${safe(plan.title)}</h3><p>${safe(plan.promise)}</p></div><span class="br-status">${safe(planStatus(plan.id))}</span></header>
        <div class="br-summary"><section><h4>Sudah sampai mana?</h4><p>${safe(progress(plan.id, metrics))}</p>${checklist ? `<dl class="br-metrics">${checklist}</dl>` : '<p>Data transaksi atau audiens untuk lini ini belum masuk dasbor HQ.</p>'}</section><section><h4>Estimasi uji berikutnya</h4><strong class="br-time">${safe(plan.window)}</strong><p>${safe(plan.limit)}</p></section></div>
        <section class="br-section"><h4>Alur dari awal sampai menghasilkan</h4><ol class="br-flow">${list(plan.steps)}</ol></section>
        <div class="br-columns"><section class="br-section"><h4>Apa yang perlu disiapkan?</h4><ul>${list(plan.needs)}</ul></section><section class="br-section"><h4>Cara menghasilkan uang</h4><p>${safe(plan.offer)}</p></section></div>
        <section class="br-section"><h4>Urutan kerja</h4><ol class="br-roadmap">${list(plan.next)}</ol></section>
        <section class="br-section"><h4>Antrean kantor</h4><p>${queue.length ? `${open.length} terbuka · ${done.length} ditandai selesai` : 'Belum ada tugas lini ini di antrean yang terbaca.'}</p>${gates.length ? `<details><summary>${gates.length} keputusan pemilik terkait</summary><ul>${list(gates.map(item => item.title))}</ul></details>` : ''}${open.length ? `<details><summary>Lihat tugas terbuka</summary><ul>${list(open.map(item => item.task))}</ul></details>` : ''}${done.length ? `<details><summary>Lihat pekerjaan yang ditandai selesai</summary><ul>${list(done.map(item => item.task))}</ul></details>` : ''}</section>
        <section class="br-sim"><h4>Simulasi pendapatan bulanan</h4>${plan.id === 'izzistack' ? `<p>Isi total pembayaran berhasil lewat Duitku dan donasi bulan ini.</p><div class="br-inputs"><label>Pembayaran Duitku (Rp)<input data-model="volume" type="number" min="0" step="1" value="${safe(scenario.volume ?? 100000)}"></label><label>Donasi diterima (Rp)<input data-model="donasi" type="number" min="0" step="1" value="${safe(scenario.donasi ?? 0)}"></label></div>` : `<p>Masukkan asumsi sendiri. Hasilnya perkiraan setelah biaya yang Anda masukkan.</p>
          <div class="br-inputs">
            <label>Target ${safe(plan.unit)}<input data-model="units" type="number" inputmode="numeric" min="0" step="1" value="${safe(scenario.units)}"></label>
            <label>Harga per unit (Rp)<input data-model="price" type="number" inputmode="numeric" min="0" step="1" value="${safe(scenario.price)}"></label>
            <label>Biaya per unit (Rp)<input data-model="variable" type="number" inputmode="numeric" min="0" step="1" value="${safe(scenario.variable)}"></label>
            <label>Biaya tetap bulanan (Rp)<input data-model="fixed" type="number" inputmode="numeric" min="0" step="1" value="${safe(scenario.fixed)}"></label>
          </div>`}<output data-result aria-live="polite"></output>
        </section>
      </article>`;
    };
    const updateScenario = () => {
      const fields = [...root.querySelectorAll('[data-model]')];
      if (!fields.length) return;
      const output = root.querySelector('[data-result]');
      scenarios.set(selected, Object.fromEntries(fields.map(field => [field.dataset.model, field.value])));
      if (fields.some(field => field.value === '' || !field.validity.valid || !hasNumber(field.valueAsNumber))) {
        output.textContent = 'Lengkapi angka. Gunakan 0 untuk biaya yang memang tidak ada.';
        return;
      }
      if (selected === 'izzistack') {
        const fee = fields[0].valueAsNumber * 0.01;
        output.textContent = `Bagian 1% ${money.format(fee)} + donasi ${money.format(fields[1].valueAsNumber)} = ${money.format(fee + fields[1].valueAsNumber)} sebelum biaya.`;
        return;
      }
      const [units, price, variable, fixed] = fields.map(field => field.valueAsNumber);
      const gross = units * price;
      const net = gross - units * variable - fixed;
      output.textContent = Number.isSafeInteger(gross) && Number.isSafeInteger(net)
        ? `Omzet ${money.format(gross)} · Hasil setelah biaya ${money.format(net)}`
        : 'Angka terlalu besar untuk simulasi.';
    };
    const refresh = () => {
      const plan = plans.find(item => item.id === selected);
      root.querySelector('[data-br-detail]').innerHTML = panels(plan);
      const founderPanel = root.querySelector('[data-founder-panel]');
      founderPanel.innerHTML = founderReport ? window.renderFounderReview(founderReport, detailOpen ? selected : null, snapshot, paperclip) : '';
      root.querySelector('[data-base-notes]').hidden = Boolean(founderReport) && !detailOpen;
      download.hidden = Boolean(founderReport) || !workbook;
      root.querySelectorAll('[data-br-id]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.brId === selected));
        button.querySelector('small').textContent = planStatus(button.dataset.brId);
      });
      const timestamp = snapshot?.timestamp;
      const date = timestamp && new Date(timestamp);
      root.querySelector('[data-br-date]').textContent = date && !Number.isNaN(date.getTime())
        ? `Data HQ · ${date.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`
        : 'Data operasional belum diterima dari HQ';
      executive.sync();
      updateScenario();
    };

    root.innerHTML = `<div class="br-hero"><div><p class="br-eyebrow">PT Connect Base Asia</p><h2>Peta Bisnis</h2><p>Lihat yang sudah berjalan, pekerjaan yang menghambat, dan langkah menuju penjualan.</p></div><span data-br-date></span></div>
      <nav class="br-picker" aria-label="Pilih lini bisnis">${plans.map(plan => `<button type="button" data-br-id="${plan.id}" aria-controls="br-lini"><strong>${safe(plan.title)}</strong><small></small></button>`).join('')}</nav>
      <section class="founder-access">
        <h3>Papan Kerja</h3>
        <p>Hasil AI, penanggung jawab, dan langkah berikutnya.</p>
        <div class="founder-actions"><button type="button" data-founder-open class="btn btn-secondary">Coba muat lagi</button></div>
        <p data-founder-message role="status"></p>
      </section>
      <div class="founder-download" data-founder-download hidden>
        <button type="button" class="btn btn-secondary">Unduh templat Excel</button>
        <span role="status"></span>
      </div>
      <div class="office-workflow" data-workflow hidden></div><div data-discussion hidden></div><div data-executive hidden></div><details data-strategy-view><summary>Strategi dan target per bisnis</summary><div data-founder-panel></div></details>
      <details data-base-notes open><summary>Metrik bisnis dan kalkulator omzet</summary><div id="br-lini" data-br-detail></div></details>`;
    const workflow = window.createOfficeWorkflow(root.querySelector('[data-workflow]'),apiFetch);
    const discussion = window.createTicketDiscussion(root, apiFetch);
    let product;
    const executive = window.createExecutiveDesk(root, apiFetch, () => ({
      line: detailOpen ? founderReport?.board?.lines[selected] : null,
      name: detailOpen ? founderReport?.businesses[selected]?.title : 'Grup',
      sector: detailOpen ? (selected === 'affiliate' ? 'digital' : selected) : 'grup',
      paused: snapshot?.stop_aktif
    }), () => refresh());
    const access = root.querySelector('.founder-access');
    const openButton = root.querySelector('[data-founder-open]');
    const message = root.querySelector('[data-founder-message]');
    const download = root.querySelector('[data-founder-download]');
    const downloadButton = download.querySelector('button');
    const downloadMessage = download.querySelector('[role="status"]');
    let workbook;
    let attempted = false;
    const clearFounder = () => {
      accessGeneration++;
      founderReport = null;
      workflow.reset();
      discussion.reset();
      product = null;
      executive.reset();
      detailOpen = false;
      paperclip = null;
      root.classList.remove('founder-work-mode');
      root.querySelector('[data-base-notes]').open = true;
      access.hidden = false;
      workbook = null;
      attempted = false;
      message.textContent = '';
      root.querySelector('[data-founder-panel]').replaceChildren();
      download.hidden = true;
      downloadMessage.textContent = '';
    };
    const readFounder = async (generation) => {
      const result = await apiFetch('/api/strategi/daily');
      if (generation !== accessGeneration) return;
      const report = result?.papan_kerja;
      if (!report) throw Error('Papan belum tersedia.');
      workbook = result.contoh_excel;
      if (!report.businesses || !Array.isArray(report.adsGuide) || !Array.isArray(report.sources)) throw Error('Format rekomendasi tidak lengkap.');
      founderReport = report;
      product = result.paket_jualan;
      discussion.show(result.paperclip_thread_protocol,report.board?.lines);
      executive.show();
      workflow.show(result.paperclip_workflow_protocol);
      access.hidden = true;
      root.classList.toggle('founder-work-mode', Boolean(report.board));
      download.hidden = !workbook;
      root.querySelector('[data-base-notes]').open = false;
      refresh();

    };
    const loadBoard = async () => {
      attempted = true;
      message.textContent = 'Memuat papan kerja...';
      const generation = accessGeneration;
      openButton.disabled = true;
      try { await readFounder(generation); }
      catch { if (generation === accessGeneration) message.textContent = 'Rekomendasi belum dapat dimuat dari HQ.'; }
      finally { openButton.disabled = false; }
    };
    openButton.addEventListener('click', loadBoard);
    downloadButton.addEventListener('click', async () => {
      const generation = accessGeneration;
      downloadButton.disabled = true;
      try {
        if (!workbook) throw Error('Templat belum tersedia.');
        const bytes = Uint8Array.from(atob(workbook), ch => ch.charCodeAt(0));
        const blob = new Blob([bytes], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = 'Paket-Catat-Jualan-Rapi-Contoh.xlsx';
        link.click();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        downloadMessage.textContent = 'Unduhan dimulai.';
      } catch {
        if (generation === accessGeneration) downloadMessage.textContent = 'Templat belum bisa diunduh dari HQ.';
      } finally { downloadButton.disabled = false; }
    });
    root.addEventListener('kantor-pilih-bisnis', event => {
      const id = event.detail;
      if (id && !plans.some(plan => plan.id === id)) return;
      const previous = selected;
      if (id) selected = id;
      detailOpen = Boolean(id);
      root.querySelector('[data-base-notes]').open = false;
      refresh();
      const focus = id ? root.querySelector('[data-founder-panel] .desk-back') : root.querySelector(`[data-action-line="${previous}"]`);
      focus?.focus({preventScroll:true});
      root.querySelector('[data-founder-panel]').scrollIntoView({block:'start'});
    });
    root.addEventListener('click', event => {
      if (event.target.closest('[data-download-product]') && product) {
        const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(product), ch => ch.charCodeAt(0))],{type:'application/zip'}));
        const link=document.createElement('a');link.href=url;link.download='Paket-Catat-Jualan-Rapi.zip';link.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);return;
      }
      const button = event.target.closest('[data-br-id]');
      if (!button || button.dataset.brId === selected) return;
      selected = button.dataset.brId;
      refresh();
    });
    root.addEventListener('input', event => {
      if (event.target.matches('[data-model]')) updateScenario();
    });
    refresh();

    let nextReportCheck = 0;
    const syncResults = async () => {
      if (!founderReport || Date.now() < nextReportCheck) return;
      nextReportCheck = Date.now() + 55000;
      const generation = accessGeneration;
      try {
        const result = await apiFetch('/api/strategi/daily');
        if (generation !== accessGeneration || !result?.papan_kerja?.board?.lines) return;
        for (const [id,line] of Object.entries(result.papan_kerja.board.lines)) {
          if (line.who === 'AI') founderReport.board.lines[id] = line;
        }
        if (!root.querySelector('[data-founder-panel] details[open], [data-founder-panel] :focus')) refresh();
      } catch { /* Keep the last confirmed result until the next poll. */ }
    };
    const update = data => {
      snapshot = data;
      if (founderReport) { executive.update(); void executive.poll(); void workflow.poll(); void discussion.poll(); void syncResults(); }
      if (data && !attempted) void loadBoard();
      if (!root.querySelector('input:focus, textarea:focus, [data-founder-panel] button:focus') && !root.querySelector('[data-br-detail] details[open], [data-founder-panel] details[open]')) refresh();
    };
    update.openControls = () => executive.open();
    update.clearFounder = clearFounder;
    update.setPaperclip = status => { discussion.agents(status);
      paperclip = { status, recordedAt: new Date().toLocaleTimeString('id-ID', { timeZone:'Asia/Jakarta', hour:'2-digit', minute:'2-digit' }) + ' WIB' };
      if (founderReport && !root.querySelector('[data-founder-panel] details[open], input:focus, textarea:focus, [data-founder-panel] button:focus')) refresh();
    };
    return update;
  };
})();
