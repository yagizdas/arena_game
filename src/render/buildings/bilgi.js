import { ConeGeometry, ExtrudeGeometry, PlaneGeometry, Shape, ShapeGeometry } from "three";
import { TAU } from "../../core/math.js";
import { createBuilder, transform } from "./builder.js";
import { NEXUS_PART, SURFACE } from "./constants.js";
import { addNexusBase, finishNexus } from "./models.js";

// The base on the Adakule map: Bilgi Üniversitesi, a campus inside an old power plant.
// Red brick turbine halls, tall arched windows, two chimneys and a turbine on the roof.
const BRICK = "#a8452f";
const BRICK_DARK = "#7f3022";
const BRICK_LIGHT = "#c4644a";
const STONE = "#e9dcc4";
const STEEL = "#4a5560";
const ROOF = "#39424b";
const GLASS = "#22303c";

const archedWindow = (width, height) => {
  const shape = new Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height - width / 2);
  shape.absarc(0, height - width / 2, width / 2, 0, Math.PI, false);
  return new ShapeGeometry(shape, 10);
};

/** A hall with a pitched roof; the gable looks to the front. */
const addHall = (builder, x, width, wall, peak, back, front) => {
  const depth = front - back;
  const middle = (front + back) / 2;
  builder.box(width, wall, depth, x, 0.13 + wall / 2, middle, BRICK);
  const gable = new Shape();
  gable.moveTo(-width / 2, 0);
  gable.lineTo(width / 2, 0);
  gable.lineTo(0, peak);
  const block = new ExtrudeGeometry(gable, { depth, bevelEnabled: false });
  block.deleteAttribute("uv");
  builder.add(block, transform(x, 0.13 + wall, back), BRICK);
  const slope = Math.hypot(width / 2, peak) + 0.16;
  const angle = Math.atan2(peak, width / 2);
  for (const side of [-1, 1]) {
    builder.box(
      slope,
      0.1,
      depth + 0.16,
      x + side * (width / 4 + 0.03),
      0.2 + wall + peak / 2,
      middle,
      ROOF,
      { rz: -side * angle },
    );
    // team colour along the edge of the roof
    builder.box(
      slope,
      0.13,
      0.07,
      x + side * (width / 4 + 0.03),
      0.2 + wall + peak / 2,
      front + 0.1,
      "#fff",
      { rz: -side * angle, k: SURFACE.team, w: 1 },
    );
    // brick piers on the corners
    builder.box(0.16, wall, 0.12, x + side * (width / 2 - 0.08), 0.13 + wall / 2, front + 0.05, BRICK_DARK);
  }
  builder.box(width + 0.04, 0.09, 0.14, x, 0.13 + wall, front + 0.03, STONE);
  builder.box(width + 0.06, 0.2, 0.12, x, 0.23, front + 0.04, STONE);
};

const addArch = (builder, x, y, width, height, z) => {
  builder.add(archedWindow(width + 0.16, height + 0.1), transform(x, y - 0.04, z), STONE);
  builder.add(archedWindow(width, height), transform(x, y, z + 0.012), GLASS);
  builder.add(archedWindow(width - 0.03, height - 0.02), transform(x, y, z + 0.02), "#fff", {
    k: SURFACE.grid,
    w: 7,
  });
  builder.box(0.035, height * 0.96, 0.02, x, y + height * 0.48, z + 0.035, STEEL);
};

const addChimney = (builder, x, z, height, radius) => {
  builder.cyl(radius * 1.5, radius * 1.4, 0.5, x, 0.13, z, BRICK_DARK, { seg: 16 });
  builder.cyl(radius, radius * 0.7, height, x, 0.5, z, BRICK_LIGHT, { seg: 16 });
  const at = (k) => radius - radius * 0.3 * k;
  for (const [k, color] of [
    [0.32, BRICK_DARK],
    [0.55, BRICK_DARK],
    [0.97, STONE],
  ]) {
    builder.cyl(at(k) + 0.035, at(k) + 0.035, 0.09, x, 0.5 + height * k, z, color, { seg: 16 });
  }
  builder.cyl(at(0.8) + 0.02, at(0.8) + 0.02, 0.36, x, 0.5 + height * 0.76, z, "#fff", {
    seg: 16,
    k: SURFACE.team,
    w: 1,
  });
};

