import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Matrix3,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { TAU, seededRandom, smoothstep } from "../../core/math.js";

const tmpPoint = new Vector3();
const tmpNormal = new Vector3();
const tmpColor = new Color();
const tmpMatrix = new Matrix4();
const tmpNormalMatrix = new Matrix3();

export const transform = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion().setFromEuler(new Euler(rx, ry, rz, "YXZ")),
    new Vector3(sx, sy, sz),
  );

export function createBuilder(seed) {
  const e = [];
  const t = [];
  const i = [];
  const n = [];
  const s = [];
  const o = [];
  const a = seededRandom(seed);

  const c = {
    base: new Matrix4(),
    part: 0,
    r: a,
    ao: 0,
  };

  c.add = (r, B, l = "#fff", d = {}) => {
    tmpMatrix.copy(c.base);
    if (B) {
      tmpMatrix.multiply(B);
    }
    tmpNormalMatrix.getNormalMatrix(tmpMatrix);
    tmpColor.set(l);
    const u = r.attributes.position;
    const w = r.attributes.normal;
    const F = r.attributes.uv;
    const p = e.length / 3;
    const Q = d.phase ?? a();
    const E = d.uv;
    for (let x = 0; x < u.count; x++) {
      tmpPoint.fromBufferAttribute(u, x).applyMatrix4(tmpMatrix);
      tmpNormal.fromBufferAttribute(w, x).applyMatrix3(tmpNormalMatrix).normalize();
      const G = c.ao ? 1 - c.ao * (1 - smoothstep(0, 1.6, tmpPoint.y)) : 1;
      e.push(tmpPoint.x, tmpPoint.y, tmpPoint.z);
      t.push(tmpNormal.x, tmpNormal.y, tmpNormal.z);
      n.push(tmpColor.r * G, tmpColor.g * G, tmpColor.b * G);
      let H = F ? F.getX(x) : 0;
      let R = F ? F.getY(x) : 0;
      if (E) {
        H = E[0] + H * (E[2] - E[0]);
        R = E[1] + R * (E[3] - E[1]);
      }
      i.push(H, R);
      s.push(d.part ?? c.part, d.k ?? 0, Q, d.w ?? 0);
    }
    if (r.index) {
      for (const x of r.index.array) {
        o.push(p + x);
      }
    } else {
      for (let x = 0; x < u.count; x++) {
        o.push(p + x);
      }
    }
    r.dispose();
    return c;
  };

  c.box = (r, B, l, d, u, w, F, p = {}) =>
    c.add(new BoxGeometry(r, B, l), transform(d, u, w, p.rx, p.ry, p.rz), F, p);

  c.slab = (r, B, l, d, u, w, F, p = {}) => {
    const Q = p.e ?? 0.03;
    const E = new Shape();
    const x = r / 2 - Q;
    const G = l / 2 - Q;
    E.moveTo(-x, -G);
    E.lineTo(x, -G);
    E.lineTo(x, G);
    E.lineTo(-x, G);
    const H = new ExtrudeGeometry(E, {
      depth: B - Q,
      bevelEnabled: true,
      bevelThickness: Q,
      bevelSize: Q,
      bevelSegments: 1,
    });
    H.rotateX(-Math.PI / 2);
    H.deleteAttribute("uv");
    return c.add(H, transform(d, u, w, p.rx, p.ry, p.rz), F, p);
  };

  c.quad = (r, B, l, d, u, w, F = {}) =>
    c.add(new PlaneGeometry(r, B), transform(l, d, u, F.rx, F.ry, F.rz), w, F);

  c.cyl = (r, B, l, d, u, w, F, p = {}) => {
    const Q = new CylinderGeometry(B, r, l, p.seg ?? 12, 1, !!p.open);
    return c.add(
      p.flat ? Q.toNonIndexed() : Q,
      transform(d, u + (p.mid ? 0 : l / 2), w, p.rx, p.ry, p.rz),
      F,
      p,
    );
  };

  c.ball = (r, B, l, d, u, w = {}) =>
    c.add(
      new SphereGeometry(r, w.seg ?? 10, w.seg2 ?? 7),
      transform(B, l, d, w.rx, w.ry, w.rz, w.sx ?? 1, w.sy ?? 1, w.sz ?? 1),
      u,
      w,
    );

  c.torus = (r, B, l, d, u, w, F = {}) =>
    c.add(
      new TorusGeometry(r, B, F.t ?? 5, F.seg ?? 28, F.arc ?? TAU),
      transform(l, d, u, F.rx ?? Math.PI / 2, F.ry, F.rz),
      w,
      F,
    );

  c.build = () => {
    const r = new BufferGeometry();
    r.setAttribute("position", new Float32BufferAttribute(e, 3));
    r.setAttribute("normal", new Float32BufferAttribute(t, 3));
    r.setAttribute("uv", new Float32BufferAttribute(i, 2));
    r.setAttribute("color", new Float32BufferAttribute(n, 3));
    r.setAttribute("tag", new Float32BufferAttribute(s, 4));
    r.setIndex(o);
    return r;
  };

  return c;
}
