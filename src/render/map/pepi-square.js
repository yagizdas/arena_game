import { Color, CylinderGeometry, IcosahedronGeometry, SphereGeometry, TorusGeometry } from "three";
import { seededRandom } from "../../core/math.js";
import { ARENA } from "../../data/arena.js";
import { world } from "../current-map.js";
import { box, cylinder, icosphere, latheShape, paintGeometry, place, tubeAlong } from "./geometry.js";
import { color, paintTexture, valueNoise3, vec3 } from "./helpers.js";

export const createSquareTree = (seed, height) => {
  const r = seededRandom(seed);
  const g = [cylinder(0.18, 0.3, height * 0.5, "#6b4a2e", 0, height * 0.25, 0, 7)];
  const c = ["#4f9a3c", "#62b045", "#3f8436"];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    const q = i ? 0.9 : 0;
    const e = icosphere(2);
    const P = e.attributes.position;
    for (let v = 0; v < P.count; v++) {
      const n = 1 + valueNoise3(P.getX(v) * 2 + i, P.getY(v) * 2, P.getZ(v) * 2 + seed) * 0.22;
      P.setXYZ(v, P.getX(v) * n, P.getY(v) * n, P.getZ(v) * n);
    }
    e.computeVertexNormals();
    g.push(
      place(
        paintGeometry(e, (p, n) => color(c[i % 3]).multiplyScalar(0.7 + 0.42 * Math.max(0, n.y))),
        Math.sin(a) * q * height * 0.14,
        height * (0.62 + (i ? (i % 2) * 0.1 : 0.2)),
        Math.cos(a) * q * height * 0.14,
        0,
        height * (0.2 + r() * 0.06),
      ),
    );
  }
  return g;
};

const createSpeaker = (scale = 1, fill = "#1f1a2a") => {
  const g = [box(1.1, 1.8, 0.8, fill, 0, 0.9, 0), box(1.14, 0.06, 0.84, "#ff8b3c", 0, 1.8, 0)];
  for (const [y, r] of [
    [0.58, 0.38],
    [1.32, 0.25],
  ]) {
    g.push(
      place(paintGeometry(new CylinderGeometry(r, r, 0.08, 20), "#3a3350"), 0, y, 0.4, 0, 1, Math.PI / 2),
      place(paintGeometry(new TorusGeometry(r * 0.86, 0.035, 6, 20), "#c9b8e8"), 0, y, 0.44),
      place(paintGeometry(new SphereGeometry(r * 0.38, 12, 8), "#ff8b3c"), 0, y, 0.42, 0, [1, 1, 0.5]),
    );
  }
  return g.map((q) => q.scale(scale, scale, scale));
};

