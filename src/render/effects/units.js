import { TAU, clamp } from "../../core/math.js";
import { TEAM_COLORS } from "../../data/colors.js";
import { cachedColor } from "./math.js";

export function installUnitTracking(fx) {
  const { still, context, tmpMatrix, tmpC, set4, playAt, domeLayer, emitParticle, DUST_COLOR, jitter } = fx;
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
      Y.at = fx.now;
    }
  };

  fx.lastMe = [0, -1];

  const whoAmI = () => {
    const I = context.me?.();
    return I ? (Array.isArray(I) ? I : typeof I == "object" ? [I.id, I.slot] : [I, -1]) : fx.lastMe;
  };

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
