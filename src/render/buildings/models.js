import {
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
} from "three";
import { TAU } from "../../core/math.js";
import { createBuilder, transform } from "./builder.js";
import { NEXUS_PART, SIGN_ATLAS, SURFACE, TURRET_PART } from "./constants.js";
import { archShape } from "../map/yeditepe.js";

const PORCELAIN = "#f6f9ff";
const METAL = "#d3d6da";
const LEAF = "#5d7a34";

function addPlant(builder, x, z, height, y = 0, scale = 1) {
  builder.cyl(0.035 * scale, 0.022 * scale, height, x, y, z, "#7a5a3a", {
    seg: 5,
  });
  for (let o = 0; o < 7; o++) {
    const a = (o / 7) * TAU;
    const c = new ConeGeometry(0.055 * scale, 0.34 * scale, 4);
    c.scale(1, 1, 0.3);
    builder.add(
      c,
      transform(
        x + Math.sin(a) * 0.14 * scale,
        y + height - 0.01 * scale,
        z + Math.cos(a) * 0.14 * scale,
        1.95,
        a,
        0,
      ),
      o % 2 ? "#4f8a35" : "#6aa53f",
    );
  }
}

export function buildApartmentTurret(tier) {
  const e = createBuilder(tier * 77 + 5);
  const t = tier === 2 ? 13 : 11;
  const i = 0.43;
  const n = 0.42;
  const s = n + t * i;
  e.ao = 0.3;

  const o = (c) => ({
    k: SURFACE.win,
    ...c,
  });

  e.part = TURRET_PART.plot;

  e.cyl(1.36, 1.3, 0.1, 0, 0, 0, "#8c8272", {
    seg: 36,
  });

  e.cyl(1.2, 1.2, 0.02, 0, 0.1, 0, LEAF, {
    seg: 30,
  });

  e.torus(1.25, 0.045, 0, 0.11, 0, "#fff", {
    k: SURFACE.glow,
    seg: 40,
  });

  e.part = TURRET_PART.body;
  e.box(1.66, 0.3, 1.66, 0, 0.27, 0, METAL);
  e.box(1.5, s - 0.4, 1.5, 0, (s + 0.4) / 2 - 0.1, 0, PORCELAIN);
  e.box(1.5, 0.5, 1.5, 0, 0.3, 0, "#4a4038");

  for (let c = 0; c < 4; c++) {
    e.base.makeRotationY((c * Math.PI) / 2);
    const r = (u) => n + (u + 0.5) * i;
    for (const u of [-1, 1]) {
      const w = u * 0.37;
      const F = s + 0.62 + (u > 0 ? 0.1 : 0) * (c % 2 ? -1 : 1);
      e.slab(0.29, F - 0.12, 0.22, w, 0.12, 0.82, PORCELAIN);
      e.slab(0.2, F - s + 0.1, 0.6, w, s - 0.1, 0.5, PORCELAIN);
      for (let Q = 0; Q < t + 1; Q++) {
        e.quad(0.165, 0.33, w, r(Q), 0.947, "#fff", o());
      }
      const p = s - 0.45;
      e.slab(0.21, p - 0.12, 0.16, u * 0.635, 0.12, 0.79, PORCELAIN);
      for (let Q = 0; Q < t - 1; Q++) {
        e.quad(0.13, 0.31, u * 0.635, r(Q), 0.887, "#fff", o());
      }
    }
    for (let u = 0; u < t - 2; u++) {
      for (const w of [-0.13, 0, 0.13]) {
        e.quad(0.085, 0.3, w, r(u), 0.768, "#fff", o());
      }
      e.box(0.46, 0.035, 0.1, 0, r(u) - 0.19, 0.79, METAL);
      e.box(0.45, 0.11, 0.015, 0, r(u) - 0.115, 0.84, "#8fd0c0");
    }
    const B = s - 2 * i + 0.1;
    e.box(0.46, 0.9, 0.1, 0, B + 0.45, 0.74, "#b9ae9c");
    e.box(0.46, 0.05, 0.3, 0, B, 0.82, "#fff", {
      k: SURFACE.team,
    });
    e.box(0.46, 0.13, 0.015, 0, B + 0.09, 0.95, "#8fd0c0");
    const l = 0.75;
    const d = 3;
    e.box(0.3, n + d * i, 0.3, l, (n + d * i) / 2, l, PORCELAIN);
    for (let u = 0; u < d; u++) {
      e.quad(0.15, 0.3, l, r(u), l + 0.166, "#fff", o());
      e.quad(
        0.15,
        0.3,
        l + 0.166,
        r(u),
        l,
        "#fff",
        o({
          ry: Math.PI / 2,
        }),
      );
    }
    for (let u = d; u < t - 1; u++) {
      const w = u > t - 5 ? 0.37 : 0.3;
      e.box(w, i - 0.04, w, l - (w - 0.3) / 2 + 0.01, r(u), l - (w - 0.3) / 2 + 0.01, "#fff", {
        k: SURFACE.glass,
      });
      e.box(w + 0.06, 0.05, w + 0.06, l - (w - 0.3) / 2, r(u) - i / 2, l - (w - 0.3) / 2, PORCELAIN);
    }
    e.box(0.42, 0.05, 0.42, l - 0.05, s - i + 0.01, l - 0.05, "#fff", {
      k: SURFACE.team,
    });
    e.box(0.26, 0.3, 0.26, l - 0.15, s - i + 0.18, l - 0.15, "#fff", {
      k: SURFACE.glass,
    });
    e.box(0.34, 0.05, 0.34, l - 0.13, s - i + 0.35, l - 0.13, PORCELAIN);
    e.box(0.34, 0.06, 0.5, 0, s + 0.02, 0.48, METAL);
  }

  e.base.identity();
  e.ao = 0;
  e.box(1.5, 0.08, 1.5, 0, s - 0.02, 0, METAL);

  e.cyl(0.5, 0.5, 0.16, 0, s, 0, PORCELAIN, {
    seg: 12,
    flat: 1,
  });

  e.cyl(0.46, 0.22, 0.52, 0, s + 0.16, 0, "#fff", {
    seg: 12,
    flat: 1,
    k: SURFACE.glass,
    w: 1,
  });

  for (let c = 0; c < 12; c++) {
    const r = ((c + 0) / 12) * TAU;
    e.box(0.022, 0.58, 0.022, Math.sin(r) * 0.345, s + 0.42, Math.cos(r) * 0.345, PORCELAIN, {
      ry: r,
      rx: -0.43,
    });
  }

  e.cyl(0.25, 0.25, 0.06, 0, s + 0.67, 0, PORCELAIN, {
    seg: 12,
  });

  e.cyl(0.03, 0.02, tier === 2 ? 0.75 : 0.62, 0, s + 0.7, 0, "#d8d2c8", {
    seg: 5,
  });

  e.ball(0.1, 0, s + (tier === 2 ? 1.48 : 1.36), 0, "#fff", {
    k: SURFACE.glow,
    w: 1,
  });

  e.cyl(0.02, 0.16, 0.09, -0.55, s + 0.16, -0.5, "#e9e4da", {
    seg: 10,
    rx: 0.9,
    ry: 0.6,
  });

  e.cyl(0.02, 0.13, 0.08, 0.56, s + 0.14, -0.42, "#e9e4da", {
    seg: 10,
    rx: 0.9,
    ry: -0.5,
  });

  e.box(0.22, 0.2, 0.2, 0.05, s + 0.1, -0.62, "#cfc6b6");

  if (tier === 2) {
    for (const c of [-1, 1]) {
      e.cyl(0.018, 0.014, 0.95, c * 0.74, s - 0.3, 0.5, "#efe8da", {
        seg: 5,
      });
      e.add(new PlaneGeometry(0.46, 0.28, 5, 1), transform(c * 0.74 + 0.24, s + 0.48, 0.5), "#fff", {
        k: SURFACE.flag,
        phase: 0.3 + c * 0.2,
      });
    }
  }

  addPlant(e, -0.98, 0.7, 0.5, 0.1);
  addPlant(e, 0.98, 0.7, 0.6, 0.1);

  for (let c = 0; c < 9; c++) {
    const r = 2.1 + c * 0.38;
    e.ball(0.1, Math.sin(r) * 1.13, 0.15, Math.cos(r) * 1.13, c % 2 ? "#5f8a35" : "#4c7430", {
      seg: 6,
      seg2: 4,
    });
  }

  [
    ["#9ccf4e", -0.42],
    ["#63b7e0", 0],
    ["#f2c14a", 0.42],
  ].forEach(([c, r]) => {
    e.box(0.5, 0.17, 0.05, Math.sin(r) * 1.2, 0.19, Math.cos(r) * 1.2, c, {
      ry: r,
    });
    for (let B = -1; B < 2; B++) {
      e.ball(
        0.035,
        Math.sin(r + B * 0.11) * 1.235,
        0.2,
        Math.cos(r + B * 0.11) * 1.235,
        ["#e0503c", "#fff4dc", "#7a4aa0"][B + 1],
        {
          seg: 5,
          seg2: 4,
        },
      );
    }
  });

  for (const c of [0, Math.PI]) {
    e.base.makeRotationY(c);
    e.quad(0.3, 1.75, 0, 2.15, 0.9, "#fff", {
      k: SURFACE.sign,
      uv: SIGN_ATLAS.ver,
    });
    e.box(0.34, 0.04, 0.05, 0, 3.04, 0.89, "#8a5a30");
    e.box(0.34, 0.04, 0.05, 0, 1.26, 0.89, "#8a5a30");
  }

  e.base.identity();
  e.part = TURRET_PART.sign;
  e.box(1.9, 0.52, 0.07, 0, 0, 0, "#fff7e6");

  e.quad(1.82, 0.455, 0, 0, 0.05, "#fff", {
    k: SURFACE.sign,
    uv: SIGN_ATLAS.ada,
    w: 1,
  });

  e.quad(1.82, 0.455, 0, 0, -0.05, "#fff", {
    k: SURFACE.sign,
    uv: SIGN_ATLAS.tas,
    w: 1,
    rx: Math.PI,
  });

  e.part = TURRET_PART.turret;
  addTurretGun(e, s);
  addTeamFlag(e, TURRET_PART.plA, 0.62, 0.2, 0, 0, 0);
  addTeamFlag(e, TURRET_PART.plB, 0.5, 0.17, 0, 0, 0);

  for (const [c] of [[TURRET_PART.legL], [TURRET_PART.legR]]) {
    e.part = c;
    for (let r = 0; r < 6; r++) {
      e.cyl(0.13, 0.13, 0.2, 0, -0.2 * (r + 1), 0, r % 2 ? "#fff" : "#fff7e6", {
        seg: 10,
        open: 1,
        k: r % 2 ? SURFACE.team : 0,
      });
    }
    e.ball(0.24, 0, -1.2, 0.13, "#a3472f", {
      sy: 0.5,
      sz: 1.5,
    });
    e.cyl(0.25, 0.25, 0.06, 0, -1.33, 0.13, "#5a2a1a", {
      seg: 12,
    });
    e.ball(0.09, 0, -1.06, 0.3, "#fff7e6", {
      seg: 7,
      seg2: 5,
    });
  }

  e.part = TURRET_PART.bag;
  e.slab(0.6, 0.42, 0.24, 0, 0, 0, "#9a5a2c");

  e.torus(0.11, 0.025, 0, 0.44, 0, "#4a2612", {
    rx: 0,
    arc: Math.PI,
    seg: 10,
    t: 4,
  });

  for (const c of [-0.16, 0.16]) {
    e.box(0.05, 0.43, 0.255, c, 0.21, 0, "#f2c14a");
  }

  e.slab(0.5, 0.36, 0.4, 0.08, 0.46, 0, "#c99a5e");
  e.box(0.1, 0.01, 0.41, 0.08, 0.825, 0, "#efe0b8");
  e.part = TURRET_PART.board;
  e.box(0.07, 0.62, 0.07, -0.5, 0.31, 0, "#7a4a24");
  e.box(0.07, 0.62, 0.07, 0.5, 0.31, 0, "#7a4a24");

  e.box(1.7, 0.56, 0.06, 0, 0.78, 0.06, "#fff7e6", {
    rx: -0.5,
  });

  e.quad(1.6, 0.47, 0, 0.795, 0.095, "#fff", {
    k: SURFACE.sign,
    uv: SIGN_ATLAS.tas,
    w: 1,
    rx: -0.5,
  });

  e.part = 0;

  return {
    geo: e.build(),
    H: s,
  };
}