// one oversized prop per friend
export const CHAMPION_STANDS = {
  baris: () => {
    const g = [
      box(2.6, 0.12, 1.1, "#3a2c4a", 0, 0.9, 0),
      box(2.0, 1.15, 0.1, "#17141f", 0, 1.72, -0.3),
      box(1.86, 1.0, 0.03, "#3cc8ff", 0, 1.73, -0.23),
      box(0.5, 0.5, 0.03, "#ffd35c", -0.4, 1.7, -0.21),
      box(0.7, 0.08, 0.03, "#ff5a48", 0.4, 1.95, -0.21),
      box(0.5, 0.08, 0.03, "#fff", 0.35, 1.75, -0.21),
      box(0.2, 0.2, 0.2, "#17141f", 0, 1.05, -0.3),
      box(1.1, 0.06, 0.36, "#17141f", -0.1, 1.0, 0.22),
    ];
    for (let i = 0; i < 9; i++) {
      g.push(
        box(
          0.09,
          0.04,
          0.26,
          ["#ff4b3a", "#ffd23e", "#4fd07a", "#3b8cff", "#c04aff"][i % 5],
          -0.56 + i * 0.115,
          1.04,
          0.22,
        ),
      );
    }
    g.push(place(paintGeometry(new SphereGeometry(0.12, 10, 8), "#fff"), 0.75, 1.02, 0.24, 0, [1, 0.5, 1.5]));
    for (const x of [-1.2, 1.2]) {
      g.push(box(0.1, 0.9, 0.9, "#2a2036", x, 0.45, 0));
    }
    return g;
  },
  berkay: () => {
    const F = (x, z, s, c) => [
      latheShape(
        [
          [0, 0],
          [0.5, 0],
          [0.55, 0.1],
          [0.16, 0.8],
          [0.16, 1.2],
          [0.22, 1.24],
          [0.12, 1.24],
          [0.12, 0.8],
          [0, 0.75],
        ],
        (p) => color(p.y < 0.5 ? c : "#dff2ff"),
        18,
      )
        .scale(s, s, s)
        .translate(x, 0.9, z),
    ];
    return [
      box(2.4, 0.14, 1.1, "#e9e4da", 0, 0.84, 0),
      box(2.2, 0.8, 0.9, "#8fa0b0", 0, 0.42, 0),
      ...F(-0.7, 0, 0.9, "#8af03a"),
      ...F(0, 0.1, 1.15, "#ff4fa0"),
      ...F(0.75, 0, 0.8, "#4ac8ff"),
      ...[0, 1, 2].map((i) =>
        place(
          paintGeometry(new SphereGeometry(0.09 + i * 0.04, 8, 6), "#c9ff8a"),
          -0.7 + i * 0.1,
          2.15 + i * 0.25,
          0,
        ),
      ),
    ];
  },
  bora: () => [
    box(1.5, 0.2, 1.5, "#4a4f58", 0, 0.1, 0),
    box(1.0, 2.3, 0.7, "#5a626e", 0, 1.3, -0.3),
    box(0.8, 0.6, 0.04, "#14202a", 0, 1.95, 0.07),
    box(0.5, 0.1, 0.03, "#ff5a2a", 0, 2.0, 0.1),
    box(0.5, 0.1, 0.03, "#ffd23e", 0, 1.84, 0.1),
    place(
      paintGeometry(new CylinderGeometry(0.16, 0.16, 0.2, 12), "#ffb347"),
      0,
      1.3,
      0.1,
      0,
      1,
      Math.PI / 2,
    ),
    tubeAlong(
      [vec3(0, 1.3, 0.2), vec3(0.3, 0.8, 0.6), vec3(0.7, 0.25, 0.5), vec3(1.2, 0.12, 0.3)],
      0.06,
      0.06,
      12,
      6,
      "#17141f",
    ),
  ],
  cihan: () => [
    box(2.6, 1.3, 1.25, "#f6f3ec", 0, 0.95, 0),
    box(0.8, 0.9, 1.2, "#f6f3ec", 1.6, 0.78, 0),
    box(0.5, 0.5, 1.1, "#7fc4e0", 1.72, 1.1, 0, 0, 0, 0.2),
    box(3.42, 0.16, 1.28, "#e2342b", 0.3, 0.7, 0),
    box(0.22, 0.7, 0.03, "#e2342b", -0.2, 1.15, 0.64),
    box(0.7, 0.22, 0.03, "#e2342b", -0.2, 1.15, 0.64),
    box(0.5, 0.16, 0.4, "#4aa0ff", 0.7, 1.68, 0),
    ...[-0.8, 1.4].flatMap((x) =>
      [-0.6, 0.6].map((z) =>
        place(
          paintGeometry(new CylinderGeometry(0.3, 0.3, 0.2, 14), "#1f1a18"),
          x,
          0.3,
          z,
          0,
          1,
          Math.PI / 2,
        ),
      ),
    ),
  ],
  emre: () => {
    const g = [
      box(2.2, 1.6, 0.1, "#fffaf0", 0, 1.75, 0, 0, -0.12),
      box(2.4, 0.1, 0.3, "#8a5a30", 0, 0.92, 0.12),
    ];
    for (const x of [-0.7, 0.7]) {
      g.push(box(0.12, 2.9, 0.12, "#a06a3a", x, 1.4, -0.1, 0, -0.12, x * 0.12));
    }
    g.push(box(0.12, 2.6, 0.12, "#a06a3a", 0, 1.2, -0.7, 0, 0.35));
    [
      ["#e2342b", -0.6, 2.05, 0.28],
      ["#2f6fe0", 0.5, 1.6, 0.34],
      ["#f0b21c", 0.2, 2.2, 0.2],
      ["#2f9a48", -0.5, 1.45, 0.24],
      ["#8a3fd0", 0.75, 2.2, 0.16],
    ].forEach(([c, x, y, r]) =>
      g.push(
        place(
          paintGeometry(new CylinderGeometry(r, r, 0.03, 16), c),
          x,
          y,
          0.08 - (y - 1.75) * 0.12,
          0,
          1,
          Math.PI / 2 - 0.12,
        ),
      ),
    );
    return g;
  },
  kaan: () => {
    const g = [
      box(1.5, 2.3, 1.1, "#8a3fd0", 0, 1.15, -0.1),
      box(1.2, 0.9, 0.05, "#101820", 0, 1.75, 0.47, 0, -0.15),
      box(1.5, 0.4, 0.8, "#ff8b3c", 0, 2.45, 0),
      box(1.4, 0.14, 0.7, "#2a2036", 0, 1.05, 0.7, 0, 0.25),
    ];
    for (let i = 0; i < 4; i++) {
      g.push(
        box(
          0.5 + (i % 2) * 0.3,
          0.07,
          0.03,
          "#6cf07a",
          -0.15 + (i % 2) * 0.1,
          2.0 - i * 0.16,
          0.51 - i * 0.02,
        ),
      );
    }
    g.push(
      cylinder(0.04, 0.04, 0.3, "#ddd", -0.4, 1.25, 0.7),
      place(paintGeometry(new SphereGeometry(0.1, 10, 8), "#e2342b"), -0.4, 1.44, 0.7),
    );
    for (let i = 0; i < 3; i++) {
      g.push(
        place(
          paintGeometry(new CylinderGeometry(0.07, 0.07, 0.06, 10), ["#ffd23e", "#4fd07a", "#3b8cff"][i]),
          0.05 + i * 0.22,
          1.16,
          0.72,
        ),
      );
    }
    return g;
  },
  kemal: () => {
    const g = [];
    for (let k = 0; k < 3; k++) {
      const x = -0.95 + k * 0.95;
      g.push(box(0.85, 2.4, 0.9, "#1c1a2a", x, 1.2, 0));
      for (let i = 0; i < 8; i++) {
        g.push(
          box(0.72, 0.2, 0.03, "#2f2c48", x, 0.3 + i * 0.27, 0.46),
          box(
            0.06,
            0.06,
            0.03,
            ["#6cf07a", "#c9a0ff", "#ff9ad8"][(i + k) % 3],
            x - 0.26,
            0.3 + i * 0.27,
            0.48,
          ),
          box(0.2, 0.04, 0.03, "#7a4ad6", x + 0.18, 0.3 + i * 0.27, 0.48),
        );
      }
    }
    return g;
  },
  mehmet: () => {
    const Y = "#f5b52a";
    const g = [box(1.4, 0.3, 1.4, "#8d8880", 0, 0.15, 0)];
    for (let i = 0; i < 7; i++) {
      for (const [x, z] of [
        [-0.3, -0.3],
        [0.3, -0.3],
        [-0.3, 0.3],
        [0.3, 0.3],
      ]) {
        g.push(box(0.09, 0.9, 0.09, Y, x, 0.7 + i * 0.9, z));
      }
    }
    for (let i = 0; i < 13; i++) {
      g.push(box(0.86, 0.06, 0.06, Y, 0, 0.6 + i * 0.48, i % 2 ? 0.3 : -0.3, 0, 0, i % 2 ? 0.7 : -0.7));
    }
    g.push(
      box(6.2, 0.22, 0.22, Y, 1.6, 6.7, 0),
      box(1.0, 0.7, 0.8, "#6d6a6a", -1.5, 6.4, 0),
      box(0.7, 0.7, 0.8, "#fff2d6", 0.1, 6.2, 0.45),
      box(0.03, 2.2, 0.03, "#222", 4, 5.6, 0),
      box(1.0, 0.25, 0.4, "#c4552e", 4, 4.4, 0),
    );
    return g;
  },
  ozan: () => {
    const g = [
      latheShape(
        [
          [0, 0],
          [0.85, 0],
          [1.2, 1.9],
          [1.3, 1.9],
          [1.3, 2.05],
          [1.1, 2.05],
          [1.0, 1.6],
          [0, 1.6],
        ],
        (p) => color(Math.floor((Math.atan2(p.z, p.x) / Math.PI) * 8 + 16) % 2 ? "#7a4ad6" : "#fff4e2"),
        48,
      ),
    ];
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      const r = i ? 0.75 : 0;
      g.push(
        place(
          paintGeometry(new IcosahedronGeometry(0.42, 1), i % 2 ? "#b8702c" : "#d08a3e"),
          Math.sin(a) * r,
          2.1 + (i % 3) * 0.12,
          Math.cos(a) * r,
          i,
        ),
      );
      if (i % 3 === 0) {
        g.push(
          cylinder(
            0.08,
            0.08,
            0.8,
            "#fff4e2",
            Math.sin(a) * r * 1.2,
            2.6,
            Math.cos(a) * r * 1.2,
            8,
            0.4,
            0.4,
          ),
        );
      }
    }
    return g;
  },
  ikiz: () => {
    const g = [
      place(paintGeometry(icosphere(2), "#6e4a2a"), -0.5, 0.1, 0, 0, [1.5, 0.9, 1.1]),
      place(paintGeometry(icosphere(1), "#8a6238"), 0.9, 0.1, 0.3, 0, [0.8, 0.5, 0.7]),
    ];
    for (const s of [-1, 1]) {
      g.push(
        cylinder(0.07, 0.07, 2.4, "#a06a3a", s * 0.35 - 0.3, 1.6, 0.2, 8, 0, s * 0.45),
        place(
          paintGeometry(new TorusGeometry(0.7, 0.09, 6, 12, 1.7), "#c9d2d8"),
          -s * 0.2 - 0.3,
          1.9,
          0.2,
          0,
          1,
          0,
          s * 0.45 + 0.72,
        ),
      );
    }
    return g;
  },
};

