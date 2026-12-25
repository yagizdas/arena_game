// A small instrument for drawing sound effects sample by sample. Every effect is a recipe that
// layers tones, filtered noise and struck objects; the result is one short buffer.
export const RATE = 32000;

/** Overtones of things that get hit: [ratio, seconds, loudness]. */
export const MATERIALS = {
  wood: [
    [1, 0.11, 1],
    [2.57, 0.06, 0.55],
    [4.95, 0.035, 0.3],
  ],
  plastic: [
    [1, 0.05, 1],
    [1.93, 0.035, 0.8],
    [3.3, 0.025, 0.55],
    [5.1, 0.015, 0.4],
  ],
  metal: [
    [1, 0.42, 0.8],
    [1.47, 0.34, 0.7],
    [2.09, 0.28, 0.65],
    [2.56, 0.2, 0.5],
    [3.93, 0.14, 0.45],
    [5.21, 0.09, 0.35],
  ],
  glass: [
    [1, 0.3, 0.8],
    [2.32, 0.2, 0.6],
    [4.25, 0.12, 0.45],
    [6.63, 0.07, 0.3],
  ],
  stone: [
    [1, 0.06, 1],
    [1.71, 0.05, 0.8],
    [2.93, 0.03, 0.55],
  ],
  bell: [
    [1, 0.9, 0.8],
    [2, 0.6, 0.5],
    [3.01, 0.4, 0.35],
    [4.17, 0.25, 0.22],
  ],
  skin: [
    [1, 0.16, 1],
    [1.59, 0.09, 0.5],
    [2.14, 0.06, 0.3],
  ],
};

const WAVES = {
  sine: (p) => Math.sin(p),
  tri: (p) => (2 / Math.PI) * Math.asin(Math.sin(p)),
  saw: (p) => {
    const x = (p / (2 * Math.PI)) % 1;
    return 2 * x - 1;
  },
  square: (p) => (Math.sin(p) >= 0 ? 0.7 : -0.7),
};

