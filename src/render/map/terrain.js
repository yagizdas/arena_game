import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from "three";
import { clamp, smoothstep } from "../../core/math.js";
import { ARENA } from "../../data/arena.js";
import { world } from "../current-map.js";
import { hash2, valueNoise } from "./helpers.js";
import { campusGroundWeights } from "./yeditepe.js";

const DIRT_PATHS = [
  ...ARENA.GAPS.map((A) => [
    [A, -3.4],
    [A + 0.3, -6.2],
    [A - 0.2, -9],
    [A * 0.94, -11.2],
  ]),
  [
    [-31, -13.6],
    [-26, -11.6],
    [-22.4, -11.4],
    [-17, -12.8],
    [-12, -13.6],
    [-7.6, -11.6],
    [0, -13.2],
    [7.6, -11.6],
    [12, -13.6],
    [17, -12.8],
    [22.4, -11.4],
    [26, -11.6],
    [31, -13.6],
  ],
];

const distanceToSegment = (x, z, [t, i], [n, s]) => {
  const o = n - t;
  const a = s - i;
  const c = clamp(((x - t) * o + (z - i) * a) / (o * o + a * a));
  return Math.hypot(x - t - o * c, z - i - a * c);
};

export const shoreDistance = (x, z) => {
  if (world.currentMap) {
    return 30;
  }
  const t = valueNoise(x * 0.33 + 9, z * 0.33 + 4);
  const i = valueNoise(x * 0.11 + 40, 2.5);
  const n = smoothstep(35, 41, Math.abs(x));
  return Math.min(6.55 + t * 0.7 - z, z + 22.2 + i * 2.6 - n * 3.5 + t, 59.5 + t * 2.5 + i * 3 - Math.abs(x));
};

export const groundHeight = (x, z) => {
  if (world.currentMap) {
    return 0;
  }
  const inside = shoreDistance(x, z);
  if (inside > 0) {
    return z < -18
      ? smoothstep(0, 1.5, inside) * smoothstep(-18, -20, z) * 0.35 * valueNoise(x * 0.5, z * 0.5)
      : 0;
  }
  // a rock face that steps back a little on its way down
  const ledge = valueNoise(x * 0.45 + 3, z * 0.6 + 8);
  return (
    -1.6 * smoothstep(0, 0.5, -inside) - (8.5 + ledge * 2) * smoothstep(0.35 + ledge * 0.9, 3.2, -inside)
  );
};

export const groundWeights = (x, z) => {
  if (world.currentMap) {
    return campusGroundWeights(x, z);
  }
  const t = Math.abs(x);
  const i = (valueNoise(x * 0.28, z * 0.28 + 50) - 0.5) * 1.5 + (valueNoise(x * 0.9, z * 0.9) - 0.5) * 0.5;
  const n = smoothstep(31, 36, t);
  let s = 1 - smoothstep(3.5, 5.7, Math.abs(z + 0.15) + i - n * 1.6);
  s *= 1 - smoothstep(49, 53, t + i);
  const o = smoothstep(-6.4, -8.6, z + i * 0.5) * (1 - smoothstep(35.5, 38, t));
  let a = 0;
  for (let r = 0; r < DIRT_PATHS.length; r++) {
    const B = DIRT_PATHS[r];
    const l = r < 4 ? 1.75 : 1.15;
    for (let d = 0; d < B.length - 1; d++) {
      const u = distanceToSegment(x, z, B[d], B[d + 1]) + i * 0.45;
      if (u < l + 0.9) {
        a = Math.max(a, 1 - smoothstep(l - 0.7, l + 0.9, u));
      }
    }
  }
  a = Math.max(a, 1 - smoothstep(3.7, 5.5, Math.hypot(x - ARENA.PIT[0], z - ARENA.PIT[1]) + i * 0.5));
  for (const [r, B] of ARENA.CAMPS) {
    a = Math.max(a, 1 - smoothstep(2.5, 4.1, Math.hypot(x - r, z - B) + i * 0.5));
  }
  const c =
    smoothstep(36.5, 38.5, t + i * 0.4) *
    smoothstep(-14.5, -13, z + i) *
    (1 - smoothstep(56, 58, t + i)) *
    0.85;
  return [Math.max(s, c), o, a];
};

export function createNoiseTexture() {
  const e = new Uint8Array(1048576);
  const t = [];
  for (let n = 0; n < 576; n++) {
    t.push([((n % 24) + hash2(n, 5)) / 24, (((n / 24) | 0) + hash2(n, 9)) / 24]);
  }
  for (let n = 0, s = 0; n < 512; n++) {
    for (let o = 0; o < 512; o++, s += 4) {
      const a = o / 512;
      const c = n / 512;
      let r = 0;
      let B = 0;
      let l = 0;
      let d = 0.5;
      for (let Q = 0, E = 8; Q < 5; Q++, E *= 2, d /= 2) {
        r += d * valueNoise(a * E + Q * 3, c * E, E);
      }
      d = 0.55;
      for (let Q = 0, E = 64; Q < 3; Q++, E *= 2, d /= 2) {
        B += d * valueNoise(a * E, c * E + Q * 7, E);
      }
      const u = c + Math.sin(a * 2 * Math.PI * 3) * 0.012;
      l = 0.6 * valueNoise(a * 128, u * 20, 128, 20) + 0.4 * valueNoise(a * 256 + 9, u * 44, 256, 44);
      const w = Math.floor(a * 24);
      const F = Math.floor(c * 24);
      let p = 9;
      for (let Q = -1; Q < 2; Q++) {
        for (let E = -1; E < 2; E++) {
          const x = (w + E + 24) % 24;
          const G = (F + Q + 24) % 24;
          const H = t[G * 24 + x];
          let R = Math.abs(H[0] - a);
          let C = Math.abs(H[1] - c);
          R = Math.min(R, 1 - R);
          C = Math.min(C, 1 - C);
          p = Math.min(p, Math.hypot(R, C) * 24);
        }
      }
      e[s] = clamp(r * 1.5 - 0.25) * 255;
      e[s + 1] = clamp(B * 1.5 - 0.22) * 255;
      e[s + 2] = clamp(1 - p) * 255;
      e[s + 3] = clamp(l * 1.7 - 0.35) * 255;
    }
  }
  const i = new DataTexture(e, 512, 512);
  i.wrapS = i.wrapT = RepeatWrapping;
  i.magFilter = LinearFilter;
  i.minFilter = LinearMipmapLinearFilter;
  i.generateMipmaps = true;
  i.anisotropy = 4;
  i.needsUpdate = true;
  return i;
}
