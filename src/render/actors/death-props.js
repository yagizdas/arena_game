import {
  BufferAttribute,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { TAU } from "../../core/math.js";

export function createDeathProps() {
  const A = (E, x) => {
    E = E.index ? E.toNonIndexed() : E;
    E.deleteAttribute("uv");
    const G = E.attributes.position.count;
    const H = new Float32Array(G * 3);
    const R = new Color(x);
    for (let C = 0; C < G; C++) {
      R.toArray(H, C * 3);
    }
    E.setAttribute("color", new BufferAttribute(H, 3));
    return E;
  };

  const e = A(
    new LatheGeometry(
      [
        [0.001, -0.16],
        [0.1, -0.16],
        [0.115, -0.1],
        [0.075, 0],
        [0.1, 0.12],
        [0.105, 0.16],
      ].map((E) => new Vector2(...E)),
      14,
    ),
    "#c8431a",
  );

  const t = A(
    new LatheGeometry(
      [
        [0.103, 0.13],
        [0.115, 0.22],
        [0.107, 0.22],
        [0.098, 0.13],
      ].map((E) => new Vector2(...E)),
      14,
    ),
    "#fff1dc",
  );

  const i = A(new CylinderGeometry(0.2, 0.12, 0.035, 16).translate(0, -0.18, 0), "#fff1dc");
  const n = 1.75;
  const s = mergeGeometries([e, t, i]).scale(n, n, n);
  const o = new Shape();
  o.absellipse(0, 0, 0.2, 0.46, 0, TAU);

  const a = new ExtrudeGeometry(o, {
    depth: 0.09,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 2,
    curveSegments: 10,
  }).rotateX(-Math.PI / 2);

  const c = new TorusGeometry(0.21, 0.075, 6, 12, Math.PI).scale(1, 0.95, 1.6).translate(0, 0.06, 0.14);
  const r = mergeGeometries([A(a, "#2f6d9e"), A(c, "#df1d1c")]).scale(1.5, 1.5, 1.5);
  const B = A(new TorusGeometry(0.42, 0.06, 8, 28).rotateX(Math.PI / 2), "#ffd45c");
  const l = new Shape();

  for (let E = 0; E < 10; E++) {
    const x = (E / 10) * TAU;
    const G = E % 2 ? 0.1 : 0.24;
    l[E ? "lineTo" : "moveTo"](Math.sin(x) * G, Math.cos(x) * G);
  }

  const d = A(
    new ExtrudeGeometry(l, {
      depth: 0.06,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      bevelSegments: 1,
    }).translate(0, 0, -0.03),
    "#ffc93a",
  );

  const u = new Shape();

  [
    [-0.3, 0.34],
    [0.3, 0.34],
    [0.3, 0.2],
    [-0.06, -0.2],
    [0.3, -0.2],
    [0.3, -0.34],
    [-0.3, -0.34],
    [-0.3, -0.2],
    [0.06, 0.2],
    [-0.3, 0.2],
  ].forEach((E, x) => u[x ? "lineTo" : "moveTo"](...E));

  const w = A(
    new ExtrudeGeometry(u, {
      depth: 0.08,
      bevelEnabled: false,
    }).translate(0, 0, -0.04),
    "#ffeacb",
  );

  const F = A(new CylinderGeometry(0.44, 0.4, 0.34, 10, 1, true), "#f2b32c");
  const p = [];

  {
    const E = F.attributes.position;
    for (let x = 0; x < E.count; x++) {
      if (E.getY(x) > 0) {
        const G = Math.round(Math.atan2(E.getX(x), E.getZ(x)) / (TAU / 10));
        E.setY(x, Math.abs(G) % 2 ? 0.02 : 0.36);
      }
    }
  }

  p.push(F);

  for (let E = 0; E < 5; E++) {
    const x = (E * 2 * TAU) / 10;
    p.push(
      A(new SphereGeometry(0.07, 7, 5).translate(Math.sin(x) * 0.45, 0.38, Math.cos(x) * 0.45), "#df1d1c"),
    );
  }

  const Q = mergeGeometries(p);
  Q.computeVertexNormals();

  return {
    tea: s,
    slipper: r,
    halo: B,
    star: d,
    zed: w,
    crown: Q,
  };
}
