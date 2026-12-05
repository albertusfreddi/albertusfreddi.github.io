export const LEVEL_CAP = 60;
const GRADES = ["Dasar", "Perunggu", "Perak", "Emas", "Kristal", "Pusaka"];
const DAYS = 86_400_000;
export const SLOTS = ["Kepala", "Badan", "Mata", "Punggung"];

export const careers = {
  dive: {
    metric: "Nilai ekstraksi", items: ["Kompas", "Lensa", "Mutiara", "Koin karam", "Fosil", "Jimat karang", "Peta arus", "Lencana selam"],
    jobs: [["Penyelamat", "Evakuasi naik dengan ≥3 temuan", r => r.won && r.items >= 3], ["Kurator", "Bawa pulang ≥4 jenis temuan", r => r.distinct >= 4], ["Navigator", "Ekstraksi di zona 2 atau lebih", r => r.won && r.stage >= 2]],
    targets: [["Ekstraksi dengan ≥3 temuan", r => r.won && r.items >= 3], ["Ekstraksi di zona 2+", r => r.won && r.stage >= 2], ["Amankan ≥4 jenis temuan", r => r.distinct >= 4], ["Ekstraksi senilai ≥400", r => r.won && r.score >= 400],
      ["Bawa ≥5 temuan sekaligus", r => r.won && r.items >= 5], ["Ekstraksi di zona 5+", r => r.won && r.stage >= 5], ["Stabilkan napas, pulang dengan O₂ ≥20 dan ≥2 temuan", r => r.won && r.oxygen >= 20 && r.items >= 2]],
  },
  ferry: {
    metric: "Tip bersih", items: ["Centong", "Tatakan", "Cangkir", "Kartu menu", "Pin koki", "Lonceng", "Resep kapal", "Wajan"],
    jobs: [["Koki", "Raih rantai ≥4 pesanan", r => r.combo >= 4], ["Pramusaji", "Selesaikan malam dengan ≤2 tamu pergi", r => r.missed <= 2], ["Kepala Galley", "Tuntaskan pelayaran malam 3+", r => r.stage >= 3]],
    targets: [["Rantai ≥4 pesanan", r => r.combo >= 4], ["Maksimal 2 tamu pergi", r => r.missed <= 2], ["Pelayaran malam 3+", r => r.stage >= 3], ["Tip malam ≥300", r => r.score >= 300],
      ["Lakukan servis sempurna, tanpa tamu pergi", r => r.missed === 0], ["Selesaikan rute carter malam 6+", r => r.stage >= 6], ["Dapatkan ≥700 tip bersih", r => r.score >= 700]],
  },
  vote: {
    metric: "Skor mandat", items: ["Segel", "Peta distrik", "Palu sidang", "Mandat warga", "Pin balai kota", "Arsip kebijakan", "Foto dermaga", "Kunci kota"],
    jobs: [["Mediator", "Dapatkan ≥4 kursi", r => r.seats >= 4], ["Perencana", "Bangun ≥3 proyek", r => r.projects >= 3], ["Bendahara", "Menang dengan kas ≥40", r => r.won && r.cash >= 40]],
    targets: [["Raih ≥4 kursi", r => r.seats >= 4], ["Bangun ≥3 proyek", r => r.projects >= 3], ["Menang dengan kas ≥40", r => r.won && r.cash >= 40], ["Dukungan warga rata-rata ≥70", r => r.support >= 70],
      ["Menang dengan dukungan ≥65 di semua distrik", r => r.won && r.lowSupport >= 65], ["Taklukkan mandat 5+", r => r.won && r.stage >= 5], ["Dapatkan kelima kursi", r => r.seats === 5]],
  },
  shellriot: {
    metric: "Skor pertahanan", items: ["Bendera", "Inti kristal", "Lencana", "Cetak biru", "Kompas jalur", "Trofi penjaga", "Prasasti", "Permata benteng"],
    jobs: [["Penjaga", "Menang dengan 3 bintang", r => r.won && r.stars === 3], ["Penjelajah", "Taklukkan stage 5+", r => r.won && r.stage >= 5], ["Duelis", "Menangkan duel", r => r.won && r.pvp]],
    targets: [["Menang dengan 3 bintang", r => r.won && r.stars === 3], ["Taklukkan stage 5+", r => r.won && r.stage >= 5], ["Raih ≥150 pop dan menang", r => r.won && r.pops >= 150], ["Taklukkan stage 3+ dengan ≥2 bintang", r => r.won && r.stage >= 3 && r.stars >= 2],
      ["Taklukkan stage 12+", r => r.won && r.stage >= 12], ["Menang dengan ≥120 nyawa", r => r.won && r.lives >= 120], ["Raih ≥300 pop dan menang", r => r.won && r.pops >= 300]],
  },
  langit: {
    metric: "Damage terhadap rival", items: ["Helm Kuningan", "Jaket Pelaut", "Kacamata Awan", "Bendera Arus", "Ikat Kepala Petir", "Rompi Mekanik", "Visor Surya", "Sayap Layang"],
    jobs: [["Meteorolog", "Menang dengan ≤5 tembakan", r => r.won && r.shots <= 5], ["Mekanik", "Mendaratkan ≥3 tembakan", r => r.hits >= 3], ["Kapten Duel", "Menang melawan pemain lain", r => r.won && r.pvp]],
    targets: [["Daratkan ≥3 tembakan", r => r.hits >= 3], ["Menang di arena 2+", r => r.won && r.stage >= 2], ["Menang dengan ≤5 tembakan", r => r.won && r.shots <= 5], ["Habisi 100 daya lawan", r => r.score >= 100],
      ["Menangkan duel dengan ≥50 daya tersisa", r => r.won && r.hp >= 50], ["Menang di arena 5+", r => r.won && r.stage >= 5], ["Daratkan setidaknya separuh tembakan dan menang", r => r.won && r.hits >= 2 && r.hits * 2 >= r.shots]],
  },
};

