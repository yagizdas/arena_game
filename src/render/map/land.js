import { world } from "../current-map.js";

// Where there is solid ground, as boxes [x0, x1, z0, z1]. The lane and the courtyard behind the
// wall are the same on both maps; the campus also has plots for its buildings. Everything else
// is a drop: an abyss on one map, the sea on the other.
const COURT = 30.7;
const BACK = -18.7;

const LAND = [
  [
    [-52.5, 52.5, -8.8, 6.6],
    [-COURT, COURT, BACK, -8],
  ],
  [
    [-55.5, 55.5, -8.8, 6.6],
    [-COURT, COURT, -28, -8],
    [37.2, 56.8, -21, -8],
    [-56.8, -37.2, -21, -8],
  ],
];

/** Open edges that need a retaining wall: [x0, z0, x1, z1]. */
const EDGES = [
  [
    [-52.5, 6.3, 52.5, 6.3],
    [-52.3, -8.6, -52.3, 6.6],
    [52.3, -8.6, 52.3, 6.6],
    [-52.5, -8.6, -COURT, -8.6],
    [COURT, -8.6, 52.5, -8.6],
    [-COURT, BACK, -COURT, -8.6],
    [COURT, BACK, COURT, -8.6],
  ],
  [
    [-55.5, 6.3, 55.5, 6.3],
    [-55.3, -8.6, -55.3, 6.6],
    [55.3, -8.6, 55.3, 6.6],
    [-37.2, -8.6, -COURT, -8.6],
    [COURT, -8.6, 37.2, -8.6],
    [-COURT, -28, -COURT, -8.6],
    [COURT, -28, COURT, -8.6],
    [-37.2, -21, -37.2, -8.6],
    [37.2, -21, 37.2, -8.6],
  ],
];

export const landBoxes = () => LAND[world.currentMap];
export const openEdges = () => EDGES[world.currentMap];

/** Distance to the nearest edge: positive on land. */
export const shoreDistance = (x, z) =>
  Math.max(...landBoxes().map(([x0, x1, z0, z1]) => Math.min(x - x0, x1 - x, z - z0, z1 - z)));

/** The same as a GLSL function `shore(vec2 p)`. */
export const shoreGlsl = () => {
  const f = (n) => n.toFixed(2);
  const box = ([x0, x1, z0, z1]) =>
    `d=max(d,min(min(p.x-(${f(x0)}),${f(x1)}-p.x),min(p.y-(${f(z0)}),${f(z1)}-p.y)));`;
  return `float shore(vec2 p){float d=-99.;${landBoxes().map(box).join("")}return d;}`;
};
