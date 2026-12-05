export const rigs = [
  { name: "Kancil Layang", job: "Pengintai", tint: 0x65ddbc, hp: 105, move: 3, delay: 0, shots: ["Polong Angin", "Tiga Benih", "Puting Puyuh"] },
  { name: "Badak Tambak", job: "Penjaga", tint: 0xf8ac66, hp: 130, move: 1.5, delay: 16, shots: ["Lontar Bata", "Bongkah Berat", "Retak Tepian"] },
  { name: "Kuntul Lentera", job: "Perakit", tint: 0x96afff, hp: 112, move: 2, delay: 7, shots: ["Bola Pijar", "Pendar Ganda", "Malam Terang"] },
  { name: "Berang Arus", job: "Pengintai", tint: 0x55cce5, hp: 108, move: 2.75, delay: 5, shots: ["Gelembung", "Arus Belah", "Pecah Ombak"] },
  { name: "Rangkong Rimba", job: "Perakit", tint: 0xbac45a, hp: 104, move: 2.5, delay: 8, shots: ["Biji Jati", "Paruh Ganda", "Hujan Benih"] },
  { name: "Panda Rempah", job: "Penjaga", tint: 0xf6805c, hp: 119, move: 1.75, delay: 11, shots: ["Bara Pala", "Tungku Jatuh", "Ledak Rempah"] },
  { name: "Kerbau Batu", job: "Penjaga", tint: 0x91a8b3, hp: 125, move: 1.5, delay: 14, shots: ["Kerikil", "Batu Giling", "Teras Runtuh"] },
  { name: "Owa Pucuk", job: "Pengintai", tint: 0xf7cc63, hp: 101, move: 3, delay: 3, shots: ["Biji Lontar", "Sebar Pucuk", "Layang Fajar"] },
  { name: "Kalong Gema", job: "Perakit", tint: 0xc685d8, hp: 109, move: 2.25, delay: 9, shots: ["Nada Malam", "Gema Pantul", "Lonceng Gelap"] },
  { name: "Tokek Lumut", job: "Pengintai", tint: 0x77d277, hp: 114, move: 2.5, delay: 6, shots: ["Tetes Getah", "Serbuk Lumut", "Badai Ranting"] },
];

export const arenas = [
  { name: "Tambak Senja", sky: 0x396b82, land: 0x618a70, trim: 0xe3bd7b, wind: 5, wave: 1.4, crest: .8, bot: 10 },
  { name: "Bengkel Pesisir", sky: 0x725f76, land: 0x87644e, trim: 0xf2bb7c, wind: 7, wave: 1.1, crest: 2.4, bot: 8 },
  { name: "Teras Cengkih", sky: 0x437f89, land: 0x4c7362, trim: 0xbeedb0, wind: 8, wave: 2.2, crest: 1.7, bot: 7 },
  { name: "Lembah Praba", sky: 0x655c9b, land: 0x70608a, trim: 0xeeb7f4, wind: 10, wave: 2.4, crest: -.8, bot: 6 },
  { name: "Mercusuar Utara", sky: 0x405873, land: 0x496c79, trim: 0xacdcef, wind: 12, wave: 1.9, crest: 3, bot: 5.5 },
  { name: "Punggung Guntur", sky: 0x514766, land: 0x585068, trim: 0xefd385, wind: 14, wave: 2.8, crest: 2, bot: 4.5 },
  { name: "Palung Awan", sky: 0x395272, land: 0x586f9c, trim: 0xb7e1f5, wind: 15, wave: 2.2, crest: -1.2, bot: 3.5 },
  { name: "Cakrawala Bara", sky: 0x80505a, land: 0x754654, trim: 0xffa66c, wind: 16, wave: 2.7, crest: 3.2, bot: 2.7 },
];

