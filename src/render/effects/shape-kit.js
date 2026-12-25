import { BufferAttribute, ExtrudeGeometry, LatheGeometry, Shape, TorusGeometry, Vector2 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { HALF_PI, TAU } from "../../core/math.js";
import { cachedColor } from "./math.js";

export const paint = (geometry, fill) => {
  geometry = geometry.index ? geometry.toNonIndexed() : geometry;
  geometry.deleteAttribute("uv");
  const t = geometry.attributes.position.count;
  const i = new Float32Array(t * 3);
  const n = cachedColor(fill);
  for (let s = 0; s < t; s++) {
    n.toArray(i, s * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(i, 3));
  return geometry;
};

export const paintFaces = (geometry, colorAt) => {
  const t = geometry.attributes.position;
  const i = geometry.attributes.color;
  const n = (s, o) => (t["get" + s](o) + t["get" + s](o + 1) + t["get" + s](o + 2)) / 3;
  for (let s = 0; s < t.count; s += 3) {
    const o = cachedColor(colorAt(n("X", s), n("Y", s), n("Z", s)));
    for (let a = 0; a < 3; a++) {
      o.toArray(i.array, (s + a) * 3);
    }
  }
  return geometry;
};

export const lathe = (points, segments = 14) =>
  new LatheGeometry(
    points.map((t) => new Vector2(...t)),
    segments,
  );

export const extrude = (shape, depth, bevel = 0.04, segments = 2) =>
  new ExtrudeGeometry(shape, {
    depth: depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: segments,
    curveSegments: 10,
  }).translate(0, 0, -depth / 2);

export const polygon = (points) => {
  const e = new Shape();
  points.forEach((t, i) => e[i ? "lineTo" : "moveTo"](...t));
  return e;
};

export const layFlat = (geometry) => geometry.rotateX(HALF_PI);

export const createSlipper = (A, e) => {
  const t = new Shape();
  t.absellipse(0, 0, 0.42, 0.95, 0, TAU);
  return mergeGeometries([
    layFlat(paint(extrude(t, 0.16, 0.05), A)),
    paint(new TorusGeometry(0.42, 0.13, 6, 12, Math.PI).scale(1, 0.95, 1.8).translate(0, 0.06, 0.28), e),
  ]);
};
