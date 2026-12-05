// ============================================================================
// SHELLRIOT TD — 1,000-MAP JOURNEY CAMPAIGN + 12 DIVERSE TOWERS + BIOME MONSTERS + PvP
// 1,000 Candy-Crush Journey Stages across 10 Biomes • 11 Regular Towers + 1 Hero
// Unique Monsters, Mini-Boss (R10) & Final Boss (R20) per Biome • Live PvP Eco
// ============================================================================
import {
  BIOME_THEMES,
  SIGNATURE_MAPS,
  STAGES_PER_CHAPTER,
  TOTAL_CHAPTERS,
  TOTAL_STAGES,
  getBiomeForStage,
  getChapterStages,
  getMapById,
  parseStageNumber,
  renderMiniMapSvg,
  stageNumToId,
} from "./maps1000.js";

export {
  BIOME_THEMES,
  STAGES_PER_CHAPTER,
  TOTAL_CHAPTERS,
  TOTAL_STAGES,
  getBiomeForStage,
  getChapterStages,
  getMapById,
  parseStageNumber,
  renderMiniMapSvg,
  stageNumToId,
};

export const TARGET_MODES = ["first", "strong", "last", "close"];
export const TARGET_LABELS = {
  first: "Pertama",
  strong: "Terkuat",
  last: "Terakhir",
  close: "Terdekat",
};

export const JOURNEY_ORDER = ["meadow", "lotus", "volcano", "glacier", "swamp", "citadel"];
export const MAPS = SIGNATURE_MAPS;

// ----------------------------------------------------------------------------
// MONSTER / BLOON TIERS + MINI-BOSS (R10) + BIOME BOSSES (MOAB/BFB/ZOMG/BAD)
// ----------------------------------------------------------------------------
export const BLOONS = {
  red:      { id: "red",      name: "Merah",    color: "#EF233C", accent: "#FF758F", hp: 1,    speed: 1.00, r: 0.44, rbe: 1,    cash: 1,   children: [] },
  blue:     { id: "blue",     name: "Biru",     color: "#2563EB", accent: "#60A5FA", hp: 1,    speed: 1.38, r: 0.48, rbe: 2,    cash: 1,   children: ["red"] },
  green:    { id: "green",    name: "Hijau",    color: "#22C55E", accent: "#86EFAC", hp: 1,    speed: 1.76, r: 0.52, rbe: 3,    cash: 1,   children: ["blue"] },
  yellow:   { id: "yellow",   name: "Kuning",   color: "#FACC15", accent: "#FEF08A", hp: 1,    speed: 2.45, r: 0.55, rbe: 4,    cash: 1,   children: ["green"] },
  pink:     { id: "pink",     name: "Pink",     color: "#EC4899", accent: "#F9A8D4", hp: 1,    speed: 3.05, r: 0.58, rbe: 5,    cash: 1,   children: ["yellow"] },
  black:    { id: "black",    name: "Hitam",    color: "#1E293B", accent: "#475569", hp: 1,    speed: 1.85, r: 0.48, rbe: 11,   cash: 1,   immuneBomb: true, children: ["pink", "pink"] },
  white:    { id: "white",    name: "Putih",    color: "#E2E8F0", accent: "#FFFFFF", hp: 1,    speed: 2.00, r: 0.48, rbe: 11,   cash: 1,   immuneFrost: true, children: ["pink", "pink"] },
  lead:     { id: "lead",     name: "Baja",     color: "#64748B", accent: "#CBD5E1", hp: 1,    speed: 1.08, r: 0.58, rbe: 23,   cash: 2,   immuneSharp: true, metallic: true, children: ["black", "black"] },
  zebra:    { id: "zebra",    name: "Zebra",    color: "#0F172A", accent: "#F8FAFC", hp: 1,    speed: 1.85, r: 0.58, rbe: 23,   cash: 2,   striped: true, immuneBomb: true, children: ["black", "white"] },
  rainbow:  { id: "rainbow",  name: "Pelangi",  color: "#F97316", accent: "#FDE047", hp: 1,    speed: 2.20, r: 0.62, rbe: 47,   cash: 2,   rainbow: true, children: ["zebra", "zebra"] },
  ceramic:  { id: "ceramic",  name: "Keramik",  color: "#C2713A", accent: "#FDBA74", hp: 10,   speed: 2.45, r: 0.66, rbe: 104,  cash: 5,   ceramic: true, children: ["rainbow", "rainbow"] },
  miniboss: { id: "miniboss", name: "Mini-Boss",color: "#D97706", accent: "#FEF08A", hp: 120,  speed: 1.05, r: 1.15, rbe: 240,  cash: 85,  isMiniBoss: true, children: ["ceramic", "ceramic", "rainbow"] },
  moab:     { id: "moab",     name: "M.O.A.B.", color: "#0284C7", accent: "#E0F2FE", hp: 200,  speed: 0.92, r: 1.48, rbe: 600,  cash: 110, isMoab: true, children: ["ceramic", "ceramic", "ceramic", "ceramic"] },
  bfb:      { id: "bfb",      name: "B.F.B.",   color: "#B91C1C", accent: "#FCA5A5", hp: 560,  speed: 0.62, r: 1.85, rbe: 1800, cash: 210, isMoab: true, children: ["moab", "moab", "ceramic", "ceramic"] },
  zomg:     { id: "zomg",     name: "Z.O.M.G.", color: "#15803D", accent: "#86EFAC", hp: 980,  speed: 0.48, r: 2.05, rbe: 3200, cash: 320, isMoab: true, children: ["bfb", "moab", "moab"] },
  bad:      { id: "bad",      name: "B.A.D.",   color: "#7E22CE", accent: "#E9D5FF", hp: 1450, speed: 0.44, r: 2.2,  rbe: 5000, cash: 500, isMoab: true, immuneStun: true, children: ["zomg", "bfb"] },
};

export const REGROW_PARENT = {
  red: "blue", blue: "green", green: "yellow", yellow: "pink",
  pink: "black", black: "zebra", white: "zebra", zebra: "rainbow", rainbow: "ceramic",
};

