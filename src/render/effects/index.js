import {
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { createSoundEffects } from "../../audio/sfx.js";
import { soundVoices } from "../../audio/voices.js";
import { HALF_PI, TAU, clamp } from "../../core/math.js";
import { CHAMPIONS } from "../../data/champions/index.js";
import { installEvents } from "./events.js";
import { createInstancedLayer } from "./instanced-quads.js";
import { installPanels } from "./panels.js";
import { installParticles } from "./particles.js";
import { DOME_FRAGMENT, GROUND_FRAGMENT, PILLAR_FRAGMENT } from "./shaders.js";
import { installShots } from "./shots.js";
import { installUnitTracking } from "./units.js";
import { installUpdate } from "./update.js";
import { installWords } from "./words.js";
import { installZones } from "./zones.js";

export function createEffects(scene, { still = false, looks = {}, camera = null, me: me2 = null } = {}) {
  const fx = {};

  const timeUniform = {
    value: 0,
  };

  const styles = {
    shots: {},
    zones: {},
    fx: {},
    ...looks,
  };

  const listener = [0, 0];

  const context = {
    me: me2,
    camera: camera,
  };

  fx.now = 0;
  fx.shake = 0;
  fx.l = 0;
  const tmpVec = new Vector3();
  const tmpVec2 = new Vector3();
  const tmpQuat = new Quaternion();
  const tmpQuat2 = new Quaternion();
  const tmpEuler = new Euler(0, 0, 0, "YXZ");
  const tmpScale = new Vector3();
  const tmpMatrix = new Matrix4();
  const UP = new Vector3(0, 1, 0);
  const tmpColor = new Color();
  const tmpA = new Float32Array(4);
  const tmpP = new Float32Array(4);
  const tmpC = new Float32Array(4);
  const tmpB = new Float32Array(4);

  const set4 = (I, K, Y, T, q) => {
    I[0] = K;
    I[1] = Y;
    I[2] = T;
    I[3] = q;
    return I;
  };

  const setColor4 = (I, K, Y) => set4(I, K.r, K.g, K.b, Y);

  const flatMatrix = (I, K, Y, T = 0, q = 0.06, we = Y) =>
    tmpMatrix.compose(tmpVec.set(I, q, K), tmpQuat.setFromAxisAngle(UP, T), tmpScale.set(Y, 1, we));

  const standingMatrix = (I, K, Y, T) =>
    tmpMatrix.compose(tmpVec.set(I, 0, K), tmpQuat.identity(), tmpScale.set(Y, T, Y));

  const sound = createSoundEffects(() => listener);
  const playAt = (I, K, Y, T = 1) => sound.at(I, K, Y, T);
  const nearness = (I, K) => clamp(1.2 - Math.hypot(I - listener[0], K - listener[1]) / 14);
  const abilityShape = (I, K) => CHAMPIONS[I]?.[K]?.i;

  const TRANSPARENT = {
    transparent: true,
    depthWrite: false,
  };

  const groundLayer = createInstancedLayer(
    scene,
    new PlaneGeometry(2, 2).rotateX(-HALF_PI),
    new ShaderMaterial({
      ...TRANSPARENT,
      uniforms: {
        time: timeUniform,
      },
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      fragmentShader: GROUND_FRAGMENT,
      vertexShader:
        "attribute vec4 iA,iB,iC,iT;varying vec2 q;varying vec4 a;varying vec4 b;varying vec4 c;varying vec4 t;void main(){q=position.xz;a=iA;b=iB;c=iC;t=iT;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
    }),
    180,
    1.5,
    ["iA", "iB", "iC", "iT"],
  );

  const pillarLayer = createInstancedLayer(
    scene,
    new CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, 0.5, 0),
    new ShaderMaterial({
      ...TRANSPARENT,
      uniforms: {
        time: timeUniform,
      },
      side: DoubleSide,
      fragmentShader: PILLAR_FRAGMENT,
      vertexShader:
        "attribute vec4 iA,iC;varying vec2 u;varying vec4 a;varying vec4 c;varying float rim;void main(){u=uv;a=iA;c=iC;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelViewMatrix)*vec3(position.x,0.,position.z));rim=pow(abs(dot(n,normalize(p.xyz))),1.5);gl_Position=projectionMatrix*p;}",
    }),
    24,
    4,
    ["iA", "iC"],
  );

  const domeLayer = createInstancedLayer(
    scene,
    new SphereGeometry(1, 24, 16),
    new ShaderMaterial({
      ...TRANSPARENT,
      uniforms: {
        time: timeUniform,
      },
      fragmentShader: DOME_FRAGMENT,
      vertexShader:
        "attribute vec4 iC;varying vec4 c;varying vec3 n;varying vec3 p;varying vec3 e;void main(){c=iC;p=position;vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);n=mat3(modelViewMatrix)*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}",
    }),
    24,
    4,
    ["iC"],
  );

  Object.assign(fx, {
    scene,
    still,
    timeUniform,
    styles,
    listener,
    context,
    tmpVec,
    tmpVec2,
    tmpQuat,
    tmpQuat2,
    tmpEuler,
    tmpScale,
    tmpMatrix,
    tmpColor,
    tmpA,
    tmpP,
    tmpC,
    tmpB,
    set4,
    setColor4,
    flatMatrix,
    standingMatrix,
    sound,
    playAt,
    nearness,
    abilityShape,
    TRANSPARENT,
    groundLayer,
    pillarLayer,
    domeLayer,
  });

  installParticles(fx);
  installWords(fx);
  installPanels(fx);
  installShots(fx);
  installZones(fx);
  installUnitTracking(fx);
  installUpdate(fx);
  installEvents(fx);

  const {
    particleLayer,
    emitParticle,
    DUST_COLOR,
    SHADOW_COLOR,
    jitter,
    dustPuff,
    groundMarks,
    addShockRing,
    addScorch,
    addPillar,
    wordTextures,
    scribbleTexture,
    wordSprites,
    shout,
    scribble,
    digitTexture,
    numberLayer,
    litMaterial,
    glowMaterial,
    modelPools,
    trails,
    trailMesh,
    zoneStates,
    update,
    handleEvents,
    playEffect,
    SOUND_COOLDOWNS,
  } = fx;

  soundVoices.set(scene, (I, K, Y, T, q, we) => {
    if (I === "word") {
      shout(we, K, Y + 0.9, T, 0.7 + q * 0.55, 0.25);
      return;
    }

    playAt(I, K, T, (SOUND_COOLDOWNS[I] ?? 1) * Math.min(1.5, 0.35 + q * 0.65));
    const Ge = nearness(K, T);

    if (I === "boom" || I === "stomp") {
      dustPuff(K, T, Math.min(2.2, 0.7 + q));
      addShockRing(K, T, 1.4 + q * 1.5, "#ffe2ad");
      fx.shake = Math.max(fx.shake, Math.min(0.6, q * 0.16) * Ge);
      if (q > 1) {
        addScorch(K, T, 1 + q, SHADOW_COLOR, 1.6);
      }
    } else if (I === "plunge") {
      dustPuff(K, T, 1.6, "#6b4a26");
      addShockRing(K, T, 2.2, "#ffe2ad");
      fx.shake = Math.max(fx.shake, 0.18 * Ge);
      for (let ne = 0; ne < 12; ne++) {
        const Ie = Math.random() * TAU;
        const Se = 1.5 + Math.random() * 2;
        emitParticle(
          4,
          K,
          0.2,
          T,
          Math.cos(Ie) * Se,
          4 + Math.random() * 3,
          Math.sin(Ie) * Se,
          0.08 + Math.random() * 0.08,
          0.7,
          "#8a6a3c",
          {
            gr: 12,
          },
        );
      }
    } else if (I === "thud" || I === "plank" || I === "land") {
      dustPuff(K, T, 0.3 + q * 0.7);
      if (q > 0.8) {
        addShockRing(K, T, 1.5, "#ffe2ad", 0.35);
      }
    } else if (I === "pat" || I === "spawn") {
      dustPuff(K, T, 0.2 + q * 0.4);
    } else if (I === "step") {
      if (!still) {
        emitParticle(0, K, 0.06, T, 0, 0.35, 0, 0.12, 0.35, DUST_COLOR, {
          a: 0.35,
          grow: 2,
        });
      }
    } else if (I === "sink") {
      for (let ne = 0; ne < 4 + q * 4; ne++) {
        emitParticle(
          4,
          K + jitter() * 1.6 * q,
          0.05,
          T + jitter() * q,
          0,
          0.7 + Math.random(),
          0,
          0.06 + Math.random() * 0.09,
          0.8 + Math.random() * 0.5,
          "#c9a878",
          {
            a: 0.8,
            drag: 0.4,
          },
        );
      }
      addScorch(K, T, 1.3 * Math.min(2, q + 0.4), SHADOW_COLOR, 2);
    } else if (I === "launch") {
      scribble(K, 1.6, T, 2.4);
      dustPuff(K, T, 1.1);
    } else if (I === "pfft") {
      for (let ne = 0; ne < 6; ne++) {
        emitParticle(0, K, 1.6, T, jitter() * 3, Math.random() * 2, jitter() * 3, 0.2, 0.5, "#fff4dc", {
          a: 0.6,
          grow: 2,
        });
      }
    } else if (I === "angel") {
      addPillar(K, T, 0.7, 6, "#fff0c0", 2.2, 0.8);
    } else if (I === "slap") {
      scribble(K, Y + 1, T, 1.2);
      if (q > 1.5) {
        fx.shake = Math.max(fx.shake, 0.5);
      }
    }
  });

  return {
    update: update,
    event: handleEvents,
    sound: sound,
    happen: playEffect,
    get shake() {
      return fx.shake;
    },
    set me(I) {
      context.me = I;
    },
    set camera(I) {
      context.camera = I;
    },
    set team(I) {
      fx.l = I;
    },
    count: () => ({
      dots: fx.liveParticles,
      marks: groundMarks.length,
      shots: trails.size,
      zones: zoneStates.size,
    }),
    dispose() {
      soundVoices.delete(scene);
      groundLayer.dispose();
      pillarLayer.dispose();
      domeLayer.dispose();
      for (const I of [particleLayer.m, numberLayer.m, trailMesh]) {
        scene.remove(I);
        I.geometry.dispose();
        I.material.dispose();
      }
      for (const I of modelPools.values()) {
        scene.remove(I.m);
        I.m.geometry.dispose();
        I.m.dispose();
      }
      modelPools.clear();
      fx.disposePanels();
      for (const I of wordSprites) {
        scene.remove(I.s);
        I.s.material.dispose();
      }
      for (const I of wordTextures.values()) {
        I.dispose();
      }
      scribbleTexture.dispose();
      digitTexture.dispose();
      litMaterial.dispose();
      glowMaterial.dispose();
      trails.clear();
      zoneStates.clear();
    },
  };
}
