import { Mesh, MeshLambertMaterial, PlaneGeometry } from "three";
import { ARENA, WALL_SEGMENTS } from "../../data/arena.js";
import { SIDE_COLORS } from "../../data/colors.js";
import { world } from "../current-map.js";
import { box, cylinder } from "./geometry.js";
import { color } from "./helpers.js";
import { openEdges } from "./land.js";
import { createPitTexture, createRug } from "./theme.js";
import { BARK_COLORS, createBoulder } from "./boulder.js";
import { addArcade } from "./winter.js";
import { addCampus, createCampusWall } from "./yeditepe.js";

export function buildProps(map) {
  const { group, random, textures, addStatic, addGlow, wallZ } = map;

  const addPost = (k, Z, z) => {
    addStatic(
      [
        cylinder(0.07, 0.1, 2.1, BARK_COLORS[1], 0, 1.05, 0, 6),
        box(0.75, 0.08, 0.08, BARK_COLORS[1], z * 0.28, 2.02, 0),
        box(0.02, 0.18, 0.02, "#2a1a10", z * 0.56, 1.9, 0),
        box(0.26, 0.34, 0.26, color("#ffc470").multiplyScalar(1.9), z * 0.56, 1.64, 0),
        box(0.34, 0.06, 0.34, "#3a2414", z * 0.56, 1.84, 0),
        box(0.3, 0.05, 0.3, "#3a2414", z * 0.56, 1.45, 0),
      ],
      k,
      Z,
      0,
      1,
      {
        r: 0.3,
        dark: 0.3,
      },
    );
    addGlow(k + z * 0.56, 1.64, Z, 2.6, "#ffb45c", 0.25);
  };

  WALL_SEGMENTS.forEach(([from, to], segment) => {
    if (world.currentMap) {
      return createCampusWall(addStatic, from, to);
    }
    // one kind of stone, evenly spaced: the wall should read as a line, not as a pile
    const stones = Math.max(2, Math.round((to - from) / 1.25));
    for (let i = 0; i < stones; i++) {
      const end = i === 0 || i === stones - 1;
      const height = (end ? 1.05 : 0.82) + random() * 0.14;
      addStatic(
        createBoulder(segment * 13 + i, 0.72, height, 0.62, 0.3),
        from + ((i + 0.5) * (to - from)) / stones,
        wallZ + (random() - 0.5) * 0.12,
        random() * 0.5,
        1,
        { y: height * 0.22, r: 0.72 },
      );
    }
  });

  for (const k of world.currentMap ? [] : ARENA.GAPS) {
    addPost(k - ARENA.GW - 0.28, wallZ + 0.55, 1);
    addPost(k + ARENA.GW + 0.28, wallZ - 0.5, -1);
  }

  const Ee = [];
  const oe = [];
  const Me = [0, 1].map(createRug);
  const Ce = createPitTexture();
  textures.push(...Me, Ce);

  const addDecal = (k, Z, z, f, J, y, $, v = -Math.PI / 2, V = -3) => {
    const ue = new Mesh(
      new PlaneGeometry(J, y),
      new MeshLambertMaterial({
        map: k,
        transparent: v === -Math.PI / 2,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        depthWrite: v !== -Math.PI / 2,
      }),
    );
    ue.rotation.order = "YXZ";
    ue.rotation.set(v, $, 0);
    ue.position.set(Z, z, f);
    ue.receiveShadow = true;
    ue.renderOrder = V;
    group.add(ue);
    oe.push(ue);
    return ue;
  };

  if (world.currentMap) {
    addCampus({ addStatic, addDecal, textures });
  }

  for (const k of [0, 1]) {
    const Z = k ? 1 : -1;
    const z = SIDE_COLORS[k];
    const J = (v) => Z * v;
    Ee.push(
      [J(ARENA.N), 0, 6.1, 0, 3.7, z, 3],
      [J(ARENA.F), 0, 4.6, 0, 3.8, z, 7],
      [J(ARENA.T1), 0, 2.5, 0, 1.85, z, 11],
      [J(ARENA.T2), 0, 2.5, 0, 1.85, z, 17],
    );
    addDecal(Me[k], J(ARENA.F), 0.013, 0, 4.4, 2.75, 0);
  }

  Ee.push(
    [ARENA.PIT[0], ARENA.PIT[1], 4.62, 3.68, 9, "#8b7257", 23],
    ...ARENA.CAMPS.map(([k, Z], z) => [k, Z, 3.5, 2.95, 9, "#8b7257", 31 + z]),
  );

  // retaining walls with a low kerb along every open edge
  const [light, dark] = world.currentMap ? ["#a89d88", "#998e7a"] : ["#78818a", "#6d7680"];
  for (const [x0, z0, x1, z1] of openEdges()) {
    const along = x1 === x0 ? z1 - z0 : x1 - x0;
    const blocks = Math.round(along / 1.95);
    const length = along / blocks;
    for (let i = 0; i < blocks; i++) {
      const t = (i + 0.5) / blocks;
      const fill = random() < 0.5 ? light : dark;
      addStatic(
        [
          box(length - 0.08, 0.42 + random() * 0.06, 0.66, fill, 0, 0.14, 0),
          box(length, 3.4, 0.5, dark, 0, -1.75, 0),
        ],
        x0 + (x1 - x0) * t,
        z0 + (z1 - z0) * t,
        x1 === x0 ? Math.PI / 2 : 0,
        1,
        { r: 0.5, dark: 0.35, y: 0 },
      );
    }
  }

  if (!world.currentMap) {
    addArcade(addStatic, addGlow);
  }

  Object.assign(map, { Ee, addDecal });
}
