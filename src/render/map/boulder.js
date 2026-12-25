import { clamp, smoothstep } from "../../core/math.js";
import { icosphere, paintGeometry } from "./geometry.js";
import { color, valueNoise3, vec3 } from "./helpers.js";

const ROCK_COLORS = [color("#4a4a48"), color("#8b8880"), color("#a5a196")];
const MOSS_COLORS = [color("#54614d"), color("#66735a")];

export function createBoulder(seed, width, height, depth, moss = 0.6, detail = 3) {
  const o = icosphere(detail);
  const a = o.attributes.position;
  const c = vec3();
  const r = seed * 7.3;
  for (let l = 0; l < a.count; l++) {
    c.fromBufferAttribute(a, l);
    const d =
      valueNoise3(c.x * 1.5 + r, c.y * 1.5, c.z * 1.5) * 0.3 +
      valueNoise3(c.x * 4 + r, c.y * 4, c.z * 4) * 0.1;
    c.multiplyScalar(1 + d);
    c.y = Math.min(c.y, 0.86 + d * 0.3);
    a.setXYZ(l, c.x * width, c.y * height, c.z * depth);
  }
  o.computeVertexNormals();
  const B = color();
  return paintGeometry(o, (l, d) => {
    const u = valueNoise3(l.x * 2.6 + r, l.y * 2.6, l.z * 2.6) * 0.5 + 0.5;
    B.lerpColors(ROCK_COLORS[1], ROCK_COLORS[2], u).lerp(
      ROCK_COLORS[0],
      clamp(0.75 - (l.y / height) * 0.9 - d.y * 0.25),
    );
    const w = smoothstep(0.35, 0.8, d.y + (u - 0.5) * 0.9 + moss - 0.6) * (moss > 0 ? 1 : 0);
    return B.lerp(u > 0.5 ? MOSS_COLORS[1] : MOSS_COLORS[0], w);
  });
}

export const BARK_COLORS = [color("#3a271a"), color("#735539"), color("#a08362")];
