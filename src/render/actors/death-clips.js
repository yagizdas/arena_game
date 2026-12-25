import { TAU, clamp, smoothstep } from "../../core/math.js";
import {
  EASINGS,
  P_armOutA,
  P_elbowA,
  P_headPitch,
  P_headRoll,
  P_headYaw,
  P_kneeA,
  P_kneeB,
  P_legA,
  P_legB,
  P_legSpread,
  P_offsetX,
  P_offsetZ,
  P_pitch,
  P_pivot,
  P_roll,
  P_scaleX,
  P_spineSide,
  P_squash,
  P_y,
  createClip,
} from "./pose.js";

const DEATH_FALL = 0.44;
const DEATH_HOLD = 0.5;
const pulse = (A, e, t) => smoothstep(e, e + 0.1, A) * smoothstep(t, t - 0.3, A);

export const DEATH_CLIPS = {
  topac: {
    side: 0,
    w: 1,
    sink: 3.3,
    c: createClip(
      4.4,
      [
        [
          0.1,
          {
            yw: -0.7,
            tw: -0.7,
            sq: 0.9,
            uA: -1.4,
            uB: -0.4,
            oA: 0.9,
            oB: 0.9,
            sp: -0.15,
          },
          "o",
        ],
        [
          0.3,
          {
            oA: 1.5,
            oB: 1.5,
            uA: 0,
            uB: 0,
            eA: 0.1,
            eB: 0.1,
            sp: 0,
            sq: 1.05,
            lA: 0.55,
            kA: 1.5,
            y: 0.15,
          },
        ],
        [
          1.25,
          {
            yw: 15.6,
            tw: 0.5,
            oA: 1.45,
            oB: 1.45,
            lA: 0.5,
            kA: 1.4,
            y: 0.05,
          },
          "h",
        ],
        [
          1.5,
          {
            yw: 15.9,
            tw: 0,
            oA: 0.5,
            oB: 0.5,
            rol: 0.2,
            lA: 0.1,
            kA: 0.2,
            y: 0,
            hr: 0.4,
            sq: 0.96,
          },
        ],
        [
          1.75,
          {
            rol: -0.16,
            hr: -0.45,
            oA: 0.25,
            oB: 0.25,
            pit: -0.08,
            kA: 0.4,
            kB: 0.4,
            lA: 0.2,
            lB: 0.2,
          },
        ],
        [
          1.95,
          {
            rol: 0,
            hr: 0,
            pit: 0.1,
            uA: 0.3,
            uB: 0.3,
            oA: 0.1,
            oB: 0.1,
            eA: 0,
            eB: 0,
            kA: 0,
            kB: 0,
            lA: 0,
            lB: 0,
            sq: 1.05,
          },
        ],
        [
          2.22,
          {
            pit: 1.62,
            y: DEATH_HOLD,
            uA: 0.1,
            uB: 0.1,
            sp: 0,
            kA: 0.2,
            kB: 0.2,
            sq: 1.02,
          },
          "i",
        ],
        [
          2.34,
          {
            pit: 1.42,
            y: DEATH_HOLD + 0.55,
            kA: 1.5,
            kB: 1.25,
            sp: -0.25,
            sq: 0.95,
            lA: -0.2,
            lB: -0.2,
          },
          "o",
        ],
        [
          2.5,
          {
            pit: 1.6,
            y: DEATH_HOLD,
            sp: 0,
            kA: 1.1,
            kB: 0.9,
            lA: 0,
            lB: 0,
            sq: 1,
          },
          "i",
        ],
        [
          2.75,
          {
            kA: 0.1,
            kB: 0.9,
          },
          "i",
        ],
        [
          3,
          {
            kB: 0.05,
          },
          "i",
        ],
      ],
      {
        hold: 1,
      },
    ),
    cues: [
      [0.05, "whirl", 1],
      [2.22, "thud", 1],
      [2.5, "thud", 0.4],
    ],
    ink: [[2.24, "PAT", 1]],
  },
  opera: {
    side: 0,
    cam: 0.75,
    w: 1.2,
    sink: 4.1,
    c: createClip(
      5.2,
      [
        [
          0.12,
          {
            sp: -0.35,
            uA: -0.8,
            uB: -0.8,
            oA: 0.8,
            oB: 0.8,
            hp: -0.3,
            oz: -0.3,
            sq: 0.95,
          },
          "o",
        ],
        [
          0.42,
          {
            sp: -0.12,
            uB: -0.62,
            iB: 0.8,
            eB: 1.8,
            uA: -0.6,
            oA: 0.7,
            hp: 0.25,
            oz: -0.6,
            lA: -0.3,
            kA: 0.3,
            sq: 1,
          },
        ],
        [
          0.72,
          {
            sp: 0.22,
            hp: 0.4,
            oz: -0.35,
            lA: 0.35,
            lB: -0.2,
            kA: 0.2,
          },
        ],
        [
          1.05,
          {
            uA: -2.75,
            oA: 0.35,
            eA: 0.05,
            nA: 1.1,
            sp: -0.3,
            hp: -0.5,
            sq: 1.08,
            lA: 0,
            lB: 0,
            kA: 0.1,
            kB: 0.1,
            y: 0.08,
            hy: 0,
            sd: 0.1,
          },
          "b",
        ],
        [
          1.3,
          {
            kA: 1.62,
            kB: 1.62,
            lA: 0.06,
            lB: 0.06,
            y: -0.72,
            sq: 0.93,
            sp: -0.1,
          },
          "i",
        ],
        [
          1.42,
          {
            sq: 1.02,
            sp: -0.24,
          },
          "o",
        ],
        [
          2.05,
          {
            sp: -0.32,
            hp: -0.55,
            sd: -0.12,
            uA: -2.85,
            tw: -0.2,
            rol: 0,
          },
        ],
        [
          2.3,
          {
            rol: -0.1,
            sd: -0.05,
          },
        ],
        [
          2.75,
          {
            rol: -1.52,
            y: 0.28,
            ox: -0.3,
            sp: -0.1,
            hp: -0.15,
            sd: -0.1,
            uA: -0.1,
            oA: 1.5,
            kA: 1.1,
            kB: 0.9,
            lA: 0.5,
            lB: 0.2,
            uB: -0.62,
            iB: 0.8,
            eB: 1.8,
            tw: 0,
          },
          "i",
        ],
        [
          2.86,
          {
            rol: -1.36,
            y: 0.5,
          },
          "o",
        ],
        [
          2.98,
          {
            rol: -1.52,
            y: 0.28,
          },
          "i",
        ],
        [
          3.4,
          {
            oA: 1.62,
            uA: -0.1,
            nA: 1.12,
          },
        ],
        [
          3.52,
          {
            oA: 1.5,
            uA: -0.25,
          },
        ],
        [
          3.78,
          {
            oA: 0.1,
            uA: -0.5,
            nA: 1,
            hr: 0.2,
            eA: 0,
          },
          "i",
        ],
        [
          3.86,
          {
            oA: 0.28,
          },
          "o",
        ],
        [
          3.95,
          {
            oA: 0.08,
          },
          "i",
        ],
      ],
      {
        hold: 1,
      },
    ),
    f(A, e) {
      const t = pulse(e, 1.3, 2.3) + pulse(e, 2.95, 3.6);
      A[P_armOutA] += Math.sin(e * 31) * 0.07 * t;
      A[P_elbowA] += Math.sin(e * 23) * 0.1 * t;
    },
    cues: [
      [1.3, "thud", 0.5],
      [1.05, "opera", 1],
      [2.75, "thud", 0.9],
      [3.78, "pat", 0.4],
    ],
  },
  roket: {
    side: 0,
    w: 1.3,
    big: 1,
    sink: 4,
    deep: 3.2,
    fly: 1,
    c: createClip(
      5,
      [
        [
          0,
          {
            pv: 0,
          },
        ],
        [
          0.08,
          {
            sq: 0.72,
            sp: -0.5,
            uA: -1.6,
            uB: -1.6,
            nA: 1.2,
            nB: 1.2,
            hp: 0.3,
          },
          "o",
        ],
        [
          0.3,
          {
            sq: 1.15,
            sp: -0.2,
            uA: -2.6,
            uB: -2.4,
            oA: 0.8,
            oB: 0.9,
            spr: 0.35,
          },
        ],
        [
          1.02,
          {
            uA: -2.9,
            uB: -2.9,
            oA: 0.2,
            oB: 0.2,
            spr: 0.1,
            sp: 0,
            kA: 0.2,
            kB: 0.5,
          },
        ],
        [
          1.12,
          {
            sq: 0.82,
            eA: 0,
            eB: 0,
          },
          "i",
        ],
        [
          1.3,
          {
            sq: 1.04,
          },
          "o",
        ],
        [
          1.45,
          {
            sq: 1,
          },
        ],
        [
          2.75,
          {
            spr: 0.12,
            lA: 0,
            lB: 0,
            kA: 0,
            kB: 0,
          },
        ],
        [
          2.95,
          {
            lA: 0,
            lB: 0,
            kA: 0,
            kB: 0,
            spr: 0,
            sq: 1.05,
          },
          "b",
        ],
        [
          3.35,
          {
            spr: 0,
            lA: 0,
            lB: 0,
            sq: 1,
          },
        ],
        [
          3.65,
          {
            spr: 1.1,
            lA: 0.15,
            lB: 0.15,
            kA: 0.5,
            kB: 0.5,
          },
          "i",
        ],
        [
          3.78,
          {
            spr: 0.95,
          },
          "o",
        ],
      ],
      {
        hold: 1,
      },
    ),
    f(A, e, t) {
      const s = clamp((e - 0.08) / 1.02);
      A[P_pivot] = 2.05;
      const o = 4 * s * (1 - s) * t.air;
      A[P_y] = e < 1.1 ? o - 1.72 * smoothstep(0.72, 1, s) : -1.72;
      A[P_pitch] =
        t.fall *
        (s * (Math.PI + TAU) + (e > 1.1 ? 0.16 * Math.exp(-(e - 1.1) * 5) * Math.sin((e - 1.1) * 28) : 0));
      A[P_offsetZ] = t.fall * t.far * s;
      const a = pulse(e, 1.1 + 0.1, 2.8);
      if (a > 0) {
        const c = e * 15;
        A[P_legA] += a * Math.sin(c) * 0.75;
        A[P_legB] -= a * Math.sin(c) * 0.75;
        A[P_kneeA] += a * (1 + Math.cos(c)) * 0.6;
        A[P_kneeB] += a * (1 - Math.cos(c)) * 0.6;
        A[P_legSpread] += a * 0.18;
      }
    },
    cues: [
      [0.06, "launch", 1],
      [1.1, "plunge", 1.2],
      [3.65, "pat", 0.3],
    ],
    ink: [[1.12, "GÜM", 1.3]],
  },
  balon: {
    side: 0,
    w: 1,
    sink: 4,
    deep: 0.7,
    c: createClip(
      4.9,
      [
        [
          0.12,
          {
            sq: 0.9,
            sp: 0.2,
            uA: -0.6,
            uB: -0.6,
          },
          "o",
        ],
        [
          0.3,
          {
            puf: 0.1,
            oA: 0.9,
            oB: 0.9,
            uA: 0,
            uB: 0,
            sp: -0.05,
            sq: 1,
          },
          "b",
        ],
        [
          0.5,
          {
            puf: 0.2,
            oA: 1.15,
            oB: 1.15,
            spr: 0.25,
          },
          "b",
        ],
        [
          0.74,
          {
            puf: 0.34,
            oA: 1.45,
            oB: 1.45,
            eA: 0,
            eB: 0,
            spr: 0.42,
            y: 0.5,
            hs: 1.04,
          },
          "b",
        ],
        [
          0.95,
          {
            puf: 0.36,
            y: 0.75,
            oA: 1.5,
            oB: 1.5,
          },
        ],
        [
          1.3,
          {
            puf: 0.16,
            spr: 0.2,
            oA: 1.2,
            oB: 1.2,
          },
        ],
        [
          2.2,
          {
            puf: -0.05,
            spr: 0.1,
            oA: 1.1,
            oB: 1.1,
            uA: 0,
            uB: 0,
            sz: 1,
          },
        ],
        [
          2.5,
          {
            puf: -0.06,
            sz: 0.32,
            oA: 1.45,
            oB: 1.45,
            spr: 0.3,
            sq: 1.02,
          },
        ],
      ],
      {
        hold: 1,
      },
    ),
    f(A, e, t) {
      const s = clamp((e - 0.95) / 1.3);
      const o = clamp((e - 2.25) / 1.25);
      const a = s * s * (3 - 2 * s);
      A[P_pivot] = 2;
      const c = a * TAU * 2.35;
      const r = Math.sin(s * Math.PI) * 3 + a * 1;
      if (e > 0.95) {
        A[P_offsetX] = Math.sin(c) * r;
        A[P_offsetZ] = (1 - Math.cos(c)) * r * 0.75;
        A[P_y] =
          0.75 + Math.sin(s * Math.PI) * 1.6 + 1.7 * a + Math.sin(c * 1.7) * 0.5 * Math.sin(s * Math.PI);
        A[P_roll] = -c * 1.02;
        A[P_pitch] = -Math.sin(s * Math.PI) * 1 - (EASINGS.s(clamp((e - 1.95) / 0.5)) * Math.PI) / 2;
      }
      if (o > 0) {
        const B = (1 - o) * Math.sin(o * 15);
        A[P_y] = (2.45 + 1.85) * (1 - o) - 1.85;
        A[P_offsetX] += B * 1.1;
        A[P_roll] += B * 0.55;
        A[P_pitch] = Math.max(-Math.PI / 2, A[P_pitch]);
      }
      A[P_headYaw] += Math.sin(e * 40) * 0.1 * Math.sin(s * Math.PI);
    },
    cues: [
      [0.12, "puff", 1],
      [0.32, "puff", 1.1],
      [0.55, "puff", 1.2],
      [0.95, "pfft", 1.3],
      [3.5, "pat", 0.3],
    ],
  },
  agac: {
    side: "front",
    w: 1.1,
    sink: 3.9,
    c: createClip(
      4.9,
      [
        [
          0.14,
          {
            sp: -0.2,
            uA: -0.5,
            uB: -0.5,
            sq: 0.95,
          },
          "o",
        ],
        [
          0.36,
          {
            sp: 0,
            uA: 0,
            uB: 0,
            oA: 0.02,
            oB: 0.02,
            eA: 0,
            eB: 0,
            sq: 1.07,
            hp: 0,
          },
          "b",
        ],
        [
          0.62,
          {
            rol: 0.15,
            pit: 0,
          },
        ],
        [
          0.98,
          {
            rol: -0.15,
            pit: 0.06,
          },
        ],
        [
          1.25,
          {
            rol: 0,
            pit: -0.05,
          },
        ],
        [
          2.32,
          {
            pit: -1.6,
            y: DEATH_FALL,
            sq: 1.04,
          },
          "x",
        ],
        [
          2.46,
          {
            pit: -1.42,
            y: DEATH_FALL + 0.5,
            sq: 0.97,
            uA: -0.5,
            uB: -0.5,
            oA: 0.5,
            oB: 0.5,
            lA: 0.2,
            lB: 0.2,
          },
          "o",
        ],
        [
          2.62,
          {
            pit: -Math.PI / 2,
            y: DEATH_FALL,
            sq: 1.02,
            uA: 0,
            uB: 0,
            lA: 0,
            lB: 0,
          },
          "i",
        ],
        [
          2.72,
          {
            y: DEATH_FALL + 0.1,
          },
          "o",
        ],
        [
          2.82,
          {
            y: DEATH_FALL,
            sq: 1,
            oA: 0.55,
            oB: 0.55,
          },
          "i",
        ],
      ],
      {
        hold: 1,
      },
    ),
    cues: [
      [0.4, "creak", 0.7],
      [0.8, "creak", 1],
      [1.3, "creak", 1.3],
      [2.32, "boom", 1.3],
      [2.62, "thud", 0.5],
    ],
    ink: [[2.34, "GÜM", 1.4]],
  },
  kaydi: {
    side: 0,
    cam: 0.5,
    w: 1.2,
    sink: 4,
    prop: "slipper",
    c: createClip(
      5,
      [
        [
          0.18,
          {
            lB: 0.8,
            kB: 0.5,
            lA: -0.2,
            sp: 0.05,
            uA: -0.5,
            uB: 0.5,
            oz: 0.25,
          },
        ],
        [
          0.3,
          {
            lB: 0.35,
            kB: 0,
            lA: -0.35,
            y: -0.04,
            oz: 0.5,
          },
        ],
        [
          0.46,
          {
            lB: 1.05,
            kB: 0,
            lA: 0.1,
            sp: 0.3,
            y: 0.1,
            pit: -0.35,
            pv: 1.6,
            uA: -2.3,
            uB: -1,
            oA: 1,
            oB: 1,
            oz: 1,
          },
          "q",
        ],
        [
          0.66,
          {
            lB: 0.9,
            lA: 0.75,
            kA: 0.2,
            y: 0.95,
            pit: -1.55,
            sp: 0.25,
            uA: -2.1,
            uB: -2.4,
            oA: 1.2,
            oB: 1.2,
            eA: 0.3,
            eB: 0.3,
            oz: 1.35,
          },
          "o",
        ],
        [
          0.95,
          {
            y: 1.1,
            pit: -1.62,
            hp: 0.45,
            sp: 0.25,
            lA: 0.8,
            lB: 0.9,
            oz: 1.45,
          },
        ],
        [
          1.14,
          {
            y: DEATH_FALL - 1.6,
            pit: -Math.PI / 2,
            sp: 0,
            hp: 0,
            uA: -2.7,
            uB: -2.7,
            oA: 0.7,
            oB: 0.7,
            lA: 1.1,
            lB: 1.2,
            sq: 0.94,
            oz: 1.5,
          },
          "i",
        ],
        [
          1.26,
          {
            y: DEATH_FALL - 1.15,
            lA: 0.5,
            lB: 0.5,
            sq: 1.02,
            hp: 0.3,
          },
          "o",
        ],
        [
          1.4,
          {
            y: DEATH_FALL - 1.6,
            lA: 0,
            lB: 0,
            kA: 0,
            kB: 0,
            hp: 0,
            sq: 1,
            oA: 1.15,
            oB: 1.15,
          },
          "i",
        ],
        [
          1.78,
          {
            sp: 0,
            hp: 0,
          },
        ],
        [
          1.86,
          {
            hp: 0.5,
            sp: 0.16,
            lA: 0.3,
            lB: 0.3,
          },
          "o",
        ],
        [
          2,
          {
            hp: 0,
            sp: 0,
            lA: 0,
            lB: 0,
          },
          "i",
        ],
        [
          2.35,
          {
            hp: 0.1,
            uA: -2.6,
          },
        ],
        [
          2.6,
          {
            hp: 0.75,
            sp: 0.3,
            uA: -1.6,
            eA: 0.5,
          },
        ],
        [
          3.05,
          {
            hp: 0.75,
            sp: 0.3,
            uA: -1.6,
            eA: 0.5,
          },
        ],
        [
          3.3,
          {
            hp: 0,
            sp: 0,
            uA: -2.8,
            eA: 0,
          },
          "i",
        ],
        [
          3.38,
          {
            hp: 0.1,
          },
          "o",
        ],
        [
          3.46,
          {
            hp: 0,
          },
          "i",
        ],
      ],
      {
        hold: 1,
      },
    ),
    cues: [
      [0.3, "slip", 1],
      [1.14, "boom", 1],
      [1.8, "slap", 0.8],
      [3.3, "pat", 0.3],
    ],
    ink: [
      [1.16, "KÜT", 1.2],
      [1.82, "ŞAP", 0.8],
    ],
  },
  hayalet: {
    side: "front",
    cam: 0.4,
    w: 1.2,
    sink: 4.4,
    ghost: 0.85,
    c: createClip(
      5.4,
      [
        [
          0.12,
          {
            sp: -0.3,
            hp: -0.3,
            uA: -0.7,
            uB: -0.7,
            sq: 0.95,
          },
          "o",
        ],
        [
          0.38,
          {
            hr: 0.3,
            sd: 0.1,
            uA: 0,
            uB: 0,
            kA: 0.4,
            kB: 0.4,
            lA: 0.25,
            lB: 0.25,
            y: -0.1,
            sp: 0.1,
            hp: 0.2,
          },
        ],
        [
          0.66,
          {
            y: -1.02,
            lA: 1.5,
            lB: 1.5,
            kA: 0.25,
            kB: 0.35,
            sp: 0.35,
            hp: 0.5,
            hr: 0,
            sd: 0,
            sq: 0.9,
            oz: -0.4,
          },
          "i",
        ],
        [
          0.76,
          {
            sq: 1.03,
          },
          "o",
        ],
        [
          1.05,
          {
            pit: -1.56,
            y: DEATH_FALL,
            lA: 0.1,
            lB: 0.1,
            kA: 0,
            kB: 0,
            sp: 0,
            hp: 0,
            oA: 0.3,
            oB: 0.3,
            sq: 1,
            oz: 0.5,
          },
          "i",
        ],
        [
          1.14,
          {
            y: DEATH_FALL + 0.22,
            lA: 0.4,
            lB: 0.4,
          },
          "o",
        ],
        [
          1.24,
          {
            y: DEATH_FALL,
            lA: 0,
            lB: 0,
            oA: 0.5,
            oB: 0.5,
            hr: 0.35,
          },
          "i",
        ],
      ],
      {
        hold: 1,
      },
    ),
    cues: [
      [0.66, "thud", 0.5],
      [1.05, "thud", 0.6],
      [1, "angel", 1],
    ],
  },
  kalas: {
    side: "front",
    w: 1,
    sink: 3,
    c: createClip(
      4.1,
      [
        [
          0.08,
          {
            sp: -0.35,
            hp: -0.5,
            sq: 0.92,
          },
          "o",
        ],
        [
          0.2,
          {
            sp: 0,
            hp: 0,
            uA: 0,
            uB: 0,
            oA: 0,
            oB: 0,
            eA: 0,
            eB: 0,
            sq: 1.08,
            lA: 0,
            lB: 0,
            kA: 0,
            kB: 0,
          },
          "e",
        ],
        [
          0.52,
          {
            pit: -1.58,
            y: DEATH_FALL,
            sq: 1.04,
          },
          "i",
        ],
        [
          0.74,
          {
            pit: -1.36,
            y: DEATH_FALL + 1.5,
            rol: 0.12,
          },
          "h",
        ],
        [
          0.96,
          {
            pit: -1.6,
            y: DEATH_FALL,
            rol: 0,
          },
          "q",
        ],
        [
          1.1,
          {
            pit: -1.66,
            y: DEATH_FALL + 0.62,
            rol: -0.08,
          },
          "h",
        ],
        [
          1.24,
          {
            pit: -Math.PI / 2,
            y: DEATH_FALL,
            rol: 0,
          },
          "q",
        ],
        [
          1.32,
          {
            y: DEATH_FALL + 0.16,
          },
          "h",
        ],
        [
          1.4,
          {
            y: DEATH_FALL,
          },
          "q",
        ],
        [
          1.95,
          {
            lB: 0,
            sq: 1,
          },
        ],
        [
          2.03,
          {
            lB: 0.55,
          },
          "o",
        ],
        [
          2.15,
          {
            lB: 0,
          },
          "i",
        ],
        [
          2.25,
          {
            lB: 0.3,
          },
          "o",
        ],
        [
          2.35,
          {
            lB: 0,
          },
          "i",
        ],
        [
          2.5,
          {
            oA: 0.4,
            oB: 0.4,
          },
        ],
      ],
      {
        hold: 1,
      },
    ),
    f(A, e) {
      const t = Math.exp(-(e - 0.52) * 3) * (e > 0.52 ? 1 : 0);
      A[P_headPitch] += Math.sin(e * 70) * 0.1 * t;
      A[P_squash] += Math.sin(e * 60) * 0.025 * t;
    },
    cues: [
      [0.52, "plank", 1.1],
      [0.96, "plank", 0.7],
      [1.24, "plank", 0.4],
      [1.4, "plank", 0.2],
    ],
    ink: [[0.54, "TOK", 1.2]],
  },
  akordeon: {
    side: "front",
    cam: 0.6,
    w: 1,
    big: 1,
    sink: 4,
    c: createClip(
      5,
      [
        [
          0.09,
          {
            sq: 0.15,
            sx: 0.95,
            sz: 0.95,
            uA: 0,
            uB: 0,
            oA: 0.9,
            oB: 0.9,
            nA: 0.7,
            nB: 0.7,
          },
          "i",
        ],
        [
          0.16,
          {
            sq: 0.24,
          },
          "o",
        ],
        [
          0.24,
          {
            sq: 0.15,
          },
          "i",
        ],
        [
          0.72,
          {
            sq: 0.15,
            sx: 0.95,
            sz: 0.95,
            nA: 0.7,
            nB: 0.7,
          },
        ],
        [
          0.8,
          {
            sq: 0.1,
          },
          "o",
        ],
        [
          0.96,
          {
            nA: 1,
            nB: 1,
            sq: 1.75,
            sx: 0.9,
            sz: 0.9,
            y: 0.9,
            uA: -2.8,
            uB: -2.8,
            oA: 0.1,
            oB: 0.1,
          },
          "o",
        ],
        [
          1.12,
          {
            sq: 0.6,
            sx: 1,
            sz: 1,
            y: 0,
            uA: -1,
            uB: -1,
            oA: 0.8,
            oB: 0.8,
          },
          "i",
        ],
        [
          1.28,
          {
            sq: 1.32,
          },
        ],
        [
          1.44,
          {
            sq: 0.8,
          },
        ],
        [
          1.6,
          {
            sq: 1.12,
          },
        ],
        [
          1.76,
          {
            sq: 0.96,
          },
        ],
        [
          1.95,
          {
            sq: 1,
            uA: 0,
            uB: 0,
            oA: 0.2,
            oB: 0.2,
          },
        ],
        [
          2.45,
          {
            hr: 0.3,
            rol: 0.08,
            hp: 0.1,
          },
        ],
        [
          2.62,
          {
            hr: -0.3,
            rol: -0.1,
            kA: 0.3,
            kB: 0.3,
            lA: 0.2,
            lB: 0.2,
          },
        ],
        [
          2.95,
          {
            pit: -Math.PI / 2,
            y: DEATH_FALL,
            rol: 0,
            hr: 0.1,
            lA: 0.5,
            lB: 0.3,
            kA: 0.3,
            kB: 0.1,
            sq: 1.02,
            uA: -2.4,
            uB: -2.4,
            oA: 0.9,
            oB: 0.9,
          },
          "i",
        ],
        [
          3.08,
          {
            y: DEATH_FALL + 0.35,
            lA: 0.8,
            lB: 0.7,
          },
          "o",
        ],
        [
          3.22,
          {
            y: DEATH_FALL,
            lA: 0,
            lB: 0,
            kA: 0,
            kB: 0,
            sq: 1,
          },
          "i",
        ],
      ],
      {
        hold: 1,
      },
    ),
    cues: [
      [0.09, "boom", 1],
      [0.82, "boing", 1.2],
      [2.95, "thud", 0.9],
    ],
    ink: [
      [0.1, "GÜM", 1.3],
      [0.98, "BOING", 0.9],
    ],
  },
  uyku: {
    side: 0,
    cam: 0.6,
    w: 0.8,
    sink: 4.3,
    zzz: 1.95,
    c: createClip(
      5.3,
      [
        [
          0.12,
          {
            sp: -0.2,
            sq: 0.95,
          },
          "o",
        ],
        [
          0.55,
          {
            uA: -2.95,
            uB: -2.7,
            oA: 0.35,
            oB: 0.5,
            eA: 0.2,
            eB: 1.2,
            sp: -0.35,
            hp: -0.5,
            sq: 1.1,
            sd: 0.1,
          },
        ],
        [
          0.95,
          {
            uA: -3,
            uB: -2.8,
            sp: -0.38,
            hp: -0.55,
            sq: 1.11,
            sd: 0.14,
          },
        ],
        [
          1.3,
          {
            uA: -0.3,
            uB: -0.3,
            oA: 0.1,
            oB: 0.1,
            eA: 0.3,
            eB: 0.3,
            sp: 0.35,
            hp: 0.55,
            sq: 0.95,
            kA: 0.4,
            kB: 0.4,
            lA: 0.3,
            lB: 0.3,
            y: -0.08,
            sd: 0,
          },
        ],
        [
          1.48,
          {
            hp: 0.2,
            sp: 0.2,
          },
        ],
        [
          1.82,
          {
            rol: 1.5,
            y: 0.3,
            ox: 0.4,
            lA: 0.95,
            lB: 0.75,
            kA: 1.35,
            kB: 1.15,
            uA: -1.75,
            uB: -1.75,
            iA: 0.55,
            iB: 0.5,
            eA: 1.9,
            eB: 1.9,
            sp: 0.4,
            hp: 0.25,
            sq: 1,
          },
          "i",
        ],
        [
          1.94,
          {
            y: 0.42,
            rol: 1.42,
          },
          "o",
        ],
        [
          2.06,
          {
            y: 0.3,
            rol: 1.5,
          },
          "i",
        ],
      ],
      {
        hold: 1,
      },
    ),
    f(A, e) {
      const t = smoothstep(2.1, 2.5, e);
      A[P_squash] += t * Math.sin((e - 2.1) * 4.4) * 0.035;
      A[P_scaleX] += t * Math.sin((e - 2.1) * 4.4) * 0.05;
      A[P_legB] += t * Math.sin(e * 2.2) * 0.05;
    },
    cues: [
      [0.4, "yawn", 1],
      [1.82, "thud", 0.5],
      [2.4, "snore", 1],
      [3.8, "snore", 0.8],
    ],
  },
  ekran: {
    side: 0,
    w: 0,
    lens: 1,
    sink: 9,
    c: createClip(
      3.6,
      [
        [
          0.08,
          {
            sq: 0.7,
            sp: -0.4,
            uA: -1.5,
            uB: -1.5,
          },
          "o",
        ],
        [
          0.3,
          {
            sq: 1.1,
            uA: -2.4,
            uB: -2.4,
            oA: 0.9,
            oB: 0.9,
            spr: 0.4,
            sp: 0,
          },
        ],
        [
          0.8,
          {
            oA: 1.1,
            oB: 1.1,
            uA: -2.5,
            uB: -2.5,
            spr: 0.5,
          },
        ],
        [
          0.86,
          {
            sz: 0.3,
            sx: 1.12,
            sq: 0.96,
            oA: 1,
            oB: 1,
            kA: 0.5,
            kB: 0.7,
            puf: 0.03,
          },
          "i",
        ],
        [
          1,
          {
            sz: 0.42,
            sx: 1.05,
            sq: 1,
          },
          "o",
        ],
        [
          2.3,
          {
            sz: 0.42,
            sx: 1.03,
            sq: 1.08,
            uA: -2.8,
            uB: -2.8,
            oA: 0.6,
            oB: 0.6,
          },
        ],
        [
          2.6,
          {
            sz: 1,
            sx: 1,
            uA: -2.9,
            uB: -2.9,
            oA: 0.5,
            oB: 0.5,
            spr: 0.2,
          },
          "i",
        ],
      ],
      {
        hold: 1,
      },
    ),
    cues: [[0.05, "launch", 1.2]],
    late: [
      [0.85, "slap", 2],
      [1.2, "squeak", 1],
    ],
  },
};