function addTeamFlag(builder, part, height, width) {
  for (const [n, s] of [
    [0.7, 0],
    [-0.75, 0.02],
  ]) {
    const o = new CapsuleGeometry(width / 2, height - width, 3, 8);
    o.rotateZ(Math.PI / 2);
    o.scale(1, 1, 0.22);
    builder.add(o, transform(0, 0, s, 0, 0, n), "#e8a878", {
      part: part,
    });
  }
  builder.box(width * 0.95, width * 0.95, 0.05, 0, 0, 0.035, "#fbe3c6", {
    part: part,
    rz: 0.7,
  });
  for (const n of [0, 1, 2, 3]) {
    builder.ball(
      0.014,
      Math.cos(n * 1.57 + 0.7) * width * 0.85,
      Math.sin(n * 1.57 + 0.7) * width * 0.85,
      0.045,
      "#b9764c",
      {
        part: part,
        seg: 4,
        seg2: 3,
      },
    );
  }
}

// ---- buildings ----
const addTurretGun = (builder, height) => {
  builder.part = TURRET_PART.turret;
  const a = 1.12;
  builder.cyl(0.42, 0.46, 0.1, 0, -0.02, a, "#fff", {
    k: SURFACE.team,
    seg: 16,
  });
  builder.cyl(0.14, 0.4, 0.22, 0, -0.22, a, "#8b9298", {
    seg: 10,
  });
  builder.cyl(0.26, 0.3, 0.3, 0, 0.08, a, "#5c656d", {
    seg: 14,
  });
  builder.box(0.66, 0.42, 0.7, 0, 0.56, a - 0.02, "#6f7a83");
  builder.box(0.7, 0.1, 0.74, 0, 0.8, a - 0.02, "#fff", {
    k: SURFACE.team,
    w: 1,
  });
  builder.box(0.2, 0.16, 0.3, 0, 0.92, a - 0.1, "#3c444a");
  builder.ball(0.07, 0, 0.92, a + 0.08, "#fff", {
    k: SURFACE.glow,
    w: 1,
  });
  for (const s of [-1, 1]) {
    builder.box(0.12, 0.3, 0.42, s * 0.4, 0.54, a, "#4a5258");
    builder.torus(0.08, 0.02, s * 0.47, 0.54, a, "#c9d2d8", {
      rx: 0,
      ry: Math.PI / 2,
      seg: 10,
      t: 4,
    });
  }
  builder.part = TURRET_PART.arm;
  for (const s of [-1, 1]) {
    builder.cyl(0.095, 0.095, 0.95, s * 0.17, 0, 0.45, "#3c444a", {
      rx: Math.PI / 2,
      mid: 1,
      seg: 12,
    });
    builder.cyl(0.125, 0.125, 0.2, s * 0.17, 0, 0.92, "#fff", {
      rx: Math.PI / 2,
      mid: 1,
      seg: 12,
      k: SURFACE.team,
    });
    builder.cyl(0.07, 0.07, 0.02, s * 0.17, 0, 1.03, "#15181b", {
      rx: Math.PI / 2,
      mid: 1,
      seg: 10,
    });
  }
};

