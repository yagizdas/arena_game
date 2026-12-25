export const seededRandom = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export const smoothstep = (from, to, value) => {
  value = clamp((value - from) / (to - from));
  return value * value * (3 - 2 * value);
};

export const TAU = Math.PI * 2;
export const HALF_PI = Math.PI / 2;
export const wrapAngle = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
export const lerpAngle = (from, to, t) => from + wrapAngle(to - from) * t;

export const hash1 = (seed) => {
  const e = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return e - Math.floor(e);
};

export const lerp = (a, b, t) => a + (b - a) * t;

export const easeOutBack = (t) => {
  t = clamp(t) - 1;
  return 1 + 2.7 * t * t * t + 1.7 * t * t;
};
