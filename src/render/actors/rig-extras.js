import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { attachAccessory, spring } from "./champion-rig.js";
import { STATE } from "./state-flags.js";
import { VIEW } from "../view.js";

// Everything a character holds, wears or drags along because of a skill, plus the
// colour of its body while a state lasts. Called once per frame from drawRig.
const matrix = new Matrix4();
const step = new Matrix4();
const position = new Vector3();
const scale = new Vector3();
const turn = new Quaternion();
const euler = new Euler(0, 0, 0, "YXZ");

const MOODS = {
  xray: [0.08, 0.2, 0.34, 0.95],
  cheats: [0.35, 1, 0.45, 0.22],
  none: [0, 0, 0, 0],
};
const GLOWS = {
  xray: [0.3, 0.7, 1, 0.45],
  cheats: [0.25, 1, 0.4, 0.8],
  rush: [1, 0.35, 0.65, 0.35],
  rifle: [0.3, 0.55, 1, 0.25],
  none: [0, 0, 0, 0],
};

const approach = (vector, goal, k) => {
  // keep the colour of a mood that is fading out, only its strength goes to zero
  if (goal[3] > 0) {
    vector.x += (goal[0] - vector.x) * k;
    vector.y += (goal[1] - vector.y) * k;
    vector.z += (goal[2] - vector.z) * k;
  }
  vector.w += (goal[3] - vector.w) * k;
};

/** Hand of a rig: side 0 is the right hand. Item points along +y, tilted forward by `tilt`. */
const inHand = (rig, side, tilt, size = 1) =>
  matrix
    .copy(rig.U.uB.value[side ? 11 : 8])
    .multiply(step.makeTranslation(side ? 0.69 : -0.69, 0.74, 0.1))
    .multiply(step.makeRotationX(tilt))
    .multiply(step.makeScale(size, size, size));

const onGround = (x, y, z, yaw, size) =>
  matrix.compose(position.set(x, y, z), turn.setFromEuler(euler.set(0, yaw, 0)), scale.setScalar(size));