export const STAND_ORDER = [
  "baris",
  "mehmet",
  "berkay",
  "kaan",
  "ozan",
  "bora",
  "emre",
  "kemal",
  "cihan",
  "ikiz",
];

// decor behind the wall: where the three cover creatures live
export const addBackProps = (addStatic, addGlow, extraPoints, obstacles) => {
  if (world.currentMap) {
    return;
  }

  // left: tape corner
  {
    const k = ARENA.CAMPS[0][0];
    for (let i = 0; i < 4; i++) {
      const c = ["#b3161c", "#d99a2e", "#17120f", "#f2dfb8"][i];
      addStatic(
        [
          box(2.2, 1.4, 0.4, c, 0, 0.7, 0),
          place(
            paintGeometry(new CylinderGeometry(0.3, 0.3, 0.05, 16), "#f7ecd2"),
            -0.5,
            0.82,
            0.22,
            0,
            1,
            Math.PI / 2,
          ),
          place(
            paintGeometry(new CylinderGeometry(0.3, 0.3, 0.05, 16), "#f7ecd2"),
            0.5,
            0.82,
            0.22,
            0,
            1,
            Math.PI / 2,
          ),
          box(1.2, 0.2, 0.03, i === 2 ? "#d99a2e" : "#17120f", 0, 0.28, 0.21),
        ],
        k - 3.9 + i * 2.5,
        -19.1 + (i % 2) * 0.3,
        (i - 1.5) * -0.14,
        1 + (i % 2) * 0.25,
        {
          r: 1,
          rz: (i - 1.5) * 0.05,
        },
      );
    }
    addGlow(k, 1.6, -18, 4, "#ffb45c", 0.4);
  }

  // right: neon arch
  {
    const k = ARENA.CAMPS[1][0];
    const N = (c) => color(c).multiplyScalar(1.9);
    addStatic(
      [
        place(paintGeometry(new TorusGeometry(2.7, 0.12, 8, 34, Math.PI), N("#ff5ac0")), 0, 0.1, 0),
        place(paintGeometry(new TorusGeometry(2.2, 0.09, 8, 34, Math.PI), N("#5ae8ff")), 0, 0.1, 0.05),
        ...[-1.2, -0.4, 0.4, 1.2].map((x, i) =>
          box(0.6, 1.1 + (i % 2) * 0.7, 0.4, "#2a2a5c", x, 0.6 + (i % 2) * 0.35, -0.3),
        ),
      ],
      k,
      -19.3,
      0,
      1.05,
      {
        r: 2,
      },
    );
    addGlow(k, 1.7, -18.6, 6, "#ff6ad0", 0.4);
    addGlow(k - 2.6, 0.9, -18.8, 3, "#5ae8ff", 0.4);
  }
};

