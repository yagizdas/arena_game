import { Color, Euler, Matrix4, Quaternion, Vector3 } from "three";
import { createRig, disposeRig, drawRig } from "./champion-rig.js";
import { CLIPS } from "./clips.js";
import {
  P_armOutA,
  P_armOutB,
  P_elbowA,
  P_elbowB,
  P_headPitch,
  P_headYaw,
  P_kneeA,
  P_kneeB,
  P_legA,
  P_legB,
  P_offsetZ,
  P_pitch,
  P_pivot,
  P_roll,
  P_shoulderA,
  P_shoulderB,
  P_spinePitch,
  P_spineTwist,
  P_squash,
  P_y,
  P_yaw,
  REST_POSE,
  sampleClip,
} from "./pose.js";
import { STATE } from "./state-flags.js";

// Evil versions of the characters. Same skeleton, but every one has its own build, colours,
// gear, walk and attacks. `mood` recolours the body [r, g, b, how much], `glow` lights the rim.
const LOOKS = {
  // a hollow, violet Kaan with horns
  yuttum: {
    champ: "kaan",
    size: [0.98, 1.12, 0.98],
    mood: [0.22, 0.1, 0.42, 0.8],
    glow: [0.62, 0.15, 1, 0.6],
    gear: [
      ["boynuz", "head"],
      ["kirmizigoz", "head"],
    ],
    hits: ["jab", "hook"],
    move: "star",
    hunch: 0.3,
    arms: 0.35,
    pace: 7.5,
  },
  // the curly head from the covers, with headphones and two records in the air
  kaset: {
    champ: "emre",
    size: [1.14, 1.0, 1.14],
    mood: [0.62, 0.3, 0.16, 0.4],
    glow: [1, 0.55, 0.1, 0.55],
    gear: [
      ["kivircik", "head"],
      ["plaklar", "orbit"],
    ],
    hits: ["toss", "cone"],
    move: "ring",
    hunch: 0,
    arms: 0.55,
    pace: 9.5,
    dance: 1,
  },
  // tall, thin and lit from the inside
  neon: {
    champ: "bora",
    size: [0.94, 1.18, 0.94],
    mood: [0.1, 0.17, 0.5, 0.85],
    glow: [0.2, 0.95, 1, 0.75],
    gear: [
      ["vizor", "head"],
      ["zirh", "body"],
    ],
    hits: ["jab", "upper"],
    move: "fan",
    hunch: 0.08,
    arms: 0.18,
    pace: 8,
    rifle: 1,
  },
  // the doctor who did not leave the exam room in time
  plak: {
    champ: "cihan",
    size: [1.0, 1.06, 1.0],
    mood: [0.42, 0.66, 0.3, 0.66],
    glow: [0.45, 1, 0.25, 0.55],
    gear: [
      ["maske", "head"],
      ["kirmizigoz", "head"],
    ],
    hits: ["igne", "hook"],
    move: "toss",
    hunch: 0.42,
    arms: 0.12,
    reach: 1,
    pace: 5.5,
    needle: 1,
  },
  // wide, black and cracked, fire underneath
  araba: {
    champ: "ozan",
    size: [1.32, 1.06, 1.32],
    mood: [0.13, 0.05, 0.045, 0.95],
    glow: [1, 0.3, 0.04, 0.75],
    gear: [
      ["lav", "body"],
      ["tac", "head"],
    ],
    hits: ["hook", "smash"],
    move: "smash",
    hunch: 0.2,
    arms: 0.7,
    pace: 6.2,
  },
};

const euler = new Euler(0, 0, 0, "YXZ");
const turn = new Quaternion();
const position = new Vector3();
const scale = new Vector3();
const tint = new Color("#ffffff");

