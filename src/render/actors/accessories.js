import {
  AdditiveBlending,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { TAU } from "../../core/math.js";
import { SKILL_ACCESSORIES } from "./accessories-skills.js";
import { box, cylinder, latheShape, paintGeometry, place } from "../map/geometry.js";
import { color, valueNoise3 } from "../map/helpers.js";

// small extras held or driven by characters
const accessoryCache = {};
let accessoryMaterials = null;

const ACCESSORIES = {
  ...SKILL_ACCESSORIES,
  kilic: () => [
    [paintGeometry(new CylinderGeometry(0.045, 0.045, 0.34, 10), "#c9d2d8")],
    [place(paintGeometry(new CylinderGeometry(0.075, 0.075, 1.8, 10), "#d8f0ff"), 0, 1.02, 0)],
    [place(paintGeometry(new CylinderGeometry(0.2, 0.2, 1.95, 12), "#3f8dff"), 0, 1.02, 0)],
  ],
  sigara: () => [
    [
      place(paintGeometry(new CylinderGeometry(0.022, 0.022, 0.24, 7), "#f6efe2"), 0, 0.12, 0),
      place(paintGeometry(new CylinderGeometry(0.024, 0.024, 0.08, 7), "#d99a4e"), 0, 0, 0),
    ],
    [place(paintGeometry(new SphereGeometry(0.03, 7, 5), "#ff7a2a"), 0, 0.25, 0)],
  ],
  kova: () => {
    const g = [];
    g.push(
      latheShape(
        [
          [0, 0],
          [0.24, 0],
          [0.33, 0.52],
          [0.36, 0.52],
          [0.36, 0.56],
          [0.3, 0.56],
          [0.27, 0.42],
          [0, 0.42],
        ],
        (p) => color(Math.floor((Math.atan2(p.z, p.x) / Math.PI) * 6 + 12) % 2 ? "#ff8b3c" : "#fff4e2"),
        24,
      ),
    );
    for (let i = 0; i < 6; i++) {
      g.push(
        place(
          paintGeometry(new IcosahedronGeometry(0.12, 1), i % 2 ? "#b8702c" : "#d08a3e"),
          Math.sin(i * 1.05) * 0.16,
          0.56 + (i % 2) * 0.05,
          Math.cos(i * 1.05) * 0.16,
        ),
      );
    }
    return [g];
  },
  tumsek: () => {
    const g = [place(paintGeometry(new IcosahedronGeometry(0.8, 2), "#6e4a2a"), 0, 0, 0, 0, [1, 0.5, 1])];
    for (let i = 0; i < 9; i++) {
      g.push(
        place(
          paintGeometry(new IcosahedronGeometry(0.2 + (i % 3) * 0.06, 0), i % 2 ? "#8a6238" : "#59391f"),
          Math.sin(i * 0.7) * 0.72,
          0.1,
          Math.cos(i * 0.7) * 0.72,
        ),
      );
    }
    return [g];
  },
  // excavator: chassis, cab (turns), boom, stick+bucket
  sasi: () => {
    const g = [];
    for (const x of [-0.95, 0.95]) {
      g.push(box(0.5, 0.6, 2.6, "#2a2f33", x, 0.36, 0), box(0.54, 0.34, 2.9, "#1c2023", x, 0.36, 0));
      for (let i = -2; i <= 2; i++) {
        g.push(
          place(
            paintGeometry(new CylinderGeometry(0.2, 0.2, 0.56, 12), "#596067"),
            x,
            0.34,
            i * 0.55,
            0,
            1,
            0,
            Math.PI / 2,
          ),
        );
      }
      for (let i = -6; i <= 6; i++) {
        g.push(box(0.56, 0.06, 0.1, "#4a5157", x, 0.68, i * 0.2));
      }
    }
    g.push(
      box(1.5, 0.3, 1.5, "#e8a020", 0, 0.62, 0),
      place(paintGeometry(new CylinderGeometry(0.6, 0.6, 0.2, 18), "#3a4147"), 0, 0.85, 0),
    );
    return [g];
  },
  kabin: () => {
    const Y = "#f5b52a";
    const g = [
      box(2.1, 0.35, 2.2, Y, 0, 1.1, -0.2),
      box(2.1, 0.7, 0.7, Y, 0, 1.5, -1.0),
      box(2.14, 0.1, 0.74, "#2a2f33", 0, 1.88, -1.0),
      place(paintGeometry(new CylinderGeometry(0.08, 0.08, 0.5, 8), "#2a2f33"), 0.7, 2.1, -1.0),
    ];
    for (const [x, z] of [
      [-1.0, 0.75],
      [0.35, 0.75],
      [-1.0, -0.6],
      [0.35, -0.6],
    ]) {
      g.push(box(0.09, 1.7, 0.09, "#2a2f33", x, 2.1, z));
    }
    g.push(box(1.5, 0.1, 1.5, Y, -0.32, 2.98, 0.08), box(0.7, 0.14, 0.02, "#2a2f33", -0.32, 1.15, 0.92));
    for (let i = 0; i < 5; i++) {
      g.push(box(0.16, 0.16, 0.02, i % 2 ? "#2a2f33" : "#fff2d6", 0.45 + i * 0.12, 1.12, 0.92));
    }
    return [g];
  },
  bom: () => {
    const Y = "#f5b52a";
    return [
      [
        box(0.3, 0.36, 2.0, Y, 0, 0, 1.0),
        box(0.34, 0.2, 0.7, "#2a2f33", 0, 0, 0.1),
        place(
          paintGeometry(new CylinderGeometry(0.07, 0.07, 1.2, 8), "#c9d2d8"),
          0,
          -0.28,
          0.8,
          0,
          1,
          Math.PI / 2,
        ),
      ],
    ];
  },
  kepce: () => {
    const Y = "#f5b52a";
    const g = [
      box(0.24, 0.28, 1.5, Y, 0, 0, 0.75),
      box(1.0, 0.1, 0.7, "#596067", 0, -0.35, 1.55),
      box(1.0, 0.6, 0.1, "#596067", 0, -0.1, 1.25),
    ];
    for (const x of [-0.48, 0.48]) {
      g.push(box(0.08, 0.5, 0.7, "#4a5157", x, -0.12, 1.55));
    }
    for (let i = -2; i <= 2; i++) {
      g.push(box(0.1, 0.08, 0.26, "#d9dfe3", i * 0.21, -0.36, 1.98));
    }
    return [g];
  },
  // Barış: half a keyboard with a jagged edge; complete and glowing during R
  klavye: () => {
    const g = [
      box(0.34, 0.86, 0.09, "#1b1622", 0, 0.52, 0),
      cylinder(0.05, 0.05, 0.34, "#0e0b14", 0, -0.02, 0, 8),
      place(paintGeometry(new ConeGeometry(0.13, 0.3, 4), "#1b1622"), -0.09, 1.04, 0, 0, [1, 1, 0.4]),
      place(paintGeometry(new ConeGeometry(0.1, 0.2, 4), "#1b1622"), 0.1, 1.0, 0, 0, [1, 1, 0.4]),
    ];
    const k = [];
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 3; x++) {
        if ((x + y * 3) % 7 !== 5) {
          k.push(
            box(
              0.085,
              0.105,
              0.05,
              ["#ff3b6b", "#a04aff", "#3bb8ff"][(x + y) % 3],
              -0.105 + x * 0.105,
              0.18 + y * 0.135,
              0.05,
            ),
            box(0.085, 0.105, 0.05, "#2f2740", -0.105 + x * 0.105, 0.18 + y * 0.135, -0.05),
          );
        }
      }
    }
    return [g, k];
  },
  klavyeT: () => {
    const g = [
      box(0.42, 1.9, 0.1, "#1b1622", 0, 1.05, 0),
      cylinder(0.055, 0.055, 0.4, "#0e0b14", 0, -0.05, 0, 8),
      box(0.62, 0.1, 0.16, "#3a2c50", 0, 0.12, 0),
    ];
    const k = [];
    const C = ["#ff3b6b", "#ff8a3b", "#ffe14a", "#4aff8a", "#3bd8ff", "#7a5aff", "#ff4ae0"];
    for (let y = 0; y < 12; y++) {
      for (let x = 0; x < 3; x++) {
        for (const q of [0.055, -0.055]) {
          k.push(box(0.1, 0.12, 0.05, C[(x + y) % 7], -0.125 + x * 0.125, 0.28 + y * 0.145, q));
        }
      }
    }
    return [
      g,
      k,
      [
        box(0.62, 2.1, 0.02, "#a04aff", 0, 1.1, 0),
        place(paintGeometry(new ConeGeometry(0.31, 0.5, 4), "#ff4ae0"), 0, 2.36, 0, 0, [1, 1, 0.1]),
      ],
    ];
  },
  // cavemen: club, fur, messy hair with a bone and beard
  sopa: () => {
    const g = [
      place(paintGeometry(new CylinderGeometry(0.17, 0.06, 1.25, 9), "#8a5a30"), 0, 0.55, 0),
      place(paintGeometry(new SphereGeometry(0.2, 10, 8), "#9a6838"), 0, 1.15, 0, 0, [1, 1.15, 1]),
    ];
    for (let i = 0; i < 7; i++) {
      g.push(
        place(
          paintGeometry(new ConeGeometry(0.05, 0.16, 5), "#efe6d2"),
          Math.sin(i * 0.9) * 0.2,
          0.85 + (i % 3) * 0.18,
          Math.cos(i * 0.9) * 0.2,
          0,
          1,
          Math.cos(i * 0.9) * 1.5,
          -Math.sin(i * 0.9) * 1.5,
        ),
      );
    }
    return [g];
  },
  post: () => {
    const g = [
      place(
        paintGeometry(new CylinderGeometry(0.5, 0.62, 0.95, 14, 3, true), (q) =>
          color(valueNoise3(q.x * 7, q.y * 7, q.z * 7) > 0.18 ? "#3a2414" : "#c98a42"),
        ),
        0,
        1.12,
        0,
        0,
        [1, 1, 0.78],
      ),
      place(
        paintGeometry(new TorusGeometry(0.5, 0.075, 6, 16), "#8a5a30"),
        0,
        1.6,
        0,
        0,
        [1, 0.8, 1],
        Math.PI / 2,
        0.22,
      ),
    ];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      g.push(
        place(
          paintGeometry(new ConeGeometry(0.15, 0.3, 4), i % 3 ? "#c98a42" : "#3a2414"),
          Math.sin(a) * 0.6,
          0.55,
          Math.cos(a) * 0.47,
          a,
          1,
          Math.PI,
        ),
      );
    }
    return [g];
  },
  sac: () => {
    const g = [];
    const H = "#3a2412";
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4;
      const q = Math.sqrt(i / 17);
      const y = 2.98 - q * q * 0.42;
      const z = Math.cos(a) * q * 0.5 - 0.06;
      g.push(
        place(
          paintGeometry(new IcosahedronGeometry(0.2 + (i % 3) * 0.05, 0), i % 2 ? H : "#4d3018"),
          Math.sin(a) * q * 0.5,
          z > 0.3 ? 2.95 : y,
          z,
          i,
        ),
      );
    }
    for (let i = 0; i < 9; i++) {
      g.push(
        place(
          paintGeometry(new ConeGeometry(0.12, 0.42, 5), i % 2 ? H : "#4d3018"),
          -0.32 + i * 0.08,
          2.13 - Math.cos((i - 4) * 0.35) * 0.12,
          0.3 - Math.abs(i - 4) * 0.045,
          0,
          1,
          Math.PI + 0.15,
        ),
      );
    }
    g.push(
      place(
        paintGeometry(new CylinderGeometry(0.045, 0.045, 0.85, 8), "#f4ecd8"),
        0,
        3.1,
        0.02,
        0,
        1,
        0,
        Math.PI / 2 + 0.25,
      ),
    );
    for (const x of [-1, 1]) {
      for (const q of [-1, 1]) {
        g.push(
          place(
            paintGeometry(new SphereGeometry(0.075, 8, 6), "#f4ecd8"),
            x * 0.42,
            3.1 + x * 0.105 + q * 0.05,
            0.02,
          ),
        );
      }
    }
    return [g];
  },
};

export const getAccessory = (scene, name) => {
  accessoryMaterials ||= [
    new MeshLambertMaterial({
      vertexColors: true,
      side: DoubleSide,
    }),
    new MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false,
    }),
    new MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
    new MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false,
      depthTest: false,
      transparent: true,
      opacity: 0.94,
    }),
  ];
  const G = (accessoryCache[name] ||= ACCESSORIES[name.replace(/2$/, "")]().map(
    (g) => g.length && mergeGeometries(g),
  ));
  const O = new Group();
  G.forEach((g, i) => {
    if (!g) {
      return;
    }
    const m = new Mesh(g, accessoryMaterials[i]);
    m.castShadow = i === 0;
    m.renderOrder = i === 3 ? 6 : 0;
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    O.add(m);
  });
  O.matrixAutoUpdate = false;
  scene.add(O);
  return O;
};
