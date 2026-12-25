import { BoxGeometry, ConeGeometry, Shape, ShapeGeometry, SphereGeometry } from "three";
import { clamp, seededRandom } from "../../core/math.js";
import { ARENA } from "../../data/arena.js";
import { box, cylinder, paintGeometry, place } from "./geometry.js";
import { color, paintTexture, valueNoise3 } from "./helpers.js";

// ---------- Yeditepe: kampüs ----------
const STONE_COLORS = ["#d3c8b2", "#c9bda5", "#d8cfbb", "#c6b89f", "#cec2ab"];

// pointed arch, the shape everything on this campus is cut from
export const archShape = (width, height) => {
  const R = new Shape();
  const y = Math.max(0.05, height - width * 0.72);
  R.moveTo(-width / 2, 0);
  R.lineTo(width / 2, 0);
  R.lineTo(width / 2, y);
  R.quadraticCurveTo(width / 2, height - width * 0.2, 0, height);
  R.quadraticCurveTo(-width / 2, height - width * 0.2, -width / 2, y);
  return new ShapeGeometry(R, 5);
};

const arch = (width, height, fill, x, y, z, ry = 0) =>
  place(paintGeometry(archShape(width, height), fill), x, y, z, ry);

// eight-pointed star tile
const starSign = (size, fill, x, y, z) => [
  box(size, size, 0.05, fill, x, y, z),
  box(size, size, 0.052, fill, x, y, z, 0, 0, Math.PI / 4),
];

const createDome = (radius, height, fill, top, x, z) => [
  cylinder(radius, radius, height, fill, x, height / 2, z, 8),
  cylinder(radius * 1.14, radius * 1.14, 0.2, "#c9ac7c", x, height, z, 8),
  cylinder(radius * 1.08, radius * 1.08, 0.12, "#c9ac7c", x, height * 0.72, z, 8),
  cylinder(0.03, radius * 1.12, radius * 1.9, top, x, height + 0.1 + radius * 0.95, z, 8),
  place(paintGeometry(new SphereGeometry(0.1, 8, 6), "#e2b04a"), x, height + 0.2 + radius * 1.9, z),
  ...[0, 1, 2].map((i) =>
    arch(
      radius * 0.5,
      radius * 1.1,
      "#3d5870",
      x + Math.sin((i - 1) * 0.785) * (radius * 0.94),
      height * 0.78,
      z + Math.cos((i - 1) * 0.785) * (radius * 0.94),
      (i - 1) * 0.785,
    ),
  ),
];

// stone gate that stands taller than the building
const createGate = (width, height, fill, z = 0) => {
  const g = [
    box(width, height, 1.1, fill, 0, height / 2, z - 0.1),
    box(width + 0.24, 0.22, 1.3, "#c9ac7c", 0, height, z - 0.1),
    box(width + 0.2, 0.3, 1.26, "#b99a68", 0, 0.15, z - 0.1),
  ];
  const f = z + 0.45;
  const aw = width * 0.66;
  const ah = height * 0.74;
  for (const x of [-1, 1]) {
    g.push(
      box(0.12, height * 0.94, 0.08, "#b99a68", x * (width / 2 - 0.1), height * 0.48, f + 0.02),
      box(0.1, height * 0.94, 0.08, "#b99a68", x * (width / 2 - 0.52), height * 0.48, f + 0.02),
    );
    for (let y = 0.5; y < height - 0.5; y += 0.52) {
      g.push(...starSign(0.2, "#5a8f9c", x * (width / 2 - 0.31), y, f));
    }
  }
  for (let x = -width / 2 + 0.75; x < width / 2 - 0.7; x += 0.5) {
    g.push(...starSign(0.2, "#5a8f9c", x, height - 0.42, f));
  }
  ["#b99a68", "#f3e6c8", "#c9ac7c", "#efe0be", "#a98756", "#e2cda6"].forEach((q, i) =>
    g.push(arch(aw - i * aw * 0.085, ah - i * ah * 0.05, q, 0, 0.02, f + 0.03 + i * 0.012)),
  );
  g.push(
    arch(aw * 0.46, ah * 0.68, "#4a2f1c", 0, 0.02, f + 0.12),
    box(0.05, ah * 0.5, 0.04, "#c9a050", 0, ah * 0.27, f + 0.13),
  );
  for (const x of [-1, 1]) {
    g.push(box(aw * 0.05, 0.22, 0.05, "#e2b04a", x * aw * 0.05, ah * 0.27, f + 0.14));
    g.push(cylinder(0.13, 0.13, ah * 0.52, "#f3e6c8", x * aw * 0.47, ah * 0.26, f + 0.1, 8));
  }
  for (let i = 0, n = Math.round(width / 0.42); i < n; i++) {
    g.push(
      place(
        paintGeometry(new ConeGeometry(0.17, 0.42, 4), fill),
        -width / 2 + (i + 0.5) * (width / n),
        height + 0.3,
        z - 0.1,
        Math.PI / 4,
      ),
    );
  }
  return g;
};

