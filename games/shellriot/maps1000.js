// ============================================================================
// SHELLRIOT TD — 1,000 UNIQUE DETERMINISTIC 3D MAPS & 10 BIOMES GENERATOR
// 100 Chapters × 10 Stages = 1,000 Playable Maps • Candy Crush World Journey
// ============================================================================

export const TOTAL_STAGES = 1000;
export const STAGES_PER_CHAPTER = 10;
export const TOTAL_CHAPTERS = TOTAL_STAGES / STAGES_PER_CHAPTER;

export const BIOME_THEMES = [
  {
    id: "meadow",
    name: "Padang Kincir",
    region: "Desa Kincir Angin",
    theme: "meadow",
    monsterFamily: "slime",
    monsterSummary: "Slime Balon, Kumbang Zirah",
    miniBosses: ["Raja Kumbang Besi", "Ksatria Daun", "Golem Jerami"],
    bosses: ["Zeppelin M.O.A.B. Padang", "Raja Kincir Besi", "Kapal Angin Raksasa"],
    badgeColor: "#22C55E",
    sky: "#62C8F8",
    props: ["windmill", "cottage", "oak", "pine", "rock"],
    landmarks: ["Lembah Hijau", "Bukit Kincir", "Jembatan Kayu", "Kebun Bunga", "Padang Angin", "Hulu Sungai", "Teras Rumput", "Ladang Emas", "Batas Desa", "Gerbang Padang"],
  },
  {
    id: "tropical",
    name: "Laguna Teratai",
    region: "Kepulauan Mercusuar",
    theme: "tropical",
    monsterFamily: "crab",
    monsterSummary: "Kepiting Cangkang, Ubur-Ubur Kilat",
    miniBosses: ["Gurita Karang Raksasa", "Kepiting Baja", "Hiu Pasir"],
    bosses: ["Kapal Udara Kraken", "Leviathan Karang", "Armada Bajak Teratai"],
    badgeColor: "#06B6D4",
    sky: "#47BDF2",
    props: ["lighthouse", "palm", "rock"],
    landmarks: ["Teluk Pirus", "Pantai Teratai", "Pulau Karang", "Tanjung Palem", "Laguna Biru", "Dermaga Ombak", "Atol Mutiara", "Selat Bening", "Cekungan Pasang", "Mercusuar Tua"],
  },
  {
    id: "volcano",
    name: "Lembah Magma",
    region: "Kaldera Naga Api",
    theme: "volcano",
    monsterFamily: "imp",
    monsterSummary: "Imp Api, Golem Lava, Naga Mini",
    miniBosses: ["Titan Obsidian", "Iblis Bara", "Salamander Baja"],
    bosses: ["Naga Magma B.F.B.", "Kaisar Kaldera", "Benteng Lahar"],
    badgeColor: "#F97316",
    sky: "#5C261A",
    props: ["volcanoRock", "crystalRed"],
    landmarks: ["Kawah Bara", "Jembatan Basalt", "Sungai Lahar", "Jurang Abu", "Puncak Obsidian", "Sarang Imp", "Lubang Magma", "Batu Membara", "Lereng Api", "Tahta Kaldera"],
  },
  {
    id: "glacier",
    name: "Puncak Salju",
    region: "Gletser Kristal Beku",
    theme: "glacier",
    monsterFamily: "yeti",
    monsterSummary: "Yeti Lincah, Roh Es Kamuflase",
    miniBosses: ["Beruang Gletser", "Panglima Yeti", "Golem Es"],
    bosses: ["Kapal Beku Leviathan", "Raja Badai Salju", "Benteng Gletser"],
    badgeColor: "#38BDF8",
    sky: "#9ADAF8",
    props: ["snowPine", "iceSpire"],
    landmarks: ["Lembah Salju", "Tebing Es", "Danau Beku", "Jalur Yeti", "Puncak Badai", "Gua Kristal", "Hutan Pinus Es", "Dataran Frost", "Celah Gletser", "Mahkota Salju"],
  },
  {
    id: "swamp",
    name: "Rawa Kristal",
    region: "Hutan Jamur Bercahaya",
    theme: "swamp",
    monsterFamily: "shroom",
    monsterSummary: "Lendir Jamur Regrow, Peri Bayangan",
    miniBosses: ["Ratu Lendir Regrow", "Penjaga Spora", "Hydra Rawa"],
    bosses: ["Induk Kristal Z.O.M.G.", "Tuan Rawa Ungu", "Bunga Spora Raksasa"],
    badgeColor: "#A855F7",
    sky: "#3B2863",
    props: ["giantShroom", "crystalPurple"],
    landmarks: ["Rawa Neon", "Hutan Jamur", "Kolam Spora", "Kabut Ungu", "Akar Kristal", "Pulau Lendir", "Jalur Bayangan", "Telaga Berpendar", "Gua Jamur", "Jantung Rawa"],
  },
  {
    id: "citadel",
    name: "Benteng Langit",
    region: "Tahta Kaisar Aether",
    theme: "citadel",
    monsterFamily: "drone",
    monsterSummary: "Drone Baja, Ksatria Awan, Golem Emas",
    miniBosses: ["Penjaga Aether", "Ksatria Surya", "Drone Komandan"],
    bosses: ["Kaisar Langit B.A.D.", "Kapal Induk Aether", "Titan Cakrawala"],
    badgeColor: "#FACC15",
    sky: "#7DC8FA",
    props: ["pillarGold"],
    landmarks: ["Gerbang Awan", "Pelataran Emas", "Menara Aether", "Jembatan Langit", "Balai Surya", "Taman Marmer", "Benteng Timur", "Pilar Abadi", "Sayap Cakrawala", "Tahta Langit"],
  },
  {
    id: "desert",
    name: "Gurun Firaun",
    region: "Bukit Pasir & Oasis Emas",
    theme: "desert",
    monsterFamily: "crab",
    monsterSummary: "Kalajengking Pasir, Mumi Zirah",
    miniBosses: ["Sphinx Besi", "Kalajengking Raja", "Penjaga Piramida"],
    bosses: ["Kapal Pasir Firaun", "Naga Badai Gurun", "Kolosus Piramida"],
    badgeColor: "#EAB308",
    sky: "#F5C06A",
    props: ["pyramid", "cactus", "rock"],
    landmarks: ["Bukit Pasir", "Oasis Kurma", "Lembah Piramida", "Ngarai Emas", "Kaki Sphinx", "Jalur Kafilah", "Sumur Firaun", "Gurun Panas", "Kuil Pasir", "Makam Raja"],
  },
  {
    id: "sakura",
    name: "Hutan Sakura",
    region: "Kuil Musim Semi & Sungai Koi",
    theme: "sakura",
    monsterFamily: "slime",
    monsterSummary: "Roh Kelopak, Ninja Bayangan Kamuflase",
    miniBosses: ["Shogun Tengu", "Oni Gerbang Merah", "Rubah Ekor Sembilan"],
    bosses: ["Naga Kelopak B.F.B.", "Kapal Kuil Langit", "Kaisar Sakura"],
    badgeColor: "#F472B6",
    sky: "#F9B8D0",
    props: ["sakuraTree", "torii", "rock"],
    landmarks: ["Gerbang Torii", "Jembatan Koi", "Taman Kelopak", "Bukit Kuil", "Aliran Musim Semi", "Lorong Lentera", "Kolam Teratai Pink", "Teras Bambu", "Hutan Pagi", "Puncak Sakura"],
  },
  {
    id: "clockwork",
    name: "Kota Jam Uap",
    region: "Metropolis Roda Gigi Perunggu",
    theme: "clockwork",
    monsterFamily: "drone",
    monsterSummary: "Automaton Perunggu, Balon Baja Uap",
    miniBosses: ["Golem Roda Gigi", "Inspektur Uap", "Lokomotif Besi"],
    bosses: ["Dirigible Steampunk Z.O.M.G.", "Raja Jam Raksasa", "Benteng Perunggu"],
    badgeColor: "#D97706",
    sky: "#8C6D53",
    props: ["gearTower", "pillarGold", "rock"],
    landmarks: ["Alun-Alun Uap", "Jembatan Perunggu", "Menara Loncat", "Pabrik Jam", "Rel Piston", "Gudang Roda Gigi", "Terowongan Uap", "Menara Detik", "Bengkel Agung", "Jantung Jam"],
  },
  {
    id: "cosmic",
    name: "Jurang Kosmik",
    region: "Nebula Bintang & Jembatan Astral",
    theme: "cosmic",
    monsterFamily: "yeti",
    monsterSummary: "Roh Nebula, Meteor Keramik, Penjelajah Void",
    miniBosses: ["Archon Bintang", "Penjaga Nebula", "Titan Komet"],
    bosses: ["Dreadnought Kosmik B.A.D.", "Raja Galaksi", "Entitas Nebula"],
    badgeColor: "#818CF8",
    sky: "#15193B",
    props: ["nebulaCrystal", "crystalPurple"],
    landmarks: ["Jembatan Bintang", "Sabuk Komet", "Teras Nebula", "Orbit Kristal", "Gerbang Astral", "Pulau Meteor", "Cakrawala Ungu", "Menara Galaksi", "Celah Waktu", "Singgasana Kosmik"],
  },
];

