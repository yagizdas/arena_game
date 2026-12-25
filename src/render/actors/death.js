import { Vector3 } from "three";
import { playVoice } from "../../audio/voices.js";
import { clamp, hash1, lerpAngle, smoothstep, wrapAngle } from "../../core/math.js";
import { BOSS_DEATH_CLIP, DEATH_CLIPS, DEATH_CLIP_NAMES, MINION_DEATH_CLIPS } from "./death-clips.js";
import {
  EASINGS,
  MIRROR_CHANNEL,
  MIRROR_SIGN,
  POSE_CHANNEL_COUNT,
  P_y,
  REST_POSE,
  sampleClip,
} from "./pose.js";

export function installDeath(cast) {
  const { scene, still, FIGURES, corpses, clipBag, tmpVec, bodyMatrix } = cast;

  const chooseDeathClip = (f, J) => {
    if (f.kind === "b") {
      return BOSS_DEATH_CLIP;
    }
    if (f.kind === "m") {
      const v = Object.keys(MINION_DEATH_CLIPS);
      return MINION_DEATH_CLIPS[v[Math.floor(hash1(f.id * 3.7 + cast.clock) * v.length)]];
    }
    if (J.force && DEATH_CLIPS[J.force]) {
      return DEATH_CLIPS[J.force];
    }
    if (still) {
      return DEATH_CLIPS[["agac", "uyku", "kalas", "hayalet"][Math.floor(hash1(cast.clock) * 4)]];
    }
    if (
      f.me &&
      cast.viewCamera &&
      !cast.viewCamera.isOrthographicCamera &&
      (J.big || J.streak >= 2) &&
      hash1(cast.clock * 3.1) < 0.4
    ) {
      return DEATH_CLIPS.ekran;
    }
    if ((J.big && hash1(cast.clock) < 0.6) || J.streak >= 3) {
      return DEATH_CLIPS[
        hash1(cast.clock * 1.7) < 0.62 ? "roket" : hash1(cast.clock * 2.3) < 0.5 ? "akordeon" : "topac"
      ];
    }
    if (!clipBag.length) {
      const v = DEATH_CLIP_NAMES.filter((V) => DEATH_CLIPS[V].w);
      while (v.length) {
        clipBag.push(v.splice(Math.floor(Math.random() * v.length), 1)[0]);
      }
    }
    let y = clipBag.length - 1;
    if (Math.abs(wrapAngle(Math.atan2(J.dx, J.dz) - f.yaw)) > 2.1) {
      for (let v = y; v >= 0; v--) {
        if (DEATH_CLIPS[clipBag[v]].side !== "front") {
          y = v;
          break;
        }
      }
    }
    return DEATH_CLIPS[clipBag.splice(y, 1)[0]];
  };

  function startDeath(f, J) {
    const y = chooseDeathClip(f, J);
    const $ = Math.hypot(J.dx, J.dz) > 0.05;
    const v = $ ? Math.atan2(J.dx, J.dz) : f.yaw;
    f.D = y;
    f.dt = 0;
    f.P1 = Float32Array.from(f.P);
    f.cm = hash1(cast.clock * 5 + f.id) > 0.5;
    f.clip = null;
    f.ci = 0;
    f.ii = 0;
    f.li = 0;
    f.flash = 0.7;
    f.alpha = 1;
    f.gold = 0;
    const V = y.side === "front" || y.front || Math.abs(wrapAngle(v - f.yaw)) < Math.PI / 2;
    f.fall = V ? -1 : 1;
    f.yaw1 = V ? v : v + Math.PI;
    if (y.cam) {
      f.yaw1 = lerpAngle(f.yaw1, 0, y.cam);
    }
    if (f.kind === "b") {
      f.yaw1 = (J.dx > 0 ? -1 : 1) * 1.2;
    }
    f.yaw0 = f.yaw;
    const ue = f.s;
    f.air = J.big || J.streak >= 3 ? 6.5 : f.kind === "m" ? 1 : 4.6;
    f.far = f.kind === "m" ? 2 + hash1(f.id) * 3 : J.big || J.streak >= 3 ? 11 : 6.5;
    if (y.fly || f.kind === "m") {
      const re = -Math.sin(v);
      const Te = -Math.cos(v);
      for (let je = 0; je < 6; je++) {
        const kt = f.x + re * f.far * ue;
        const gA = f.z + Te * f.far * ue;
        if (gA < 6 && gA > -17 && Math.abs(kt) < 47 && !(f.kind === "c" && Math.abs(gA + 7.6) < 1.5)) {
          break;
        }
        f.far *= 0.72;
      }
    }
    if (y.lens) {
      f.lens = new Vector3(f.x, f.y + 2, f.z);
    }
    corpses.push(f);
  }

  function stepCorpse(f, J) {
    const y = f.D;
    const $ = f.P;
    const v = (f.dt += J);
    f.flash = Math.max(0, f.flash - J * 4);
    f.cold = Math.max(0, f.cold - J * 4);
    f.ring = Math.max(0, f.ring - J * 5);
    const V = f.cm;
    const ue = smoothstep(0, 0.16, v);
    for (let je = 0; je < POSE_CHANNEL_COUNT; je++) {
      $[je] = f.P1[je] + (REST_POSE[je] - f.P1[je]) * ue;
    }
    f.yaw = lerpAngle(f.yaw0, f.yaw1, EASINGS.o(clamp(v / 0.22)));
    sampleClip(y.c, v, $, V);
    if (y.f) {
      if (V) {
        mirrorPose($);
        y.f($, v, f);
        mirrorPose($);
      } else {
        y.f($, v, f);
      }
    }
    const re = () => {
      cast.computeBody(f, f.kind === "m" ? FIGURES.guy : FIGURES.kaan);
      return tmpVec.set(0, 2, 0).applyMatrix4(bodyMatrix);
    };
    while (f.ci < (y.cues || []).length && v >= sortedCues(y)[f.ci][0]) {
      const [, je, kt] = y.cs[f.ci++];
      if (v < y.cs[f.ci - 1][0] + 0.3) {
        re();
        playVoice(scene, je, tmpVec.x, 0, tmpVec.z, kt * (f.kind === "m" ? 0.6 : 1));
        if (f.kind === "b" && je === "boom") {
          cast.shake = Math.max(cast.shake, kt * 0.3);
        }
      }
    }
    while (f.ii < (y.ink || []).length && v >= y.ink[f.ii][0]) {
      const [, je, kt] = y.ink[f.ii++];
      if (v < y.ink[f.ii - 1][0] + 0.3) {
        re();
        playVoice(scene, "word", tmpVec.x, 1.5 * Math.max(1, f.s), tmpVec.z - 0.9, kt, je);
      }
    }
    const Te = clamp((v - y.sink) / (f.kind === "m" ? 0.65 : 1));
    if (Te > 0) {
      const je = (y.deep || 1.5) * Te * Te;
      $[P_y] -= je;
      if (!f.sank) {
        f.sank = 1;
        re();
        playVoice(scene, "sink", tmpVec.x, 0, tmpVec.z, f.kind === "m" ? 0.3 : f.kind === "b" ? 2 : 0.8);
      }
    }
    return Te < 1 && v < (y.lens ? 3.3 : 99);
  }

  const sortedCues = (f) => (f.cs ||= [...f.cues].sort((J, y) => J[0] - y[0]));

  const mirrorPose = (f) => {
    for (let J = 0; J < POSE_CHANNEL_COUNT; J++) {
      const y = MIRROR_CHANNEL[J];
      if (y > J) {
        const $ = f[J];
        f[J] = f[y];
        f[y] = $;
      }
      if (MIRROR_SIGN[J] < 0) {
        f[J] = -f[J];
      }
    }
  };

  Object.assign(cast, {
    startDeath,
    stepCorpse,
  });
}
