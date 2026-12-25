import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { clamp, seededRandom } from "../../core/math.js";
import { ARENA } from "../../data/arena.js";
import { box, cylinder, paintGeometry, place } from "./geometry.js";
import { color, paintTexture, valueNoise3 } from "./helpers.js";
import { CHAMPION_STANDS, STAND_ORDER, createSquareTree } from "./pepi-square.js";

// ---------- Yeditepe: kampüs ----------
const STONE_COLORS = ["#e6d3ae", "#dcc598", "#ead9b8", "#d9bd92", "#e2cda6"];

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

const createBench = () => [
  box(2, 0.09, 0.2, "#a8703c", 0, 0.5, 0.14),
  box(2, 0.09, 0.2, "#a8703c", 0, 0.5, -0.1),
  box(2, 0.2, 0.07, "#a8703c", 0, 0.82, -0.26, 0, -0.2),
  ...[-0.8, 0.8].flatMap((x) => [
    box(0.1, 0.5, 0.46, "#3a4248", x, 0.25, 0),
    box(0.08, 0.5, 0.08, "#3a4248", x, 0.7, -0.24),
  ]),
];

const createPlanter = (seed) => {
  const g = [box(1.7, 0.5, 0.7, "#d8c49c", 0, 0.25, 0), box(1.8, 0.1, 0.8, "#b99a68", 0, 0.5, 0)];
  for (let i = 0; i < 6; i++) {
    g.push(
      place(
        paintGeometry(new IcosahedronGeometry(0.24, 1), i % 2 ? "#4f9a3c" : "#62b045"),
        -0.65 + i * 0.26,
        0.64,
        (i % 2 ? 1 : -1) * 0.12,
        i,
      ),
      place(
        paintGeometry(new IcosahedronGeometry(0.09, 0), ["#ff5a7a", "#ffd23e", "#fff"][(i + seed) % 3]),
        -0.6 + i * 0.25,
        0.86,
        (i % 2 ? -1 : 1) * 0.1,
        i,
      ),
    );
  }
  return g;
};

const createLamp = (fill) => [
  cylinder(0.05, 0.09, 3.1, "#2f3a42", 0, 1.55, 0, 8),
  cylinder(0.16, 0.2, 0.24, "#2f3a42", 0, 0.12, 0, 8),
  box(0.05, 0.05, 0.9, "#2f3a42", 0, 2.7, 0),
  box(0.5, 0.95, 0.03, fill, 0.32, 2.2, 0),
  box(0.5, 0.1, 0.035, "#fff", 0.32, 2.46, 0),
  place(paintGeometry(new SphereGeometry(0.19, 12, 9), color("#fff0c0").multiplyScalar(1.7)), 0, 3.22, 0),
  cylinder(0.02, 0.24, 0.16, "#2f3a42", 0, 3.42, 0, 8),
];

const createCar = (fill) => {
  const g = [
    box(3.3, 0.5, 1.5, fill, 0, 0.55, 0),
    box(1.8, 0.5, 1.34, fill, -0.15, 1.0, 0),
    box(1.84, 0.34, 1.2, "#2a3a48", -0.15, 1.02, 0),
    box(1.5, 0.34, 1.38, "#2a3a48", -0.15, 1.02, 0),
    box(0.06, 0.14, 1.2, "#fff6d0", 1.64, 0.62, 0),
    box(0.06, 0.14, 1.2, "#e2342b", -1.64, 0.62, 0),
  ];
  for (const x of [-1.05, 1.05]) {
    for (const z of [-0.7, 0.7]) {
      g.push(
        place(
          paintGeometry(new CylinderGeometry(0.33, 0.33, 0.2, 14), "#1a1c1e"),
          x,
          0.33,
          z,
          0,
          1,
          Math.PI / 2,
        ),
      );
    }
  }
  return g;
};

const createBus = () => {
  const g = [
    box(6.6, 1.9, 2.0, "#f6f3ea", 0, 1.35, 0),
    box(6.64, 0.4, 2.04, "#1f4f9a", 0, 0.75, 0),
    box(6.2, 0.66, 2.05, "#26323e", 0, 1.72, 0),
    box(6.66, 0.6, 1.8, "#26323e", 0, 1.7, 0),
  ];
  for (let i = 0; i < 6; i++) {
    g.push(box(0.09, 0.68, 2.07, "#f6f3ea", -2.6 + i * 1.04, 1.72, 0));
  }
  for (const x of [-2.1, 2.1]) {
    for (const z of [-0.95, 0.95]) {
      g.push(
        place(
          paintGeometry(new CylinderGeometry(0.42, 0.42, 0.22, 16), "#1a1c1e"),
          x,
          0.42,
          z,
          0,
          1,
          Math.PI / 2,
        ),
      );
    }
  }
  return g;
};