export const BOSS_DEATH_CLIP = {
  sink: 6.2,
  deep: 2.2,
  c: createClip(
    8,
    [
      [
        0.16,
        {
          sp: -0.4,
          hp: -0.4,
          uA: -0.9,
          uB: -0.9,
          oA: 0.9,
          oB: 0.9,
          sq: 0.94,
          oz: -0.3,
        },
        "o",
      ],
      [
        0.8,
        {
          sp: 0.15,
          hp: 0.45,
          uA: -1.3,
          uB: -1.3,
          eA: 1.3,
          eB: 1.3,
          iA: 0.3,
          iB: 0.3,
          oA: 0.1,
          oB: 0.1,
          sq: 1,
        },
      ],
      [
        1.2,
        {
          hp: 0.5,
          hy: 0.25,
        },
      ],
      [
        1.5,
        {
          hp: 0.5,
          hy: -0.25,
        },
      ],
      [
        1.75,
        {
          hp: -0.1,
          hy: 0,
          lA: 0.8,
          kA: 1.1,
          sd: -0.22,
          rol: -0.12,
          uA: -0.4,
          uB: -1.2,
          oA: 1,
          oB: 1.2,
          eA: 0.4,
          eB: 0.4,
        },
      ],
      [
        1.95,
        {
          lA: 0.25,
          kA: 0,
          sd: 0,
          rol: 0.02,
          sq: 0.95,
          oz: 0,
        },
        "i",
      ],
      [
        2.35,
        {
          lB: 0.9,
          kB: 1.2,
          lA: -0.2,
          sd: 0.25,
          rol: 0.14,
          uA: -1.2,
          uB: -0.4,
        },
      ],
      [
        2.56,
        {
          lB: 0.3,
          kB: 0,
          lA: -0.3,
          sd: 0,
          rol: -0.02,
          sq: 0.95,
          oz: 0.5,
        },
        "i",
      ],
      [
        2.9,
        {
          sd: -0.12,
          hr: 0.3,
          sp: 0.1,
          lA: 0,
          lB: 0,
          sq: 1.02,
        },
      ],
      [
        3.2,
        {
          y: -0.72,
          kA: 1.6,
          kB: 1.6,
          lA: 0.05,
          lB: 0.05,
          sq: 0.9,
          sp: 0.25,
          hp: 0.5,
          uA: -0.1,
          uB: -0.1,
          oA: 0.3,
          oB: 0.3,
        },
        "i",
      ],
      [
        3.34,
        {
          sq: 1.03,
          hr: 0,
        },
        "o",
      ],
      [
        4,
        {
          uA: -2.8,
          eA: 0.05,
          oA: 0.3,
          nA: 1.08,
          sp: -0.25,
          hp: -0.5,
          uB: -0.62,
          iB: 0.8,
          eB: 1.8,
        },
        "b",
      ],
      [
        4.65,
        {
          uA: -2.85,
          sp: -0.3,
          hp: -0.55,
          sd: 0.06,
        },
      ],
      [
        4.8,
        {
          pit: -0.04,
        },
      ],
      [
        5.45,
        {
          pit: 1.55,
          pv: 0.4,
          y: DEATH_HOLD - 0.1,
          kA: 0.1,
          kB: 0.1,
          lA: 0,
          lB: 0,
          sp: 0,
          hp: -0.15,
          uA: -2.9,
          uB: -0.8,
          eB: 0.3,
          iB: 0,
          oA: 0.3,
          sd: 0,
          sq: 1.03,
        },
        "x",
      ],
      [
        5.62,
        {
          pit: 1.45,
          y: DEATH_HOLD + 0.3,
          sq: 0.96,
          kA: 0.9,
          kB: 0.7,
        },
        "o",
      ],
      [
        5.8,
        {
          pit: 1.56,
          y: DEATH_HOLD - 0.1,
          sq: 1,
          kA: 0.1,
          kB: 0.1,
        },
        "i",
      ],
    ],
    {
      hold: 1,
    },
  ),
  f(A, e) {
    const t = pulse(e, 0.3, 1.7) * 0.5 + pulse(e, 3.9, 4.8);
    A[P_elbowA] += Math.sin(e * 26) * 0.08 * t;
    A[P_spineSide] += Math.sin((e - 3.9) * 6) * 0.09 * smoothstep(3.9, 4.2, e) * smoothstep(4.95, 4.7, e);
    A[P_headRoll] += Math.sin(e * 5) * 0.06 * smoothstep(0.2, 1, e) * smoothstep(5.4, 4.8, e);
  },
  cues: [
    [0.05, "roar", 1],
    [1.95, "boom", 0.8],
    [2.56, "boom", 0.8],
    [3.2, "boom", 1.4],
    [4, "opera", 0.7],
    [5.45, "boom", 2.6],
    [5.8, "boom", 0.9],
  ],
  ink: [
    [3.22, "GÜM", 2.2],
    [5.47, "GÜÜÜM", 3.4],
  ],
};

