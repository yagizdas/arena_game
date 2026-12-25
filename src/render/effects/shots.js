import { SHOT_SOUNDS } from "../../audio/recipes.js";
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
} from "three";
import { clamp, smoothstep } from "../../core/math.js";
import { TEAM_COLORS } from "../../data/colors.js";
import { ATTACK_SHAPES } from "./attack-shapes.js";
import { cachedColor } from "./math.js";
import { CREAM, WHITE } from "./palette.js";
import { PROJECTILE_MODELS } from "./projectiles.js";

export function installShots(fx) {
  const {
    scene,
    still,
    styles,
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
    playAt,
    TRANSPARENT,
    groundLayer,
    emitParticle,
    DUST_COLOR,
    jitter,
    sparks,
    addShockRing,
    scribble,
  } = fx;

  const litMaterial = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
  });

  const glowMaterial = new MeshBasicMaterial({
    vertexColors: true,
    toneMapped: false,
  });

  litMaterial.onBeforeCompile = (I) => {
    I.fragmentShader = I.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "totalEmissiveRadiance+=diffuseColor.rgb*.34;",
    );
  };

  const modelPools = new Map();

  const modelPool = (I, K, Y = 48) => {
    let T = modelPools.get(I);
    if (!T) {
      const q = K();
      const [we, Ge = "still", ne = 0] = Array.isArray(q) ? q : [q];
      const Ie = new InstancedMesh(we, ne ? glowMaterial : litMaterial, Y);
      Ie.frustumCulled = false;
      Ie.castShadow = !ne;
      Ie.count = 0;
      for (let Se = 0; Se < Y; Se++) {
        Ie.setColorAt(Se, tmpColor.set(WHITE));
      }
      scene.add(Ie);
      T = {
        m: Ie,
        move: Ge,
        cap: Y,
      };
      modelPools.set(I, T);
    }
    return T;
  };

  const placeModel = (I, K) => {
    I.m.setMatrixAt(I.m.count, tmpMatrix);
    I.m.setColorAt(I.m.count++, K);
  };

  const trails = new Map();
  const TRAIL_POINTS = 9;
  const MAX_TRAILS = 64;
  const trailPositions = new Float32Array(MAX_TRAILS * TRAIL_POINTS * 6);
  const trailColors = new Float32Array(MAX_TRAILS * TRAIL_POINTS * 8);
  const trailIndex = [];

  for (let I = 0; I < MAX_TRAILS; I++) {
    for (let K = 0; K < TRAIL_POINTS - 1; K++) {
      const Y = (I * TRAIL_POINTS + K) * 2;
      trailIndex.push(Y, Y + 1, Y + 2, Y + 1, Y + 3, Y + 2);
    }
  }

  const trailGeometry = new BufferGeometry();
  trailGeometry.setAttribute("position", new BufferAttribute(trailPositions, 3).setUsage(DynamicDrawUsage));
  trailGeometry.setAttribute("color", new BufferAttribute(trailColors, 4).setUsage(DynamicDrawUsage));
  trailGeometry.setIndex(trailIndex);

  const trailMesh = new Mesh(
    trailGeometry,
    new MeshBasicMaterial({
      ...TRANSPARENT,
      vertexColors: true,
      side: DoubleSide,
      toneMapped: false,
    }),
  );

  trailMesh.frustumCulled = false;
  trailMesh.renderOrder = 4;
  scene.add(trailMesh);

  function writeTrail(I, K, Y, T, q, we, Ge, ne) {
    const Ie = I.tr.length / 3;
    const Se = Ge * TRAIL_POINTS * 2;
    const ke = Y * (T === "point" ? 0.32 : 0.5);
    const ce = q.r * 0.7 + we.r * 0.3;
    const pe = q.g * 0.7 + we.g * 0.3;
    const at = q.b * 0.7 + we.b * 0.3;
    for (let Ct = 0; Ct < TRAIL_POINTS; Ct++) {
      const be = Math.min(Ct, Ie - 1) * 3;
      const yt = Math.min(Ct + 1, Ie - 1) * 3;
      const AA = Math.max(0, Math.min(Ct, Ie - 1) - 1) * 3;
      const nt = 1 - Ct / (TRAIL_POINTS - 1);
      let hA = I.tr[AA] - I.tr[yt];
      let Ht = I.tr[AA + 2] - I.tr[yt + 2];
      const UA = Math.hypot(hA, Ht) || 1;
      hA *= (ke * nt) / UA;
      Ht *= (ke * nt) / UA;
      const vt = (Se + Ct * 2) * 3;
      const Ri = (Se + Ct * 2) * 4;
      trailPositions[vt] = I.tr[be] - Ht;
      trailPositions[vt + 3] = I.tr[be] + Ht;
      trailPositions[vt + 1] = trailPositions[vt + 4] = I.tr[be + 1];
      trailPositions[vt + 2] = I.tr[be + 2] + hA;
      trailPositions[vt + 5] = I.tr[be + 2] - hA;
      for (const GA of [0, 4]) {
        trailColors[Ri + GA] = ce;
        trailColors[Ri + GA + 1] = pe;
        trailColors[Ri + GA + 2] = at;
        trailColors[Ri + GA + 3] = nt * nt * ne;
      }
    }
  }

  function updateShots(I, K) {
    let Y = 0;

    for (const [T, q, we, Ge, ne, Ie, Se, ke, ce] of K) {
      const pe = styles.shots[q] || {
        shape: "cakil",
        color: CREAM,
        size: 0.3,
      };
      const at = q === "cakil";
      const Ct = q === "kule";
      let be = trails.get(T);
      if (!be) {
        be = {
          x: Ge,
          z: ne,
          tx: Ge,
          tz: ne,
          vx: 0,
          vz: 0,
          at: fx.now,
          y: ce ?? Se ?? 1.2,
          k: q,
          tr: [],
          born: fx.now,
          seed: Math.random() * 9,
          yaw: Ie || 0,
          d: 0,
        };
        trails.set(T, be);
        const own = SHOT_SOUNDS[q];
        playAt(
          Ct ? "tower" : own || (pe.shape === "isin" ? "zap" : "throw"),
          Ge,
          ne,
          Ct ? 0.9 : at ? 0.16 : own ? 0.9 : 0.5,
        );
      }
      if (Ge !== be.tx || ne !== be.tz) {
        const Dr = Math.max(0.012, fx.now - be.at);
        const Ba = (Ge - be.tx) / Dr;
        const jl = (ne - be.tz) / Dr;
        if (Math.hypot(Ba, jl) < 70) {
          be.vx = be.vx ? be.vx * 0.4 + Ba * 0.6 : Ba;
          be.vz = be.vz ? be.vz * 0.4 + jl * 0.6 : jl;
        }
        be.tx = Ge;
        be.tz = ne;
        be.at = fx.now;
      }
      const yt = be.x;
      const AA = be.z;
      const nt = fx.now - be.at;
      if (nt < 0.2) {
        be.x += be.vx * I;
        be.z += be.vz * I;
      }
      const hA = be.tx + be.vx * Math.min(nt, 0.1) - be.x;
      const Ht = be.tz + be.vz * Math.min(nt, 0.1) - be.z;
      const UA = Math.hypot(hA, Ht) > 4 ? 1 : 1 - Math.exp(-22 * I);
      be.x += hA * UA;
      be.z += Ht * UA;
      be.seen = fx.now;
      be.L = pe;
      const vt = Math.hypot(be.x - yt, be.z - AA);
      be.d += vt;
      be.y += ((ce ?? Math.max(1.05, (Se || 1.2) - be.d * 0.55)) - be.y) * (1 - Math.exp(-25 * I));
      const Ri = vt > 0.004 ? Math.atan2(be.x - yt, be.z - AA) : (Ie ?? be.yaw);
      be.yaw += Math.atan2(Math.sin(Ri - be.yaw), Math.cos(Ri - be.yaw)) * (vt > 0.004 ? 0.5 : 0.2);
      const GA = (Ct ? Math.max(0.78, pe.size || 0) : pe.size || 0.4) * (ke || 1);
      const Wn = PROJECTILE_MODELS[q];
      const Zt = ATTACK_SHAPES[pe.shape] ? pe.shape : "cakil";
      const $t = Wn ? modelPool(q, Wn) : modelPool("s:" + Zt, ATTACK_SHAPES[Zt], Zt === "cakil" ? 80 : 48);
      const wn = fx.now - be.born;
      if ($t.m.count >= $t.cap) {
        continue;
      }
      let Wt = be.y;
      let NA = 0;
      let nn = be.yaw;
      let ao = 0;
      if ($t.move === "spin") {
        nn = fx.now * 15 + be.seed;
      } else if ($t.move === "roll") {
        NA = be.d / Math.max(0.2, GA);
        if (GA > 0.5) {
          Wt = GA;
        }
      } else if ($t.move === "tumble") {
        NA = fx.now * (Ct ? 9 : 13) + be.seed;
        ao = Ct ? 0.35 : fx.now * 5;
      } else if ($t.move === "surf") {
        Wt = 0.02;
      } else if ($t.move === "slide") {
        ao = Math.sin(fx.now * 22 + be.seed) * 0.13;
        Wt = Math.max(0.6, Wt * 0.7);
      } else if ($t.move === "buzz") {
        ao = Math.sin(fx.now * 40 + be.seed) * 0.35;
        Wt += Math.sin(fx.now * 9 + be.seed) * 0.14;
      } else if ($t.move === "hover") {
        nn = fx.now * 1.1;
        Wt += Math.sin(fx.now * 2 + be.seed) * 0.12;
        ao = 0.16;
      } else if (ce !== undefined) {
        NA = clamp(((be.py - Wt) / Math.max(0.02, I)) * 0.06, -1.2, 1.2);
      }
      be.py = Wt;
      tmpQuat.setFromEuler(tmpEuler.set(NA, nn, ao));
      if ($t.move === "spin") {
        tmpQuat.premultiply(tmpQuat2.setFromAxisAngle(tmpVec2.set(1, 0, 0), 0.35));
      }
      tmpMatrix.compose(
        tmpVec.set(be.x, Wt, be.z),
        tmpQuat,
        tmpScale.setScalar(GA * smoothstep(0, 0.07, wn + 0.02)),
      );
      placeModel($t, cachedColor(Wn ? WHITE : pe.color));
      const Zl = GA > 0.7;
      const zl = cachedColor(TEAM_COLORS[we] || TEAM_COLORS[2]);
      const TC = !["hover", "buzz", "surf"].includes($t.move);
      if ($t.move !== "surf" && $t.move !== "hover") {
        flatMatrix(be.x, be.z, Math.max(0.32, GA * 1.25));
        groundLayer.add(
          tmpMatrix,
          set4(tmpA, 3, 0, be.seed, 1),
          set4(tmpP, 0, 0, 0, 0),
          setColor4(tmpC, zl, at ? 0.45 : 0.9),
          setColor4(tmpB, zl, 1),
        );
      }
      if (TC) {
        be.tr.unshift(be.x, Wt, be.z);
        if (be.tr.length > TRAIL_POINTS * 3) {
          be.tr.length = TRAIL_POINTS * 3;
        }
        if (be.tr.length > 6 && Y < MAX_TRAILS) {
          writeTrail(be, Wt, GA, $t.move, cachedColor(pe.color), zl, Y++, at ? 0.35 : 0.7);
        }
      }
      if (
        !still &&
        vt > 0.01 &&
        (Zl || pe.shape === "isin" || q === "ok") &&
        Math.random() < I * (Zl ? 40 : 22)
      ) {
        if ($t.move === "surf") {
          const Dr = jitter() * 2;
          const Ba = GA * 0.9;
          emitParticle(
            4,
            be.x + Math.cos(be.yaw) * Dr * Ba,
            0.3 + Math.random() * 0.5,
            be.z - Math.sin(be.yaw) * Dr * Ba,
            be.vx * 0.3,
            1.5 + Math.random() * 2,
            be.vz * 0.3,
            0.06 + Math.random() * 0.08,
            0.5,
            "#dff4ff",
            {
              gr: 6,
            },
          );
        } else if (Zl && Wt < 1.4) {
          emitParticle(0, be.x, 0.2, be.z, jitter() * 2, 0.8, jitter() * 2, 0.2, 0.5, DUST_COLOR, {
            a: 0.5,
            grow: 2,
          });
        } else {
          emitParticle(1, be.x, Wt, be.z, jitter(), 0.4, jitter(), 0.1, 0.3, pe.color);
        }
      }
    }

    for (const [T, q] of trails) {
      if (q.seen !== fx.now) {
        trails.delete(T);
        const we = q.L.color;
        if (q.k === "cakil") {
          emitParticle(0, q.x, q.y, q.z, 0, 0.5, 0, 0.13, 0.25, we, {
            a: 0.5,
            grow: 2,
          });
          continue;
        }
        const Ge = Math.min(1.6, 0.5 + (q.L.size || 0.4));
        sparks(1, q.x, q.y, q.z, 5, we, 2.6, 0.1 * Ge, 0.25);
        sparks(
          q.L.shape === "dalga" ? 4 : 3,
          q.x,
          q.y,
          q.z,
          Math.floor(3 + Ge * 3),
          we,
          2.6,
          0.07 * Ge,
          0.45,
          {
            gr: 8,
            st: 0.6,
          },
        );
        if (q.k === "karpuz" || q.L.shape === "dalga") {
          addShockRing(q.x, q.z, 1.6, we, 0.4);
        }
        if (q.k === "kule") {
          scribble(q.x, 1.3, q.z, 1.3);
          playAt("burst", q.x, q.z, 0.7);
        }
      }
    }

    trailMesh.visible = Y > 0;
    trailGeometry.setDrawRange(0, Y * (TRAIL_POINTS - 1) * 6);

    if (Y) {
      trailGeometry.attributes.position.needsUpdate = trailGeometry.attributes.color.needsUpdate = true;
    }
  }

  Object.assign(fx, {
    litMaterial,
    glowMaterial,
    modelPools,
    modelPool,
    placeModel,
    trails,
    trailMesh,
    updateShots,
  });
}