// Handcrafted signature Stages 1..6 (preserved 100% for backward compatibility!)
export const SIGNATURE_MAPS = {
  meadow: {
    id: "meadow",
    stageNum: 1,
    name: "Padang Kincir",
    subtitle: "Desa Kincir Angin",
    difficulty: "Mudah",
    theme: "meadow",
    monsterFamily: "slime",
    monsterSummary: "Slime Balon, Kumbang Zirah",
    miniBossName: "Raja Kumbang Besi",
    bossName: "Zeppelin M.O.A.B. Padang",
    bossKind: "moab",
    badgeColor: "#22C55E",
    sky: "#62C8F8",
    waypoints: [
      [-17.5, -2.2], [-11.0, -2.2], [-10.2, -7.2], [-3.5, -7.4],
      [-3.0, 4.6], [-10.2, 4.8], [-10.0, 8.6], [4.2, 8.4],
      [4.5, -5.6], [10.8, -5.4], [11.0, 3.8], [17.5, 3.8],
    ],
    waterZones: [
      { x: 0.7, z: -1.8, rx: 2.35, rz: 2.05 },
      { x: -13.6, z: 3.4, rx: 2.1, rz: 2.4 },
    ],
    obstacles: [
      { x: -14.2, z: -7.8, r: 1.7, kind: "windmill" },
      { x: 14.2, z: -7.5, r: 1.8, kind: "cottage" },
      { x: 14.5, z: 8.2, r: 1.5, kind: "oak" },
      { x: -14.8, z: 8.6, r: 1.4, kind: "oak" },
      { x: 7.6, z: -8.6, r: 1.2, kind: "pine" },
      { x: 7.7, z: 0.2, r: 0.95, kind: "rock" },
    ],
  },
  lotus: {
    id: "lotus",
    stageNum: 2,
    name: "Laguna Teratai",
    subtitle: "Kepulauan Mercusuar",
    difficulty: "Mudah+",
    theme: "tropical",
    monsterFamily: "crab",
    monsterSummary: "Kepiting Cangkang, Ubur-Ubur Kilat",
    miniBossName: "Gurita Karang Raksasa",
    bossName: "Kapal Udara Kraken",
    bossKind: "moab",
    badgeColor: "#06B6D4",
    sky: "#47BDF2",
    waypoints: [
      [-17.5, 5.2], [-10.8, 5.2], [-9.8, -4.8], [-3.2, -5.2],
      [-2.8, 4.4], [3.8, 4.8], [4.2, -5.4], [10.8, -5.2],
      [11.2, 5.6], [17.5, 5.6],
    ],
    waterZones: [
      { x: -6.5, z: 0.2, rx: 2.25, rz: 3.2 },
      { x: 7.5, z: 0.3, rx: 2.25, rz: 3.3 },
      { x: 0.6, z: -8.2, rx: 3.8, rz: 1.8 },
      { x: 0.6, z: 8.6, rx: 4.0, rz: 1.8 },
    ],
    obstacles: [
      { x: 14.6, z: -7.4, r: 1.8, kind: "lighthouse" },
      { x: -14.4, z: -6.8, r: 1.4, kind: "palm" },
      { x: -14.5, z: 8.8, r: 1.3, kind: "palm" },
      { x: 14.8, z: 9.0, r: 1.3, kind: "palm" },
      { x: -6.6, z: -8.5, r: 1.2, kind: "palm" },
      { x: 7.6, z: 8.8, r: 1.2, kind: "rock" },
    ],
  },
  volcano: {
    id: "volcano",
    stageNum: 3,
    name: "Lembah Magma",
    subtitle: "Kaldera Naga Api",
    difficulty: "Sedang",
    theme: "volcano",
    monsterFamily: "imp",
    monsterSummary: "Imp Api, Golem Lava, Naga Mini",
    miniBossName: "Titan Obsidian",
    bossName: "Naga Magma B.F.B.",
    bossKind: "bfb",
    badgeColor: "#F97316",
    sky: "#5C261A",
    waypoints: [
      [-17.5, -6.0], [-4.5, -6.0], [-4.0, 2.2], [-11.5, 2.5],
      [-11.2, 7.6], [3.5, 7.4], [3.8, -4.5], [10.8, -4.2],
      [11.0, 5.2], [17.5, 5.2],
    ],
    waterZones: [
      { x: 0.0, z: -1.8, rx: 2.2, rz: 2.3 },
      { x: 7.4, z: 1.4, rx: 2.1, rz: 2.4 },
    ],
    obstacles: [
      { x: -13.8, z: -2.0, r: 1.5, kind: "volcanoRock" },
      { x: 14.5, z: -7.5, r: 1.8, kind: "volcanoRock" },
      { x: -8.0, z: -9.4, r: 1.3, kind: "crystalRed" },
      { x: 7.5, z: -8.8, r: 1.3, kind: "crystalRed" },
      { x: 14.4, z: 8.6, r: 1.4, kind: "volcanoRock" },
    ],
  },
  glacier: {
    id: "glacier",
    stageNum: 4,
    name: "Puncak Salju",
    subtitle: "Gletser Kristal Beku",
    difficulty: "Sedang+",
    theme: "glacier",
    monsterFamily: "yeti",
    monsterSummary: "Yeti Lincah, Roh Es Kamuflase",
    miniBossName: "Beruang Gletser",
    bossName: "Kapal Beku Leviathan",
    bossKind: "bfb",
    badgeColor: "#38BDF8",
    sky: "#9ADAF8",
    waypoints: [
      [-17.5, 0.2], [-9.2, 0.2], [-8.8, -6.8], [1.5, -6.8],
      [2.0, 6.2], [-7.5, 6.4], [-7.2, 9.2], [9.5, 9.0],
      [9.8, -5.2], [17.5, -5.2],
    ],
    waterZones: [
      { x: -3.5, z: -1.5, rx: 2.6, rz: 2.2 },
      { x: 13.8, z: 2.4, rx: 2.4, rz: 2.8 },
    ],
    obstacles: [
      { x: -14.2, z: -7.2, r: 1.5, kind: "snowPine" },
      { x: 6.0, z: -8.8, r: 1.3, kind: "iceSpire" },
      { x: 5.8, z: 1.2, r: 1.2, kind: "iceSpire" },
      { x: -14.0, z: 6.5, r: 1.4, kind: "snowPine" },
      { x: 14.2, z: 8.4, r: 1.4, kind: "snowPine" },
    ],
  },
  swamp: {
    id: "swamp",
    stageNum: 5,
    name: "Rawa Kristal",
    subtitle: "Hutan Jamur Bercahaya",
    difficulty: "Sulit",
    theme: "swamp",
    monsterFamily: "shroom",
    monsterSummary: "Lendir Jamur Regrow, Peri Bayangan",
    miniBossName: "Ratu Lendir Regrow",
    bossName: "Induk Kristal Z.O.M.G.",
    bossKind: "zomg",
    badgeColor: "#A855F7",
    sky: "#3B2863",
    waypoints: [
      [-17.5, -6.2], [9.5, -6.2], [11.5, -3.2], [9.5, 0.2],
      [-8.5, 0.2], [-10.5, 3.6], [-8.5, 6.8], [10.5, 6.8], [17.5, 6.8],
    ],
    waterZones: [
      { x: 13.8, z: 2.2, rx: 2.5, rz: 2.7 },
      { x: -13.6, z: -1.8, rx: 2.3, rz: 2.4 },
    ],
    obstacles: [
      { x: 0.5, z: -3.0, r: 1.35, kind: "giantShroom" },
      { x: 0.5, z: 3.5, r: 1.35, kind: "giantShroom" },
      { x: -14.5, z: 8.5, r: 1.4, kind: "giantShroom" },
      { x: 14.8, z: -8.2, r: 1.5, kind: "crystalPurple" },
      { x: -6.5, z: -9.2, r: 1.3, kind: "crystalPurple" },
    ],
  },
  citadel: {
    id: "citadel",
    stageNum: 6,
    name: "Benteng Langit",
    subtitle: "Tahta Kaisar Aether",
    difficulty: "Master",
    theme: "citadel",
    monsterFamily: "drone",
    monsterSummary: "Drone Baja, Ksatria Awan, Golem Emas",
    miniBossName: "Penjaga Aether",
    bossName: "Kaisar Langit B.A.D.",
    bossKind: "bad",
    badgeColor: "#FACC15",
    sky: "#7DC8FA",
    waypoints: [
      [-17.5, 4.5], [-8.0, 4.5], [-7.5, -5.8], [0.5, -5.8],
      [1.0, 4.8], [8.5, 4.8], [9.0, -5.6], [17.5, -5.6],
    ],
    waterZones: [
      { x: -3.4, z: -0.4, rx: 2.1, rz: 2.5 },
      { x: 4.8, z: -0.4, rx: 2.1, rz: 2.5 },
    ],
    obstacles: [
      { x: -13.5, z: -6.8, r: 1.5, kind: "pillarGold" },
      { x: 13.8, z: 5.5, r: 1.5, kind: "pillarGold" },
      { x: -13.8, z: 8.6, r: 1.3, kind: "pillarGold" },
      { x: 4.5, z: -8.6, r: 1.3, kind: "pillarGold" },
    ],
  },
};