// ----------------------------------------------------------------------------
// 1 HERO + 11 DIVERSE REGULAR TOWERS (12 UNITS — FANTASY, STEAMPUNK, ELEMENTAL)
// ----------------------------------------------------------------------------
export const HERO_LEVELS = [
  { lv: 1,  xp: 0,    title: "Busur Penjaga",     desc: "Panah energi menembus 3 monster." },
  { lv: 2,  xp: 90,   title: "Tembus +1",         desc: "Panah menembus hingga 4 monster." },
  { lv: 3,  xp: 200,  title: "Skill: Hujan Cepat",desc: "Buka Skill [1] — 3× kecepatan tembak 6 detik!" },
  { lv: 4,  xp: 360,  title: "Jarak +22%",        desc: "Jangkauan lebih luas & proyektil cepat." },
  { lv: 5,  xp: 560,  title: "Mata Kamuflase",    desc: "Bisa membidik semua monster Kamuflase!" },
  { lv: 6,  xp: 820,  title: "Panah Ganda",       desc: "Menembak 2 panah sekaligus!" },
  { lv: 7,  xp: 1120, title: "Skill: Badai Panah",desc: "Buka Skill [2] — Hujan 24 panah ledak area!" },
  { lv: 8,  xp: 1500, title: "Panah Peledak",     desc: "Tiap panah ke-3 meledak & tembus Baja!" },
  { lv: 9,  xp: 1950, title: "Pemburu Boss",      desc: "Kerusakan 3× lipat ke Mini-Boss & Boss!" },
  { lv: 10, xp: 2500, title: "Legenda Dunia",     desc: "Kecepatan ultra + panah ledak dahsyat!" },
];

export const TOWER_ORDER = [
  "hero",
  "archer",
  "boomerang",
  "tack",
  "bomb",
  "sniper",
  "alchemist",
  "frost",
  "tesla",
  "dragon",
  "boat",
  "farm",
];

