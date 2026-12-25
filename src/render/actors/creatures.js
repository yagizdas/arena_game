import {
  BoxGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { TAU } from "../../core/math.js";
import { BOSSES } from "../../data/bosses.js";
import { TEAM_COLORS } from "../../data/colors.js";
import {
  createRig,
  disposeRig,
  drawRig,
  tmpEuler,
  tmpMatB,
  tmpQuat,
  tmpScale,
  tmpVec,
} from "./champion-rig.js";
import {
  P_elbowA,
  P_elbowB,
  P_headYaw,
  P_legA,
  P_legB,
  P_shoulderA,
  P_shoulderB,
  P_spinePitch,
  REST_POSE,
} from "./pose.js";
import { box, cylinder, paintGeometry, place } from "../map/geometry.js";

// ---------- pepi kapak canavarları ve çağrılanlar ----------
const creatureCache = {};
let creatureMaterials = null;

const PRESET_DRAWINGS = [
  "m5o5m5e5k5c5j7j9j9jbkekemgmgof;9bafbf;hbgfhf;d8g8",
  "6g6c9a9c;9cfcfg;9cag;f9i7k9;i8i9;fcidig",
  "8k8g6g9c7cb7g7k9gahcgfhfgkgk;bacb;e9f9;aefe",
  "gcebccaeagcigigecagc;ggigjikh;ebd7f9h6h9;ccdc;fcgc",
];

const addPart = (creature, name, piv, geos, emissive) => {
  creature.parts.push({
    n: name,
    piv,
    geo: mergeGeometries(geos),
    em: emissive,
  });
  return creature;
};

const CREATURES = {
  yuttum() {
    const o = {
      parts: [],
      h: 3.1,
      s: 1.25,
    };

    const K = "#17120f";
    const R = "#b3161c";
    const C = "#f2dfb8";

    const half = (t0, t1, y) => {
      const g = new SphereGeometry(1.25, 30, 12, 0, Math.PI * 2, t0, t1);
      return place(paintGeometry(g, K), 0, y, 0, 0, [1.08, 0.98, 0.92]);
    };

    const teeth = (dir, y, n, r) => {
      const g = [];
      for (let i = 0; i < n; i++) {
        const a = ((i / (n - 1)) * 2 - 1) * 1.12;
        g.push(
          place(
            paintGeometry(new ConeGeometry(0.13, 0.42, 5), C),
            Math.sin(a) * r * 1.08,
            y + dir * 0.19,
            Math.cos(a) * r * 0.92,
            0,
            1,
            dir > 0 ? 0 : Math.PI,
          ),
        );
      }
      return g;
    };

    addPart(
      o,
      "alt",
      [0, 1.05, -0.9],
      [
        half(Math.PI * 0.53, Math.PI * 0.47, 1.35),
        ...teeth(1, 1.22, 7, 1.12),
        place(paintGeometry(new CylinderGeometry(1.14, 1.0, 0.12, 24), R), 0, 1.2, 0, 0, [1.06, 1, 0.9]),
      ],
    );

    addPart(
      o,
      "ust",
      [0, 1.55, -0.9],
      [
        half(0, Math.PI * 0.46, 1.5),
        ...teeth(-1, 1.62, 8, 1.13),
        place(paintGeometry(new CylinderGeometry(1.0, 1.14, 0.12, 24), R), 0, 1.62, 0, 0, [1.06, 1, 0.9]),
        ...[-0.5, 0.5].flatMap((x) => [
          place(paintGeometry(new TorusGeometry(0.24, 0.035, 6, 18, Math.PI), C), x, 2.24, 0.82, 0, 1, -0.5),
          place(paintGeometry(new SphereGeometry(0.09, 10, 8), C), x, 2.24, 0.88),
        ]),
      ],
    );

    addPart(
      o,
      "para",
      [0, 1.4, 0.5],
      [
        place(
          paintGeometry(new CylinderGeometry(0.34, 0.34, 0.1, 22), "#e2a63a"),
          0,
          1.42,
          0.55,
          0,
          1,
          Math.PI / 2,
        ),
        place(paintGeometry(new TorusGeometry(0.28, 0.03, 6, 20), "#6b4310"), 0, 1.42, 0.61),
        box(0.06, 0.3, 0.03, "#6b4310", -0.08, 1.42, 0.61),
        box(0.05, 0.2, 0.03, "#6b4310", 0.03, 1.48, 0.61, 0, 0, -0.7),
        box(0.05, 0.2, 0.03, "#6b4310", 0.03, 1.36, 0.61, 0, 0, 0.7),
      ],
    );

    addPart(
      o,
      "bacak0",
      [-0.5, 0.35, 0],
      [cylinder(0.16, 0.2, 0.4, K, -0.5, 0.2, 0, 10), box(0.42, 0.14, 0.62, R, -0.5, 0.07, 0.1)],
    );

    addPart(
      o,
      "bacak1",
      [0.5, 0.35, 0],
      [cylinder(0.16, 0.2, 0.4, K, 0.5, 0.2, 0, 10), box(0.42, 0.14, 0.62, R, 0.5, 0.07, 0.1)],
    );

    return o;
  },
  kaset() {
    const o = {
      parts: [],
      h: 3,
      s: 1.05,
    };

    const K = "#1a1411";
    const R = "#b3161c";
    const C = "#f2dfb8";
    const G = "#d99a2e";

    const g = [
      box(2.3, 1.5, 0.42, K, 0, 1.5, 0),
      box(2.1, 0.05, 0.44, G, 0, 2.16, 0.01),
      box(2.1, 0.05, 0.44, G, 0, 0.98, 0.01),
      box(1.5, 0.28, 0.5, K, 0, 0.78, 0),
      box(0.5, 0.34, 0.46, R, 0, 1.68, 0.01),
    ];

    for (let x = -4; x <= 4; x++) {
      for (const y of [2.06, 1.09]) {
        g.push(place(paintGeometry(new IcosahedronGeometry(0.06, 0), G), x * 0.23, y, 0.22));
      }
    }

    for (let i = 0; i < 3; i++) {
      g.push(box(0.34, 0.03, 0.02, C, 0, 1.78 - i * 0.1, 0.25));
    }

    for (const x of [-1, 1]) {
      g.push(box(0.12, 0.1, 0.02, C, x * 0.16, 1.24, 0.22), box(0.3, 0.05, 0.02, C, x * 0.12, 1.24, 0.215));
    }

    addPart(o, "govde", [0, 0.7, 0], g);

    for (const [n, x] of [
      ["mak0", -0.6],
      ["mak1", 0.6],
    ]) {
      const q = [
        place(paintGeometry(new CylinderGeometry(0.34, 0.34, 0.06, 24), C), x, 1.68, 0.23, 0, 1, Math.PI / 2),
        place(paintGeometry(new CylinderGeometry(0.13, 0.13, 0.08, 14), K), x, 1.68, 0.25, 0, 1, Math.PI / 2),
      ];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        q.push(
          place(
            paintGeometry(new ConeGeometry(0.055, 0.16, 3), R),
            x + Math.sin(a) * 0.23,
            1.68 + Math.cos(a) * 0.23,
            0.27,
            0,
            1,
            0,
            -a,
          ),
        );
      }
      addPart(o, n, [x, 1.68, 0.23], q);
    }

    for (const [i, x] of [
      [0, -0.5],
      [1, 0.5],
    ]) {
      addPart(
        o,
        "bacak" + i,
        [x, 0.65, 0],
        [cylinder(0.09, 0.09, 0.6, G, x, 0.35, 0, 8), box(0.34, 0.14, 0.56, R, x, 0.07, 0.08)],
      );
    }

    for (const [i, x] of [
      [0, -1],
      [1, 1],
    ]) {
      addPart(
        o,
        "kol" + i,
        [x * 1.15, 1.7, 0],
        [
          cylinder(0.08, 0.08, 0.7, G, x * 1.24, 1.38, 0, 8),
          place(paintGeometry(new SphereGeometry(0.19, 12, 8), C), x * 1.24, 0.98, 0),
        ],
      );
    }

    return o;
  },
  neon() {
    const o = {
      parts: [],
      h: 3.2,
      s: 1.1,
    };

    const B = "#1c2c6b";
    const L = "#2f49b5";
    const C = "#6ff2ff";
    const P = "#ff7ad0";

    addPart(
      o,
      "govde",
      [0, 1.2, 0],
      [
        box(0.95, 0.85, 0.6, L, 0, 1.75, 0),
        box(0.6, 0.4, 0.45, B, 0, 1.2, 0),
        box(0.3, 0.16, 0.3, B, 0, 2.24, 0),
      ],
    );

    addPart(
      o,
      "isik",
      [0, 1.2, 0],
      [
        box(0.5, 0.28, 0.03, C, 0, 1.86, 0.31),
        box(0.44, 0.05, 0.03, P, 0, 1.56, 0.31),
        box(0.62, 0.05, 0.03, C, 0, 1.22, 0.23),
      ],
      1,
    );

    addPart(
      o,
      "kafa",
      [0, 2.3, 0],
      [
        place(paintGeometry(new SphereGeometry(0.42, 18, 14), L), 0, 2.62, 0, 0, [1, 1.05, 1.05]),
        cylinder(0.1, 0.1, 0.96, B, 0, 2.62, 0, 10, 0, Math.PI / 2),
      ],
    );

    addPart(
      o,
      "vizor",
      [0, 2.3, 0],
      [place(paintGeometry(new SphereGeometry(0.36, 18, 12), C), 0, 2.64, 0.14, 0, [1, 0.72, 0.95])],
      1,
    );

    for (const [i, x] of [
      [0, -1],
      [1, 1],
    ]) {
      addPart(
        o,
        "kol" + i,
        [x * 0.62, 2.05, 0],
        [
          place(paintGeometry(new SphereGeometry(0.24, 12, 9), L), x * 0.66, 2.02, 0),
          cylinder(0.11, 0.13, 0.55, B, x * 0.7, 1.68, 0, 10),
          cylinder(0.17, 0.13, 0.5, L, x * 0.72, 1.24, 0.04, 10),
        ],
      );
      addPart(
        o,
        "koli" + i,
        [x * 0.62, 2.05, 0],
        [cylinder(0.18, 0.18, 0.07, C, x * 0.72, 1.12, 0.04, 12)],
        1,
      );
      addPart(
        o,
        "bacak" + i,
        [x * 0.26, 1.05, 0],
        [
          cylinder(0.15, 0.17, 0.5, B, x * 0.26, 0.82, 0, 10),
          cylinder(0.2, 0.15, 0.5, L, x * 0.26, 0.36, 0, 10),
          box(0.34, 0.14, 0.52, B, x * 0.26, 0.07, 0.07),
        ],
      );
      addPart(
        o,
        "bacaki" + i,
        [x * 0.26, 1.05, 0],
        [
          cylinder(0.21, 0.21, 0.06, C, x * 0.26, 0.42, 0, 12),
          box(0.36, 0.04, 0.54, P, x * 0.26, 0.02, 0.07),
        ],
        1,
      );
    }

    return o;
  },
  // record from the "zevgi" cover: rolls on little legs, note card in hand
  plak() {
    const o = {
      parts: [],
      h: 3.1,
      s: 1.15,
    };

    const K = "#15120f";
    const C = "#e6e8c4";
    const W = "#8a5a30";

    const g = [
      place(paintGeometry(new CylinderGeometry(1.2, 1.2, 0.12, 44), K), 0, 1.75, 0, 0, 1, Math.PI / 2),
    ];

    for (const q of [1.08, 0.94, 0.8, 0.66]) {
      for (const z of [0.065, -0.065]) {
        g.push(place(paintGeometry(new TorusGeometry(q, 0.014, 4, 40), "#4a443c"), 0, 1.75, z));
      }
    }

    for (const z of [0.07, -0.07]) {
      g.push(
        place(paintGeometry(new CylinderGeometry(0.42, 0.42, 0.03, 30), C), 0, 1.75, z, 0, 1, Math.PI / 2),
      );
    }

    g.push(
      box(0.3, 0.05, 0.02, "#5f7a4a", 0, 1.94, 0.09),
      box(0.5, 1.6, 0.02, "#37322b", 0.52, 2.1, 0.066, 0, 0, -0.8),
    );

    addPart(o, "disk", [0, 1.75, 0], g);

    addPart(
      o,
      "yuz",
      [0, 1.75, 0],
      [
        ...[-0.17, 0.17].flatMap((x) => [
          place(paintGeometry(new SphereGeometry(0.13, 12, 9), "#fffdf0"), x, 1.8, 0.12),
          place(paintGeometry(new SphereGeometry(0.06, 8, 6), K), x, 1.79, 0.24),
        ]),
        place(
          paintGeometry(new TorusGeometry(0.13, 0.03, 5, 14, Math.PI), K),
          0,
          1.62,
          0.11,
          0,
          1,
          0,
          Math.PI,
        ),
      ],
    );

    for (const [i, x] of [
      [0, -0.36],
      [1, 0.36],
    ]) {
      addPart(
        o,
        "bacak" + i,
        [x, 0.65, 0],
        [cylinder(0.08, 0.08, 0.6, W, x, 0.36, 0, 8), box(0.34, 0.15, 0.56, "#c04a2a", x, 0.07, 0.08)],
      );
    }

    addPart(
      o,
      "kol0",
      [-1.12, 1.75, 0],
      [
        cylinder(0.07, 0.07, 0.6, W, -1.22, 1.46, 0.05, 8),
        place(paintGeometry(new SphereGeometry(0.17, 12, 8), C), -1.22, 1.12, 0.05),
      ],
    );

    addPart(
      o,
      "kol1",
      [1.12, 1.75, 0],
      [
        cylinder(0.07, 0.07, 0.6, W, 1.22, 1.46, 0.05, 8),
        place(paintGeometry(new SphereGeometry(0.17, 12, 8), C), 1.22, 1.12, 0.05),
        box(0.62, 0.42, 0.03, "#fffaf0", 1.28, 0.96, 0.24, 0, -0.2, 0.12),
        box(0.4, 0.04, 0.02, K, 1.27, 1.04, 0.27, 0, -0.2, 0.12),
        box(0.3, 0.04, 0.02, K, 1.27, 0.93, 0.28, 0, -0.2, 0.12),
      ],
    );

    return o;
  },
  // "okyanus burger" mix cover: a burning red-eyed car, with the burger on its roof
  araba() {
    const o = {
      parts: [],
      h: 2.7,
      s: 1.12,
    };

    const K = "#1a1012";
    const R = "#a3121a";
    const hot = "#ff6a2a";

    const g = [
      box(1.9, 0.5, 3.0, K, 0, 0.62, 0),
      box(1.7, 0.18, 1.0, R, 0, 0.93, 0.95, 0, 0.14),
      box(1.86, 0.12, 3.04, R, 0, 0.45, 0),
      box(1.5, 0.5, 1.4, K, 0, 1.08, -0.35),
      box(1.38, 0.4, 0.05, "#3a4a5c", 0, 1.1, 0.38, 0, -0.5),
      box(1.54, 0.3, 0.9, "#2c3a4a", 0, 1.13, -0.35),
      box(2.0, 0.08, 0.4, R, 0, 1.3, -1.5),
      box(0.1, 0.4, 0.2, K, -0.7, 1.08, -1.45),
      box(0.1, 0.4, 0.2, K, 0.7, 1.08, -1.45),
      box(1.2, 0.28, 0.06, "#2a2224", 0, 0.55, 1.51),
    ];

    for (let i = 0; i < 6; i++) {
      g.push(box(0.04, 0.24, 0.03, "#6a5a5c", -0.5 + i * 0.2, 0.55, 1.55));
    }

    for (let i = 0; i < 9; i++) {
      g.push(
        place(
          paintGeometry(new ConeGeometry(0.07, 0.17, 4), "#f2ead8"),
          -0.52 + i * 0.13,
          i % 2 ? 0.44 : 0.66,
          1.58,
          0,
          1,
          i % 2 ? 0 : Math.PI,
        ),
      );
    }

    addPart(o, "govde", [0, 0.5, 0], g);

    addPart(
      o,
      "isik",
      [0, 0.5, 0],
      [
        box(0.44, 0.14, 0.06, "#ff3a20", -0.66, 0.8, 1.5, 0, 0, -0.3),
        box(0.44, 0.14, 0.06, "#ff3a20", 0.66, 0.8, 1.5, 0, 0, 0.3),
        box(1.92, 0.05, 2.6, hot, 0, 0.3, 0),
        box(1.4, 0.07, 0.04, "#ff3a20", 0, 0.8, -1.52),
      ],
      1,
    );

    addPart(
      o,
      "alev",
      [0, 0.6, -1.5],
      [-0.5, 0.5, -0.2, 0.25].flatMap((x, i) => [
        place(
          paintGeometry(
            new ConeGeometry(0.2 - (i > 1) * 0.06, 0.9 + (i % 2) * 0.3, 7),
            i > 1 ? "#ffd24a" : hot,
          ),
          x,
          0.55,
          -1.95,
          0,
          1,
          -Math.PI / 2,
        ),
      ]),
      1,
    );

    addPart(
      o,
      "burger",
      [0, 1.4, -0.35],
      [
        place(
          paintGeometry(new SphereGeometry(0.62, 20, 10, 0, TAU, 0, Math.PI / 2), "#e0953c"),
          0,
          1.85,
          -0.35,
          0,
          [1, 0.8, 1],
        ),
        place(paintGeometry(new CylinderGeometry(0.66, 0.66, 0.1, 20), "#5fb03a"), 0, 1.8, -0.35),
        place(paintGeometry(new CylinderGeometry(0.6, 0.6, 0.15, 20), "#6b3518"), 0, 1.68, -0.35),
        box(0.96, 0.04, 0.96, "#ffc83a", 0, 1.77, -0.35, 0.78),
        place(paintGeometry(new CylinderGeometry(0.62, 0.54, 0.16, 20), "#e0953c"), 0, 1.52, -0.35),
        ...[0, 1, 2, 3, 4, 5, 6].map((i) =>
          place(
            paintGeometry(new SphereGeometry(0.04, 6, 4), "#fff2d0"),
            Math.sin(i * 2.4) * 0.12 * (i % 4),
            2.3 - (i % 4) * 0.045,
            -0.35 + Math.cos(i * 2.4) * 0.12 * (i % 4),
          ),
        ),
      ],
    );

    for (const [i, x, z] of [
      [0, -0.95, 1.0],
      [1, 0.95, 1.0],
      [2, -0.95, -1.0],
      [3, 0.95, -1.0],
    ]) {
      const q = [
        place(
          paintGeometry(new CylinderGeometry(0.4, 0.4, 0.3, 18), "#141214"),
          x,
          0.4,
          z,
          0,
          1,
          0,
          Math.PI / 2,
        ),
        place(
          paintGeometry(new CylinderGeometry(0.22, 0.22, 0.33, 10), "#c9c2c4"),
          x,
          0.4,
          z,
          0,
          1,
          0,
          Math.PI / 2,
        ),
      ];
      for (let a = 0; a < 3; a++) {
        q.push(place(paintGeometry(new BoxGeometry(0.35, 0.36, 0.05), R), x, 0.4, z, 0, 1, a * 1.047));
      }
      addPart(o, "tek" + i, [x, 0.4, z], q);
    }

    return o;
  },
  ajan() {
    const o = {
      parts: [],
      h: 1.7,
      s: 0.8,
    };
    const W = "#e9e2f5";
    const V = "#7a4ad6";
    const K = "#17122a";
    addPart(
      o,
      "govde",
      [0, 0.6, 0],
      [
        box(0.8, 0.66, 0.66, W, 0, 0.92, 0),
        box(0.84, 0.1, 0.7, V, 0, 0.62, 0),
        box(0.64, 0.42, 0.04, K, 0, 0.98, 0.33),
        box(0.04, 0.24, 0.04, V, 0.22, 1.36, 0),
        cylinder(0.16, 0.08, 0.16, V, 0, 0.5, 0, 10),
      ],
    );
    addPart(
      o,
      "isik",
      [0, 0.6, 0],
      [
        box(0.1, 0.05, 0.03, "#9dffb0", -0.18, 1.05, 0.355, 0, 0, -0.6),
        box(0.1, 0.05, 0.03, "#9dffb0", -0.18, 0.98, 0.355, 0, 0, 0.6),
        box(0.18, 0.05, 0.03, "#9dffb0", 0.06, 0.92, 0.355),
        place(paintGeometry(new SphereGeometry(0.08, 8, 6), "#ff9ad8"), 0.22, 1.52, 0),
        place(paintGeometry(new SphereGeometry(0.1, 8, 6), "#c9a0ff"), 0, 0.4, 0),
      ],
      1,
    );
    for (const [i, x] of [
      [0, -1],
      [1, 1],
    ]) {
      addPart(
        o,
        "kol" + i,
        [x * 0.45, 0.95, 0],
        [box(0.13, 0.34, 0.15, V, x * 0.5, 0.78, 0), box(0.17, 0.12, 0.19, W, x * 0.5, 0.58, 0.02)],
      );
    }
    return o;
  },
};