export function itemCatalog(game) {
  return careers[game].items.flatMap((family, slot) => GRADES.map((grade, tier) => ({
    id: `${slot}-${tier}`, name: `${family} ${grade}`, slot: slot % SLOTS.length, tier, unlock: 1 + tier * 9,
  })));
}

const itemPoints = tier => 1 + Math.floor(tier / 2);
export function itemBonus(item) {
  const value = itemPoints(item.tier);
  return [`+${value} proteksi`, `+${value * 2} vitalitas`, `+${value} serangan`, `+${value * .25} gerak · +${value * 2} utilitas`][item.slot];
}

export function levelFor(xp) {
  let level = 1;
  while (level < LEVEL_CAP && xp >= levelFloor(level + 1)) level++;
  return level;
}

export function levelFloor(level) {
  const steps = level - 1;
  return steps * (85 + 3 * steps);
}

export function dayNumber(now = Date.now()) { return Math.floor(now / DAYS); }
export function contractFor(game, day) {
  const targets = careers[game].targets;
  const week = Math.floor(day / targets.length);
  return targets[(day + week * 2) % targets.length];
}

export function readProfile(value = {}) {
  const saved = value?.version === 1 || value?.version === 2 ? value : {};
  const collection = Array.isArray(saved.collection) ? [...new Set(saved.collection.filter(id => /^[0-7]-[0-5]$/.test(id)))] : [];
  const whole = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  const storedGear = Array.isArray(saved.gear) ? saved.gear : collection.includes(saved.equipped) ? [saved.equipped] : [];
  const gear = SLOTS.map((_, slot) => storedGear.find(id => collection.includes(id) && Number(id[0]) % SLOTS.length === slot) ?? null);
  const job = Number.isInteger(saved.job) && saved.job >= 0 && saved.job <= 2 && (saved.version === 2 || whole(saved.runs) > 0) ? saved.job : null;
  const pilot = Number.isInteger(saved.pilot) && saved.pilot >= 0 && saved.pilot < 10 ? saved.pilot : null;
  return {
    version: 2, xp: whole(saved.xp), runs: whole(saved.runs), wins: whole(saved.wins),
    job, pilot, best: whole(saved.best), collection, gear,
    contractDay: Number.isSafeInteger(saved.contractDay) ? saved.contractDay : -1,
    recordDay: Number.isSafeInteger(saved.recordDay) ? saved.recordDay : -1,
    dailyBest: whole(saved.dailyBest),
  };
}

export function careerStats(profile) {
  const level = levelFor(profile.xp);
  const levelBonus = Math.floor((level - 1) / 5);
  const points = profile.gear.map(id => id ? itemPoints(Number(id[2])) : 0);
  const [head, body, eyes, back] = points;
  return { hp: Math.floor((level - 1) * .3) + body * 2, attack: Math.floor(levelBonus / 3) + eyes, defense: head,
    mobility: back * .25, utility: levelBonus + back * 2, power: 100 + (level - 1) * 2 + points.reduce((a, b) => a + b, 0) * 4 };
}

export function settle(game, previous, result, day) {
  const profile = readProfile(previous);
  const score = Math.max(0, Math.min(100_000_000, Math.floor(result.score || 0)));
  const job = profile.job !== null && careers[game].jobs[profile.job][2](result);
  const eligible = result.won || score > 0;
  const contract = eligible && profile.contractDay < day && contractFor(game, day)[1](result);
  const earned = eligible ? (result.won ? 70 : 24) + Math.min(55, (result.stage || 1) * 5) + (job ? 25 : 0) + (contract ? 90 : 0) : 0;
  profile.xp += earned;
  profile.runs++;
  if (result.won) profile.wins++;
  profile.best = Math.max(score, profile.best);
  if (profile.recordDay < day) { profile.recordDay = day; profile.dailyBest = 0; }
  if (profile.recordDay === day) profile.dailyBest = Math.max(score, profile.dailyBest);
  if (contract) profile.contractDay = day;
  const level = levelFor(profile.xp);
  let drop;
  if (result.won || contract) {
    const items = itemCatalog(game).filter(item => item.unlock <= level && !profile.collection.includes(item.id));
    if (items.length) {
      drop = items[(profile.runs * 17 + day) % items.length];
      profile.collection.push(drop.id);
      profile.gear[drop.slot] ??= drop.id;
    }
  }
  return { profile, earned, contract, drop, level };
}