const SIGNATURE_LIST = ["meadow", "lotus", "volcano", "glacier", "swamp", "citadel"];

// Fast deterministic PRNG (Mulberry32)
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 10 distinct path archetypes guaranteeing rich variety across all 1,000 stages
function buildPathArchetype(archIdx, rand) {
  const jx = (s = 1.4) => (rand() - 0.5) * 2 * s;
  const jz = (s = 1.2) => (rand() - 0.5) * 2 * s;
  let pts;
  switch (archIdx % 10) {
    case 0: // Classic Twin-Wave Serpentine
      pts = [
        [-17.5, -5.5 + jz(1)], [-10.0 + jx(1), -5.5 + jz(0.8)], [-9.5 + jx(0.8), 5.8 + jz(0.8)],
        [-2.0 + jx(1), 5.8 + jz(0.8)], [-1.5 + jx(0.8), -5.8 + jz(0.8)], [6.0 + jx(1), -5.8 + jz(0.8)],
        [6.5 + jx(0.8), 5.5 + jz(0.8)], [12.5 + jx(0.8), 5.5 + jz(0.8)], [17.5, 2.5 + jz(1.2)],
      ];
      break;
    case 1: // Horizontal Ribbon Switchback (3 tiers)
      pts = [
        [-17.5, -7.0 + jz(0.7)], [10.0 + jx(1.2), -7.0 + jz(0.7)], [11.5 + jx(0.6), -1.2 + jz(0.6)],
        [-9.5 + jx(1.2), -0.8 + jz(0.7)], [-11.0 + jx(0.6), 5.8 + jz(0.7)], [10.5 + jx(1.2), 6.2 + jz(0.7)],
        [17.5, 6.0 + jz(0.8)],
      ];
      break;
    case 2: // Grand Fortress Coil
      pts = [
        [-17.5, 7.2], [11.5 + jx(1), 7.2 + jz(0.6)], [12.0 + jx(0.8), -6.8 + jz(0.6)],
        [-10.5 + jx(1), -6.8 + jz(0.6)], [-10.0 + jx(0.8), 2.5 + jz(0.8)], [5.2 + jx(1), 2.5 + jz(0.8)],
        [5.2 + jx(0.8), -2.2 + jz(0.6)], [-4.2 + jx(0.8), -2.2 + jz(0.6)], [-4.2, -9.2], [17.5, -8.8],
      ];
      break;
    case 3: // Canyon Zigzag
      pts = [
        [-17.5, -1.5 + jz(1)], [-11.5, -7.2 + jz(0.8)], [-6.2 + jx(0.8), 6.2 + jz(0.8)],
        [0.0 + jx(0.9), -6.8 + jz(0.8)], [6.2 + jx(0.8), 6.4 + jz(0.8)], [12.0 + jx(0.7), -5.5 + jz(0.8)],
        [17.5, 1.5 + jz(1)],
      ];
      break;
    case 4: // Double U-Bend Arena
      pts = [
        [-17.5, -6.2], [-3.2 + jx(0.9), -6.2 + jz(0.7)], [-2.8 + jx(0.7), 6.8 + jz(0.7)],
        [-11.5 + jx(0.8), 6.8 + jz(0.7)], [-11.2, 0.8 + jz(0.7)], [4.2 + jx(0.9), 0.8 + jz(0.7)],
        [4.5 + jx(0.7), -6.4 + jz(0.7)], [12.2 + jx(0.8), -6.4 + jz(0.7)], [12.0, 5.8 + jz(0.7)], [17.5, 5.8],
      ];
      break;
    case 5: // Crown Loop
      pts = [
        [-17.5, 4.5 + jz(0.8)], [-10.5 + jx(0.8), 4.5], [-10.0, -6.5 + jz(0.7)],
        [10.2 + jx(0.9), -6.5 + jz(0.7)], [10.5, 1.5 + jz(0.7)], [-3.5 + jx(0.9), 1.5 + jz(0.7)],
        [-3.2, 7.6 + jz(0.5)], [11.5 + jx(0.8), 7.6 + jz(0.5)], [17.5, 4.2 + jz(0.8)],
      ];
      break;
    case 6: // River Valley S-Bend
      pts = [
        [-17.5, -7.2], [-12.0, -7.0 + jz(0.6)], [-4.0 + jx(1), -1.8 + jz(0.9)],
        [-11.5 + jx(0.9), 5.6 + jz(0.8)], [-2.5 + jx(1), 7.6 + jz(0.5)], [4.5 + jx(0.9), 1.5 + jz(0.9)],
        [1.0 + jx(0.9), -6.2 + jz(0.7)], [11.2 + jx(0.9), -6.0 + jz(0.7)], [12.0, 5.2 + jz(0.8)], [17.5, 5.2],
      ];
      break;
    case 7: // Twin Bastion Hairpins
      pts = [
        [-17.5, 0.5 + jz(0.8)], [-11.5, 0.5], [-11.5, -7.4 + jz(0.5)], [-4.2 + jx(0.7), -7.4],
        [-4.2 + jx(0.7), 7.4 + jz(0.5)], [3.8 + jx(0.7), 7.4], [3.8 + jx(0.7), -7.2 + jz(0.5)],
        [11.2 + jx(0.7), -7.2], [11.2, 6.2 + jz(0.7)], [17.5, 6.2],
      ];
      break;
    case 8: // Terraced Mountain Trail
      pts = [
        [-17.5, 7.4], [-9.2 + jx(0.9), 7.4], [-8.8, 1.8 + jz(0.7)], [-0.5 + jx(0.9), 1.8 + jz(0.7)],
        [0.0, -4.2 + jz(0.7)], [-10.5 + jx(0.9), -4.5 + jz(0.7)], [-10.2, -8.2],
        [10.2 + jx(0.9), -8.0], [10.5, 4.8 + jz(0.8)], [17.5, 4.8],
      ];
      break;
    default: // Gauntlet Labyrinth
      pts = [
        [-17.5, -4.2], [-9.8, -4.2 + jz(0.7)], [-9.5, 6.8 + jz(0.6)], [-2.5 + jx(0.7), 6.8],
        [-2.2, -7.2 + jz(0.6)], [4.8 + jx(0.7), -7.2], [5.0, 2.2 + jz(0.8)],
        [11.8 + jx(0.7), 2.2 + jz(0.8)], [12.0, -5.8 + jz(0.7)], [17.5, -5.8],
      ];
      break;
  }

  const flipY = rand() > 0.5 ? -1 : 1;
  const flipX = rand() > 0.65 ? -1 : 1;
  let out = pts.map(([x, z]) => [
    Math.max(-17.5, Math.min(17.5, Number((x * flipX).toFixed(2)))),
    Math.max(-8.8, Math.min(8.8, Number((z * flipY).toFixed(2)))),
  ]);
  if (flipX === -1) out.reverse();
  out[0][0] = -17.5;
  out[out.length - 1][0] = 17.5;
  return out;
}