export function createSketch(random = Math.random) {
  let buffer = new Float32Array(RATE);
  let length = 0;

  const room = (end) => {
    length = Math.max(length, end);
    if (end > buffer.length) {
      const bigger = new Float32Array(Math.ceil(end * 1.5));
      bigger.set(buffer);
      buffer = bigger;
    }
  };

  /** Quick rise, bent fall, exactly zero at the end. */
  const envelope = (i, total, rise, bend) => {
    if (i < rise) {
      return i / rise;
    }
    const x = (i - rise) / (total - rise);
    return Math.exp(-bend * x) * (1 - x);
  };

  const between = (a, b) => a + random() * (b - a);

  const tone = ({
    at = 0,
    dur = 0.2,
    f,
    to = f,
    wave = "sine",
    gain = 0.5,
    attack = 0.003,
    bend = 4,
    slide = 1,
    fm = null,
    vib = null,
  }) => {
    const start = Math.round(at * RATE);
    const total = Math.round(dur * RATE);
    const rise = Math.max(1, attack * RATE);
    const shape = WAVES[wave];
    let phase = 0;
    let mod = 0;
    room(start + total);
    for (let i = 0; i < total; i++) {
      const x = i / total;
      let pitch = f * (to / f) ** (x ** slide);
      if (vib) {
        pitch *= 1 + vib[1] * Math.sin((2 * Math.PI * vib[0] * i) / RATE);
      }
      let extra = 0;
      if (fm) {
        mod += (2 * Math.PI * pitch * fm[0]) / RATE;
        extra = Math.sin(mod) * fm[1] * Math.exp(-(fm[2] ?? 3) * x);
      }
      phase += (2 * Math.PI * pitch) / RATE;
      buffer[start + i] += shape(phase + extra) * gain * envelope(i, total, rise, bend);
    }
  };

  const noise = ({
    at = 0,
    dur = 0.2,
    f = 1000,
    to = f,
    q = 1,
    type = "band",
    gain = 0.5,
    attack = 0.003,
    bend = 4,
    slide = 1,
    flutter = 0,
  }) => {
    const start = Math.round(at * RATE);
    const total = Math.round(dur * RATE);
    const rise = Math.max(1, attack * RATE);
    const k = 1 / q;
    let low = 0;
    let band = 0;
    let a1 = 0;
    let a2 = 0;
    let a3 = 0;
    room(start + total);
    for (let i = 0; i < total; i++) {
      if (i % 24 === 0) {
        const cut = Math.min(RATE * 0.45, Math.max(25, f * (to / f) ** ((i / total) ** slide)));
        const g = Math.tan((Math.PI * cut) / RATE);
        a1 = 1 / (1 + g * (g + k));
        a2 = g * a1;
        a3 = g * a2;
      }
      const input = random() * 2 - 1;
      const v3 = input - low;
      const v1 = a1 * band + a2 * v3;
      const v2 = low + a2 * band + a3 * v3;
      band = 2 * v1 - band;
      low = 2 * v2 - low;
      const out = type === "low" ? v2 : type === "high" ? input - k * v1 - v2 : v1 * k * 1.6;
      const shake = flutter ? 0.6 + 0.4 * Math.sin((2 * Math.PI * flutter * i) / RATE) : 1;
      buffer[start + i] += out * gain * shake * envelope(i, total, rise, bend);
    }
  };

  /** Something solid gets hit. `tune` is the lowest pitch, `ring` stretches how long it sounds. */
  const struck = ({ at = 0, kind, tune, gain = 0.5, ring = 1, loose = 0.02 }) => {
    for (const [ratio, seconds, loud] of MATERIALS[kind]) {
      const f = tune * ratio * (1 + between(-loose, loose));
      if (f < RATE * 0.45) {
        tone({ at, dur: seconds * ring * 2.2, f, gain: gain * loud, attack: 0.0008, bend: 5 });
      }
    }
    noise({ at, dur: 0.012, f: tune * 6, q: 0.7, gain: gain * 0.7, attack: 0.0005 });
  };

  /** A handful of tiny clicks: rubble, sparks, keys. */
  const grains = ({ at = 0, dur = 0.3, count = 10, f = 2000, to = f, q = 2, gain = 0.3, size = 0.02 }) => {
    for (let i = 0; i < count; i++) {
      const x = random() ** 1.6;
      noise({
        at: at + x * dur,
        dur: size * between(0.6, 1.5),
        f: f * (to / f) ** x * between(0.7, 1.4),
        q,
        gain: gain * (1 - x * 0.7) * between(0.5, 1),
        attack: 0.0006,
      });
    }
  };

  /** Air that rushes past: louder and brighter in the middle. */
  const whoosh = ({ at = 0, dur = 0.24, low = 350, high = 1800, q = 1.3, gain = 0.5 }) => {
    noise({ at, dur: dur * 0.55, f: low, to: high, q, gain, attack: dur * 0.4, bend: 1.2 });
    noise({
      at: at + dur * 0.4,
      dur: dur * 0.6,
      f: high,
      to: low,
      q,
      gain: gain * 0.8,
      attack: 0.03,
      bend: 3,
    });
  };

  /** The weight under an impact. */
  const thump = ({ at = 0, f = 150, to = 42, dur = 0.24, gain = 0.8 }) =>
    tone({ at, dur, f, to, gain, attack: 0.0015, bend: 4.5, slide: 0.45 });

  const finish = (drive = 1) => {
    const out = buffer.slice(0, length);
    let peak = 1e-6;
    for (let i = 0; i < out.length; i++) {
      out[i] = Math.tanh(out[i] * drive);
      peak = Math.max(peak, Math.abs(out[i]));
    }
    const scale = 0.92 / peak;
    for (let i = 0; i < out.length; i++) {
      out[i] *= scale;
    }
    return out;
  };

  return { tone, noise, struck, grains, whoosh, thump, between, finish };
}