const addTurretLegs = (builder) => {
  addTeamFlag(builder, TURRET_PART.plA, 0.62, 0.2);
  addTeamFlag(builder, TURRET_PART.plB, 0.5, 0.17);
  for (const c of [TURRET_PART.legL, TURRET_PART.legR]) {
    builder.part = c;
    for (let r = 0; r < 6; r++) {
      builder.cyl(0.13, 0.13, 0.2, 0, -0.2 * (r + 1), 0, r % 2 ? "#fff" : "#fff7e6", {
        seg: 10,
        open: 1,
        k: r % 2 ? SURFACE.team : 0,
      });
    }
    builder.ball(0.24, 0, -1.2, 0.13, "#a3472f", {
      sy: 0.5,
      sz: 1.5,
    });
    builder.cyl(0.25, 0.25, 0.06, 0, -1.33, 0.13, "#5a2a1a", {
      seg: 12,
    });
  }
  builder.part = TURRET_PART.bag;
  builder.slab(0.6, 0.42, 0.24, 0, 0, 0, "#9a5a2c");
  builder.torus(0.11, 0.025, 0, 0.44, 0, "#4a2612", {
    rx: 0,
    arc: Math.PI,
    seg: 10,
    t: 4,
  });
  builder.part = TURRET_PART.board;
  builder.box(0.07, 0.62, 0.07, -0.5, 0.31, 0, "#7a4a24");
  builder.box(0.07, 0.62, 0.07, 0.5, 0.31, 0, "#7a4a24");
  builder.box(1.7, 0.56, 0.06, 0, 0.78, 0.06, "#fff7e6", {
    rx: -0.5,
  });
  builder.quad(1.6, 0.47, 0, 0.795, 0.095, "#fff", {
    k: SURFACE.sign,
    uv: SIGN_ATLAS.tas,
    w: 1,
    rx: -0.5,
  });
  builder.part = 0;
};

