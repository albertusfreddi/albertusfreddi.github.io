export function makeAudio() {
  let context;
  let timer;
  let step = 0;
  let on = false;
  const melody = [62, 69, 72, 69, 67, 64, 67, 74, 65, 72, 76, 72, 64, 67, 71, 67];

  function note(midi, type, volume, duration, delay = 0) {
    if (!on) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + .025);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + .01);
  }
  function beat() {
    if (document.hidden) return;
    note(melody[step], "sine", .047, .43);
    if (step % 4 === 0) note(melody[step] - 24, "triangle", .039, .75);
    if (step % 4 === 2) note(melody[step] + 12, "sine", .016, .22, .06);
    step = (step + 1) % melody.length;
  }
  return {
    async toggle() {
      if (on) { on = false; clearInterval(timer); return false; }
      if (!window.AudioContext) return false;
      context ??= new AudioContext();
      await context.resume();
      on = true;
      beat();
      timer = setInterval(beat, 370);
      return true;
    },
    fire() { note(47, "triangle", .09, .19); note(52, "sine", .05, .28, .08); },
    impact(hit) { note(hit ? 32 : 44, "triangle", .13, .25); note(55, "sine", .04, .28, .035); },
    finish(won) { (won ? [62, 67, 74] : [65, 62, 57]).forEach((midi, i) => note(midi, "triangle", .065, .33, .12 * i)); },
  };
}
