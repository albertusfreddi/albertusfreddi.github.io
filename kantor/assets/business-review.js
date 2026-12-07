(() => {
  'use strict';

  const METAGPT_STAGES = [
    { id: 1, name: '1. PM & Riset', desc: 'Riset pasar, hambatan & prioritas' },
    { id: 2, name: '2. Arsitektur & SOP', desc: 'Rancangan sistem, aturan & alur uang' },
    { id: 3, name: '3. Eksekusi Agen', desc: 'Kode, konten & aset dikerjakan AI' },
    { id: 4, name: '4. Uji Kualitas', desc: 'Tes otomatis, audit & tinjauan' },
    { id: 5, name: '5. Rilis & Jualan', desc: 'Tayang publik, akuisisi & transaksi' },
  ];

  const plans = [
    {
      id: 'izzistack', sector: 'izzistack', title: 'Izzistack', ceo: 'IZZI-CEO', teamCount: 8,
      segment: 'SaaS Kasir & ERP UMKM', window: 'Uji berikutnya', unit: 'pembayaran', stage: 4,
      targetText: 'Aktifkan pembayaran sandbox Duitku dan validasi pencatatan bagian 1% pada toko aktif.',
      promise: 'Toko memakai kasir gratis. Izzistack menerima donasi sukarela dan 1% dari pembayaran berhasil lewat Duitku.',
      steps: ['Toko memakai kasir gratis', 'Pelanggan membayar lewat Duitku', 'Pembayaran berhasil', 'Catat bagian 1% dan pisahkan donasi'],
      checks: [['tenant_aktif', 'Toko aktif'], ['tenant', 'Total toko terdaftar'], ['pengguna', 'Pengguna'], ['faktur_terbuka', 'Faktur terbuka']],
      readiness: [
        { label: 'Produk & Server', status: 'ok', note: 'Live · 2.145 tes lulus' },
        { label: 'Pembayaran Duitku', status: 'warn', note: 'Kurang kunci Sandbox di brankas' },
        { label: 'Toko & Demo', status: 'ok', note: '9 toko aktif · 5 sel demo 200 OK' },
        { label: 'Backup Database', status: 'warn', note: 'Kurang role read-only PostgreSQL' },
      ],
      missingOwner: [
        'Isi kredensial Sandbox Duitku di brankas HQ agar tim AI bisa menguji transaksi QRIS/VA pertama.',
        'Jalankan skrip pembuatan role read-only PostgreSQL (izzistack_backup) agar backup harian berjalan otomatis lagi.',
        'Opsional: colok USB cadangan untuk memasang kunci cadangan luar PC.',
      ],
      aiHandles: [
        'Menghubungkan UI kasir dengan Duitku dan menguji pencatatan otomatis 1% begitu kunci Sandbox diisi.',
        'Memantau kesehatan produksi & 5 sel demo (cafe, kantor, hotel, dll.) secara berkala.',
      ],
      needs: ['Kredensial sandbox Duitku di brankas HQ untuk uji pembayaran.', 'Role backup database read-only agar cadangan harian berjalan lancar.'],
      offer: 'Pembayaran Duitku Rp100.000 menghasilkan bagian Rp1.000 sebelum biaya. Penjualan tunai Rp0 bagi Izzistack.',
      next: ['Isi kunci sandbox Duitku agar tim AI langsung menguji 1 transaksi contoh.', 'Cocokkan pencatatan bagian 1% secara otomatis.', 'Aktifkan pada toko pertama setelah hasil uji bersih.'],
      limit: 'Selesai ketika pembayaran uji dan bagian 1% bisa dicocokkan tanpa galat.',
    },
    {
      id: 'bittybe', sector: 'bittybe', title: 'Bittybe', ceo: 'BTB-CEO', teamCount: 7,
      segment: 'Aplikasi Sosial 18+', window: '10–21 hari', unit: 'pembelian premium', stage: 4,
      targetText: 'Selesaikan registrasi merchant Duitku & proteksi akun agar pengguna aktif bisa transaksi premium dengan aman.',
      promise: 'Tingkatkan interaksi yang aman terlebih dahulu sebelum memperluas penjualan fitur premium.',
      steps: ['Akuisisi dan pendaftaran', 'Verifikasi profil & keamanan', 'Pengguna mulai berinteraksi', 'Tawarkan fitur premium & pantau perpanjangan'],
      checks: [['pengguna', 'Pengguna'], ['premium_aktif', 'Premium aktif'], ['topup_bulan_ini_idr', 'Top-up bulan ini', true], ['laporan_moderasi_terbuka', 'Laporan moderasi']],
      readiness: [
        { label: 'Aplikasi Live', status: 'ok', note: 'bittybe.com 200 OK · 33 pengguna' },
        { label: 'Pembayaran Premium', status: 'fail', note: 'Menunggu KYC merchant Duitku PT' },
        { label: 'Distribusi Sosmed', status: 'ok', note: 'IG/Threads sudah tersambung' },
        { label: 'Keamanan Akun', status: 'warn', note: 'Proteksi sandi bocor belum dicentang' },
      ],
      missingOwner: [
        'Selesaikan pendaftaran merchant badan usaha Duitku atas nama PT Connect Base Asia.',
        'Centang "Leaked password protection" di dashboard Supabase Bittybe (2 menit).',
        'Lengkapi akses Customer.io jika ingin pengingat email otomatis ke pengguna aktif.',
      ],
      aiHandles: [
        'Memantau uptime bittybe.com, halaman ketentuan pembelian, dan moderasi harian.',
        'Menyiapkan integrasi top-up premium otomatis begitu merchant Duitku aktif.',
      ],
      needs: ['Registrasi merchant Duitku atas nama PT Connect Base Asia.', 'Aktifkan proteksi sandi bocor di dashboard Supabase Bittybe.', 'Lengkapi akses Customer.io untuk pengingat email otomatis.'],
      offer: 'Uji satu manfaat premium yang mudah dipahami pada pengguna aktif. Pantau konversi, pengembalian dana, dan moderasi.',
      next: ['Aktifkan proteksi sandi bocor di Supabase (2 menit).', 'Hubungkan pembayaran Duitku setelah KYC merchant PT selesai.', 'Jalankan uji terbatas dan ukur pembelian premium.'],
      limit: 'Penjualan bergantung pada kesiapan pembayaran dan moderasi. Top-up berbeda dari laba bersih.',
    },
    {
      id: 'kiddosia', sector: 'kiddosia', title: 'Kiddosia', ceo: 'KID-CEO', teamCount: 6,
      segment: 'Mainan Edukasi D2C', window: '5–14 hari', unit: 'paket mainan', stage: 3,
      targetText: 'Lengkapi harga & stok jualan manual lalu jalankan gelombang pertama konten Instagram → WhatsApp.',
      promise: 'Hubungkan konten mainan edukasi ke pesanan WhatsApp dan margin yang tercatat rapi.',
      steps: ['Konten & katalog', 'Tanya produk lewat WhatsApp', 'Konfirmasi stok, ongkir & bayar', 'Kirim, minta ulasan & tawarkan bundel baru'],
      checks: [['formulir_masuk_7_hari', 'Formulir 7 hari'], ['formulir_masuk_total', 'Total formulir'], ['situs_http', 'Status situs']],
      readiness: [
        { label: 'Etalase Web', status: 'ok', note: 'kiddosia.netlify.app 200 OK' },
        { label: 'Harga & Stok', status: 'warn', note: 'Lembar kerja jualan manual kosong' },
        { label: '48 Konten Batch 2', status: 'warn', note: 'Menunggu ACC visual & sambung IG' },
        { label: 'Legal & Token', status: 'warn', note: 'Izin patch legal & cek token Netlify' },
      ],
      missingOwner: [
        'Isi harga jual, stok nyata, dan nomor WhatsApp aktif di lembar kerja jualan manual Kiddosia.',
        'Setujui 48 materi visual Batch 2 dan sambungkan akun Instagram/Threads @kiddosia.id ke penjadwal.',
        'Beri izin deploy patch legal serta cek/cabut token Netlify lama di dashboard Netlify.',
      ],
      aiHandles: [
        'Menjadwalkan gelombang 1 (24 konten IG) otomatis setelah visual & harga Anda setujui.',
        'Memantau formulir minat masuk dan ketersediaan halaman produk.',
      ],
      needs: ['Isi harga jual, stok, dan nomor WhatsApp pada lembar kerja jualan manual.', 'Tinjau dan setujui materi visual 48 konten Batch 2 sebelum dijadwalkan.'],
      offer: 'Jual bundel mainan menurut umur anak (misalnya paket aktivitas akhir pekan). Hitung margin bersih setelah barang, kemasan, dan ongkir.',
      next: ['Pilih 3 bundel utama dan pastikan harga + stoknya.', 'Setujui materi visual dan sambungkan akun Instagram ke penjadwal.', 'Uji 1 alur pesan dari konten → WhatsApp → pengiriman.'],
      limit: 'Formulir masuk adalah sinyal minat, bukan jumlah pesanan yang sudah dibayar.',
    },
    {
      id: 'freelance', sector: 'freelance', title: 'Freelance & AI', ceo: 'FRL-CEO', teamCount: 5,
      segment: 'Jasa Software & AI', window: '3–10 hari', unit: 'paket jasa', stage: 5,
      targetText: 'Aktifkan notifikasi brief klien ke Telegram dan tutup 1 proyek audit / prototipe AI dengan uang muka.',
      promise: 'Jadikan portofolio dan 72 artikel blog sebagai pintu masuk proyek jasa software & AI.',
      steps: ['Artikel & portofolio', 'Brief & kualifikasi kebutuhan', 'Penawaran lingkup & uang muka', 'Pengerjaan, serah terima & pelunasan'],
      checks: [['url_blog_di_sitemap', 'Artikel di sitemap'], ['situs_http', 'Status situs']],
      readiness: [
        { label: 'Web & 72 Artikel SEO', status: 'ok', note: 'Live HTTP 200 di GitHub Pages' },
        { label: 'Notifikasi Klien', status: 'warn', note: 'Kurang 4 secret Cloudflare Worker' },
        { label: 'Paket & Proposal', status: 'ok', note: 'Siap tawarkan audit/prototipe' },
        { label: 'Pembayaran DP', status: 'ok', note: 'Transfer rekening PT siap' },
      ],
      missingOwner: [
        'Pasang 4 secret pada Cloudflare Worker brief-intake agar pesan calon klien langsung masuk Telegram Anda.',
        'Tentukan 1–3 prospek pilot untuk dikirimi penawaran paket audit/prototipe AI.',
      ],
      aiHandles: [
        'Menulis artikel SEO baru, menyiapkan draf proposal & SOW proyek.',
        'Memantau status situs portofolio dan sitemap secara otomatis.',
      ],
      needs: ['Pasang 4 kredensial Worker brief-intake agar pesan calon klien langsung masuk Telegram Anda.', 'Siapkan 1 paket jasa berlingkup tetap (audit / prototipe) beserta batas revisi.'],
      offer: 'Jual paket audit atau prototipe berlingkup tetap dengan uang muka di awal, lalu tawarkan retainer bulanan.',
      next: ['Aktifkan notifikasi Telegram untuk form brief klien.', 'Kirim penawaran paket pilot kepada prospek yang cocok.', 'Catat brief valid, proposal terkirim, dan uang muka masuk.'],
      limit: 'Ukur jumlah brief valid, proposal terkirim, dan uang muka yang benar-benar diterima.',
    },
    {
      id: 'affiliate', sector: 'affiliate', title: 'Affiliate & Digital', ceo: 'AFF-CEO', teamCount: 5,
      segment: 'Produk Digital & Mitra', window: '7–21 hari', unit: 'unit produk digital', stage: 2,
      targetText: 'Uji pembelian & pengiriman otomatis 1 produk digital sebelum membuka akses mitra afiliasi.',
      promise: 'Buktikan 1 produk digital laku terjual dan komisi mitra bisa dilacak otomatis.',
      steps: ['Pilih produk & halaman beli', 'Buat tautan mitra terukur', 'Pembayaran & pengiriman file', 'Rekonsiliasi penjualan & komisi'],
      checks: [],
      readiness: [
        { label: 'Produk Digital', status: 'ok', note: 'Paket Catat Jualan Rapi siap uji' },
        { label: 'Halaman Bayar', status: 'fail', note: 'Alur bayar & kirim file belum diuji' },
        { label: 'Status Lini', status: 'warn', note: 'Masih Persiapan (tunggu izin rilis)' },
        { label: 'Aturan Komisi', status: 'ok', note: 'Skema atribusi & mitra sudah dirancang' },
      ],
      missingOwner: [
        'Tinjau isi paket produk digital (ZIP/Excel) hasil AI di bagian Analisa Founder.',
        'Beri izin membuka status lini dari Persiapan menjadi Aktif setelah halaman bayar siap.',
      ],
      aiHandles: [
        'Menyempurnakan aset produk digital, halaman penawaran, dan SOP pelacakan komisi mitra.',
      ],
      needs: ['Status lini masih Persiapan (hanya kerja internal sampai Anda izinkan rilis).', 'Uji alur bayar dan kirim file otomatis + aturan komisi mitra.'],
      offer: 'Mulai dengan menjual langsung 1 paket produk digital (mis. Paket Catat Jualan Rapi), lalu buka mitra terbatas setelah pencatatan komisi lulus uji.',
      next: ['Tinjau isi paket produk digital hasil AI.', 'Uji transaksi dan pengiriman file otomatis.', 'Undang 3–5 mitra awal setelah alur bayar siap.'],
      limit: 'Waktu dihitung setelah halaman beli dan metode pembayaran aktif.',
    },
    {
      id: 'youtube', sector: 'youtube', title: 'YouTube & Media', ceo: 'YT-CEO', teamCount: 8,
      segment: 'Lumen Fidei & 5 Akun Sosmed', window: '7–14 hari', unit: 'episode / sponsor', stage: 4,
      targetText: 'Selesaikan koneksi OAuth kanal YouTube Lumen Fidei dan beri izin unggah perdana Episode S1E01.',
      promise: 'Bangun kanal YouTube Katolik Lumen Fidei (32 episode) beserta 5 akun sosmed lokal gratis.',
      steps: ['Riset topik & naskah', 'Produksi video lokal gratis', 'Tinjau pemilik sebelum tayang', 'Unggah & ukur retensi penonton'],
      checks: [],
      readiness: [
        { label: 'Produksi Episode', status: 'ok', note: 'Pilot S1E01 final · 32 ep terstruktur' },
        { label: 'OAuth YouTube', status: 'fail', note: '0 token OAuth Google Cloud terpasang' },
        { label: 'Izin Tayang Perdana', status: 'warn', note: 'Tunggu ACC S1E01 & nasib The Lost Ledger' },
        { label: 'Biaya Produksi AI', status: 'ok', note: 'Rp0 (100% perkakas lokal gratis)' },
      ],
      missingOwner: [
        'Verifikasi nomor HP kanal YouTube Lumen Fidei & jalankan login OAuth Google Cloud (auth.mjs).',
        'Putuskan nasib arsip lama The Lost Ledger dan beri ACC unggah perdana S1E01 (mode private dulu).',
      ],
      aiHandles: [
        'Menyiapkan naskah, karakter 3D konsisten, render lokal, dan jadwal 5 akun sosmed.',
      ],
      needs: ['Siapkan akun Google + OAuth YouTube untuk Lumen Fidei.', 'Putuskan nasib arsip lama The Lost Ledger & ACC video perdana S1E01.'],
      offer: 'Tumbuhkan audiens organik dengan 100% alat produksi lokal gratis (Zero Paid API), lalu monetisasi lewat rujukan produk relevan, sponsor, dan AdSense.',
      next: ['Tinjau draf perdana Lumen Fidei S1E01 di tab Media & Konten.', 'Pasang koneksi OAuth kanal YouTube terpilih.', 'Terbitkan secara private untuk cek akhir lalu jadwalkan tayang.'],
      limit: 'Semua produksi memakai jalur lokal gratis tanpa biaya langganan AI.',
    },
    {
      id: 'kids_music', sector: 'kids_music', title: 'Kids Music Studio', ceo: 'CBA-CEO', teamCount: 4,
      segment: 'Lagu & Animasi Anak (ID + EN)', window: '7–14 hari', unit: 'episode lagu', stage: 3,
      targetText: 'Tinjau pratinjau visual Roblox 3D dengan lirik pendek & sinkronisasi frame sebelum membuka generate lagu Suno.',
      promise: 'Bangun seri lagu & animasi anak Roblox 3D (16:9 & Shorts 9:16) dalam Bahasa Indonesia & Inggris.',
      steps: ['Tema & lirik pendek berulang', 'Visual Roblox 3D & pratinjau lokal', 'Persetujuan Pemilik & audio Suno', 'Sinkronisasi frame & publikasi'],
      checks: [],
      readiness: [
        { label: 'Visual Roblox 3D', status: 'warn', note: 'Revisi lirik pendek & sync frame (PTC-17)' },
        { label: 'Audio Suno.ai', status: 'warn', note: 'Kredit dikunci sampai ACC visual Anda' },
        { label: 'Suno OAuth Vault', status: 'ok', note: 'Vault anti-hilang sudah terpasang' },
        { label: 'Status Lini', status: 'warn', note: 'Persiapan (@BloxTunesID & @BloxTunesKids)' },
      ],
      missingOwner: [
        'Tinjau hasil perbaikan lirik pendek & sinkronisasi frame dari CBA-CEO (tiket PTC-17).',
        'Beri izin buka kunci generate lagu Suno setelah pratinjau visual lokal 1:1 cocok dengan tema lagu.',
      ],
      aiHandles: [
        'Mengerjakan PTC-17 (lirik pendek berulang + sinkronisasi frame-by-frame) dan pratinjau MP4 lokal gratis.',
      ],
      needs: ['Status lini Persiapan — kredit Suno dikunci ketat sampai Anda menyetujui visual pratinjau 1:1.', 'Tiket PTC-17 sedang dijalankan CBA-CEO untuk penyempurnaan lirik & sinkronisasi frame.'],
      offer: 'Seri kanal anak jangka panjang (Regular + Shorts) + potensi bundel edukasi setelah hak pakai dan performa kanal terbukti.',
      next: ['Tinjau hasil perbaikan lirik & sinkronisasi frame dari CBA-CEO (PTC-17).', 'Setujui pratinjau visual lokal sebelum membuka izin generate Suno.', 'Susun jadwal seri perdana ID + EN.'],
      limit: 'Dilarang memakai kredit Suno sebelum pratinjau visual lokal disetujui Pemilik.',
    },
    {
      id: 'clipping', sector: 'clipping', title: 'ClipForge & Clipping', ceo: 'CLIP-CEO', teamCount: 4,
      segment: 'AI Viral Clipping & Produk Desktop/B2B', window: '1–3 hari', unit: 'klip / 1K views', stage: 5,
      targetText: 'Jalankan 3 klip/hari sinkron (TikTok + YouTube Shorts) dengan Viral Hook Front-Edit di @ViralPodcastClipsFOMO dan submit link sejak 0 views.',
      promise: 'Mesin cashflow AI Viral Clipping (ContentRewards/Whop) + roadmap produk komersial ClipForge AI Desktop & Agency-in-a-Box B2B.',
      steps: ['Auto Campaign Hunter & Compliance Audit', 'Whisper + Viral Hook Front-Edit 2–3 dtk', 'Render 9:16 Hormozi + QC Frame', 'Auto-Post Buffer 3/hari & Submit 0 Views'],
      checks: [],
      readiness: [
        { label: 'Mesin ClipForge Windows', status: 'ok', note: 'Aktif di D:\\CBA\\clipforge-ai · 8 klip siap' },
        { label: 'Viral Hook Front-Edit', status: 'ok', note: 'Cold-Open + Hook Card + Whoosh SFX lulus uji' },
        { label: 'Auto-Post Buffer Live', status: 'warn', note: 'Kurang BUFFER_API_KEY di .env lokal' },
        { label: 'Submit & Compliance', status: 'warn', note: 'Wajib submit 0 views & logo campaign tertentu' },
      ],
      missingOwner: [
        'Isi BUFFER_API_KEY di D:\\CBA\\clipforge-ai\\.env agar auto-upload & jadwal 3 klip/hari ke TikTok + YouTube Shorts jalan live.',
        'Simpan file logo resmi brand campaign (mis. Aspire) di folder branding jika mengikuti campaign yang mewajibkan logo.',
        'Tempel brief/URL campaign Whop baru ke Campaign Hunter (atau UI :8765) jika halaman Whop meminta login browser.',
        'Submit link TikTok & YouTube Shorts ke ContentRewards/Whop segera setelah tayang (0 views) & patuhi larangan self-comment (HardScope).',
      ],
      aiHandles: [
        'Auto-ranking campaign (MVR rendah, budget >$2.000) + audit compliance kata terlarang otomatis.',
        'Transkripsi offline faster-whisper, cari hook faktual paling viral, edit depan 2–3 detik (Cold-Open Flash / Kinetic Zoom + Hook Card + SFX), render 1080×1920 Hormozi, ekstraksi QC frame, & buat caption unik TikTok vs YouTube Shorts.',
      ],
      needs: ['BUFFER_API_KEY di .env lokal untuk publish otomatis ke Buffer.', 'Submit link manual di ContentRewards/Whop begitu tayang agar views terhitung sejak 0.'],
      offer: 'Fase 1: Cashflow ContentRewards/Whop ($1–$3 per 1K views, 3 klip/hari sinkron). Fase 2: Jual lisensi ClipForge AI Desktop (Rp299rb–799rb / $29–$79). Fase 3: Jasa clipping B2B bulanan.',
      next: ['Isi BUFFER_API_KEY di D:\\CBA\\clipforge-ai\\.env.', 'Jalankan `python -m backend.autopilot run --source <URL> --campaign hardscope_ep6 --clips 3 --publish`.', 'Submit link hasil tayang ke ContentRewards sejak 0 views.'],
      limit: 'Batas aman 3 klip/hari sinkron (TikTok + YouTube Shorts). Satu pelanggaran aturan campaign (mis. self-comment) berisiko ban permanen.',
    },
    {
      id: 'grup', sector: 'grup', title: 'Holding & Keamanan', ceo: 'CBA-CEO', teamCount: 2,
      segment: 'PT Connect Base Asia (Induk)', window: 'Berkelanjutan', unit: 'keputusan', stage: 4,
      targetText: 'Tuntaskan pendaftaran merchant Duitku PT, data buku besar, dan kebijakan keamanan Zero-Trust.',
      promise: 'Menjaga keuangan holding, kepatuhan hukum, dan keamanan seluruh 45 agen AI PT Connect Base Asia.',
      steps: ['Audit keuangan & hukum PT', 'Pengamanan akses Zero-Trust', 'Koordinasi 6 CEO & 45 agen', 'Laporan eksekutif jujur ke Founder'],
      checks: [],
      readiness: [
        { label: 'Backup HQ Google Drive', status: 'ok', note: 'Aktif harian 03:45 (14 file .bak sinkron)' },
        { label: 'Merchant Duitku PT', status: 'fail', note: 'Menunggu KYC badan usaha oleh Direktur' },
        { label: 'Buku Besar Keuangan', status: 'warn', note: 'Mutasi rekening koran PT belum dimasukkan' },
        { label: 'Keamanan Zero-Trust', status: 'warn', note: 'Izin pasang hook & OTP endpoint menunggu ACC' },
      ],
      missingOwner: [
        'Daftar akun merchant badan usaha Duitku atas nama PT Connect Base Asia (membuka monetisasi Izzistack & Bittybe sekaligus!).',
        'Sediakan mutasi rekening koran PT & saldo awal agar konsolidasi buku besar bisa dijalankan.',
        'Putuskan izin pemasangan hook Zero-Trust & OTP ulang pada endpoint dasbor.',
      ],
      aiHandles: [
        'Menjaga biaya API AI tetap Rp0 (100% perkakas lokal), backup harian Google Drive, dan audit keamanan berkala.',
      ],
      needs: ['Daftar akun merchant Duitku badan usaha atas nama PT Connect Base Asia.', 'Mutasi rekening koran PT untuk konsolidasi buku besar.', 'Keputusan kebijakan keamanan sistem & akses agen.'],
      offer: 'Infrastruktur bersama (pembayaran, keamanan, dan 45 agen AI gratis lokal) yang menopang seluruh 8 lini usaha.',
      next: ['Prioritaskan pendaftaran merchant Duitku Holding agar Izzistack & Bittybe bisa menerima uang.', 'Tinjau item keamanan prioritas sedang di kotak keputusan di bawah.'],
      limit: 'Menjaga biaya API AI tetap Rp0 dengan perkakas lokal.',
    },
  ];

  const number = new Intl.NumberFormat('id-ID');
  const money = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
  const safe = (v) => String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const hasNumber = (v) => typeof v === 'number' && Number.isFinite(v);
  const groupKey = (label) => String(label || '').toLowerCase().replace(/[ _-]+/g, ' ');

  function parseHasilEntry(h) {
    const raw = [h.title, h.summary, h.detail].filter(Boolean).join('\n');
    const getSec = (lbl) => {
      const m = raw.match(new RegExp(`${lbl}[^:]*:\\s*([^\\n]+)`, 'i'));
      return m ? m[1].trim() : '';
    };
    return {
      headline: (h.title || '').replace(/^\[HASIL\]\s*/i, '').trim(),
      hasil: getSec('Hasilnya'),
      artinya: getSec('Artinya untuk Anda'),
      perlu: getSec('Yang perlu Anda lakukan'),
    };
  }

  window.createBusinessReview = (root, apiFetch) => {
    let snapshot = null;
    let paperclip = null;
    let selected = 'izzistack';
    let detailOpen = false;
    let founderReport = null;
    let accessGeneration = 0;
    const scenarios = new Map();

    const H = () => window.CBAHumanizer;
    const model = () => snapshot?.lini_cfg?.lini || {};
    const planStatusRaw = (id) => model()[id]?.status || (id === 'affiliate' || id === 'kids_music' ? 'persiapan' : 'aktif');
    const planStatus = (id) => ({ aktif: 'Aktif', persiapan: 'Persiapan', jeda: 'Dijeda' }[planStatusRaw(id)] || 'Aktif');

    const unitGates = (unitId) => {
      const gates = Array.isArray(snapshot?.approval_gates) ? snapshot.approval_gates : [];
      if (!H()) return [];
      return gates.filter((g) => H().parseGate(g).unitId === unitId);
    };

    const unitQueue = (unitId) => {
      const all = Array.isArray(snapshot?.antrean_kerja) ? snapshot.antrean_kerja : [];
      return all.filter((q) => {
        const key = groupKey(q.business_unit);
        if (unitId === 'clipping') return key.includes('clip') || key.includes('buffer') || key.includes('whop');
        if (unitId === 'kids_music') return key.includes('kids') || key.includes('musik');
        if (unitId === 'youtube') return key.includes('youtube') || key.includes('media') || key.includes('lumen');
        if (unitId === 'grup') return key.includes('grup') || key.includes('holding');
        return key.includes(unitId);
      });
    };

    const unitLatestResult = (unitId) => {
      const results = Array.isArray(snapshot?.hasil_terbaru) ? snapshot.hasil_terbaru : [];
      const found = results.find((r) => H()?.detectUnit(`${r.title} ${r.summary} ${r.detail}`, 'grup') === unitId);
      return found ? parseHasilEntry(found) : null;
    };

    const unitPaperclipIssues = (plan) => {
      const issues = paperclip?.status?.open_issues || [];
      return issues.filter((it) => {
        const hay = `${it.title || ''} ${it.identifier || ''} ${it.description || ''}`.toLowerCase();
        return hay.includes(plan.id.replace('_', ' ')) || hay.includes(plan.title.toLowerCase()) || (plan.id === 'kids_music' && (hay.includes('kids') || hay.includes('suno')));
      });
    };

    const renderUnitCockpit = (plan) => {
      const metrics = snapshot?.metrik?.[plan.id] || {};
      const checklist = plan.checks.map(([key, label, rupiah]) => `
        <div class="cba-m-row">
          <span>${safe(label)}</span>
          <strong>${hasNumber(metrics[key]) ? (rupiah ? money : number).format(metrics[key]) : 'Belum ada data'}</strong>
        </div>`).join('');

      const gates = unitGates(plan.id);
      const queue = unitQueue(plan.id);
      const openTasks = queue.filter((q) => !q.done);
      const doneTasks = queue.filter((q) => q.done);
      const latest = unitLatestResult(plan.id);
      const pcIssues = unitPaperclipIssues(plan);
      const activeStage = planStatusRaw(plan.id) === 'persiapan' ? Math.min(plan.stage, 3) : plan.stage;
      const scenario = scenarios.get(plan.id) || {};
      const lineReport = founderReport?.board?.lines?.[plan.id];

      return `
        <article class="cba-unit-cockpit" aria-labelledby="cba-unit-title">
          <!-- 1. Header Perusahaan Otonom -->
          <header class="cba-unit-head">
            <div>
              <div class="cba-unit-eyebrow">
                <span class="cba-unit-pill">${safe(plan.segment)}</span>
                <span class="badge ${planStatusRaw(plan.id) === 'aktif' ? 'badge-emerald' : 'badge-amber'}">${safe(planStatus(plan.id))}</span>
                <span class="cba-ceo-pill">CEO AI: <strong>${safe(plan.ceo)}</strong> · ${plan.teamCount} agen</span>
              </div>
              <h3 id="cba-unit-title" class="cba-unit-title">${safe(plan.title)}</h3>
              <p class="cba-unit-promise">${safe(plan.promise)}</p>
            </div>
            <div class="cba-unit-head-stats">
              <div class="cba-mini-pill ${gates.length ? 'is-amber' : 'is-green'}">
                <strong>${gates.length}</strong>
                <span>Butuh keputusan Anda</span>
              </div>
              <div class="cba-mini-pill">
                <strong>${openTasks.length}</strong>
                <span>Tugas berjalan</span>
              </div>
            </div>
          </header>

          <!-- 2. Pipa Kerja MetaGPT + Paperclip (5 Tahap) -->
          <section class="cba-metagpt-bar" aria-label="Tahapan MetaGPT">
            <div class="cba-bar-caption">
              <strong>Alur Kerja Otonom (MetaGPT + Paperclip)</strong>
              <span>Agen AI bekerja berurutan dari perencanaan hingga rilis, dan berhenti meminta izin Anda untuk keputusan penting.</span>
            </div>
            <ol class="cba-stage-grid">
              ${METAGPT_STAGES.map((st) => {
                const cls = st.id < activeStage ? 'is-done' : st.id === activeStage ? 'is-now' : '';
                return `<li class="${cls}">
                  <strong>${safe(st.name)}</strong>
                  <small>${safe(st.desc)}</small>
                </li>`;
              }).join('')}
            </ol>
          </section>

          <!-- 2B. Kurang Apa Aja? (Checklist Kesiapan & PR Nyata Lini Ini) -->
          <section class="cba-unit-sec cba-gap-box">
            <div class="cba-sec-head">
              <div>
                <h4>Kurang Apa Aja di ${safe(plan.title)}?</h4>
                <p>Peta jujur hal yang sudah beres vs hal yang masih kurang agar bisnis ini segera menghasilkan uang maksimal.</p>
              </div>
              <span class="badge ${(plan.missingOwner || []).length ? 'badge-amber' : 'badge-emerald'}">${(plan.missingOwner || []).length} hal butuh dilengkapi</span>
            </div>
            <div class="cba-ready-grid">
              ${(plan.readiness || []).map((r) => `
                <div class="cba-ready-card is-${safe(r.status)}">
                  <div class="cba-ready-top">
                    <span>${safe(r.label)}</span>
                    <strong>${r.status === 'ok' ? '✓ Siap' : r.status === 'fail' ? '✕ Belum' : '⚠ Kurang'}</strong>
                  </div>
                  <small>${safe(r.note)}</small>
                </div>
              `).join('')}
            </div>
            <div class="cba-unit-2col">
              <div class="cba-gap-col is-owner">
                <div class="cba-sec-lbl">Yang Masih Kurang dari Anda (Pemilik)</div>
                <ul class="cba-ul">${(plan.missingOwner || []).map((x) => `<li>${safe(x)}</li>`).join('')}</ul>
              </div>
              <div class="cba-gap-col is-ai">
                <div class="cba-sec-lbl">Dikerjakan Otomatis oleh Tim AI (${safe(plan.ceo)})</div>
                <ul class="cba-ul">${(plan.aiHandles || []).map((x) => `<li>${safe(x)}</li>`).join('')}</ul>
              </div>
            </div>
          </section>

          <!-- 3. Keputusan & Pertanyaan Lini Ini untuk Founder -->
          <section class="cba-unit-sec cba-unit-decisions">
            <div class="cba-sec-head">
              <div>
                <h4>Keputusan &amp; Pertanyaan Lini ${safe(plan.title)} untuk Anda</h4>
                <p>Semua hal di lini ini yang menunggu izin, jawaban, atau masukan Anda — ditulis singkat per paragraf agar mudah diputuskan.</p>
              </div>
              <span class="badge ${gates.length ? 'badge-amber' : 'badge-emerald'}">${gates.length ? `${gates.length} menunggu Anda` : 'Semua aman'}</span>
            </div>
            <div data-unit-gates>
              ${gates.length && H()
                ? gates.map((g) => H().renderDecisionCard(g, { compact: true })).join('')
                : `<div class="cba-calm-box"><strong>Tidak ada keputusan yang tertahan di ${safe(plan.title)}.</strong><p>Tim AI (${safe(plan.ceo)}) tidak sedang terblokir izin Anda. Anda bisa langsung memberi arahan baru di panel sebelah kanan.</p></div>`
              }
            </div>
          </section>

          <!-- 4. Grid 2 Kolom: Sedang Dikerjakan AI vs Target & Arahan Langsung -->
          <div class="cba-unit-2col">
            <section class="cba-unit-sec">
              <div class="cba-sec-head">
                <div>
                  <h4>Sedang Dikerjakan Tim AI (${safe(plan.ceo)})</h4>
                  <p>Pekerjaan aktif di papan kantor, tiket Paperclip, dan laporan hasil terbaru.</p>
                </div>
              </div>

              ${pcIssues.length ? `
                <div class="cba-sub-block">
                  <div class="cba-sec-lbl">Tiket Paperclip aktif (${pcIssues.length})</div>
                  ${pcIssues.slice(0, 4).map((it) => `
                    <div class="cba-task-card is-live">
                      <div class="cba-task-top">
                        <span class="badge badge-primary">${safe(it.identifier || 'Tiket')}</span>
                        <span class="cba-tag-mono">${safe(it.status || 'aktif')}</span>
                      </div>
                      <div class="cba-task-body">${H() ? H().formatReadableHtml(it.title) : safe(it.title)}</div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              <div class="cba-sub-block">
                <div class="cba-sec-lbl">Antrean kerja terbuka (${openTasks.length})</div>
                ${openTasks.length ? openTasks.slice(0, 5).map((t) => `
                  <div class="cba-task-card">
                    <div class="cba-task-body">${H() ? H().formatReadableHtml(t.task) : safe(t.task)}</div>
                  </div>
                `).join('') : '<p class="cba-muted">Tidak ada antrean kerja terbuka pada papan unit ini.</p>'}
              </div>

              ${latest ? `
                <div class="cba-sub-block cba-latest-box">
                  <div class="cba-sec-lbl">Laporan terakhir dari detak AI</div>
                  ${latest.artinya ? `<p class="cba-p"><strong>Artinya untuk Anda:</strong> ${safe(latest.artinya)}</p>` : `<p class="cba-p">${safe(latest.headline)}</p>`}
                  ${latest.perlu ? `<p class="cba-p"><strong>Langkah selanjutnya:</strong> ${safe(latest.perlu)}</p>` : ''}
                </div>
              ` : ''}

              ${doneTasks.length ? `
                <details class="cba-fold-mini">
                  <summary>Lihat ${doneTasks.length} pekerjaan yang sudah selesai</summary>
                  <div class="cba-done-list">
                    ${doneTasks.slice(0, 8).map((t) => `<div class="cba-done-row"><span>✓</span><div>${H() ? H().formatReadableHtml(t.task) : safe(t.task)}</div></div>`).join('')}
                  </div>
                </details>
              ` : ''}
            </section>

            <section class="cba-unit-sec">
              <div class="cba-sec-head">
                <div>
                  <h4>Target, Angka Nyata &amp; Arahan ke ${safe(plan.ceo)}</h4>
                  <p>Fakta riil dari HQ (tanpa angka karangan) &amp; jalur perintah langsung ke CEO AI lini ini.</p>
                </div>
              </div>

              <div class="cba-sub-block cba-target-box">
                <div class="cba-sec-lbl">Target utama saat ini · Estimasi ${safe(plan.window)}</div>
                <p class="cba-p">${safe(lineReport?.goal || plan.targetText)}</p>
                ${lineReport?.advice ? `<p class="cba-p"><strong>Saran Founder:</strong> ${safe(lineReport.advice)}</p>` : ''}
              </div>

              <div class="cba-sub-block">
                <div class="cba-sec-lbl">Angka nyata dari HQ</div>
                ${checklist ? `<div class="cba-m-list">${checklist}</div>` : '<p class="cba-muted">Data transaksi atau audiens untuk lini ini belum tercatat otomatis di HQ.</p>'}
              </div>

              <form class="cba-direct-form" data-unit-dispatch="${safe(plan.sector)}">
                <div class="cba-sec-lbl">Beri arahan / masukan langsung ke ${safe(plan.ceo)}</div>
                <textarea class="cba-answer-input" rows="3" data-unit-msg placeholder="Contoh: Fokus selesaikan halaman utama dulu minggu ini, lalu kirim ringkasan hasilnya ke saya…" required></textarea>
                <div class="cba-direct-foot">
                  <button type="submit" class="btn btn-primary btn-sm">Kirim ke ${safe(plan.ceo)}</button>
                  <button type="button" class="btn btn-sm" data-open-ai-room>Buka Ruang Kerja AI →</button>
                </div>
                <div class="cba-dec-status" data-unit-dispatch-status role="status"></div>
              </form>
            </section>
          </div>

          <!-- 5. Accordion Rapi: Alur Uang & Simulasi Omzet -->
          <details class="cba-accordion">
            <summary>Alur uang, persiapan &amp; simulasi omzet bulanan ${safe(plan.title)}</summary>
            <div class="cba-acc-body">
              <div class="cba-unit-2col">
                <div>
                  <div class="cba-sec-lbl">Alur dari awal sampai menghasilkan uang</div>
                  <ol class="cba-ol">${plan.steps.map((s) => `<li>${safe(s)}</li>`).join('')}</ol>
                </div>
                <div>
                  <div class="cba-sec-lbl">Cara menghasilkan uang &amp; persiapan</div>
                  <p class="cba-p">${safe(plan.offer)}</p>
                  <ul class="cba-ul">${plan.needs.map((n) => `<li>${safe(n)}</li>`).join('')}</ul>
                </div>
              </div>
              <div class="br-sim" style="margin-top:14px;border-radius:12px;border:1px solid var(--border)">
                <h4>Simulasi pendapatan bulanan (${safe(plan.title)})</h4>
                ${plan.id === 'izzistack'
                  ? `<p>Isi perkiraan total pembayaran berhasil lewat Duitku dan donasi bulan ini.</p>
                     <div class="br-inputs">
                       <label>Pembayaran Duitku (Rp)<input data-model="volume" type="number" min="0" step="1" value="${safe(scenario.volume ?? 10000000)}"></label>
                       <label>Donasi diterima (Rp)<input data-model="donasi" type="number" min="0" step="1" value="${safe(scenario.donasi ?? 0)}"></label>
                     </div>`
                  : `<p>Masukkan asumsi Anda sendiri. Hasil dihitung bersih setelah biaya yang Anda masukkan.</p>
                     <div class="br-inputs">
                       <label>Target ${safe(plan.unit)}<input data-model="units" type="number" inputmode="numeric" min="0" step="1" value="${safe(scenario.units ?? '')}"></label>
                       <label>Harga per unit (Rp)<input data-model="price" type="number" inputmode="numeric" min="0" step="1" value="${safe(scenario.price ?? '')}"></label>
                       <label>Biaya per unit (Rp)<input data-model="variable" type="number" inputmode="numeric" min="0" step="1" value="${safe(scenario.variable ?? 0)}"></label>
                       <label>Biaya tetap bulanan (Rp)<input data-model="fixed" type="number" inputmode="numeric" min="0" step="1" value="${safe(scenario.fixed ?? 0)}"></label>
                     </div>`}
                <output data-result aria-live="polite"></output>
              </div>
            </div>
          </details>
        </article>
      `;
    };

    const updateScenario = () => {
      const fields = [...root.querySelectorAll('[data-model]')];
      if (!fields.length) return;
      const output = root.querySelector('[data-result]');
      if (!output) return;
      scenarios.set(selected, Object.fromEntries(fields.map((f) => [f.dataset.model, f.value])));
      if (fields.some((f) => f.value === '' || !f.validity.valid || !hasNumber(f.valueAsNumber))) {
        output.textContent = 'Isi semua angka di atas (isi 0 jika tidak ada biaya) untuk melihat perkiraan omzet.';
        return;
      }
      if (selected === 'izzistack') {
        const fee = fields[0].valueAsNumber * 0.01;
        output.textContent = `Bagian 1% = ${money.format(fee)} + Donasi ${money.format(fields[1].valueAsNumber)} → Total ${money.format(fee + fields[1].valueAsNumber)} (sebelum biaya).`;
        return;
      }
      const [units, price, variable, fixed] = fields.map((f) => f.valueAsNumber);
      const gross = units * price;
      const net = gross - units * variable - fixed;
      output.textContent = Number.isSafeInteger(gross) && Number.isSafeInteger(net)
        ? `Perkiraan Omzet ${money.format(gross)} · Hasil Bersih Setelah Biaya ${money.format(net)}`
        : 'Angka terlalu besar untuk simulasi.';
    };

    const renderPicker = () => {
      const picker = root.querySelector('[data-unit-picker]');
      if (!picker) return;
      picker.innerHTML = plans.map((plan) => {
        const gCnt = unitGates(plan.id).length;
        const oCnt = unitQueue(plan.id).filter((q) => !q.done).length;
        const active = plan.id === selected;
        return `
          <button type="button" class="cba-unit-tab ${active ? 'is-on' : ''}" data-br-id="${plan.id}" aria-pressed="${active}">
            <div class="cba-ut-top">
              <strong>${safe(plan.title)}</strong>
              <span class="cba-ut-dot ${planStatusRaw(plan.id) === 'aktif' ? 'is-green' : 'is-amber'}"></span>
            </div>
            <div class="cba-ut-meta">${safe(plan.ceo)} · ${safe(planStatus(plan.id))}</div>
            <div class="cba-ut-pills">
              ${gCnt ? `<span class="cba-ut-warn">${gCnt} izin</span>` : '<span class="cba-ut-ok">Aman</span>'}
              <span>${(plan.missingOwner || []).length} kurang</span>
            </div>
          </button>
        `;
      }).join('');
    };

    const refresh = () => {
      renderPicker();
      const plan = plans.find((item) => item.id === selected) || plans[0];
      const detailEl = root.querySelector('[data-br-detail]');
      if (detailEl) {
        detailEl.innerHTML = renderUnitCockpit(plan);
        const gateWrap = detailEl.querySelector('[data-unit-gates]');
        if (gateWrap && H()) {
          H().bindDecisionContainer(gateWrap, apiFetch, {
            toast: (msg) => {
              const t = document.getElementById('toast');
              if (t) { t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3500); }
            },
            onDone: () => document.getElementById('btn-refresh')?.click(),
          });
        }
      }
      const founderPanel = root.querySelector('[data-founder-panel]');
      if (founderPanel) {
        founderPanel.innerHTML = founderReport && window.renderFounderReview
          ? window.renderFounderReview(founderReport, detailOpen ? selected : null, snapshot, paperclip)
          : '';
      }
      if (download) download.hidden = Boolean(founderReport) || !workbook;
      const timestamp = snapshot?.timestamp;
      const date = timestamp && new Date(timestamp);
      const dateEl = root.querySelector('[data-br-date]');
      if (dateEl) {
        dateEl.textContent = date && !Number.isNaN(date.getTime())
          ? `Sinkron HQ · ${date.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`
          : 'Menunggu sinkronisasi HQ';
      }
      executive?.sync();
      updateScenario();
    };

    root.innerHTML = `
      <div class="cba-biz-banner">
        <div>
          <p class="br-eyebrow">Kerajaan PT Connect Base Asia · Paperclip + MetaGPT</p>
          <h2>Pusat Kendali 8 Lini Bisnis</h2>
          <p>Setiap lini dijalankan seperti perusahaan mandiri oleh CEO AI &amp; tim agennya (termasuk Lini 8: ClipForge AI &amp; Viral Clipping). Pilih satu bisnis untuk melihat apa yang masih kurang, target, kerja AI, serta memberi arahan langsung.</p>
        </div>
        <span class="cba-sync-pill" data-br-date>Menunggu sinkronisasi HQ</span>
      </div>

      <nav class="cba-unit-picker" data-unit-picker aria-label="Pilih lini bisnis PT CBA"></nav>

      <div id="br-lini" data-br-detail></div>

      <div class="founder-download" data-founder-download hidden>
        <button type="button" class="btn btn-secondary btn-sm">Unduh Templat Excel</button>
        <span role="status"></span>
      </div>

      <details class="cba-accordion" data-strategy-view>
        <summary>Analisa Harian Founder, Draf Siap Pakai &amp; Panduan Iklan</summary>
        <div class="cba-acc-body">
          <div class="founder-access" style="margin-bottom:10px">
            <button type="button" data-founder-open class="btn btn-sm">Muat Ulang Analisa Founder</button>
            <span data-founder-message role="status" style="margin-left:8px;font-size:12.5px;color:var(--ink-muted)"></span>
          </div>
          <div data-founder-panel></div>
        </div>
      </details>

      <div data-discussion hidden></div>
      <div data-executive hidden></div>
    `;

    const discussion = window.createTicketDiscussion ? window.createTicketDiscussion(root, apiFetch) : { show() {}, poll() {}, reset() {}, agents() {} };
    let product;
    const executive = window.createExecutiveDesk
      ? window.createExecutiveDesk(root, apiFetch, () => ({
          line: detailOpen ? founderReport?.board?.lines?.[selected] : null,
          name: (plans.find((p) => p.id === selected)?.title) || 'Grup',
          sector: selected === 'affiliate' ? 'digital' : selected,
          paused: snapshot?.stop_aktif,
        }), () => refresh())
      : { open() {}, sync() {}, poll() {}, show() {}, update() {}, reset() {} };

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
      discussion.reset();
      product = null;
      executive.reset();
      detailOpen = false;
      paperclip = null;
      if (access) access.hidden = false;
      workbook = null;
      attempted = false;
      if (message) message.textContent = '';
      root.querySelector('[data-founder-panel]')?.replaceChildren();
      if (download) download.hidden = true;
      if (downloadMessage) downloadMessage.textContent = '';
    };

    const readFounder = async (generation) => {
      const result = await apiFetch('/api/strategi/daily');
      if (generation !== accessGeneration) return;
      const report = result?.papan_kerja;
      if (!report) throw Error('Papan belum tersedia.');
      workbook = result.contoh_excel;
      if (!report.businesses || !Array.isArray(report.adsGuide) || !Array.isArray(report.sources)) throw Error('Format tidak lengkap.');
      founderReport = report;
      product = result.paket_jualan;
      discussion.show(result.paperclip_thread_protocol, report.board?.lines);
      executive.show();
      if (access) access.hidden = true;
      if (download) download.hidden = !workbook;
      refresh();
    };

    const loadBoard = async () => {
      attempted = true;
      if (message) message.textContent = 'Memuat analisa harian Founder…';
      const generation = accessGeneration;
      if (openButton) openButton.disabled = true;
      try { await readFounder(generation); }
      catch { if (generation === accessGeneration && message) message.textContent = 'Analisa harian belum dapat dimuat dari HQ.'; }
      finally { if (openButton) openButton.disabled = false; }
    };

    openButton?.addEventListener('click', loadBoard);

    downloadButton?.addEventListener('click', async () => {
      downloadButton.disabled = true;
      try {
        if (!workbook) throw Error('Templat belum tersedia.');
        const bytes = Uint8Array.from(atob(workbook), (ch) => ch.charCodeAt(0));
        const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = 'Paket-Catat-Jualan-Rapi-Contoh.xlsx';
        link.click();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        if (downloadMessage) downloadMessage.textContent = 'Unduhan dimulai.';
      } catch {
        if (downloadMessage) downloadMessage.textContent = 'Templat belum bisa diunduh.';
      } finally { downloadButton.disabled = false; }
    });

    root.addEventListener('kantor-pilih-bisnis', (event) => {
      const id = event.detail;
      if (id && !plans.some((plan) => plan.id === id)) return;
      if (id) selected = id;
      detailOpen = Boolean(id);
      refresh();
    });

    root.addEventListener('click', (event) => {
      if (event.target.closest('[data-download-product]') && product) {
        const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(product), (ch) => ch.charCodeAt(0))], { type: 'application/zip' }));
        const link = document.createElement('a'); link.href = url; link.download = 'Paket-Catat-Jualan-Rapi.zip'; link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }
      if (event.target.closest('[data-open-ai-room]')) {
        document.querySelector('.nav-btn[data-tab="chat"]')?.click();
        return;
      }
      const button = event.target.closest('[data-br-id]');
      if (!button || button.dataset.brId === selected) return;
      selected = button.dataset.brId;
      refresh();
    });

    root.addEventListener('submit', async (event) => {
      const form = event.target.closest('[data-unit-dispatch]');
      if (!form) return;
      event.preventDefault();
      const sector = form.dataset.unitDispatch;
      const textarea = form.querySelector('[data-unit-msg]');
      const statusEl = form.querySelector('[data-unit-dispatch-status]');
      const btn = form.querySelector('button[type="submit"]');
      const text = (textarea?.value || '').trim();
      if (!text) return;
      if (btn) btn.disabled = true;
      if (statusEl) statusEl.textContent = 'Mengirim arahan langsung ke CEO AI lini ini…';
      try {
        const res = await apiFetch('/api/paperclip/dispatch', {
          method: 'POST',
          body: JSON.stringify({ sektor: sector === 'affiliate' ? 'digital' : sector, command: text }),
        });
        if (res?.ok) {
          if (textarea) textarea.value = '';
          if (statusEl) statusEl.textContent = res.message || 'Arahan diterima oleh CEO AI & masuk Paperclip.';
        } else {
          if (statusEl) statusEl.textContent = res?.message || 'Gagal mengirim arahan ke Paperclip.';
        }
      } catch (err) {
        if (statusEl) statusEl.textContent = `Gagal terhubung ke HQ: ${err.message}`;
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    root.addEventListener('input', (event) => {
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
        for (const [id, line] of Object.entries(result.papan_kerja.board.lines)) {
          if (line.who === 'AI') founderReport.board.lines[id] = line;
        }
      } catch { /* ignore */ }
    };

    const update = (data) => {
      snapshot = data;
      if (founderReport) { executive.update(); void executive.poll(); void discussion.poll(); void syncResults(); }
      if (data && !attempted) void loadBoard();
      if (!root.querySelector('input:focus, textarea:focus, details[open]')) refresh();
    };
    update.openControls = () => executive.open();
    update.clearFounder = clearFounder;
    update.selectUnit = (unitId) => {
      if (plans.some((p) => p.id === unitId)) {
        selected = unitId;
        refresh();
      }
    };
    update.setPaperclip = (status) => {
      discussion.agents(status);
      paperclip = { status, recordedAt: new Date().toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }) + ' WIB' };
      if (!root.querySelector('input:focus, textarea:focus, details[open]')) refresh();
    };
    return update;
  };
})();