export const GEAR = [
  { name: "Suar Angin", effect: "Netralkan angin untuk tembakan ini", color: 0x72e5ed, move: 0, delay: 21 },
  { name: "Sirip Geser", effect: "+2 m gerak di tanah", color: 0x73d9b0, move: 2, delay: 22 },
  { name: "Perisai Tambak", effect: "Kurangi separuh dampak pertama", color: 0x98afef, move: 0, delay: 28 },
  { name: "Bola Lenting", effect: "Satu proyektil memantul sekali, dengan daya ledak lebih kecil", color: 0xffae68, move: 0, delay: 25 },
  { name: "Jangkar Layang", effect: "+4 m gerak dan lewati jurang jika tujuan aman", color: 0x77dbb6, move: 4, delay: 36 },
  { name: "Tambal Lambung", effect: "Pulihkan hingga 16 HP sebelum menembak", color: 0xff9f94, move: 0, delay: 29 },
  { name: "Pahat Bara", effect: "Perdalam kawah tanpa menambah daya serang", color: 0xf8cb78, move: 0, delay: 32 },
];
export const TURN_MS = 35_000;
const TICK = 1 / 45;
const MAX_TURNS = 34;
const LEFT = -26;
const RIGHT = 26;
const STEP = .5;
const GRAVITY = 17;
const AMMO = [
  [[28, 2.9, 70, [0]], [23, 2.65, 93, [-5, 0, 5]], [53, 4.3, 125, [0]]],
  [[30, 3.2, 79, [0]], [48, 4.3, 105, [0]], [63, 5.5, 144, [0]]],
  [[29, 3.1, 73, [0]], [28, 3.1, 98, [-3, 3]], [55, 4.8, 134, [0]]],
  [[27, 3, 71, [0]], [27, 2.8, 97, [-4, 4]], [58, 4.3, 133, [0]]],
  [[30, 2.55, 77, [0]], [25, 2.6, 96, [-4, 4]], [23, 3.5, 140, [-7, 0, 7]]],
  [[29, 3.35, 76, [0]], [43, 4.2, 101, [0]], [59, 4.8, 139, [0]]],
  [[32, 3.05, 80, [0]], [45, 4.45, 107, [0]], [60, 5.6, 149, [0]]],
  [[26, 2.85, 66, [0]], [20, 2.95, 94, [-5, 0, 5]], [51, 4.7, 131, [0]]],
  [[26, 3.1, 73, [0]], [25, 3.05, 95, [-3, 3]], [35, 4, 141, [-2, 2]]],
  [[28, 3.2, 72, [0]], [41, 3.65, 97, [0]], [52, 5.1, 140, [0]]],
];
const lerp = (a, b, blend) => a + (b - a) * blend;
const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));

function roll(state) {
  state.seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0;
  return state.seed / 2 ** 32;
}

export function ground(terrain, x) {
  const point = clamp((x - LEFT) / STEP, 0, terrain.length - 1);
  const i = Math.floor(point);
  return lerp(terrain[i], terrain[Math.min(i + 1, terrain.length - 1)], point - i);
}

export function newMatch(arena, rigIds, seed, names = ["Pemain 1", "Pemain 2"], loadouts = []) {
  const map = arenas[arena];
  const terrain = Array.from({ length: 105 }, (_, i) => {
    const x = LEFT + i * STEP;
    return Math.round(100 * (map.wave * Math.sin(x * .11 + arena) + map.crest * Math.exp(-x * x / 62) + .6 * Math.cos(x * .34))) / 100;
  });
  const players = rigIds.map((rig, i) => {
    const loadout = loadouts[i] || {};
    const totalHp = rigs[rig].hp + (loadout.hp || 0);
    return { name: names[i], rig, x: i ? 18 : -18, hp: totalHp, maxHp: totalHp,
      moveRange: rigs[rig].move + (loadout.mobility || 0), attack: loadout.attack || 0, defense: loadout.defense || 0,
      gear: loadout.gear || [], readyAt: 0, shots: 0, hits: 0, damage: 0, items: [1, 1, 1, 0, 1, 0, 0], shield: false, charge: 0 };
  });
  const state = { arena, terrain, players, seed: seed >>> 0, wind: 0, turn: 0, active: 0, winner: null, last: null, crates: [] };
  state.active = roll(state) < .5 ? 0 : 1;
  state.wind = Math.round((roll(state) * 2 - 1) * map.wind);
  dropSupplies(state);
  return state;
}

export function moveBudget(player, gear) { return player.moveRange + (GEAR[gear]?.move ?? 0); }

export function resolveMove(state, actor, move, gear) {
  const player = state.players[actor], rival = state.players[1 - actor];
  const side = Math.sign(player.x - rival.x) || 1;
  const separation = Math.max(1.65, side * (player.x + move - rival.x));
  const goal = clamp(rival.x + side * separation, LEFT + 1, RIGHT - 1);
  if (gear === 4) return ground(state.terrain, goal) < -3.1 ? player.x : goal;
  const steps = Math.ceil(Math.abs(goal - player.x) / .25);
  let last = player.x;
  for (let step = 1; step <= steps; step++) {
    const x = lerp(player.x, goal, step / steps);
    if (ground(state.terrain, x) < -3.1) break;
    last = x;
  }
  return last;
}

