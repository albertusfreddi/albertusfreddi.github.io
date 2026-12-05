// ============================================================================
// LAST FERRY DINER — 5 SCENIC VOYAGES, 8 RECIPES, 2 STOVES, COMBO FEVER & SHOP
// ============================================================================

export const INGREDIENTS = [
  { id: "jahe",   name: "Jahe",   col: "#D97706", svg: `<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="#92400E"/><ellipse cx="15" cy="19" rx="7" ry="5" fill="#F59E0B"/><ellipse cx="22" cy="16" rx="5" ry="4" fill="#FBBF24"/></svg>` },
  { id: "jeruk",  name: "Jeruk",  col: "#F97316", svg: `<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="#EA580C"/><circle cx="18" cy="19" r="10" fill="#FB923C"/><ellipse cx="18" cy="8" rx="4" ry="2.2" fill="#22C55E"/></svg>` },
  { id: "kaldu",  name: "Kaldu",  col: "#EAB308", svg: `<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="#854D0E"/><path d="M8 18 Q18 28 28 18 Z" fill="#FEF08A"/><ellipse cx="18" cy="17" rx="10" ry="3.5" fill="#FACC15"/></svg>` },
  { id: "serai",  name: "Serai",  col: "#22C55E", svg: `<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="#166534"/><line x1="11" y1="26" x2="24" y2="10" stroke="#86EFAC" stroke-width="4" stroke-linecap="round"/><line x1="15" y1="27" x2="26" y2="15" stroke="#4ADE80" stroke-width="3" stroke-linecap="round"/></svg>` },
  { id: "ikan",   name: "Ikan",   col: "#38BDF8", svg: `<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="#0369A1"/><ellipse cx="19" cy="18" rx="9" ry="5.5" fill="#7DD3FC"/><polygon points="10,18 5,13 5,23" fill="#38BDF8"/><circle cx="24" cy="17" r="1.6" fill="#0F172A"/></svg>` },
  { id: "rempah", name: "Rempah", col: "#A855F7", svg: `<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="#581C87"/><polygon points="18,7 21,15 29,15 22,20 25,28 18,23 11,28 14,20 7,15 15,15" fill="#FDE047"/></svg>` },
];

export const RECIPES = [
  { id: "wedang",  name: "Wedang Jahe Jeruk",  ings: ["jahe", "jeruk"],   tip: 55, color: "#F59E0B", memoryClue: "Aroma hangat pelabuhan & segarnya sitrus" },
  { id: "soto",    name: "Soto Kaldu Serai",   ings: ["kaldu", "serai"],  tip: 60, color: "#EAB308", memoryClue: "Kuah emas harum batang hijau" },
  { id: "tehrem",  name: "Teh Rempah Malam",   ings: ["jahe", "rempah"],  tip: 65, color: "#A855F7", memoryClue: "Panas akar rempah bintang laut" },
  { id: "supikan", name: "Sup Ikan Segar",     ings: ["ikan", "kaldu"],   tip: 75, color: "#38BDF8", memoryClue: "Tangkapan nelayan dalam kuah gurih" },
  { id: "bakar",   name: "Ikan Bakar Rempah",  ings: ["ikan", "rempah"],  tip: 85, color: "#EF4444", memoryClue: "Asap panggangan ikan & rempah wangi" },
  { id: "jeruksr", name: "Sirup Jeruk Serai",  ings: ["jeruk", "serai"],  tip: 55, color: "#4ADE80", memoryClue: "Minuman dingin pelipur lelah pelaut" },
  { id: "seduhsr", name: "Seduhan Jahe Serai", ings: ["jahe", "serai"], tip: 65, color: "#FDBA74", from: 6 },
  { id: "jerukrph", name: "Jeruk Rempah Dingin", ings: ["jeruk", "rempah"], tip: 71, color: "#F59E0B", from: 7 },
  { id: "ikankks", name: "Ikan Kukus Jahe", ings: ["jahe", "ikan"], tip: 92, color: "#FDE68A", from: 8 },
  { id: "kaldug", name: "Kaldu Rempah Pekat", ings: ["kaldu", "rempah"], tip: 78, color: "#A78BFA", from: 9 },
  { id: "pepes", name: "Pepes Ikan Serai", ings: ["ikan", "serai"], tip: 95, color: "#86EFAC", from: 10 },
  { id: "ikanjr", name: "Ikan Bakar Jeruk", ings: ["jeruk", "ikan"], tip: 105, color: "#FCA5A5", from: 12 },
];

