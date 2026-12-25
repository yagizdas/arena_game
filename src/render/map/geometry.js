import {
  BoxGeometry,
  BufferAttribute,
  CatmullRomCurve3,
  CylinderGeometry,
  Euler,
  IcosahedronGeometry,
  LatheGeometry,
  Matrix4,
  Quaternion,
  TubeGeometry,
  Vector2,
} from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { lerp } from "../../core/math.js";
import { color, vec3 } from "./helpers.js";

export const stripAttributes = (geometry) => {
  for (const e of Object.keys(geometry.attributes)) {
    if (!["position", "normal", "color"].includes(e)) {
      geometry.deleteAttribute(e);
    }
  }
  return geometry;
};

export const paintGeometry = (geometry, fill) => {
  stripAttributes(geometry);
  const t = geometry.attributes.position;
  const i = geometry.attributes.normal;
  const n = new Float32Array(t.count * 3);
  const s = vec3();
  const o = vec3();
  const a = typeof fill != "function" && color(fill);
  for (let c = 0; c < t.count; c++) {
    const r = a || fill(s.fromBufferAttribute(t, c), o.fromBufferAttribute(i, c));
    n[c * 3] = r.r;
    n[c * 3 + 1] = r.g;
    n[c * 3 + 2] = r.b;
  }
  geometry.setAttribute("color", new BufferAttribute(n, 3));
  if (!geometry.index) {
    geometry.setIndex([...Array(t.count).keys()]);
  }
  return geometry;
};

export const place = (geometry, x, y, z, ry = 0, scale = 1, rx = 0, rz = 0) =>
  geometry.applyMatrix4(
    new Matrix4().compose(
      vec3(x, y, z),
      new Quaternion().setFromEuler(new Euler(rx, ry, rz, "YXZ")),
      typeof scale == "number" ? vec3(scale, scale, scale) : vec3(...scale),
    ),
  );

export const icosphere = (detail) => {
  const e = new IcosahedronGeometry(1, detail);
  e.deleteAttribute("uv");
  e.deleteAttribute("normal");
  const t = mergeVertices(e, 1e-4);
  t.computeVertexNormals();
  return t;
};

export const box = (width, height, depth, fill, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) =>
  place(paintGeometry(new BoxGeometry(width, height, depth), fill), x, y, z, ry, 1, rx, rz);

export const cylinder = (top, bottom, height, fill, x = 0, y = 0, z = 0, segments = 8, rx = 0, rz = 0) =>
  place(paintGeometry(new CylinderGeometry(top, bottom, height, segments), fill), x, y, z, 0, 1, rx, rz);

export const latheShape = (points, fill, segments = 20) =>
  paintGeometry(
    new LatheGeometry(
      points.map((i) => new Vector2(...i)),
      segments,
    ),
    fill,
  );

export const tubeAlong = (points, startRadius, endRadius, segments, radialSegments, fill) => {
  const o = new CatmullRomCurve3(points);
  const a = new TubeGeometry(o, segments, 1, radialSegments, false);
  const c = a.attributes.position;
  const r = vec3();
  const B = vec3();
  for (let l = 0; l <= segments; l++) {
    o.getPointAt(l / segments, r);
    const d = lerp(startRadius, endRadius, (l / segments) ** 0.8);
    for (let u = 0; u <= radialSegments; u++) {
      const w = l * (radialSegments + 1) + u;
      B.fromBufferAttribute(c, w)
        .sub(r)
        .multiplyScalar(
          d * (radialSegments > 5 ? 1 + 0.13 * Math.sin((u / radialSegments) * 6.283 * 3 + l * 0.5) : 1),
        )
        .add(r);
      c.setXYZ(w, B.x, B.y, B.z);
    }
  }
  a.computeVertexNormals();
  return paintGeometry(a, fill);
};
