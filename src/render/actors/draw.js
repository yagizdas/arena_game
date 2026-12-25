import { Quaternion, Vector3 } from "three";
import { TAU, clamp, lerpAngle, smoothstep } from "../../core/math.js";
import { createRig, disposeRig, drawRig } from "./champion-rig.js";
import { LEAP_CLIP } from "./death-clips.js";
import {
  EASINGS,
  POSE_CHANNEL_COUNT,
  P_armInA,
  P_armOutA,
  P_armTurnA,
  P_elbowA,
  P_headPitch,
  P_headRoll,
  P_headYaw,
  P_legA,
  P_legB,
  P_offsetX,
  P_offsetZ,
  P_pitch,
  P_pivot,
  P_roll,
  P_scaleX,
  P_scaleZ,
  P_shoulderA,
  P_spinePitch,
  P_spineSide,
  P_spineTwist,
  P_squash,
  P_y,
  P_yaw,
  REST_POSE,
  sampleClip,
} from "./pose.js";

export function installDrawing(cast) {
  const {
    scene,
    FIGURES,
    instances,
    activeRigs,
    addDeathProp,
    groundRings,
    smears,
    frustum,
    cullSphere,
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
  } = cast;

  function computeBody(f, J) {
    const y = f.P;
    const $ = f.s;
    const v = Math.max(0.05, y[P_squash]);
    const V = 1 / Math.sqrt(v);
    const ue = Math.cos(f.yaw);
    const re = Math.sin(f.yaw);
    const Te = (f.lensX ?? f.x) + (re * y[P_offsetZ] + ue * y[P_offsetX]) * $;
    const je = f.z + (ue * y[P_offsetZ] - re * y[P_offsetX]) * $;
    tmpEuler.set(y[P_pitch], f.yaw + y[P_yaw], y[P_roll]);
    tmpQuat.setFromEuler(tmpEuler);
    if (f.lensQ) {
      tmpQuat.multiplyQuaternions(f.lensQ, tmpQuat);
    }
    tmpVec.set(Te, f.y + (y[P_y] + y[P_pivot]) * $, je);
    if (f.lensP) {
      tmpVec.copy(f.lensP);
    }
    bodyMatrix
      .compose(tmpVec, tmpQuat, tmpScale.set($ * y[P_scaleX] * V, $ * v, $ * y[P_scaleZ] * V))
      .multiply(tmpMatrix2.makeTranslation(0, f.lensP ? -2.6 : -y[P_pivot], 0));
    tmpEuler.set(y[P_spinePitch], y[P_spineTwist], y[P_spineSide]);
    headMatrix.makeRotationFromEuler(tmpEuler);
    tmpMatrix2.makeTranslation(0, -1.5, 0);
    headMatrix.multiply(tmpMatrix2);
    tmpMatrix2.makeTranslation(0, 1.5, 0);
    headMatrix.premultiply(tmpMatrix2);
    headMatrix.premultiply(bodyMatrix);
    for (const kt of [0, 1]) {
      const [gA, ZA] = J.piv[kt];
      const mA = kt ? -1 : 1;
      const aA = kt ? partMatrices.armR : partMatrices.armL;
      const lA = y[P_armTurnA + kt];
      tmpEuler.set(y[P_shoulderA + kt], mA * y[P_armInA + kt], mA * -y[P_armOutA + kt]);
      aA.copy(headMatrix)
        .multiply(tmpMatrix2.makeTranslation(gA, ZA, 0))
        .multiply(tmpMatrix2.makeRotationFromEuler(tmpEuler))
        .multiply(tmpMatrix2.makeScale(1 + (lA - 1) * 0.3, lA, 1 + (lA - 1) * 0.3))
        .multiply(tmpMatrix2.makeTranslation(-gA, -ZA, 0));
    }
  }

  const handMatrix = (f, J, y, $) => {
    const v = J.elb[y];
    const [V, ue] = J.hand[y];
    const re = f.P[P_elbowA + y];
    const Te = ue - 2.24;
    $.copy(y ? partMatrices.armR : partMatrices.armL).multiply(
      tmpMatrix2.makeTranslation(v + (V - v), 2.24 + Te * Math.cos(re), -Te * Math.sin(re)),
    );
    return $;
  };

  const headTopMatrix = (f, J, y) => {
    tmpEuler.set(f.P[P_headPitch], f.P[P_headYaw], f.P[P_headRoll]);
    return y
      .copy(headMatrix)
      .multiply(tmpMatrix2.makeTranslation(-0.06, 3.1, -0.03))
      .multiply(tmpMatrix2.makeRotationFromEuler(tmpEuler))
      .multiply(tmpMatrix2.makeTranslation(0, J, 0));
  };

  const groundMatrix = (f, J, y, $ = 0.035) => tmpMatrix3.makeScale(y, 1, y).setPosition(f, $, J);
  const tmpPosition = new Vector3();
  const tmpRotation = new Quaternion();
  const tmpScale2 = new Vector3();

  const drawTeaCup = (f, J, y, $ = 1) => {
    handMatrix(f, J, y, tmpMatrix);
    tmpMatrix.decompose(tmpPosition, tmpRotation, tmpScale2);
    tmpMatrix3.compose(
      tmpPosition,
      tmpQuat.setFromAxisAngle(tmpVec.set(0, 1, 0), f.yaw),
      tmpScale.setScalar(f.s * $),
    );
    addDeathProp("tea", tmpMatrix3);
  };

  function drawActor(f, J = true) {
    const y = f.kind === "m" ? FIGURES.guy : FIGURES.kaan;

    if (
      cast.viewCamera &&
      !f.lensP &&
      (cullSphere.center.set(f.x, 1.5, f.z),
      (cullSphere.radius = 3 + f.s * 4 + (f.D ? 5 : 0)),
      !frustum.intersectsSphere(cullSphere))
    ) {
      return;
    }

    computeBody(f, y);
    const $ = f.kind === "c";
    const v = f.alpha < 0.99;
    const V = $ ? 1 : instances[f.kind];

    if (!V) {
      return;
    }

    if (V !== 1) {
      V.add(partMatrices, f);
    }

    if ($) {
      if (f.flags & 1048576 && !f.D) {
        return;
      }
      if (!f.rig || f.rig.k !== f.champ) {
        if (f.rig) {
          activeRigs.delete(f.rig);
          disposeRig(f.rig);
        }
        f.rig = createRig(scene, f.champ);
        activeRigs.add(f.rig);
      }
      f.rig.used = cast.frameNumber;
      drawRig(f.rig, f, bodyMatrix, cast.frameDelta);
    }

    if (f.kind === "b") {
      headTopMatrix(f, 0.92 / 1, tmpMatrix);
      addDeathProp("crown", tmpMatrix);
    }

    if (f.ghosted) {
      const re = smoothstep(0, 0.3, f.alpha);
      headTopMatrix(f, 1.12, tmpMatrix)
        .multiply(tmpMatrix2.makeRotationX(-0.12))
        .multiply(tmpMatrix2.makeScale(re, re, re));
      addDeathProp("halo", tmpMatrix);
      drawTeaCup(f, y, 0, 1.15 * re);
      return;
    }

    if (f.D) {
      drawCorpse(f, y);
      return;
    }

    if (f.rec > 0.3 || (f.clip?.tea && f.ct > 0.1 && f.ct < f.clip.d - 0.15)) {
      drawTeaCup(f, y, f.clip?.tea && f.cm ? 1 : 0, 1);
    }

    if (f.stun > 0.15 && f.flags & 2) {
      for (let re = 0; re < 3; re++) {
        const Te = f.t * 4.5 + (re * TAU) / 3;
        headTopMatrix(f, 0, tmpMatrix);
        tmpVec.setFromMatrixPosition(tmpMatrix);
        tmpMatrix3.compose(
          tmpPosition.set(
            tmpVec.x + Math.cos(Te) * 0.72 * f.s,
            tmpVec.y + (1.25 + 0.12 * Math.sin(f.t * 7 + re * 2)) * f.s,
            tmpVec.z + Math.sin(Te) * 0.72 * f.s,
          ),
          tmpQuat.setFromEuler(tmpEuler.set(0, f.t * 5 + re, 0.3)),
          tmpScale.setScalar(f.s * ($ ? 1.25 : 1.5) * f.stun),
        );
        addDeathProp("star", tmpMatrix3);
      }
    }

    if ($ || f.kind === "b") {
      const re = f.tint;
      const Te = f.ring;
      if ($) {
        groundRings.add(
          groundMatrix(f.x, f.z, (f.me ? 1.12 : 0.95) * (f.s / 0.62)).multiply(
            tmpMatrix2.makeRotationY(f.yaw),
          ),
          re.r,
          re.g,
          re.b,
          Te * (v ? 0.5 : f.me ? 1 : 0.82),
          0,
          f.me ? 1 : 0,
          f.seed * 9,
        );
      }
      if (f.gold > 0.02) {
        groundRings.add(groundMatrix(f.x, f.z, 1.5, 0.03), 1, 0.66, 0.16, f.gold * 0.8, 1);
      }
      if (f.cold > 0.02) {
        groundRings.add(groundMatrix(f.x, f.z, 1, 0.04), 0.35, 0.62, 1, f.cold * 0.75, 3);
      }
      if (f.rec > 0.02) {
        f.rt = f.flags & 16 ? (f.rt || 0) + f.dtt : 0;
        groundRings.add(groundMatrix(f.x, f.z, 1.5, 0.045), re.r, re.g, re.b, f.rec, 2, clamp(f.rt / 6));
      }
    } else if (f.gold > 0.02) {
      groundRings.add(groundMatrix(f.x, f.z, 0.55, 0.03), 1, 0.66, 0.16, f.gold * 0.6, 1);
    }

    const ue = f.clip?.smear;

    if (ue && ($ || f.kind === "b") && f.ct > ue[0]) {
      const re = clamp((f.ct - ue[0]) / (ue[1] - ue[0]));
      const Te = clamp((f.clip.d - f.ct) / (f.clip.d - ue[1])) ** 2;
      const je = f.name === "toss" || f.name === "shot";
      const kt = (ue[2] === 1 ? 2.55 : 2.2) * f.s * (f.name === "coneR" ? 1.35 : 1);
      if (Te > 0.02 && !je) {
        const gA = f.cm ? 1 : -1;
        tmpMatrix3
          .makeTranslation(f.x, (ue[2] === 2 ? 2.3 : 2.45) * f.s + f.y, f.z)
          .multiply(tmpMatrix2.makeRotationY(f.yaw));
        if (ue[2] === 2) {
          tmpMatrix3
            .multiply(tmpMatrix2.makeRotationZ((-Math.PI / 2) * 1))
            .multiply(tmpMatrix2.makeRotationY(f.name === "upper" ? 0.2 : -0.2));
        } else if (ue[2] === 0) {
          tmpMatrix3.multiply(tmpMatrix2.makeScale(0.45, 1, 1.12));
        }
        tmpMatrix3.multiply(
          tmpMatrix2.makeScale((ue[2] === 2 ? (f.name === "upper" ? -1 : 1) : gA * -1) * kt, 1, kt),
        );
        smears.add(tmpMatrix3, 1, 0.93, 0.8, 0.85, EASINGS.o(re) * 0.9 + 0.1, Te);
      }
    }
  }

  function drawCorpse(f, J) {
    const y = f.D;
    const $ = f.dt;
    const v = f.P;

    const V = (re, Te, je) =>
      tmpPosition.set(
        f.x + (Math.sin(f.yaw) * je + Math.cos(f.yaw) * re) * f.s,
        Te * f.s,
        f.z + (Math.cos(f.yaw) * je - Math.sin(f.yaw) * re) * f.s,
      );

    const ue = f.cm ? -1 : 1;

    if (y.prop === "slipper") {
      let re = 0.45 * ue;
      let Te = 0.1;
      let je = 1.05;
      let kt = 0;
      let gA = f.yaw;
      const ZA = smoothstep(0, 0.12, $);
      const mA = 0.34;
      const aA = 1.8;
      if ($ > 0.3) {
        je = 1.05 + smoothstep(0.3, 0.46, $) * 0.8;
      }
      if ($ > mA) {
        const tA = clamp(($ - mA) / (aA - mA));
        Te = 0.1 + 4 * tA * (1 - tA) * 5.5 + tA * 0.75;
        je = 1.85 - 2.3 * tA;
        re *= 1 - tA;
        kt = tA * TAU * 3;
      }
      if ($ > aA) {
        const tA = Math.exp(-($ - aA) * 5) * Math.abs(Math.sin(($ - aA) * 11)) * 0.5;
        const $A = 1 - smoothstep(2.4, 2.75, $);
        Te = 0.1 + (0.75 + v[P_spinePitch] * 0.4) * $A + tA;
        je = -0.45;
        re = ue * (1 - $A) * 1.1;
        kt = TAU * 3;
        gA += (1 - $A) * 1.3;
      }
      const lA = clamp(($ - y.sink) / 0.8);
      Te -= lA * 1.4;
      V(re, Te, je);
      tmpMatrix3.compose(
        tmpPosition,
        tmpQuat.setFromEuler(tmpEuler.set(kt, gA, 0)),
        tmpScale.setScalar(f.s * ZA * 1.15),
      );
      addDeathProp("slipper", tmpMatrix3);
    }

    if (y.zzz && $ > y.zzz) {
      for (let re = 0; re < 3; re++) {
        const Te = ($ - y.zzz) * 0.5 - re * 0.42;
        if (Te < 0 || ($ > y.sink + 0.6 && Te % 1.26 < 0.3)) {
          continue;
        }
        const je = Te % 1.26;
        if (!(je > 1)) {
          V(v[P_offsetX] - ue * 3.3, 0, 0.3);
          tmpMatrix3.compose(
            tmpPosition.set(
              tmpPosition.x + je * 1.1 + Math.sin(je * 7) * 0.16,
              0.8 + je * 2.5,
              tmpPosition.z - je * 0.5,
            ),
            tmpQuat.setFromEuler(tmpEuler.set(-0.7, 0, -0.2 + Math.sin(je * 6) * 0.25)),
            tmpScale.setScalar((0.32 + je * 0.62) * smoothstep(0, 0.15, je) * smoothstep(1, 0.75, je)),
          );
          addDeathProp("zed", tmpMatrix3);
        }
      }
    }

    if (y.ghost && $ > y.ghost && $ < y.ghost + 3.6) {
      const re = (f.g ||= {
        ghosted: true,
        kind: "c",
        champ: f.champ,
        s: f.s * 0.84,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        P: new Float32Array(POSE_CHANNEL_COUNT),
        tint: f.tint,
        shorts: 1,
        flash: 0,
        gold: 0.5,
        cold: 1,
        alpha: 0.6,
        seed: 0,
      });
      const Te = $ - y.ghost;
      V(0, 0, 0.4);
      re.x = tmpPosition.x + Math.sin(Te * 2.1) * 0.28 * smoothstep(0, 1, Te);
      re.z = tmpPosition.z;
      re.yaw = lerpAngle(f.yaw, 0, 0.75) + Math.sin(Te * 1.3) * 0.35;
      re.P.set(REST_POSE);
      sampleClip(LEAP_CLIP, Te, re.P, false);
      re.P[P_legA] += Math.sin(Te * 3) * 0.18;
      re.P[P_legB] -= Math.sin(Te * 3) * 0.18;
      re.P[P_spineSide] = Math.sin(Te * 2.1 + 1) * 0.08;
      re.alpha = 0.8 * smoothstep(0, 0.25, Te) * smoothstep(3.6, 2.7, Te);
      re.y = f.s * 0.4;
      extraActors.push(re);
    }
  }

  const extraActors = [];
  const lensPoint = new Vector3();
  const lensQuat = new Quaternion();

  Object.assign(cast, {
    computeBody,
    drawActor,
    extraActors,
    lensPoint,
    lensQuat,
  });
}