export const addBaseProps = (k, J, z, f, { addStatic, addGlow, extraPoints, obstacles, addDecal }) => {
  // big prop where the samovar stood, plus friends' corners
  if (world.currentMap) {
    return;
  }
  const y = world.currentMap;
  const big = y ? "emre" : "ozan";
  addStatic(
    [
      cylinder(2.6, 2.8, 0.34, y ? "#e6e1d6" : "#4a3a5c", 0, 0.17, 0, 28),
      latheShape(
        [
          [2.55, 0.34],
          [2.62, 0.36],
          [2.62, 0.44],
          [2.48, 0.44],
        ],
        z,
        32,
      ),
    ],
    J(51.8),
    -1.9,
    0,
    1,
    {
      r: 2.5,
    },
  );
  addStatic(CHAMPION_STANDS[k ? big : y ? "kaan" : "bora"](), J(51.8), -1.9, J(1) * -0.4, 1.5, {
    r: 2,
    y: 0.36,
  });
  [
    [39.4, -11.2],
    [43.9, -11.9],
    [48.6, -11.0],
  ].forEach(([v, V], i) =>
    addStatic(
      CHAMPION_STANDS[STAND_ORDER[(i + k * 3 + y * 5) % 10]](),
      J(v),
      V,
      (i - 1) * -0.15,
      STAND_ORDER[(i + k * 3 + y * 5) % 10] === "mehmet" ? 0.72 : 1,
      {
        r: 1.3,
      },
    ),
  );
  addStatic(createSpeaker(1.1, k ? "#5a1f1c" : "#1f2f5a"), J(53), 4.2, J(1) * -0.6, 1, {
    r: 0.9,
  });
  addGlow(J(52.5), 2, 4.6, 2.4, z, 0.4);
};