export const TOWERS = {
  hero: {
    id: "hero", name: "Kapten Koko", role: "Hero", cost: 460, maxCount: 1, surface: "land", footprint: 0.95,
    base: { range: 5.8, cd: 22, damage: 1, pierce: 3, projSpeed: 0.74, projType: "arrow", canPopLead: false, canSeeCamo: false, moabMult: 1 },
    tagline: "Naik level otomatis + 2 Skill Aktif!",
  },

  archer: {
    id: "archer", name: "Pemanah Rimba", role: "Pemanah", cost: 160, surface: "land", footprint: 0.85,
    base: { range: 4.8, cd: 23, damage: 1, pierce: 2, projSpeed: 0.72, projType: "dart", multiShot: 1, canPopLead: false, canSeeCamo: false },
    tagline: "Pemanah elf lincah & murah!",
    paths: [
      [
        { name: "Panah Tajam", cost: 120, desc: "+1 tembus (pierce 3)", apply: (s) => { s.pierce += 1; } },
        { name: "Panah Baja", cost: 190, desc: "+2 tembus & +1 dmg", apply: (s) => { s.pierce += 2; s.damage += 1; } },
        { name: "Bola Berduri", cost: 640, desc: "Bola paku berat, hancurkan Baja & Keramik!", apply: (s) => { s.projType = "spikeball"; s.pierce += 10; s.damage += 1; s.canPopLead = true; s.ceramicBonus = 3; } },
        { name: "Juggernaut", cost: 1500, desc: "Bola raksasa pecah jadi 4 bola mini!", apply: (s) => { s.projType = "juggernaut"; s.pierce += 22; s.damage += 3; s.ceramicBonus = 5; s.splitBalls = 4; } },
      ],
      [
        { name: "Tarik Cepat", cost: 100, desc: "Kecepatan tembak +20%", apply: (s) => { s.cd = Math.max(5, Math.round(s.cd * 0.8)); } },
        { name: "Super Cepat", cost: 170, desc: "Kecepatan tembak +25%", apply: (s) => { s.cd = Math.max(5, Math.round(s.cd * 0.76)); } },
        { name: "Tiga Panah", cost: 400, desc: "Melepas 3 panah kipas sekaligus!", apply: (s) => { s.multiShot = 3; s.spread = 0.24; } },
        { name: "Hujan 5 Panah", cost: 1300, desc: "5 panah super cepat menyapu jalur!", apply: (s) => { s.multiShot = 5; s.spread = 0.17; s.cd = Math.max(5, Math.round(s.cd * 0.72)); } },
      ],
      [
        { name: "Jarak Jauh", cost: 90, desc: "Jangkauan +20%", apply: (s) => { s.range *= 1.2; } },
        { name: "Mata Elang", cost: 180, desc: "Deteksi Kamuflase + jarak!", apply: (s) => { s.range *= 1.15; s.canSeeCamo = true; } },
        { name: "Busur Silang", cost: 560, desc: "Crossbow cepat, 3 kerusakan!", apply: (s) => { s.projType = "bolt"; s.damage += 2; s.projSpeed = 0.96; s.pierce += 2; s.range *= 1.2; } },
        { name: "Penembak Kritis", cost: 1600, desc: "Kritis 20 dmg tiap 4 tembakan!", apply: (s) => { s.damage += 2; s.critEvery = 4; s.critDamage = 20; s.cd = Math.max(5, Math.round(s.cd * 0.72)); } },
      ],
    ],
  },

  boomerang: {
    id: "boomerang", name: "Bumerang Tiki", role: "Suku", cost: 270, surface: "land", footprint: 0.9,
    base: { range: 5.2, cd: 29, damage: 1, pierce: 4, projSpeed: 0.58, projType: "boomerang", canPopLead: false, canSeeCamo: false, ricochet: 0 },
    tagline: "Bumerang melengkung & glaive pantul!",
    paths: [
      [
        { name: "Glaive Tajam", cost: 170, desc: "+3 tembus bumerang", apply: (s) => { s.pierce += 3; } },
        { name: "Glaive Lebar", cost: 250, desc: "+4 tembus & bilah besar", apply: (s) => { s.pierce += 4; s.projScale = 1.25; } },
        { name: "Glaive Memantul", cost: 850, desc: "Bilah memantul otomatis antar monster!", apply: (s) => { s.projType = "glaive"; s.ricochet = 14; s.pierce = 16; } },
        { name: "M.O.A.R. Glaive", cost: 2100, desc: "Pantulan kilat + bilah orbit pelindung!", apply: (s) => { s.ricochet = 32; s.pierce = 34; s.cd = Math.max(6, Math.round(s.cd * 0.65)); s.orbitBlades = true; s.canPopLead = true; } },
      ],
      [
        { name: "Lempar Cepat", cost: 150, desc: "Kecepatan serang +22%", apply: (s) => { s.cd = Math.max(5, Math.round(s.cd * 0.78)); } },
        { name: "Putaran Kilat", cost: 230, desc: "Kecepatan serang +25%", apply: (s) => { s.cd = Math.max(5, Math.round(s.cd * 0.75)); } },
        { name: "Lengan Bionik", cost: 1000, desc: "Lemparan robotik 2× kecepatan!", apply: (s) => { s.cd = Math.max(5, Math.round(s.cd * 0.48)); s.moabBonus = 2; } },
        { name: "Turbo Plasma", cost: 2200, desc: "Badai bumerang plasma tembus Baja!", apply: (s) => { s.cd = Math.max(4, Math.round(s.cd * 0.62)); s.damage += 1; s.canPopLead = true; } },
      ],
      [
        { name: "Jarak Panjang", cost: 110, desc: "Jangkauan +22%", apply: (s) => { s.range *= 1.22; } },
        { name: "Bumerang Panas", cost: 250, desc: "Panas membara! Tembus Baja +1 dmg", apply: (s) => { s.canPopLead = true; s.damage += 1; s.hot = true; } },
        { name: "Kylie Berat", cost: 900, desc: "Bumerang bolak-balik menyapu garis!", apply: (s) => { s.projType = "kylie"; s.pierce += 12; s.damage += 1; } },
        { name: "Dorong Boss", cost: 2200, desc: "Dorong mundur Mini-Boss & Boss!", apply: (s) => { s.moabPush = true; s.moabBonus = 5; } },
      ],
    ],
  },

  tack: {
    id: "tack", name: "Menara Paku", role: "Mesin", cost: 250, surface: "land", footprint: 0.9,
    base: { range: 3.5, cd: 33, damage: 1, pierce: 1, projSpeed: 0.62, projType: "tack", tackCount: 8, canPopLead: false, canSeeCamo: false },
    tagline: "Turret steampunk 8 arah di tikungan!",
    paths: [
      [
        { name: "Tembak Cepat", cost: 140, desc: "Kecepatan +20%", apply: (s) => { s.cd = Math.max(6, Math.round(s.cd * 0.8)); } },
        { name: "Lebih Cepat", cost: 240, desc: "Kecepatan +25%", apply: (s) => { s.cd = Math.max(6, Math.round(s.cd * 0.76)); } },
        { name: "Paku Membara", cost: 560, desc: "Paku api 2 dmg, tembus Baja!", apply: (s) => { s.damage += 1; s.canPopLead = true; s.hot = true; } },
        { name: "Cincin Api", cost: 2000, desc: "Gelombang api 360° melelehkan kawanan!", apply: (s) => { s.projType = "firering"; s.damage += 3; s.pierce = 36; s.range *= 1.2; s.canPopLead = true; } },
      ],
      [
        { name: "Jarak Luas", cost: 110, desc: "Jangkauan +18%", apply: (s) => { s.range *= 1.18; } },
        { name: "Jarak Super", cost: 200, desc: "Jangkauan +20% & +1 tembus", apply: (s) => { s.range *= 1.2; s.pierce += 1; } },
        { name: "Bilah Gergaji", cost: 540, desc: "Gergaji tajam tembus 6 monster!", apply: (s) => { s.projType = "blade"; s.pierce += 5; } },
        { name: "Pusaran 16 Bilah", cost: 1800, desc: "16 gergaji menyapu seluruh tikungan!", apply: (s) => { s.tackCount = 16; s.pierce += 6; s.cd = Math.max(8, Math.round(s.cd * 0.72)); } },
      ],
      [
        { name: "10 Paku", cost: 120, desc: "10 paku segala arah", apply: (s) => { s.tackCount = Math.max(s.tackCount, 10); } },
        { name: "12 Paku", cost: 180, desc: "12 paku segala arah", apply: (s) => { s.tackCount = Math.max(s.tackCount, 12); } },
        { name: "Semprotan 16", cost: 440, desc: "16 paku padat sekaligus!", apply: (s) => { s.tackCount = 16; } },
        { name: "Overdrive", cost: 2150, desc: "Kecepatan 3× lipat! Mesin penghancur!", apply: (s) => { s.cd = Math.max(5, Math.round(s.cd * 0.36)); s.pierce += 1; s.damage += 1; } },
      ],
    ],
  },

  bomb: {
    id: "bomb", name: "Meriam Bajak", role: "Artileri", cost: 400, surface: "land", footprint: 0.95,
    base: { range: 5.1, cd: 43, damage: 1, pierce: 14, blastR: 2.1, projSpeed: 0.58, projType: "bomb", canPopLead: true, canSeeCamo: false, isExplosive: true },
    tagline: "Meriam ledak area penghancur Baja!",
    paths: [
      [
        { name: "Bom Besar", cost: 260, desc: "Radius ledakan +35%", apply: (s) => { s.blastR *= 1.35; s.pierce += 6; } },
        { name: "Bom Berat", cost: 490, desc: "+1 kerusakan ledakan", apply: (s) => { s.damage += 1; s.pierce += 6; } },
        { name: "Ledakan Raksasa", cost: 940, desc: "Radius besar + 3 kerusakan!", apply: (s) => { s.damage += 1; s.blastR *= 1.25; } },
        { name: "Bom Kejut Stun", cost: 2100, desc: "Melumpuhkan semua monster di radius!", apply: (s) => { s.stunTicks = 34; s.damage += 1; } },
      ],
      [
        { name: "Isi Cepat", cost: 210, desc: "Kecepatan tembak +25%", apply: (s) => { s.cd = Math.max(10, Math.round(s.cd * 0.75)); } },
        { name: "Peluncur Misil", cost: 340, desc: "Roket cepat + jarak luas", apply: (s) => { s.projType = "missile"; s.projSpeed = 0.86; s.range *= 1.18; } },
        { name: "Rudal Boss", cost: 800, desc: "+14 kerusakan ekstra ke Mini-Boss & Boss!", apply: (s) => { s.moabBonus = (s.moabBonus || 0) + 14; } },
        { name: "Pembunuh Boss", cost: 2300, desc: "+36 dmg ke Boss + ledakan kuat!", apply: (s) => { s.moabBonus = (s.moabBonus || 0) + 22; s.damage += 2; s.cd = Math.max(10, Math.round(s.cd * 0.78)); } },
      ],
      [
        { name: "Jarak Meriam", cost: 170, desc: "Jangkauan +20%", apply: (s) => { s.range *= 1.2; } },
        { name: "Bom Pecahan", cost: 270, desc: "8 serpihan tajam (tembus Hitam!)", apply: (s) => { s.frags = 8; } },
        { name: "Bom Kluster", cost: 750, desc: "6 bom mini berantai!", apply: (s) => { s.cluster = 6; } },
        { name: "Kluster Ganda", cost: 2050, desc: "8 ledakan ganda menyapu kawanan!", apply: (s) => { s.cluster = 8; s.recursive = true; s.damage += 1; } },
      ],
    ],
  },

  sniper: {
    id: "sniper", name: "Penembak Jitu", role: "Militer", cost: 350, surface: "land", footprint: 0.85,
    base: { range: 55, displayRange: 3.0, cd: 45, damage: 2, pierce: 1, projType: "sniper", canPopLead: false, canSeeCamo: false },
    tagline: "Jangkauan SELURUH PETA! Bidik Boss!",
    paths: [
      [
        { name: "Peluru Baja", cost: 300, desc: "4 dmg & hancurkan Baja!", apply: (s) => { s.damage = 4; s.canPopLead = true; } },
        { name: "Kaliber Besar", cost: 900, desc: "7 kerusakan sekali tembak!", apply: (s) => { s.damage = 7; } },
        { name: "Presisi Maut", cost: 1750, desc: "22 dmg! Hancurkan Keramik instan!", apply: (s) => { s.damage = 22; s.ceramicBonus = 12; } },
        { name: "Lumpuhkan Boss", cost: 3200, desc: "36 dmg + STUN Boss & Mini-Boss!", apply: (s) => { s.damage = 36; s.moabStun = 42; } },
      ],
      [
        { name: "Kacamata Malam", cost: 250, desc: "Deteksi Kamuflase +2 dmg!", apply: (s) => { s.canSeeCamo = true; s.camoBonus = 2; } },
        { name: "Peluru Shrapnel", cost: 400, desc: "5 pecahan tajam di belakang target!", apply: (s) => { s.shrapnel = 5; } },
        { name: "Peluru Memantul", cost: 1550, desc: "Memantul mengenai 3 monster terdekat!", apply: (s) => { s.sniperBounce = 3; } },
        { name: "Drop Pasokan", cost: 2450, desc: "+$240 bonus koin tiap akhir ronde!", apply: (s) => { s.sniperBounce = 4; s.endRoundCash = (s.endRoundCash || 0) + 240; s.cd = Math.max(6, Math.round(s.cd * 0.72)); } },
      ],
      [
        { name: "Tembak Cepat", cost: 320, desc: "Kecepatan tembak +30%", apply: (s) => { s.cd = Math.max(5, Math.round(s.cd * 0.7)); } },
        { name: "Lebih Cepat", cost: 360, desc: "Kecepatan tembak +30%", apply: (s) => { s.cd = Math.max(5, Math.round(s.cd * 0.7)); } },
        { name: "Semi-Otomatis", cost: 1750, desc: "3× kecepatan! Senapan mesin global!", apply: (s) => { s.cd = Math.max(4, Math.round(s.cd * 0.36)); } },
        { name: "Full Auto", cost: 2800, desc: "2× lebih cepat + bonus Boss!", apply: (s) => { s.cd = Math.max(3, Math.round(s.cd * 0.55)); s.moabBonus = 4; } },
      ],
    ],
  },

  alchemist: {
    id: "alchemist", name: "Alkemis Lendir", role: "Alkimia", cost: 240, surface: "land", footprint: 0.85,
    base: { range: 4.9, cd: 27, damage: 0, pierce: 1, projSpeed: 0.66, projType: "glue", slowFactor: 0.52, glueDuration: 220, glueSoak: false, glueDot: 0, glueSplash: 0, canGlueMoab: false, canPopLead: false, canSeeCamo: false },
    tagline: "Goblin alkemis! Perlambat & larutkan!",
    paths: [
      [
        { name: "Lendir Meresap", cost: 170, desc: "Menempel menembus semua lapisan!", apply: (s) => { s.glueSoak = true; } },
        { name: "Asam Korosif", cost: 270, desc: "Lelehkan 1 lapis/detik & tembus Baja!", apply: (s) => { s.glueDot = 1; s.glueDotRate = 28; s.canPopLead = true; } },
        { name: "Pelarut Monster", cost: 1200, desc: "Melelehkan 3 lapis/detik brutal!", apply: (s) => { s.glueDot = 2; s.glueDotRate = 15; s.damage = 1; } },
        { name: "Asam Pemusnah", cost: 2350, desc: "Asam super melenyapkan Keramik!", apply: (s) => { s.glueDot = 4; s.glueDotRate = 10; s.glueSplash = Math.max(s.glueSplash, 1.9); } },
      ],
      [
        { name: "Gumpal Besar", cost: 100, desc: "+2 tembus lendir", apply: (s) => { s.pierce += 2; } },
        { name: "Percikan Lendir", cost: 460, desc: "Memercik mengenai kerumunan!", apply: (s) => { s.glueSplash = 2.1; s.pierce += 3; } },
        { name: "Selang Cepat", cost: 1050, desc: "Semprotan 3× lebih cepat!", apply: (s) => { s.cd = Math.max(6, Math.round(s.cd * 0.36)); } },
        { name: "Hujan Asam", cost: 2050, desc: "Area masif + monster rentan +1 dmg!", apply: (s) => { s.glueSplash = 3.2; s.pierce += 12; s.glueVulnerability = 1; } },
      ],
      [
        { name: "Lendir Awet", cost: 110, desc: "Durasi 2× lebih lama", apply: (s) => { s.glueDuration = 420; } },
        { name: "Super Lengket", cost: 340, desc: "Perlambat monster hingga 75%!", apply: (s) => { s.slowFactor = 0.26; } },
        { name: "Lendir Boss", cost: 1450, desc: "Bisa memperlambat Mini-Boss & Boss!", apply: (s) => { s.canGlueMoab = true; s.slowFactor = 0.25; } },
        { name: "Lendir Stun", cost: 2250, desc: "Bekukan gerak + percikan luas!", apply: (s) => { s.canGlueMoab = true; s.stunTicks = 24; s.glueSplash = Math.max(s.glueSplash, 2.2); } },
      ],
    ],
  },

  frost: {
    id: "frost", name: "Penyihir Es", role: "Sihir Es", cost: 320, surface: "land", footprint: 0.9,
    base: { range: 4.1, cd: 38, damage: 1, pierce: 14, projType: "frostnova", freezeTicks: 46, brittleBonus: 0, canFreezeMoab: false, canPopLead: false, canSeeCamo: false },
    tagline: "Bekukan monster dalam kubus es 360°!",
    paths: [
      [
        { name: "Beku Dalam", cost: 190, desc: "Durasi beku +50% & tembus lapisan!", apply: (s) => { s.freezeTicks = 72; } },
        { name: "Es Baja", cost: 290, desc: "Bisa membekukan Baja & Kamuflase!", apply: (s) => { s.canPopLead = true; s.canSeeCamo = true; s.damage += 1; } },
        { name: "Es Rapuh", cost: 920, desc: "Monster beku menerima +2 kerusakan EKSTRA!", apply: (s) => { s.brittleBonus = 2; s.damage += 1; } },
        { name: "Super Rapuh", cost: 2350, desc: "Bekukan Boss & +4 kerusakan ekstra dari semua menara!", apply: (s) => { s.brittleBonus = 4; s.canFreezeMoab = true; s.cd = Math.max(14, Math.round(s.cd * 0.72)); } },
      ],
      [
        { name: "Sihir Cepat", cost: 160, desc: "Nova Es 25% lebih cepat", apply: (s) => { s.cd = Math.max(12, Math.round(s.cd * 0.75)); } },
        { name: "Aura Dingin", cost: 280, desc: "Jangkauan +25% & +10 target", apply: (s) => { s.range *= 1.25; s.pierce += 10; } },
        { name: "Badai Salju", cost: 1150, desc: "Aura es raksasa + 3 kerusakan!", apply: (s) => { s.range *= 1.32; s.damage += 2; s.pierce = 40; } },
        { name: "Nol Mutlak", cost: 2450, desc: "Bekukan seluruh kawanan & perlambat Boss!", apply: (s) => { s.range *= 1.28; s.freezeTicks = 95; s.canFreezeMoab = true; s.damage += 2; } },
      ],
      [
        { name: "Jarak Kristal", cost: 140, desc: "Jangkauan +22%", apply: (s) => { s.range *= 1.22; } },
        { name: "Serpihan Es", cost: 340, desc: "Melempar tombak es jarak jauh + nova!", apply: (s) => { s.icicleShot = true; s.range *= 1.2; } },
        { name: "Tombak Kriyo", cost: 1050, desc: "Tombak es ledak 4 dmg tiap serangan!", apply: (s) => { s.icicleShot = true; s.icicleDmg = 4; s.cd = Math.max(10, Math.round(s.cd * 0.7)); } },
        { name: "Penembus Boss", cost: 2500, desc: "Tombak es raksasa +16 dmg ke Boss & perlambat!", apply: (s) => { s.icicleShot = true; s.icicleDmg = 10; s.moabBonus = 16; s.canFreezeMoab = true; s.canPopLead = true; } },
      ],
    ],
  },

  tesla: {
    id: "tesla", name: "Menara Tesla", role: "Listrik", cost: 460, surface: "land", footprint: 0.92,
    base: { range: 5.4, cd: 28, damage: 2, chainCount: 4, chainRange: 3.4, projType: "lightning", stunTicks: 0, canPopLead: true, canSeeCamo: false },
    tagline: "Petir berantai menyambar banyak monster!",
    paths: [
      [
        { name: "Tegangan Tinggi", cost: 260, desc: "+2 lompatan petir (6 target)", apply: (s) => { s.chainCount += 2; } },
        { name: "Koil Ganda", cost: 420, desc: "+1 kerusakan & +2 lompatan!", apply: (s) => { s.damage += 1; s.chainCount += 2; } },
        { name: "Petir Berantai", cost: 1150, desc: "Menyambar 12 monster + jangkauan lompat luas!", apply: (s) => { s.chainCount = 12; s.chainRange = 4.8; s.damage += 1; } },
        { name: "Dewa Petir", cost: 2750, desc: "18 sambaran petir 7 dmg menghanguskan Boss!", apply: (s) => { s.chainCount = 18; s.damage = 7; s.moabBonus = 10; } },
      ],
      [
        { name: "Kapasitor Cepat", cost: 240, desc: "Kecepatan sambar +24%", apply: (s) => { s.cd = Math.max(6, Math.round(s.cd * 0.76)); } },
        { name: "Radar Elektro", cost: 340, desc: "Deteksi Kamuflase + jarak +20%!", apply: (s) => { s.canSeeCamo = true; s.range *= 1.2; } },
        { name: "Badai Plasma", cost: 1350, desc: "Sambar 2× cepat + ledakan plasma!", apply: (s) => { s.cd = Math.max(6, Math.round(s.cd * 0.55)); s.plasmaBlast = 1.8; } },
        { name: "Superkonduktor", cost: 2650, desc: "Laser petir non-stop + plasma masif!", apply: (s) => { s.cd = Math.max(5, Math.round(s.cd * 0.62)); s.damage += 2; s.plasmaBlast = 2.6; } },
      ],
      [
        { name: "Antena Luas", cost: 190, desc: "Jangkauan +22%", apply: (s) => { s.range *= 1.22; } },
        { name: "Kejut Listrik", cost: 380, desc: "Petir menyetrum & stun monster!", apply: (s) => { s.stunTicks = 18; } },
        { name: "Medan Magnet", cost: 1100, desc: "Stun lama + ekstra +8 dmg ke Boss!", apply: (s) => { s.stunTicks = 28; s.moabBonus = (s.moabBonus || 0) + 8; } },
        { name: "EMP Raksasa", cost: 2450, desc: "Stun Boss + bonus +20 dmg ke baja & Boss!", apply: (s) => { s.stunTicks = 36; s.canStunMoab = true; s.moabBonus = (s.moabBonus || 0) + 20; } },
      ],
    ],
  },

  dragon: {
    id: "dragon", name: "Naga Api", role: "Elemen Api", cost: 480, surface: "land", footprint: 0.95,
    base: { range: 5.0, cd: 16, damage: 1, pierce: 5, projSpeed: 0.64, projType: "fireball", burnDmg: 1, burnTicks: 90, blastR: 0, canPopLead: true, canSeeCamo: false },
    tagline: "Semburan api & efek bakar membara!",
    paths: [
      [
        { name: "Api Membara", cost: 240, desc: "+1 dmg & +3 tembus bola api", apply: (s) => { s.damage += 1; s.pierce += 3; } },
        { name: "Bakar Hebat", cost: 390, desc: "Efek bakar 2× lebih sakit & lama!", apply: (s) => { s.burnDmg = 2; s.burnTicks = 150; } },
        { name: "Napas Naga", cost: 1250, desc: "Semburan 3 bola api super cepat!", apply: (s) => { s.multiShot = 3; s.spread = 0.22; s.cd = Math.max(5, Math.round(s.cd * 0.65)); } },
        { name: "Inferno Phoenix", cost: 2800, desc: "5 semburan api + bakar brutal ke Boss!", apply: (s) => { s.multiShot = 5; s.damage += 2; s.burnDmg = 4; s.moabBonus = 8; } },
      ],
      [
        { name: "Bola Meledak", cost: 280, desc: "Bola api meledak area kecil!", apply: (s) => { s.blastR = 1.65; } },
        { name: "Deteksi Panas", cost: 340, desc: "Sensor termal deteksi Kamuflase!", apply: (s) => { s.canSeeCamo = true; s.range *= 1.18; } },
        { name: "Meteor Magma", cost: 1350, desc: "Ledakan meteor besar 4 dmg!", apply: (s) => { s.blastR = 2.6; s.damage += 3; } },
        { name: "Hujan Meteor", cost: 2700, desc: "Meteor raksasa + +18 dmg ke Boss!", apply: (s) => { s.blastR = 3.2; s.damage += 3; s.moabBonus = (s.moabBonus || 0) + 18; } },
      ],
      [
        { name: "Sayap Panjang", cost: 180, desc: "Jangkauan +24%", apply: (s) => { s.range *= 1.24; } },
        { name: "Api Cepat", cost: 290, desc: "Kecepatan sembur +28%", apply: (s) => { s.cd = Math.max(5, Math.round(s.cd * 0.72)); } },
        { name: "Tembok Api", cost: 1050, desc: "Ledakan cincin api membakar jalur!", apply: (s) => { s.fireWall = true; s.pierce += 8; } },
        { name: "Raja Naga", cost: 2500, desc: "Kecepatan kilat + tembus segala zirah!", apply: (s) => { s.cd = Math.max(4, Math.round(s.cd * 0.6)); s.damage += 2; s.moabBonus = (s.moabBonus || 0) + 10; } },
      ],
    ],
  },

  boat: {
    id: "boat", name: "Kapal Bajak", role: "Air", cost: 430, surface: "water", footprint: 1.05,
    base: { range: 5.8, cd: 26, damage: 1, pierce: 4, projSpeed: 0.72, projType: "dart", multiShot: 1, grapes: 0, hot: false, canPopLead: false, canSeeCamo: false },
    tagline: "Pasang di AIR! Meriam ganda & uang!",
    paths: [
      [
        { name: "Tembak Cepat", cost: 260, desc: "Kecepatan tembak +25%", apply: (s) => { s.cd = Math.max(5, Math.round(s.cd * 0.75)); } },
        { name: "Tembakan Ganda", cost: 400, desc: "2 panah bajak sekaligus!", apply: (s) => { s.multiShot = 2; s.spread = 0.14; } },
        { name: "Kapal Perusak", cost: 1550, desc: "Kecepatan 3× lipat!", apply: (s) => { s.cd = Math.max(4, Math.round(s.cd * 0.38)); } },
        { name: "Kapal Induk", cost: 3000, desc: "Luncurkan pesawat mini otomatis!", apply: (s) => { s.miniPlanes = 2; s.damage += 1; } },
      ],
      [
        { name: "Peluru Anggur", cost: 400, desc: "5 peluru anggur setiap tembakan!", apply: (s) => { s.grapes = 5; } },
        { name: "Anggur Api", cost: 440, desc: "Tembus Baja & membakar!", apply: (s) => { s.hot = true; s.canPopLead = true; s.damage += 1; } },
        { name: "Kapal Meriam", cost: 780, desc: "Tambah meriam bom ledak area!", apply: (s) => { s.boatBomb = true; s.canPopLead = true; } },
        { name: "Pengait Bajak", cost: 2150, desc: "Bonus +12 dmg ke Boss + 8 anggur!", apply: (s) => { s.moabBonus = 12; s.damage += 2; s.grapes = 8; } },
      ],
      [
        { name: "Jarak Laut", cost: 170, desc: "Jangkauan +20% & +1 tembus", apply: (s) => { s.range *= 1.2; s.pierce += 1; } },
        { name: "Sarang Gagak", cost: 320, desc: "Deteksi Kamuflase!", apply: (s) => { s.canSeeCamo = true; } },
        { name: "Kapal Dagang", cost: 1250, desc: "+$220 bonus koin akhir ronde!", apply: (s) => { s.endRoundCash = (s.endRoundCash || 0) + 220; } },
        { name: "Armada Kaya", cost: 2650, desc: "+$540 koin per ronde!", apply: (s) => { s.endRoundCash = (s.endRoundCash || 0) + 320; s.damage += 1; } },
      ],
    ],
  },

  farm: {
    id: "farm", name: "Tambang Kristal", role: "Ekonomi", cost: 580, surface: "land", footprint: 1.2,
    base: { range: 2.6, cd: 120, isFarm: true, bananasPerRound: 4, bananaValue: 28, autoCollect: false, endRoundCash: 0 },
    tagline: "Panen kristal emas = koin berlimpah!",
    paths: [
      [
        { name: "Panen +2", cost: 320, desc: "6 kristal per ronde", apply: (s) => { s.bananasPerRound = 6; } },
        { name: "Panen +4", cost: 490, desc: "8 kristal per ronde", apply: (s) => { s.bananasPerRound = 8; } },
        { name: "Tambang Besar", cost: 1550, desc: "14 kristal per ronde!", apply: (s) => { s.bananasPerRound = 14; } },
        { name: "Pabrik Emas", cost: 3200, desc: "Peti emas bernilai $120/peti!", apply: (s) => { s.bananasPerRound = 8; s.bananaValue = 120; } },
      ],
      [
        { name: "Kristal Awet", cost: 220, desc: "Bertahan 2× lebih lama", apply: (s) => { s.bananaLifeMult = 2; } },
        { name: "Kristal Murni", cost: 600, desc: "Nilai kristal +40%!", apply: (s) => { s.bananaValue = Math.round(s.bananaValue * 1.4); } },
        { name: "Bank Kerajaan", cost: 1850, desc: "Otomatis +$400 tiap ronde!", apply: (s) => { s.autoCollect = true; s.endRoundCash += 400; s.bananasPerRound = 0; } },
        { name: "Brankas Sultan", cost: 3300, desc: "Otomatis +$860 tiap ronde!", apply: (s) => { s.endRoundCash += 460; } },
      ],
      [
        { name: "Pungut Otomatis", cost: 200, desc: "Kristal otomatis masuk saldo!", apply: (s) => { s.autoCollect = true; } },
        { name: "Jual Tinggi", cost: 250, desc: "Harga jual 85% + nilai +15%", apply: (s) => { s.sellBonus = 0.85; s.bananaValue = Math.round(s.bananaValue * 1.15); } },
        { name: "Pasar Sentral", cost: 1500, desc: "Auto-bayar $340/ronde!", apply: (s) => { s.autoCollect = true; s.endRoundCash += 340; s.bananasPerRound = 0; } },
        { name: "Bursa Dunia", cost: 3100, desc: "Auto-bayar $780/ronde + +4 nyawa!", apply: (s) => { s.endRoundCash += 440; s.healLives = 4; } },
      ],
    ],
  },
};

