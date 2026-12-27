import type { Sound, SoundName } from '../core/types';

const VOLUME = 0.55;
/** Semitones above the root for the odd plucked note: five to the octave, no tune. */
const SCALE = [0, 2, 3, 7, 9, 12, 14, 15];
const ROOT = 220;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Every voice lives inside one graph, built the first time sound is switched on. */
function createVoices(ctx: AudioContext) {
  const master = ctx.createGain();
  master.gain.value = 0;
  const soften = ctx.createBiquadFilter();
  soften.type = 'lowpass';
  soften.frequency.value = 3400;
  soften.Q.value = 0.4;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.knee.value = 6;
  limiter.ratio.value = 18;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.2;
  master.connect(soften).connect(limiter).connect(ctx.destination);

  // A small snowed-in space: short, dark and quiet.
  const room = ctx.createConvolver();
  const tail = ctx.createBuffer(2, ctx.sampleRate * 1.5, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = tail.getChannelData(ch);
    let v = 0;
    for (let i = 0; i < d.length; i++) {
      v += ((Math.random() * 2 - 1) - v) * 0.25;
      d[i] = v * (1 - i / d.length) ** 3;
    }
  }
  room.buffer = tail;
  const send = ctx.createGain();
  send.gain.value = 0.25;
  send.connect(room).connect(master);

  const noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
  const n = noise.getChannelData(0);
  let brown = 0;
  for (let i = 0; i < n.length; i++) {
    const w = Math.random() * 2 - 1;
    brown = brown * 0.97 + w * 0.08;
    n[i] = brown * 0.75 + w * 0.22;
  }
  // Blend the end into the beginning so the loop has no seam.
  const seam = Math.floor(ctx.sampleRate * 0.5);
  for (let i = 0; i < seam; i++) {
    const k = i / seam;
    const j = n.length - seam + i;
    n[j] = n[j] * Math.sqrt(1 - k) + n[i] * Math.sqrt(k);
  }

  const wind = ctx.createBufferSource();
  wind.buffer = noise;
  wind.loop = true;
  wind.loopStart = seam / ctx.sampleRate;
  wind.loopEnd = noise.duration;
  const windTone = ctx.createBiquadFilter();
  windTone.type = 'lowpass';
  windTone.frequency.value = 340;
  const windGain = ctx.createGain();
  windGain.gain.value = 0.12;
  wind.connect(windTone).connect(windGain).connect(master);
  wind.start();

  interface Puff { at?: number; len: number; gain: number; from: number; to?: number; type?: BiquadFilterType; q?: number; attack?: number }
  /** A shaped breath of noise: most of the sounds here are one or a few of these. */
  const puff = ({ at = 0, len, gain, from, to = from, type = 'lowpass', q = 0.6, attack = 0.008 }: Puff) => {
    const t = ctx.currentTime + 0.01 + at;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const tone = ctx.createBiquadFilter();
    tone.type = type;
    tone.Q.value = q;
    tone.frequency.setValueAtTime(from, t);
    tone.frequency.exponentialRampToValueAtTime(to, t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.setTargetAtTime(0, t + attack, (len - attack) / 4);
    src.connect(tone).connect(g).connect(master);
    src.start(t, rand(0, 3), len * 1.6);
  };
  const thump = (at: number, freq: number, len: number, gain: number) => {
    const t = ctx.currentTime + 0.01 + at;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 0.6, t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.setTargetAtTime(0, t + 0.008, len / 4);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + len * 1.6);
  };

  let note = 3;
  /** A hammered string: a pair of strings a hair apart, upper partials dying first. */
  const pluck = (at = 0) => {
    const step = Math.ceil(rand(0, 3)) * (Math.random() < 0.5 ? -1 : 1);
    note = note + step < 0 || note + step >= SCALE.length ? note - step : note + step;
    const f = ROOT * 2 ** (SCALE[note] / 12);
    const t = ctx.currentTime + 0.02 + at;
    const loud = rand(0.028, 0.045);
    [1, 2.003, 3.01, 4.03].forEach((k, i) => {
      const g = ctx.createGain();
      const ring = 0.75 / (1 + i * 0.9);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(loud / (1 + i * 1.5), t + 0.005);
      g.gain.setTargetAtTime(0, t + 0.005, ring);
      g.connect(master);
      g.connect(send);
      for (const cents of [-2.5, 2.5]) {
        const o = ctx.createOscillator();
        o.frequency.value = f * k;
        o.detune.value = cents + rand(-0.6, 0.6);
        o.connect(g);
        o.start(t);
        o.stop(t + ring * 7);
      }
    });
    puff({ at: at + 0.01, len: 0.03, gain: 0.02, from: 1800 });
  };

  const voices: Record<SoundName, () => void> = {
    step() {
      const heavy = rand(0.8, 1.15);
      puff({ len: rand(0.1, 0.15), gain: 0.2 * heavy, from: rand(520, 760), to: 260 });
      const grains = 2 + Math.floor(rand(0, 3));
      for (let i = 0; i < grains; i++) puff({ at: rand(0.02, 0.12), len: rand(0.025, 0.05), gain: rand(0.04, 0.09), from: rand(1100, 1900) });
    },
    pour() {
      puff({ len: 1.7, attack: 0.25, gain: 0.3, from: 520, to: 1150, type: 'bandpass', q: 1.6 });
      for (let i = 0; i < 9; i++) thump(0.15 + i * 0.13 + rand(0, 0.08), 380 + i * 32 + rand(-50, 50), 0.05, rand(0.01, 0.025));
    },
    crackle() {
      const ticks = 3 + Math.floor(rand(0, 4));
      for (let i = 0; i < ticks; i++) puff({ at: rand(0, 0.9), len: rand(0.012, 0.03), attack: 0.002, gain: rand(0.16, 0.4), from: rand(1500, 2600) });
    },
    cloth() {
      puff({ len: 0.32, attack: 0.1, gain: 0.3, from: 700, to: 1250, type: 'bandpass' });
      puff({ at: 0.24, len: 0.34, attack: 0.1, gain: 0.24, from: 1100, to: 600, type: 'bandpass' });
    },
    pat() {
      puff({ len: 0.09, gain: 0.36, from: rand(420, 560) });
      thump(0, rand(95, 120), 0.09, 0.14);
    },
    throw() {
      puff({ len: 0.3, attack: 0.09, gain: 0.32, from: 380, to: 950, type: 'bandpass', q: 0.9 });
    },
    hit() {
      puff({ len: 0.24, gain: 0.42, from: 900, to: 280 });
      puff({ at: 0.05, len: 0.3, attack: 0.05, gain: 0.06, from: 1500, to: 700 });
    },
    door() {
      puff({ len: 0.03, gain: 0.08, from: 1300 });
      puff({ at: 0.1, len: 0.5, attack: 0.18, gain: 0.05, from: 420, to: 560, type: 'bandpass', q: 5 });
      thump(0.62, 82, 0.2, 0.2);
      puff({ at: 0.62, len: 0.14, gain: 0.14, from: 380 });
    },
    purr() {
      const t = ctx.currentTime + 0.01;
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = 25;
      const tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 210;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      // Breath in, breath out, twice.
      [0.13, 0.05, 0.12, 0.05, 0.1, 0].forEach((v, i) => g.gain.linearRampToValueAtTime(v, t + 0.5 + i * 0.65));
      o.connect(tone).connect(g).connect(master);
      o.start(t);
      o.stop(t + 4);
    },
    pluck,
  };

  return {
    voices,
    pluck,
    fade(to: number, seconds: number) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(to, now, seconds / 4);
    },
    breathe(t: number) {
      const gust = 0.5 + 0.3 * Math.sin(t * 0.21) + 0.2 * Math.sin(t * 0.083 + 2);
      windGain.gain.setTargetAtTime(0.07 + gust * 0.09, ctx.currentTime, 0.6);
      windTone.frequency.setTargetAtTime(260 + gust * 190, ctx.currentTime, 0.8);
    },
  };
}

