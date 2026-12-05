// ============================================================================
// BTD6-GRADE LAYERED PROCEDURAL WEB AUDIO SYNTHESIZER (ZERO EXTERNAL FILES!)
// Rate-limited crispy latex POP cascade, Lead metallic CLINK, Cannon BOOM,
// Sniper crack, Glue splat, Banana coin chime, Hero level-up, MOAB horn!
// ============================================================================

let ctx = null;
let noiseBuf = null;
let muted = false;
let lastPopMs = 0;
let lastClinkMs = 0;
let comboStep = 0;
let lastComboReset = 0;

function ensureCtx() {
  if (muted) return null;
  if (!ctx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  if (!noiseBuf && ctx) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.25, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return ctx;
}

export function setMuted(v) {
  muted = v;
}
export function isMuted() {
  return muted;
}

export function playPop(heavy = false) {
  const nowMs = performance.now();
  if (nowMs - lastPopMs < 24) return; // Smooth rate limit during Tack Zone / Bomb Cluster chaos
  lastPopMs = nowMs;
  const c = ensureCtx();
  if (!c) return;

  if (nowMs - lastComboReset > 320) comboStep = 0;
  else comboStep = Math.min(10, comboStep + 1);
  lastComboReset = nowMs;

  const t = c.currentTime;
  const pitch = (heavy ? 240 : 420) * Math.pow(1.045, comboStep) * (0.94 + Math.random() * 0.12);

  // Crisp latex snap oscillator
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(pitch, t);
  osc.frequency.exponentialRampToValueAtTime(pitch * 2.4, t + 0.032);
  osc.frequency.exponentialRampToValueAtTime(110, t + 0.055);
  gain.gain.setValueAtTime(0.15, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.065);

  // Short crisp air burst (makes it sound genuinely like a popping balloon!)
  if (noiseBuf) {
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filt = c.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.setValueAtTime(2200, t);
    filt.Q.setValueAtTime(1.8, t);
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.12, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    src.connect(filt);
    filt.connect(ng);
    ng.connect(c.destination);
    src.start(t);
    src.stop(t + 0.04);
  }
}

export function playClink() {
  const nowMs = performance.now();
  if (nowMs - lastClinkMs < 95) return;
  lastClinkMs = nowMs;
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(1480, t);
  osc.frequency.exponentialRampToValueAtTime(980, t + 0.07);
  g.gain.setValueAtTime(0.06, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.085);
}

export function playBoom(big = false) {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(big ? 130 : 175, t);
  osc.frequency.exponentialRampToValueAtTime(34, t + (big ? 0.28 : 0.16));
  g.gain.setValueAtTime(big ? 0.28 : 0.18, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + (big ? 0.3 : 0.18));
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  osc.stop(t + (big ? 0.32 : 0.2));

  if (noiseBuf) {
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(big ? 650 : 900, t);
    const ng = c.createGain();
    ng.gain.setValueAtTime(big ? 0.2 : 0.12, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + (big ? 0.22 : 0.12));
    src.connect(lp);
    lp.connect(ng);
    ng.connect(c.destination);
    src.start(t);
    src.stop(t + (big ? 0.24 : 0.14));
  }
}

export function playSniper() {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(680, t);
  osc.frequency.exponentialRampToValueAtTime(95, t + 0.09);
  g.gain.setValueAtTime(0.14, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.11);
}

export function playGlue() {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(220, t);
  osc.frequency.exponentialRampToValueAtTime(480, t + 0.05);
  osc.frequency.exponentialRampToValueAtTime(160, t + 0.09);
  g.gain.setValueAtTime(0.09, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.11);
}

export function playCoin() {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  [880, 1318.5].forEach((freq, i) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t + i * 0.055);
    g.gain.setValueAtTime(0.12, t + i * 0.055);
    g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.14);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t + i * 0.055);
    osc.stop(t + i * 0.055 + 0.15);
  });
}

export function playUpgrade() {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t + i * 0.045);
    g.gain.setValueAtTime(0.11, t + i * 0.045);
    g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.045 + 0.16);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t + i * 0.045);
    osc.stop(t + i * 0.045 + 0.17);
  });
}

export function playPlace() {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(280, t);
  osc.frequency.exponentialRampToValueAtTime(560, t + 0.08);
  g.gain.setValueAtTime(0.14, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.11);
}

