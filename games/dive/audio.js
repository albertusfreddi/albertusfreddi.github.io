// Procedural Underwater Audio Synth (Sonar Ping, Harpoon Thwip, Bubbles, Chime, Heartbeat, Boss Roar)
let ctx = null;
let muted = false;

function ac() {
  if (muted) return null;
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

export function playSonar() {
  const c = ac(); if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator(), g = c.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(1180, t); o.frequency.exponentialRampToValueAtTime(940, t + 0.45);
  g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.58);
}

export function playHarpoon() {
  const c = ac(); if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator(), g = c.createGain();
  o.type = "sawtooth"; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.11);
  g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.13);
}

export function playLoot() {
  const c = ac(); if (!c) return;
  const t = c.currentTime;
  [660, 880, 1320].forEach((f, i) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(f, t + i * 0.05);
    g.gain.setValueAtTime(0.12, t + i * 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.16);
    o.connect(g); g.connect(c.destination); o.start(t + i * 0.05); o.stop(t + i * 0.05 + 0.17);
  });
}

export function playBubble() {
  const c = ac(); if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator(), g = c.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(340, t); o.frequency.exponentialRampToValueAtTime(760, t + 0.08);
  g.gain.setValueAtTime(0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.1);
}

export function playZapHit() {
  const c = ac(); if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator(), g = c.createGain();
  o.type = "square"; o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(65, t + 0.22);
  g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.25);
}

export function playHeartbeat() {
  const c = ac(); if (!c) return;
  const t = c.currentTime;
  [0, 0.16].forEach((off) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(72, t + off); o.frequency.exponentialRampToValueAtTime(42, t + off + 0.11);
    g.gain.setValueAtTime(0.18, t + off); g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.13);
    o.connect(g); g.connect(c.destination); o.start(t + off); o.stop(t + off + 0.14);
  });
}