const createBicycle = (fill) => {
  const g = [];
  for (const x of [-0.45, 0.45]) {
    g.push(place(paintGeometry(new TorusGeometry(0.3, 0.035, 6, 18), "#222"), x, 0.32, 0));
  }
  g.push(
    box(0.62, 0.05, 0.05, fill, 0.02, 0.62, 0),
    box(0.5, 0.05, 0.05, fill, -0.2, 0.46, 0, 0, 0, 0.75),
    box(0.5, 0.05, 0.05, fill, 0.16, 0.46, 0, 0, 0, -0.75),
    box(0.24, 0.06, 0.12, "#222", -0.26, 0.76, 0),
    box(0.05, 0.36, 0.05, "#888", 0.36, 0.66, 0),
    box(0.05, 0.05, 0.42, "#222", 0.34, 0.84, 0),
  );
  return g;
};

const CLUB_NAMES = {
  baris: "E-SPOR",
  mehmet: "İNŞAAT",
  berkay: "KİMYA",
  kaan: "OYUN TASARIM",
  ozan: "GURME",
  bora: "ROBOTİK",
  emre: "RESİM",
  kemal: "YAPAY ZEKA",
  cihan: "TIP",
  ikiz: "KAZI",
};

// flat campus layout: [paving, asphalt, brick]
export const campusGroundWeights = (x2, z2) => {
  const t = Math.abs(x2);
  let P = z2 > -5.5 && z2 < 5.7 ? 1 : 0;
  const R = z2 > 10.2 && z2 < 15.4 ? 1 : 0;
  let B = 0;
  if (t > 36.2 && z2 > -30 && z2 < 5.7) {
    P = 1;
  }
  if (z2 < -17.9) {
    P = 1;
  }
  if (z2 > 6.5 && z2 < 10.2) {
    P = 1;
  }
  if (z2 > 15.4 && z2 < 16.8) {
    P = 1;
  }
  if (t > 57.6 && z2 < 10.2) {
    P = 1;
  }
  if (!P && t < 36.2 && z2 < -5.4) {
    for (const g of ARENA.GAPS) {
      if (Math.abs(x2 - g) < 2 && z2 > -13) {
        B = 1;
      }
    }
    if (Math.abs(z2 + 13.2) < 1.35) {
      B = 1;
    }
    if (Math.hypot(x2 - ARENA.PIT[0], z2 - ARENA.PIT[1]) < 4.75) {
      B = 1;
    }
    for (const [x, z] of ARENA.CAMPS) {
      if (Math.hypot(x2 - x, z2 - z) < 3.6) {
        B = 1;
      }
    }
  }
  if (z2 > 5.6 && z2 < 6.6 && Math.abs((((x2 % 8) + 8) % 8) - 4) < 0.9) {
    P = 1;
  }
  return [Math.max(P, R), R, B];
};