function drawArtTexture(str) {
  const c = document.createElement("canvas");
  c.width = c.height = 192;
  const x = c.getContext("2d");
  const pal = ["#e2342b", "#2f6fe0", "#f0b21c", "#2f9a48", "#8a3fd0", "#ff5ab0"];
  const S = String(str)
    .split(";")
    .map((q) => {
      const p = [];
      for (let i = 0; i + 1 < q.length; i += 2) {
        p.push([(parseInt(q[i], 36) / 35) * 168 + 12, (parseInt(q[i + 1], 36) / 35) * 168 + 12]);
      }
      return p;
    })
    .filter((q) => q.length);
  x.lineCap = x.lineJoin = "round";
  const run = (w, col) =>
    S.forEach((p, i) => {
      x.lineWidth = w;
      x.strokeStyle = col || pal[i % 6];
      x.beginPath();
      x.moveTo(...p[0]);
      if (p.length < 2) {
        x.lineTo(p[0][0] + 0.5, p[0][1]);
      }
      for (let j = 1; j < p.length; j++) {
        const a = p[j - 1];
        const b = p[j];
        x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      }
      x.lineTo(...p.at(-1));
      x.stroke();
    });
  run(40, "#fffaf0");
  // fill closed shapes with paper colour so the body reads as one piece
  S.forEach((p) => {
    if (p.length > 5) {
      x.fillStyle = "#fffaf0";
      x.beginPath();
      p.forEach((q, j) => (j ? x.lineTo(...q) : x.moveTo(...q)));
      x.fill();
    }
  });
  run(17, "#2a1a10");
  run(11);
  return c;
}