function distToPolyline(px, pz, pts) {
  let minD = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const dx = bx - ax, dz = bz - az;
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
    const cx = ax + t * dx, cz = az + t * dz;
    const d = Math.hypot(px - cx, pz - cz);
    if (d < minD) minD = d;
  }
  return minD;
}

function difficultyLabel(stageNum) {
  if (stageNum <= 20) return "Mudah";
  if (stageNum <= 80) return "Sedang";
  if (stageNum <= 200) return "Sulit";
  if (stageNum <= 450) return "Ahli";
  if (stageNum <= 700) return "Master";
  if (stageNum <= 900) return "Legenda";
  return "Mitos";
}

function bossKindForStage(stageNum) {
  if (stageNum <= 10) return stageNum <= 2 ? "moab" : stageNum <= 4 ? "bfb" : stageNum === 5 ? "zomg" : "bad";
  if (stageNum % 10 === 0) return stageNum >= 100 ? "bad" : "zomg";
  const m = stageNum % 4;
  return m === 1 ? "moab" : m === 2 ? "bfb" : m === 3 ? "zomg" : "bad";
}

const mapCache = new Map();

export function parseStageNumber(mapIdOrNum) {
  if (typeof mapIdOrNum === "number" && Number.isFinite(mapIdOrNum)) {
    return Math.max(1, Math.min(TOTAL_STAGES, Math.floor(mapIdOrNum)));
  }
  const str = String(mapIdOrNum || "meadow").trim().toLowerCase();
  const sigIdx = SIGNATURE_LIST.indexOf(str);
  if (sigIdx !== -1) return sigIdx + 1;
  const m = str.match(/^stage-(\d+)$/);
  if (m) return Math.max(1, Math.min(TOTAL_STAGES, Number(m[1])));
  return 1;
}

