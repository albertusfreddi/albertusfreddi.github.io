// ============================================================================
// BY ONE VOTE — LIVING 3D HARBOR CITY POLITICAL STRATEGY (SUZERAIN × REIGNS)
// 4 Illustrated Advisors • 12 High-Stakes Bills • 5-Seat Roll-Call • 5 Endings
// ============================================================================

export const ADVISORS = {
  nani: {
    id: "nani", name: "Bu Nani", role: "Wakil Nelayan Dermaga", faction: "Dermaga",
    svg: `<svg viewBox="0 0 72 72"><rect width="72" height="72" rx="14" fill="#0369A1"/><circle cx="36" cy="34" r="18" fill="#F2C094" stroke="#1E1308" stroke-width="2.4"/><path d="M16 32 Q36 10 56 32 L52 38 Q36 26 20 38 Z" fill="#FACC15" stroke="#1E1308" stroke-width="2.2"/><circle cx="30" cy="36" r="2.8" fill="#0F172A"/><circle cx="42" cy="36" r="2.8" fill="#0F172A"/><path d="M30 44 Q36 48 42 44" fill="none" stroke="#451A03" stroke-width="2.2" stroke-linecap="round"/><path d="M18 68 C20 52,52 52,54 68 Z" fill="#0284C7" stroke="#1E1308" stroke-width="2.2"/></svg>`,
  },
  hendra: {
    id: "hendra", name: "Pak Hendra", role: "Ketua Pedagang Pasar", faction: "Pasar",
    svg: `<svg viewBox="0 0 72 72"><rect width="72" height="72" rx="14" fill="#15803D"/><circle cx="36" cy="34" r="18" fill="#E6B283" stroke="#1E1308" stroke-width="2.4"/><path d="M20 26 Q36 14 52 26 Z" fill="#1E293B"/><rect x="25" y="31" width="9" height="7" rx="2" fill="#E0F2FE" stroke="#0F172A" stroke-width="2"/><rect x="38" y="31" width="9" height="7" rx="2" fill="#E0F2FE" stroke="#0F172A" stroke-width="2"/><path d="M29 44 Q36 47 43 44" fill="none" stroke="#1E293B" stroke-width="2.5"/><path d="M18 68 C20 52,52 52,54 68 Z" fill="#B45309" stroke="#1E1308" stroke-width="2.2"/></svg>`,
  },
  sinta: {
    id: "sinta", name: "dr. Sinta", role: "Anggota Penentu (Kursi #3)", faction: "Bukit",
    svg: `<svg viewBox="0 0 72 72"><rect width="72" height="72" rx="14" fill="#7E22CE"/><circle cx="36" cy="34" r="18" fill="#F6C89F" stroke="#1E1308" stroke-width="2.4"/><path d="M17 38 C16 14,56 14,55 38 Q46 24 36 24 Q26 24 17 38 Z" fill="#1E293B"/><circle cx="30" cy="35" r="2.8" fill="#0F172A"/><circle cx="42" cy="35" r="2.8" fill="#0F172A"/><path d="M31 44 Q36 47 41 44" fill="none" stroke="#451A03" stroke-width="2"/><path d="M18 68 C20 52,52 52,54 68 Z" fill="#F8FAFC" stroke="#1E1308" stroke-width="2.2"/><rect x="33" y="55" width="6" height="10" fill="#22C55E"/><rect x="31" y="57" width="10" height="6" fill="#22C55E"/></svg>`,
  },
  raka: {
    id: "raka", name: "Bung Raka", role: "Pemimpin Oposisi Dewan", faction: "Oposisi",
    svg: `<svg viewBox="0 0 72 72"><rect width="72" height="72" rx="14" fill="#991B1B"/><circle cx="36" cy="34" r="18" fill="#E5B082" stroke="#1E1308" stroke-width="2.4"/><path d="M18 28 Q36 12 54 28 L52 33 Q36 22 20 33 Z" fill="#334155"/><path d="M26 30 L34 33 M46 30 L38 33" stroke="#0F172A" stroke-width="2.4"/><circle cx="30" cy="36" r="2.7" fill="#0F172A"/><circle cx="42" cy="36" r="2.7" fill="#0F172A"/><path d="M30 45 Q36 42 42 45" fill="none" stroke="#451A03" stroke-width="2.2"/><path d="M18 68 C20 52,52 52,54 68 Z" fill="#1E293B" stroke="#1E1308" stroke-width="2.2"/></svg>`,
  },
};