export function createBoss(scene, key, unit) {
  const look = LOOKS[key] || LOOKS.yuttum;
  const rig = createRig(scene, look.champ);
  rig.moodColor = look.mood;
  rig.glow = [...look.glow];
  rig.gear = look.gear;
  rig.needle = look.needle;
  rig.U.uMood.value.set(...look.mood);
  const actor = {
    P: Float32Array.from(REST_POSE),
    champ: look.champ,
    kind: "b",
    s: 1,
    flags: 0,
    fx2: 0,
    alpha: 1,
    gold: 0,
    cold: 0,
    tint,
    stun: 0,
    rec: 0,
  };
  const root = new Matrix4();
  const goal = Float32Array.from(REST_POSE);
  let clip = null;
  let at = 0;
  let speed = 1;
  let time = unit.id * 1.7;
  let aseq = unit.aseq;
  let cseq = unit.cseq;
  let hits = 0;

  const play = (name, seconds) => {
    clip = CLIPS[name] || CLIPS.hook;
    actor.name = name;
    at = 0;
    speed = clip.d / seconds;
  };

  return {
    draw(u, dt, { yaw, walk, flash, size, stun }) {
      time += dt;
      if (u.aseq !== aseq) {
        aseq = u.aseq;
        play(look.hits[hits++ % 2], 0.62);
      }
      if (u.cseq !== cseq) {
        cseq = u.cseq;
        play(look.move, 1.15);
      }
      const step = time * look.pace;
      const stride = Math.sin(step) * walk;
      const breath = Math.sin(time * 2.1);
      goal.set(REST_POSE);
      goal[P_legA] = stride * 0.75;
      goal[P_legB] = -stride * 0.75;
      goal[P_kneeA] = Math.max(0, Math.cos(step)) * 0.8 * walk;
      goal[P_kneeB] = Math.max(0, -Math.cos(step)) * 0.8 * walk;
      goal[P_shoulderA] = -stride * 0.6 + breath * 0.05 - (look.reach ? 1.25 : 0);
      goal[P_shoulderB] = stride * 0.6 - breath * 0.05 - (look.reach ? 1.05 : 0);
      goal[P_armOutA] = look.arms + breath * 0.04;
      goal[P_armOutB] = look.arms + breath * 0.04;
      goal[P_elbowA] = 0.45;
      goal[P_elbowB] = 0.45;
      goal[P_spinePitch] = look.hunch + 0.1 * walk + breath * 0.025;
      goal[P_headPitch] = -look.hunch * 0.75;
      goal[P_headYaw] = Math.sin(time * 0.9) * 0.28;
      goal[P_roll] = Math.cos(step) * 0.07 * walk;
      goal[P_y] = Math.abs(Math.cos(step)) * 0.1 * walk;
      goal[P_squash] = 1 + breath * 0.012;
      if (look.dance && walk < 0.3) {
        const beat = time * 7.4;
        goal[P_y] += Math.abs(Math.sin(beat)) * 0.09;
        goal[P_headPitch] += Math.sin(beat * 2) * 0.16;
        goal[P_spineTwist] = Math.sin(beat) * 0.2;
        goal[P_shoulderB] = -2.1 + Math.sin(beat * 2) * 0.2;
        goal[P_elbowB] = 1.5;
      }
      if (clip) {
        at += dt * speed;
        if (at >= clip.d) {
          clip = null;
        } else {
          sampleClip(clip, at, goal, hits % 2 === 0);
        }
      }
      const pose = actor.P;
      const k = 1 - Math.exp(-dt * (clip ? 26 : 13));
      for (let i = 0; i < goal.length; i++) {
        pose[i] += (goal[i] - pose[i]) * k;
      }
      pose[P_pivot] = goal[P_pivot];
      actor.clip = clip;
      actor.ct = at;
      actor.x = u.x;
      actor.y = u.y;
      actor.z = u.z;
      actor.yaw = yaw;
      actor.w = walk;
      actor.flash = flash;
      actor.fx2 = look.rifle && clip && at < clip.d * 0.7 ? STATE.rifle : 0;
      // the rim breathes, and flares up during the big attack
      rig.glow[3] = look.glow[3] * (0.8 + 0.25 * Math.sin(time * 3.1)) * (clip && speed < 1.1 ? 1.8 : 1);

      const big = (u.kind === "b" ? 0.98 : 0.68) * size;
      actor.s = big;
      euler.set(pose[P_pitch] + stun, yaw + pose[P_yaw], pose[P_roll]);
      turn.setFromEuler(euler);
      position.set(
        u.x + Math.sin(yaw) * pose[P_offsetZ] * big,
        u.y + (pose[P_y] + pose[P_pivot]) * big,
        u.z + Math.cos(yaw) * pose[P_offsetZ] * big,
      );
      const wide = 1 / Math.sqrt(Math.max(0.2, pose[P_squash]));
      root
        .compose(
          position,
          turn,
          scale.set(
            Math.max(1e-3, big * look.size[0] * wide),
            Math.max(1e-3, big * look.size[1] * pose[P_squash]),
            Math.max(1e-3, big * look.size[2] * wide),
          ),
        )
        .multiply(new Matrix4().makeTranslation(0, -pose[P_pivot], 0));
      drawRig(rig, actor, root, dt);
    },
    dispose: () => disposeRig(rig),
  };
}