export function drawExtras(rig, actor, { M0, dt, dead, form, hidden }) {
  const f2 = dead || hidden ? 0 : actor.fx2 | 0;
  const clip = dead || hidden || !actor.clip ? "" : actor.name;
  const ct = actor.ct || 0;
  const champ = actor.champ;
  const B = rig.U.uB.value;
  const k = Math.min(1, dt * 9);
  const has = (bit) => (f2 & bit) !== 0;

  const mood = has(STATE.xray) ? "xray" : has(STATE.cheats) ? "cheats" : "none";
  approach(rig.U.uMood.value, rig.moodColor || MOODS[mood], k);
  approach(
    rig.U.uGlow.value,
    rig.glow ||
      GLOWS[
        has(STATE.xray)
          ? "xray"
          : has(STATE.cheats)
            ? "cheats"
            : has(STATE.rush)
              ? "rush"
              : has(STATE.rifle)
                ? "rifle"
                : "none"
      ],
    k,
  );

  const bones = has(STATE.xray);
  if (bones || rig.acc.kafatasi) {
    attachAccessory(rig, "kafatasi", B[5], bones);
    attachAccessory(rig, "kemikler", B[4], bones);
    attachAccessory(rig, "kolkemigi", B[6], bones);
    attachAccessory(rig, "kolkemigi2", matrix.copy(B[9]).multiply(step.makeScale(-1, 1, 1)), bones);
  }

  if (champ === "bora") {
    const on = has(STATE.rifle) || (clip === "cek" && ct > 0.1);
    if (on) {
      const kick = has(STATE.rifle) ? Math.max(0, Math.sin(rig.t * 62)) : 0;
      euler.set(-0.05 - kick * 0.06, actor.yaw + 0.05, 0);
      turn.setFromEuler(euler);
      position.set(-0.69, 0.74, 0.1).applyMatrix4(B[8]);
      position.x -= Math.sin(actor.yaw) * kick * 0.07;
      position.z -= Math.cos(actor.yaw) * kick * 0.07;
      matrix.compose(position, turn, scale.setScalar(actor.s * 1.36 * 1.05));
      attachAccessory(rig, "keles", matrix);
      attachAccessory(rig, "namlu", matrix, has(STATE.rifle) && kick > 0.55);
    } else {
      attachAccessory(rig, "keles", matrix, false);
      attachAccessory(rig, "namlu", matrix, false);
    }
  }

  if (champ === "mehmet") {
    attachAccessory(
      rig,
      "insaatdemiri",
      inHand(rig, 0, 1.35),
      !form && (has(STATE.rebar) || clip === "demir"),
    );
    attachAccessory(rig, "kolasise", inHand(rig, 0, 1.2, 1.15), !form && clip === "fiskirt" && ct < 0.7);
    const sack = !form && clip === "dok" && ct < 0.72;
    if (sack) {
      matrix
        .copy(B[7])
        .multiply(step.makeTranslation(-0.1, 0.72, 0.28))
        .multiply(step.makeRotationX(1.2 + Math.max(0, ct - 0.3) * 3.2));
    }
    attachAccessory(rig, "cimentotorba", matrix, sack);
  }

  if (champ === "cihan") {
    const throwing = clip === "igne" && ct < 0.2;
    attachAccessory(rig, "siringa", inHand(rig, 0, 1.45, 1.1), throwing || rig.needle);
    const exam = has(STATE.examining);
    attachAccessory(rig, "eldiven", inHand(rig, 0, Math.PI - 0.1, 1.15), exam || clip === "eldiven");
    // the screen always stands between the exam and the camera
    rig.screen = (rig.screen || 0) + ((exam ? 1 : 0) - (rig.screen || 0)) * Math.min(1, dt * 12);
    if (rig.screen > 0.03) {
      const view = VIEW.yaw;
      const reach = 0.6;
      onGround(
        actor.x + Math.sin(actor.yaw) * reach + Math.sin(view) * 1.25,
        (rig.screen - 1) * 1.9,
        actor.z + Math.cos(actor.yaw) * reach + Math.cos(view) * 1.25,
        view,
        0.98,
      );
      matrix.multiply(step.makeRotationZ(Math.sin(rig.t * 17) * 0.018 * rig.screen));
    }
    attachAccessory(rig, "paravan", matrix, rig.screen > 0.03);
  }

  // the pole follows a step behind whoever is on the drip
  rig.pole = (rig.pole || 0) + ((has(STATE.drip) ? 1 : 0) - (rig.pole || 0)) * Math.min(1, dt * 10);
  if (rig.pole > 0.04) {
    const side = actor.yaw + 2.2;
    const x = spring(rig, "poleX", actor.x + Math.sin(side) * 0.85, dt, 190, 20);
    const z = spring(rig, "poleZ", actor.z + Math.cos(side) * 0.85, dt, 190, 20);
    onGround(x, 0, z, VIEW.yaw, 0.95);
    matrix.multiply(step.makeRotationZ(Math.max(-0.3, Math.min(0.3, (x - actor.x) * 0.1))));
    matrix.multiply(step.makeScale(1, rig.pole, 1));
  } else if (rig.springs) {
    delete rig.springs.poleX;
    delete rig.springs.poleZ;
  }
  attachAccessory(rig, "serumaski", matrix, rig.pole > 0.04);

  if (champ === "berkay") {
    const rush = !form && has(STATE.rush);
    rig.spinWheel = (rig.spinWheel || 0) + dt * (actor.sp || 0) * 1.6;
    for (const side of [-1, 1]) {
      const name = side < 0 ? "jant" : "jant2";
      matrix
        .copy(M0)
        .multiply(step.makeTranslation(side * 0.66, 0.5, -0.04))
        .multiply(step.makeRotationX(rig.spinWheel));
      attachAccessory(rig, name, matrix, !dead && !hidden && !form);
    }
    matrix
      .copy(M0)
      .multiply(
        step.makeScale(1, 1, 0.75 + 0.35 * Math.abs(Math.sin(rig.t * 37)) + (has(STATE.turbo) ? 0.7 : 0)),
      );
    attachAccessory(rig, "egzoz", matrix, rush || (!dead && has(STATE.turbo)));
  }

  if (champ === "kaan") {
    matrix.copy(M0);
    attachAccessory(rig, "konsolekran", matrix, has(STATE.cheats) && clip === "hile");
  }

  if (rig.gear) {
    for (const [name, where] of rig.gear) {
      if (where === "head") {
        matrix.copy(B[5]);
      } else if (where === "body") {
        matrix.copy(B[4]);
      } else {
        matrix.copy(M0).multiply(step.makeRotationY(rig.t * 1.8));
      }
      attachAccessory(rig, name, matrix, !dead);
    }
  }
}