export function createCreatures(scene) {
  creatureMaterials ||= [
    new MeshLambertMaterial({
      vertexColors: true,
      side: DoubleSide,
    }),
    new MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false,
    }),
  ];

  const creatures = new Map();
  const artTextures = new Map();
  let clock = 0;

  const createCreature = (u) => {
    const L =
      u.kind === "b" || u.kind === "j"
        ? BOSSES[u.tier]?.k || "yuttum"
        : ["", "ajan", "ikiz", "tablo"][Math.floor(u.tier / 10)] || "ajan";

    const o = {
      L,
      id: u.id,
      t: Math.random() * 9,
      atk: 9,
      aseq: u.aseq,
      cseq: u.cseq,
      yaw: u.yaw,
      born: 0,
      flash: 0,
      x: u.x,
      z: u.z,
      w: 0,
      root: new Group(),
      dead: -1,
      P: {},
      mats: null,
      big: u.big,
    };

    if (L === "ikiz") {
      o.rig = createRig(scene, "ikiz");
      o.f = {
        P: Float32Array.from(REST_POSE),
        champ: "ikiz",
        s: 0.5,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        flags: 0,
        alpha: 1,
        flash: 0,
        gold: 0,
        cold: 0,
        tint: new Color(TEAM_COLORS[u.team] || TEAM_COLORS[2]),
        stun: 0,
        rec: 0,
        w: 0,
      };
    } else if (L === "tablo") {
      const cv = drawArtTexture(artTextures.get(u.id) || PRESET_DRAWINGS[u.tier % 10] || PRESET_DRAWINGS[0]);
      const tx = new CanvasTexture(cv);
      tx.colorSpace = SRGBColorSpace;
      o.tx = tx;
      const g = new PlaneGeometry(2.8, 2.8);
      const ms = [
        new MeshLambertMaterial({
          map: tx,
          alphaTest: 0.4,
          side: DoubleSide,
          emissive: "#555",
          emissiveMap: tx,
        }),
        new MeshBasicMaterial({
          map: tx,
          alphaTest: 0.4,
          color: "#7a5a3a",
        }),
      ];
      o.mats = ms;
      for (let i = 0; i < 4; i++) {
        const m = new Mesh(g, ms[i ? 1 : 0]);
        m.position.z = -i * 0.05;
        m.castShadow = !i;
        o.root.add(m);
      }
    } else {
      const G = (creatureCache[L] ||= CREATURES[L]());
      o.G = G;
      o.mats = [creatureMaterials[0].clone()];
      for (const p of G.parts) {
        const q = new Group();
        const m = new Mesh(p.geo, p.em ? creatureMaterials[1] : o.mats[0]);
        m.position.set(-p.piv[0], -p.piv[1], -p.piv[2]);
        m.castShadow = !p.em;
        m.receiveShadow = !p.em;
        q.position.set(...p.piv);
        q.add(m);
        o.root.add(q);
        o.P[p.n] = q;
        q.userData = p.piv;
      }
    }

    scene.add(o.root);
    return o;
  };

  const removeCreature = (o) => {
    scene.remove(o.root);
    if (o.rig) {
      disposeRig(o.rig);
    }
    o.tx?.dispose();
    o.mats?.forEach((m) => m.dispose());
    creatures.delete(o.id);
  };

  const poseCreature = (o, u, dt) => {
    o.t += dt;
    o.atk += dt;
    o.born += dt;
    o.flash = Math.max(0, o.flash - dt * 5);
    let mv = Math.hypot(u.x - o.x, u.z - o.z) / Math.max(dt, 1e-3);

    if (mv > 40) {
      mv = 0;
    }

    o.x = u.x;
    o.z = u.z;
    o.w += ((mv > 0.4 ? 1 : 0) - o.w) * Math.min(1, dt * 10);
    o.yaw += Math.atan2(Math.sin(u.yaw - o.yaw), Math.cos(u.yaw - o.yaw)) * Math.min(1, dt * 12);

    if (u.aseq !== o.aseq) {
      o.aseq = u.aseq;
      o.atk = 0;
      o.n = (o.n || 0) + 1;
    }

    if (u.cseq !== o.cseq) {
      o.cseq = u.cseq;
      o.slam = 0;
    }

    if (o.slam !== undefined) {
      o.slam += dt;
    }

    const a = o.atk < 0.45 ? Math.sin((o.atk / 0.45) * Math.PI) : 0;
    const grow = Math.min(1, o.born * 3.5);
    const pop = grow < 1 ? grow * (1 + 0.4 * Math.sin(grow * Math.PI)) : 1;
    const die = o.dead >= 0 ? Math.min(1, o.dead / 0.6) : 0;
    const R = o.root;
    const st_ = u.flags & 2 ? Math.sin(o.t * 12) * 0.15 : 0;
    const hop = Math.abs(Math.sin(o.t * 9)) * o.w;

    if (o.mats?.[0]?.emissive && o.L !== "tablo") {
      o.mats[0].emissive.setRGB(o.flash * 0.7, o.flash * 0.4, o.flash * 0.3);
    }

    if (o.L === "ikiz") {
      const f = o.f;
      const V = f.P;
      V.set(REST_POSE);
      const q = Math.sin(o.t * 11) * o.w;
      V[P_legA] = q * 0.7;
      V[P_legB] = -q * 0.7;
      V[P_shoulderA] = -q * 0.6 - a * (o.n % 2 ? 1.7 : 0.2);
      V[P_shoulderB] = q * 0.6 - a * (o.n % 2 ? 0.2 : 1.7);
      V[P_elbowA] = 0.5;
      V[P_elbowB] = 0.5;
      V[P_spinePitch] = 0.08 * o.w + a * 0.25;
      V[P_headYaw] = Math.sin(o.t * 1.3) * 0.2;
      f.x = u.x;
      f.z = u.z;
      f.yaw = o.yaw;
      f.flash = o.flash;
      f.w = o.w;
      const k = f.s * pop * (1 - die);
      tmpEuler.set(st_, o.yaw, 0);
      tmpMatB.compose(
        tmpVec.set(u.x, u.y + hop * 0.06, u.z),
        tmpQuat.setFromEuler(tmpEuler),
        tmpScale.set(k, k, k),
      );
      o.m0 ||= new Matrix4();
      o.m0.copy(tmpMatB);
      drawRig(o.rig, f, o.m0, dt);
      return;
    }

    const G = o.G;
    const sc = (G ? G.s * (u.kind === "b" ? 1.32 : u.kind === "j" ? 0.92 : 1) : 1) * pop * (1 - die);

    if (o.L === "tablo") {
      const sq = 1 + Math.sin(o.t * 6) * 0.04;
      R.position.set(u.x, u.y + 1.36 * sc + hop * 0.35, u.z);
      R.scale.set(sc * sq, sc * (2 - sq), sc);
      R.rotation.set(
        -0.25 + a * 0.6,
        Math.max(-0.7, Math.min(0.7, Math.sin(o.yaw) * 0.6)),
        Math.sin(o.t * 9) * 0.16 * o.w + st_ + die * 1.4,
        "YXZ",
      );
      return;
    }

    R.position.set(
      u.x + Math.sin(o.yaw) * a * 0.35,
      u.y +
        (o.L === "ajan"
          ? 0.12 + Math.sin(o.t * 3.1) * 0.08
          : hop * (o.L === "neon" || o.L === "araba" ? 0.05 : 0.22)) -
        die * 0.6,
      u.z + Math.cos(o.yaw) * a * 0.35,
    );

    R.scale.set(sc, sc * (1 + Math.sin(o.t * 2.2) * 0.015), sc);

    R.rotation.set(
      o.L === "ajan"
        ? 0.2 * o.w + a * 0.5
        : o.L === "kaset" || o.L === "plak"
          ? a * 0.35
          : o.L === "araba"
            ? a * -0.22 - (o.slam < 1 ? 0.5 * Math.sin(o.slam * Math.PI) : 0)
            : 0,
      o.yaw,
      st_ + (o.L === "kaset" ? Math.sin(o.t * 9) * 0.09 * o.w + Math.sin(o.t * 2.6) * 0.03 : 0),
      "YXZ",
    );

    const P = o.P;
    const s = Math.sin(o.t * 9) * o.w;

    if (P.ust) {
      const j =
        0.16 + Math.sin(o.t * 1.7) * 0.06 + a * 0.55 + (o.slam < 1 ? 0.7 * Math.sin(o.slam * Math.PI) : 0);
      P.ust.rotation.x = -j;
      P.alt.rotation.x = j * 0.25;
      P.para.rotation.y = Math.sin(o.t * 2) * 0.4;
    }

    if (P.disk) {
      P.disk.rotation.z -= dt * (1.2 + a * 22 + o.w * 4);
      P.yuz.rotation.z = Math.sin(o.t * 2.1) * 0.12;
    }

    if (P.tek0) {
      for (let i = 0; i < 4; i++) {
        P["tek" + i].rotation.x += dt * (o.w * 11 + a * 26);
      }
      P.alev.scale.set(1, 1, 0.7 + Math.abs(Math.sin(o.t * 21)) * 0.4 + o.w * 0.5 + a);
      P.burger.position.y = 1.4 + Math.abs(Math.sin(o.t * 5)) * 0.05 + a * 0.2;
      P.burger.rotation.z = Math.sin(o.t * 3.3) * 0.05;
    }

    if (P.mak0) {
      P.mak0.rotation.z -= dt * (2 + a * 14);
      P.mak1.rotation.z -= dt * (2 + a * 14);
    }

    if (P.kol0) {
      const L0 = o.n % 2;
      P.kol0.rotation.x = -s * 0.5 - (L0 ? a * 1.9 : 0);
      P.kol1.rotation.x = s * 0.5 - (L0 ? 0 : a * 1.9);
      if (P.koli0) {
        P.koli0.rotation.x = P.kol0.rotation.x;
        P.koli1.rotation.x = P.kol1.rotation.x;
      }
    }

    if (P.bacak0) {
      P.bacak0.rotation.x = s * 0.6;
      P.bacak1.rotation.x = -s * 0.6;
      if (P.bacaki0) {
        P.bacaki0.rotation.x = s * 0.6;
        P.bacaki1.rotation.x = -s * 0.6;
      }
    }

    if (P.kafa) {
      P.kafa.rotation.y = Math.sin(o.t * 1.1) * 0.3;
      P.vizor.rotation.y = P.kafa.rotation.y;
    }
  };

  return {
    update(dt, L) {
      clock++;
      for (const u of L) {
        if (u.kind !== "j" && u.kind !== "b" && u.kind !== "s") {
          continue;
        }
        let o = creatures.get(u.id);
        if (o && o.dead >= 0) {
          continue;
        }
        if (!o) {
          o = createCreature(u);
          creatures.set(u.id, o);
        }
        o.seen = clock;
        o.u = {
          ...u,
        };
        poseCreature(o, u, dt);
      }
      for (const o of [...creatures.values()]) {
        if (o.seen !== clock) {
          if (o.dead < 0) {
            o.dead = 0;
          }
          o.dead += dt;
          if (o.dead > 0.6) {
            removeCreature(o);
          } else {
            poseCreature(o, o.u, dt);
          }
        }
      }
    },
    event(A) {
      if (A[0] === "art") {
        artTextures.set(A[1], A[2]);
        const o = creatures.get(A[1]);
        if (o) {
          removeCreature(o);
        }
      } else if (A[0] === "h") {
        const o = creatures.get(A[1]);
        if (o) {
          o.flash = 0.6;
        }
      } else if (A[0] === "die") {
        const o = creatures.get(A[1]);
        if (o && o.dead < 0) {
          o.dead = 0;
        }
      }
    },
    dispose() {
      for (const o of [...creatures.values()]) {
        removeCreature(o);
      }
    },
  };
}
