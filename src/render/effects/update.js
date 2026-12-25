import { smoothstep } from "../../core/math.js";
import { cachedColor } from "./math.js";

export function installUpdate(fx) {
  const {
    timeUniform,
    listener,
    context,
    tmpVec,
    tmpMatrix,
    tmpA,
    tmpP,
    tmpC,
    tmpB,
    set4,
    setColor4,
    flatMatrix,
    standingMatrix,
    groundLayer,
    pillarLayer,
    domeLayer,
    particleLayer,
    particles,
    groundMarks,
    pillars,
    wordSprites,
    DIGITS,
    MAX_NUMBERS,
    numberLayer,
    numbers,
    NUMBER_STYLES,
    modelPools,
    updateShots,
    updateZones,
    trackedUnits,
    trackUnits,
    updateUnits,
  } = fx;

  function update(I, K) {
    I = Math.min(I, 0.1);
    fx.now += I;
    timeUniform.value = fx.now;
    fx.shake *= Math.exp(-7 * I);
    const Y = context.camera;

    if (Y) {
      Y.getWorldDirection(tmpVec);
      const ce = tmpVec.y < -0.05 ? Y.position.y / -tmpVec.y : 0;
      listener[0] = Y.position.x + tmpVec.x * ce;
      listener[1] = Y.position.z + tmpVec.z * ce;
    }

    groundLayer.begin();
    pillarLayer.begin();
    domeLayer.begin();

    for (const ce of modelPools.values()) {
      ce.m.count = 0;
    }

    if (K?.e) {
      trackUnits(K.e);
    }

    updateShots(I, K?.s || []);
    updateZones(I, K?.z || []);
    updateUnits(I);

    for (let ce = groundMarks.length - 1; ce >= 0; ce--) {
      const pe = groundMarks[ce];
      pe.t += I / pe.d;
      if (pe.t >= 1) {
        groundMarks.splice(ce, 1);
        continue;
      }
      const at = pe.id && trackedUnits.get(pe.id);
      if (at) {
        pe.x = at.x;
        pe.z = at.z;
      }
      flatMatrix(pe.x, pe.z, pe.r, pe.yaw, 0.07 + (ce % 8) * 0.002);
      groundLayer.add(
        tmpMatrix,
        set4(tmpA, pe.kind, pe.t, pe.seed, pe.r),
        set4(tmpP, pe.half, 0, pe.dir, 0),
        setColor4(tmpC, pe.c, pe.a * (pe.kind === 1 ? smoothstep(1, 0.7, pe.t) : 1)),
        setColor4(tmpB, pe.tc || pe.c, 1),
      );
    }

    for (let ce = pillars.length - 1; ce >= 0; ce--) {
      const pe = pillars[ce];
      pe.t += I / pe.d;
      if (pe.t >= 1) {
        pillars.splice(ce, 1);
        continue;
      }
      standingMatrix(pe.x, pe.z, pe.r * (0.85 + 0.3 * pe.t), pe.h * (0.4 + 0.6 * smoothstep(0, 0.4, pe.t)));
      pillarLayer.add(tmpMatrix, set4(tmpA, 2, pe.t, 0, 0), setColor4(tmpC, pe.c, pe.a));
    }

    for (const { m: ce } of modelPools.values()) {
      ce.visible = ce.count > 0;
      if (ce.count) {
        ce.instanceMatrix.needsUpdate = ce.instanceColor.needsUpdate = true;
      }
    }

    groundLayer.end();
    pillarLayer.end();
    domeLayer.end();
    let T = 0;
    const [q, we, Ge] = particleLayer.at;

    for (const ce of particles) {
      if (ce.t >= 1 || (ce.t += I / ce.d) >= 1) {
        continue;
      }
      const pe = Math.exp(-ce.drag * I);
      const at = T++ * 4;
      ce.vx *= pe;
      ce.vz *= pe;
      ce.vy = ce.gr ? ce.vy - ce.gr * I : ce.vy * pe;
      ce.x += ce.vx * I;
      ce.y += ce.vy * I;
      ce.z += ce.vz * I;
      if (ce.y < 0.03 && ce.gr) {
        ce.y = 0.03;
        ce.vy *= -0.35;
        ce.vx *= 0.6;
        ce.vz *= 0.6;
      }
      ce.r += ce.vr * I;
      fx.write4(
        q.array,
        at,
        ce.x,
        ce.y,
        ce.z,
        ce.s * (1 + (ce.grow - 1) * (1 - (1 - ce.t) ** 2)) * (ce.k === 1 ? 1 - ce.t * 0.6 : 1),
      );
      fx.write4(
        we.array,
        at,
        ce.cr,
        ce.cg,
        ce.cb,
        ce.a * (ce.k === 0 ? (1 - ce.t) * Math.min(1, ce.t * 12) : ce.t > 0.7 ? (1 - ce.t) / 0.3 : 1),
      );
      fx.write4(
        Ge.array,
        at,
        ce.k,
        ce.k === 5 || ce.k === 6 ? 0 : ce.r,
        ce.k === 6 ? Math.abs(Math.cos(ce.t * 9 + ce.seed * 6)) - 1 : ce.st,
        ce.seed,
      );
    }

    particleLayer.flush((fx.liveParticles = T));

    fx.updatePanels(I);

    for (const ce of wordSprites) {
      if (ce.s.visible) {
        ce.t += I / ce.d;
        if (ce.t >= 1) {
          ce.s.visible = false;
          continue;
        }
        ce.s.position.y += ce.up * I * (1 - ce.t);
        const pe = ce.size * (ce.t < 0.16 ? 0.35 + 5 * ce.t : 1.15 - 0.15 * Math.min(1, (ce.t - 0.16) * 8));
        ce.s.scale.set(pe * ce.asp, pe, 1);
        ce.s.material.opacity = ce.t > 0.72 ? (1 - ce.t) / 0.28 : 1;
      }
    }

    let ne = 0;
    const [Ie, Se, ke] = numberLayer.at;

    for (let ce = numbers.length - 1; ce >= 0; ce--) {
      const pe = numbers[ce];
      const [at, Ct, be] = NUMBER_STYLES[pe.kind];
      pe.t += I / be;
      if (pe.t >= 1) {
        numbers.splice(ce, 1);
        continue;
      }
      pe.pop = Math.max(0, pe.pop - I * 7);
      const yt = (pe.kind === "gold" || pe.kind === "heal" ? "+" : "") + Math.round(pe.n);
      const AA = cachedColor(at);
      const nt = pe.y + 1.15 * (1 - (1 - pe.t) ** 2.2);
      const hA = Ct * (1 + 0.55 * pe.pop);
      const Ht = pe.t > 0.75 ? (1 - pe.t) / 0.25 : 1;
      for (let UA = 0; UA < yt.length && ne < MAX_NUMBERS; UA++) {
        const vt = ne++ * 4;
        fx.write4(Ie.array, vt, pe.x + pe.vx * pe.t, nt, pe.z, hA);
        fx.write4(Se.array, vt, AA.r, AA.g, AA.b, Ht);
        fx.write4(ke.array, vt, DIGITS.indexOf(yt[UA]), (UA - (yt.length - 1) / 2) * 0.53, 0, 0);
      }
    }

    numberLayer.flush(ne);
  }

  Object.assign(fx, {
    update,
  });
}