export function stageNumToId(stageNum) {
  const n = Math.max(1, Math.min(TOTAL_STAGES, Math.floor(stageNum)));
  if (n <= 6) return SIGNATURE_LIST[n - 1];
  return `stage-${n}`;
}

export function getBiomeForStage(stageNum) {
  const n = Math.max(1, Math.min(TOTAL_STAGES, Math.floor(stageNum)));
  if (n <= 6) return BIOME_THEMES[n - 1];
  // Rotate across all 10 biomes cleanly per chapter (Stages 1..1000)
  const chapterIdx = Math.floor((n - 1) / STAGES_PER_CHAPTER);
  if (chapterIdx === 0) {
    // Stages 7..10 introduce the 4 brand-new biomes right in Chapter 1!
    return BIOME_THEMES[n - 1];
  }
  return BIOME_THEMES[chapterIdx % BIOME_THEMES.length];
}

export function getMapById(mapIdOrNum) {
  const stageNum = parseStageNumber(mapIdOrNum);
  const id = stageNumToId(stageNum);
  if (mapCache.has(id)) return mapCache.get(id);

  if (stageNum <= 6) {
    const sig = SIGNATURE_MAPS[id];
    mapCache.set(id, sig);
    return sig;
  }

  const biome = getBiomeForStage(stageNum);
  const rand = mulberry32(stageNum * 2654435761 + 1013904223);
  const archIdx = (stageNum + Math.floor(rand() * 10)) % 10;
  const waypoints = buildPathArchetype(archIdx, rand);

  // Sample 1–3 guaranteed non-overlapping water zones
  const waterZones = [];
  const targetPools = biome.id === "tropical" || biome.id === "swamp" ? 3 : 2;
  for (let attempt = 0; attempt < 90 && waterZones.length < targetPools; attempt++) {
    const x = Number(((rand() - 0.5) * 28).toFixed(2));
    const z = Number(((rand() - 0.5) * 15).toFixed(2));
    const rx = Number((1.9 + rand() * 0.75).toFixed(2));
    const rz = Number((1.9 + rand() * 0.75).toFixed(2));
    if (distToPolyline(x, z, waypoints) < Math.max(rx, rz) + 1.55) continue;
    if (waterZones.some((w) => Math.hypot(w.x - x, w.z - z) < rx + w.rx + 1.6)) continue;
    waterZones.push({ x, z, rx, rz });
  }

  // Sample 4–6 guaranteed safe scenic 3D props
  const obstacles = [];
  const targetObs = 5;
  for (let attempt = 0; attempt < 110 && obstacles.length < targetObs; attempt++) {
    const x = Number(((rand() - 0.5) * 30).toFixed(2));
    const z = Number(((rand() - 0.5) * 17.5).toFixed(2));
    if (distToPolyline(x, z, waypoints) < 2.55) continue;
    if (waterZones.some((w) => Math.hypot(w.x - x, w.z - z) < Math.max(w.rx, w.rz) + 1.85)) continue;
    if (obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < 3.4)) continue;
    const kind = biome.props[Math.floor(rand() * biome.props.length)];
    obstacles.push({ x, z, r: 1.35, kind });
  }

  const chapter = Math.floor((stageNum - 1) / STAGES_PER_CHAPTER) + 1;
  const subIdx = (stageNum - 1) % STAGES_PER_CHAPTER;
  const landmark = biome.landmarks[subIdx];
  const isChapterBoss = stageNum % 10 === 0;
  const miniBossBase = biome.miniBosses[stageNum % biome.miniBosses.length];
  const bossBase = biome.bosses[chapter % biome.bosses.length];
  const rankTag = stageNum >= 500 ? " Agung" : stageNum >= 100 ? " Elite" : "";

  const generated = {
    id,
    stageNum,
    chapter,
    name: stageNum === 1000 ? "Singgasana 1.000 — Kaisar Abadi" : `${biome.name}: ${landmark}`,
    subtitle: `Bab ${chapter} • ${biome.region}`,
    difficulty: difficultyLabel(stageNum),
    theme: biome.theme,
    monsterFamily: biome.monsterFamily,
    monsterSummary: biome.monsterSummary,
    miniBossName: `${miniBossBase}${rankTag}`,
    bossName: stageNum === 1000 ? "Kaisar Omega B.A.D. Lv.1000" : isChapterBoss ? `👑 ${bossBase} Bab ${chapter}` : `${bossBase}${rankTag}`,
    bossKind: bossKindForStage(stageNum),
    badgeColor: biome.badgeColor,
    sky: biome.sky,
    waypoints,
    waterZones,
    obstacles,
  };

  if (mapCache.size > 160) {
    const firstKey = mapCache.keys().next().value;
    if (!SIGNATURE_MAPS[firstKey]) mapCache.delete(firstKey);
  }
  mapCache.set(id, generated);
  return generated;
}

