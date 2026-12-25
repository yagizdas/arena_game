import { clamp } from "../core/math.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { MAX_LEVEL, TOWER_RANGE, xpForLevel } from "../data/rules.js";

export function installCombat(sim) {
  const {
    botSkill,
    random,
    game,
    emit,
    round2,
    isAlive,
    distance,
    hasBuff,
    buffTotal,
    isStructure,
    clampToArena,
  } = sim;

  const isEnemy = (unit, other) => unit.team !== other.team;

  const isExposed = (unit) =>
    !isStructure(unit) ||
    !game.ents.some(
      (M) => M.team === unit.team && M.kind === "t" && M.hp > 0 && (unit.kind === "n" || M.tier < unit.tier),
    );

  const dealDamage = (attacker, target, amount, source) => {
    if (!isAlive(target) || hasBuff(target, "inv") || !isExposed(target) || game.over >= 0) {
      return 0;
    }

    const S = target.st;
    let big = source === "crit" ? 1 : 0;

    if (!Number.isFinite(amount) || amount <= 0) {
      return 0;
    }

    amount *=
      100 /
      (100 +
        Math.max(0, (S.ar || 0) + buffTotal(target, "armor") - buffTotal(target, "shred")) *
          (1 - (attacker?.fx?.pen || 0)));

    if (attacker?.kind === "c" && attacker !== target) {
      amount *= 1 + sim.total(attacker, "out", target, source);
      if (source === "abi" && attacker.mod.abiCrit && random() < attacker.st.crit) {
        amount *= 1.5 + attacker.mod.critDmg * 0.5;
        big = 1;
      }
    }
    if (target.kind === "c") {
      amount *= Math.max(0.3, 1 - sim.total(target, "in", attacker, source));
    }

    if (attacker && attacker.buffs && hasBuff(attacker, "weak")) {
      amount *= 1 - buffTotal(attacker, "weak");
    }

    if (attacker?.kind === "s" && (target.kind === "m" || isStructure(target))) {
      amount *= 0.6;
    }

    if (attacker?.buffs && hasBuff(attacker, "hirs")) {
      amount *= 1 + buffTotal(attacker, "hirs");
    }

    if (attacker?.buffs && hasBuff(attacker, "araba")) {
      amount *= 1 + 0.08 * buffTotal(attacker, "araba");
    }

    if (attacker?.bot && target.kind === "c" && !target.bot) {
      amount *= [0.75, 0.86, 0.93][botSkill];
    }

    if (isStructure(target)) {
      amount *= structureScale();
    }

    if (source === "abi" && isStructure(target)) {
      amount *= 0.35;
    }

    if (target.kind === "c") {
      target.fought = game.t;
      if (attacker?.kind === "s") {
        target.by[attacker.owner.id] = game.t;
        attacker.owner.fought = game.t;
      }
      if (attacker?.kind === "c") {
        target.by[attacker.id] = game.t;
        attacker.fought = game.t;
      }
    }

    const N = amount;

    for (const O of target.buffs) {
      if (O.k === "shield" && amount > 0) {
        const Ae = Math.min(O.v, amount);
        O.v -= Ae;
        amount -= Ae;
        if (O.v <= 0) {
          O.t = 0;
        }
      }
    }

    target.hp -= amount;
    target.last = attacker;
    const author = attacker?.kind === "s" ? attacker.owner : attacker;
    if (author?.kind === "c" && author !== target) {
      if (target.kind === "c") {
        author.toChamps += N;
      } else if (isStructure(target)) {
        author.toTowers += N;
      }
      // hitting somebody gives your bush away
      author.seenTill = game.t + 1.2;
    }
    if (target.kind === "c") {
      target.taken += N;
    }
    // 1: critical, 2: a skill did it, 4: something that keeps ticking
    const kind = big | (source === "abi" ? 2 : 0) | (source === "dot" || source === "aug" ? 4 : 0);
    emit("h", target.id, Math.round(N), kind, attacker?.id || 0);

    if (attacker?.kind === "c" && attacker !== target) {
      CHAMPIONS[attacker.champ].dealt?.(game, attacker, target, source);
      // what an augment does never sets off another augment
      if (source !== "aug") {
        sim.fire(attacker, "dealt", target, N, source);
      }
      if (attacker.mod.vamp && isAlive(attacker)) {
        const before = attacker.hp;
        restoreHp(attacker, N * attacker.mod.vamp);
        attacker.healed += attacker.hp - before;
      }
    }

    if (attacker?.kind === "c" && isAlive(attacker)) {
      if (attacker.st.ls && source !== "dot") {
        restoreHp(attacker, N * attacker.st.ls * (source === "abi" || source === "aug" ? 0.35 : 1));
      }
      if (source === "abi" && attacker.fx.burn && !isStructure(target)) {
        const O = target.buffs.find((Ae) => Ae.k === "burn");
        if (O) {
          O.t = 3;
        } else {
          target.buffs.push({
            k: "burn",
            v: 8 + attacker.st.ap * 0.06,
            t: 3,
            src: attacker,
            next: 0.5,
          });
        }
      }
      if ((source === "atk" || source === "crit") && target.fx?.thorn) {
        dealDamage(target, attacker, target.fx.thorn + target.lvl * 2, "dot");
      }
      if (target.kind === "c") {
        for (const O of game.ents) {
          if (O.kind === "t" && O.team === target.team && O.hp > 0 && distance(O, attacker) < TOWER_RANGE) {
            O.focus = attacker;
          }
        }
      }
      if (source === "atk" || source === "crit") {
        const O = target.buffs.find((Ae) => Ae.k === "paket" && Ae.src === attacker);
        if (O) {
          O.v = 1.4;
          O.t = 0;
        }
      }
    }

    if ((target.kind === "j" || target.kind === "b") && attacker && !target.tgt) {
      target.tgt = attacker;
    }

    if (
      target.kind === "c" &&
      target.fx.save &&
      target.hp > 0 &&
      target.hp < target.st.hp * 0.3 &&
      game.t > (target.saveAt || 0)
    ) {
      target.saveAt = game.t + 60;
      game.buff(target, "shield", 180 + target.st.hp * 0.15, 4);
      emit("fx", "kolonya", round2(target.x), round2(target.z), 2);
    }

    if (target.hp <= 0) {
      kill(target, attacker);
    } else if (target.kind === "c" && attacker) {
      sim.fire(target, "taken", attacker, N, source);
    }

    return N;
  };

  const structureScale = () => 1 + clamp((game.t - 540) / 480, 0, 2);
  game.hurt = dealDamage;

  game.heal = (healer, target, amount) => {
    if (!isAlive(target)) {
      return;
    }
    amount *= 1 + (healer.fx?.brew || 0);
    const m = target.hp;
    restoreHp(target, amount);
    if (healer.kind === "c") {
      healer.healed += target.hp - m;
    }
    if (target.hp - m >= 8) {
      emit("heal", target.id, Math.round(target.hp - m));
    }
    if (target.fought > game.t - 8) {
      healer.fought = game.t;
    }
  };

  game.shield = (caster, target, amount, seconds) =>
    game.buff(target, "shield", amount * (1 + (caster.fx?.brew || 0)), seconds);

  const restoreHp = (unit, amount) => {
    if (isAlive(unit)) {
      unit.hp = Math.min(unit.st.hp, unit.hp + amount);
    }
  };

  const giveReward = (champ, gold, xp) => {
    gold *= 1 + champ.mod.gold;
    champ.gold += gold;
    champ.earned += gold;
    if (champ.lvl < MAX_LEVEL) {
      champ.xp += xp;
      while (champ.lvl < MAX_LEVEL && champ.xp >= xpForLevel(champ.lvl)) {
        champ.xp -= xpForLevel(champ.lvl);
        champ.lvl++;
        champ.pts++;
        const m = champ.st.hp;
        sim.refreshStats(champ);
        champ.hp += champ.st.hp - m;
        emit("lvl", champ.id, champ.lvl);
        sim.openRound(champ);
        if (champ.bot) {
          sim.spendPoints(champ);
        }
      }
    }
  };

  const kill = (victim, killer) => {
    victim.hp = 0;
    const h = game.champs.filter((S) => isAlive(S) && isEnemy(S, victim) && distance(S, victim) < 12);
    let m = killer?.kind === "c" ? killer : killer?.kind === "s" ? killer.owner : null;

    if (victim.kind === "c") {
      if (sim.ownedAugments(victim).some((augment) => augment.save?.(game, victim))) {
        return;
      }
      if (hasBuff(victim, "can")) {
        victim.hp = victim.st.hp * buffTotal(victim, "can");
        victim.buffs = [
          {
            k: "inv",
            v: 1,
            t: 1.2,
          },
        ];
        victim.dash = null;
        game.fx("dirilt", victim.x, victim.z, 2.2);
        return;
      }
      if (victim.fx.revive && game.t > (victim.reviveAt || 0)) {
        victim.reviveAt = game.t + 150;
        victim.hp = victim.st.hp * 0.4;
        victim.buffs = [
          {
            k: "inv",
            v: 1,
            t: 1.6,
          },
          {
            k: "stun",
            v: 1,
            t: 1.4,
          },
        ];
        victim.dash = null;
        emit("fx", "anahtarla", round2(victim.x), round2(victim.z), 2);
        return;
      }
      if (!m) {
        let O = 0;
        for (const Ae of game.champs) {
          if (isEnemy(Ae, victim) && (victim.by[Ae.id] || -99) > game.t - 10 && victim.by[Ae.id] > O) {
            O = victim.by[Ae.id];
            m = Ae;
          }
        }
      }
      if (m) {
        CHAMPIONS[m.champ].slain?.(game, m, victim);
        sim.fire(m, "slain", victim);
      }
      victim.dead = true;
      victim.d++;
      victim.goal = null;
      victim.respawn = (5 + victim.lvl * 1.3 + Math.min(12, game.t / 60)) * (1 - victim.mod.respawn);
      victim.path = [];
      victim.order = null;
      victim.dash = null;
      victim.wind = null;
      victim.buffs = [];
      victim.again = {};
      victim.eaten = victim.art = null;
      victim.heat = 0;
      if (victim.formn) {
        victim.formn = 0;
        if (victim.champ === "berkay") {
          victim.rage = 0;
        }
      }
      victim.kombo = 0;
      victim.roll = victim.charge = victim.rush = victim.exam = null;
      victim.speed = victim.momentum = 0;
      victim.pop = null;
      for (const O of game.ents) {
        if (O.kind === "s" && O.owner === victim) {
          O.till = Math.min(O.till, game.t + 1);
        }
      }
      const S = game.champs.filter(
        (O) => O !== m && isEnemy(O, victim) && (victim.by[O.id] || -99) > game.t - 10,
      );
      const N =
        clamp(280 + (victim.streak || 0) * 60 - Math.max(0, victim.d - victim.k - 2) * 25, 120, 600) +
        (game.first ? 0 : 100);
      if (m) {
        m.k++;
        m.streak = (m.streak || 0) + 1;
        giveReward(m, N, 110 + victim.lvl * 22);
        if (m.team < 2) {
          game.kills[m.team]++;
        }
      } else if (victim.team < 2) {
        game.kills[1 - victim.team]++;
      }
      S.forEach((O) => {
        O.a++;
        sim.fire(O, "assist", victim);
        giveReward(O, N * 0.45, 60 + victim.lvl * 15);
      });
      emit("kill", m ? m.slot : -1, victim.slot, game.first ? 0 : 1, m?.streak || 0);
      game.first = true;
      victim.streak = 0;
      victim.by = {};
      sim.fire(victim, "died", m);
      for (const friend of game.champs) {
        if (friend !== victim && friend.team === victim.team && isAlive(friend)) {
          sim.fire(friend, "palDied", victim);
        }
      }
    } else if (victim.kind === "m") {
      h.forEach((S) => giveReward(S, S === m ? 0 : 5, (34 / Math.sqrt(h.length)) * (victim.big ? 2.4 : 1)));
      if (m) {
        CHAMPIONS[m.champ].slain?.(game, m, victim);
        sim.fire(m, "slain", victim);
        m.cs++;
        giveReward(m, victim.big ? 55 : victim.rng ? 17 : 22, 0);
        emit("gold", m.slot, victim.id, victim.big ? 55 : victim.rng ? 17 : 22);
      }
    } else if (victim.kind === "t") {
      game.champs.filter((S) => isEnemy(S, victim)).forEach((S) => giveReward(S, 180, 90));
      emit("tower", victim.team, victim.tier);
    } else if (victim.kind === "s") {
      if (m && victim.owner !== m) {
        giveReward(m, victim.big ? 30 : 9, victim.big ? 25 : 8);
      }
    } else if (victim.kind === "j") {
      if (m) {
        giveReward(m, 110, 120);
      }
      victim.camp.at = game.t + 110;
      const S = m ? m.team : (h[0]?.team ?? 2);
      victim.camp.last = victim.tier;
      if (S < 2) {
        const N = game.champs.filter(
          (O) => O.team === S && isAlive(O) && (O === m || distance(O, victim) < 16),
        );
        N.forEach((O) => {
          if (O !== m) {
            giveReward(O, 60, 60);
          }
          return game.buff(O, victim.buff, 1, 80);
        });
        emit("obuf", S, victim.tier);
      }
    } else if (victim.kind === "b") {
      const S = m ? m.team : (h[0]?.team ?? 0);
      game.baronAt = game.t + 180;
      if (S < 2) {
        game.champs
          .filter((N) => N.team === S)
          .forEach((N) => {
            giveReward(N, 250, 200);
            if (isAlive(N)) {
              game.buff(N, "baron", 1, 100);
              game.buff(N, victim.buff, 1.8, 100);
            }
          });
        game.blessed = {
          team: S,
          till: game.t + 100,
        };
        emit("baron", S, victim.tier);
      }
    } else if (victim.kind === "n") {
      game.over = 1 - victim.team;
      emit("over", game.over);
    }

    emit(
      "die",
      victim.id,
      round2(victim.x),
      round2(victim.z),
      killer ? round2(killer.x) : 0,
      killer ? round2(killer.z) : 0,
    );
  };

  const directionTo = (from, x, z) => {
    const m = x - from.x;
    const S = z - from.z;
    const N = Math.hypot(m, S);
    return N < 0.01 ? [Math.sin(from.yaw || 0), Math.cos(from.yaw || 0), 0] : [m / N, S / N, N];
  };

  game.aim = (from, x, z, maxRange) => {
    const [S, N, O] = directionTo(from, x, z);
    const Ae = Math.min(O, maxRange);
    return {
      x: from.x + S * Ae,
      z: from.z + N * Ae,
    };
  };

  const strike = (attacker, target, amount, effects) => {
    if (
      target.kind === "c" &&
      attacker.kind === "c" &&
      target.fx.guard &&
      game.t > (target.guardAt || 0) &&
      !hasBuff(target, "inv") &&
      (effects.how || "abi") === "abi"
    ) {
      target.guardAt = game.t + 30;
      game.fx("nazar", target.x, target.z, 1.6);
      return;
    }

    dealDamage(attacker, target, amount, effects.how || "abi");

    if (!(!isAlive(target) || isStructure(target) || hasBuff(target, "inv"))) {
      if (effects.slow) {
        game.buff(target, "slow", effects.slow, effects.slowT || 1);
      }
      if (effects.stun) {
        game.buff(target, "stun", 1, effects.stun);
      }
      if (effects.silence) {
        game.buff(target, "silence", 1, effects.silence);
      }
      if (effects.root) {
        game.buff(target, "root", 1, effects.root);
      }
      if (effects.march && target.kind === "c") {
        game.buff(target, "march", 1, effects.march);
      }
      if (effects.weak) {
        game.buff(target, "weak", effects.weak, effects.weakT || 2);
      }
      if (effects.shred) {
        const S = target.buffs.find((N) => N.k === "shred");
        if (S) {
          S.v = Math.min(40, S.v + effects.shred);
          S.t = 4;
        } else {
          target.buffs.push({
            k: "shred",
            v: effects.shred,
            t: 4,
          });
        }
      }
      if (effects.knock) {
        const [S, N] = directionTo(attacker, target.x, target.z);
        game.shove(target, S * effects.knock, N * effects.knock);
      }
      if (effects.pull && target.kind !== "b") {
        const [S, N, O] = directionTo(target, attacker.x, attacker.z);
        const Ae = Math.max(0, O - effects.pull);
        game.shove(target, S * Ae, N * Ae, 20);
      }
      if (effects.pop && target.kind !== "b") {
        game.buff(target, "stun", 1, effects.pop);
        target.pop = {
          t: 0,
          d: effects.pop,
        };
      }
      effects.on?.(target);
      if (attacker.fx?.zap && game.t > (attacker.zapAt || 0) && (effects.how || "abi") === "abi") {
        attacker.zapAt = game.t + 3;
        let S = 2;
        for (const N of game.foes(
          {
            team: attacker.team,
            x: target.x,
            z: target.z,
          },
          4.5,
        )) {
          if (N !== target && S-- > 0) {
            game.fx("elektrik", N.x, N.z, 1);
            dealDamage(attacker, N, 50 + attacker.st.ap * 0.25, "dot");
          }
        }
      }
    }
  };

  game.strike = strike;

  const distanceToPath = (point, x0, z0, x1, z1) => {
    const N = x1 - x0;
    const O = z1 - z0;
    const Ae = clamp(((point.x - x0) * N + (point.z - z0) * O) / (N * N + O * O || 1), 0, 1);
    return Math.hypot(x0 + N * Ae - point.x, z0 + O * Ae - point.z);
  };

  game.shove = (unit, dx, dz, speed = 15) => {
    if (isStructure(unit) || unit.kind === "b" || !isAlive(unit) || hasBuff(unit, "inv")) {
      return;
    }
    const [S, N] = clampToArena(unit.x + dx, unit.z + dz, 0.55, 0, unit);
    unit.dash = {
      x: S,
      z: N,
      sp: speed,
      forced: 1,
      hit: new Set(),
      tot: Math.max(0.1, Math.hypot(dx, dz)),
      left: 0,
    };
    unit.wind = null;
  };

  const enemiesOf = (unit) => game.ents.filter((M) => isAlive(M) && isEnemy(unit, M));

  Object.assign(sim, {
    isEnemy,
    isExposed,
    dealDamage,
    restoreHp,
    kill,
    directionTo,
    strike,
    distanceToPath,
    enemiesOf,
  });
}
