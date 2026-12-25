import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { HALF_PI, TAU } from "../../core/math.js";
import { EVIL_RED, WHITE } from "./palette.js";
import { paintFaces, extrude, lathe, layFlat, paint, polygon } from "./shape-kit.js";

export const PROJECTILE_MODELS = {
  mermi: () => [
    mergeGeometries([
      paint(new CylinderGeometry(0.13, 0.13, 1.5, 7).rotateX(HALF_PI), "#ffd46b"),
      paint(new ConeGeometry(0.13, 0.4, 7).rotateX(HALF_PI).translate(0, 0, 0.95), "#fff6c0"),
      paint(new ConeGeometry(0.12, 1.4, 6).rotateX(-HALF_PI).translate(0, 0, -1.4), "#ff9a3a"),
    ]),
    "point",
    1,
  ],
  duduk: () => [
    mergeGeometries([
      paint(new TorusGeometry(0.9, 0.13, 6, 24, 2.4).rotateZ(0.37).translate(0, 0, 0.6), "#ffb04a"),
      paint(new TorusGeometry(0.62, 0.12, 6, 20, 2.4).rotateZ(0.37).translate(0, 0, 0), "#ffd46b"),
      paint(new TorusGeometry(0.36, 0.1, 6, 16, 2.4).rotateZ(0.37).translate(0, 0, -0.6), "#fff6d0"),
    ]),
    "point",
    1,
  ],
  kola: () => [
    mergeGeometries([
      paint(new SphereGeometry(0.62, 14, 10).scale(1, 0.9, 1.5), "#ffc81e"),
      paint(new SphereGeometry(0.4, 12, 9).translate(0.42, 0.2, -0.75), "#ffd95a"),
      paint(new SphereGeometry(0.34, 12, 9).translate(-0.4, -0.05, -1.0), "#fff0a8"),
      paint(new SphereGeometry(0.26, 10, 8).translate(0.1, 0.45, -1.35), "#fff8dc"),
      paint(new SphereGeometry(0.2, 10, 8).translate(-0.2, 0.3, 0.95), "#fff8dc"),
    ]),
    "point",
  ],
  cimento: () => [
    mergeGeometries([
      paint(new BoxGeometry(1.5, 0.7, 1.0, 2, 2, 2), "#cdc0a8"),
      paint(new BoxGeometry(1.53, 0.73, 0.32), "#d8472c"),
      paint(new IcosahedronGeometry(0.3, 0).translate(0.8, 0.3, 0.3), "#a9a59c"),
    ]),
    "tumble",
  ],
  kule: () => [
    mergeGeometries([
      paint(new CylinderGeometry(0.34, 0.34, 1.0, 12).rotateX(HALF_PI), "#e8a03c"),
      paint(new SphereGeometry(0.34, 12, 8).scale(1, 1, 1.5).translate(0, 0, 0.5), "#c4552e"),
      paint(new CylinderGeometry(0.38, 0.38, 0.12, 12).rotateX(HALF_PI).translate(0, 0, -0.45), "#fff2d6"),
    ]),
    "point",
  ],
  isinok: () => [
    mergeGeometries([paint(new SphereGeometry(0.24, 10, 8).scale(1, 1, 3), "#7db8ff")]),
    "point",
  ],
  imlec: () => [
    layFlat(
      paint(
        extrude(
          polygon([
            [0, 1],
            [0.62, -0.5],
            [0.16, -0.36],
            [0.3, -1],
            [0.02, -1.08],
            [-0.16, -0.4],
            [-0.5, -0.66],
          ]),
          0.16,
          0.05,
        ),
        "#fffdf6",
      ),
    ),
    "point",
  ],
  bigimlec: () => [
    mergeGeometries([
      layFlat(
        paint(
          extrude(
            polygon([
              [0, 1],
              [0.62, -0.5],
              [0.16, -0.36],
              [0.3, -1],
              [0.02, -1.08],
              [-0.16, -0.4],
              [-0.5, -0.66],
            ]),
            0.2,
            0.05,
          ),
          "#fffdf6",
        ),
      ),
      layFlat(
        paint(
          extrude(
            polygon([
              [0, 1.25],
              [0.86, -0.66],
              [0.3, -0.5],
              [0.46, -1.2],
              [-0.06, -1.3],
              [-0.24, -0.6],
              [-0.74, -0.9],
            ]),
            0.1,
            0.03,
          ),
          "#2a8fd0",
        ),
      ).translate(0, -0.06, 0),
    ]),
    "point",
  ],
  tup: () => [
    mergeGeometries([
      paint(
        lathe(
          [
            [0.001, -0.8],
            [0.62, -0.8],
            [0.68, -0.68],
            [0.2, 0.2],
            [0.2, 0.75],
            [0.28, 0.8],
            [0.001, 0.8],
          ],
          16,
        ),
        "#dff2ff",
      ),
      paint(new ConeGeometry(0.6, 0.75, 14).translate(0, -0.38, 0), "#8af03a"),
    ]),
    "tumble",
  ],
  oje: () => [
    mergeGeometries([
      paint(new BoxGeometry(0.95, 0.95, 0.95).translate(0, -0.35, 0), "#ff4fa0"),
      paint(new CylinderGeometry(0.22, 0.3, 0.95, 12).translate(0, 0.6, 0), "#1f0f1a"),
    ]),
    "tumble",
  ],
  boyakova: () => [
    mergeGeometries([
      paint(new CylinderGeometry(0.72, 0.56, 1.1, 16), "#c9d2d8"),
      paint(new CylinderGeometry(0.66, 0.66, 0.06, 16).translate(0, 0.55, 0), "#4aa0ff"),
      paint(new SphereGeometry(0.3, 8, 6).translate(0.55, 0.45, 0), "#4aa0ff"),
    ]),
    "tumble",
  ],
  disk: () => [
    mergeGeometries([
      paint(new TorusGeometry(0.62, 0.3, 4, 30).rotateX(HALF_PI).scale(1, 0.16, 1), "#dfe6ff"),
      paint(new TorusGeometry(0.7, 0.07, 4, 30).rotateX(HALF_PI).scale(1, 0.9, 1), "#ff9ad8"),
      paint(new TorusGeometry(0.5, 0.06, 4, 30).rotateX(HALF_PI).scale(1, 0.95, 1), "#8af0c8"),
    ]),
    "spin",
  ],
  igne: () => [
    mergeGeometries([
      paint(new CylinderGeometry(0.2, 0.2, 1.1, 12).rotateX(HALF_PI), "#e8f6ff"),
      paint(new CylinderGeometry(0.17, 0.17, 0.6, 12).rotateX(HALF_PI).translate(0, 0.03, 0.2), "#ff6a7a"),
      paint(new ConeGeometry(0.05, 0.8, 6).rotateX(HALF_PI).translate(0, 0, 0.95), "#b9c6d0"),
      paint(new CylinderGeometry(0.3, 0.3, 0.08, 12).rotateX(HALF_PI).translate(0, 0, -0.55), "#9aa6b0"),
      paint(new CylinderGeometry(0.06, 0.06, 0.5, 8).rotateX(HALF_PI).translate(0, 0, -0.8), "#9aa6b0"),
    ]),
    "point",
  ],
  nerf: () => [
    mergeGeometries([
      layFlat(
        paint(
          extrude(
            polygon([
              [0.2, -1],
              [0.2, 0.1],
              [0.6, 0.1],
              [0, 1],
              [-0.6, 0.1],
              [-0.2, 0.1],
              [-0.2, -1],
            ]),
            0.26,
            0.05,
          ),
          "#ff4b3a",
        ),
      ),
    ]),
    "point",
  ],
  prompt: () => [
    mergeGeometries([
      paint(new BoxGeometry(1.5, 1.0, 0.3), "#7a4ad6"),
      paint(new BoxGeometry(1.3, 0.8, 0.34), "#17122a"),
      paint(new BoxGeometry(0.34, 0.1, 0.38).rotateZ(-0.6).translate(-0.36, 0.1, 0), "#9dffb0"),
      paint(new BoxGeometry(0.34, 0.1, 0.38).rotateZ(0.6).translate(-0.36, -0.1, 0), "#9dffb0"),
      paint(new BoxGeometry(0.4, 0.1, 0.38).translate(0.16, -0.2, 0), "#9dffb0"),
    ]),
    "slide",
  ],
  tugla: () => [
    mergeGeometries([
      paint(new BoxGeometry(1.7, 0.7, 0.85), "#c4552e"),
      ...[-0.5, 0, 0.5].map((A) =>
        paint(new CylinderGeometry(0.16, 0.16, 0.74, 8).translate(A, 0, 0), "#7a2f18"),
      ),
    ]),
    "tumble",
  ],
  kemik: () => [
    mergeGeometries([
      paint(new SphereGeometry(0.55, 12, 9).scale(1, 1, 1.25).translate(0, 0, 0.45), "#c8843a"),
      paint(new CylinderGeometry(0.13, 0.13, 1.1, 8).rotateX(HALF_PI).translate(0, 0, -0.4), "#fff4e2"),
      ...[-1, 1].map((A) => paint(new SphereGeometry(0.2, 8, 6).translate(A * 0.14, 0, -0.95), "#fff4e2")),
    ]),
    "tumble",
  ],
  terlik: () => [
    mergeGeometries(
      [0, 1, 2, 3, 4, 5, 6].map((A) =>
        paint(
          new TorusGeometry(0.3, 0.1, 6, 12)
            .rotateX(A % 2 ? HALF_PI : 0)
            .translate(Math.sin(A * 0.9) * 0.8, 0, Math.cos(A * 0.9) * 0.8),
          "#f4c542",
        ),
      ),
    ),
    "spin",
  ],
  ggez: () => [
    mergeGeometries([
      paint(
        new TorusGeometry(0.95, 0.2, 4, 22, HALF_PI * 1.3)
          .rotateX(-HALF_PI)
          .rotateY(-HALF_PI * 0.35)
          .scale(1, 0.35, 1),
        "#c06aff",
      ),
      paint(
        new TorusGeometry(0.78, 0.1, 4, 22, HALF_PI * 1.2)
          .rotateX(-HALF_PI)
          .rotateY(-HALF_PI * 0.4)
          .scale(1, 0.5, 1)
          .translate(0, 0.02, 0.05),
        "#ff9af0",
      ),
    ]),
    "point",
  ],
  kafa: () => [
    mergeGeometries([
      paint(new SphereGeometry(0.72, 18, 14).scale(0.92, 1.05, 0.95), "#d9a07e"),
      paint(
        new SphereGeometry(0.77, 14, 8, 0, 6.283, 0, 1.15).scale(0.96, 1.02, 0.98).translate(0, 0.06, -0.06),
        "#1c1512",
      ),
      paint(new BoxGeometry(0.7, 0.07, 0.06).translate(0, 0.3, 0.63), "#1c1512"),
      ...[-0.24, 0.24].map((A) => paint(new SphereGeometry(0.1, 8, 6).translate(A, 0.08, 0.64), "#fffdf0")),
      paint(new BoxGeometry(0.34, 0.08, 0.06).translate(0, -0.34, 0.6), "#6a2a20"),
    ]),
    "tumble",
  ],
  bozuk: () => [
    mergeGeometries([
      paint(new CylinderGeometry(0.9, 0.9, 0.2, 22), "#f4c542"),
      paint(new TorusGeometry(0.8, 0.12, 6, 22).rotateX(HALF_PI).scale(1, 1.6, 1), "#fff0a8"),
      paint(new BoxGeometry(0.2, 0.3, 0.9), "#a87412"),
    ]),
    "spin",
  ],
  domates: () => [
    mergeGeometries([
      paintFaces(paint(new SphereGeometry(0.95, 14, 10).scale(1, 0.86, 1), "#e23a22"), (A, e) =>
        e > 0.35 ? "#f2563a" : "#d92c18",
      ),
      ...[0, 1, 2, 3, 4].map((A) =>
        paint(
          new ConeGeometry(0.15, 0.62, 4)
            .rotateZ(HALF_PI)
            .translate(0.3, 0.84, 0)
            .rotateY((A * TAU) / 5),
          "#3f8f2f",
        ),
      ),
    ]),
    "tumble",
  ],
  top: () => [
    paintFaces(paint(new IcosahedronGeometry(1, 3), WHITE), (A, e, t) => {
      let n = -1;
      for (const s of [-1, 1]) {
        for (const o of [-1, 1]) {
          n = Math.max(n, e * s + t * o * 1.618, A * s + e * o * 1.618, t * s + A * o * 1.618);
        }
      }
      return n / 1.902 > 0.925 ? "#1f0f05" : "#fffdf6";
    }),
    "roll",
  ],
  karpuz: () => [
    paintFaces(paint(new SphereGeometry(1, 28, 16).scale(1, 1, 1.12), WHITE), (A, e, t) =>
      Math.abs(Math.sin(Math.atan2(A, e) * 5 + Math.sin(t * 7) * 0.35)) > 0.72 ? "#14481d" : "#3f9b45",
    ),
    "roll",
  ],
  pompa: () => [
    layFlat(
      mergeGeometries([
        paint(
          lathe(
            [
              [0.001, 1],
              [0.5, 0.96],
              [0.62, 0.62],
              [0.4, 0.34],
              [0.16, 0.24],
              [0.001, 0.24],
            ],
            16,
          ),
          "#c8432b",
        ),
        paint(new CylinderGeometry(0.09, 0.09, 1.5, 8).translate(0, -0.5, 0), "#d9a96a"),
      ]),
    ),
    "point",
  ],
  paket: () => [
    mergeGeometries([
      paint(new BoxGeometry(1.3, 0.9, 1.2), "#c08a50"),
      paint(new BoxGeometry(0.3, 0.93, 1.23), "#f0dcb4"),
      paint(new BoxGeometry(1.33, 0.24, 0.5).translate(0, 0.1, 0), EVIL_RED),
    ]),
    "tumble",
  ],
  cay: () => [
    mergeGeometries([
      paint(
        lathe([
          [0.001, -0.75],
          [0.42, -0.75],
          [0.48, -0.5],
          [0.3, 0],
          [0.42, 0.5],
          [0.44, 0.6],
          [0.001, 0.6],
        ]),
        "#b5391a",
      ),
      paint(
        lathe([
          [0.45, 0.5],
          [0.5, 0.95],
          [0.44, 0.95],
          [0.4, 0.5],
        ]),
        "#fff1dc",
      ),
      paint(new CylinderGeometry(0.85, 0.5, 0.12, 16).translate(0, -0.85, 0), "#fff1dc"),
    ]),
    "slide",
  ],
  seker: () => [paint(new BoxGeometry(1.25, 1.25, 1.25), "#fffaf0"), "tumble"],
  sinek: () => [
    mergeGeometries([
      paint(new SphereGeometry(0.34, 8, 6).scale(0.8, 0.8, 1.9), "#3a2f2a"),
      paint(new SphereGeometry(0.26, 8, 6).translate(0, 0.06, 0.72), EVIL_RED),
      paint(new ConeGeometry(0.05, 0.7, 5).rotateX(HALF_PI).translate(0, -0.02, 1.2), "#1f0f05"),
      ...[-1, 1].map((A) =>
        paint(
          new SphereGeometry(0.5, 8, 4)
            .scale(1.3, 0.06, 0.55)
            .rotateZ(A * 0.5)
            .translate(A * 0.68, 0.42, -0.05),
          "#e8f4ff",
        ),
      ),
    ]),
    "buzz",
  ],
  uydu: () => [
    mergeGeometries([
      paint(
        lathe(
          [
            [0.001, -0.5],
            [0.4, -0.5],
            [0.56, -0.15],
            [0.46, 0.28],
            [0.2, 0.42],
            [0.001, 0.44],
          ],
          16,
        ),
        "#d9e2ea",
      ),
      paint(new SphereGeometry(0.09, 8, 6).translate(0, 0.52, 0), EVIL_RED),
      paint(new CylinderGeometry(0.06, 0.11, 0.55, 7).rotateX(0.9).translate(0, 0.05, 0.66), "#b9c6d0"),
      ...[-1, 1].map((A) =>
        paintFaces(
          paint(new BoxGeometry(0.72, 0.05, 0.5, 4, 1, 3).translate(A * 1.02, 0, 0), "#2f6d9e"),
          (e, t, i) => ((Math.floor(e * 5.6) + Math.floor(i * 6)) % 2 ? "#2f6d9e" : "#4f97cf"),
        ),
      ),
      paint(new CylinderGeometry(0.03, 0.03, 1.4, 6).rotateZ(HALF_PI), "#8f9aa3"),
    ]),
    "hover",
  ],
};
