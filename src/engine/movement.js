import { clamp } from "../core/math.js";
import {
  ARENA,
  GAP_HALF_WIDTH,
  WALL_GAPS,
  WALL_HALF_THICKNESS,
  WALL_SEGMENTS,
  WALL_Z,
} from "../data/arena.js";
import { CHAMPIONS } from "../data/champions/index.js";

export function installMovement(sim) {
  const { game, hasBuff, buffTotal, isMinion, isStructure } = sim;

  const clampToArena = (x, z, radius = 0.55, skipBefore, from) => {
    x = clamp(x, -ARENA.X, ARENA.X);
    z = clamp(z, ARENA.Z0 + radius, ARENA.Z1 - radius);
    if (from && from.z < WALL_Z && z < WALL_Z) {
      x = clamp(x, -ARENA.JX, ARENA.JX);
    }
    if (Math.abs(x) > ARENA.WX) {
      z = Math.max(z, WALL_Z + radius);
    } else if (z < WALL_Z) {
      x = clamp(x, -ARENA.JX, ARENA.JX);
    }
    if (skipBefore && game.t < skipBefore) {
      return [x, z];
    }
    for (const [N, O] of WALL_SEGMENTS) {
      const Ae = N - radius;
      const Qe = O + radius;
      const ae = WALL_Z - WALL_HALF_THICKNESS - radius;
      const ge = WALL_Z + WALL_HALF_THICKNESS + radius;
      if (x > Ae && x < Qe && z > ae && z < ge) {
        const Je = [x - Ae, Qe - x, z - ae, ge - z];
        const _e = Math.min(...Je);
        if (_e === Je[2]) {
          z = ae;
        } else if (_e === Je[3]) {
          z = ge;
        } else {
          x = _e === Je[0] ? Ae : Qe;
        }
      }
    }
    if (z < WALL_Z - WALL_HALF_THICKNESS && Math.abs(x) > ARENA.JX) {
      x = clamp(x, -ARENA.JX, ARENA.JX);
    }
    return [x, z];
  };

  const findPath = (unit, x, z) => {
    [x, z] = clampToArena(x, z, 0.55, 0, unit);
    if (hasBuff(unit, "ghost")) {
      return [[x, z]];
    }
    const m = unit.z < WALL_Z;
    const S = z < WALL_Z;
    const N =
      Math.abs(unit.x) > ARENA.WX && Math.abs(x) <= ARENA.WX && unit.z < WALL_Z + 2.2
        ? [[Math.sign(unit.x) * (ARENA.WX + 1.2), WALL_Z + 2.4]]
        : [];
    if (m === S) {
      return [...N, [x, z]];
    }
    let O = 0;
    let Ae = 1e9;
    for (const ge of WALL_GAPS) {
      const Je = Math.hypot(unit.x - ge, unit.z - WALL_Z) + Math.hypot(x - ge, z - WALL_Z);
      if (Je < Ae) {
        Ae = Je;
        O = ge;
      }
    }
    const Qe = [O, WALL_Z + (m ? -1.9 : 1.9)];
    const ae = [O, WALL_Z + (S ? -1.9 : 1.9)];
    return Math.abs(unit.x - O) < GAP_HALF_WIDTH - 0.6 && Math.abs(unit.z - WALL_Z) < 2.4
      ? [ae, [x, z]]
      : [...N, Qe, ae, [x, z]];
  };

  const crossesWall = (wall, x0, z0, x1, z1, radius) => {
    const O = (x0 - wall.x) * wall.nx + (z0 - wall.z) * wall.nz;
    const Ae = (x1 - wall.x) * wall.nx + (z1 - wall.z) * wall.nz;
    return (
      (O * Ae < 0 || Math.abs(Ae) < radius) &&
      Math.abs((x1 - wall.x) * wall.nz - (z1 - wall.z) * wall.nx) < wall.r + radius * 0.6
    );
  };

  const ghostUntil = (unit) => (hasBuff(unit, "ghost") ? game.t + 1 : 0);

  const walkTo = (unit, x, z) => {
    unit.path = findPath(unit, x, z);
  };

  const moveSpeed = (unit) =>
    Math.max(1, unit.st.ms * (1 + buffTotal(unit, "haste")) * (1 - Math.min(0.7, buffTotal(unit, "slow"))));

  const followPath = (unit, dt) => {
    if (!unit.path?.length || hasBuff(unit, "root")) {
      return false;
    }

    const h = unit.x;
    const m = unit.z;
    const [S, N] = unit.path[0];
    const O = S - unit.x;
    const Ae = N - unit.z;
    const Qe = Math.hypot(O, Ae);
    let ae = moveSpeed(unit) * dt;

    if (unit.kind === "c" && CHAMPIONS[unit.champ].wheels && !unit.formn) {
      ae = Math.max(0.01, sim.rollChair(unit, dt));
    } else if (Qe <= ae) {
      unit.x = S;
      unit.z = N;
      unit.path.shift();
    } else {
      unit.x += (O / Qe) * ae;
      unit.z += (Ae / Qe) * ae;
    }

    if (Qe > 0.01 && !unit.speed) {
      unit.yaw = Math.atan2(O, Ae);
    }

    for (const ge of game.ents) {
      if (isStructure(ge) && ge.hp > 0) {
        const Je = (ge.kind === "n" ? 3.1 : 1.35) + (isMinion(unit) ? 0.35 : 0.55);
        const _e = unit.x - ge.x;
        const k = unit.z - ge.z;
        const Z = Math.hypot(_e, k) || 0.01;
        if (Z < Je) {
          unit.x = ge.x + (_e / Z) * Je;
          unit.z = ge.z + (k / Z) * Je;
          const z = O * k - Ae * _e > 0 ? -1 : 1;
          unit.x += (-k / Z) * ae * z * 0.8;
          unit.z += (_e / Z) * ae * z * 0.8;
          if (Math.hypot(S - ge.x, N - ge.z) < Je) {
            unit.path.shift();
          }
        }
      }
    }

    if (game.walls) {
      for (const ge of game.zones) {
        if (
          ge.wall &&
          ge.team !== unit.team &&
          crossesWall(ge, h, m, unit.x, unit.z, isMinion(unit) ? 0.35 : 0.5)
        ) {
          const Je = (h - ge.x) * ge.nx + (m - ge.z) * ge.nz >= 0 ? 1 : -1;
          const _e = (unit.x - ge.x) * ge.nx + (unit.z - ge.z) * ge.nz;
          const k = (isMinion(unit) ? 0.35 : 0.5) + 0.02;
          unit.x += ge.nx * (Je * k - _e);
          unit.z += ge.nz * (Je * k - _e);
          const Z = unit.x * ge.nz - unit.z * ge.nx - (ge.x * ge.nz - ge.z * ge.nx);
          const z = (Z >= 0 ? 1 : -1) * moveSpeed(unit) * dt * 0.7;
          unit.x += ge.nz * z;
          unit.z -= ge.nx * z;
        }
      }
    }

    [unit.x, unit.z] = clampToArena(unit.x, unit.z, isMinion(unit) ? 0.3 : 0.55, ghostUntil(unit));
    return true;
  };

  Object.assign(sim, {
    clampToArena,
    crossesWall,
    ghostUntil,
    walkTo,
    moveSpeed,
    followPath,
  });
}