function dropSupplies(state) {
  const cycle = state.turn / 4;
  const gift = [3, 5, 6, 4, 2, 3, 5][cycle % 7];
  const distance = [15.75, 9.5, 4.5, 12, 7.5, 13, 5.5][cycle % 7];
  for (const sign of [-1, 1]) {
    const x = distance * sign;
    if (ground(state.terrain, x) < -3.1 || state.crates.some(crate => Math.abs(crate.x - x) < 1.6)) continue;
    state.crates.push({ id: state.turn * 2 + Number(sign > 0), x, gear: gift, born: state.turn });
  }
}

export function validAction(state, actor, action) {
  if (state.winner !== null || actor !== state.active || action?.turn !== state.turn) return false;
  if (action.pass === true) return true;
  const player = state.players[actor];
  const maxMove = moveBudget(player, action.item);
  return Number.isFinite(action.angle) && action.angle >= 12 && action.angle <= 83
    && Number.isFinite(action.power) && action.power >= 15 && action.power <= 100
    && Number.isFinite(action.move) && Math.abs(action.move) <= maxMove
    && Number.isInteger(action.ammo) && action.ammo >= 0 && action.ammo <= 2 && (action.ammo < 2 || player.charge >= 3)
    && Number.isInteger(action.item) && action.item >= -1 && action.item < GEAR.length && (action.item === -1 || player.items[action.item] > 0);
}

function fly(state, actor, angle, power, wind, lenting = false, steps = 255) {
  const { terrain, players } = state;
  const player = players[actor];
  const face = players[1 - actor].x < player.x ? -1 : 1;
  const rad = angle * Math.PI / 180;
  let x = player.x + face * .58;
  let y = ground(terrain, player.x) + 1.48;
  let vx = face * Math.cos(rad) * (7 + power * .35);
  let vy = Math.sin(rad) * (7 + power * .35);
  const path = [[x, y]];
  let bounces = 0;
  for (let i = 0; i < steps; i++) {
    vx += wind * .24 * TICK;
    vy -= GRAVITY * TICK;
    x += vx * TICK;
    y += vy * TICK;
    if (i % 3 === 0) path.push([x, y]);
    if (x < LEFT || x > RIGHT || y < -7) return { path, x, y, impact: false, bounces };
    const direct = i > 5 && players.some(target => Math.hypot(x - target.x, y - ground(terrain, target.x) - .72) < .76);
    const surface = ground(terrain, x);
    if (!direct && y <= surface && lenting && bounces === 0) {
      const slope = (ground(terrain, x + .24) - ground(terrain, x - .24)) / .48;
      const normalX = -slope, impulse = 2 * (vx * normalX + vy) / (1 + normalX * normalX);
      vx = (vx - impulse * normalX) * .61;
      vy = Math.max(3.8, (vy - impulse) * .61);
      y = surface + .08;
      path.push([x, y]);
      bounces++;
      continue;
    }
    if (direct || y <= surface) {
      path.push([x, y]);
      return { path, x, y, impact: true, bounces };
    }
  }
  return { path, x, y, impact: false, bounces };
}

export function launchGuide(state, angle, power, x, gear, ammo) {
  const actor = state.active;
  const players = state.players.map((pilot, seat) => seat === actor ? { ...pilot, x } : pilot);
  const spread = gear === 3 ? [0] : AMMO[players[actor].rig][ammo][3];
  return spread.map(offset => fly({ ...state, players }, actor, angle + offset, power, gear === 0 ? 0 : state.wind, gear === 3, 23).path);
}

function advance(state) {
  const [a, b] = state.players;
  if (a.hp <= 0 || b.hp <= 0 || state.turn + 1 >= MAX_TURNS) {
    const lead = a.hp / a.maxHp - b.hp / b.maxHp || a.damage - b.damage;
    state.winner = lead === 0 ? -1 : lead > 0 ? 0 : 1;
  }
  state.turn++;
  state.crates = state.crates.filter(crate => state.turn - crate.born < 12 && ground(state.terrain, crate.x) >= -3.1);
  if (state.winner === null && state.turn % 4 === 0) dropSupplies(state);
  const next = a.readyAt === b.readyAt ? 1 - state.active : a.readyAt < b.readyAt ? 0 : 1;
  state.active = next;
  state.wind = Math.round((roll(state) * 2 - 1) * arenas[state.arena].wind);
}

