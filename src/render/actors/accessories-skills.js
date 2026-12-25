import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { TAU } from "../../core/math.js";
import { box, cylinder, latheShape, paintGeometry, place } from "../map/geometry.js";
import { color, valueNoise3 } from "../map/helpers.js";

const rod = (radius, length, fill, x, y, z, segments = 10) =>
  place(
    paintGeometry(new CylinderGeometry(radius, radius, length, segments), fill),
    x,
    y,
    z,
    0,
    1,
    Math.PI / 2,
  );

const ball = (radius, fill, x, y, z, scale = 1, detail = 10) =>
  place(paintGeometry(new SphereGeometry(radius, detail, Math.ceil(detail * 0.7)), fill), x, y, z, 0, scale);

// blue, purple and gold blotches of heat-treated steel
const CASE_HARDENED = ["#1f4fd8", "#3f8dff", "#7a3fd0", "#e0a53a", "#ffd46b", "#8f9fb4"].map(color);
const hardened = (seed) => (p) => {
  const n = valueNoise3(p.x * 9 + seed, p.y * 9 + seed * 2, p.z * 6 + seed) * 0.5 + 0.5;
  return CASE_HARDENED[Math.min(5, Math.floor(n * 6.2))];
};
const steel = (w, h, d, x, y, z, seed = 0, rx = 0) =>
  place(
    paintGeometry(
      new BoxGeometry(w, h, d, 2, Math.max(1, Math.round(h * 16)), Math.max(1, Math.round(d * 16))),
      hardened(seed),
    ),
    x,
    y,
    z,
    0,
    1,
    rx,
  );

