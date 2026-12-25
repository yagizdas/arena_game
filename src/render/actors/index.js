import {
  Color,
  DoubleSide,
  Euler,
  FrontSide,
  Frustum,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshDepthMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  RGBADepthPacking,
  RingGeometry,
  Sphere,
  Vector3,
} from "three";
import { playVoice } from "../../audio/voices.js";
import { hash1 } from "../../core/math.js";
import { TEAM_COLORS } from "../../data/colors.js";
import { installAnimation } from "./animate.js";
import { disposeRig, loadRigs } from "./champion-rig.js";
import { CLIPS, EMOTES } from "./clips.js";
import { createCreatures } from "./creatures.js";
import { createGuards } from "./guards.js";
import { createDeathProps } from "./death-props.js";
import { installDeath } from "./death.js";
import { installDrawing } from "./draw.js";
import { RING_FRAGMENT, SMEAR_FRAGMENT, createRingLayer } from "./ground-rings.js";
import {
  BODY_SCALE,
  FIGURE_PAINT_GLSL,
  FIGURE_RIG_GLSL,
  FIGURE_RIM_GLSL,
  FIGURE_VERTEX_GLSL,
  createFigureInstances,
} from "./minion-material.js";
import { REST_POSE, sampleClip } from "./pose.js";
import { installUpdate } from "./update.js";
import { loadMinionFigure } from "../minion/figure.js";