// friends' giant toys on little docks along the water side
export const addSideProps = (addStatic, addGlow, chunkOf) => {
  if (world.currentMap) {
    return;
  }
  STAND_ORDER.forEach((n, i) => {
    let x = -31.5 + i * 7;
    x += (i % 2) * 0.6;
    for (let v = 0; v < 6; v++) {
      chunkOf(
        "solid",
        x,
        box(
          0.56,
          0.12,
          2.6,
          world.currentMap ? ["#e2ddd2", "#d3cdc0"][v % 2] : ["#6a4a5a", "#5a3c4e"][v % 2],
          x - 1.45 + v * 0.58,
          0.02,
          8.7,
        ),
      );
    }
    addStatic(
      CHAMPION_STANDS[n](),
      x,
      8.6,
      (i % 2 ? -1 : 1) * 0.12,
      n === "mehmet" ? 0.5 : n === "ozan" ? 0.62 : 0.72,
      {
        y: 0.08,
      },
    );
    addGlow(x, 1.2, 9.2, 2, ["#ffb45c", "#ff8ad0", "#8ad8ff"][i % 3], 0.2);
  });
};

// festival stage behind the pit on the first map
export const addStage = ({ addStatic, addGlow, addDecal, textures }) => {
  const g = [
    box(9, 0.7, 3.4, "#2a2140", 0, 0.35, 0),
    box(9.1, 0.12, 3.5, "#ff8b3c", 0, 0.7, 0),
    box(6.6, 3.5, 0.3, "#15101f", 0, 2.6, -1.4),
  ];

  for (const x of [-4.2, 4.2]) {
    for (const q of [-0.2, 0.2]) {
      g.push(box(0.09, 5, 0.09, "#c9b8e8", x + q, 2.5, -1.2));
    }
    for (let i = 0; i < 9; i++) {
      g.push(box(0.5, 0.06, 0.06, "#c9b8e8", x, 0.4 + i * 0.55, -1.2, 0, 0, i % 2 ? 0.7 : -0.7));
    }
  }

  g.push(box(9, 0.35, 0.35, "#c9b8e8", 0, 5, -1.2));

  for (let i = 0; i < 7; i++) {
    g.push(
      place(
        paintGeometry(new CylinderGeometry(0.13, 0.22, 0.4, 10), "#17121f"),
        -3.6 + i * 1.2,
        4.7,
        -1.1,
        0,
        1,
        0.5,
      ),
    );
  }

  g.push(
    cylinder(0.03, 0.03, 1.3, "#ddd", 0, 1.35, 1, 6),
    place(paintGeometry(new SphereGeometry(0.11, 8, 6), "#222"), 0, 2.05, 1),
  );

  addStatic(g, 0, -20.4, 0, 1, {
    r: 4,
    y: 0,
  });

  for (let i = 0; i < 7; i++) {
    addGlow(-3.6 + i * 1.2, 4.55, -21.3, 2.4, ["#ff5ac0", "#5ae8ff", "#ffb45c"][i % 3], 0.5);
  }

  const t = paintTexture(768, 384, (e, a, b) => {
    const q = e.createLinearGradient(0, 0, a, b);
    q.addColorStop(0, "#7a2fd0");
    q.addColorStop(0.5, "#ff4a9a");
    q.addColorStop(1, "#ff9a3c");
    e.fillStyle = q;
    e.fillRect(0, 0, a, b);
    e.fillStyle = "#fff4dc55";
    for (let i = 0; i < 32; i++) {
      const h = 40 + ((i * 53) % 130);
      e.fillRect(i * 24 + 4, b - h, 16, h);
    }
    e.fillStyle = "#fff4dc";
    e.textAlign = "center";
    e.textBaseline = "middle";
    e.font = '210px "Bagel Fat One",Gabarito,sans-serif';
    e.fillText("PEPI", a / 2, b / 2 - 10);
  });

  textures.push(t);
  const m = addDecal(t, 0, 2.62, -21.6, 6.2, 3.1, 0, 0, 0);
  m.material.emissive = new Color("#ffffff");
  m.material.emissiveMap = t;
  m.material.emissiveIntensity = 0.55;

  for (const x of [-6, 6]) {
    addStatic(createSpeaker(1.35), x, -19.4, -x * 0.05, 1, {
      r: 1,
    });
  }
};
