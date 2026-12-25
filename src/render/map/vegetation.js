import { BufferGeometry, ConeGeometry, CylinderGeometry, Float32BufferAttribute } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { clamp, seededRandom, smoothstep } from "../../core/math.js";
import { cylinder, icosphere, latheShape, paintGeometry, place, tubeAlong } from "./geometry.js";
import { color, valueNoise3, vec3 } from "./helpers.js";

const ROCK_COLORS = [color("#3b2a1c"), color("#8b7257"), color("#a18c6d")];
const MOSS_COLORS = [color("#4a5228"), color("#686c38")];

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

export function createOldTree(seed, height, radius) {
  const i = seededRandom(seed);
  const n = [];
  const s = color();

  const o = (r, B) =>
    s
      .lerpColors(BARK_COLORS[0], BARK_COLORS[1], clamp((r.y / height) * 0.8 + 0.25))
      .lerp(BARK_COLORS[2], clamp(B.y) * 0.55)
      .lerp(MOSS_COLORS[0], smoothstep(0.5, 0, r.y / height) * clamp(B.y + 0.3) * 0.5);

  const a = (i() - 0.5) * 1.2;

  n.push(
    tubeAlong(
      [
        vec3(0, -0.4, 0),
        vec3(a * 0.1, height * 0.28, 0.1),
        vec3(a * 0.45, height * 0.6, 0),
        vec3(a, height, -0.1),
      ],
      radius * 1.25,
      radius * 0.3,
      9,
      9,
      o,
    ),
  );

  for (let r = 0; r < 5; r++) {
    const B = (r / 5) * 6.28 + i();
    n.push(
      tubeAlong(
        [
          vec3(Math.cos(B) * radius * 0.5, radius * 0.9, Math.sin(B) * radius * 0.5),
          vec3(Math.cos(B) * radius * 1.6, radius * 0.25, Math.sin(B) * radius * 1.6),
          vec3(Math.cos(B) * radius * 2.9, -0.15, Math.sin(B) * radius * 2.9),
        ],
        radius * 0.4,
        radius * 0.1,
        4,
        5,
        o,
      ),
    );
  }

  const c = (r, B, l, d, u) => {
    const w = [r.clone()];
    const F = r.clone();
    const p = B.clone();
    for (let Q = 0; Q < 3; Q++) {
      p.add(vec3((i() - 0.5) * 0.9, (i() - 0.2) * 0.6, (i() - 0.5) * 0.7)).normalize();
      F.addScaledVector(p, l / 3);
      w.push(F.clone());
    }
    n.push(tubeAlong(w, d, d * 0.25, u ? 4 : 2, u > 1 ? 5 : u ? 4 : 3, o));
    if (u) {
      for (let Q = 0; Q < 3; Q++) {
        c(
          w[1 + ((i() * 2.9) | 0)],
          vec3((i() - 0.5) * 2 + p.x, i(), (i() - 0.5) * 1.6 + p.z),
          l * (0.4 + i() * 0.25),
          d * 0.45,
          u - 1,
        );
      }
    }
  };

  for (let r = 0; r < 7; r++) {
    const B = (r / 7) * 6.28 + i();
    const l = height * (0.45 + 0.5 * i());
    c(
      vec3((a * l) / height, l, 0),
      vec3(Math.cos(B), 0.3 + i() * 0.5, Math.sin(B) * 0.8),
      height * (0.3 + i() * 0.25),
      radius * 0.33,
      2,
    );
  }

  return n;
}