// chicken shop tower (own brand: PEPI Fried Chicken)
export const buildChickenTurret = (tier) => {
  const e = createBuilder(tier * 31 + 3);
  const H = tier === 2 ? 6 : 5.15;
  const V = "#6d3fc4";
  const C = "#fff4e2";
  const O = "#ff8b3c";
  e.ao = 0.3;
  e.part = TURRET_PART.plot;

  e.cyl(1.36, 1.3, 0.1, 0, 0, 0, "#cfc8ba", {
    seg: 36,
  });

  e.torus(1.25, 0.045, 0, 0.11, 0, "#fff", {
    k: SURFACE.glow,
    seg: 40,
  });

  e.part = 0;
  e.box(1.9, 1.35, 1.9, 0, 0.78, 0, C);
  e.box(2.0, 0.22, 2.0, 0, 1.5, 0, O);
  e.box(1.94, 0.18, 1.94, 0, 0.2, 0, V);

  for (let q = 0; q < 4; q++) {
    e.base.makeRotationY((q * Math.PI) / 2);
    e.quad(1.2, 0.72, 0, 0.82, 0.957, "#fff", {
      k: SURFACE.grid,
      w: 4,
    });
    for (let i = 0; i < 6; i++) {
      e.box(0.32, 0.05, 0.42, -0.8 + i * 0.32, 1.3, 1.1, i % 2 ? C : V, {
        rx: 0.45,
      });
    }
  }

  e.base.identity();
  const y0 = 1.6;
  const y1 = H - 0.15;

  e.cyl(0.42, 0.42, y1 - y0 - 1.2, 0, y0, 0, "#fff", {
    k: SURFACE.team,
    w: 1,
    seg: 16,
  });

  const b0 = y1 - 2.1;

  for (let i = 0; i < 16; i++) {
    const g = new CylinderGeometry(1.2, 0.86, 2.0, 2, 1, true, (i / 16) * TAU, TAU / 16);
    e.add(g.toNonIndexed(), transform(0, b0 + 1.0, 0), i % 2 ? V : C);
  }

  e.cyl(0.88, 0.8, 0.12, 0, b0 - 0.08, 0, V, {
    seg: 24,
  });

  e.torus(1.21, 0.07, 0, b0 + 2.0, 0, O, {
    seg: 32,
  });

  e.torus(1.05, 0.05, 0, b0 + 1.0, 0, "#fff", {
    k: SURFACE.glow,
    seg: 32,
  });

  for (let i = 0; i < 12; i++) {
    const a = i * 1.05;
    const r = i > 7 ? 0.35 : 0.82;
    e.ball(
      0.36,
      Math.sin(a) * r,
      b0 + 2.08 + (i > 7 ? 0.3 : 0),
      Math.cos(a) * r,
      i % 2 ? "#b8702c" : "#d08a3e",
      {
        seg: 7,
        seg2: 5,
        sy: 0.85,
        rx: a,
      },
    );
    if (i % 4 === 0) {
      e.cyl(0.07, 0.07, 0.62, Math.sin(a) * 0.9, b0 + 2.2, Math.cos(a) * 0.9, C, {
        rx: 0.5,
        ry: a,
      });
    }
    if (i % 4 === 0) {
      e.ball(0.12, Math.sin(a) * 1.15, b0 + 2.78, Math.cos(a) * 1.15, C);
    }
  }

  e.cyl(0.03, 0.02, 0.6, 0, H + 0.4, 0, "#d8d2c8", {
    seg: 5,
  });

  e.ball(0.1, 0, H + 1.05, 0, "#fff", {
    k: SURFACE.glow,
    w: 1,
  });

  e.ao = 0;
  e.part = TURRET_PART.sign;
  e.box(1.9, 0.62, 0.08, 0, 0, 0, C);

  e.quad(1.82, 0.54, 0, 0, 0.06, "#fff", {
    k: SURFACE.sign,
    uv: SIGN_ATLAS.ada,
    w: 1,
  });

  e.quad(1.82, 0.54, 0, 0, -0.06, "#fff", {
    k: SURFACE.sign,
    uv: SIGN_ATLAS.tas,
    w: 1,
    rx: Math.PI,
  });

  addTurretGun(e, H);
  addTurretLegs(e);

  return {
    geo: e.build(),
    H,
  };
};

