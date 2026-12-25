import {
  BoxGeometry,
  BufferGeometry,
  ConeGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { HALF_PI } from "../../core/math.js";
import { cachedColor } from "./math.js";
import { CREAM, WHITE } from "./palette.js";
import { createSlipper, extrude, layFlat, paint, polygon } from "./shape-kit.js";

export const ATTACK_SHAPES = {
  biyik: () => {
    const A = new Shape();
    A.moveTo(0, 0.12);
    A.bezierCurveTo(0.3, 0.5, 0.7, 0.3, 1, 0.42);
    A.bezierCurveTo(0.95, -0.1, 0.5, -0.42, 0, -0.16);
    A.bezierCurveTo(-0.5, -0.42, -0.95, -0.1, -1, 0.42);
    A.bezierCurveTo(-0.7, 0.3, -0.3, 0.5, 0, 0.12);
    return [layFlat(paint(extrude(A, 0.16, 0.05), WHITE)), "spin"];
  },
  ok: () => [
    layFlat(
      paint(
        extrude(
          polygon([
            [-0.13, -1],
            [0.13, -1],
            [0.11, 0.12],
            [0.52, 0.02],
            [0, 1],
            [-0.52, 0.02],
            [-0.11, 0.12],
          ]),
          0.14,
          0.04,
        ),
        WHITE,
      ),
    ),
    "point",
  ],
  terlik: () => [createSlipper(WHITE, CREAM), "tumble"],
  top: () => [paint(new SphereGeometry(0.95, 14, 10), WHITE), "roll"],
  simit: () => {
    const A = [paint(new TorusGeometry(0.68, 0.27, 10, 24).rotateX(HALF_PI), WHITE)];
    for (let e = 0; e < 26; e++) {
      const t = e * 2.4;
      const i = ((e % 5) - 2) * 0.5;
      A.push(
        paint(
          new BoxGeometry(0.07, 0.05, 0.14)
            .rotateY(e)
            .translate(
              Math.cos(t) * (0.68 + 0.27 * Math.sin(i)),
              0.28 * Math.cos(i),
              Math.sin(t) * (0.68 + 0.27 * Math.sin(i)),
            ),
          "#fff0c8",
        ),
      );
    }
    return [mergeGeometries(A), "spin"];
  },
  kil: () => [
    mergeGeometries(
      [-0.34, -0.12, 0.12, 0.34].map((A, e) =>
        paint(
          new ConeGeometry(0.12, 1.8, 5)
            .rotateX(HALF_PI)
            .rotateY(A)
            .translate(A * 1.1, (e % 2) * 0.1, -Math.abs(A)),
          WHITE,
        ),
      ),
    ),
    "point",
  ],
  dalga: () => {
    const e = [
      [-0.42, 0],
      [-0.3, 0.3],
      [-0.05, 0.62],
      [0.28, 0.74],
      [0.5, 0.58],
      [0.42, 0.48],
      [0.24, 0.5],
      [0.12, 0.3],
      [0.16, 0],
    ];
    const t = [];
    const i = [];
    const n = [];
    const s = e.length;
    for (let c = 0; c <= 22; c++) {
      const r = (c / 22 - 0.5) * 2.5;
      const B = Math.cos(r * 0.62) ** 0.7;
      e.forEach(([l, d], u) => {
        const w = 0.95 + l * 0.42 * B;
        t.push(Math.sin(r) * w, d * B * 0.8, Math.cos(r) * w - 0.55);
        cachedColor(d > 0.55 || u > 5 ? "#ffffff" : "#bfe6ff").toArray(i, i.length);
      });
    }
    for (let c = 0; c < 22; c++) {
      for (let r = 0; r < s - 1; r++) {
        const B = c * s + r;
        n.push(B, B + 1, B + s, B + 1, B + s + 1, B + s);
      }
    }
    const o = new BufferGeometry();
    o.setAttribute("position", new Float32BufferAttribute(t, 3));
    o.setAttribute("color", new Float32BufferAttribute(i, 3));
    o.setIndex(n);
    const a = o.toNonIndexed();
    a.computeVertexNormals();
    return [a, "surf"];
  },
  cakil: () => {
    const A = new IcosahedronGeometry(1, 1);
    const e = A.attributes.position;
    for (let t = 0; t < e.count; t++) {
      const i = e.getX(t);
      const n = e.getY(t);
      const s = e.getZ(t);
      const o = 0.82 + 0.18 * Math.sin(i * 5 + n * 3 + s * 4);
      e.setXYZ(t, i * o, n * o * 0.8, s * o);
    }
    A.computeVertexNormals();
    return [paint(A, WHITE), "tumble"];
  },
  isin: () => [
    mergeGeometries([
      paint(new SphereGeometry(0.42, 10, 8).scale(1, 1, 2.35), WHITE),
      paint(new SphereGeometry(0.24, 8, 6).scale(1, 1, 3.6), WHITE),
    ]),
    "point",
    1,
  ],
};