export function createLog(seed, length, radius) {
  const i = seededRandom(seed);
  const n = new CylinderGeometry(radius, radius * 1.12, length, 12, 8);
  const s = n.attributes.position;
  const o = color();
  const a = [];

  for (let c = 0; c < s.count; c++) {
    const r = s.getX(c);
    const B = s.getY(c);
    const l = s.getZ(c);
    const d = Math.atan2(l, r);
    const u = 1 + 0.08 * Math.sin(d * 4 + B * 0.8 + seed) + 0.07 * valueNoise3(r * 2 + seed, B, l * 2);
    s.setXYZ(c, r * u, B, l * u + Math.sin((B / length) * 3) * 0.12);
  }

  n.computeVertexNormals();
  n.rotateZ(Math.PI / 2);

  a.push(
    paintGeometry(n, (c, r) => {
      const B = valueNoise3(c.x * 1.6 + seed, c.y * 3, c.z * 3) * 0.5 + 0.5;
      return Math.abs(r.x) > 0.9
        ? o.set("#b98f5c").lerp(BARK_COLORS[0], ((Math.hypot(c.y, c.z) * 9) % 1) * 0.4)
        : o
            .lerpColors(BARK_COLORS[0], BARK_COLORS[1], B)
            .lerp(BARK_COLORS[2], clamp(r.y) * 0.3)
            .lerp(MOSS_COLORS[B > 0.45 ? 1 : 0], smoothstep(0.75, 1.15, r.y + B * 0.5 - 0.15) * 0.8);
    }),
  );

  for (let c = 0; c < 2; c++) {
    const r = (i() - 0.5) * length * 0.7;
    const B = i() > 0.5 ? 1 : -1;
    a.push(
      tubeAlong(
        [
          vec3(r, radius * 0.5, 0),
          vec3(r + 0.25, radius * 1.5, B * 0.25),
          vec3(r + 0.5, radius * 1.9, B * 0.5),
        ],
        radius * 0.28,
        radius * 0.12,
        3,
        5,
        BARK_COLORS[1],
      ),
    );
  }

  for (let c = 0; c < 4; c++) {
    const r = (i() - 0.5) * length * 0.8;
    const B = 0.1 + i() * 0.12;
    a.push(
      place(
        latheShape(
          [
            [0, 0],
            [0.35, 0],
            [0.3, 0.6],
            [1.1, 0.7],
            [0.8, 1.1],
            [0, 1.3],
          ],
          (l) => o.set(l.y > 0.65 ? "#d9b27a" : "#efe0c0"),
          7,
        ),
        r,
        radius * 0.9,
        radius * 0.3 * (i() - 0.2),
        0,
        B,
      ),
    );
  }

  return a;
}

export const createBush = (seed, size) => {
  const t = icosphere(3);
  const i = t.attributes.position;
  const n = vec3();
  const s = color();
  const o = seed * 3.7;
  const a = color("#2b3115");
  const c = color(seed % 3 ? "#6b6a30" : "#8a7434");
  for (let r = 0; r < i.count; r++) {
    n.fromBufferAttribute(i, r);
    n.multiplyScalar(
      1 +
        valueNoise3(n.x * 2.4 + o, n.y * 2.4, n.z * 2.4) * 0.28 +
        valueNoise3(n.x * 7 + o, n.y * 7, n.z * 7) * 0.22,
    );
    i.setXYZ(r, n.x * size, (n.y * 0.62 + 0.2) * size, n.z * size);
  }
  t.computeVertexNormals();
  return paintGeometry(t, (r) =>
    s.lerpColors(a, c, clamp((r.y / size) * 0.9 + valueNoise3(r.x * 5 + o, r.y * 5, r.z * 5) * 0.4)),
  );
};

export const createHen = () =>
  mergeGeometries([
    place(
      paintGeometry(icosphere(1), (A) => (A.x < -0.5 ? color("#5b4a38") : color("#e9dcc2"))),
      0,
      0.1,
      0,
      0,
      [0.34, 0.17, 0.2],
    ),
    cylinder(0.07, 0.1, 0.22, "#2f5d3c", 0.25, 0.27, 0, 7),
    place(paintGeometry(icosphere(1), "#2f5d3c"), 0.29, 0.4, 0, 0, 0.12),
    place(paintGeometry(new ConeGeometry(0.055, 0.2, 6), "#e79a2e"), 0.46, 0.38, 0, 0, 1, 0, -Math.PI / 2),
    place(paintGeometry(new ConeGeometry(0.08, 0.2, 5), "#5b4a38"), -0.36, 0.2, 0, 0, 1, 0, 1.1),
  ]);

export const createFrog = () => {
  const A = "#6d8f2f";
  const e = [
    place(
      paintGeometry(icosphere(1), (t) => (t.y < -0.2 ? color("#d9cf8a") : color(A))),
      0,
      0.1,
      0,
      0,
      [0.13, 0.09, 0.17],
    ),
  ];
  for (const t of [-1, 1]) {
    e.push(
      place(paintGeometry(icosphere(1), A), t * 0.07, 0.19, 0.09, 0, 0.045),
      place(paintGeometry(icosphere(1), "#1c140a"), t * 0.075, 0.2, 0.12, 0, 0.028),
      place(paintGeometry(icosphere(1), A), t * 0.13, 0.06, -0.06, t * 0.5, [0.05, 0.05, 0.12]),
    );
  }
  return mergeGeometries(e);
};