// ----------------------------------------------------------------------------
// PvP BATTLE RUSH CATALOG (BLOONS TD BATTLES 2 ECO & RUSH SYSTEM)
// ----------------------------------------------------------------------------
export const PVP_RUSHES = [
  { key: "Z", id: "rush_yellow", name: "Kawanan Cepat",   cost: 80,   ecoDelta: 16,   kind: "yellow",   count: 6, mods: {}, color: "#EAB308" },
  { key: "X", id: "rush_rainbow",name: "Pasukan Pelangi", cost: 220,  ecoDelta: 36,   kind: "rainbow",  count: 4, mods: {}, color: "#F97316" },
  { key: "C", id: "rush_camo",   name: "Kamuflase Baja",  cost: 340,  ecoDelta: 44,   kind: "lead",     count: 4, mods: { camo: true }, color: "#15803D" },
  { key: "V", id: "rush_ceramic",name: "Serbuan Keramik", cost: 520,  ecoDelta: 65,   kind: "ceramic",  count: 4, mods: {}, color: "#B45309" },
  { key: "B", id: "rush_mini",   name: "Kirim Mini-Boss", cost: 920,  ecoDelta: 90,   kind: "miniboss", count: 1, mods: { fortified: true }, color: "#D97706" },
  { key: "N", id: "rush_moab",   name: "SERBUAN M.O.A.B.",cost: 1650, ecoDelta: -100, kind: "moab",     count: 1, mods: {}, color: "#0284C7" },
];