export const buildBilgiNexus = () => {
  const A = createBuilder(1883);
  addNexusBase(A, "#b8a99a");

  // two chimneys behind, a tall and a shorter one
  addChimney(A, -1.95, -1.35, 5.4, 0.36);
  addChimney(A, -0.95, -1.75, 4.5, 0.3);

  // main turbine hall in the middle, lower halls on both sides
  addHall(A, 0.35, 2.3, 2.35, 1.0, -1.7, 0.7);
  addHall(A, -1.62, 1.6, 1.55, 0.62, -1.0, 0.45);
  addHall(A, 2.15, 1.3, 1.35, 0.5, -1.2, 0.35);

  // front of the main hall: three tall windows and a round one in the gable
  for (const x of [-0.72, 0, 0.72]) {
    addArch(A, 0.35 + x, x ? 0.62 : 0.95, 0.5, x ? 1.6 : 1.35, 0.715);
  }
  A.cyl(0.3, 0.3, 0.06, 0.35, 2.88, 0.72, STONE, { rx: Math.PI / 2, mid: 1, seg: 24 });
  A.cyl(0.22, 0.22, 0.08, 0.35, 2.88, 0.73, "#fff", { rx: Math.PI / 2, mid: 1, seg: 24, k: SURFACE.glow });
  A.box(0.44, 0.03, 0.03, 0.35, 2.88, 0.78, STEEL);
  A.box(0.03, 0.44, 0.03, 0.35, 2.88, 0.78, STEEL);

  for (const [x, z, h] of [
    [-2.0, 0.465, 1.05],
    [-1.28, 0.465, 1.05],
    [1.88, 0.365, 0.9],
    [2.42, 0.365, 0.9],
  ]) {
    addArch(A, x, 0.45, 0.4, h, z);
  }

  // entrance with steps and a steel canopy
  A.box(0.62, 0.78, 0.1, 0.35, 0.5, 0.74, "#1d252c");
  A.box(0.27, 0.68, 0.04, 0.2, 0.47, 0.8, "#fff", { k: SURFACE.win });
  A.box(0.27, 0.68, 0.04, 0.5, 0.47, 0.8, "#fff", { k: SURFACE.win });
  A.box(1.1, 0.07, 0.5, 0.35, 0.95, 0.96, STEEL, { rx: 0.12 });
  for (const s of [-1, 1]) {
    A.cyl(0.028, 0.028, 0.8, 0.35 + s * 0.48, 0.14, 1.14, STEEL, { seg: 6 });
  }
  for (let i = 0; i < 3; i++) {
    A.box(1.5 - i * 0.2, 0.06, 0.5 - i * 0.14, 0.35, 0.16 + i * 0.055, 1.12 - i * 0.07, STONE);
  }

  // brick courses, so the walls do not read as flat colour
  for (let i = 0; i < 46; i++) {
    const hall = i % 3;
    const [cx, w, h, z] = [
      [0.35, 2.05, 2.3, 0.708],
      [-1.62, 1.35, 1.5, 0.458],
      [2.15, 1.05, 1.3, 0.358],
    ][hall];
    A.box(
      0.17,
      0.055,
      0.014,
      cx + (A.r() - 0.5) * w,
      0.3 + A.r() * (h - 0.3),
      z,
      i % 2 ? BRICK_LIGHT : BRICK_DARK,
    );
  }

  // pipes, a gauge and a gantry: what is left of the power plant
  A.torus(0.34, 0.075, 2.62, 1.75, 0.1, STEEL, { rx: 0, arc: Math.PI, seg: 14, t: 7 });
  for (const s of [-1, 1]) {
    A.cyl(0.075, 0.075, 1.6, 2.62 + s * 0.34, 0.16, 0.1, STEEL, { seg: 8 });
    A.cyl(0.11, 0.11, 0.06, 2.62 + s * 0.34, 0.9, 0.1, "#d8a13a", { seg: 10 });
  }
  A.cyl(0.17, 0.17, 0.07, 2.62, 1.55, 0.18, "#f4ecd8", { rx: Math.PI / 2, mid: 1, seg: 18 });
  A.box(0.02, 0.12, 0.02, 2.65, 1.58, 0.23, "#c3262a", { rz: -0.6 });
  A.box(0.1, 0.1, 2.5, 1.2, 2.55, -0.5, STEEL);

  // garden in front: benches, a bike and bushes
  for (const s of [-1, 1]) {
    A.box(0.6, 0.05, 0.2, s * 1.95 + 0.1, 0.32, 1.25, "#a9764a");
    A.box(0.05, 0.18, 0.16, s * 1.95 - 0.12, 0.22, 1.25, STEEL);
    A.box(0.05, 0.18, 0.16, s * 1.95 + 0.32, 0.22, 1.25, STEEL);
    A.ball(0.24, s * 1.38 + 0.1, 0.3, 1.38, "#4f9a3c", { seg: 9, seg2: 6 });
    A.ball(0.17, s * 1.62 + 0.1, 0.26, 1.5, "#62b045", { seg: 9, seg2: 6 });
    A.cyl(0.03, 0.022, 2.3, s * 2.35, 0.13, 1.5, "#efe8da", { seg: 6 });
    A.add(new PlaneGeometry(0.72, 0.46, 7, 1), transform(s * 2.35 - s * 0.38, 2.18, 1.5), "#fff", {
      k: SURFACE.flag,
      phase: 0.3,
      w: s < 0 ? 0 : 1,
    });
  }

  // the turbine turns above the main hall
  A.part = NEXUS_PART.spin;
  A.cyl(0.16, 0.12, 0.44, 0, -0.22, 0, "#d8a13a", { seg: 12 });
  A.add(new ConeGeometry(0.16, 0.24, 12), transform(0, 0.34, 0), "#fff", { k: SURFACE.glow });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    A.box(0.46, 0.035, 0.17, Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4, i % 3 ? "#c9d2d8" : "#fff", {
      ry: a + Math.PI / 2,
      rx: 0.55,
      k: i % 3 ? 0 : SURFACE.team,
    });
  }
  A.torus(0.66, 0.045, 0, 0, 0, STEEL, { seg: 32, t: 6 });
  A.part = 0;
  finishNexus(A);

  return {
    geo: A.build(),
    hx: 0.35,
    zf: 0.7,
    chimneys: [
      [-1.95, 6.0, -1.35],
      [-0.95, 5.1, -1.75],
    ],
  };
};
