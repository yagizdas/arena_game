import { clamp } from "../../core/math.js";

const POSE_CHANNELS =
  "y pit rol yw ox oz sq sx sz pv sp sd tw hp hy hr hs lA lB kA kB spr uA uB iA iB oA oB nA nB eA eB rA rB puf".split(
    " ",
  );

export const [
  P_y,
  P_pitch,
  P_roll,
  P_yaw,
  P_offsetX,
  P_offsetZ,
  P_squash,
  P_scaleX,
  P_scaleZ,
  P_pivot,
  P_spinePitch,
  P_spineSide,
  P_spineTwist,
  P_headPitch,
  P_headYaw,
  P_headRoll,
  P_headScale,
  P_legA,
  P_legB,
  P_kneeA,
  P_kneeB,
  P_legSpread,
  P_shoulderA,
  P_shoulderB,
  P_armInA,
  P_armInB,
  P_armOutA,
  P_armOutB,
  P_armTurnA,
  P_armTurnB,
  P_elbowA,
  P_elbowB,
  P_reachA,
  P_reachB,
  P_puff,
] = POSE_CHANNELS.map((A, e) => e);

export const POSE_CHANNEL_COUNT = POSE_CHANNELS.length;
const POSE_INDEX = Object.fromEntries(POSE_CHANNELS.map((A, e) => [A, e]));

export const MIRROR_CHANNEL = POSE_CHANNELS.map((A, e) =>
  /[AB]$/.test(A) ? POSE_INDEX[A.slice(0, -1) + (A.at(-1) === "A" ? "B" : "A")] : e,
);

export const MIRROR_SIGN = POSE_CHANNELS.map((A) =>
  "rol yw ox sd tw hy hr".split(" ").includes(A) ? -1 : 1,
);

export const REST_POSE = new Float32Array(POSE_CHANNEL_COUNT);

for (const A of [P_squash, P_scaleX, P_scaleZ, P_headScale, P_armTurnA, P_armTurnB]) {
  REST_POSE[A] = 1;
}

REST_POSE[P_armOutA] = REST_POSE[P_armOutB] = 0.07;
REST_POSE[P_elbowA] = REST_POSE[P_elbowB] = 0.22;
REST_POSE[P_shoulderA] = REST_POSE[P_shoulderB] = -0.04;

export const EASINGS = {
  s: (A) => A * A * (3 - 2 * A),
  l: (A) => A,
  i: (A) => A * A * A,
  o: (A) => 1 - (1 - A) ** 3,
  q: (A) => A * A,
  x: (A) => A ** 4.5,
  b: (A) => 1 + 2.7 * (A - 1) ** 3 + 1.7 * (A - 1) ** 2,
  e: (A) => (A <= 0 ? 0 : 1 - 2 ** (-9 * A) * Math.cos(A * 13)),
  h: (A) => 1 - (1 - A) ** 2,
};

export function createClip(duration, keys, extra = {}) {
  const i = [];
  POSE_CHANNELS.forEach((n, s) => {
    const o = keys.filter((B) => B[1][n] !== undefined);
    if (!o.length) {
      return;
    }
    const a = o.map((B) => B[0]);
    const c = o.map((B) => B[1][n]);
    const r = o.map((B) => EASINGS[B[2] || "s"]);
    if (a[0] > 0) {
      a.unshift(0);
      c.unshift(null);
      r.unshift(EASINGS.s);
    }
    if (!extra.hold && a.at(-1) < duration) {
      a.push(duration);
      c.push(null);
      r.push(EASINGS.s);
    }
    i.push({
      c: s,
      t: a,
      v: c,
      e: r,
    });
  });
  return {
    d: duration,
    tr: i,
    legs: i.some((track) => [P_legA, P_legB, P_pivot].includes(track.c)),
    ...extra,
  };
}

// Nothing in a body moves at once: hips and spine start, the shoulder follows, then elbow and head.
const CHAIN_DELAY = POSE_CHANNELS.map((name) =>
  /^[uio][AB]$/.test(name) ? 0.022 : /^[er][AB]$/.test(name) ? 0.048 : /^h[pyr]$/.test(name) ? 0.036 : 0,
);

export function sampleClip(clip, now, pose, mirrored, weight = 1) {
  for (const { c: s, t: o, v: a, e: c } of clip.tr) {
    const time = Math.max(0, now - CHAIN_DELAY[s]);
    const r = mirrored ? MIRROR_CHANNEL[s] : s;
    const B = mirrored ? MIRROR_SIGN[s] : 1;
    const l = pose[r];
    const d = o.length;
    let u = 0;
    while (u < d - 1 && time >= o[u + 1]) {
      u++;
    }
    const w = a[u] === null ? l : a[u] * B;
    let F = w;
    if (u < d - 1) {
      const p = a[u + 1] === null ? l : a[u + 1] * B;
      F = w + (p - w) * c[u + 1](clamp((time - o[u]) / (o[u + 1] - o[u])));
    }
    pose[r] = l + (F - l) * weight;
  }
}
