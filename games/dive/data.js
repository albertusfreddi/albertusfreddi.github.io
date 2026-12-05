// ============================================================================
// 1 MORE DIVE — 4 UNDERWATER ZONES, RARE FISH, RELICS, KRAKEN BOSS & UPGRADES
// ============================================================================

export const ZONES = [
  {
    id: "reef",
    num: 1,
    name: "Terumbu Cahaya",
    depthLabel: "10–30m",
    unlockCost: 0,
    bgTop: "#063D68",
    fogColor: "#074775",
    fogDensity: 0.016,
    floorCol: "#1A7A99",
    sandCol: "#E5CFA0",
    ambient: "#67E8F9",
    sunIntensity: 2.15,
    oxygenDrain: 1.0,
    desc: "Terumbu karang safir-toska cerah dengan koral bercabang, anemon laut, kerang mutiara, & ikan badut.",
    hazards: ["jelly"],
    boss: null,
  },
  {
    id: "wreck",
    num: 2,
    name: "Bangkai Kargo",
    depthLabel: "30–65m",
    unlockCost: 350,
    bgTop: "#05294A",
    fogColor: "#062F54",
    fogDensity: 0.02,
    floorCol: "#1E4D6E",
    sandCol: "#94A3B8",
    ambient: "#38BDF8",
    sunIntensity: 1.6,
    oxygenDrain: 1.25,
    desc: "Lambung kapal tenggelam penuh peti emas kargo, ubur-ubur listrik, dan hiu patroli.",
    hazards: ["jelly", "shark"],
    boss: null,
  },
  {
    id: "cavern",
    num: 3,
    name: "Gua Bioluminesen",
    depthLabel: "65–105m",
    unlockCost: 900,
    bgTop: "#0C183E",
    fogColor: "#101B46",
    fogDensity: 0.023,
    floorCol: "#26245C",
    sandCol: "#6366F1",
    ambient: "#C084FC",
    sunIntensity: 1.15,
    oxygenDrain: 1.5,
    desc: "Gua kristal neon! Nyalakan Lampu UV (F) untuk menemukan Relik Spektral bernilai tinggi.",
    hazards: ["jelly", "shark", "angler"],
    boss: null,
  },
  {
    id: "abyss",
    num: 4,
    name: "Palung Leviathan",
    depthLabel: "105–150m",
    unlockCost: 1800,
    bgTop: "#140A24",
    fogColor: "#180C29",
    fogDensity: 0.025,
    floorCol: "#38192B",
    sandCol: "#F97316",
    ambient: "#FB923C",
    sunIntensity: 1.05,
    oxygenDrain: 1.75,
    desc: "Palung vulkanik laut dalam! Kalahkan BOSS Gurita Kraken dengan Harpun untuk Mahkota Samudra!",
    hazards: ["shark", "angler"],
    boss: { name: "Gurita Kraken Penjaga Palung", hp: 10, reward: 1200 },
  },
];

export const LOOT_TYPES = {
  pearl:     { id: "pearl",     name: "Mutiara Karang",   value: 75,  color: "#F8FAFC", kind: "pearl",   uvOnly: false },
  amphora:   { id: "amphora",   name: "Guci Kuno",        value: 110, color: "#EA580C", kind: "amphora", uvOnly: false },
  compass:   { id: "compass",   name: "Kompas Kapten",    value: 165, color: "#FACC15", kind: "compass", uvOnly: false },
  chest:     { id: "chest",     name: "Peti Emas Kargo",  value: 260, color: "#F59E0B", kind: "chest",   uvOnly: false },
  spectral:  { id: "spectral",  name: "Relik Spektral",   value: 340, color: "#C084FC", kind: "crystal", uvOnly: true },
  crown:     { id: "crown",     name: "Mahkota Samudra",  value: 520, color: "#FDE047", kind: "crown",   uvOnly: false },
  clownfish: { id: "clownfish", name: "Ikan Badut Emas",  value: 85,  color: "#FB923C", kind: "clown",   uvOnly: false },
  tuna:      { id: "tuna",      name: "Tuna Sirip Biru",  value: 160, color: "#38BDF8", kind: "tuna",    uvOnly: false },
  manta:     { id: "manta",     name: "Pari Manta Neon",  value: 290, color: "#818CF8", kind: "manta",   uvOnly: false },
};

