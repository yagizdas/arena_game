export function installAbilities(sim) {
  const {
    game,
    emit,
    round2,
    isAlive,
    distance,
    hasBuff,
    isStructure,
    clampToArena,
    isEnemy,
    directionTo,
    strike,
    enemiesOf,
  } = sim;

  game.foes = (unit, range) =>
    game.ents
      .filter(
        (h) =>
          isAlive(h) &&
          !isStructure(h) &&
          isEnemy(unit, h) &&
          !hasBuff(h, "inv") &&
          distance(unit, h) < range + (h.kind === "b" ? 1 : 0.35),
      )
      .sort((h, m) => distance(h, unit) - distance(m, unit));

  game.pals = (champ, range) =>
    game.champs.filter(
      (h) => h !== champ && h.team === champ.team && isAlive(h) && distance(h, champ) < range,
    );

  game.pick = (unit, x, z, range, championsOnly) => {
    let N = null;
    let O = 1e9;
    for (const Ae of game.foes(unit, range)) {
      if ((!championsOnly || Ae.kind === "c") && !hasBuff(Ae, "invis") && !Ae.hidden) {
        const Qe = Math.hypot(Ae.x - x, Ae.z - z) - (Ae.kind === "c" ? 1 : 0);
        if (Qe < O) {
          O = Qe;
          N = Ae;
        }
      }
    }
    return N;
  };

  game.ally = (champ, x, z, range) =>
    game
      .pals(champ, range)
      .reduce((S, N) => (Math.hypot(N.x - x, N.z - z) < Math.hypot(S.x - x, S.z - z) ? N : S), champ);

  game.cool = (champ, key, seconds) => {
    champ.cd[key] = Math.max(0, champ.cd[key] - seconds);
  };

  /** Lets a skill be cast again for some seconds, at the earliest after `gap` seconds. */
  game.again = (champ, key, seconds, action, ai, gap = 0.3) => {
    champ.again[key] = {
      till: game.t + seconds,
      from: game.t + gap,
      fn: action,
      ai: ai,
    };
  };

  game.cone = (caster, x, z, range, halfAngle, damage, effects = {}) => {
    const [Ae, Qe] = directionTo(caster, x, z);
    range *= 1 + (caster.mod?.area || 0) * 0.8;
    caster.yaw = Math.atan2(Ae, Qe);
    emit("cone", caster.id, round2(caster.yaw), range, halfAngle, effects.big || 0);
    for (const ae of enemiesOf(caster)) {
      const [ge, Je, _e] = directionTo(caster, ae.x, ae.z);
      if (
        _e < range + (ae.kind === "n" ? 2.6 : isStructure(ae) ? 1 : 0.4) &&
        (_e < 0.9 || Ae * ge + Qe * Je > Math.cos(halfAngle))
      ) {
        strike(caster, ae, damage, effects);
      }
    }
  };

  game.circle = (caster, x, z, radius, damage, effects = {}) => {
    if (!effects.grown) {
      radius *= 1 + (caster.mod?.area || 0);
    }
    emit("fx", effects.k || "dalga", round2(x), round2(z), round2(radius), effects.big || 0);
    for (const O of enemiesOf(caster)) {
      const Ae = Math.hypot(O.x - x, O.z - z);
      if (Ae < radius + (isStructure(O) ? 1 : 0.35)) {
        strike(caster, O, damage * (effects.core && Ae < effects.core ? effects.coreX : 1), effects);
      }
    }
  };

  game.shot = (caster, x, z, spec) => {
    const [S, N] = directionTo(caster, x, z);
    const O = Math.atan2(S, N) + (spec.a || 0);
    caster.yaw = O;
    const Ae = {
      id: game.nid++,
      x: caster.x,
      z: caster.z,
      vx: Math.sin(O) * spec.sp,
      vz: Math.cos(O) * spec.sp,
      left: spec.range,
      way: 0,
      hit: new Set(),
      src: caster,
      team: caster.team,
      ...spec,
    };
    game.shots.push(Ae);
    return Ae;
  };

  game.zone = (caster, x, z, spec) => {
    const S = {
      id: game.nid++,
      x: x,
      z: z,
      t: 0,
      next: spec.wait,
      end: spec.wait + (spec.dur || 0),
      src: caster,
      team: caster.team,
      ...spec,
    };
    if (caster.mod?.area && (spec.dmg || spec.heal || spec.slow) && !spec.line && !spec.wall && !spec.trap) {
      S.r = round2(S.r * (1 + caster.mod.area));
    }
    S.grown = 1;
    if (spec.edge) {
      S.hit = new Set();
    }
    game.zones.push(S);
    return S;
  };

  const enforceLimit = (list, owner, spec) => {
    if (spec.max) {
      const m = list.filter((S) => S.src === owner && S.k === spec.k && !S.dead);
      if (m.length >= spec.max) {
        m[0].dead = 1;
      }
    }
  };

  game.trap = (caster, x, z, spec) => {
    enforceLimit(game.zones, caster, spec);
    [x, z] = clampToArena(x, z, 0.55, 0, caster);
    return game.zone(caster, x, z, {
      ...spec,
      on: undefined,
      fire: spec.on,
      trap: 1,
    });
  };

  game.wall = (caster, x, z, yaw, radius, seconds) => {
    game.walls = 1;
    return game.zone(caster, x, z, {
      k: "baraj",
      wall: 1,
      yaw: yaw,
      nx: Math.sin(yaw),
      nz: Math.cos(yaw),
      r: radius,
      wait: 0.1,
      dur: seconds,
    });
  };

  /** A drip line between two champions. It snaps when they walk too far apart. */
  game.link = (caster, ally, spec) =>
    game.zone(caster, caster.x, caster.z, { wait: 0.05, r: 1, yaw: 0, ...spec, link: ally });

  /** A painted line on the floor: whoever touches it gets hurt, again and again. */
  game.line = (caster, x, z, spec) => {
    const [dx, dz] = directionTo(caster, x, z);
    caster.yaw = Math.atan2(dx, dz);
    const half = spec.len / 2;
    return game.zone(caster, caster.x + dx * (half + 0.6), caster.z + dz * (half + 0.6), {
      ...spec,
      line: 1,
      yaw: caster.yaw,
      r: half,
      touched: new Map(),
    });
  };

  game.portal = (caster, x, z, toX, toZ, seconds) => {
    [toX, toZ] = clampToArena(toX, toZ, 0.55, 0, caster);
    const O = {
      k: "boru",
      r: 1.1,
      wait: 0.2,
      dur: seconds,
    };
    const Ae = game.zone(caster, x, z, O);
    const Qe = game.zone(caster, toX, toZ, O);
    Ae.pair = Qe;
    Qe.pair = Ae;
  };

  game.lob = (caster, x, z, spec) => {
    game.zone(caster, x, z, {
      ...spec,
      k: spec.k + "yeri",
      pulse: spec.k,
    });
    game.shots.push({
      id: game.nid++,
      k: spec.k,
      team: caster.team,
      src: caster,
      deco: 1,
      x: caster.x,
      z: caster.z,
      sx: caster.x,
      sz: caster.z,
      tx: x,
      tz: z,
      el: 0,
      dur: spec.wait,
      vx: x - caster.x,
      vz: z - caster.z,
    });
    caster.yaw = Math.atan2(x - caster.x, z - caster.z);
  };

  game.pet = (owner, spec) => {
    enforceLimit(game.pets, owner, spec);
    game.pets.push({
      id: game.nid++,
      x: owner.x,
      z: owner.z,
      y: 1.8,
      yaw: 0,
      src: owner,
      team: owner.team,
      cd: 0.3,
      ...spec,
      till: game.t + spec.till,
    });
  };

  game.dash = (unit, x, z, spec) => {
    const S = spec.full && directionTo(unit, x, z);
    const N = S
      ? {
          x: unit.x + S[0] * spec.max,
          z: unit.z + S[1] * spec.max,
        }
      : game.aim(unit, x, z, spec.max);
    const O = clampToArena(N.x, N.z, 0.55, 0, unit);
    unit.path = [];
    unit.wind = null;
    const Ae = Math.max(0.1, Math.hypot(O[0] - unit.x, O[1] - unit.z));
    unit.dash = {
      ...spec,
      x: O[0],
      z: O[1],
      hit: new Set(),
      tot: Ae,
      left: Ae,
      el: 0,
      sx: unit.x,
      sz: unit.z,
    };
    if (spec.inv) {
      game.buff(unit, "inv", 1, spec.dur || 3);
    }
    if (Ae > 0.15) {
      unit.yaw = Math.atan2(N.x - unit.x, N.z - unit.z);
    }
  };

  game.blink = (unit, x, z, range, effect = "puf") => {
    const N = game.aim(unit, x, z, range);
    emit("fx", effect, round2(unit.x), round2(unit.z), 1.2);
    [unit.x, unit.z] = clampToArena(N.x, N.z, 0.55, 0, unit);
    unit.path = [];
    emit("fx", effect, round2(unit.x), round2(unit.z), 1.2);
  };
}
