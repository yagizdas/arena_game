import { playVoice } from "../../audio/voices.js";
import { TAU, clamp, hash1, lerpAngle, smoothstep, wrapAngle } from "../../core/math.js";
import { CHAMPIONS } from "../../data/champions/index.js";
import { IDLE_FIDGETS, TAUNTS } from "./clips.js";
import { STATE } from "./state-flags.js";
import {
  POSE_CHANNEL_COUNT,
  P_armInA,
  P_armOutA,
  P_armOutB,
  P_elbowA,
  P_elbowB,
  P_headPitch,
  P_headRoll,
  P_headYaw,
  P_kneeA,
  P_kneeB,
  P_legA,
  P_legB,
  P_legSpread,
  P_offsetZ,
  P_pitch,
  P_pivot,
  P_roll,
  P_shoulderA,
  P_shoulderB,
  P_spinePitch,
  P_spineSide,
  P_spineTwist,
  P_squash,
  P_y,
  P_yaw,
  REST_POSE,
  sampleClip,
} from "./pose.js";

export function installAnimation(cast) {
  const { scene, still, playClip, bounce } = cast;

  function animate(f, J, y, $) {
    const v = f.s;
    const V = f.G;
    const ue = f.P;
    const re = J.flags | 0;
    const Te = f.kind === "c";
    const je = f.kind === "b";
    f.t += y;
    f.max = J.max;
    f.hpv = J.hp;
    f.flags = re;
    f.fx2 = J.fx2 | 0;
    f.me = !!J.me;
    f.champ = J.champ;
    let kt = J.x - f.px;
    let gA = J.z - f.pz;
    let ZA = Math.hypot(kt, gA);
    f.px = J.x;
    f.pz = J.z;
    f.x = J.x;
    f.z = J.z;

    if (ZA > Math.max(1.6, y * 40)) {
      ZA = kt = gA = 0;
      f.sp = 0;
      if (Te) {
        playClip(f, "tp");
      }
    }

    f.turn += (clamp(wrapAngle(J.yaw - f.yaw), -1, 1) - f.turn) * (1 - Math.exp(-10 * y));
    f.yaw = lerpAngle(f.yaw, J.yaw, 1 - Math.exp(-(je ? 6 : 15) * y));
    const mA = ZA > 1e-5 ? (kt * Math.sin(f.yaw) + gA * Math.cos(f.yaw)) / ZA : 1;
    const aA = y > 0 ? ZA / y / v : 0;
    const before = f.sp;
    f.sp += (aA - f.sp) * (1 - Math.exp(-14 * y));
    // smoothed acceleration: the body leans into a start and back into a stop
    f.accel =
      (f.accel || 0) +
      (clamp((f.sp - before) / Math.max(y, 0.004) / 40, -1, 1) - (f.accel || 0)) * (1 - Math.exp(-9 * y));
    const lA = !!(re & 2);
    const tA = !!(re & 32);
    const $A = !!(re & 16);
    const Ke = re & 1 || tA;
    const ht = smoothstep(0.5, 2.4, f.sp) * (lA || tA ? 0 : 1);
    f.w += (ht - f.w) * (1 - Math.exp(-16 * y));
    f.stun += ((lA ? 1 : 0) - f.stun) * (1 - Math.exp(-14 * y));
    f.rec += (($A ? 1 : 0) - f.rec) * (1 - Math.exp(-7 * y));
    f.flash = Math.max(0, f.flash - y * 5);
    f.gold += ((re & 8 ? 1 : 0) - f.gold) * Math.min(1, y * 4);
    f.cold += ((re & 64 ? 1 : 0) - f.cold) * Math.min(1, y * 8);
    f.alpha += ((re & 4 ? 0.36 : f.fx2 & STATE.hidden ? 0.55 : 1) - f.alpha) * Math.min(1, y * 9);

    if (!(re & 4) && !(f.fx2 & STATE.hidden) && f.alpha > 0.985) {
      f.alpha = 1;
    }

    f.ring = Math.min(1, f.ring + y * 4);
    V.set(REST_POSE);

    if (!still || Ke) {
      const it = Math.sin(f.t * (je ? 1.1 : 1.9));
      V[P_squash] += it * 0.012;
      V[P_shoulderA] += it * 0.03;
      V[P_shoulderB] -= it * 0.03;
      V[P_armOutA] += it * 0.02;
      V[P_armOutB] += it * 0.02;
      V[P_spineSide] += Math.sin(f.t * 0.7) * 0.035 * (1 - f.w);
      V[P_roll] += Math.sin(f.t * 0.7) * 0.012 * (1 - f.w);
    }

    if (Te || je) {
      V[P_elbowA] += 0.15;
      V[P_elbowB] += 0.15;
      // ready to move: knees loose, one foot ahead, weight drifting from leg to leg
      const calm = (1 - f.w) * (1 - f.rec);
      const drift = Math.sin(f.t * 0.62 + f.seed * 20);
      const breath = Math.sin(f.t * 1.9);
      f.shift = (f.shift || 0) + (clamp(drift * 1.7, -1, 1) * calm - (f.shift || 0)) * (1 - Math.exp(-3 * y));
      V[P_legA] += 0.13 * calm;
      V[P_legB] -= 0.12 * calm;
      V[P_kneeA] += (0.2 + 0.12 * Math.max(0, f.shift)) * calm;
      V[P_kneeB] += (0.2 + 0.12 * Math.max(0, -f.shift)) * calm;
      V[P_legSpread] += 0.1 * calm;
      V[P_spinePitch] += (0.05 + breath * 0.022) * calm;
      V[P_headPitch] -= (0.03 + Math.sin(f.t * 1.9 - 0.6) * 0.025) * calm;
      V[P_spineTwist] += Math.sin(f.t * 0.62 + f.seed * 20 - 0.7) * 0.06 * calm;
      V[P_armOutA] += (0.1 + Math.sin(f.t * 1.9 - 0.9) * 0.03) * calm;
      V[P_armOutB] += (0.1 + Math.sin(f.t * 1.9 - 1.1) * 0.03) * calm;
      V[P_elbowA] += (0.22 + Math.sin(f.t * 1.9 - 1.4) * 0.05) * calm;
      V[P_elbowB] += (0.22 + Math.sin(f.t * 1.9 - 1.6) * 0.05) * calm;
    }

    if (f.w > 0.01) {
      const rig = Te || je;
      const it = Math.max(f.sp, 0.01);
      const fast = smoothstep(0, 7, it);
      // champions have a knee and an ankle; minions keep the small steps of their own skeleton
      const zt = rig ? 0.32 + 0.56 * fast : 0.34 + 0.46 * fast;
      const St = rig ? 0.98 : 1.4;
      const zA = St * Math.sin(zt);
      const Ai = je ? 0.5 : 0.5 - (rig ? 0.13 : 0.11) * smoothstep(4, 12, it);
      const rs = (2 * zA) / Ai;
      f.ph = (f.ph + ((ZA / v) * Math.sign(mA || 1)) / rs + 10) % 1;
      let yn = St * (1 - Math.cos(zt));
      for (const T of [0, 1]) {
        const q = (f.ph + T * 0.5) % 1;
        const we = q < Ai;
        const Ge = we ? q / Ai : (q - Ai) / (1 - Ai);
        const ne = Ge * Ge * (3 - 2 * Ge);
        const Ie = we ? zA * (1 - 2 * Ge) : zA * (2 * ne - 1);
        const Se = we ? 0 : Math.sin(Ge * Math.PI);
        let ke = Math.asin(Ie / St) + Se * 0.42 * (0.5 + zt);
        let ce = we
          ? 0.06 + 0.1 * Math.sin(Ge * Math.PI)
          : Math.sin(Math.min(1, Ge * 1.25) * Math.PI) * (0.55 + zt * 0.9);
        if (rig) {
          // land on a soft knee, push off straight, fold the leg on its way forward
          const fold = Math.sin(Math.min(1, Ge * 1.18) ** 0.8 * Math.PI);
          ke =
            Math.asin(clamp(Ie / St, -1, 1)) +
            (we ? 0.16 * Math.sin(Ge * Math.PI) : Se * (0.2 + 0.34 * fast));
          ce = we
            ? 0.16 + 0.34 * Math.sin(Math.min(1, Ge * 1.5) * Math.PI) * (0.5 + 0.5 * fast)
            : 0.16 + Math.max(0, fold) * (0.7 + 0.95 * fast);
        }
        V[P_legA + T] += (ke - V[P_legA + T]) * f.w;
        V[P_kneeA + T] += (ce - V[P_kneeA + T]) * f.w;
        if (we) {
          yn = St * (1 - Math.cos(Math.asin(Ie / St)));
        }
        const pe = (T ? 1 : -1) * Math.cos(f.ph * TAU);
        if (rig) {
          // the arm is a pendulum: the forearm folds as it comes forward, a beat late
          const late = (T ? 1 : -1) * Math.cos((f.ph - 0.07) * TAU);
          V[P_shoulderA + T] += (0.1 + pe * (0.42 + 0.5 * fast)) * f.w;
          V[P_elbowA + T] += (0.5 + 0.55 * fast - late * (0.25 + 0.3 * fast)) * f.w;
          V[P_armInA + T] += (0.12 - late * 0.16) * fast * f.w;
          V[P_armOutA + T] += (0.12 + 0.05 * late) * f.w;
        } else {
          V[P_shoulderA + T] += (-0.12 + pe * (0.5 + 0.55 * zt)) * f.w;
          V[P_elbowA + T] += (0.55 + 0.75 * zt + pe * -0.2) * f.w;
          V[P_armOutA + T] += 0.08 * f.w;
        }
      }
      const dn = Math.cos(f.ph * TAU);
      const I = f.ph % 0.5;
      const K = I > Ai ? Math.sin(((I - Ai) / (0.5 - Ai)) * Math.PI) * (rig ? 0.2 : 0.13) : 0;
      V[P_y] += ((rig ? 0 : -yn) + K) * f.w;
      V[P_spineTwist] += -dn * (rig ? 0.24 + 0.14 * fast : 0.2) * f.w;
      V[P_roll] += Math.sin(f.ph * TAU) * (f.kind === "m" ? 0.1 : 0.05) * f.w;
      V[P_spineSide] += rig ? Math.sin((f.ph - 0.06) * TAU) * -0.07 * f.w : 0;
      V[P_spinePitch] +=
        ((rig ? 0.08 + 0.2 * fast * Math.sign(mA) : 0.05 + 0.13 * zt * Math.sign(mA)) +
          (rig ? 0.05 : 0.02) * Math.cos((f.ph - 0.05) * TAU * 2)) *
        f.w;
      V[P_headYaw] += dn * (rig ? 0.16 : 0.1) * f.w;
      V[P_headPitch] -= (0.06 + (rig ? 0.12 * fast + 0.045 * Math.cos((f.ph - 0.1) * TAU * 2) : 0)) * f.w;
      V[P_squash] += 0.025 * Math.cos(f.ph * TAU * 2 + 2.4) * f.w;
      const Y = Math.floor(f.ph * 2);
      if (Y !== f.half) {
        f.half = Y;
        if (f.w > 0.6 && (je || (Te && f.n++ % 2 === 0))) {
          playVoice(scene, je ? "stomp" : "step", f.x, 0, f.z, v);
        }
      }
    }

    V[P_roll] -= f.turn * 0.3 * f.w;
    V[P_spineSide] -= f.turn * 0.12 * f.w;
    // eyes first, then shoulders, hips last
    V[P_spineTwist] += f.turn * 0.42;
    V[P_spinePitch] += f.accel * 0.3;
    V[P_headPitch] -= f.accel * 0.18;
    V[P_headYaw] += clamp(f.turn * 0.7, -0.5, 0.5);

    if (re & 64) {
      V[P_spinePitch] += 0.16;
      V[P_headPitch] -= 0.1;
      V[P_shoulderA] += 0.1;
      V[P_shoulderB] += 0.1;
    }

    if (re & 4) {
      V[P_spinePitch] += 0.34;
      V[P_y] -= 0.16;
      V[P_kneeA] += 0.35;
      V[P_kneeB] += 0.35;
      V[P_legA] += 0.3;
      V[P_legB] += 0.3;
      V[P_shoulderA] -= 0.9;
      V[P_shoulderB] -= 0.9;
      V[P_elbowA] += 0.9;
      V[P_elbowB] += 0.9;
      V[P_headPitch] -= 0.2;
    }

    if (Te && $) {
      let it = 8;
      let zt = 0;
      for (const zA of $) {
        if (zA.team !== f.team && zA.id !== f.id) {
          const Ai = zA.x - f.x;
          const rs = zA.z - f.z;
          const yn = Math.hypot(Ai, rs);
          if (yn < it) {
            it = yn;
            zt = wrapAngle(Math.atan2(Ai, rs) - f.yaw);
          }
        }
      }
      const St = Math.abs(zt) < 1.9 && it < 8 ? clamp(zt, -0.95, 0.95) : 0;
      f.hy += (St - f.hy) * (1 - Math.exp(-6 * y));
      V[P_headYaw] += f.hy * (1 - f.stun);
    }

    if (J.aseq !== f.aseq) {
      if (f.aseq !== undefined && !(Te && f.clip && !f.low && f.clip.land)) {
        f.n++;
        const it = Te ? CHAMPIONS[f.champ]?.range > 3 && !(re & 16384) : !!J.rng;
        const zt = it
          ? "toss"
          : Te && f.champ === "berkay" && re & 16384
            ? "kilic"
            : je
              ? f.n % 2
                ? "smash"
                : "hook"
              : Te
                ? ["jab", "jab", "hook", "jab", "upper", "hook", "smash"][f.n % 7]
                : ["jab", "hook", "jab", "smash"][(f.n + f.id) % 4];
        playClip(f, zt, it ? false : f.n % 2 === 0);
        if (Te && !it) {
          const form = re & 16384 && (f.champ === "berkay" || f.champ === "mehmet") ? "2" : "";
          playVoice(scene, `a_${f.champ}${form}`, f.x, 0, f.z, 0.7);
        }
        f.slow = je ? 0.62 : 1;
      }
      f.aseq = J.aseq;
    }

    if (J.cseq !== f.cseq) {
      if (f.cseq !== undefined && je) {
        playClip(f, "star");
        f.slow = 0.64;
      }
      f.cseq = J.cseq;
    }

    const pi = f.clip && !f.low;

    if (J.pose === "show" || (cast.lastDeathClip >= 0 && cast.lastDeathClip === f.team && Te)) {
      if (!f.clip && (f.next -= y) <= 0) {
        f.next = J.pose === "show" ? 1.6 + hash1(f.t) * 2.4 : 0.1;
        f.pick = ((f.pick ?? Math.floor(f.seed * 7)) + 1) % TAUNTS.length;
        playClip(
          f,
          cast.lastDeathClip >= 0 ? ["leap", "halay", "clap", "halay"][f.pick % 4] : TAUNTS[f.pick],
          f.pick % 2 === 1,
        );
      }
    } else if (cast.lastDeathClip >= 0 && cast.lastDeathClip !== f.team && f.team < 2) {
      V[P_spinePitch] += 0.3;
      V[P_headPitch] += 0.5;
      V[P_shoulderA] = V[P_shoulderB] = -0.1;
      V[P_elbowA] = V[P_elbowB] = 0;
      V[P_spineSide] += Math.sin(f.t * 2.2) * 0.06;
      V[P_headYaw] += Math.sin(f.t * 3.4) * 0.25;
    } else if (!still && Te && !f.clip && f.w < 0.05 && !lA && !$A && (f.next -= y) <= 0) {
      f.next = 5 + hash1(f.t) * 7;
      playClip(f, IDLE_FIDGETS[Math.floor(hash1(f.t + 3) * IDLE_FIDGETS.length)], hash1(f.t + 1) > 0.5, true);
    }

    if (f.clip && f.low && (Ke || lA || $A) && f.name !== "born" && f.ct > 0.1) {
      f.ct = Math.max(f.ct, f.clip.d - 0.2);
    }

    if (lA && !pi) {
      const it = f.stun;
      const zt = f.t * 5.2;
      V[P_spineSide] += Math.sin(zt) * 0.2 * it;
      V[P_spinePitch] += (0.12 + Math.cos(zt) * 0.16) * it;
      V[P_headRoll] += Math.sin(zt + 0.9) * 0.32 * it;
      V[P_headPitch] += Math.cos(zt + 0.9) * 0.26 * it;
      V[P_kneeA] += (0.35 + 0.2 * Math.sin(zt)) * it;
      V[P_kneeB] += (0.35 - 0.2 * Math.sin(zt)) * it;
      V[P_legA] += 0.22 * it;
      V[P_legB] += 0.22 * it;
      V[P_y] -= 0.08 * it;
      V[P_shoulderA] += 0.3 * it * Math.sin(zt + 1);
      V[P_shoulderB] -= 0.3 * it * Math.sin(zt + 1);
      V[P_elbowA] *= 1 - 0.7 * it;
      V[P_elbowB] *= 1 - 0.7 * it;
    }

    if ($A || f.rec > 0.02) {
      const it = f.rec;
      const zt = smoothstep(0.35, 0.8, Math.sin(f.t * 1.9));
      V[P_y] += (-1.03 - V[P_y]) * it;
      V[P_legA] += (1.52 - V[P_legA]) * it;
      V[P_legB] += (1.42 - V[P_legB]) * it;
      V[P_kneeA] += (0.35 - V[P_kneeA]) * it;
      V[P_kneeB] += (0.18 - V[P_kneeB]) * it;
      V[P_legSpread] += 0.2 * it;
      V[P_spinePitch] += (-0.1 - 0.1 * zt) * it;
      V[P_headPitch] -= 0.42 * zt * it;
      V[P_shoulderA] += (-0.95 - 0.85 * zt - V[P_shoulderA]) * it;
      V[P_armInA] += (0.3 + 0.32 * zt) * it;
      V[P_elbowA] += (1.35 + 0.75 * zt - V[P_elbowA]) * it;
      V[P_shoulderB] += (0.55 - V[P_shoulderB]) * it;
      V[P_armOutB] += 0.25 * it;
      V[P_elbowB] *= 1 - it;
      V[P_legB] += Math.sin(f.t * 6) * 0.07 * it;
    }

    if (tA) {
      const it = mA < -0.2 || lA;
      const zt = (J.y || 0) > 0.05;
      f.away += (1 - f.away) * (1 - Math.exp(-22 * y));
      const St = f.away;
      if (it) {
        V[P_pitch] -= 0.55 * St;
        V[P_spinePitch] += 0.3 * St;
        V[P_shoulderA] += (-1.5 - V[P_shoulderA]) * St;
        V[P_shoulderB] += (-1.5 - V[P_shoulderB]) * St;
        V[P_elbowA] *= 0.2;
        V[P_elbowB] *= 0.2;
        V[P_legA] += 0.9 * St;
        V[P_legB] += 0.75 * St;
        V[P_y] += 0.45 * St;
        V[P_headPitch] += 0.3 * St;
      } else if (zt) {
        const zA = clamp(((J.y - f.uy) / Math.max(y, 0.001)) * 0.12 + 0.5);
        const Ai = 1 - zA;
        V[P_pivot] = 2;
        V[P_pitch] += (0.15 + 1.25 * Ai) * St;
        V[P_shoulderA] += (-2.7 - V[P_shoulderA]) * St;
        V[P_shoulderB] += (-2.7 - V[P_shoulderB]) * St;
        V[P_armOutA] += 0.75 * St;
        V[P_armOutB] += 0.75 * St;
        V[P_legSpread] += 0.42 * St;
        V[P_kneeA] += 0.7 * St;
        V[P_kneeB] += 0.7 * St;
        V[P_spinePitch] -= 0.35 * St;
        V[P_headPitch] -= 0.4 * St;
        V[P_squash] += 0.06 * St;
      } else {
        V[P_pitch] += 0.5 * St;
        V[P_spinePitch] += 0.12 * St;
        V[P_shoulderA] += (1.15 - V[P_shoulderA]) * St;
        V[P_shoulderB] += (1.15 - V[P_shoulderB]) * St;
        V[P_armOutA] += 0.25 * St;
        V[P_armOutB] += 0.25 * St;
        V[P_elbowA] = V[P_elbowB] = 0.1;
        const zA = f.t * 26;
        V[P_legA] += (0.35 + Math.sin(zA) * 0.85) * St;
        V[P_legB] += (0.35 - Math.sin(zA) * 0.85) * St;
        V[P_kneeA] += (0.6 + Math.cos(zA) * 0.5) * St;
        V[P_kneeB] += (0.6 - Math.cos(zA) * 0.5) * St;
        V[P_headPitch] -= 0.35 * St;
        V[P_squash] += 0.06 * St;
      }
    } else {
      f.away = 0;
    }

    if ((f.uy || 0) > 0.35 && (J.y || 0) < 0.12) {
      bounce(f, -9);
      playVoice(scene, "land", f.x, 0, f.z, 1.4);
      f.uy = 0;
    }

    f.uy = J.y || 0;
    f.y = J.y || 0;

    if (f.clip) {
      f.ct += y * (f.slow || 1);
      const it = f.clip;
      if (it.land && f.ct >= it.land && f.ct - y * (f.slow || 1) < it.land) {
        playVoice(scene, je ? "boom" : "land", f.x, 0, f.z, je ? 1.3 : f.kind === "m" ? 0.3 : 0.9);
      }
      if (f.ct >= it.d) {
        if (it.wrap) {
          ue[P_yaw] = 0;
        }
        f.clip = null;
        f.slow = 1;
      } else {
        f.low;
        const zt = 1;
        const St = V[P_legA];
        const zA = V[P_legB];
        const Ai = V[P_kneeA];
        const rs = V[P_kneeB];
        const yn = V[P_y];
        const lunge = V[P_offsetZ];
        const bow = V[P_spinePitch];
        const twist = V[P_spineTwist];
        sampleClip(it, f.ct, V, f.cm, zt);
        if ((Te || je) && !f.low && !it.legs && !it.land) {
          // the feet answer the upper body: step into a strike, sit back in a wind-up
          const reach = clamp((V[P_offsetZ] - lunge) * 1.5 + (V[P_spinePitch] - bow) * 0.75, -0.55, 0.85);
          const turn = clamp(V[P_spineTwist] - twist, -1.2, 1.2);
          const lead = f.cm ? 1 : 0;
          V[P_legA + 1 - lead] += reach * 0.75 + Math.abs(turn) * 0.16;
          V[P_kneeA + 1 - lead] += 0.12 + Math.max(0, reach) * 0.7 + Math.abs(turn) * 0.12;
          V[P_legA + lead] -= reach * 0.55 + Math.abs(turn) * 0.14;
          V[P_kneeA + lead] += 0.1 + Math.max(0, -reach) * 0.8 + Math.max(0, reach) * 0.22;
          V[P_yaw] += turn * 0.2;
        }
        if (f.w > 0.02) {
          const dn = f.w;
          V[P_legA] += (St - V[P_legA]) * dn;
          V[P_legB] += (zA - V[P_legB]) * dn;
          V[P_kneeA] += (Ai - V[P_kneeA]) * dn;
          V[P_kneeB] += (rs - V[P_kneeB]) * dn;
          if (!it.land) {
            V[P_y] += (yn - V[P_y]) * dn;
          }
        }
      }
    }

    f.bv += (-f.b * 420 - f.bv * 17) * y;
    f.b += f.bv * y;
    f.fv += (-f.fp * 260 - f.fv * 15) * y;
    f.fp += f.fv * y;
    f.frv = (f.frv || 0) + (-f.fr * 260 - (f.frv || 0) * 15) * y;
    f.fr += f.frv * y;
    V[P_squash] = Math.max(0.3, V[P_squash] + clamp(f.b, -0.4, 0.4));
    V[P_spinePitch] += f.fp;
    V[P_spineSide] += f.fr;
    V[P_headPitch] += f.fp * 0.8;
    // ease into a new clip instead of snapping to its first pose
    f.blend = f.clip ? Math.min(1, (f.blendOf === f.clip ? f.blend : 0.25) + y * 9) : 1;
    f.blendOf = f.clip;
    const un = 1 - Math.exp(-(f.clip ? 18 + 34 * f.blend : 16) * y);
    const kn = 1 - (1 - un) * (1 - f.w);

    for (let it = 0; it < POSE_CHANNEL_COUNT; it++) {
      ue[it] +=
        (V[it] - ue[it]) *
        (it === P_legA || it === P_legB || it === P_kneeA || it === P_kneeB || it === P_y ? kn : un);
    }

    ue[P_pivot] = V[P_pivot];
  }

  Object.assign(cast, {
    animate,
  });
}