// ----------------------------------------------------------------------------
// 20-ROUND JOURNEY CAMPAIGN PER BIOME (R10 MINI-BOSS + R20 FINAL BIOME BOSS!)
// ----------------------------------------------------------------------------
export function campaignBossScale(stage) {
  const openingStages = Math.min(5, Math.max(0, stage - 1));
  return 1 + openingStages * .14 + 2.8 * Math.log1p(Math.max(0, stage - 6) / 18) / Math.log1p(994 / 18);
}

export function getRoundSpec(roundNum, mapDef) {
  const rawStage = mapDef ? mapDef.stageNum : 1;
  const stageScale = rawStage <= 6 ? rawStage : Math.min(8, 2 + Math.floor(Math.log2(rawStage)));
  const mbName = mapDef ? mapDef.miniBossName : "Mini-Boss";
  const bName = mapDef ? mapDef.bossName : "Boss Raksasa";
  const bossKind = mapDef ? mapDef.bossKind : "moab";
  const biomeHasRegrow = mapDef && (mapDef.theme === "swamp" || mapDef.theme === "sakura");
  const biomeHasCamo = mapDef && (mapDef.theme === "glacier" || mapDef.theme === "swamp" || mapDef.theme === "sakura" || mapDef.theme === "cosmic");

  const table = [
    { hint: "18× Kawanan Merah — Pemanasan!", reward: 110, groups: [{ k: "red", n: 18, iv: 17 }] },
    { hint: "26× Merah & 8× Biru (2 lapis)", reward: 115, groups: [{ k: "red", n: 20, iv: 13 }, { k: "blue", n: 8, iv: 16 }] },
    { hint: "Gelombang Biru & Hijau (3 lapis)", reward: 125, groups: [{ k: "blue", n: 14, iv: 13 }, { k: "green", n: 10, iv: 16 }] },
    { hint: "Kawanan Kuning sangat cepat!", reward: 135, groups: [{ k: "green", n: 14, iv: 13 }, { k: "yellow", n: 10, iv: 15 }] },
    { hint: "Pink kilat + Hitam kebal bom!", reward: 145, groups: [{ k: "pink", n: 14, iv: 12 }, { k: "black", n: 6, iv: 20 }] },
    { hint: "❤️ Monster Regrow tumbuh kembali!", reward: 155, groups: [{ k: "green", n: 14, iv: 13, regrow: true }, { k: "yellow", n: 12, iv: 14 }] },
    { hint: "⚠️ KAMUFLASE! Gunakan Mata Elang / Tesla Radar / Penyihir Es!", reward: 165, groups: [{ k: "green", n: 12, iv: 13, camo: true }, { k: "pink", n: 12, iv: 12 }] },
    { hint: "⚠️ MONSTER BAJA! Kebal panah! Pakai Bom / Tesla / Naga Api!", reward: 180, groups: [{ k: "lead", n: 8 + stageScale, iv: 20 }, { k: "zebra", n: 8, iv: 16 }] },
    { hint: "Pelangi & Keramik menjelang Mini-Boss!", reward: 200, groups: [{ k: "rainbow", n: 9, iv: 16 }, { k: "ceramic", n: 4 + stageScale, iv: 24 }] },
    {
      hint: `👑 MINI-BOSS RONDE 10: ${mbName}!`,
      reward: 320,
      miniBoss: true,
      groups: [
        { k: "miniboss", n: 1, iv: 1, fortified: stageScale >= 4 },
        { k: "rainbow", n: 6 + stageScale, iv: 18, regrow: biomeHasRegrow },
      ],
    },
    { hint: "Gelombang Zebra & Putih Kebal Es!", reward: 220, groups: [{ k: "white", n: 14, iv: 12 }, { k: "zebra", n: 12, iv: 14 }] },
    { hint: "⚠️ Kamuflase Pink & Pelangi!", reward: 235, groups: [{ k: "pink", n: 16, iv: 9, camo: true }, { k: "rainbow", n: 10, iv: 14 }] },
    { hint: "Serbuan Baja Zirah & Keramik!", reward: 255, groups: [{ k: "lead", n: 12, iv: 14, fortified: true }, { k: "ceramic", n: 8, iv: 18 }] },
    { hint: "Regrow Pelangi — hancurkan cepat dengan Naga Api / Tesla!", reward: 270, groups: [{ k: "rainbow", n: 12, iv: 13, regrow: true }, { k: "ceramic", n: 8, iv: 18 }] },
    { hint: "🚨 Pengintai M.O.A.B. + Pengawal!", reward: 340, boss: true, groups: [{ k: "moab", n: 1, iv: 1 }, { k: "ceramic", n: 8, iv: 16, camo: biomeHasCamo }] },
    { hint: "Kamuflase Baja & Keramik Rapat!", reward: 300, groups: [{ k: "lead", n: 10, iv: 16, camo: true }, { k: "ceramic", n: 14, iv: 13 }] },
    { hint: "2× Mini-Boss Pengawal!", reward: 360, miniBoss: true, groups: [{ k: "miniboss", n: 2, iv: 70 }, { k: "rainbow", n: 14, iv: 11 }] },
    { hint: "2× M.O.A.B. Formasi Tempur!", reward: 400, boss: true, groups: [{ k: "moab", n: 2, iv: 75 }, { k: "ceramic", n: 14, iv: 12, fortified: stageScale >= 3 }] },
    { hint: "Gelombang Pengawal Terakhir Sebelum Boss!", reward: 440, boss: true, groups: [{ k: "moab", n: 2 + (stageScale >= 4 ? 1 : 0), iv: 58 }, { k: "ceramic", n: 16, iv: 10, regrow: biomeHasRegrow }] },
    {
      hint: `💀 BOSS UTAMA RONDE 20: ${bName}!`,
      reward: 700,
      boss: true,
      groups: [
        { k: bossKind, n: 1, iv: 1, fortified: stageScale >= 6 },
        { k: "miniboss", n: stageScale >= 3 ? 2 : 1, iv: 85 },
        { k: "ceramic", n: 10 + stageScale * 2, iv: 14 },
      ],
    },
  ];

  if (roundNum <= table.length) return table[roundNum - 1];
  const extra = roundNum - table.length;
  return {
    hint: `🔥 Freeplay Ronde ${roundNum}: Badai Boss & Mini-Boss!`,
    reward: 480 + extra * 40,
    boss: true,
    groups: [
      { k: extra >= 4 ? "bad" : extra >= 2 ? "zomg" : "bfb", n: 1 + Math.floor(extra / 3), iv: 80 },
      { k: "moab", n: 2 + extra, iv: Math.max(24, 52 - extra * 3), fortified: extra >= 2 },
      { k: "ceramic", n: 14 + extra * 3, iv: 10, camo: extra % 2 === 0 },
    ],
  };
}

