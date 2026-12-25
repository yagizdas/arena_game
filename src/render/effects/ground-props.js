import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  IcosahedronGeometry,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { HALF_PI, TAU } from "../../core/math.js";
import { PROJECTILE_MODELS } from "./projectiles.js";
import { extrude, layFlat, paint, polygon } from "./shape-kit.js";

export const GROUND_PROPS = {
  hortum: () => paint(new CylinderGeometry(0.055, 0.055, 1, 7).rotateX(HALF_PI), "#bfeaf4"),
  damlacik: () => [paint(new IcosahedronGeometry(0.11, 1), "#ffd76a"), "still", 1],
  // wet cement with the empty sack left beside it
  beton: () =>
    mergeGeometries([
      paint(new BoxGeometry(0.8, 0.12, 0.5).rotateY(0.5).translate(1.7, 0.1, 0.9), "#cdc0a8"),
      paint(new BoxGeometry(0.82, 0.04, 0.16).rotateY(0.5).translate(1.7, 0.17, 0.9), "#d8472c"),
      ...[0, 1, 2, 3, 4, 5].map((i) =>
        paint(
          new IcosahedronGeometry(0.42 - (i % 3) * 0.08, 1)
            .scale(1.3, 0.24, 1)
            .translate(Math.sin(i * 2.4) * (0.4 + i * 0.27), 0.02, Math.cos(i * 2.4) * (0.4 + i * 0.27)),
          i % 2 ? "#a9a59c" : "#bdb8ad",
        ),
      ),
    ]),
  // an open paint can on its side feeds the lake
  boyagol: () =>
    mergeGeometries([
      paint(
        new CylinderGeometry(0.42, 0.42, 0.8, 16, 1, true).rotateZ(HALF_PI).translate(-1.75, 0.42, -1.0),
        "#e9e2f5",
      ),
      paint(
        new CylinderGeometry(0.36, 0.36, 0.04, 16).rotateZ(HALF_PI).translate(-1.4, 0.4, -1.0),
        "#ff5ab0",
      ),
      paint(
        new CylinderGeometry(0.43, 0.43, 0.1, 16).rotateZ(HALF_PI).translate(-2.12, 0.42, -1.0),
        "#8c979d",
      ),
    ]),
  muz: () =>
    mergeGeometries([
      ...[0, 1, 2, 3].map((A) =>
        paint(
          new TubeGeometry(
            new CatmullRomCurve3(
              [
                [0, 0.34, 0],
                [0.16, 0.36, 0],
                [0.4, 0.2, 0],
                [0.62, 0.05, 0],
                [0.8, 0.1, 0],
              ].map((e) => new Vector3(...e)),
            ),
            8,
            0.1,
            6,
          )
            .scale(1, 1, 1.5)
            .rotateY((A * TAU) / 4 + (A % 2) * 0.3),
          A % 2 ? "#ffe36b" : "#ffd22e",
        ),
      ),
      paint(new CylinderGeometry(0.05, 0.08, 0.22, 6).translate(0, 0.44, 0), "#7a5a1e"),
    ]),
  askida: () => PROJECTILE_MODELS.cay()[0].scale(0.46, 0.46, 0.46).translate(0, 0.42, 0),
  anahtar: () =>
    layFlat(
      paint(
        extrude(
          polygon([
            [-0.09, -1],
            [0.09, -1],
            [0.09, 0.45],
            [0.28, 0.6],
            [0.28, 0.95],
            [0.1, 1],
            [0.1, 0.75],
            [-0.1, 0.75],
            [-0.1, 1],
            [-0.28, 0.95],
            [-0.28, 0.6],
            [-0.09, 0.45],
          ]),
          0.12,
          0.03,
        ),
        "#cfd8df",
      ),
    ),
  durak: () =>
    mergeGeometries([
      paint(new CylinderGeometry(0.05, 0.05, 2.6, 7).translate(0, 1.3, 0), "#e8e2d2"),
      paint(new CylinderGeometry(0.55, 0.55, 0.08, 22).rotateX(HALF_PI).translate(0, 2.5, 0), "#f4c542"),
      paint(new BoxGeometry(0.56, 0.3, 0.12).translate(0, 2.52, 0), "#1f0f05"),
      paint(new BoxGeometry(0.44, 0.13, 0.14).translate(0, 2.56, 0), "#e6f4ff"),
    ]),
  kalp: () => {
    const A = new Shape();
    A.moveTo(0, -0.9);
    A.bezierCurveTo(-1.4, 0.1, -0.9, 1.1, 0, 0.45);
    A.bezierCurveTo(0.9, 1.1, 1.4, 0.1, 0, -0.9);
    return paint(extrude(A, 0.3, 0.08), "#ff5a7a")
      .scale(0.6, 0.6, 0.6)
      .translate(0, 1.3, 0);
  },
  carpi: () =>
    mergeGeometries(
      [0.78, -0.78].map((A) =>
        paint(new BoxGeometry(1.7, 0.12, 0.34).rotateY(A).translate(0, 0.08, 0), "#df1d1c"),
      ),
    ),
  daire: () => paint(new TorusGeometry(1.9, 0.09, 6, 36).rotateX(HALF_PI).translate(0, 0.08, 0), "#ffd23e"),
  konsol: () =>
    mergeGeometries([
      paint(new BoxGeometry(1.7, 1.15, 0.14).translate(0, 1.5, 0), "#17201a"),
      paint(new BoxGeometry(1.5, 0.95, 0.16).translate(0, 1.5, 0), "#0d1410"),
      ...[0, 1, 2, 3].map((A) =>
        paint(
          new BoxGeometry(0.5 + (A % 2) * 0.4, 0.08, 0.18).translate(-0.4 + (A % 2) * 0.2, 1.82 - A * 0.2, 0),
          "#6cf07a",
        ),
      ),
      paint(new CylinderGeometry(0.07, 0.07, 1, 8).translate(0, 0.5, 0), "#17201a"),
      paint(new CylinderGeometry(0.5, 0.55, 0.08, 16).translate(0, 0.04, 0), "#17201a"),
    ]),
  kovaindi: () =>
    mergeGeometries([
      paint(new CylinderGeometry(0.8, 0.58, 1.2, 18).translate(0, 0.6, 0), "#fff4e2"),
      ...[0, 1, 2, 3, 4, 5].map((A) =>
        paint(
          new BoxGeometry(0.26, 1.18, 0.1)
            .rotateX(-0.18)
            .translate(0, 0.6, 0.69)
            .rotateY(A * 1.047),
          "#7a4ad6",
        ),
      ),
      ...[0, 1, 2, 3, 4].map((A) =>
        paint(
          new IcosahedronGeometry(0.32, 1).translate(Math.sin(A * 1.25) * 0.4, 1.3, Math.cos(A * 1.25) * 0.4),
          "#c8843a",
        ),
      ),
    ]),
  cukur: () =>
    mergeGeometries(
      Array.from(
        {
          length: 18,
        },
        (A, e) =>
          paint(
            new IcosahedronGeometry(0.34 + (e % 3) * 0.1, 0).translate(
              Math.sin(e * 0.349) * 3.1,
              0.08,
              Math.cos(e * 0.349) * 3.1,
            ),
            e % 2 ? "#7a5330" : "#5c3c20",
          ),
      ),
    ),
  baraj: () =>
    mergeGeometries([
      paint(new BoxGeometry(0.8, 0.34, 0.62).translate(0, 0.17, 0), "#b9b4aa"),
      paint(new BoxGeometry(0.8, 0.95, 0.34).translate(0, 0.8, 0), "#cfcabf"),
      ...[-0.2, 0.2].map((A) =>
        paint(new BoxGeometry(0.18, 0.5, 0.36).rotateZ(-0.5).translate(A, 0.9, 0), "#e8a020"),
      ),
    ]),
  kurul: () =>
    mergeGeometries([
      paint(new CylinderGeometry(0.85, 0.85, 0.09, 20).translate(0, 0.7, 0), "#8a5a34"),
      ...[0, 1, 2].map((A) =>
        paint(
          new CylinderGeometry(0.05, 0.06, 0.7, 6).translate(0.55, 0.35, 0).rotateY((A * TAU) / 3),
          "#5c3a1f",
        ),
      ),
      paint(new BoxGeometry(0.5, 0.04, 0.36).rotateY(0.4).translate(0.1, 0.77, 0.1), "#fffaf0"),
      paint(new CylinderGeometry(0.09, 0.07, 0.22, 10).translate(-0.4, 0.85, 0.1), "#b5391a"),
    ]),
};