export function createSound(): Sound {
  let ctx: AudioContext | null = null;
  let voices: ReturnType<typeof createVoices> | null = null;
  let on = false;
  let sleep = 0;
  let nextPluck = 4;
  let nextBreath = 0;

  const settle = () => {
    if (!ctx || !voices) return;
    clearTimeout(sleep);
    if (on && !document.hidden) {
      ctx.resume().catch(() => {});
      voices.fade(VOLUME, 1.4);
    } else {
      voices.fade(0, 0.35);
      sleep = window.setTimeout(() => ctx?.suspend().catch(() => {}), document.hidden ? 0 : 500);
    }
  };
  document.addEventListener('visibilitychange', settle);

  return {
    get on() { return on; },
    toggle() {
      if (!voices) {
        try {
          ctx = new AudioContext();
          voices = createVoices(ctx);
        } catch {
          return; // no audio on this device: stay off
        }
      }
      on = !on;
      settle();
    },
    play(n) {
      if (on && ctx?.state === 'running') voices?.voices[n]();
    },
    update(f) {
      if (!on || !voices || ctx?.state !== 'running') return;
      if ((nextBreath -= f.dt) <= 0) {
        nextBreath = 0.5;
        voices.breathe(f.t);
      }
      if ((nextPluck -= f.dt) <= 0) {
        nextPluck = rand(6, 17);
        voices.pluck();
        if (Math.random() < 0.35) voices.pluck(rand(0.7, 1.6));
      }
    },
  };
}
