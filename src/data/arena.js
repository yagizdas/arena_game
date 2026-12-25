export const ARENA = {
  X: 48,
  Z0: -17.5,
  Z1: 6.4,
  WZ: -7.6,
  WT: 0.95,
  WX: 36,
  JX: 35,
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
};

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
