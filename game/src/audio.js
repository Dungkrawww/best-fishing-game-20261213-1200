// audio.js — tiny WebAudio voice of the lake: plip, bite bell, reel clicks,
// the snap. No files, no network; starts only after the first real input.

let ctx = null;
let master = null;

export function wakeAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, type = "sine", gain = 0.18, slideTo = null, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  cast() { tone(520, 0.28, "sine", 0.10, 180); },
  plip() { tone(740, 0.16, "sine", 0.16, 240); tone(1180, 0.10, "sine", 0.07, 500, 0.05); },
  bite() { tone(1560, 0.14, "triangle", 0.22); tone(1560, 0.14, "triangle", 0.18, null, 0.16); },
  reel() { tone(2100 + Math.random() * 300, 0.035, "square", 0.035); },
  surge() { tone(140, 0.35, "sawtooth", 0.08, 90); },
  snap() { tone(2400, 0.08, "square", 0.20, 300); tone(180, 0.3, "sine", 0.16, 60, 0.03); },
  landed() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, "triangle", 0.16, null, i * 0.09)); },
  coin() { tone(1320, 0.09, "square", 0.08); tone(1760, 0.16, "square", 0.08, null, 0.07); },
  denied() { tone(220, 0.18, "square", 0.10, 170); },
};
