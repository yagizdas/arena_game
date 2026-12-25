import { BufferGeometry, Float32BufferAttribute, Mesh, MeshLambertMaterial, PlaneGeometry } from "three";
import { lerp } from "../../core/math.js";
import { ARENA, WALL_SEGMENTS } from "../../data/arena.js";
import { SIDE_COLORS } from "../../data/colors.js";
import { world } from "../current-map.js";
import { WATER_Y } from "./bounds.js";
import { box, cylinder, icosphere, paintGeometry, place, tubeAlong } from "./geometry.js";
import { color, valueNoise, vec3 } from "./helpers.js";
import {
  CHAMPION_STANDS,
  STAND_ORDER,
  addBackProps,
  addBaseProps,
  addSideProps,
  addStage,
  createSquareTree,
} from "./pepi-square.js";
import { groundHeight, groundWeights, shoreDistance } from "./terrain.js";
import { createHedge, createPitTexture, createRug } from "./theme.js";
import { BARK_COLORS, createBoulder, createBush, createLog, createOldTree } from "./vegetation.js";
import { addCampus } from "./yeditepe.js";

export function buildProps(map) {
  const {
    density,
    group,
    random,
    textures,
    paths,
    obstacles,
    extraPoints,
    chunkOf,
    addStatic,
    addFoliage,
    addGlow,
    wallZ,
  } = map;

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

  WALL_SEGMENTS.forEach(([k, Z], z) => {
    const f = Math.abs(k + Z) < 1;
    let J = world.currentMap ? (createHedge(addStatic, k, Z, random), 1e9) : k + 0.55;
    let y = 0;

    while (J < Z - 0.3) {
      const $ = J < k + 1.5 || J > Z - 1.6;
      const v = f
        ? y % 2
          ? "stone"
          : "menhir"
        : $
          ? "stone"
          : ["log", "stone", "reed", "log", "stone"][(y + z * 2) % 5];
      const V = Z - J;
      if (v === "log" && V > 4.4) {
        const ue = 3.2 + random() * 0.7;
        const re = 0.4 + random() * 0.1;
        addStatic(
          createLog(z * 10 + y, ue, re),
          J + ue / 2,
          wallZ - 0.15 + random() * 0.3,
          (random() - 0.5) * 0.22,
          1,
          {
            r: 0.9,
          },
        );
        obstacles.push([J + ue * 0.2, wallZ, 1.2, 0.4], [J + ue * 0.8, wallZ, 1.2, 0.4]);
        if (random() > 0.4) {
          addStatic(
            createBoulder(y + 77, 0.5, 0.5, 0.45, 0.8, 2),
            J + ue * 0.5,
            wallZ + 0.6,
            random() * 6,
            1,
            {
              r: 0.4,
            },
          );
        }
        J += ue + 0.15;
      } else if (v === "menhir") {
        const ue = 1.25 + random() * 0.35;
        addStatic(
          createBoulder(y * 3 + 200, 0.42, ue, 0.4, 0.5),
          J + 0.4,
          wallZ + (random() - 0.5) * 0.5,
          random() * 0.6,
          1,
          {
            y: ue * 0.15,
            r: 0.55,
            rz: (random() - 0.5) * 0.16,
          },
        );
        J += 1.05;
      } else if (v === "reed") {
        J += 1.5;
      } else {
        const ue = $ ? 0.74 : 0.7 + random() * 0.28;
        const re = 0.72 + random() * 0.42;
        addStatic(
          createBoulder(z * 13 + y, ue, re, 0.72 + random() * 0.2, 0.65),
          Math.min(J + ue * 0.7, Z - ue * 0.75),
          wallZ + (random() - 0.5) * 0.3,
          random() * 0.9,
          1,
          {
            y: re * 0.22,
            r: ue,
          },
        );
        if (random() > 0.45) {
          addStatic(
            createBoulder(z * 13 + y + 50, 0.36, 0.34, 0.32, 0.8, 2),
            J + ue * 1.7,
            wallZ + (random() > 0.5 ? 0.62 : -0.6),
            random() * 6,
            1,
            {
              r: 0.3,
            },
          );
        }
        J += ue * 1.75;
      }
      y++;
    }

    for (let $ = 0, v = world.currentMap ? 0 : (Z - k) * 8 * density; $ < v; $++) {
      addFoliage(
        random() < 0.06 ? "cat" : "reed",
        k + 0.15 + random() * (Z - k - 0.3),
        wallZ + 0.1 + (random() < 0.62 ? -0.85 : 0.8) * random() ** 0.6,
        0.9 + random() * 0.4,
        (f ? 0.55 : 0.72) + random() * 0.42,
        random() < 0.5 ? "#d8b878" : "#a8a05c",
      );
    }
  });

  for (const k of world.currentMap ? [] : ARENA.GAPS) {
    addPost(k - ARENA.GW - 0.28, wallZ + 0.55, 1);
    addPost(k + ARENA.GW + 0.28, wallZ - 0.5, -1);
    for (let Z = 0; Z < 6; Z++) {
      const z = 0.46 + random() * 0.16;
      const f = createBoulder(300 + Z + k, z, 0.16, z * 0.85, 0, 2);
      const J = f.attributes.color.array;
      for (let y = 0; y < J.length; y++) {
        J[y] = J[y] * 1.5 + 0.13;
      }
      addStatic(f, k + Math.sin(Z * 2.1 + k) * 0.55, -5.3 - Z * 0.86, random() * 6, 1, {
        y: -0.105,
      });
    }
  }

  addBackProps(addStatic, addGlow, extraPoints, obstacles);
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

  (world.currentMap ? addCampus : addStage)({
    addStatic,
    addGlow,
    chunkOf,
    obstacles,
    addDecal,
    textures,
  });

  for (const k of [0, 1]) {
    const Z = k ? 1 : -1;
    const z = SIDE_COLORS[k];
    const f = k ? "#a3261d" : "#235a9e";
    const J = (v) => Z * v;
    Ee.push(
      [J(ARENA.N), 0, 6.1, 0, 3.7, z, 3],
      [J(ARENA.F), 0, 4.6, 0, 3.8, z, 7],
      [J(ARENA.T1), 0, 2.5, 0, 1.85, z, 11],
      [J(ARENA.T2), 0, 2.5, 0, 1.85, z, 17],
    );
    addDecal(Me[k], J(ARENA.F), 0.013, 0, 4.4, 2.75, 0);
    addBaseProps(k, J, z, f, {
      addStatic,
      addGlow,
      extraPoints,
      obstacles,
      addDecal,
    });
    for (let v = 0; v < (world.currentMap ? 0 : 13); v++) {
      const V = 36.9 + v * 1.02;
      addStatic(
        createBoulder(400 + v + k * 40, 0.56, 0.42, 0.4, 0.45, 2),
        J(V),
        -8.75 + (random() - 0.5) * 0.12,
        random() * 0.5,
        1,
        {
          y: 0.16,
          r: 0.5,
        },
      );
    }
    const y = [
      [36.6, -8.9],
      [41, -8.9],
      [45.4, -8.9],
      [49.6, -8.9],
      [54.6, -7.6],
      [56, -2],
      [55.6, 3.4],
      [51.6, 6.9],
    ];
    const $ = 3.3;
    y.forEach(([v, V], ue) => {
      addStatic(
        [
          cylinder(0.06, 0.09, $ + 0.1, "#5b3a20", 0, $ / 2, 0, 6),
          place(paintGeometry(icosphere(1), z), 0, $ + 0.12, 0, 0, 0.13),
        ],
        J(v),
        V,
        0,
        1,
        {
          r: 0.25,
          dark: 0.3,
        },
      );

      if (!ue) {
        return;
      }

      const [re, Te] = y[ue - 1];
      const je = Math.hypot(v - re, V - Te);
      const kt = (aA) => $ - 0.05 - Math.sin(aA * Math.PI) * je * 0.11;
      const gA = (aA, lA) => vec3(J(lerp(re, v, aA)), kt(aA) + lA, lerp(Te, V, aA));

      chunkOf(
        "solid",
        J(v),
        tubeAlong(
          [0, 0.2, 0.4, 0.6, 0.8, 1].map((aA) => gA(aA, 0)),
          0.018,
          0.018,
          10,
          3,
          "#2e1c10",
        ),
      );

      const ZA = Math.round(je / 0.5);
      const mA = Math.atan2(-(V - Te), J(v) - J(re));

      for (let aA = 0; aA < ZA; aA++) {
        const lA = (aA + 0.5) / ZA;
        const tA = gA(lA, -0.02);
        if (aA % 3 === 2) {
          chunkOf(
            "solid",
            J(v),
            place(
              paintGeometry(icosphere(1), color("#ffd58a").multiplyScalar(2.2)),
              tA.x,
              tA.y - 0.1,
              tA.z,
              0,
              0.075,
            ),
          );
          addGlow(tA.x, tA.y - 0.1, tA.z, 1, "#ffc26a", 0.2);
        } else {
          const $A = new BufferGeometry();
          $A.setAttribute(
            "position",
            new Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.44, 0.1], 3),
          );
          $A.computeVertexNormals();
          chunkOf("cloth", J(v), place(paintGeometry($A, aA % 3 ? "#fff0d4" : z), tA.x, tA.y, tA.z, mA));
        }
      }
    });
    for (let v = 0; v < (world.currentMap ? 0 : 17); v++) {
      chunkOf(
        "solid",
        J(45),
        box(
          0.48,
          0.09,
          3.1 + (v % 3) * 0.12,
          ["#8d6a45", "#7a5836", "#9a7850"][v % 3],
          J(40.6 + v * 0.52),
          0,
          8.45 + (v % 2) * 0.05,
        ),
      );
    }
    for (const [v, V] of world.currentMap
      ? []
      : [
          [40.6, 7.2],
          [40.6, 9.8],
          [44.8, 9.9],
          [49, 9.8],
        ]) {
      addStatic(cylinder(0.12, 0.14, 1.9, "#4b3220", 0, 0, 0, 7), J(v), V, 0, 1, {
        y: -0.3,
      });
    }
    if (!world.currentMap) {
      addStatic(CHAMPION_STANDS[STAND_ORDER[(k * 5 + 2) % 10]](), J(43), 8.7, 0, 0.9, {
        y: 0.06,
      });
    }
  }

  addSideProps(addStatic, addGlow, chunkOf);

  Ee.push(
    [ARENA.PIT[0], ARENA.PIT[1], 4.62, 3.68, 9, "#8b7257", 23],
    ...ARENA.CAMPS.map(([k, Z], z) => [k, Z, 3.5, 2.95, 9, "#8b7257", 31 + z]),
  );

  [
    [-34, -20.6, 9, 0.6],
    [-28.8, -19.6, 8, 0.52],
    [-23.6, -21, 10, 0.66],
    [-12.6, -20.6, 9.5, 0.6],
    [12.4, -20.8, 10, 0.64],
    [24.4, -20, 8.5, 0.56],
    [29.6, -20.8, 10, 0.66],
    [35, -19.6, 8, 0.5],
    [-39.5, -16.6, 8, 0.5],
    [40, -16.8, 8.6, 0.55],
    [-47, -17, 9, 0.56],
    [47.5, -16.8, 8.4, 0.52],
    [-58.5, -12, 8, 0.5],
    [58.6, -11.5, 8.4, 0.52],
    [-60.5, 1, 7.5, 0.45],
    [60.5, 0, 7.5, 0.45],
    [-20, -31, 9, 0.5],
    [2, -32, 10, 0.6],
    [20, -31, 9, 0.5],
    [37, -30, 9, 0.5],
    [-38, -30, 9, 0.5],
    [-66, -14, 9, 0.5],
    [66, -14, 9, 0.5],
  ].forEach(([k, Z, z, f], J) => {
    if (world.currentMap) {
      if (J > 10) {
        return;
      }
      k = [-9.4, 9.4, -24.4, 24.4, -23.2, 23.2, -37.2, 37.2, -38, 38, 0][J];
      Z = [-19, -19, -19.2, -19.2, -28, -28, -14, -14, -24, -24, -34][J];
      z = 6.5;
      f = 0.4;
    }
    addStatic(
      world.currentMap ? createSquareTree(900 + J * 7, z * 0.8) : createOldTree(900 + J * 7, z, f),
      k,
      Z,
      random() * 6,
      1,
      {
        r: f * 2.2,
        dark: 0.5,
      },
    );
    obstacles.push([k + 2.5, Z - 2, 3.2, 0.25]);
  });

  for (let k = 0; k < (world.currentMap ? 0 : 74); k++) {
    const Z = (random() - 0.5) * 124;
    const z = Math.abs(Z);
    const f = z > 38 ? -13.6 - random() * 4.5 : -18.7 - random() * 3.2;
    const J = 0.65 + random() * 0.75;
    if (!(
      z < 11.5 ||
      (Math.abs(z - 17) < 5.2 && f > -21) ||
      groundHeight(Z, f) < -0.1 ||
      paths.some((y) => Math.hypot(y[0] - Z, y[1] - f) < y[2] + J * 0.7)
    )) {
      if (random() < 0.3) {
        addStatic(createBoulder(k + 600, J, J * 0.8, J, 0.7), Z, f, random() * 6, 1, {
          r: J,
        });
      } else {
        addStatic(createBush(k, J), Z, f, random() * 6, 1, {
          r: J * 0.8,
        });
      }
    }
  }

  for (const k of [-1, 1]) {
    for (let Z = 0; Z < (world.currentMap ? 0 : 9); Z++) {
      const z = -9.4 - Z * 0.98;
      addStatic(
        Z % 3 ? createBoulder(700 + Z, 0.62, 0.8, 0.6, 0.7) : createBush(Z + 40, 0.85),
        k * (35.75 + random() * 0.5),
        z,
        random() * 6,
        1,
        {
          y: 0.1,
          r: 0.7,
        },
      );
    }
  }

  const qe = (k, Z, z = 0) =>
    !paths.some((f) => Math.abs(f[0] - k) < 4 && Math.hypot(f[0] - k, f[1] - Z) < f[2] * 0.8 + z);

  const grassDensity = density;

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
          ? ["#8b9a4e", "#6f8542", "#a09a52"][(random() * 3) | 0]
          : ["#e8c67c", "#c9b768", "#a9a654"][(random() * 3) | 0],
      );
    }
  }

  for (let k = 0, Z = 9500 * grassDensity; k < Z; k++) {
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
      random() < 0.6 ? "#e0bf80" : "#b0a55e",
    );
  }

  for (let k = 0; k < 520 * grassDensity; k++) {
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