// faculty block. front face sits on z = 0
const createFaculty = ({
  w,
  h,
  d = 5,
  fl = 3,
  c = STONE_COLORS[0],
  roof = "#4a7f94",
  pw = 0,
  ph = 0,
  kum = [],
  s = 1,
}) => {
  const g = [
    box(w, h, d, c, 0, h / 2, -d / 2),
    box(w + 0.16, 0.5, d + 0.16, "#b99a68", 0, 0.25, -d / 2),
    box(w + 0.3, 0.24, d + 0.3, "#c9ac7c", 0, h, -d / 2),
  ];
  const r = seededRandom(s * 97);
  const fh = (h - 0.7) / fl;
  for (let i = 1; i <= fl; i++) {
    g.push(box(w + 0.1, 0.12, d + 0.1, i % 2 ? "#c4703e" : "#c9ac7c", 0, 0.55 + i * fh - 0.1, -d / 2));
  }
  const n = Math.floor(w / 1.25);
  const st = w / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * st;
    if (Math.abs(x) < pw / 2 + 0.35) {
      continue;
    }
    for (let q = 0; q < fl; q++) {
      const y = 0.72 + q * fh;
      const H = fh * 0.72;
      const W = Math.min(0.74, st * 0.62);
      g.push(
        arch(W + 0.2, H + 0.16, "#f6ead0", x, y - 0.06, 0.02),
        arch(W, H, r() < 0.3 ? "#ffd98a" : r() < 0.5 ? "#3f6c88" : "#4f86a0", x, y, 0.035),
        box(0.05, H * 0.8, 0.03, "#f6ead0", x, y + H * 0.4, 0.045),
        box(W + 0.26, 0.09, 0.16, "#b99a68", x, y - 0.07, 0.07),
      );
    }
  }
  for (let i = 0, k = Math.round(w / 0.62); i < k; i++) {
    g.push(box(0.34, 0.34, 0.3, c, -w / 2 + (i + 0.5) * (w / k), h + 0.28, -0.1));
  }
  if (pw) {
    g.push(...createGate(pw, ph, c));
  }
  for (const [x, q, R] of kum) {
    g.push(...createDome(R, q, c, roof, x, 0.1 - R * 0.35));
  }
  return g;
};

// two-headed eagle on a plinth, the Seljuk sign over the campus gates
const createEagle = () => {
  const K = "#8a6a3a";
  const L = "#b08a4c";
  const g = [
    box(1.1, 1.2, 1.1, "#e6d3ae", 0, 0.6, 0),
    box(1.3, 0.16, 1.3, "#c9ac7c", 0, 1.22, 0),
    ...starSign(0.42, "#5a8f9c", 0, 0.62, 0.56),
    place(paintGeometry(new SphereGeometry(0.36, 12, 9), K), 0, 1.95, 0, 0, [0.95, 1.5, 0.75]),
    place(paintGeometry(new ConeGeometry(0.34, 0.7, 5), L), 0, 1.5, -0.12, 0, [1.2, 1, 0.4], Math.PI),
  ];
  for (const s of [-1, 1]) {
    g.push(
      cylinder(0.11, 0.17, 0.5, K, s * 0.2, 2.5, 0, 8, 0, -s * 0.45),
      place(paintGeometry(new SphereGeometry(0.17, 10, 8), L), s * 0.36, 2.76, 0.03),
      place(
        paintGeometry(new ConeGeometry(0.07, 0.24, 6), "#e2b04a"),
        s * 0.58,
        2.74,
        0.03,
        0,
        1,
        0,
        (-s * Math.PI) / 2,
      ),
    );
    for (let i = 0; i < 5; i++) {
      g.push(
        box(
          0.17,
          1.15 - i * 0.13,
          0.09,
          i % 2 ? L : K,
          s * (0.42 + i * 0.19),
          2.25 - i * 0.1,
          -0.06,
          0,
          0,
          s * (0.35 + i * 0.13),
        ),
      );
    }
  }
  return g;
};

