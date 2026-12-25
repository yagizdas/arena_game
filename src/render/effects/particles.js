import {
  AddEquation,
  CustomBlending,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  ShaderMaterial,
} from "three";
import { TAU } from "../../core/math.js";
import { cachedColor } from "./math.js";
import { PARTICLE_FRAGMENT } from "./shaders.js";

export function installParticles(fx) {
  const { scene, TRANSPARENT } = fx;

  const createSpriteLayer = (I, K, Y, T, q) => {
    const we = new InstancedBufferGeometry();
    const Ge = new PlaneGeometry(1, 1);
    we.setIndex(Ge.index);
    we.setAttribute("position", Ge.attributes.position);
    const ne = ["iP", "iC", "iM"].map((Se) => {
      const ke = new InstancedBufferAttribute(new Float32Array(I * 4), 4).setUsage(DynamicDrawUsage);
      we.setAttribute(Se, ke);
      return ke;
    });
    we.instanceCount = 0;
    const Ie = new Mesh(
      we,
      new ShaderMaterial({
        ...TRANSPARENT,
        vertexShader: K,
        fragmentShader: Y,
        ...q,
      }),
    );
    Ie.frustumCulled = false;
    Ie.renderOrder = T;
    scene.add(Ie);
    return {
      m: Ie,
      at: ne,
      flush(Se) {
        we.instanceCount = Se;
        Ie.visible = Se > 0;
        if (Se) {
          for (const ke of ne) {
            ke.clearUpdateRanges();
            ke.addUpdateRange(0, Se * 4);
            ke.needsUpdate = true;
          }
        }
      },
    };
  };

  const MAX_PARTICLES = 900;

  const particleLayer = createSpriteLayer(
    MAX_PARTICLES,
    "attribute vec4 iP,iC,iM;varying vec4 c;varying vec4 m;varying vec2 q;void main(){c=iC;m=iM;q=position.xy*2.;float s=sin(iM.y),k=cos(iM.y);vec4 p=modelViewMatrix*vec4(iP.xyz,1.);p.xy+=mat2(k,s,-s,k)*(position.xy*2.*iP.w*vec2(1.+iM.z,1.));gl_Position=projectionMatrix*p;}",
    PARTICLE_FRAGMENT,
    5,
    {
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      blendEquation: AddEquation,
    },
  );

  const particles = Array.from(
    {
      length: MAX_PARTICLES,
    },
    () => ({
      t: 1,
      d: 1,
    }),
  );

  let nextParticle = 0;
  fx.liveParticles = 0;

  const emitParticle = (I, K, Y, T, q, we, Ge, ne, Ie, Se, ke) => {
    const ce = particles[nextParticle++ % MAX_PARTICLES];
    const pe = cachedColor(Se);
    Object.assign(
      ce,
      {
        k: I,
        x: K,
        y: Y,
        z: T,
        vx: q,
        vy: we,
        vz: Ge,
        s: ne,
        d: Ie,
        t: 0,
        r: Math.random() * TAU,
        vr: (Math.random() - 0.5) * 6,
        gr: 0,
        drag: 2,
        grow: 1,
        a: 1,
        st: 0,
        seed: Math.random(),
        cr: pe.r,
        cg: pe.g,
        cb: pe.b,
      },
      ke,
    );
    return ce;
  };

  const DUST_COLOR = "#b98d5e";
  const SHADOW_COLOR = cachedColor("#2a1608");
  const jitter = () => Math.random() - 0.5;

  const dustPuff = (I, K, Y = 1, T = DUST_COLOR) => {
    const q = Math.min(14, 4 + Math.floor(Y * 6));
    for (let we = 0; we < q; we++) {
      const Ge = (we / q) * TAU + Math.random() * 0.6;
      const ne = (1.2 + Math.random() * 1.8) * (0.6 + Y * 0.6);
      emitParticle(
        0,
        I + Math.cos(Ge) * 0.25 * Y,
        0.12,
        K + Math.sin(Ge) * 0.25 * Y,
        Math.cos(Ge) * ne,
        0.5 + Math.random() * 1.1,
        Math.sin(Ge) * ne,
        (0.16 + Math.random() * 0.16) * (0.7 + Y * 0.5),
        0.45 + Math.random() * 0.4,
        T,
        {
          drag: 4,
          grow: 2.2,
          a: 0.62,
        },
      );
    }
    if (Y > 0.8) {
      for (let we = 0; we < 4 * Y; we++) {
        const Ge = Math.random() * TAU;
        const ne = 1 + Math.random() * 3;
        emitParticle(
          3,
          I,
          0.1,
          K,
          Math.cos(Ge) * ne,
          2.5 + Math.random() * 2.5,
          Math.sin(Ge) * ne,
          0.07 + Math.random() * 0.06,
          0.6 + Math.random() * 0.4,
          Math.random() > 0.5 ? "#c99a4a" : "#6e4a20",
          {
            gr: 9,
            drag: 1,
            st: 0.8,
          },
        );
      }
    }
  };

  const sparks = (I, K, Y, T, q, we, Ge = 3, ne = 0.1, Ie = 0.4, Se) => {
    for (let ke = 0; ke < q; ke++) {
      const ce = Math.random() * TAU;
      const pe = Math.random() * 2 - 0.7;
      const at = Ge * (0.45 + Math.random() * 0.7);
      emitParticle(
        I,
        K,
        Y,
        T,
        Math.cos(ce) * at,
        pe * at * 0.8 + Ge * 0.3,
        Math.sin(ce) * at,
        ne * (0.7 + Math.random() * 0.7),
        Ie * (0.7 + Math.random() * 0.6),
        we,
        Se,
      );
    }
  };

  const groundMarks = [];
  const pillars = [];

  const addGroundMark = (I) => {
    if (groundMarks.length > 90) {
      groundMarks.shift();
    }
    groundMarks.push({
      t: 0,
      d: 0.5,
      yaw: 0,
      half: 0,
      seed: Math.random() * 9,
      dir: 1,
      a: 1,
      ...I,
    });
  };

  const addShockRing = (I, K, Y, T, q = 0.5) =>
    addGroundMark({
      kind: 2,
      x: I,
      z: K,
      r: Y,
      c: cachedColor(T),
      d: q,
    });

  const addScorch = (I, K, Y, T, q) =>
    addGroundMark({
      kind: 4,
      x: I,
      z: K,
      r: Y,
      c: T,
      d: q,
    });

  const addPillar = (I, K, Y, T, q, we, Ge = 1) => {
    if (pillars.length < 20) {
      pillars.push({
        x: I,
        z: K,
        r: Y,
        h: T,
        c: cachedColor(q),
        d: we,
        a: Ge,
        t: 0,
      });
    }
  };

  Object.assign(fx, {
    createSpriteLayer,
    particleLayer,
    particles,
    emitParticle,
    DUST_COLOR,
    SHADOW_COLOR,
    jitter,
    dustPuff,
    sparks,
    groundMarks,
    pillars,
    addGroundMark,
    addShockRing,
    addScorch,
    addPillar,
  });
}