export function getChapterStages(chapterNum) {
  const ch = Math.max(1, Math.min(TOTAL_CHAPTERS, Math.floor(chapterNum)));
  const start = (ch - 1) * STAGES_PER_CHAPTER + 1;
  const list = [];
  for (let i = 0; i < STAGES_PER_CHAPTER; i++) {
    list.push(getMapById(start + i));
  }
  return list;
}

export function renderMiniMapSvg(mapDef) {
  const toX = (x) => ((x + 19) / 38) * 160;
  const toY = (z) => ((z + 11) / 22) * 86;
  const pts = mapDef.waypoints.map(([x, z]) => `${toX(x).toFixed(1)},${toY(z).toFixed(1)}`).join(" ");
  const waters = (mapDef.waterZones || [])
    .map((w) => `<ellipse cx="${toX(w.x).toFixed(1)}" cy="${toY(w.z).toFixed(1)}" rx="${(w.rx * 3.8).toFixed(1)}" ry="${(w.rz * 3.6).toFixed(1)}" fill="${mapDef.theme === "volcano" ? "#F97316" : "#38BDF8"}" opacity="0.82"/>`)
    .join("");
  const start = mapDef.waypoints[0];
  const end = mapDef.waypoints[mapDef.waypoints.length - 1];
  return `<svg viewBox="0 0 160 86" class="mini-map-svg" aria-hidden="true">
    <rect width="160" height="86" rx="8" fill="${mapDef.sky}" opacity="0.32"/>
    ${waters}
    <polyline points="${pts}" fill="none" stroke="#1E1308" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="${pts}" fill="none" stroke="#FDE68A" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${toX(start[0]).toFixed(1)}" cy="${toY(start[1]).toFixed(1)}" r="4.2" fill="#22C55E" stroke="#052E16" stroke-width="1.5"/>
    <circle cx="${toX(end[0]).toFixed(1)}" cy="${toY(end[1]).toFixed(1)}" r="4.2" fill="#EF4444" stroke="#450A0A" stroke-width="1.5"/>
  </svg>`;
}