// flat campus layout: [paving, unused, brick]. Paving on the lane, in the bases and in front of
// the faculties; everything else is lawn.
export const campusGroundWeights = (x, z) => {
  const t = Math.abs(x);
  const paved = (z > -5.5 && z < 5.7) || (t > 36.2 && z > -30 && z < 5.7) || z < -18.4;
  let brick = 0;
  if (!paved && z < -5.4) {
    const onPath =
      ARENA.GAPS.some((gap) => Math.abs(x - gap) < 2 && z > -13) ||
      Math.abs(z + 13.2) < 1.35 ||
      Math.hypot(x - ARENA.PIT[0], z - ARENA.PIT[1]) < 4.75 ||
      ARENA.CAMPS.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 3.6);
    brick = onPath ? 1 : 0;
  }
  return [paved ? 1 : 0, 0, brick];
};

// Large worn slabs, one quiet border line along the lane, dry lawn and a plain path.
export const CAMPUS_GROUND_GLSL = `
      { float n1=(b.r-.5)*.5+(c.r-.5)*.35,pv=smoothstep(.36,.64,S.r+n1*.22),bk=smoothstep(.34,.66,S.b+n1*.5);
        vec3 G0=mix(vec3(.110,.145,.074),vec3(.180,.205,.100),smoothstep(.25,.75,b.r))*(.70+.55*bl)*(1.+lit*.5);
        G0=mix(G0,vec3(.20,.15,.075)*(.75+.5*c.g),smoothstep(.62,.8,a.r*.6+c.r*.4)*.55);
        vec2 q=vec2(p.x/3.4+.5*step(.5,fract(p.y*.2)),p.y/2.5),id=floor(q),g=fract(q)-.5,f=abs(g)+(c.r-.5)*.022;float hh=fract(sin(dot(id,vec2(12.99,78.23)))*43758.5),h2=fract(hh*57.3);
        vec3 P0=mix(vec3(.276,.266,.250),vec3(.306,.295,.275),hh)*(.80+.38*c.g)*(.86+.28*a.r);
        float gap=max(smoothstep(.474,.494,f.x),smoothstep(.462,.490,f.y));
        P0*=1.+.11*(smoothstep(.40,.48,-g.x)+smoothstep(.38,.47,g.y))-.10*(smoothstep(.40,.48,g.x)+smoothstep(.38,.47,-g.y));
        P0*=1.-.24*smoothstep(.024,.0,abs(texture2D(nz,p*.10+hh).r-.47))*step(.8,h2);
        P0=mix(P0,vec3(.075,.085,.045)*(.7+.6*c.g),gap*.42);
        float bd=smoothstep(5.3,5.24,abs(p.y))*smoothstep(4.96,5.02,abs(p.y))*step(abs(p.x),36.);P0=mix(P0,vec3(.105,.120,.135)*(.8+.4*c.g),bd*.8);
        vec3 B0=mix(vec3(.205,.176,.142),vec3(.262,.226,.182),b.r)*(.76+.45*c.g)*mix(1.,tr,.35);
        col=mix(G0,B0,bk);col=mix(col,P0,pv);
        float ed=pv*(1.-pv)*4.;col*=1.-.22*ed; }`;

