import { TAU, clamp } from "../../core/math.js";
import { TEAM_COLORS } from "../../data/colors.js";
import { cachedColor } from "./math.js";
import { STATE } from "../actors/state-flags.js";

export function installUnitTracking(fx) {
  const {
    still,
    context,
    tmpMatrix,
    tmpC,
    set4,
    playAt,
    domeLayer,
    emitParticle,
    DUST_COLOR,
    jitter,
    addScorch,
  } = fx;
  const trackedUnits = new Map();

  const UNIT_HEIGHT = {
    c: 2.5,
    m: 1.5,
    t: 6,
    n: 4,
    j: 3,
    b: 4.5,
    s: 1.6,
  };

  const UNIT_KINDS = "cmtnjbs";

  const trackUnits = (I) => {
    for (const K of I) {
      let Y = trackedUnits.get(K[0]);
      if (!Y) {
        trackedUnits.set(
          K[0],
          (Y = {
            sh: 0,
          }),
        );
      }
      Y.kind = UNIT_KINDS[K[1]];
      Y.team = K[2];
      Y.x = K[3];
      Y.z = K[4];
      Y.y = K[5];
      Y.max = K[8];
      Y.flags = K[9];
      if (Y.kind === "c") {
        Y.slot = K[11];
      }
      Y.shield = K[12];
      Y.fx2 = K[14] || 0;
      Y.at = fx.now;
    }
  };

  fx.lastMe = [0, -1];

  const whoAmI = () => {
    const I = context.me?.();
    return I ? (Array.isArray(I) ? I : typeof I == "object" ? [I.id, I.slot] : [I, -1]) : fx.lastMe;
  };

  // what a state of the second flag word leaves in the air and on the floor
  function stateParticles(dt, unit) {
    const { x, z, fx2 } = unit;
    const dx = x - (unit.px ?? x);
    const dz = z - (unit.pz ?? z);
    const speed = Math.hypot(dx, dz) / Math.max(dt, 0.004);
    const bx = speed > 0.5 ? -dx / (speed * dt) : 0;
    const bz = speed > 0.5 ? -dz / (speed * dt) : 0;
    const chance = (perSecond) => Math.random() < dt * perSecond;
    const drifting = fx2 & (STATE.driftLeft | STATE.driftRight);

    if (fx2 & STATE.rush) {
      if (chance(drifting ? 70 : 26)) {
        const side = Math.random() < 0.5 ? -0.55 : 0.55;
        emitParticle(
          0,
          x + bx * 0.6 - bz * side,
          0.18,
          z + bz * 0.6 + bx * side,
          bx * 2 + jitter(),
          0.9,
          bz * 2 + jitter(),
          drifting ? 0.32 : 0.2,
          drifting ? 0.9 : 0.45,
          drifting ? "#f4ecf2" : DUST_COLOR,
          { a: drifting ? 0.75 : 0.5, grow: 2.6, drag: 2 },
        );
      }
      if (drifting && chance(36)) {
        emitParticle(
          1,
          x + bx * 0.5,
          0.12,
          z + bz * 0.5,
          bx * 5 + jitter() * 3,
          1.6,
          bz * 5 + jitter() * 3,
          0.13,
          0.35,
          "#ff4fa0",
          { gr: 6 },
        );
      }
      // rubber on the floor
      unit.skid = (unit.skid || 0) + speed * dt;
      if (drifting && unit.skid > 0.42) {
        unit.skid = 0;
        for (const side of [-0.52, 0.52]) {
          addScorch(x - bz * side + bx * 0.3, z + bx * side + bz * 0.3, 0.24, "#1d1418", 2.6);
        }
      }
    }
    if (fx2 & STATE.turbo && chance(46)) {
      emitParticle(
        1,
        x + bx * 0.9,
        0.5,
        z + bz * 0.9,
        bx * 4 + jitter(),
        0.6,
        bz * 4 + jitter(),
        0.24,
        0.35,
        Math.random() < 0.5 ? "#ff9a3a" : "#ff4fa0",
        { grow: 0.5 },
      );
    }
    if (fx2 & STATE.rifle && chance(17)) {
      // empty shells
      emitParticle(3, x, 1.35, z, -bz * 2.2 + jitter(), 3.2, bx * 2.2 + jitter(), 0.075, 0.7, "#ffd46b", {
        gr: 12,
        st: 0.5,
      });
    }
    if (fx2 & STATE.cheats && chance(15)) {
      emitParticle(
        3,
        x + jitter() * 1.6,
        0.3 + Math.random() * 1.6,
        z + jitter() * 1.2,
        0,
        1.7,
        0,
        0.09,
        0.8,
        "#6cf07a",
        { drag: 0.3, st: 0.9, vr: 0 },
      );
    }
    if (fx2 & STATE.drip && chance(4)) {
      emitParticle(5, x + jitter(), 0.6 + Math.random(), z + jitter(), 0, 1.2, 0, 0.12, 0.8, "#ffd76a", {
        vr: 0,
        drag: 0.5,
      });
    }
    if (fx2 & STATE.patient && chance(9)) {
      // sweat over the top of the screen
      emitParticle(4, x + jitter() * 0.6, 2.3, z, jitter() * 3, 2.4, jitter(), 0.08, 0.5, "#9fe0ff", {
        gr: 9,
      });
    }
    if (fx2 & STATE.inhale && chance(110)) {
      const a = Math.random() * TAU;
      const r = 2 + Math.random() * 3;
      emitParticle(
        0,
        x + Math.sin(a) * r,
        0.9 + Math.random() * 0.7,
        z + Math.cos(a) * r,
        -Math.sin(a) * r * 3.2,
        0,
        -Math.cos(a) * r * 3.2,
        0.3,
        0.32,
        Math.random() < 0.5 ? "#f4f8e0" : "#c4dc7a",
        {
          a: 0.85,
          drag: 0,
        },
      );
    }
  }

  function updateUnits(I) {
    for (const [K, Y] of trackedUnits) {
      if (Y.at !== fx.now) {
        if (fx.now - Y.at > 6) {
          trackedUnits.delete(K);
        }
        continue;
      }
      const T = Y.y || 0;
      Y.sh = clamp(Y.sh + (Y.shield > 0 && !(Y.flags & 4) ? 6 : -5) * I);
      if (Y.sh > 0) {
        const q = Y.kind === "c" ? 1 : Y.kind === "m" ? 0.6 : 1.4;
        const we = 1.26 * q * (0.8 + 0.2 * Y.sh);
        const Ge = cachedColor(TEAM_COLORS[Y.team] || TEAM_COLORS[2]);
        tmpMatrix.makeScale(we, we * 1.05, we).setPosition(Y.x, T + 1.35 * q, Y.z);
        domeLayer.add(tmpMatrix, set4(tmpC, Ge.r * 0.5 + 0.5, Ge.g * 0.5 + 0.5, Ge.b * 0.5 + 0.45, Y.sh));
      }
      if (Y.flags & 16) {
        if (!Y.rc) {
          Y.rc = 1;
          playAt("recall", Y.x, Y.z, 0.8);
        }
        if (!still && Math.random() < I * 9) {
          const q = Math.random() * TAU;
          emitParticle(
            1,
            Y.x + Math.cos(q) * 0.9,
            0.1,
            Y.z + Math.sin(q) * 0.9,
            0,
            1.6 + Math.random(),
            0,
            0.09,
            1,
            TEAM_COLORS[Y.team],
            {
              drag: 0.1,
            },
          );
          if (Math.random() < 0.3) {
            emitParticle(0, Y.x, 1.5, Y.z, 0.1, 0.8, 0, 0.1, 1, "#fff4dc", {
              a: 0.35,
              grow: 2,
            });
          }
        }
      } else {
        Y.rc = 0;
      }
      if (!still && Y.fx2) {
        stateParticles(I, Y);
      }
      Y.px = Y.x;
      Y.pz = Y.z;
      if (!still) {
        if (Y.flags & 32768 && Math.random() < I * 22) {
          emitParticle(
            Math.random() < 0.6 ? 0 : 1,
            Y.x + jitter() * 0.5,
            2.3,
            Y.z,
            jitter() * 1.5,
            1.8,
            jitter(),
            Math.random() < 0.6 ? 0.2 : 0.1,
            0.7,
            Math.random() < 0.6 ? "#8a8a92" : "#ff7a2a",
            {
              a: 0.7,
              grow: 2,
            },
          );
        }
        if (Y.flags & 2097152 && Math.random() < I * 16) {
          emitParticle(
            0,
            Y.x + jitter() * 0.6,
            1.7,
            Y.z + 0.2,
            jitter() * 0.7,
            0.9,
            jitter() * 0.5,
            0.15,
            1.4,
            "#d8d2c8",
            {
              a: 0.5,
              grow: 3,
              drag: 0.6,
            },
          );
        }
        if (Y.flags & 4194304 && Math.random() < I * 7) {
          emitParticle(
            5,
            Y.x + jitter(),
            0.4 + Math.random(),
            Y.z + jitter(),
            0,
            1.3,
            0,
            0.13,
            0.9,
            "#ff7a9a",
            {
              vr: 0,
              drag: 0.5,
            },
          );
        }
        if (Y.flags & 262144 && Math.random() < I * 40) {
          emitParticle(
            3,
            Y.x + jitter(),
            0.2,
            Y.z + jitter(),
            jitter() * 3,
            3,
            jitter() * 3,
            0.1,
            0.5,
            "#7a5330",
            {
              gr: 10,
              st: 0.6,
            },
          );
        }
      }
      if (Y.flags & 8 && !still && Math.random() < I * (Y.kind === "c" ? 7 : 1.5)) {
        emitParticle(
          1,
          Y.x + jitter(),
          0.2 + Math.random(),
          Y.z + jitter(),
          0,
          1.1,
          0,
          0.08,
          0.8,
          "#ffc23e",
          {
            drag: 0.3,
          },
        );
      }
      if (Y.flags & 32 && T < 0.3 && Math.random() < I * 26) {
        emitParticle(0, Y.x, 0.18, Y.z, jitter(), 0.7, jitter(), 0.2, 0.4, DUST_COLOR, {
          a: 0.55,
          grow: 2,
        });
      }
    }
  }

  Object.assign(fx, {
    trackedUnits,
    UNIT_HEIGHT,
    trackUnits,
    whoAmI,
    updateUnits,
  });
}
