import { clamp } from "../core/math.js";

// Everything that moves with weight: Bora's head roll helper lives in game.js, here are
// Bora's rifle charge, Berkay's wheelchair and Berkay's full speed run with drifts.
export function installMomentum(sim) {
  const {
    game,
    random,
    isAlive,
    isStructure,
    hasBuff,
    buffTotal,
    clampToArena,
    crossesWall,
    strike,
    moveSpeed,
  } = sim;

  const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

  /** Where the player wants to go right now, whatever kind of order that is. */
  const steerPoint = (unit) =>
    unit.order?.t === "atk" && isAlive(unit.order.e)
      ? [unit.order.e.x, unit.order.e.z]
      : unit.order?.t === "amove"
        ? [unit.order.x, unit.order.z]
        : unit.goal;

  const slowed = (unit) => 1 - Math.min(0.6, buffTotal(unit, "slow"));

  const freeze = (unit) => {
    unit.path = [];
    unit.wind = null;
  };

  /** Buildings push a running unit aside instead of stopping it. */
  const slideOff = (unit, accept = () => true) => {
    for (const other of game.ents) {
      if (!isStructure(other) || other.hp <= 0 || !accept(other)) {
        continue;
      }
      const room = (other.kind === "n" ? 3.1 : 1.35) + 0.55;
      const dx = unit.x - other.x;
      const dz = unit.z - other.z;
      const gap = Math.hypot(dx, dz) || 0.01;
      if (gap < room) {
        unit.x = other.x + (dx / gap) * room;
        unit.z = other.z + (dz / gap) * room + (Math.abs(dz) < 0.05 ? 0.08 : 0);
      }
    }
  };

  const hitsWall = (unit, fromX, fromZ, x, z) =>
    game.walls &&
    game.zones.some(
      (zone) => zone.wall && zone.team !== unit.team && crossesWall(zone, fromX, fromZ, x, z, 0.3),
    );

  const hitsEnemyBuilding = (unit, x, z) =>
    game.ents.some(
      (other) =>
        isStructure(other) &&
        other.hp > 0 &&
        other.team !== unit.team &&
        Math.hypot(other.x - x, other.z - z) < (other.kind === "n" ? 2.9 : 1.2) + 0.4,
    );

  // ---- Bora: runs forward faster and faster while emptying a rifle ----
  game.charge = (unit, x, z, spec) => {
    unit.charge = { t: 0, next: 0.12, yaw: Math.atan2(x - unit.x, z - unit.z), stuck: 0, ...spec };
    unit.goal = [x, z];
    unit.order = { t: "hold" };
    freeze(unit);
    game.buff(unit, "keles", 1, spec.seconds + 0.5);
  };

  const fireBullet = (unit, spread, extra) => {
    const { yaw } = unit.charge;
    const side = 0.35;
    const bullet = game.shot(unit, unit.x + Math.sin(yaw), unit.z + Math.cos(yaw), {
      k: "mermi",
      a: (random() - 0.5) * spread,
      sp: 26,
      r: 0.32,
      range: 9,
      pierce: unit.charge.pierce,
      dmg: unit.charge.dmg,
      ...extra,
    });
    bullet.x += Math.sin(yaw) * 0.9 + Math.cos(yaw) * -side;
    bullet.z += Math.cos(yaw) * 0.9 + Math.sin(yaw) * side;
    unit.yaw = yaw;
  };

  const endCharge = (unit) => {
    unit.charge = null;
    delete unit.again.w;
    game.unmark(unit, "keles");
  };

  game.emptyMagazine = (unit, x, z) => {
    if (!unit.charge) {
      return;
    }
    unit.charge.yaw = Math.atan2(x - unit.x, z - unit.z);
    for (let i = -4; i <= 4; i++) {
      fireBullet(unit, 0, { a: i * 0.085, dmg: unit.charge.dmg * 1.7, knock: 0.5 });
    }
    game.fx("sarjor", unit.x + Math.sin(unit.yaw) * 1.2, unit.z + Math.cos(unit.yaw) * 1.2, 1.4);
    endCharge(unit);
  };

  const stepCharge = (unit, dt) => {
    const run = unit.charge;
    run.t += dt;
    const target = steerPoint(unit);
    if (target && Math.hypot(target[0] - unit.x, target[1] - unit.z) > 0.8) {
      const limit = (4.2 - run.t * 0.35) * dt;
      run.yaw += clamp(wrap(Math.atan2(target[0] - unit.x, target[1] - unit.z) - run.yaw), -limit, limit);
    }
    unit.yaw = run.yaw;
    freeze(unit);
    const step = Math.min(8.4, 4.2 + run.t * 1.25) * slowed(unit) * dt;
    const { x, z } = unit;
    const next = clampToArena(x + Math.sin(run.yaw) * step, z + Math.cos(run.yaw) * step, 0.55, 0);
    if (!hitsWall(unit, x, z, next[0], next[1])) {
      [unit.x, unit.z] = next;
      slideOff(unit);
    }
    for (run.next -= dt; run.next <= 0; run.next += Math.max(0.075, 0.13 - run.t * 0.014)) {
      fireBullet(unit, 0.2);
    }
    if (run.t > run.seconds) {
      endCharge(unit);
    }
  };

  // ---- Berkay: the chair speeds up on straights, leans into turns and keeps rolling ----
  /** Moves a wheelchair one tick along its path. Returns the distance it covered. */
  const rollChair = (unit, dt) => {
    const [x, z] = unit.path[0];
    const dx = x - unit.x;
    const dz = z - unit.z;
    const left = Math.hypot(dx, dz);
    unit.speed ??= 0;
    unit.momentum ??= 0;
    const off = left > 0.05 ? wrap(Math.atan2(dx, dz) - unit.yaw) : 0;
    const sharp = Math.abs(off);
    unit.momentum = clamp(unit.momentum + (sharp < 0.5 ? dt / 2.4 : -sharp * 0.9 * dt));
    const near = unit.path.length === 1 && left < unit.speed * 0.28;
    const top =
      moveSpeed(unit) * (0.84 + 0.52 * unit.momentum) * Math.max(0.3, Math.cos(Math.min(1.4, sharp)));
    const wanted = near || (left < 1.8 && sharp > 0.9) ? Math.min(top, 2.6 + left * 2) : top;
    unit.speed += clamp(wanted - unit.speed, -22 * dt, (9 + 4 * (1 - unit.momentum)) * dt);
    const turn = (13 - 7 * clamp(unit.speed / 9)) * dt;
    unit.yaw += clamp(off, -turn, turn);
    const step = Math.min(unit.speed * dt, left + 0.02);
    unit.x += Math.sin(unit.yaw) * step;
    unit.z += Math.cos(unit.yaw) * step;
    if (Math.hypot(x - unit.x, z - unit.z) < Math.max(0.22, step * 1.3)) {
      unit.path.shift();
    }
    return step;
  };

  /** Lets go of the wheels: the chair glides to a stop. */
  const coastChair = (unit, dt) => {
    if (!unit.speed) {
      return;
    }
    unit.speed = Math.max(0, unit.speed - (unit.wind ? 40 : 15) * dt);
    unit.momentum = Math.max(0, (unit.momentum || 0) - 1.6 * dt);
    [unit.x, unit.z] = clampToArena(
      unit.x + Math.sin(unit.yaw) * unit.speed * dt,
      unit.z + Math.cos(unit.yaw) * unit.speed * dt,
    );
  };

  game.rush = (unit, x, z, spec) => {
    const yaw = Math.atan2(x - unit.x, z - unit.z);
    unit.rush = {
      t: 0,
      yaw,
      slip: 0,
      speed: Math.max(4.6, unit.speed || 0),
      drift: 0,
      turbo: 0,
      hit: new Map(),
      ...spec,
    };
    unit.goal = [x, z];
    unit.order = { t: "hold" };
    freeze(unit);
    game.buff(unit, "tamgaz", 1, spec.seconds + 0.5);
  };

  const endRush = (unit, keep = 0.4) => {
    unit.speed = unit.rush.speed * keep;
    unit.momentum = keep;
    unit.rush = null;
    delete unit.again.q;
    for (const buff of ["tamgaz", "driftsol", "driftsag"]) {
      game.unmark(unit, buff);
    }
  };

  game.brake = (unit) => {
    if (unit.rush) {
      endRush(unit, 0.5);
    }
  };

  /** Handbrake: throws the back out towards a point, then shoots off with a turbo. */
  game.handbrake = (unit, x, z) => {
    const run = unit.rush;
    run.snap = { to: Math.atan2(x - unit.x, z - unit.z), t: 0.55 };
    unit.goal = [x, z];
    unit.order = { t: "hold" };
  };

  const crash = (unit, x, z) => {
    const power = clamp((unit.rush.speed - 5) / 8);
    game.circle(unit, x, z, 1.9 + power * 0.7, unit.rush.dmg * (0.6 + 0.9 * power), {
      k: "carpisma",
      knock: 1.1 + power * 1.7,
      slow: 0.4,
      slowT: 1.2,
      big: 1,
    });
    for (const foe of game.foes({ team: unit.team, x, z }, 2.2 + power * 0.7)) {
      game.buff(foe, "stun", 1, 0.3 + power * 0.45);
    }
    endRush(unit, 0.15);
  };

  const stepRush = (unit, dt) => {
    const run = unit.rush;
    run.t += dt;
    const target = steerPoint(unit);
    const wanted = run.snap
      ? run.snap.to
      : target && Math.hypot(target[0] - unit.x, target[1] - unit.z) > 1
        ? Math.atan2(target[0] - unit.x, target[1] - unit.z)
        : run.yaw;
    const off = wrap(wanted - run.yaw);
    // hard turns at speed throw the back out by themselves
    if (!run.drift && run.speed > 7.2 && Math.abs(off) > 0.75) {
      run.drift = Math.sign(off);
      run.held = 0;
    }
    if (run.snap) {
      run.drift = run.drift || Math.sign(off) || 1;
      run.held ??= 0;
    }
    const limit = (run.snap ? 7.5 : run.drift ? 4.4 : 3.5 - run.speed * 0.1) * dt;
    const turned = clamp(off, -limit, limit);
    run.yaw += turned;
    if (run.drift) {
      run.held += dt;
      if (run.snap) {
        run.snap.t -= dt;
      }
      if (run.snap ? run.snap.t <= 0 || (run.held > 0.34 && Math.abs(off) < 0.05) : Math.abs(off) < 0.12) {
        if (run.held > 0.28) {
          run.turbo = Math.min(1.3, 0.6 + run.held);
          game.fx("turbo", unit.x, unit.z, 1.3);
        }
        run.drift = 0;
        run.snap = null;
      }
      if ((run.mark = (run.mark || 0) - dt) <= 0) {
        run.mark = 0.13;
        game.zone(unit, unit.x, unit.z, {
          k: "patinaj",
          r: 1,
          wait: 0.05,
          dur: 1.6,
          every: 0.4,
          dmg: run.trail,
          slow: 0.25,
          slowT: 0.5,
        });
      }
    }
    run.slip += (run.drift * 0.85 - run.slip) * Math.min(1, dt * 9);
    run.turbo = Math.max(0, run.turbo - dt);
    if (run.turbo) {
      game.buff(unit, "turbo", 1, 0.2);
    }
    const top = Math.min(11.5, 5 + run.t * 1.9) + (run.turbo ? 3.2 : 0);
    run.speed += clamp(top * (run.drift ? 0.88 : 1) - run.speed, -9 * dt, (run.turbo ? 16 : 6.5) * dt);
    unit.yaw = run.yaw + run.slip;
    freeze(unit);
    game.unmark(unit, "driftsol");
    game.unmark(unit, "driftsag");
    if (Math.abs(run.slip) > 0.22) {
      game.buff(unit, run.slip > 0 ? "driftsol" : "driftsag", 1, 0.2);
    }
    const { x, z } = unit;
    const step = run.speed * slowed(unit) * dt;
    [unit.x, unit.z] = clampToArena(x + Math.sin(run.yaw) * step, z + Math.cos(run.yaw) * step, 0.55, 0);
    slideOff(unit, (other) => other.team === unit.team);
    const noseX = unit.x + Math.sin(run.yaw) * 0.7;
    const noseZ = unit.z + Math.cos(run.yaw) * 0.7;
    if (hitsWall(unit, x, z, noseX, noseZ) || hitsEnemyBuilding(unit, noseX, noseZ)) {
      return crash(unit, noseX, noseZ);
    }
    // scraping along the edge of the arena costs speed instead of stopping the run
    if (Math.hypot(unit.x - x, unit.z - z) < step * 0.55) {
      run.speed = Math.max(4, run.speed - 26 * dt);
    }
    for (const foe of game.foes({ team: unit.team, x: noseX, z: noseZ }, 0.85)) {
      if (foe.kind === "c" || foe.kind === "j" || foe.kind === "b") {
        return crash(unit, foe.x, foe.z);
      }
      if ((run.hit.get(foe) || 0) < game.t) {
        run.hit.set(foe, game.t + 0.8);
        strike(unit, foe, run.dmg * 0.6, { knock: 1.4 });
      }
    }
    if (run.t > run.seconds) {
      endRush(unit, 0.7);
    }
  };

  /** Rifle charge and full speed run stop when the driver cannot act. */
  const stopMomentum = (unit) => {
    if (unit.charge) {
      endCharge(unit);
    }
    if (unit.rush) {
      endRush(unit, 0.1);
    }
  };

  const cannotMove = (unit) =>
    unit.dash || ["stun", "root", "march", "magara"].some((buff) => hasBuff(unit, buff));

  Object.assign(sim, { stepCharge, stepRush, rollChair, coastChair, stopMomentum, cannotMove });
}