const addNexusBase = (builder, stone) => {
  builder.part = NEXUS_PART.plot;
  builder.cyl(2.97, 2.9, 0.05, 0, 0, 0, "#5c4a30", {
    seg: 48,
  });
  builder.part = 0;
  builder.cyl(2.9, 2.84, 0.1, 0, 0.03, 0, stone, {
    seg: 52,
  });
  builder.torus(2.83, 0.05, 0, 0.135, 0, "#fff", {
    k: SURFACE.glow,
    seg: 60,
  });
  builder.ao = 0.28;
};

const finishNexus = (builder) => {
  addTeamFlag(builder, NEXUS_PART.plA, 0.8, 0.24);
  addTeamFlag(builder, NEXUS_PART.plB, 0.7, 0.21);
  builder.ao = 0;
  builder.part = NEXUS_PART.glasses;
  for (const u of [-1, 1]) {
    builder.box(1.1, 0.62, 0.1, u * 0.78, 0, 0, "#1b1512");
    builder.box(0.16, 0.5, 0.02, u * 0.78 - 0.2, 0.03, 0.06, "#8fb7d8", {
      rz: -0.5,
    });
    builder.box(0.07, 0.1, 1.1, u * 1.3, 0.24, -0.5, "#1b1512");
  }
  builder.box(0.75, 0.1, 0.08, 0, 0.2, 0.04, "#1b1512");
  builder.part = NEXUS_PART.ring;
  for (let u = 0; u < 12; u++) {
    builder.torus(2.95, 0.46, 0, 0, 0, "#fff", {
      arc: TAU / 12 + 0.002,
      rx: Math.PI / 2,
      ry: (u / 12) * TAU,
      seg: 4,
      t: 9,
      k: u % 2 ? SURFACE.team : 0,
    });
  }
  builder.part = NEXUS_PART.sol;
  builder.cyl(0.045, 0.045, 1.9, 0, 0, 0, "#efe8da", {
    seg: 6,
  });
  for (let u = 0; u < 8; u++) {
    builder.add(
      new CylinderGeometry(0.04, 1, 0.42, 3, 1, false, (u / 8) * TAU, TAU / 8),
      transform(0, 1.8, 0),
      u % 2 ? "#fff" : "#fff2d6",
      {
        k: u % 2 ? SURFACE.team : 0,
      },
    );
  }
  builder.part = NEXUS_PART.sign;
  builder.box(3.76, 1.36, 0.12, 0, 0, 0, "#fff2d6");
  builder.quad(3.62, 1.22, 0, 0, 0.078, "#fff", {
    k: SURFACE.sign,
    uv: SIGN_ATLAS.bilgi,
    w: 1,
  });
  builder.quad(3.62, 1.22, 0, 0, -0.078, "#fff", {
    k: SURFACE.sign,
    uv: SIGN_ATLAS.yaz,
    w: 1,
    rx: Math.PI,
  });
  builder.part = 0;
};