export function createGrassTuft(seed, options) {
  const t = seededRandom(seed);
  const i = [];
  const n = [];
  const s = [];
  const o = [];
  const a = color();
  const c = color(options.c0);
  const r = color();

  for (let l = 0; l < options.n; l++) {
    const d = (l / options.n) * 6.28 + t() * 0.9;
    const u = t() * options.sp;
    const w = options.h[0] + t() * (options.h[1] - options.h[0]);
    const F = options.lean * (0.35 + t() * 0.9);
    const p = options.head && l % 3 === 0 ? 0.04 : options.w * (0.7 + t() * 0.6);
    const Q = Math.cos(d);
    const E = Math.sin(d);
    const x = options.seg;
    r.set(options.c1[l % options.c1.length]).multiplyScalar(0.85 + t() * 0.3);
    let G = Q * u;
    let H = E * u;
    let R = -0.05;
    let C = F * 0.3;
    const U = i.length / 3;
    for (let b = 0; b <= x; b++) {
      const D = b / x;
      const W = b === x ? 0 : p * (1 - D * (options.head ? 0.3 : 0.6));
      a.lerpColors(c, r, Math.min(1, D * 1.15));
      for (const te of b === x ? [0] : [-1, 1]) {
        i.push(G - E * W * te, R, H + Q * W * te);
        s.push(Q * 0.3, 0.95, E * 0.3);
        n.push(a.r, a.g, a.b);
      }
      if (b < x) {
        const te = U + b * 2;
        if (b < x - 1) {
          o.push(te, te + 1, te + 2, te + 1, te + 3, te + 2);
        } else {
          o.push(te, te + 1, te + 2);
        }
      }
      if (b === x) {
        break;
      }
      C += (F / x) * 1.2;
      G += (Q * Math.sin(C) * w) / x;
      H += (E * Math.sin(C) * w) / x;
      R += (Math.cos(C) * w) / x;
    }
    if (options.head && l % 3 === 0) {
      const b = place(
        paintGeometry(new CylinderGeometry(0.026, 0.032, 0.22, 5, 1), "#6b3f20"),
        G,
        R - 0.06,
        H,
      );
      const D = i.length / 3;
      i.push(...b.attributes.position.array);
      s.push(...b.attributes.normal.array);
      n.push(...b.attributes.color.array);
      for (const W of b.index.array) {
        o.push(W + D);
      }
    }
  }

  const B = new BufferGeometry();
  B.setIndex(o);

  for (const [l, d] of [
    ["position", i],
    ["normal", s],
    ["color", n],
  ]) {
    B.setAttribute(l, new Float32BufferAttribute(d, 3));
  }

  return B;
}

export const createRippleGeometry = (A) => {
  const t = [0, 0, 0];
  const i = [];
  const n = [];
  for (let a = 0; a <= 10; a++) {
    const c = 0.3 + (a / 10) * 5.7;
    t.push(Math.cos(c), 0.015 * (a % 2), Math.sin(c));
    if (a) {
      i.push(0, a + 1, a);
    }
  }
  const s = new BufferGeometry();
  s.setIndex(i);
  s.setAttribute("position", new Float32BufferAttribute(t, 3));
  s.computeVertexNormals();
  const o = color();
  n.push(paintGeometry(s, (a) => o.set("#5d7a34").lerp(color("#8a9a48"), clamp(Math.hypot(a.x, a.z) - 0.2))));
  if (A) {
    for (let a = 0; a < 8; a++) {
      n.push(
        place(
          paintGeometry(new ConeGeometry(0.1, 0.42, 3), a % 2 ? "#fff0e6" : "#f3b9b4"),
          Math.cos((a / 8) * 6.28) * 0.16 + 0.2,
          0.16,
          Math.sin((a / 8) * 6.28) * 0.16,
          (-a / 8) * 6.28,
          1,
          0,
          -0.8,
        ),
      );
    }
  }
  return mergeGeometries(n);
};