export function computeTowerStats(tower) {
  const def = TOWERS[tower.kind];
  const s = { ...def.base };
  if (tower.kind === "hero") {
    const lv = tower.level || 1;
    if (lv >= 2) s.pierce += 1;
    if (lv >= 4) { s.range *= 1.22; s.projSpeed *= 1.18; }
    if (lv >= 5) s.canSeeCamo = true;
    if (lv >= 6) { s.multiShot = 2; s.spread = 0.14; }
    if (lv >= 8) { s.explosiveEvery = 3; s.canPopLead = true; }
    if (lv >= 9) s.moabMult = 3;
    if (lv >= 10) { s.cd = Math.round(s.cd * 0.65); s.damage = 2; }
    return s;
  }
  const tiers = tower.tiers || [0, 0, 0];
  for (let p = 0; p < 3; p++) {
    for (let t = 0; t < tiers[p]; t++) {
      def.paths[p][t].apply(s);
    }
  }
  return s;
}

export function canUpgradePath(tower, pathIdx) {
  if (tower.kind === "hero") return { ok: false, reason: "HERO" };
  const tiers = tower.tiers;
  const cur = tiers[pathIdx];
  if (cur >= 4) return { ok: false, reason: "MAX" };
  const activeOtherPaths = [0, 1, 2].filter((i) => i !== pathIdx && tiers[i] > 0);
  if (cur === 0 && activeOtherPaths.length >= 2) return { ok: false, reason: "TERKUNCI" };
  const hasHighOther = [0, 1, 2].some((i) => i !== pathIdx && tiers[i] >= 3);
  if (cur >= 2 && hasHighOther) return { ok: false, reason: "TERKUNCI" };
  return { ok: true, upgrade: TOWERS[tower.kind].paths[pathIdx][cur] };
}
