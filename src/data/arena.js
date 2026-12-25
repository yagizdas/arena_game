export const ARENA = {
  X: 48,
  Z0: -17.5,
  Z1: 6.4,
  WZ: -7.6,
  WT: 0.95,
  WX: 36,
  // half width of the courtyard behind the wall
  JX: 29.8,
  GAPS: [-24, -8, 8, 24],
  GW: 2.3,
  T1: 15,
  T2: 28,
  N: 39,
  F: 45.5,
  PIT: [0, -13.2],
  CAMPS: [
    [-17, -12.8],
    [17, -12.8],
  ],
  // tea glasses that heal, see engine/packs.js
  PACKS: [
    [-9, -3.4],
    [9, -3.4],
    [-21.5, 3.4],
    [21.5, 3.4],
  ],
  // tall grass: centre x, centre z, half width, half depth
  BUSHES: [
    [0, 5.2, 2.7, 1.05],
    [-11, 5.2, 2.3, 1.05],
    [11, 5.2, 2.3, 1.05],
    [-22, 5.2, 2.3, 1.05],
    [22, 5.2, 2.3, 1.05],
    [-16, -5.6, 2.3, 0.95],
    [16, -5.6, 2.3, 0.95],
    [0, -5.6, 2.5, 0.95],
    [-8.5, -15.9, 2.4, 1.2],
    [8.5, -15.9, 2.4, 1.2],
    [-27, -10.6, 2.2, 1.2],
    [27, -10.6, 2.2, 1.2],
  ],
  // the guard at each spawn: how far he reaches
  GUARD: { x: 47.1, z: -4.6, reach: 5.4 },
};

/** Index of the bush a point is in, or -1. */
export const bushAt = (x, z) =>
  ARENA.BUSHES.findIndex(([bx, bz, w, d]) => ((x - bx) / w) ** 2 + ((z - bz) / d) ** 2 < 1);

export const { WZ: WALL_Z, WT: WALL_HALF_THICKNESS, GAPS: WALL_GAPS, GW: GAP_HALF_WIDTH } = ARENA;

export const WALL_SEGMENTS = (() => {
  const A = [];
  let e = -ARENA.WX;
  for (const t of WALL_GAPS) {
    A.push([e, t - GAP_HALF_WIDTH]);
    e = t + GAP_HALF_WIDTH;
  }
  A.push([e, ARENA.WX]);
  return A;
})();