export async function createActors(
  scene,
  figures,
  { still = false, aniso: anisotropy = 4, champs = [], light = false } = {},
) {
  const cast = {};
  const [figure] = await Promise.all([loadMinionFigure(figures.guy, anisotropy), loadRigs()]);
  const figureCopy = figure;
  const glslVec3 = (f, J, y) => `vec3(${f.toFixed(3)},${J.toFixed(3)},${y.toFixed(3)})`;
  const glslFloat = (f) => f.toFixed(3);

  const FIGURES = {
    kaan: {
      fig: figureCopy,
      piv: [
        [-282 / 400, 1185 / 400],
        [288 / 400, 1185 / 400],
      ],
      elb: [-0.9, 0.86],
      hand: [
        [-0.93, 1.52],
        [0.95, 1.52],
      ],
      def: {
        LEGA: "-.35",
        LEGB: ".48",
        LEGM: ".06",
        HEDX: "-.06",
        HEM: "1.085",
        WST: glslVec3(1.712, 0.038, 0.115),
      },
    },
    guy: {
      fig: figure,
      piv: [
        [-242 / 400, 1220 / 400],
        [268 / 400, 1220 / 400],
      ],
      elb: [-0.85, 0.86],
      hand: [
        [-0.86, 1.6],
        [0.9, 1.6],
      ],
      def: {
        LEGA: "-.32",
        LEGB: ".46",
        LEGM: ".06",
        HEDX: "0.",
        HEM: "1.095",
        WST: glslVec3(1.703, 0.068, 0.115),
      },
    },
  };

  const figureMaterial = (f, J) => (y, $) => {
    const v = y.startsWith("arm");
    const V = y === "armR" ? 1 : 0;

    const ue = {
      ...f.def,
      ELB: glslFloat(f.elb[V]),
      ...(v
        ? {
            ARM: 1,
          }
        : {}),
      ...(J
        ? {
            COST: 1,
          }
        : {}),
      ...($ === "ghost"
        ? {
            GHOST: 1,
          }
        : {}),
      FIGHTER: 1,
    };

    const re =
      $ === "depth"
        ? new MeshDepthMaterial({
            depthPacking: RGBADepthPacking,
          })
        : $ === "pre"
          ? new MeshBasicMaterial({
              colorWrite: false,
            })
          : new MeshStandardMaterial({
              roughness: J ? 0.72 : 0.58,
              vertexColors: !!J,
              side: J ? DoubleSide : FrontSide,
              transparent: $ === "ghost",
            });

    re.defines = {
      ...re.defines,
      ...ue,
    };

    re.onBeforeCompile = (Te) => {
      if ($ === "depth" || $ === "pre") {
        Te.vertexShader = Te.vertexShader
          .replace(
            "#include <common>",
            `#include <common>
` + FIGURE_VERTEX_GLSL.replace(/varying vec3 vO;varying vec3 vON;|varying vec4 vTnt;varying vec4 vFx;/g, ""),
          )
          .replace("#include <begin_vertex>", FIGURE_RIG_GLSL + "vec3 transformed=rp;");
        return;
      }
      const je = {
        common: FIGURE_VERTEX_GLSL,
        normal: FIGURE_RIG_GLSL + "objectNormal=rn;vTnt=iTnt;vFx=iFx;",
        body: `
transformed=rp;`,
        paint: FIGURE_PAINT_GLSL,
      };
      if (J) {
        Te.vertexShader = Te.vertexShader
          .replace("#include <common>", "#include <common>" + FIGURE_VERTEX_GLSL)
          .replace(
            "#include <beginnormal_vertex>",
            `#include <beginnormal_vertex>
` + je.normal,
          )
          .replace("#include <begin_vertex>", "#include <begin_vertex>" + je.body);
      } else {
        f.fig.skin(Te, je);
      }
      Te.fragmentShader = Te.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
varying vec4 vTnt;varying vec4 vFx;`,
        )
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>" + FIGURE_RIM_GLSL)
        .replace(
          "#include <opaque_fragment>",
          $ === "ghost"
            ? `diffuseColor.a=vFx.x;
#include <opaque_fragment>`
            : "#include <opaque_fragment>",
        );
    };

    re.customProgramCacheKey = () => `kaanrig ${$} ${J ? "c" : ""}`;
    return re;
  };

  const figureParts = (f, J) => ({
    trunk: f.geo("trunk" + J),
    armL: f.geo("armL" + J),
    armR: f.geo("armR" + J),
  });

  const minionParts = figureParts(figure, "S");

  const instances = {
    m: createFigureInstances(scene, minionParts, figureMaterial(FIGURES.guy), 110),
  };

  let disposed = false;
  const creatures = createCreatures(scene);
  const guards = createGuards(scene);
  const activeRigs = new Set();
  cast.frameNumber = 0;
  const deathGeometries = createDeathProps();

  const litMaterial = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
  });

  const glowMaterial = new MeshBasicMaterial({
    vertexColors: true,
  });

  const deathProps = {};

  for (const [f, J] of Object.entries(deathGeometries)) {
    const y = new InstancedMesh(
      J,
      f === "halo" || f === "star" || f === "zed" ? glowMaterial : litMaterial,
      40,
    );
    y.frustumCulled = false;
    y.count = 0;
    y.castShadow = f !== "star" && f !== "zed" && f !== "halo";
    scene.add(y);
    deathProps[f] = y;
  }

  const addDeathProp = (f, J) => {
    const y = deathProps[f];
    if (y.count < 40) {
      y.setMatrixAt(y.count++, J);
    }
  };

  const groundRings = createRingLayer(
    scene,
    new PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    RING_FRAGMENT,
    80,
    1,
  );

  const smears = createRingLayer(
    scene,
    new RingGeometry(0.5, 1, 40, 1, -0.35, Math.PI + 0.7).rotateX(-Math.PI / 2).rotateY(Math.PI),
    SMEAR_FRAGMENT,
    24,
    4,
  );

  cast.viewCamera = null;
  const frustum = new Frustum();
  const viewProjection = new Matrix4();
  const cullSphere = new Sphere();

  groundRings.m.onBeforeRender = (f, J, y) => {
    if (y.isPerspectiveCamera) {
      cast.viewCamera = y;
    }
  };

  groundRings.m.visible = true;
  cast.frameDelta = 0.016;
  const actors = new Map();
  const corpses = [];
  const diedAt = new Map();
  const recentHits = [];
  const lastHits = new Map();
  const clipBag = [];
  cast.clock = 0;
  cast.lastDeathClip = -1;
  cast.ct = 0;
  cast.shake = 0;
  const tmpVec = new Vector3();
  const tmpQuat = new Quaternion();
  const tmpEuler = new Euler(0, 0, 0, "YXZ");
  const tmpScale = new Vector3();
  const bodyMatrix = new Matrix4();
  const tmpMatrix = new Matrix4();
  const tmpMatrix2 = new Matrix4();
  const headMatrix = new Matrix4();

  const partMatrices = {
    trunk: bodyMatrix,
    armL: new Matrix4(),
    armR: new Matrix4(),
  };

  const tmpMatrix3 = new Matrix4();
  const teamColors = TEAM_COLORS.map((f) => new Color(f));
  const goldColor = new Color("#e0a020");

  const createActor = (f, J) => {
    const $ = (BODY_SCALE[f.kind] || 0.5) * (f.kind === "m" && f.big ? 1.45 : 1);
    const v = hash1(f.id * 7.3 + (f.slot || 0));

    const V = {
      id: f.id,
      kind: f.kind,
      team: f.team,
      champ: f.champ,
      me: !!f.me,
      s: $,
      x: f.x,
      z: f.z,
      y: f.y || 0,
      px: f.x,
      pz: f.z,
      yaw: f.yaw || 0,
      P: Float32Array.from(REST_POSE),
      G: Float32Array.from(REST_POSE),
      sp: 0,
      w: 0,
      ph: v,
      seed: v,
      t: v * 9,
      clip: null,
      ct: 0,
      cm: false,
      low: false,
      n: 0,
      aseq: f.aseq,
      cseq: f.cseq,
      flash: 0,
      gold: 0,
      cold: 0,
      alpha: 1,
      tint: teamColors[f.team] || teamColors[2],
      shorts: f.kind === "b" || f.kind === "j" ? 0 : 1,
      b: 0,
      bv: 0,
      fp: 0,
      fr: 0,
      fv: 0,
      air: 0,
      stun: 0,
      rec: 0,
      hy: 0,
      hp: 0,
      next: 2 + v * 5,
      seen: cast.clock,
      flags: 0,
      turn: 0,
      ring: 0,
      hpv: f.hp,
      max: f.max,
      limbo: 0,
      lean: 0,
      away: 0,
    };

    if (f.kind === "b") {
      V.shorts = 1;
      V.tint = goldColor;
    }

    if (J) {
      playClip(V, J, v > 0.5);
    }

    return V;
  };

  const playClip = (f, J, y = false, $ = false) => {
    const v = CLIPS[J];
    if (v) {
      f.clip = v;
      f.name = J;
      f.ct = 0;
      f.cm = y;
      f.low = $;
    }
  };

  const bounce = (f, J) => {
    f.bv += J;
  };

  Object.assign(cast, {
    scene,
    still,
    FIGURES,
    instances,
    creatures,
    guards,
    activeRigs,
    deathProps,
    addDeathProp,
    groundRings,
    smears,
    frustum,
    viewProjection,
    cullSphere,
    actors,
    corpses,
    diedAt,
    recentHits,
    lastHits,
    clipBag,
    tmpVec,
    tmpQuat,
    tmpEuler,
    tmpScale,
    bodyMatrix,
    tmpMatrix,
    tmpMatrix2,
    headMatrix,
    partMatrices,
    tmpMatrix3,
    createActor,
    playClip,
    bounce,
  });

  installAnimation(cast);
  installDeath(cast);
  installDrawing(cast);
  installUpdate(cast);
  const { update, handleEvent } = cast;
  const justBorn = new Map();
  const updateActors = update;

  Object.assign(cast, {
    justBorn,
  });

  return {
    update: (f, J) => {
      for (const y of J) {
        const $ = actors.get(y.id);
        if ($) {
          $.slot = y.slot;
          if ($.wantT && cast.clock > $.wantT) {
            $.wantT = 0;
            if (!$.clip && !(y.flags & 51)) {
              playClip(
                $,
                EMOTES[Math.floor(hash1(cast.clock) * EMOTES.length)],
                hash1(cast.clock + 1) > 0.5,
                true,
              );
            }
          }
        }
      }
      updateActors(f, J);
      for (const [y] of justBorn) {
        const $ = actors.get(y);
        if ($) {
          playClip($, "born");
          $.ring = 0;
          justBorn.delete(y);
          sampleClip($.clip, 0, $.P, false);
          playVoice(scene, "spawn", $.x, 0, $.z, 1);
        }
      }
    },
    event: handleEvent,
    get shake() {
      return cast.shake;
    },
    setCamera(f) {
      cast.viewCamera = f;
    },
    height: (f) => {
      if (f.kind === "b") {
        return 5.4;
      }
      if (f.kind === "j") {
        return 3.7;
      }
      if (f.kind === "s") {
        return f.big ? 2.5 : 1.6;
      }
      const J = (BODY_SCALE[f.kind] || 0.5) * (f.kind === "m" && f.big ? 1.45 : 1);
      return (
        (f.kind === "c" && f.champ
          ? f.flags & 16384
            ? f.champ === "mehmet"
              ? 6.4
              : f.champ === "ozan"
                ? 5.5
                : 4.4
            : 4.3
          : f.kind === "b"
            ? 4.5
            : 4) *
          J +
        0.22
      );
    },
    play(f, J, y) {
      const $ = actors.get(f);
      if ($) {
        playClip($, J, y);
      }
    },
    moves: Object.keys(CLIPS),
    corpses: () => corpses.length,
    dispose() {
      if (!disposed) {
        disposed = true;
        for (const f in instances) {
          instances[f].dispose();
        }
        creatures.dispose();
        guards.dispose();
        for (const f of activeRigs) {
          disposeRig(f);
        }
        activeRigs.clear();
        groundRings.dispose();
        smears.dispose();
        for (const f in deathProps) {
          scene.remove(deathProps[f]);
          deathProps[f].geometry.dispose();
          deathProps[f].dispose();
        }
        litMaterial.dispose();
        glowMaterial.dispose();
        for (const f of [figureCopy, figure]) {
          for (const J of f.tex) {
            J.dispose();
          }
          f.mesh.geometry.dispose();
          f.mat.dispose();
          f.dep.dispose();
        }
        actors.clear();
        corpses.length = 0;
      }
    },
  };
}