export const CAMPUS_GROUND_GLSL = `
      { float pv=smoothstep(.4,.6,S.r),as=smoothstep(.4,.6,S.g),bk=smoothstep(.4,.6,S.b);
        float mow=smoothstep(.46,.54,abs(fract(p.x*.125+p.y*.02)-.5)*2.);
        vec3 G0=mix(vec3(.115,.30,.045),vec3(.17,.40,.06),mow)*(.78+.42*bl)*(.86+.28*b.r);
        vec2 q=vec2(p.x/1.5+.5*step(.5,fract(p.y*.5/.75)),p.y/.75),id=floor(q),f=abs(fract(q)-.5);float hh=fract(sin(dot(id,vec2(12.99,78.23)))*43758.5);
        vec3 P0=mix(vec3(.50,.42,.30),vec3(.66,.58,.44),hh)*(.88+.24*c.g);P0*=1.-.42*max(smoothstep(.478,.497,f.x),smoothstep(.455,.49,f.y));
        float bd=smoothstep(5.35,5.3,abs(p.y))*smoothstep(4.6,4.65,abs(p.y));vec2 t2=vec2(fract(p.x/.75)-.5,(abs(p.y)-4.98)/.75);float dm=abs(t2.x)+abs(t2.y);P0=mix(P0,mix(vec3(.36,.12,.055),vec3(.72,.62,.44),step(.27,dm)*step(dm,.4)+step(dm,.13)),bd*.92);
        float md=smoothstep(1.5,1.45,abs(p.y))*step(abs(p.x),36.);vec2 s2=vec2(fract(p.x/3.)-.5,p.y/3.);float sq=max(abs(s2.x),abs(s2.y)),dq=(abs(s2.x)+abs(s2.y))*.7071,st=min(sq,dq),ot=max(sq,dq);
        vec3 M0=mix(vec3(.60,.51,.37),vec3(.42,.17,.08),step(st,.30));M0=mix(M0,vec3(.70,.62,.47),step(st,.275));M0=mix(M0,vec3(.10,.27,.33),step(st,.24));M0=mix(M0,vec3(.72,.63,.47),step(ot,.15));M0*=.86+.28*c.g;M0*=1.-.3*smoothstep(.485,.5,abs(s2.x));P0=mix(P0,M0,md);
        P0*=1.-.25*smoothstep(.06,.0,abs(abs(p.y)-1.5))*step(abs(p.x),36.);
        vec2 r2=vec2(p.x/.62+.5*step(.5,fract(p.y/.62)),p.y/.31),ri=floor(r2),rf=abs(fract(r2)-.5);float rh=fract(sin(dot(ri,vec2(41.3,17.7)))*9758.5);
        vec3 B0=mix(vec3(.36,.13,.06),vec3(.50,.21,.10),rh)*(.85+.3*c.g);B0*=1.-.4*max(smoothstep(.455,.49,rf.x),smoothstep(.41,.48,rf.y));
        vec3 A0=vec3(.075,.08,.09)*(.8+.5*c.g);A0=mix(A0,vec3(.75),smoothstep(.08,.05,abs(p.y-12.8))*step(.5,fract(p.x*.25)));
        float zg=step(abs(mod(p.x+16.,16.)-8.),1.7)*step(abs(p.y-12.8),2.4);A0=mix(A0,vec3(.72),zg*step(.5,fract(p.y*.85)));
        col=mix(G0,B0,bk);col=mix(col,P0,pv);col=mix(col,A0,as);
        float ed=max(max(pv*(1.-pv),bk*(1.-bk)),as*(1.-as))*4.;col=mix(col,vec3(.60,.55,.46),ed*.8);
        col*=mix(1.,.86+.28*a.r,.8); }`;