export const buildStudioNexus = () => {
  // giant boombox building
  const A = createBuilder(77);
  const K = "#2a2140";
  const L = "#4a3a78";
  const O = "#ff8b3c";
  addNexusBase(A, "#6a5a86");

  A.slab(5.0, 3.1, 1.9, 0, 0.14, -0.35, K, {
    e: 0.12,
  });

  A.box(5.04, 0.16, 1.94, 0, 2.55, -0.35, "#fff", {
    k: SURFACE.team,
    w: 1,
  });

  A.box(5.04, 0.12, 1.94, 0, 0.3, -0.35, O);

  for (const s of [-1, 1]) {
    A.cyl(0.86, 0.86, 0.12, s * 1.62, 1.4, 0.62, "#17121f", {
      rx: Math.PI / 2,
      mid: 1,
      seg: 32,
    });
    A.torus(0.84, 0.08, s * 1.62, 1.4, 0.68, "#c9b8e8", {
      rx: 0,
      seg: 32,
    });
    A.torus(0.52, 0.05, s * 1.62, 1.4, 0.7, "#fff", {
      rx: 0,
      seg: 28,
      k: SURFACE.glow,
    });
    A.ball(0.3, s * 1.62, 1.4, 0.66, O, {
      sz: 0.5,
      seg: 16,
      seg2: 10,
    });
    for (let i = 0; i < 8; i++) {
      A.ball(0.05, s * 1.62 + Math.sin(i * 0.785) * 0.96, 1.4 + Math.cos(i * 0.785) * 0.96, 0.62, "#c9b8e8", {
        seg: 6,
        seg2: 4,
      });
    }
  }

  A.box(1.35, 0.95, 0.1, 0, 1.75, 0.62, "#17121f");
  A.box(1.15, 0.72, 0.06, 0, 1.78, 0.68, "#b3161c");

  for (const s of [-1, 1]) {
    A.cyl(0.2, 0.2, 0.06, s * 0.3, 1.8, 0.73, "#f2dfb8", {
      rx: Math.PI / 2,
      mid: 1,
      seg: 18,
    });
    A.cyl(0.07, 0.07, 0.08, s * 0.3, 1.8, 0.75, "#17121f", {
      rx: Math.PI / 2,
      mid: 1,
      seg: 8,
    });
  }

  A.box(0.5, 0.12, 0.05, 0, 1.55, 0.72, "#f2dfb8");

  for (let i = 0; i < 6; i++) {
    A.box(0.2, 0.16, 0.16, -0.62 + i * 0.25, 1.12, 0.66, i === 1 ? "#e2342b" : "#e9e2f5");
  }

  for (let i = 0; i < 9; i++) {
    A.box(
      0.1,
      0.12 + ((i * 7) % 5) * 0.07,
      0.03,
      -0.5 + i * 0.125,
      2.38 + ((i * 7) % 5) * 0.035,
      0.64,
      "#fff",
      {
        k: SURFACE.glow,
      },
    );
  }

  for (const s of [-1, 1]) {
    A.box(0.18, 0.9, 0.3, s * 1.9, 3.6, -0.35, L);
  }

  A.box(4.0, 0.2, 0.32, 0, 4.05, -0.35, O);

  A.cyl(0.03, 0.02, 2.4, 2.1, 3.2, -0.8, "#d8d2c8", {
    rz: -0.35,
    seg: 6,
  });

  A.ball(0.09, 2.92, 5.45, -0.8, "#fff", {
    k: SURFACE.glow,
  });

  A.cyl(0.1, 0.1, 0.5, 0.62, 4.1, -0.55, "#c9d2d8", {
    seg: 8,
  });

  A.part = NEXUS_PART.spin;

  A.cyl(0.95, 0.95, 0.06, 0, 0.1, 0, "#15101c", {
    seg: 36,
  });

  A.cyl(0.3, 0.3, 0.08, 0, 0.1, 0, "#fff", {
    seg: 20,
    k: SURFACE.team,
  });

  for (const r of [0.45, 0.6, 0.75, 0.88]) {
    A.torus(r, 0.012, 0, 0.17, 0, "#4a4058", {
      seg: 32,
      t: 3,
    });
  }

  A.part = 0;
  finishNexus(A);

  return {
    geo: A.build(),
    hx: 0.62,
    zf: 0.62,
  };
};

