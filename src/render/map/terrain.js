import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from "three";
import { clamp, smoothstep } from "../../core/math.js";
import { ARENA } from "../../data/arena.js";
import { world } from "../current-map.js";
import { hash2, valueNoise } from "./helpers.js";
import { shoreDistance } from "./land.js";

export const groundHeight = (x, z) => {
  const inside = shoreDistance(x, z);
  if (inside > -0.3) {
    return 0;
  }
  if (world.currentMap) {
    return -4;
  }
  // a rock face that steps back a little on its way down
  const ledge = valueNoise(x * 0.45 + 3, z * 0.6 + 8);
  return -2.4 - (8 + ledge * 2) * smoothstep(0.5 + ledge * 0.9, 3.4, -inside);
};

/** How much of each floor there is: [lane and bases, unused, courtyard behind the wall]. */
export const groundWeights = (x, z) => {
  const court = Math.abs(x) < ARENA.WX && z < ARENA.WZ ? 1 : 0;
  return [1 - court, 0, court];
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