export const BILLS = [
  {
    week: 1,
    advisor: "nani",
    headline: "Antrean Air Bersih Membludak di Distrik Dermaga!",
    quote: "Wali Kota, pipa Dermaga bocor parah. Bangun Menara Air Bersih sekarang atau nelayan akan mogok!",
    options: [
      { label: "Bangun Menara Air Bersih", cost: 40, effects: { dermaga: 14, pasar: 2, bukit: 3, swing: 12 }, cityFlag: "waterTower", memory: "air_dibangun", reply: "Air jernih mengalir deras! Dermaga mendukung penuh!" },
      { label: "Subsidi Tangki Darurat Murah", cost: 15, effects: { dermaga: 5, pasar: -2, bukit: 0, swing: 3 }, cityFlag: null, memory: "air_sementara", reply: "Cukup meredam antrean, tapi warga menunggu solusi permanen." },
      { label: "Tunda demi Kas Kota", cost: -20, effects: { dermaga: -12, pasar: 4, bukit: -4, swing: -10 }, cityFlag: null, memory: "air_ditunda", reply: "Oposisi Bung Raka langsung memotret antrean panjang untuk koran besok!" },
    ],
  },
  {
    week: 2,
    advisor: "hendra",
    headline: "Kemacetan Pasar Mengancam Pasokan Ikan & Sayur",
    quote: "Armada angkot tua sering mogok. Kalau ada Bus Listrik Pelabuhan, omzet pasar bisa melonjak dua kali lipat!",
    options: [
      { label: "Luncurkan Armada Bus Listrik", cost: 45, effects: { dermaga: 4, pasar: 16, bukit: 6, swing: 15 }, cityFlag: "electricBus", memory: "bus_listrik", reply: "Bus biru-emas meluncur mulus! dr. Sinta terkesan dengan udara yang bersih!" },
      { label: "Pajak Parkir & Tambal Jalan", cost: -25, effects: { dermaga: -3, pasar: -8, bukit: 2, swing: -6 }, cityFlag: null, memory: "pajak_parkir", reply: "Kas kota terisi cepat, namun pedagang Pasar mulai menggerutu." },
      { label: "Pasar Malam Bebas Retribusi", cost: 20, effects: { dermaga: 5, pasar: 10, bukit: -2, swing: 4 }, cityFlag: null, memory: "pasar_malam", reply: "Suasana Pasar ramai meriah sepanjang malam!" },
    ],
  },
  {
    week: 3,
    advisor: "sinta",
    headline: "⚠️ BADAI MONSUN! Klinik Bukit Penuh & Dermaga Terancam Banjir",
    quote: "Ini ujian terberat masa jabatan Anda. Saya memegang kursi penentu ke-3 — buktikan siapa yang Anda prioritaskan!",
    storm: true,
    options: [
      { label: "Perluas Klinik 24 Jam + Tanggul", cost: 55, effects: { dermaga: 10, pasar: 4, bukit: 16, swing: 22 }, cityFlag: "clinicPlus", memory: "klinik_tanggul", reply: "Keputusan heroik! dr. Sinta resmi mengisyaratkan dukungan krusial!" },
      { label: "Fokus Tanggul Pelabuhan Saja", cost: 25, effects: { dermaga: 12, pasar: 3, bukit: -8, swing: -8 }, cityFlag: "waterTower", memory: "tanggul_saja", reply: "Dermaga aman, tetapi antrean pasien Bukit mengecewakan dr. Sinta." },
      { label: "Dana Darurat Obligasi Kota", cost: -35, effects: { dermaga: 4, pasar: -6, bukit: 6, swing: 6 }, cityFlag: "clinicPlus", memory: "obligasi_kota", reply: "Klinik tertolong meski Bung Raka menuduh Anda menumpuk utang!" },
    ],
  },
  {
    week: 4,
    advisor: "raka",
    headline: "Sidang Panas: Oposisi Mengajukan Mosi Energi Hijau vs Pajak Pelabuhan",
    quote: "Jika Anda berani bangun Turbin Angin Bukit dan transparan soal anggaran, fraksi saya tak akan bisa menghentikan Anda!",
    options: [
      { label: "Bangun Turbin Angin + Audit Terbuka", cost: 45, effects: { dermaga: 6, pasar: 8, bukit: 14, swing: 18 }, cityFlag: "windTurbine", memory: "turbin_hijau", reply: "Baling-baling raksasa berputar di Bukit! Seluruh kota bertepuk tangan!" },
      { label: "Naikkan Tarif Ekspor Kapal Besar", cost: -45, effects: { dermaga: -8, pasar: 6, bukit: 4, swing: -4 }, cityFlag: null, memory: "tarif_ekspor", reply: "Kas kota meluap, tapi nelayan besar protes keras." },
      { label: "Kompromi Koalisi dengan Oposisi", cost: 20, effects: { dermaga: 3, pasar: 6, bukit: 5, swing: 10 }, cityFlag: "windTurbine", memory: "kompromi_raka", reply: "Bung Raka mengangguk hormat — ketegangan dewan mereda." },
    ],
  },
  {
    week: 5,
    advisor: "sinta",
    headline: "🗳 SIDANG PARIPURNA PENENTU: Voting Anggaran Masa Depan Kota Pelabuhan!",
    quote: "Saatnya pemungutan suara 5 Kursi Dewan! Setiap janji Anda dari Pekan 1–4 akan menentukan apakah Anda menang dengan SATU SUARA!",
    finalVote: true,
    options: [
      { label: "Pidato Persatuan & Festival Pelabuhan", cost: 30, effects: { dermaga: 8, pasar: 8, bukit: 8, swing: 14 }, cityFlag: "fireworks", memory: "pidato_persatuan", reply: "Seluruh distrik bersorak menyambut Sidang Paripurna!" },
      { label: "Janji Bebas Pajak UMKM & Nelayan", cost: 15, effects: { dermaga: 10, pasar: 10, bukit: -4, swing: 6 }, cityFlag: "fireworks", memory: "bebas_pajak", reply: "Dermaga & Pasar bergemuruh — kini semua mata tertuju pada Kursi #3!" },
      { label: "Sahkan Anggaran Ketat Tanpa Kompromi", cost: -20, effects: { dermaga: -5, pasar: 2, bukit: 8, swing: -6 }, cityFlag: null, memory: "anggaran_ketat", reply: "Suasana sidang menegang menjelang penghitungan suara..." },
    ],
  },
];

export const TERMS = [
  ["Mandat Pertama", 110, 46, 48, 50, 42, 3], ["Pemulihan Dermaga", 115, 35, 53, 54, 45, 3],
  ["Pasar Murah", 100, 54, 34, 55, 47, 3], ["Kota Lereng", 108, 55, 54, 35, 50, 3],
  ["Kas Menipis", 85, 55, 54, 56, 50, 3], ["Koalisi Empat", 130, 53, 53, 56, 51, 4],
  ["Rebut Kepercayaan", 130, 49, 50, 62, 36, 4], ["Mandat Persatuan", 165, 56, 56, 71, 55, 5],
];

export function councilBooleans({ kas, dermaga, pasar, bukit, swingScore }) {
  return [swingScore >= 60, dermaga >= 68 && pasar >= 68, bukit >= 78 && kas >= 40];
}