export const MINION_DEATH_CLIPS = {
  ucus: {
    sink: 0.82,
    deep: 1.2,
    c: createClip(
      1.4,
      [
        [
          0.05,
          {
            sq: 0.8,
            sp: -0.4,
          },
          "o",
        ],
        [
          0.2,
          {
            sq: 1.1,
            oA: 1.2,
            oB: 1.2,
            uA: -2,
            uB: -2,
            spr: 0.4,
          },
        ],
        [
          0.5,
          {
            spr: 0.2,
            lA: 0.5,
            lB: 0.3,
          },
        ],
        [
          0.7,
          {
            lA: 0,
            lB: 0,
            sp: 0,
            spr: 0.1,
            oA: 1,
            oB: 1,
          },
        ],
      ],
      {
        hold: 1,
      },
    ),
    f(A, e, t) {
      const i = clamp(e / 0.5);
      const n = clamp((e - 0.5) / 0.2);
      A[P_pivot] = 2 * (1 - n);
      const s = DEATH_FALL;
      A[P_y] = e < 0.5 ? 4 * i * (1 - i) * 2.6 + (s - 2) * i : s - 2 + 2 * n + Math.sin(n * Math.PI) * 0.5;
      A[P_pitch] = t.fall * (i * (TAU + Math.PI / 2));
      A[P_offsetZ] = t.fall * (t.far * i * 0.8 + n * 0.5);
    },
    cues: [[0.5, "pat", 0.4]],
  },
  yassi: {
    sink: 0.95,
    deep: 0.8,
    c: createClip(
      1.5,
      [
        [
          0.07,
          {
            sq: 0.14,
            sx: 0.8,
            sz: 0.8,
            oA: 0.5,
            oB: 0.5,
            nA: 0.6,
            nB: 0.6,
          },
          "i",
        ],
        [
          0.14,
          {
            sq: 0.3,
          },
          "o",
        ],
        [
          0.22,
          {
            sq: 0.14,
          },
          "i",
        ],
      ],
      {
        hold: 1,
      },
    ),
    cues: [[0.07, "pat", 0.5]],
  },
  topac: {
    sink: 0.95,
    deep: 1.2,
    c: createClip(
      1.5,
      [
        [
          0.55,
          {
            yw: 13,
            oA: 1.5,
            oB: 1.5,
            kB: 1.4,
            lB: 0.4,
          },
          "h",
        ],
        [
          0.62,
          {
            oA: 0.4,
            oB: 0.4,
            kB: 0,
            lB: 0,
            yw: 13.2,
          },
        ],
        [
          0.82,
          {
            rol: 1.55,
            y: 0.55,
            oA: 0.2,
            oB: 0.2,
          },
          "i",
        ],
        [
          0.9,
          {
            y: 0.75,
          },
          "o",
        ],
        [
          0.97,
          {
            y: 0.55,
          },
          "i",
        ],
      ],
      {
        hold: 1,
      },
    ),
    cues: [[0.82, "pat", 0.4]],
  },
  dikildi: {
    sink: 1.15,
    deep: 2.4,
    c: createClip(
      1.7,
      [
        [
          0.05,
          {
            sq: 0.8,
          },
          "o",
        ],
        [
          0.2,
          {
            uA: -2.8,
            uB: -2.8,
            sq: 1.1,
          },
        ],
        [
          0.45,
          {
            sq: 0.85,
            uA: -3,
            uB: -3,
          },
        ],
        [
          0.6,
          {
            sq: 1,
          },
          "o",
        ],
        [
          1.05,
          {
            lA: 0,
            lB: 0,
            kA: 0,
            kB: 0,
          },
        ],
        [
          1.15,
          {
            spr: 0.8,
          },
          "i",
        ],
      ],
      {
        hold: 1,
      },
    ),
    f(A, e, t) {
      const i = clamp(e / 0.45);
      A[P_pivot] = 2;
      A[P_y] = 4 * i * (1 - i) * 2.4 - 1.75 * i;
      A[P_pitch] = t.fall * i * Math.PI;
      A[P_offsetZ] = t.fall * t.far * i * 0.6;
      const n = pulse(e, 0.5, 1.1);
      const s = e * 22;
      A[P_legA] += n * Math.sin(s) * 0.8;
      A[P_legB] -= n * Math.sin(s) * 0.8;
      A[P_kneeA] += n * 0.6;
      A[P_kneeB] += n * 0.6;
    },
    cues: [[0.45, "pat", 0.5]],
  },
  devril: {
    sink: 0.85,
    deep: 1.1,
    c: createClip(
      1.4,
      [
        [
          0.06,
          {
            sp: -0.3,
            sq: 0.94,
          },
          "o",
        ],
        [
          0.14,
          {
            sp: 0,
            sq: 1.05,
            oA: 0,
            oB: 0,
          },
        ],
        [
          0.4,
          {
            pit: -1.58,
            y: DEATH_FALL,
          },
          "i",
        ],
        [
          0.52,
          {
            pit: -1.45,
            y: DEATH_FALL + 0.6,
          },
          "h",
        ],
        [
          0.64,
          {
            pit: -1.57,
            y: DEATH_FALL,
            oA: 0.6,
            oB: 0.6,
          },
          "q",
        ],
      ],
      {
        hold: 1,
      },
    ),
    front: 1,
    cues: [[0.4, "pat", 0.4]],
  },
};