export function playMoabHorn() {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  [110, 165].forEach((freq) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.linearRampToValueAtTime(freq * 0.88, t + 0.55);
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(420, t);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    osc.connect(lp);
    lp.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.62);
  });
}

let lastZapMs = 0;
export function playZap() {
  const nowMs = performance.now();
  if (nowMs - lastZapMs < 55) return;
  lastZapMs = nowMs;
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(920, t);
  osc.frequency.exponentialRampToValueAtTime(240, t + 0.08);
  g.gain.setValueAtTime(0.09, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.095);
}

let lastIceMs = 0;
export function playIce() {
  const nowMs = performance.now();
  if (nowMs - lastIceMs < 80) return;
  lastIceMs = nowMs;
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  [1320, 1760].forEach((f, i) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, t + i * 0.025);
    osc.frequency.exponentialRampToValueAtTime(f * 1.25, t + i * 0.025 + 0.08);
    g.gain.setValueAtTime(0.08, t + i * 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.025 + 0.1);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t + i * 0.025);
    osc.stop(t + i * 0.025 + 0.11);
  });
}

let lastFlameMs = 0;
export function playFlame() {
  const nowMs = performance.now();
  if (nowMs - lastFlameMs < 90) return;
  lastFlameMs = nowMs;
  const c = ensureCtx();
  if (!c || !noiseBuf) return;
  const t = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const filt = c.createBiquadFilter();
  filt.type = "bandpass";
  filt.frequency.setValueAtTime(620, t);
  const g = c.createGain();
  g.gain.setValueAtTime(0.09, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
  src.connect(filt);
  filt.connect(g);
  g.connect(c.destination);
  src.start(t);
  src.stop(t + 0.12);
}

// ============================================================================
// ACE-STEP 1.5 ADAPTIVE MULTI-STEM PROCEDURAL SOUNDTRACK
// Intensity 0 = Calm Tropical Marimba Build • 1 = Battle Groove • 2 = Boss Epic
// ============================================================================
let bgmTimer = null;
let bgmStep = 0;
let bgmIntensity = 0;

const MELODY_NOTES = [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66];
const BOSS_NOTES = [220.0, 261.63, 329.63, 311.13, 293.66, 261.63, 246.94, 196.0];
const BASS_NOTES = [130.81, 130.81, 98.0, 110.0];

export function setBgmIntensity(level = 0) {
  bgmIntensity = level;
  if (!bgmTimer && !muted) startAdaptiveBgm();
}

export function startAdaptiveBgm() {
  if (bgmTimer) return;
  bgmTimer = setInterval(() => {
    if (muted || document.hidden) return;
    const c = ensureCtx();
    if (!c || c.state !== "running") return;
    const t = c.currentTime + 0.02;
    const step = bgmStep++ % 16;
    const scale = bgmIntensity >= 2 ? BOSS_NOTES : MELODY_NOTES;

    // Stem 1: Warm Plucked Marimba / Harp Motif
    if (step % 2 === 0 || (bgmIntensity >= 1 && step % 3 === 0)) {
      const freq = scale[(step / 2 + Math.floor(bgmStep / 16)) % scale.length | 0];
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = bgmIntensity >= 2 ? "sawtooth" : "triangle";
      o.frequency.setValueAtTime(freq, t);
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(bgmIntensity >= 2 ? 1200 : 1800, t);
      g.gain.setValueAtTime(0.032, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.22);
      o.connect(lp); lp.connect(g); g.connect(c.destination);
      o.start(t); o.stop(t + 0.24);
    }

    // Stem 2: Driving Sub-Bass & Percussion on Active Combat / Boss Waves
    if (bgmIntensity >= 1 && step % 4 === 0) {
      const bf = BASS_NOTES[(step / 4) % BASS_NOTES.length];
      const bo = c.createOscillator();
      const bg = c.createGain();
      bo.type = "sine";
      bo.frequency.setValueAtTime(bf, t);
      bo.frequency.exponentialRampToValueAtTime(bf * 0.5, t + 0.16);
      bg.gain.setValueAtTime(bgmIntensity >= 2 ? 0.065 : 0.042, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      bo.connect(bg); bg.connect(c.destination);
      bo.start(t); bo.stop(t + 0.19);
    }
  }, 210);
}