// Three faculties behind the courtyard and one in each base. Nothing stands between them and the
// lane, and nothing at all in front of it, so the play area stays easy to read.
export const addCampus = ({ addStatic, addDecal, textures }) => {
  const addSign = (text, x, y, z, width, yaw) => {
    const height = width * 0.2;
    const texture = paintTexture(512, 102, (ctx, w, h) => {
      ctx.fillStyle = "#3f5d6b";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#e9e2d2";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `${Math.round(h * 0.62)}px "Bagel Fat One",Gabarito,sans-serif`;
      ctx.fillText(text, w / 2, h / 2 + 4, w - 44);
    });
    textures.push(texture);
    addDecal(texture, x, y, z, width, height, yaw, 0, 0);
  };

  const addFaculty = (name, x, z, yaw, options) => {
    addStatic(createFaculty(options), x, z, yaw, 1, { y: 0 });
    addSign(
      name,
      x + Math.sin(yaw) * 0.62,
      options.ph * 0.835,
      z + Math.cos(yaw) * 0.62,
      options.pw * 0.8,
      yaw,
    );
  };

  addFaculty("REKTÖRLÜK", 0, -22, 0, {
    w: 14.5,
    h: 7.6,
    fl: 3,
    c: STONE_COLORS[2],
    pw: 5.6,
    ph: 10.4,
    kum: [
      [-7.1, 9.4, 1.15],
      [7.1, 9.4, 1.15],
    ],
    s: 3,
  });

  for (const side of [-1, 1]) {
    addFaculty(side < 0 ? "KÜTÜPHANE" : "MÜHENDİSLİK", side * 18, -22, 0, {
      w: 12,
      h: 6.2,
      fl: 3,
      c: STONE_COLORS[1],
      pw: 3.4,
      ph: 7.4,
      roof: "#8a6a58",
      s: 5 + side,
    });
    addFaculty(side < 0 ? "TIP FAKÜLTESİ" : "OYUN TASARIMI", side * 47, -13.4, 0, {
      w: 17,
      h: 5,
      fl: 2,
      c: STONE_COLORS[2],
      pw: 4.4,
      ph: 6.6,
      roof: side < 0 ? "#4a76a8" : "#a85a4c",
      s: 13 + side,
    });

    // the eagle on its pedestal
    addStatic(
      [
        cylinder(2.5, 2.6, 0.5, "#cfc6b4", 0, 0.25, 0, 8),
        cylinder(2.62, 2.62, 0.12, "#b5a98f", 0, 0.54, 0, 8),
        cylinder(0.95, 1.1, 0.5, "#c4b99f", 0, 0.7, 0, 8),
      ],
      side * 51.6,
      -1.9,
      Math.PI / 8,
      1,
      { r: 2.4, y: 0 },
    );
    addStatic(createEagle(), side * 51.6, -1.9, 0, 1.02, { y: 0.85 });
  }
};

// low stone wall with a trimmed hedge on top
export const createCampusWall = (add, x0, x1) => {
  const L = x1 - x0;
  const m = (x0 + x1) / 2;
  const n = Math.max(2, Math.round(L / 1.35));

  const g = [
    box(L, 0.92, 0.8, "#c9bfa9", 0, 0.46, 0),
    box(L + 0.1, 0.2, 1.0, "#a99c82", 0, 0.1, 0),
    box(L + 0.1, 0.12, 1.02, "#b5a98f", 0, 0.96, 0),
  ];

  for (let i = 0; i < n; i++) {
    const x = -L / 2 + (i + 0.5) * (L / n);
    const b = new BoxGeometry(L / n + 0.12, 0.5, 0.72, 5, 3, 3);
    const P = b.attributes.position;
    for (let v = 0; v < P.count; v++) {
      const q = valueNoise3((P.getX(v) + x + m) * 2.6, P.getY(v) * 2.6, P.getZ(v) * 2.6) * 0.09;
      P.setXYZ(v, P.getX(v), P.getY(v) + q, P.getZ(v) * (1 + q));
    }
    b.computeVertexNormals();
    add(
      paintGeometry(b, (q, u) =>
        color("#4d6b43").lerp(
          color("#6f8c5c"),
          clamp(u.y * 0.6 + valueNoise3(q.x * 4 + x, q.y * 4, q.z * 4) * 0.4 + 0.2),
        ),
      ),
      m + x,
      ARENA.WZ,
      0,
      1,
      {
        r: 0.7,
        y: 1.22,
      },
    );
  }

  add(g, m, ARENA.WZ, 0, 1, {
    y: 0,
  });

  for (const x of [x0 + 0.35, x1 - 0.35]) {
    add(
      [
        box(0.8, 1.7, 1.2, "#cfc6b4", 0, 0.85, 0),
        box(0.95, 0.14, 1.36, "#a99c82", 0, 1.72, 0),
        place(paintGeometry(new ConeGeometry(0.62, 0.8, 4), "#54707c"), 0, 2.18, 0, Math.PI / 4, [1, 1, 1.2]),
        place(paintGeometry(new SphereGeometry(0.09, 8, 6), "#b7a682"), 0, 2.62, 0),
      ],
      x,
      ARENA.WZ,
      0,
      1,
      {
        r: 0.7,
        y: 0,
      },
    );
  }
};
