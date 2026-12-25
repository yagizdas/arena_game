import { Mesh, MeshLambertMaterial, PlaneGeometry } from "three";
import { ARENA, WALL_SEGMENTS } from "../../data/arena.js";
import { SIDE_COLORS } from "../../data/colors.js";
import { world } from "../current-map.js";
import { WATER_Y } from "./bounds.js";
import { box, cylinder } from "./geometry.js";
import { color, valueNoise } from "./helpers.js";
import { createSquareTree } from "./square-tree.js";
import { groundHeight, groundWeights, shoreDistance } from "./terrain.js";
import { createPitTexture, createRug } from "./theme.js";
import { BARK_COLORS, createBoulder, createOldTree } from "./vegetation.js";
import { addCampus, createCampusWall } from "./yeditepe.js";

export function buildProps(map) {
  const { density, group, random, textures, paths, addStatic, addFoliage, addGlow, wallZ } = map;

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

  // a few trees far behind the lane, none in front of it
  const trees = world.currentMap
    ? [
        [-24.5, -21],
        [24.5, -21],
        [-37, -19],
        [37, -19],
        [-50, -17],
        [50, -17],
      ]
    : [
        [-34, -22],
        [-14, -23],
        [13, -23.4],
        [33, -22],
        [-49, -19],
        [49, -19],
        [-63, -13],
        [63, -13],
      ];
  trees.forEach(([x, z], i) => {
    addStatic(
      world.currentMap ? createSquareTree(900 + i * 7, 5.4) : createOldTree(900 + i * 7, 9, 0.55),
      x,
      z,
      random() * 6,
      1,
      { r: 1.1, dark: 0.35 },
    );
  });

  for (let i = 0; i < (world.currentMap ? 0 : 16); i++) {
    const x = -60 + i * 8 + random() * 4;
    const z = -19.6 - random() * 2;
    const size = 0.7 + random() * 0.5;
    if (groundHeight(x, z) > -0.1) {
      addStatic(createBoulder(i + 600, size, size * 0.8, size, 0.4), x, z, random() * 6, 1, { r: size });
    }
  }

  const qe = (k, Z, z = 0) =>
    !paths.some((f) => Math.abs(f[0] - k) < 4 && Math.hypot(f[0] - k, f[1] - Z) < f[2] * 0.8 + z);

  // thin on purpose: grass only hints at the edges
  const grassDensity = density * (world.currentMap ? 0.05 : 0.18);

  for (let k = 0, Z = 13500 * grassDensity; k < Z; k++) {
    const z = (random() - 0.5) * 124;
    const f = -21.5 + random() * 28.4;
    if (shoreDistance(z, f) < 0.1) {
      continue;
    }
    const [J, y, $] = groundWeights(z, f);
    if (Math.max(J, $) > 0.5 - random() * 0.35 || !qe(z, f)) {
      continue;
    }
    const V = f > -17.6 && Math.abs(z) < 48.5;
    const ue = valueNoise(z * 0.35 + 7, f * 0.35);
    if (!((ue < 0.36 && random() < 0.75) || (y > 0.5 && random() < 0.35))) {
      addFoliage(
        "tuft",
        z,
        f,
        0.75 + random() * 0.5,
        (V ? 0.55 : 1) * (0.6 + ue * 0.8),
        y > 0.5
          ? ["#74835f", "#667a58", "#7f8a66"][(random() * 3) | 0]
          : ["#8d9376", "#838c6c", "#7a8567"][(random() * 3) | 0],
      );
    }
  }

  for (let k = 0, Z = 7000 * grassDensity; k < Z; k++) {
    const z = (random() - 0.5) * 156;
    const f = -34 + random() * 48;
    const J = world.currentMap ? 99 : shoreDistance(z, f);
    const y = groundHeight(z, f);
    if (
      !(f < -18 || f > 6.5 || Math.abs(z) > 57) ||
      J > (f > 6 ? 0.3 : 4) ||
      y < -0.45 ||
      !qe(z, f, 0.2) ||
      (f > 6 && Math.abs(z) > 35.5 && Math.abs(z) < 51) ||
      valueNoise(z * 0.3 + 20, f * 0.3) < (f > 6 ? 0.34 : 0.3)
    ) {
      continue;
    }
    const v = f > 6 ? 0.6 : 1.15;
    addFoliage(
      random() < 0.22 ? "cat" : "reed",
      z,
      f,
      1 + random() * 0.5,
      v * (0.7 + random() * 0.45),
      random() < 0.6 ? "#8f9a86" : "#7f8c78",
    );
  }

  for (let k = 0; k < 260 * grassDensity; k++) {
    const Z = (random() - 0.5) * 150;
    const z = random() < 0.5 ? 7.4 + random() * 7 : -23 - random() * 9;
    if (!(
      groundHeight(Z, z) > -0.75 ||
      valueNoise(Z * 0.22, z * 0.25 + 60) < 0.5 ||
      (z > 6 && Math.abs(Z) > 36 && Math.abs(Z) < 51)
    )) {
      addFoliage(
        random() < 0.2 ? "lilyf" : "lily",
        Z,
        z,
        0.28 + random() * 0.34,
        0.6,
        random() < 0.5 ? "#ffffff" : "#d8e0a0",
        WATER_Y + 0.03,
      );
    }
  }

  Object.assign(map, {
    Ee,
    addDecal,
    grassDensity,
  });
}