export const addCampus = (tools) => {
  const { addStatic, addGlow, addDecal, textures } = tools;

  const tex = (W, H, f) => {
    const t = paintTexture(W, H, f);
    textures.push(t);
    return t;
  };

  const yazi = (s, x, y, z, W, H, yaw = 0, bg = "#1f4f7a", fg = "#fff4dc", tilt = 0) =>
    addDecal(
      tex(512, Math.round((512 * H) / W), (e, a, b) => {
        e.fillStyle = bg;
        e.fillRect(0, 0, a, b);
        e.strokeStyle = fg;
        e.lineWidth = 6;
        e.strokeRect(9, 9, a - 18, b - 18);
        e.fillStyle = fg;
        e.textAlign = "center";
        e.textBaseline = "middle";
        e.font = `${Math.round(b * 0.62)}px "Bagel Fat One",Gabarito,sans-serif`;
        e.fillText(s, a / 2, b / 2 + 4, a - 44);
      }),
      x,
      y,
      z,
      W,
      H,
      yaw,
      tilt,
      0,
    );

  const fak = (s, x, z, yaw, O) => {
    addStatic(createFaculty(O), x, z, yaw, 1, {
      y: 0,
    });
    const q = O.pw ? 0.62 : 0.12;
    const y = O.pw ? O.ph * 0.835 : O.h - 0.5;
    const W = O.pw ? O.pw * 0.8 : Math.min(6, O.w * 0.6);
    yazi(s, x + Math.sin(yaw) * q, y, z + Math.cos(yaw) * q, W, W * (O.pw ? 0.2 : 0.14), yaw);
  };

  // the row of faculties behind the courtyard
  fak("REKTÖRLÜK", 0, -20.6, 0, {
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

  fak("KÜTÜPHANE", -16.6, -20, 0, {
    w: 11.6,
    h: 6.2,
    fl: 3,
    c: STONE_COLORS[1],
    pw: 3.4,
    ph: 7.4,
    kum: [[5.6, 7.2, 0.8]],
    roof: "#a8502c",
    s: 5,
  });

  fak("MÜHENDİSLİK", 16.6, -20, 0, {
    w: 11.6,
    h: 6.2,
    fl: 3,
    c: STONE_COLORS[3],
    pw: 3.4,
    ph: 7.4,
    kum: [[-5.6, 7.2, 0.8]],
    roof: "#a8502c",
    s: 7,
  });

  fak("GÜZEL SANATLAR", -31, -19.6, 0, {
    w: 11,
    h: 5.6,
    fl: 2,
    c: STONE_COLORS[0],
    pw: 3.6,
    ph: 7,
    kum: [[-5.2, 6.6, 0.9]],
    s: 9,
  });

  fak("HUKUK", 31, -19.6, 0, {
    w: 11,
    h: 5.6,
    fl: 2,
    c: STONE_COLORS[4],
    pw: 3.6,
    ph: 7,
    kum: [[5.2, 6.6, 0.9]],
    s: 11,
  });

  for (const s of [-1, 1]) {
    // each base sits in its own courtyard
    fak(s < 0 ? "TIP FAKÜLTESİ" : "OYUN TASARIMI", s * 47, -12.4, 0, {
      w: 17,
      h: 5,
      fl: 2,
      c: STONE_COLORS[s < 0 ? 2 : 0],
      pw: 4.4,
      ph: 6.6,
      kum: [
        [-8.3, 6.2, 0.95],
        [8.3, 6.2, 0.95],
      ],
      roof: s < 0 ? "#2f6fd0" : "#d0402f",
      s: 13 + s,
    });
    fak("ÖĞRENCİ YURDU", s * 60.5, -1.5, (-s * Math.PI) / 2, {
      w: 19,
      h: 6.2,
      fl: 3,
      c: STONE_COLORS[1],
      pw: 3.4,
      ph: 7.4,
      kum: [
        [-9.2, 7.4, 0.9],
        [9.2, 7.4, 0.9],
      ],
      roof: s < 0 ? "#2f6fd0" : "#d0402f",
      s: 21 + s,
    });
    addStatic(
      createFaculty({
        w: 14,
        h: 4.6,
        fl: 2,
        c: STONE_COLORS[4],
        s: 31 + s,
      }),
      s * 58,
      9.4,
      -s * 0.9,
      1,
      {
        y: 0,
      },
    );
    // fountain with the eagle
    const x = s * 51.6;
    const z = -1.9;
    addStatic(
      [
        cylinder(2.5, 2.6, 0.5, "#e6d3ae", 0, 0.25, 0, 8),
        cylinder(2.62, 2.62, 0.12, "#c9ac7c", 0, 0.54, 0, 8),
        cylinder(2.2, 2.2, 0.05, "#58c4e0", 0, 0.6, 0, 8),
        cylinder(0.95, 1.1, 0.5, "#d8c49c", 0, 0.7, 0, 8),
      ],
      x,
      z,
      Math.PI / 8,
      1,
      {
        r: 2.4,
        y: 0,
      },
    );
    addStatic(createEagle(), x, z, 0, 1.02, {
      y: 0.85,
    });
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785;
      addStatic(
        place(
          paintGeometry(new TorusGeometry(0.42, 0.045, 5, 10, Math.PI), "#d8f6ff"),
          0,
          0,
          0,
          0,
          [1, 1.5, 1],
        ),
        x + Math.sin(a) * 1.6,
        z + Math.cos(a) * 1.6,
        a + Math.PI / 2,
        1,
        {
          y: 0.55,
        },
      );
    }
    for (const [v, V] of [
      [39.4, -10.9],
      [54.8, -10.9],
    ]) {
      addStatic(createBench(), s * v, V, 0, 1, {
        r: 0.8,
        y: 0,
      });
    }
    for (const v of [42.4, 51.6]) {
      addStatic(createPlanter(v | 0), s * v, -11, 0, 1, {
        r: 0.8,
        y: 0,
      });
    }
    for (let i = 0; i < 4; i++) {
      addStatic(
        createBicycle(["#e2342b", "#2f6fe0", "#f0b21c", "#2f9a48"][i]),
        s * (37.4 + i * 0.75),
        -10.2,
        Math.PI / 2 + 0.15,
        1,
        {
          r: 0.4,
          y: 0,
        },
      );
    }
  }

  // courtyard furniture
  for (const s of [-1, 1]) {
    for (const x of [6.6, 12.2, 22, 28.4]) {
      addStatic(createBench(), s * x, -16.7, 0, 1, {
        r: 0.8,
        y: 0,
      });
    }
    for (const x of [9.4, 25.2, 32.6]) {
      addStatic(createPlanter(x | 0), s * x, -16.9, 0, 1, {
        r: 0.8,
        y: 0,
      });
    }
    for (let i = 0; i < 5; i++) {
      addStatic(
        createBicycle(["#e2342b", "#2f6fe0", "#f0b21c", "#8a3fd0", "#2f9a48"][i]),
        s * (29.4 + i * 0.7),
        -10,
        Math.PI / 2 + 0.12,
        1,
        {
          r: 0.4,
          y: 0,
        },
      );
    }
    for (const x of [5.4, 11, 21.2, 27]) {
      addStatic(createLamp(x > 20 ? "#a8502c" : "#1f4f7a"), s * x, -17.4, s > 0 ? 0 : Math.PI, 1, {
        r: 0.25,
        y: 0,
      });
      addGlow(s * x, 3.2, -17.4, 2.2, "#ffdf9a", 0.15);
    }
    for (const x of [35.6]) {
      for (let z = 0; z < 6; z++) {
        addStatic(
          [
            box(0.7, 0.8, 1.3, "#d8c49c", 0, 0.4, 0),
            box(0.85, 0.12, 1.36, "#b99a68", 0, 0.82, 0),
            place(
              paintGeometry(new IcosahedronGeometry(0.5, 1), z % 2 ? "#4f9a3c" : "#62b045"),
              0,
              1.05,
              0,
              z,
              [0.8, 0.6, 1.2],
            ),
          ],
          s * x,
          -9.6 - z * 1.35,
          0,
          1,
          {
            r: 0.5,
            y: 0,
          },
        );
      }
    }
  }

  // street side: clubs' day. every friend has a stand
  STAND_ORDER.forEach((n, i) => {
    const x = -31.5 + i * 7;
    const C = ["#c4552e", "#1f4f7a", "#7a3fa8", "#2f7a48", "#b8862c"][i % 5];
    addStatic(
      [
        box(4.4, 0.08, 2.7, C, 0, 0.04, 0),
        box(4.1, 0.085, 2.4, "#f3e6c8", 0, 0.045, 0),
        box(3.8, 0.09, 2.1, C, 0, 0.05, 0),
      ],
      x,
      8.3,
      0,
      1,
      {
        r: 1.4,
        y: 0,
      },
    );
    addStatic(
      CHAMPION_STANDS[n](),
      x,
      8,
      (i % 2 ? -1 : 1) * 0.12,
      n === "mehmet" ? 0.46 : n === "ozan" ? 0.6 : 0.66,
      {
        y: 0.09,
      },
    );
    addStatic([box(3.3, 0.62, 0.08, "#4a2f1c", 0, 0.36, 0, 0, -0.5)], x, 9.72, 0, 1, {
      y: 0,
    });
    yazi(CLUB_NAMES[n] + " KULÜBÜ", x, 0.39, 9.78, 3.15, 0.52, 0, C, "#fff4dc", -0.5);
  });

  for (let i = 0; i < 10; i++) {
    const x = -35 + i * 7.78;
    addStatic(createLamp(["#1f4f7a", "#a8502c"][i % 2]), x, 6.95, 0, 1, {
      r: 0.25,
      y: 0,
    });
    addGlow(x, 3.2, 6.95, 2.2, "#ffdf9a", 0.15);
  }

  for (let x = -34; x <= 34; x += 8) {
    for (const q of [-2.6, 2.6]) {
      addStatic(
        [box(1.9, 0.36, 0.5, "#4a8f38", 0, 0.18, 0), box(1.8, 0.06, 0.42, "#6fb84a", 0, 0.38, 0)],
        x + 4 + q,
        6.15,
        0,
        1,
        {
          r: 0.5,
          y: 0,
        },
      );
    }
  }

  addStatic(createBus(), -13, 11.6, 0, 1, {
    r: 2,
    y: 0,
  });

  yazi("YEDİTEPE RING", -13, 0.78, 12.64, 3.4, 0.36, 0, "#1f4f9a");

  [
    [-27, "#e2342b"],
    [5, "#f0b21c"],
    [11, "#5a8f9c"],
    [25, "#2f6fe0"],
    [30, "#f6f3ea"],
    [-40, "#2f9a48"],
    [41, "#c04aa0"],
  ].forEach(([x, c], i) =>
    addStatic(createCar(c), x, i % 2 ? 14 : 11.5, i % 2 ? Math.PI : 0, 1, {
      r: 1.4,
      y: 0,
    }),
  );

  for (let i = 0; i < 17; i++) {
    addStatic(createSquareTree(500 + i * 3, 5.2 + (i % 3)), -60 + i * 7.5, 18.6 + (i % 2), i, 1, {
      r: 1.4,
      y: 0,
    });
  }

  // wall gardens: notice boards
  [
    ["VİZE HAFTASI", -16],
    ["YEMEKHANE: TAVUK", 0],
    ["BÜTÜNLEMEYE KALANLAR", 16],
    ["KAYIP: BİR KAAN", -30.5],
    ["HER ŞEY SINAVDA ÇIKACAK", 30.5],
  ].forEach(([s, x], i) => {
    addStatic(
      [
        box(0.1, 1.9, 0.1, "#5a3a22", -1.45, 0.95, 0),
        box(0.1, 1.9, 0.1, "#5a3a22", 1.45, 0.95, 0),
        box(3.1, 1.0, 0.1, "#5a3a22", 0, 1.5, 0),
        box(3.3, 0.1, 0.4, "#a8502c", 0, 2.06, 0.04, 0, 0.3),
      ],
      x,
      -6.55,
      0,
      1,
      {
        r: 0.8,
        y: 0,
      },
    );
    yazi(s, x, 1.5, -6.47, 2.86, 0.8, 0, ["#c98a4a", "#d49a58"][i % 2], "#3a2010");
  });
};

export const createCampusWall = (add, x0, x1) => {
  const L = x1 - x0;
  const m = (x0 + x1) / 2;
  const n = Math.max(2, Math.round(L / 1.35));

  const g = [
    box(L, 0.92, 0.8, "#dcc598", 0, 0.46, 0),
    box(L + 0.1, 0.2, 1.0, "#b99a68", 0, 0.1, 0),
    box(L + 0.1, 0.12, 1.02, "#c9ac7c", 0, 0.96, 0),
  ];

  for (let i = 0; i < n; i++) {
    const x = -L / 2 + (i + 0.5) * (L / n);
    g.push(
      arch(0.86, 0.72, "#b99a68", x, 0.17, 0.405),
      arch(0.68, 0.6, "#5a8f9c", x, 0.17, 0.415),
      ...starSign(0.18, "#f3e6c8", x, 0.4, 0.41),
    );
    const b = new BoxGeometry(L / n + 0.12, 0.5, 0.72, 5, 3, 3);
    const P = b.attributes.position;
    for (let v = 0; v < P.count; v++) {
      const q = valueNoise3((P.getX(v) + x + m) * 2.6, P.getY(v) * 2.6, P.getZ(v) * 2.6) * 0.09;
      P.setXYZ(v, P.getX(v), P.getY(v) + q, P.getZ(v) * (1 + q));
    }
    b.computeVertexNormals();
    add(
      paintGeometry(b, (q, u) =>
        color("#3f7d34").lerp(
          color("#6fb24a"),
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
        box(0.8, 1.7, 1.2, "#e6d3ae", 0, 0.85, 0),
        box(0.95, 0.14, 1.36, "#b99a68", 0, 1.72, 0),
        ...starSign(0.3, "#5a8f9c", 0, 1.15, 0.6),
        place(paintGeometry(new ConeGeometry(0.62, 0.8, 4), "#4a7f94"), 0, 2.18, 0, Math.PI / 4, [1, 1, 1.2]),
        place(paintGeometry(new SphereGeometry(0.09, 8, 6), "#e2b04a"), 0, 2.62, 0),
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