export const DEATH_CLIP_NAMES = Object.keys(DEATH_CLIPS);

export const LEAP_CLIP = createClip(
  3.6,
  [
    [
      0,
      {
        y: 0,
        sq: 0.5,
        uA: -1.2,
        eA: 1.5,
        iA: 0.3,
      },
    ],
    [
      0.5,
      {
        y: 3.1,
        sq: 1.08,
        uB: -2.6,
        oB: 0.5,
        eB: 0.4,
        lA: -0.3,
        lB: -0.5,
        kA: 1,
        kB: 1.3,
      },
      "o",
    ],
    [
      0.8,
      {
        oB: 1,
        eB: 0,
        sq: 1,
      },
    ],
    [
      1.05,
      {
        oB: 0.4,
        eB: 0.6,
      },
    ],
    [
      1.3,
      {
        oB: 1,
        eB: 0,
      },
    ],
    [
      1.6,
      {
        oB: 0.2,
        uB: -0.3,
        uA: -1.3,
        eA: 1.4,
      },
    ],
    [
      1.95,
      {
        uA: -1.8,
        iA: 0.62,
        eA: 2.1,
        hp: -0.35,
      },
    ],
    [
      2.5,
      {
        uA: -1.8,
        iA: 0.62,
        eA: 2.1,
        hp: -0.4,
      },
    ],
    [
      2.8,
      {
        uA: -1.35,
        iA: 0.1,
        eA: 0.6,
        hp: 0,
      },
    ],
    [
      3.6,
      {
        y: 9,
        uA: -1.4,
        lA: -0.3,
        lB: -0.5,
        kA: 1.2,
        kB: 1,
      },
      "q",
    ],
  ],
  {
    hold: 1,
  },
);