const expeditions = [
  [1, "Arus Karang Timur", "30–45m", 500, 1.27, "#43C7A8", ["jelly", "shark"], ["pearl", "jade", "compass"]],
  [2, "Gudang Rantai Kapal", "48–78m", 750, 1.43, "#8FADA2", ["shark", "jelly"], ["chest", "spyglass", "seal"]],
  [3, "Retakan Lentera", "82–115m", 1150, 1.57, "#7675B6", ["jelly", "angler"], ["spectral", "prism", "seal"]],
  [3, "Taman Fosil Laut", "100–138m", 1450, 1.66, "#A56E9F", ["angler", "shark"], ["fossil", "prism", "spyglass"]],
  [4, "Ventilasi Bara", "125–160m", 2150, 1.86, "#9C485B", ["shark", "angler"], ["chest", "fossil", "crown"]],
  [4, "Jurang Pusaka", "150–185m", 2900, 1.98, "#513C76", ["angler", "shark"], ["prism", "spectral", "crown"]],
];
Object.assign(LOOT_TYPES, {
  jade: { ...LOOT_TYPES.pearl, id: "jade", name: "Manik Giok", value: 140, color: "#54DEBC" },
  spyglass: { ...LOOT_TYPES.compass, id: "spyglass", name: "Lensa Nakhoda", value: 220, color: "#78DAE3" },
  seal: { ...LOOT_TYPES.amphora, id: "seal", name: "Segel Pabean", value: 245, color: "#FCAB77" },
  prism: { ...LOOT_TYPES.spectral, id: "prism", name: "Prisma Lentera", value: 410, color: "#8EB6FF" },
  fossil: { ...LOOT_TYPES.compass, id: "fossil", name: "Fosil Ammonit", value: 315, color: "#DE95AB" },
});
expeditions.forEach(([baseNum, name, depthLabel, unlockCost, oxygenDrain, ambient, hazards, relicPool], index) => {
  const base = ZONES[baseNum - 1];
  ZONES.push({ ...base, id: `expedition-${index + 1}`, num: index + 5, baseNum, name, depthLabel,
    unlockCost, oxygenDrain, ambient, fogColor: base.bgTop, hazards, relicPool,
    desc: `Ekspedisi arus ${oxygenDrain.toFixed(2)}×. Cari ${LOOT_TYPES[relicPool[1]].name} dan kembali ke kapal.`,
    boss: base.boss && { ...base.boss, hp: 12 + (index - 4) * 2, reward: 1600 + (index - 4) * 350 },
  });
});

export const UPGRADES = [
  { id: "tank",    name: "Tabung O₂",      maxLv: 5, baseCost: 140, desc: "+22 detik napas tiap level" },
  { id: "fins",    name: "Sirip Turbo",    maxLv: 5, baseCost: 130, desc: "+16% kecepatan berenang & dash" },
  { id: "harpoon", name: "Tombak Harpun",  maxLv: 5, baseCost: 160, desc: "+1 kerusakan & jangkauan lebih jauh" },
  { id: "bag",     name: "Tas & Winch",    maxLv: 5, baseCost: 150, desc: "+2 slot tas & +1 kantong aman" },
  { id: "lamp",    name: "Sonar & UV",     maxLv: 5, baseCost: 120, desc: "Jangkauan sonar +25% & cooldown cepat" },
];

export function upgradeCost(u, curLv) {
  return Math.round(u.baseCost * Math.pow(1.65, curLv - 1));
}
