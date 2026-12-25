import { seededRandom } from "../../core/math.js";
import { cylinder, icosphere, paintGeometry, place } from "./geometry.js";
import { color, valueNoise3 } from "./helpers.js";

export const createSquareTree = (seed, height) => {
  const r = seededRandom(seed);
  const g = [cylinder(0.18, 0.3, height * 0.5, "#6b4a2e", 0, height * 0.25, 0, 7)];
  const c = ["#5f7f4e", "#6d8c58", "#526f45"];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    const q = i ? 0.9 : 0;
    const e = icosphere(2);
    const P = e.attributes.position;
    for (let v = 0; v < P.count; v++) {
      const n = 1 + valueNoise3(P.getX(v) * 2 + i, P.getY(v) * 2, P.getZ(v) * 2 + seed) * 0.22;
      P.setXYZ(v, P.getX(v) * n, P.getY(v) * n, P.getZ(v) * n);
    }
    e.computeVertexNormals();
    g.push(
      place(
        paintGeometry(e, (p, n) => color(c[i % 3]).multiplyScalar(0.7 + 0.42 * Math.max(0, n.y))),
        Math.sin(a) * q * height * 0.14,
        height * (0.62 + (i ? (i % 2) * 0.1 : 0.2)),
        Math.cos(a) * q * height * 0.14,
        0,
        height * (0.2 + r() * 0.06),
      ),
    );
  }
  return g;
};