export const PASSENGERS = [
  { name: "Pak Darmo",    role: "Nelayan Tua",    coat: "#0284C7", hat: "#FACC15", skin: "#E5B285", vip: false },
  { name: "Nadia",        role: "Pemain Biola",   coat: "#BE123C", hat: "#1E293B", skin: "#F6C89F", vip: false },
  { name: "Riko",         role: "Kurir Malam",    coat: "#15803D", hat: "#4ADE80", skin: "#D9A073", vip: false },
  { name: "Kapten Bima",  role: "Nakhoda Ferry",  coat: "#1E3A8A", hat: "#FFFFFF", skin: "#E2AE80", vip: true },
  { name: "Sora",         role: "Tamu Roh Laut",  coat: "#7E22CE", hat: "#67E8F9", skin: "#C7E9FF", vip: true },
];

export const VOYAGES = [
  { num: 1, name: "Malam Pelabuhan Tenang", targetServe: 6,  patienceSec: 46, sway: 0.015, spawnIv: 140, desc: "Pelayaran pembuka yang hangat. Latih ritme 2 tungku!" },
  { num: 2, name: "Gerimis Selat Biru",     targetServe: 8,  patienceSec: 40, sway: 0.03,  spawnIv: 120, desc: "Hujan turun! Penumpang cepat lapar dan butuh sup hangat." },
  { num: 3, name: "Festival Lentera Laut",  targetServe: 10, patienceSec: 36, sway: 0.025, spawnIv: 105, desc: "Banyak Tamu VIP datang mencari Pesanan Kenangan (2× Tip)!" },
  { num: 4, name: "Ombak Badai Tengah Malam",targetServe: 12, patienceSec: 33, sway: 0.055, spawnIv: 92,  desc: "Kapal bergoyang kencang! Jaga kompor jangan sampai gosong!" },
  { num: 5, name: "Pelayaran Terakhir VIP", targetServe: 14, patienceSec: 30, sway: 0.04,  spawnIv: 82,  desc: "Puncak malam! Layani 14 penumpang demi gelar Koki Legendaris!" },
];

export const GALLEY_UPGRADES = [
  { id: "stove",    name: "Kompor Turbo",    maxLv: 4, baseCost: 120, desc: "Memasak 22% lebih cepat!" },
  { id: "nonstick", name: "Panci Anti-Gosong",maxLv: 4, baseCost: 110, desc: "Waktu aman sebelum gosong +45%" },
  { id: "violin",   name: "Musik Biola",     maxLv: 4, baseCost: 130, desc: "Kesabaran semua tamu +20%" },
  { id: "plating",  name: "Piring Emas VIP", maxLv: 4, baseCost: 150, desc: "+30% Tip emas tiap sajian!" },
];

const charterRoutes = [
  ["Pos Badai", 11, 31, 92, .053, "Tungku bergantian saat kapal oleng."],
  ["Jamuan Nelayan", 13, 29, 86, .028, "Lindungi rantai pesanan saat antrean padat."],
  ["Kapal Pos", 14, 27, 82, .037, "Sajikan dua hidangan dalam satu giliran dapur."],
  ["Lintas Karang", 15, 29, 75, .047, "Tamu datang cepat. Urutkan berdasarkan batas sabar."],
  ["Lampu Mercusuar", 16, 25, 83, .030, "Tamu lekas pergi. Masak sambil melayani."],
  ["Tanjung Petir", 16, 23, 78, .061, "Utamakan hidangan yang segera gosong."],
  ["Pesta Arus Balik", 18, 26, 71, .044, "Pesanan panjang. Cari pasangan tiket yang cocok."],
  ["Konvoi Fajar", 20, 22, 67, .054, "Rute ujian. Siapkan kedua tungku dan pertahankan ritme."],
];
charterRoutes.forEach(([name, targetServe, patienceSec, spawnIv, sway, desc], index) => {
  VOYAGES.push({ num: 6 + index, name, targetServe, patienceSec, spawnIv, sway, desc });
});