// each entry returns [lit parts, glowing parts, additive halo]
export const SKILL_ACCESSORIES = {
  // Bora: grip at the origin, barrel along +z
  keles: () => {
    const wood = "#8a4a22";
    const dark = "#22252b";
    const magazine = [];
    for (let i = 0; i < 6; i++) {
      magazine.push(steel(0.09, 0.13, 0.19, 0, -0.1 - i * 0.1, 0.34 + i * i * 0.012, i * 0.4, -i * 0.13));
    }
    return [
      [
        steel(0.13, 0.2, 0.86, 0, 0.12, 0.2, 1),
        steel(0.11, 0.07, 0.8, 0, 0.25, 0.18, 4),
        ...magazine,
        box(0.09, 0.3, 0.13, wood, 0, -0.1, -0.06, 0, 0.35),
        box(0.09, 0.2, 0.62, wood, 0, 0.04, -0.52, 0, 0.12),
        box(0.1, 0.27, 0.06, dark, 0, -0.01, -0.84, 0, 0.12),
        box(0.15, 0.13, 0.4, wood, 0, 0.12, 0.83),
        box(0.12, 0.07, 0.36, wood, 0, 0.23, 0.82),
        rod(0.034, 0.72, dark, 0, 0.13, 1.3),
        rod(0.026, 0.5, dark, 0, 0.23, 1.1),
        rod(0.05, 0.14, dark, 0, 0.13, 1.68),
        box(0.03, 0.17, 0.04, dark, 0, 0.24, 1.56),
        box(0.06, 0.08, 0.05, dark, 0, 0.31, 0.5),
        box(0.05, 0.03, 0.12, "#d9dfe3", 0.09, 0.2, 0.1),
      ],
    ];
  },
  namlu: () => [
    [box(0.001, 0.001, 0.001, "#ffffff")],
    [
      place(paintGeometry(new ConeGeometry(0.13, 0.62, 5), "#fff6c0"), 0, 0.13, 2.04, 0, 1, Math.PI / 2),
      ...[0, 1, 2, 3].map((i) =>
        place(
          paintGeometry(new ConeGeometry(0.07, 0.42, 4), "#ffc23e"),
          Math.cos((i * TAU) / 4 + 0.78) * 0.17,
          0.13 + Math.sin((i * TAU) / 4 + 0.78) * 0.17,
          1.8,
          0,
          1,
          0,
          (i * TAU) / 4 + 0.78 - Math.PI / 2,
        ),
      ),
    ],
    [ball(0.42, "#ff9a3a", 0, 0.13, 1.92)],
  ],
  // Mehmet: ribbed steel bar with a hooked end
  insaatdemiri: () => {
    const rust = "#8a5a3c";
    const grey = "#6f6a68";
    const g = [cylinder(0.055, 0.055, 2.5, grey, 0, 1.0, 0, 8)];
    for (let i = 0; i < 26; i++) {
      g.push(
        place(
          paintGeometry(new TorusGeometry(0.058, 0.014, 4, 8), i % 4 === 1 ? rust : "#8b8684"),
          0,
          -0.18 + i * 0.094,
          0,
          0,
          1,
          Math.PI / 2 + 0.35,
        ),
      );
    }
    g.push(
      place(paintGeometry(new TorusGeometry(0.17, 0.055, 7, 12, Math.PI), grey), 0.17, 2.24, 0),
      cylinder(0.055, 0.055, 0.22, rust, 0.34, 2.14, 0, 8),
      cylinder(0.08, 0.08, 0.4, "#d43a2a", 0, 0.02, 0, 10),
      cylinder(0.083, 0.083, 0.05, "#f4ecd8", 0, 0.14, 0, 10),
    );
    return [g];
  },
  kolasise: () => {
    const cola = "#ffc81e";
    return [
      [
        latheShape(
          [
            [0, 0],
            [0.2, 0],
            [0.22, 0.05],
            [0.22, 0.34],
            [0.19, 0.44],
            [0.22, 0.56],
            [0.22, 0.72],
            [0.15, 0.92],
            [0.065, 1.04],
            [0.065, 1.12],
          ],
          (p) => color(p.y > 0.28 && p.y < 0.62 ? "#f4ecd8" : p.y > 0.98 ? "#fff3c0" : cola),
          16,
        ),
        place(paintGeometry(new CylinderGeometry(0.225, 0.225, 0.08, 16, 1, true), "#e0402a"), 0, 0.45, 0),
      ],
    ];
  },
  cimentotorba: () => [
    [
      place(
        paintGeometry(new BoxGeometry(0.95, 0.62, 0.42, 6, 5, 4), (p) =>
          color(
            Math.abs(p.y) < 0.13
              ? "#d8472c"
              : valueNoise3(p.x * 6, p.y * 6, p.z * 6) > 0.35
                ? "#b5a893"
                : "#cdc0a8",
          ),
        ),
        0,
        0.1,
        0.06,
      ),
      box(0.5, 0.05, 0.02, "#fff6e2", 0, 0.12, 0.275),
      box(0.5, 0.05, 0.02, "#fff6e2", 0, 0.05, 0.275),
      place(paintGeometry(new ConeGeometry(0.2, 0.2, 6), "#a9a59c"), 0.42, 0.44, 0.06, 0, 1, 0, -0.8),
    ],
  ],
  // Cihan: needle points along +y
  siringa: () => [
    [
      cylinder(0.13, 0.13, 0.72, "#d9f0ff", 0, 0.42, 0, 14),
      cylinder(0.137, 0.137, 0.36, "#ff4f6a", 0, 0.58, 0, 14),
      cylinder(0.15, 0.15, 0.05, "#f4f8fa", 0, 0.8, 0, 14),
      cylinder(0.045, 0.06, 0.14, "#f4f8fa", 0, 0.88, 0, 8),
      cylinder(0.013, 0.018, 0.5, "#b9c6ce", 0, 1.16, 0, 6),
      box(0.42, 0.045, 0.12, "#f4f8fa", 0, 0.05, 0),
      cylinder(0.03, 0.03, 0.34, "#c9d6dc", 0, -0.12, 0, 8),
      cylinder(0.13, 0.13, 0.045, "#f4f8fa", 0, -0.3, 0, 14),
      ...[0.3, 0.42, 0.54, 0.66].map((y) => box(0.1, 0.014, 0.01, "#28343c", 0.02, y, 0.137)),
    ],
  ],
  // what the x-ray shows: skull and bones, drawn through the body
  kafatasi: () => [
    [],
    [],
    [],
    [
      ball(0.36, "#f2fbff", 0, 2.58, 0.02, [0.95, 1, 1], 14),
      box(0.38, 0.22, 0.3, "#f2fbff", 0, 2.26, 0.1),
      ...[-0.14, 0.14].map((x) => ball(0.105, "#0b1c2c", x, 2.56, 0.33, 1, 8)),
      place(paintGeometry(new ConeGeometry(0.05, 0.1, 3), "#0b1c2c"), 0, 2.42, 0.38),
      ...[-0.12, -0.04, 0.04, 0.12].map((x) => box(0.012, 0.13, 0.02, "#0b1c2c", x, 2.24, 0.26)),
    ],
  ],
  kemikler: () => [
    [],
    [],
    [],
    [
      ...Array.from({ length: 7 }, (_, i) => box(0.13, 0.09, 0.12, "#f2fbff", 0, 0.92 + i * 0.16, 0)),
      ...Array.from({ length: 5 }, (_, i) =>
        place(
          paintGeometry(new TorusGeometry(0.34 - Math.abs(i - 2.4) * 0.035, 0.034, 5, 20), "#f2fbff"),
          0,
          1.2 + i * 0.135,
          0.02,
          0,
          [1.12, 0.8, 1],
          Math.PI / 2 - 0.16,
        ),
      ),
      place(
        paintGeometry(new TorusGeometry(0.24, 0.07, 6, 16), "#f2fbff"),
        0,
        0.84,
        0,
        0,
        [1.2, 0.8, 1],
        Math.PI / 2,
      ),
      box(0.95, 0.06, 0.07, "#f2fbff", 0, 1.84, 0.04),
    ],
  ],
  kolkemigi: () => [
    [],
    [],
    [],
    [
      cylinder(0.04, 0.04, 0.36, "#f2fbff", -0.58, 1.45, 0, 6),
      ball(0.065, "#f2fbff", -0.55, 1.64, 0, 1, 7),
      ball(0.06, "#f2fbff", -0.62, 1.26, 0, 1, 7),
    ],
  ],
  // a glove big enough to be read from the camera; wrist at the origin, fingers along +y
  eldiven: () => {
    const blue = "#4fb8ff";
    const light = "#8fd6ff";
    const g = [
      place(paintGeometry(new SphereGeometry(0.2, 12, 9), blue), 0, 0.24, 0, 0, [1, 1.15, 0.62]),
      cylinder(0.15, 0.17, 0.2, blue, 0, 0.02, 0, 12),
      place(paintGeometry(new TorusGeometry(0.165, 0.028, 6, 14), light), 0, -0.07, 0, 0, 1, Math.PI / 2),
      place(paintGeometry(new CylinderGeometry(0.045, 0.055, 0.26, 7), blue), -0.21, 0.24, 0, 0, 1, 0, 0.9),
    ];
    for (let i = 0; i < 4; i++) {
      const long = [0.26, 0.34, 0.31, 0.22][i];
      g.push(
        cylinder(0.042, 0.05, long, i % 2 ? light : blue, -0.115 + i * 0.077, 0.42 + long / 2 - 0.05, 0, 7),
        ball(0.043, light, -0.115 + i * 0.077, 0.37 + long, 0, 1, 7),
      );
    }
    return [g];
  },
  // three-leaf folding screen on wheels, stands along x
  paravan: () => {
    const g = [];
    for (let i = -1; i <= 1; i++) {
      const x = i * 1.02;
      const turn = i * -0.34;
      const z = Math.abs(i) * 0.17;
      g.push(
        box(0.98, 1.5, 0.03, i ? "#bfe6dc" : "#d6f2ea", x, 1.12, z, turn),
        box(1.02, 0.05, 0.06, "#f4f8fa", x, 1.9, z, turn),
        box(1.02, 0.05, 0.06, "#f4f8fa", x, 0.34, z, turn),
        box(0.34, 0.1, 0.035, "#e0402a", x, 1.3, z + 0.006, turn),
        box(0.1, 0.34, 0.035, "#e0402a", x, 1.3, z + 0.006, turn),
      );
      for (const e of [-0.49, 0.49]) {
        const px = x + e * Math.cos(turn);
        const pz = z - e * Math.sin(turn);
        g.push(
          cylinder(0.025, 0.025, 1.82, "#f4f8fa", px, 0.98, pz, 6),
          ball(0.06, "#3a4147", px, 0.06, pz, 1, 7),
        );
      }
    }
    return [g];
  },
  // IV bag on a pole, stands on the ground
  serumaski: () => [
    [
      cylinder(0.024, 0.024, 2.3, "#d5dde1", 0, 1.15, 0, 7),
      box(0.42, 0.03, 0.03, "#d5dde1", 0, 2.28, 0),
      ...[0, 1, 2].map((i) =>
        place(
          paintGeometry(new CylinderGeometry(0.02, 0.02, 0.36, 6), "#8c979d"),
          Math.sin((i * TAU) / 3) * 0.17,
          0.05,
          Math.cos((i * TAU) / 3) * 0.17,
          (i * TAU) / 3,
          1,
          Math.PI / 2,
        ),
      ),
      place(paintGeometry(new SphereGeometry(0.17, 10, 8), "#d6f2ff"), 0.16, 1.98, 0, 0, [0.85, 1.35, 0.42]),
      place(paintGeometry(new SphereGeometry(0.15, 10, 8), "#ffd76a"), 0.16, 1.92, 0.015, 0, [0.85, 1, 0.42]),
      box(0.12, 0.12, 0.02, "#e0402a", 0.16, 1.98, 0.075),
    ],
  ],
  // Berkay: a light rim that spins on each side of the chair, axis along x
  jant: () => {
    const g = [place(paintGeometry(new TorusGeometry(0.5, 0.045, 6, 30), "#c9d2d8"), 0, 0, 0, Math.PI / 2)];
    const glow = [
      place(paintGeometry(new TorusGeometry(0.43, 0.025, 5, 28), "#ff4fa0"), 0, 0, 0, Math.PI / 2),
    ];
    for (let i = 0; i < 5; i++) {
      g.push(
        place(
          paintGeometry(new BoxGeometry(0.03, 0.46, 0.05), "#eef2f4"),
          0,
          Math.cos((i * TAU) / 5) * 0.23,
          Math.sin((i * TAU) / 5) * 0.23,
          0,
          1,
          (i * TAU) / 5,
        ),
      );
    }
    return [g, glow];
  },
  // two exhaust flames behind the chair
  egzoz: () => [
    [
      cylinder(0.09, 0.07, 0.3, "#8c979d", -0.26, 0.42, -0.62, 10, Math.PI / 2),
      cylinder(0.09, 0.07, 0.3, "#8c979d", 0.26, 0.42, -0.62, 10, Math.PI / 2),
    ],
    [-0.26, 0.26].flatMap((x) => [
      place(paintGeometry(new ConeGeometry(0.11, 0.85, 8), "#ff7a2a"), x, 0.42, -1.18, 0, 1, -Math.PI / 2),
      place(paintGeometry(new ConeGeometry(0.06, 0.5, 8), "#fff2a0"), x, 0.42, -1.0, 0, 1, -Math.PI / 2),
    ]),
    [-0.26, 0.26].map((x) =>
      place(paintGeometry(new ConeGeometry(0.2, 1.1, 8), "#ff4fa0"), x, 0.42, -1.25, 0, 1, -Math.PI / 2),
    ),
  ],
  // Kaan: a floating keyboard and console while the cheats run
  konsolekran: () => {
    const g = [box(1.0, 0.05, 0.34, "#141a22", 0, 1.32, 0.78, 0, 0.18)];
    const keys = [];
    for (let y = 0; y < 3; y++) {
      for (let x = 0; x < 10; x++) {
        keys.push(
          box(
            0.07,
            0.03,
            0.07,
            (x * 3 + y) % 5 ? "#2c8f4a" : "#b8ffc8",
            -0.42 + x * 0.093,
            1.355 - (y - 1) * 0.017,
            0.78 + (y - 1) * 0.095,
            0,
            0.18,
          ),
        );
      }
    }
    return [g, keys];
  },
  // the evil ones: horns, burning eyes, and one signature piece each
  boynuz: () => [
    [-1, 1].flatMap((s) =>
      [0, 1, 2, 3].map((i) =>
        place(
          paintGeometry(new ConeGeometry(0.15 - i * 0.032, 0.3, 7), i > 1 ? "#f0dcb8" : "#3a1210"),
          s * (0.36 + i * 0.1 - i * i * 0.012),
          2.86 + i * 0.19,
          0.05 - i * 0.03,
          0,
          1,
          0,
          s * (-0.75 + i * 0.28),
        ),
      ),
    ),
  ],
  kirmizigoz: () => [
    [box(0.001, 0.001, 0.001, "#ffffff", 0, 2.4, 0)],
    [-0.15, 0.15].map((x) => ball(0.062, "#ff2a1a", x, 2.42, 0.42, [1.3, 0.8, 0.6], 8)),
    [-0.15, 0.15].map((x) => ball(0.14, "#ff3a20", x, 2.42, 0.42, [1.5, 0.8, 0.6], 8)),
  ],
  // Kıvırcık DJ from the covers: a big dark curly head and headphones
  kivircik: () => {
    const g = [];
    for (let i = 0; i < 46; i++) {
      const a = i * 2.39996;
      const q = Math.sqrt(i / 46);
      const front = Math.cos(a) * q;
      g.push(
        place(
          paintGeometry(new IcosahedronGeometry(0.15 + (i % 4) * 0.022, 1), i % 3 ? "#1b120d" : "#38241a"),
          Math.sin(a) * q * 0.58,
          2.98 - q * q * 0.52 + (front > 0.55 ? 0.24 : 0),
          front * 0.54 - 0.07,
          i,
        ),
      );
    }
    g.push(
      place(paintGeometry(new TorusGeometry(0.62, 0.05, 6, 20, Math.PI), "#d43a2a"), 0, 2.5, 0),
      place(
        paintGeometry(new CylinderGeometry(0.21, 0.21, 0.17, 16), "#1a1411"),
        -0.6,
        2.46,
        0,
        0,
        1,
        0,
        Math.PI / 2,
      ),
      place(
        paintGeometry(new CylinderGeometry(0.21, 0.21, 0.17, 16), "#1a1411"),
        0.6,
        2.46,
        0,
        0,
        1,
        0,
        Math.PI / 2,
      ),
      place(
        paintGeometry(new CylinderGeometry(0.13, 0.13, 0.2, 16), "#d9a03a"),
        -0.62,
        2.46,
        0,
        0,
        1,
        0,
        Math.PI / 2,
      ),
      place(
        paintGeometry(new CylinderGeometry(0.13, 0.13, 0.2, 16), "#d9a03a"),
        0.62,
        2.46,
        0,
        0,
        1,
        0,
        Math.PI / 2,
      ),
    );
    return [g];
  },
  // two records circle him
  plaklar: () => [
    [-1, 1].flatMap((s) => [
      place(paintGeometry(new CylinderGeometry(0.62, 0.62, 0.05, 30), "#15120f"), s * 1.5, 1.7, 0, 0, 1, 0.3),
      place(paintGeometry(new CylinderGeometry(0.22, 0.22, 0.07, 20), "#c3262a"), s * 1.5, 1.7, 0, 0, 1, 0.3),
      place(
        paintGeometry(new TorusGeometry(0.44, 0.012, 4, 30), "#57504a"),
        s * 1.5,
        1.73,
        0.01,
        0,
        1,
        Math.PI / 2 + 0.3,
      ),
    ]),
  ],
  // dark crown of spikes
  tac: () => [
    [
      place(paintGeometry(new CylinderGeometry(0.46, 0.5, 0.18, 14, 1, true), "#e0a53a"), 0, 2.98, 0),
      ...Array.from({ length: 7 }, (_, i) =>
        place(
          paintGeometry(new ConeGeometry(0.1, i % 2 ? 0.34 : 0.52, 4), "#ffd46b"),
          Math.sin((i * TAU) / 7) * 0.47,
          3.2,
          Math.cos((i * TAU) / 7) * 0.47,
        ),
      ),
    ],
    Array.from({ length: 7 }, (_, i) =>
      ball(
        0.05,
        "#ff2a4a",
        Math.sin(((i + 0.5) * TAU) / 7) * 0.5,
        2.98,
        Math.cos(((i + 0.5) * TAU) / 7) * 0.5,
        1,
        6,
      ),
    ),
  ],
  // cyber visor and shoulder blades
  vizor: () => [
    [box(0.94, 0.3, 0.2, "#141a2a", 0, 2.44, 0.36)],
    [box(0.86, 0.09, 0.02, "#6ff2ff", 0, 2.46, 0.47)],
  ],
  zirh: () => [
    [
      ...[-1, 1].flatMap((s) => [
        box(0.4, 0.16, 0.5, "#28314d", s * 0.72, 1.82, 0, 0, 0, s * -0.25),
        place(paintGeometry(new ConeGeometry(0.1, 0.6, 4), "#28314d"), s * 0.98, 2.02, 0, 0, 1, 0, s * -0.8),
      ]),
      box(0.5, 0.75, 0.22, "#28314d", 0, 1.45, -0.42),
    ],
    [
      ...[-1, 1].map((s) => box(0.3, 0.03, 0.42, "#ff4ae0", s * 0.72, 1.92, 0, 0, 0, s * -0.25)),
      box(0.12, 0.5, 0.02, "#6ff2ff", 0, 1.45, -0.54),
    ],
  ],
  // surgeon mask, and a cleaver-sized syringe is drawn with "siringa"
  maske: () => [
    [
      place(
        paintGeometry(new SphereGeometry(0.4, 14, 8, 0, TAU, Math.PI * 0.5, Math.PI * 0.34), "#9fc7a4"),
        0,
        2.42,
        0.12,
        0,
        [1, 0.95, 1],
      ),
      box(0.42, 0.03, 0.02, "#6f1512", 0.04, 2.2, 0.5, 0, 0, 0.25),
      box(0.3, 0.03, 0.02, "#6f1512", -0.06, 2.12, 0.48, 0, 0, -0.2),
      ...[-0.18, 0, 0.2].map((x) => cylinder(0.02, 0.02, 0.18, "#6f1512", x, 2.2, 0.5, 5, 0, 0.3)),
    ],
  ],
  // cracked lava plates
  lav: () => {
    const g = [];
    const hot = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      g.push(
        place(
          paintGeometry(new IcosahedronGeometry(0.25, 0), i % 2 ? "#2a1a18" : "#3c2420"),
          Math.sin(a) * 0.62,
          1.35 + (i % 3) * 0.26,
          Math.cos(a) * 0.52,
          a,
        ),
      );
      hot.push(
        place(
          paintGeometry(new IcosahedronGeometry(0.13, 0), i % 2 ? "#ff7a1a" : "#ffc23a"),
          Math.sin(a + 0.35) * 0.6,
          1.22 + ((i + 1) % 3) * 0.3,
          Math.cos(a + 0.35) * 0.5,
          a,
        ),
      );
    }
    return [g, hot];
  },
};
