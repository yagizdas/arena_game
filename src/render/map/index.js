import {
  DirectionalLight,
  Euler,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector2,
  Vector4,
} from "three";
import { clamp, lerp, seededRandom } from "../../core/math.js";
import { ARENA } from "../../data/arena.js";
import { world } from "../current-map.js";
import { CHUNK_SIZE, MAX_FEET, SUN_DIRECTION, WATER_Y } from "./bounds.js";
import { addBushes } from "./bushes.js";
import { buildFoliage } from "./foliage.js";
import { place } from "./geometry.js";
import { buildGround } from "./ground.js";
import { color, hash2, vec3 } from "./helpers.js";
import { buildProps } from "./props.js";
import { createNoiseTexture, groundHeight } from "./terrain.js";
import { FOG_COLORS } from "./theme.js";
import { createFrog, createHen } from "./vegetation.js";

export function createMap(scene, { still = false, density: requested = 1 } = {}) {
  const map = {};
  const density = clamp(requested, 0.4, 1);
  const group = new Group();
  group.name = "harita";
  scene.add(group);
  scene.background = color(FOG_COLORS[world.currentMap]);
  scene.fog = new Fog(FOG_COLORS[world.currentMap], 27, world.currentMap ? 95 : 74);

  const timeUniform = {
    value: 0,
  };

  const feetUniform = {
    value: Array.from(
      {
        length: MAX_FEET,
      },
      () => new Vector4(),
    ),
  };

  const focusUniform = {
    value: new Vector2(),
  };

  const pixelUniform = {
    value: 900,
  };

  const noiseUniform = {
    value: createNoiseTexture(),
  };

  const random = seededRandom(4242);
  const textures = [noiseUniform.value];
  const staticChunks = new Map();
  const foliageChunks = new Map();
  const paths = [];
  const obstacles = [];
  const glowPoints = [];
  const extraPoints = [];

  const chunkOf = (k, Z, z, f = 0) => {
    const J = k + ":" + Math.floor(Z / CHUNK_SIZE) + (f < -17 ? ":b" : "");
    if (!staticChunks.has(J)) {
      staticChunks.set(J, []);
    }
    staticChunks.get(J).push(...[].concat(z));
  };

  const addStatic = (k, Z, z, f = 0, J = 1, y = {}) => {
    chunkOf(
      y.kind || "solid",
      Z,
      [].concat(k).map(($) => place($, Z, y.y ?? groundHeight(Z, z), z, f, J, y.rx, y.rz)),
      z,
    );
    if (y.r) {
      obstacles.push([Z, z, y.r * 1.5, y.dark ?? 0.55]);
      paths.push([Z, z, y.r]);
    }
  };

  const addFoliage = (k, Z, z, f, J, y, $ = groundHeight(Z, z)) => {
    if (world.currentMap) {
      if (k === "cat" || (k === "reed" && z > -18 && z < 6.4)) {
        k = "tuft";
      }
      if (k === "tuft") {
        y = ["#8fd05a", "#6fb83f", "#a8dc6a"][(Math.abs(Z * 7) | 0) % 3];
        J *= 0.6;
      } else if (k === "reed") {
        y = ["#7fc04a", "#5fa83c"][(Math.abs(Z * 7) | 0) % 2];
        J *= 0.42;
      }
    } else if (k !== "lily" && k !== "lilyf") {
      y = ["#c98aa0", "#e0a070", "#9a7ab8"][(Math.abs(Z * 7) | 0) % 3];
    }
    const v = k + ":" + Math.floor(Z / CHUNK_SIZE) + ":" + (z > 6 ? 2 : z > -6 ? 1 : z > -18 ? 0 : -1);
    if (!foliageChunks.has(v)) {
      foliageChunks.set(v, []);
    }
    foliageChunks.get(v).push([Z, $, z, f, J, y]);
  };

  const addGlow = (k, Z, z, f, J, y = 0.3) => glowPoints.push([k, Z, z, f, color(J), y, random()]);
  const sun = new DirectionalLight(world.currentMap ? "#fff3da" : "#ffc79a", world.currentMap ? 3.5 : 4.3);

  const skyLight = new HemisphereLight(
    world.currentMap ? "#d6e9ff" : "#dccbe4",
    world.currentMap ? "#7f8a5c" : "#6a4660",
    world.currentMap ? 2.3 : 2.9,
  );

  sun.castShadow = true;
  sun.shadow.mapSize.set(density < 0.6 ? 1536 : 2048, density < 0.6 ? 1024 : 2048);
  sun.shadow.bias = -4e-4;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 2.5;
  group.add(sun, sun.target, skyLight);
  const lightRight = vec3(0, 1, 0).cross(SUN_DIRECTION).normalize();
  const lightUp = SUN_DIRECTION.clone().cross(lightRight).normalize();
  const shadowCamera = sun.shadow.camera;
  const shadowBounds = [1e9, -1e9, 1e9, -1e9];

  for (const k of [-22, 22]) {
    for (const Z of [-15.5, 8.5]) {
      for (const z of [0, 2.5]) {
        const f = vec3(k * (Z < 0 ? 1 : 0.72), z, Z);
        const J = f.dot(lightRight);
        const y = f.dot(lightUp);
        shadowBounds[0] = Math.min(shadowBounds[0], J);
        shadowBounds[1] = Math.max(shadowBounds[1], J);
        shadowBounds[2] = Math.min(shadowBounds[2], y);
        shadowBounds[3] = Math.max(shadowBounds[3], y);
      }
    }
  }

  Object.assign(shadowCamera, {
    left: shadowBounds[0],
    right: shadowBounds[1],
    bottom: shadowBounds[2],
    top: shadowBounds[3],
    near: 1,
    far: 95,
  });

  shadowCamera.updateProjectionMatrix();
  const texelWidth = (shadowBounds[1] - shadowBounds[0]) / sun.shadow.mapSize.x;
  const texelHeight = (shadowBounds[3] - shadowBounds[2]) / sun.shadow.mapSize.y;

  const followSun = (k, Z) => {
    const z = vec3(k, 0, Z);
    const f = z.dot(lightRight);
    const J = z.dot(lightUp);
    z.addScaledVector(lightRight, Math.round(f / texelWidth) * texelWidth - f).addScaledVector(
      lightUp,
      Math.round(J / texelHeight) * texelHeight - J,
    );
    sun.target.position.copy(z);
    sun.position.copy(z).addScaledVector(SUN_DIRECTION, 48);
    sun.target.updateMatrixWorld();
  };

  followSun(0, 0);
  const wallZ = ARENA.WZ;

  Object.assign(map, {
    still,
    density,
    group,
    timeUniform,
    feetUniform,
    focusUniform,
    pixelUniform,
    noiseUniform,
    random,
    textures,
    staticChunks,
    foliageChunks,
    paths,
    obstacles,
    glowPoints,
    extraPoints,
    chunkOf,
    addStatic,
    addFoliage,
    addGlow,
    wallZ,
  });

  buildProps(map);
  buildGround(map);
  buildFoliage(map);
  const bushes = addBushes(map);
  const { litMaterial } = map;

  const addInstanced = (k, Z) => {
    const z = new InstancedMesh(k, litMaterial, Z.length);
    z.castShadow = z.receiveShadow = true;
    z.frustumCulled = false;
    group.add(z);
    return {
      m: z,
      list: Z,
    };
  };

  const hens = addInstanced(
    createHen(),
    world.currentMap
      ? []
      : [
          [-19, 10.2, 2.6],
          [-17.6, 10.8, 2.2],
          [9, 10.4, 3],
          [32, 9.8, 1.8],
          [-33, 10.2, 1.8],
          [-6, -26.5, 3],
          [22, -26, 3],
        ],
  );

  const frogs = addInstanced(
    createFrog(),
    world.currentMap
      ? []
      : [
          [-26, 7.05, 0.4],
          [4.5, 7.05, -0.3],
          [18, 7.1, 0.2],
          [-9, 7.1, 0],
          [36.6, 7, 0.3],
        ],
  );

  const tmpMatrix = new Matrix4();
  const tmpQuat = new Quaternion();
  const tmpEuler = new Euler();

  const animateAnimals = (k) => {
    hens.list.forEach(([Z, z, f], J) => {
      const y = k * 0.11 * (J % 2 ? 1 : -1) + J * 2;
      hens.m.setMatrixAt(
        J,
        tmpMatrix.compose(
          vec3(
            Z + Math.cos(y) * f,
            WATER_Y - 0.03 + Math.sin(k * 1.3 + J) * 0.015,
            z + Math.sin(y) * f * 0.28,
          ),
          tmpQuat.setFromEuler(
            tmpEuler.set(
              0,
              Math.atan2(-Math.cos(y) * 0.28 * (J % 2 ? 1 : -1), -Math.sin(y) * (J % 2 ? 1 : -1)),
              0,
            ),
          ),
          vec3(1.25, 1.25, 1.25),
        ),
      );
    });
    hens.m.instanceMatrix.needsUpdate = true;
    frogs.list.forEach(([Z, z, f], J) => {
      const y = (k + J * 5.3) / 7.5;
      const $ = Math.floor(y);
      const v = clamp((y - $) * 13);
      const V = (je) => (((je % 4) + 4) % 4 > 1.5 ? 1 : 0) * 0.7 + hash2(J, 4) * 0.4;
      const ue = V($ - 1);
      const re = V($);
      const Te = ue === re ? 0 : Math.sin(v * Math.PI) * 0.5;
      frogs.m.setMatrixAt(
        J,
        tmpMatrix.compose(
          vec3(Z + lerp(ue, re, v), Math.max(0, groundHeight(Z, z)) + Te, z),
          tmpQuat.setFromEuler(tmpEuler.set(0, f + (ue === re ? 0 : re > ue ? 1.4 : -1.4), 0)),
          vec3(1.3, 1.3, 1.3),
        ),
      );
    });
    frogs.m.instanceMatrix.needsUpdate = true;
  };

  animateAnimals(0);

  const feet = feetUniform.value.map(() => ({
    x: 0,
    z: 0,
    k: 0,
    on: false,
  }));

  return {
    update(
      k,
      Z = {
        x: 0,
        z: 0,
      },
      z = [],
      bush = -1,
    ) {
      followSun(Z.x, Z.z);
      focusUniform.value.set(Z.x, Z.z);

      if (still) {
        return;
      }

      timeUniform.value += k;
      bushes.update(k, bush);
      animateAnimals(timeUniform.value);
      const f = [];

      for (const y of z) {
        if (
          Math.abs(y.x - Z.x) < 21 &&
          y.z - Z.z > -16 &&
          y.z - Z.z < 9 &&
          (y.z < -4 || y.z > 3.6 || Math.abs(y.x) > 34)
        ) {
          f.push(y);
        }
      }

      const J = new Set();

      for (const y of feet) {
        y.on = false;
        if (y.k < 0.01) {
          continue;
        }
        let $ = null;
        let v = 1.4;
        for (const V of f) {
          if (!J.has(V)) {
            const ue = Math.hypot(V.x - y.x, V.z - y.z);
            if (ue < v) {
              v = ue;
              $ = V;
            }
          }
        }
        if ($) {
          J.add($);
          y.x = $.x;
          y.z = $.z;
          y.on = true;
        }
      }

      for (const y of f) {
        if (!J.has(y)) {
          const $ = feet.find((v) => !v.on && v.k < 0.01);
          if (!$) {
            break;
          }
          $.x = y.x;
          $.z = y.z;
          $.k = 0.011;
          $.on = true;
        }
      }

      feet.forEach((y, $) => {
        y.k = clamp(y.k + (y.on ? k * 5 : -k * 2.2));
        feetUniform.value[$].set(y.x, y.z, y.k, 0);
      });
    },
    dispose() {
      scene.remove(group);
      const k = new Set();
      group.traverse((Z) => {
        for (const z of [Z.geometry, Z.material]) {
          if (z && !k.has(z)) {
            k.add(z);
            z.dispose();
          }
        }
        if (Z.isInstancedMesh) {
          Z.dispose();
        }
      });
      textures.forEach((Z) => Z.dispose());
      sun.shadow.map?.dispose();
      if (scene.fog) {
        scene.fog = null;
      }
      scene.background = null;
    },
  };
}