export const buildCampusNexus = () => {
  // stone campus: arcade, dome, two towers
  const A = createBuilder(707);
  const S = "#e9dcc0";
  const D = "#d3c19c";
  const B = "#7f6a4a";
  addNexusBase(A, "#d8d1c2");
  A.box(5.0, 2.3, 2.0, 0, 1.3, -0.4, S);
  A.box(5.1, 0.14, 2.1, 0, 2.48, -0.4, D);
  A.box(5.1, 0.18, 2.1, 0, 0.24, -0.4, D);

  const arch = (w, h) => {
    const R = new Shape();
    R.moveTo(-w / 2, 0);
    R.lineTo(w / 2, 0);
    R.lineTo(w / 2, h - w / 2);
    R.absarc(0, h - w / 2, w / 2, 0, Math.PI, false);
    return new ShapeGeometry(R, 12);
  };

  for (let i = 0; i < 7; i++) {
    const x = -2.1 + i * 0.7;
    if (Math.abs(x) < 0.6) {
      continue;
    }
    A.add(arch(0.52, 1.0), transform(x, 0.4, 0.61), B);
    A.add(arch(0.42, 0.92), transform(x, 0.42, 0.62), "#fff", {
      k: SURFACE.grid,
      w: 8,
    });
    A.quad(0.34, 0.5, x, 1.95, 0.615, "#fff", {
      k: SURFACE.win,
    });
    A.cyl(0.05, 0.05, 1.7, x - 0.35, 0.35, 0.66, D, {
      seg: 8,
    });
  }

  const pt_ = (w, h) => archShape(w, h);
  const T = "#5a8f9c";
  const O = "#c4703e";
  A.box(5.06, 0.1, 2.06, 0, 1.5, -0.4, O);
  A.box(2.3, 4.0, 0.62, 0, 2.1, 0.58, "#ecdfc2");
  A.box(2.46, 0.18, 0.76, 0, 4.12, 0.58, D);

  for (let i = 0; i < 6; i++) {
    A.cyl(0.16, 0.01, 0.34, -0.98 + i * 0.392, 4.22, 0.58, S, {
      seg: 4,
    });
  }

  for (const q of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      A.box(0.15, 0.15, 0.03, q * 0.98, 0.5 + i * 0.4, 0.9, i % 2 ? T : O, {
        rz: Math.PI / 4,
      });
    }
  }

  for (let i = 0; i < 4; i++) {
    A.box(0.15, 0.15, 0.03, -0.6 + i * 0.4, 3.9, 0.9, i % 2 ? T : O, {
      rz: Math.PI / 4,
    });
  }

  ["#b99a68", "#f3e6c8", D, "#a98756"].forEach((q, i) =>
    A.add(pt_(1.6 - i * 0.17, 3.1 - i * 0.16), transform(0, 0.26, 0.9 + i * 0.01), q),
  );

  A.add(pt_(0.86, 2.2), transform(0, 0.28, 0.945), "#fff", {
    k: SURFACE.grid,
    w: 9,
  });

  for (let i = 0; i < 17; i++) {
    if (i < 5 || i > 11) {
      A.box(0.18, 0.2, 0.14, -2.4 + i * 0.3, 2.64, 0.55, S);
    }
  }

  A.cyl(1.0, 1.0, 0.62, 0.62, 2.5, -0.62, S, {
    seg: 8,
  });

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.39;
    A.quad(0.26, 0.36, 0.62 + Math.sin(a) * 0.94, 2.82, -0.62 + Math.cos(a) * 0.94, "#fff", {
      k: SURFACE.win,
      ry: a,
    });
  }

  A.cyl(1.12, 1.12, 0.12, 0.62, 3.1, -0.62, D, {
    seg: 8,
  });

  A.cyl(1.08, 0.05, 1.15, 0.62, 3.2, -0.62, "#fff", {
    seg: 8,
    k: SURFACE.team,
  });

  for (const s of [-1, 1]) {
    A.cyl(0.5, 0.46, 3.7, s * 2.3, 0.14, -0.2, S, {
      seg: 8,
    });
    A.cyl(0.6, 0.6, 0.16, s * 2.3, 3.62, -0.2, D, {
      seg: 8,
    });
    A.cyl(0.54, 0.54, 0.1, s * 2.3, 2.5, -0.2, O, {
      seg: 8,
    });
    A.cyl(0.6, 0.04, 1.25, s * 2.3, 3.78, -0.2, "#fff", {
      seg: 8,
      k: SURFACE.team,
      w: 1,
    });
    A.ball(0.08, s * 2.3, 5.08, -0.2, "#fff", {
      k: SURFACE.glow,
    });
    for (const q of [0.9, 1.75, 2.9]) {
      A.quad(0.24, 0.46, s * 2.3, q, 0.27, "#fff", {
        k: SURFACE.win,
      });
    }
  }

  for (let i = 0; i < 4; i++) {
    A.box(1.7 - i * 0.12, 0.08, 0.5 - i * 0.1, 0, 0.17 + i * 0.07, 1.25 - i * 0.05, "#efe8da");
  }

  for (const s of [-1, 1]) {
    A.cyl(0.035, 0.025, 2.5, s * 2.1, 0.13, 1.75, "#efe8da", {
      seg: 6,
    });
    A.add(new PlaneGeometry(0.78, 0.5, 7, 1), transform(s * 2.1 - s * 0.41, 2.36, 1.75), "#fff", {
      k: SURFACE.flag,
      phase: 0.3,
      w: s < 0 ? 0 : 1,
    });
    A.add(new IcosahedronGeometry(0.3, 1), transform(s * 1.3, 0.35, 1.5), "#4f9a3c");
  }

  A.part = NEXUS_PART.spin;

  for (let u = 0; u < 7; u++) {
    const a = (u / 7) * TAU;
    A.add(new ConeGeometry(0.1, 0.34, 4), transform(Math.sin(a) * 0.5, 0.1, Math.cos(a) * 0.5), "#fff", {
      k: SURFACE.glow,
    });
  }

  A.torus(0.5, 0.025, 0, -0.05, 0, "#e2b04a", {
    seg: 24,
  });

  A.part = 0;
  finishNexus(A);

  return {
    geo: A.build(),
    hx: 0.62,
    zf: 0.8,
  };
};