export function playTurn(state, actor, action) {
  if (!validAction(state, actor, action)) return false;
  const player = state.players[actor];
  if (action.pass) {
    state.last = { actor, shots: [], damage: 0, passed: true };
    player.readyAt += 90 + rigs[player.rig].delay;
    advance(state);
    return true;
  }
  const [baseDamage, baseRadius, delay, spread] = AMMO[player.rig][action.ammo];
  const lenting = action.item === 3;
  const radius = lenting ? Math.max(2.55, baseRadius * .88) : baseRadius;
  const startX = player.x;
  const target = state.players[1 - actor];
  player.x = resolveMove(state, actor, action.move, action.item);
  if (action.item !== -1) player.items[action.item]--;
  if (action.item === 2) player.shield = true;
  if (action.item === 5) player.hp = Math.min(player.maxHp, player.hp + 16);
  const taken = [];
  state.crates = state.crates.filter(crate => {
    const near = action.item === 4 ? Math.abs(crate.x - player.x) <= 1 : crate.x >= Math.min(startX, player.x) - 1 && crate.x <= Math.max(startX, player.x) + 1;
    if (!near || player.items[crate.gear] >= 2) return true;
    player.items[crate.gear]++;
    taken.push(crate.gear);
    return false;
  });
  const shots = (lenting ? [0] : spread).map(offset => fly(state, actor, action.angle + offset, action.power, action.item === 0 ? 0 : state.wind, lenting));
  const previousHp = target.hp;
  const shove = [0, 0];
  for (const shot of shots.filter(shot => shot.impact)) {
    for (const [seat, hit] of state.players.entries()) {
      const d = Math.hypot(shot.x - hit.x, (ground(state.terrain, hit.x) + .5 - shot.y) * .72);
      let damage = Math.round((baseDamage + player.attack) * (lenting ? .85 : 1) * Math.max(0, 1 - d / radius));
      if (damage) damage = Math.max(1, damage - hit.defense);
      if (damage && hit.shield) { damage = Math.ceil(damage / 2); hit.shield = false; }
      hit.hp = Math.max(0, hit.hp - damage);
      if (damage > 3) shove[seat] += (Math.sign(hit.x - shot.x) || (seat === 0 ? -1 : 1)) * Math.min(1.9, damage * .048);
    }
    for (let i = 0; i < state.terrain.length; i++) {
      const distance = Math.abs(LEFT + i * STEP - shot.x);
      const verticalGap = Math.abs(state.terrain[i] - shot.y);
      if (distance < radius && verticalGap < radius + 1) {
        const depth = (1 - distance / radius) * (action.ammo === 2 ? 2.0 : 1.22) * (action.item === 6 ? 1.62 : 1);
        state.terrain[i] = Math.max(-5.5, state.terrain[i] - depth);
      }
    }
  }
  const falls = [];
  for (const [seat, rig] of state.players.entries()) {
    rig.x += clamp(shove[seat], -2.8, 2.8);
    if (rig.hp > 0 && (rig.x < LEFT || rig.x > RIGHT || ground(state.terrain, rig.x) < -3.35)) {
      rig.hp = 0;
      falls.push(seat);
    }
    rig.x = clamp(rig.x, LEFT, RIGHT);
  }
  const damage = previousHp - target.hp;
  player.shots++;
  if (damage > 0) { player.hits++; player.damage += damage; }
  player.charge = action.ammo === 2 ? 0 : Math.min(3, player.charge + 1);
  player.readyAt += delay + rigs[player.rig].delay + (GEAR[action.item]?.delay ?? 0) + Math.round(Math.abs(action.move) * 4);
  state.last = { actor, shots, damage, passed: false, taken, falls };
  advance(state);
  return true;
}

export function botAction(state) {
  const actor = state.active;
  const player = state.players[actor];
  const target = state.players[1 - actor];
  const kit = state.crates.find(crate => Math.abs(crate.x - player.x) <= player.moveRange + .95 && player.items[crate.gear] < 2);
  const move = kit ? clamp(kit.x - player.x, -player.moveRange, player.moveRange) : 0;
  const item = player.items[5] && player.maxHp - player.hp >= 14 ? 5 : player.items[3] && state.arena > 1 ? 3 : -1;
  const aimState = { ...state, players: state.players.map((entry, seat) => seat === actor ? { ...entry, x: resolveMove(state, actor, move, item) } : entry) };
  let best = { gap: Infinity, angle: 48, power: 68 };
  for (let angle = 30; angle <= 76; angle += 4) {
    for (let power = 29; power <= 100; power += 3) {
      const shot = fly(aimState, actor, angle, power, state.wind, item === 3);
      const gap = shot.impact ? Math.abs(shot.x - target.x) + Math.abs(shot.y - ground(state.terrain, target.x)) : Infinity;
      if (gap < best.gap) best = { gap, angle, power };
    }
  }
  const error = arenas[state.arena].bot;
  const sway = Math.sin(state.seed + state.turn * 2.3);
  return { turn: state.turn, angle: best.angle, power: clamp(best.power + sway * error, 15, 100), move,
    ammo: player.charge >= 3 && item !== 3 ? 2 : (best.gap < 2.4 && state.turn % 3 ? 1 : 0), item };
}
