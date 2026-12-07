(() => {
  'use strict';

  const plans = [
    {
      id: 'izzistack', title: 'Izzistack', segment: 'SaaS untuk UMKM', window: '7–14 hari', unit: 'tenant berbayar',
      promise: 'Ubah pengguna demo menjadi pelanggan berlangganan.',
      steps: ['Pilih sektor dan cari pemilik usaha', 'Demo dengan transaksi contoh', 'Bantu penyiapan data dan transaksi pertama', 'Tagih langganan dan cek pemakaian'],
      checks: [['tenant_aktif', 'Tenant aktif'], ['faktur_lunas_bulan_ini', 'Faktur lunas bulan ini'], ['pendapatan_bulan_ini_idr', 'Pendapatan bulan ini', true]],
      needs: ['Satu sektor awal dan daftar calon pelanggan yang bisa dihubungi.', 'Demo yang mengikuti pekerjaan harian calon pelanggan serta jalur tagih yang sudah diuji.', 'Catatan alasan kenapa prospek maju, menunda, atau batal.'],
      offer: 'Langganan bulanan plus opsi jasa penyiapan dan pelatihan. Tawarkan paket yang sesuai skala usaha setelah demo.',
      next: ['Hari 1–2 · Pilih sektor dan siapkan satu naskah demo.', 'Hari 3–7 · Tawarkan demo dan bantu satu calon pelanggan mencoba alurnya.', 'Hari 8–14 · Follow-up penawaran, uji tagih, dan catat transaksi pertama.'],
      limit: 'Estimasi mulai setelah jalur tagih dan paket siap. Ukur demo yang menjadi pelanggan bayar, retensi, dan nilai langganan.',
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
    if (id === 'izzistack' && metrics.faktur_lunas_bulan_ini > 0) return 'Pembayaran telah tercatat bulan ini.';
    if (id === 'izzistack' && metrics.tenant_aktif > 0) return 'Tenant aktif sudah tercatat. Cek faktur lunas untuk mengukur penjualan bulan ini.';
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
        <section class="br-sim"><h4>Simulasi pendapatan bulanan</h4><p>Masukkan asumsi sendiri. Hasilnya perkiraan setelah biaya yang Anda masukkan.</p>
          <div class="br-inputs">
            <label>Target ${safe(plan.unit)}<input data-model="units" type="number" inputmode="numeric" min="0" step="1" value="${safe(scenario.units)}"></label>
            <label>Harga per unit (Rp)<input data-model="price" type="number" inputmode="numeric" min="0" step="1" value="${safe(scenario.price)}"></label>
            <label>Biaya per unit (Rp)<input data-model="variable" type="number" inputmode="numeric" min="0" step="1" value="${safe(scenario.variable)}"></label>
            <label>Biaya tetap bulanan (Rp)<input data-model="fixed" type="number" inputmode="numeric" min="0" step="1" value="${safe(scenario.fixed)}"></label>
          </div><output data-result aria-live="polite"></output>
        </section>
      </article>`;
    };
    const updateScenario = () => {
      const fields = [...root.querySelectorAll('[data-model]')];
      if (!fields.length) return;
      const output = root.querySelector('[data-result]');
      scenarios.set(selected, Object.fromEntries(fields.map(field => [field.dataset.model, field.value])));
      if (fields.some(field => field.value === '' || !field.validity.valid || !hasNumber(field.valueAsNumber))) {
        output.textContent = 'Isi empat angka. Gunakan 0 untuk biaya yang memang tidak ada.';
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
      founderPanel.innerHTML = founderReport ? window.renderFounderReview(founderReport, selected, snapshot, paperclip) : '';
      root.querySelectorAll('[data-br-id]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.brId === selected));
        button.querySelector('small').textContent = planStatus(button.dataset.brId);
      });
      const timestamp = snapshot?.timestamp;
      const date = timestamp && new Date(timestamp);
      root.querySelector('[data-br-date]').textContent = date && !Number.isNaN(date.getTime())
        ? `Data HQ · ${date.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`
        : 'Data operasional belum diterima dari HQ';
      updateScenario();
    };

    root.innerHTML = `<div class="br-hero"><div><p class="br-eyebrow">PT Connect Base Asia</p><h2>Peta Bisnis</h2><p>Lihat yang sudah berjalan, pekerjaan yang menghambat, dan langkah menuju penjualan.</p></div><span data-br-date></span></div>
      <nav class="br-picker" aria-label="Pilih lini bisnis">${plans.map(plan => `<button type="button" data-br-id="${plan.id}" aria-controls="br-lini"><strong>${safe(plan.title)}</strong><small></small></button>`).join('')}</nav>
      <section class="founder-access">
        <h3>Papan Kerja</h3>
        <p>Hasil AI, penanggung jawab, dan langkah berikutnya.</p>
        <div class="founder-actions"><button type="button" data-founder-open class="btn btn-secondary">Buka papan kerja</button></div>
        <form data-founder-form hidden>
          <label for="founder-otp">Kode Authenticator atau Telegram</label>
          <div class="founder-actions">
            <input id="founder-otp" class="input" required type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code">
            <button class="btn btn-primary" type="submit">Verifikasi</button>
            <button class="btn" type="button" data-founder-send>Kirim kode Telegram</button>
          </div>
        </form>
        <p data-founder-message role="status"></p>
      </section>
      <div class="founder-download" data-founder-download hidden>
        <button type="button" class="btn btn-secondary">Unduh templat Excel</button>
        <span role="status"></span>
      </div>
      <div data-founder-panel></div>
      <details data-base-notes open><summary>Metrik bisnis dan kalkulator omzet</summary><div id="br-lini" data-br-detail></div></details>`;
    const access = root.querySelector('.founder-access');
    const openButton = root.querySelector('[data-founder-open]');
    const codeForm = root.querySelector('[data-founder-form]');
    const message = root.querySelector('[data-founder-message]');
    const codeInput = codeForm.querySelector('input');
    const sendButton = codeForm.querySelector('[data-founder-send]');
    const download = root.querySelector('[data-founder-download]');
    const downloadButton = download.querySelector('button');
    const downloadMessage = download.querySelector('[role="status"]');
    const clearFounder = () => {
      accessGeneration++;
      founderReport = null;
      paperclip = null;
      root.classList.remove('founder-work-mode');
      root.querySelector('[data-base-notes]').open = true;
      access.hidden = false;
      codeForm.hidden = true;
      codeInput.value = '';
      message.textContent = '';
      root.querySelector('[data-founder-panel]').replaceChildren();
      download.hidden = true;
      downloadMessage.textContent = '';
    };
    const readFounder = async (generation) => {
      const result = await apiFetch('/api/dokumen/baca?akar=hq&path=panduan%2Ffounder-monetisasi-20261207.json');
      if (generation !== accessGeneration) return;
      if (result.brankas_terkunci) {
        codeForm.hidden = false;
        message.textContent = 'Verifikasi ulang untuk membuka data target dan rekomendasi internal.';
        codeInput.focus();
        return;
      }
      if (!result.ok || typeof result.isi !== 'string') {
        message.textContent = result.message || 'Dokumen Founder belum bisa ditampilkan.';
        return;
      }
      const report = JSON.parse(result.isi);
      if (!report.businesses || !Array.isArray(report.adsGuide) || !Array.isArray(report.sources)) throw Error('Format rekomendasi tidak lengkap.');
      founderReport = report;
      access.hidden = true;
      root.classList.toggle('founder-work-mode', Boolean(report.board));
      download.hidden = false;
      root.querySelector('[data-base-notes]').open = false;
      codeInput.value = '';
      refresh();
      if (report.board) root.querySelector('[data-founder-panel]').scrollIntoView({block:'start'});
    };
    openButton.addEventListener('click', async () => {
      const generation = accessGeneration;
      openButton.disabled = true;
      try { await readFounder(generation); }
      catch { if (generation === accessGeneration) message.textContent = 'Rekomendasi belum dapat dimuat dari HQ.'; }
      finally { openButton.disabled = false; }
    });
    sendButton.addEventListener('click', async () => {
      const generation = accessGeneration;
      sendButton.disabled = true;
      try {
        const response = await apiFetch('/api/brankas/minta_kode', {method:'POST', body:'{}'});
        if (generation === accessGeneration) message.textContent = response.message || 'Periksa Telegram atau gunakan Authenticator.';
      } catch {
        if (generation === accessGeneration) message.textContent = 'Kode Telegram belum dapat dikirim.';
      } finally { sendButton.disabled = false; }
    });
    codeForm.addEventListener('submit', async event => {
      event.preventDefault();
      const generation = accessGeneration;
      const verify = codeForm.querySelector('[type="submit"]');
      verify.disabled = true;
      try {
        const result = await apiFetch('/api/brankas/buka', {method:'POST', body:JSON.stringify({kode:codeInput.value})});
        codeInput.value = '';
        if (generation !== accessGeneration) return;
        if (result.ok) await readFounder(generation);
        else message.textContent = result.message || 'Kode verifikasi belum diterima.';
      } catch {
        if (generation === accessGeneration) message.textContent = 'Verifikasi rekomendasi belum berhasil.';
      } finally { verify.disabled = false; }
    });
    downloadButton.addEventListener('click', async () => {
      const generation = accessGeneration;
      downloadButton.disabled = true;
      try {
        const response = await apiFetch('/api/dokumen/unduh?akar=hq&path=panduan%2FPaket-Catat-Jualan-Rapi-Contoh.xlsx', {raw:true});
        if (generation !== accessGeneration) return;
        if (response.status === 403) {
          access.hidden = false;
          codeForm.hidden = false;
          message.textContent = 'Verifikasi ulang untuk mengunduh templat.';
          codeInput.focus();
          return;
        }
        if (!response.ok) throw Error('Templat belum tersedia.');
        const blob = await response.blob();
        if (generation !== accessGeneration) return;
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
    root.addEventListener('click', event => {
      const button = event.target.closest('[data-br-id]');
      if (!button || button.dataset.brId === selected) return;
      selected = button.dataset.brId;
      refresh();
    });
    root.addEventListener('input', event => {
      if (event.target.matches('[data-model]')) updateScenario();
    });
    refresh();

    const update = data => {
      snapshot = data;
      if (!root.querySelector('input:focus, textarea:focus') && !root.querySelector('[data-br-detail] details[open], [data-founder-panel] details[open]')) refresh();
    };
    update.clearFounder = clearFounder;
    update.setPaperclip = status => {
      paperclip = { status, recordedAt: new Date().toLocaleTimeString('id-ID', { timeZone:'Asia/Jakarta', hour:'2-digit', minute:'2-digit' }) + ' WIB' };
      if (founderReport && !root.querySelector('[data-founder-panel] details[open], input:focus, textarea:focus')) refresh();
    };
    return update;
  };
})();
