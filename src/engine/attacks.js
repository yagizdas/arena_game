import { CHAMPIONS } from "../data/champions/index.js";

export function installAttacks(sim) {
  const {
    random,
    botSkill,
    game,
    emit,
    fountainX,
    isAlive,
    distance,
    hasBuff,
    buffTotal,
    isMinion,
    isStructure,
    rollEnd,
    stepCharge,
    stepRush,
    coastChair,
    stopMomentum,
    cannotMove,
    clampToArena,
    walkTo,
    followPath,
    isEnemy,
    isExposed,
    dealDamage,
    restoreHp,
    refreshStats,
  } = sim;

  const landAttack = (attacker, target) => {
    let h = attacker.st.ad;
    let m = "atk";
    let S = attacker.kind === "t" ? "kule" : "cakil";
    const N = attacker.kind === "c" ? CHAMPIONS[attacker.champ] : null;

    if (N) {
      attacker.buffs = attacker.buffs.filter((Ae) => Ae.k !== "invis");
      h += attacker.formn && N.alt?.melee ? attacker.st.ap * 0.35 : attacker.st.ap * (N.apHit || 0);
      S = N.shot;
      attacker.hits = (attacker.hits || 0) + 1;
      if (attacker.fx.drill) {
        attacker.drill = attacker.drillOn === target ? Math.min(attacker.fx.drill, attacker.drill + 1) : 0;
        attacker.drillOn = target;
        h += attacker.drill * 5;
      }
      if (attacker.fx.third && attacker.hits % 3 === 0) {
        h +=
          20 +
          Math.min(
            isStructure(target) || target.kind === "c" ? 1e9 : 90,
            isStructure(target) ? 0 : target.st.hp * 0.04,
          );
      }
      if (random() < attacker.st.crit) {
        h *= (attacker.fx.lotto ? 1.9 : 1.75) + attacker.mod.critDmg;
        m = "crit";
        if (attacker.fx.lotto) {
          attacker.gold += attacker.fx.lotto;
          attacker.earned += attacker.fx.lotto;
        }
      }
      const O = attacker.buffs.find((Ae) => Ae.k === "power");
      if (O) {
        h += O.v;
        O.t = 0;
        m = "crit";
      }
      if (attacker.fx.mom && game.t > (attacker.momAt || 0) && !isStructure(target)) {
        attacker.momAt = game.t + 8;
        game.shots.push({
          id: game.nid++,
          x: attacker.x,
          z: attacker.z,
          home: target,
          sp: 15,
          dmg: h,
          src: attacker,
          team: attacker.team,
          k: "terlik",
          how: m,
          stun: 0.7,
        });
        return;
      }
    }

    if (N?.hit) {
      const O = N.hit(game, attacker, target);
      if (O) {
        h += O;
        m = "crit";
        game.fx("tus", target.x, target.z, 0.9);
      }
    }
    if (N) {
      for (const augment of sim.ownedAugments(attacker)) {
        h += augment.hit?.(game, attacker, target) || 0;
      }
    }

    if (
      N
        ? N.range > 3 && !attacker.formn && !hasBuff(attacker, "magara")
        : attacker.rng || attacker.kind === "t"
    ) {
      const O = (Qe, ae) =>
        game.shots.push({
          id: game.nid++,
          x: attacker.x,
          z: attacker.z,
          home: Qe,
          sp: attacker.kind === "t" ? 17 : 15,
          dmg: ae,
          src: attacker,
          team: attacker.team,
          k: S,
          how: m,
          y0: attacker.kind === "t" ? 5 : 1.2,
        });
      O(target, h);
      const Ae = buffTotal(attacker, "multi");
      if (Ae) {
        let Qe = 2;
        for (const ae of game.foes(
          target.team === attacker.team
            ? attacker
            : {
                team: attacker.team,
                x: target.x,
                z: target.z,
              },
          4,
        )) {
          if (ae !== target && Qe-- > 0) {
            O(ae, h * Ae);
          }
        }
      }
    } else {
      dealDamage(attacker, target, h, m);
    }
  };

  const attackRange = (unit, target) =>
    unit.st.range +
    (target.kind === "n"
      ? 2.9
      : target.kind === "t"
        ? 1.2
        : target.kind === "b"
          ? 1.3
          : isMinion(target)
            ? 0
            : 0.2);

  const attackTarget = (unit, target, dt, chase = true) => {
    if (distance(unit, target) <= attackRange(unit, target) || unit.wind) {
      unit.path = [];
      if (unit.wind) {
        unit.yaw = Math.atan2(target.x - unit.x, target.z - unit.z);
        if ((unit.wind.t -= dt) <= 0) {
          const S = unit.wind.e;
          unit.wind = null;
          if (isAlive(S)) {
            landAttack(unit, S);
          }
        }
      } else if (unit.atk <= 0) {
        unit.atk = 1 / unit.st.as;
        unit.wind = {
          e: target,
          t: Math.min(0.22, 0.3 / unit.st.as),
        };
        unit.aseq++;
        unit.yaw = Math.atan2(target.x - unit.x, target.z - unit.z);
      }
    } else if (chase) {
      if (!unit.path?.length || (unit.re = (unit.re || 0) - dt) <= 0) {
        walkTo(unit, target.x, target.z);
        unit.re = 0.25;
      }
      followPath(unit, dt);
    }
  };

  const isVisible = (unit, target) =>
    !hasBuff(target, "invis") && !hasBuff(target, "inv") && !(target.hidden && target.team !== unit.team);

  const nearestEnemy = (unit, range, filter) => {
    let m = null;
    let S = range;
    for (const N of game.ents) {
      if (isAlive(N) && isEnemy(unit, N) && isVisible(unit, N) && isExposed(N) && (!filter || filter(N))) {
        const O = distance(unit, N);
        if (O < S) {
          S = O;
          m = N;
        }
      }
    }
    return m;
  };

  /**
   * Bora's ultimate: nobody is in charge of this one any more. It clubs the closest cave friend,
   * then its own minions, and with nobody around its own head. Bora gets the credit.
   */
  const stepCaveman = (champ, dt) => {
    const { v: hitDamage, src } = champ.buffs.find((buff) => buff.k === "magara");
    champ.speed = 0;
    champ.order = null;
    // everybody should get a share of the beating
    const crowd = (other) =>
      4 * game.champs.filter((c) => c !== champ && c.brawl === other && hasBuff(c, "magara")).length;
    const near = (accept, range) =>
      game.ents
        .filter(
          (other) =>
            other !== champ &&
            other.team === champ.team &&
            isAlive(other) &&
            !hasBuff(other, "inv") &&
            accept(other) &&
            distance(champ, other) < range,
        )
        .sort((a, b) => distance(champ, a) + crowd(a) - distance(champ, b) - crowd(b))[0];
    if (!isAlive(champ.brawl) || (champ.brawlFor = (champ.brawlFor || 0) - dt) <= 0) {
      champ.brawl =
        near((other) => other.kind === "c" && hasBuff(other, "magara"), 18) ||
        near((other) => other.kind === "m" || other.kind === "s", 8) ||
        champ;
      champ.brawlFor = 1.2;
    }
    const target = champ.brawl;
    const away = distance(champ, target);
    if (target !== champ && away > 1.7) {
      champ.wind = null;
      if (!champ.path?.length || (champ.re = (champ.re || 0) - dt) <= 0) {
        walkTo(champ, target.x, target.z);
        champ.re = 0.2;
      }
      return followPath(champ, dt);
    }
    champ.path = [];
    if (target !== champ) {
      champ.yaw = Math.atan2(target.x - champ.x, target.z - champ.z);
    }
    if (champ.wind) {
      if ((champ.wind.t -= dt) <= 0) {
        champ.wind = null;
        const self = target === champ ? 0.45 : 1;
        dealDamage(src || champ, target, hitDamage * self * (target.kind === "c" ? 1 : 2.5), "abi");
        game.fx("sopa", target.x, target.z, 1.1);
      }
    } else if (champ.atk <= 0) {
      champ.atk = 0.75;
      champ.wind = { e: target, t: 0.2 };
      champ.aseq++;
    }
  };

  const stepChampion = (champ, dt) => {
    for (const S in champ.cd) {
      champ.cd[S] = Math.max(0, champ.cd[S] - dt);
    }

    if (!champ.dead) {
      CHAMPIONS[champ.champ].tick?.(game, champ, dt);
      sim.fire(champ, "tick", dt);
      if (champ.dead) {
        return;
      }
      if (champ.formn) {
        const S = CHAMPIONS[champ.champ].alt.tired;
        if (S && champ.hp > champ.st.hp * 0.12) {
          champ.hp -= champ.st.hp * S * dt;
        }
        if (game.t > champ.formTill) {
          game.form(champ, 0);
        }
      }
      if (champ.art && champ.art.till < game.t + 0.15) {
        game.paint(champ.slot, null);
      }
      if (champ.eaten) {
        const S = champ.eaten;
        if (S.by.dead || game.t >= S.till - 0.05) {
          champ.eaten = null;
          champ.buffs = champ.buffs.filter((N) => N.k !== "ic" && N.k !== "inv" && N.k !== "stun");
          const N = S.by.yaw || 0;
          [champ.x, champ.z] = clampToArena(S.by.x + Math.sin(N) * 1.2, S.by.z + Math.cos(N) * 1.2);
          game.shove(champ, Math.sin(N) * 2.4, Math.cos(N) * 2.4);
          if (!S.by.dead) {
            dealDamage(S.by, champ, S.dmg, "abi");
            game.say(S.by, "Püfff!");
          }
          if (champ.dead) {
            return;
          }
        } else {
          champ.x = S.by.x;
          champ.z = S.by.z;
        }
      }
    }

    {
      const S = dt * (3 + (champ.fx.gold || 0)) * (champ.bot ? 0.88 : 1) * (1 + champ.mod.gold);
      champ.gold += S;
      champ.earned += S;
    }

    if (champ.dead) {
      if (champ.bot) {
        sim.botAugment(champ);
        sim.botShop(champ);
      }
      if ((champ.respawn -= dt) <= 0) {
        champ.dead = false;
        champ.left = false;
        refreshStats(champ);
        champ.hp = champ.st.hp;
        champ.x = fountainX(champ.team);
        champ.z = (champ.slot % 5) * 1.4 - 3;
        champ.path = [];
        emit("born", champ.id);
      }
      return;
    }

    refreshStats(champ);

    for (const [key, recast] of Object.entries(champ.again)) {
      if (recast.early && recast.from <= game.t && !champ.dash) {
        const [x, z] = recast.early;
        recast.early = null;
        sim.castAbility(champ, key, x, z);
      }
    }

    // away from the fight the body recovers quickly: there is no way home to heal
    const rested = game.t - (champ.fought || -9) > 6;
    restoreHp(
      champ,
      (champ.st.reg * (rested ? 2.5 : 1) + (rested ? champ.st.hp * 0.008 : 0)) * dt +
        buffTotal(champ, "regen") * dt +
        (champ.fx.nap && game.t - (champ.fought || -9) > 5 ? champ.st.hp * champ.fx.nap * dt : 0),
    );

    // the base heals and sells until you walk out of it
    if (!champ.left) {
      if (Math.abs(champ.x - fountainX(champ.team)) > 9) {
        champ.left = true;
      } else {
        restoreHp(champ, champ.st.hp * 0.16 * dt);
      }
    }

    if (champ.bot && (champ.think -= dt) <= 0) {
      champ.think = [0.6, 0.38, 0.22][botSkill];
      sim.botThink(champ);
    }

    if (
      champ.roll &&
      (hasBuff(champ, "stun") ||
        hasBuff(champ, "root") ||
        hasBuff(champ, "march") ||
        hasBuff(champ, "magara") ||
        champ.dash)
    ) {
      rollEnd(champ);
    }

    if ((champ.charge || champ.rush) && cannotMove(champ)) {
      stopMomentum(champ);
    }

    if (champ.dash || hasBuff(champ, "stun") || champ.exam) {
      champ.wind = null;
      champ.speed = 0;
      return;
    }

    if (hasBuff(champ, "magara")) {
      return stepCaveman(champ, dt);
    }

    if (champ.brawl) {
      champ.brawl = null;
      champ.path = [];
      champ.wind = null;
    }

    if (champ.charge) {
      return stepCharge(champ, dt);
    }

    if (champ.rush) {
      return stepRush(champ, dt);
    }

    if (CHAMPIONS[champ.champ].wheels && !champ.formn && !champ.path?.length) {
      coastChair(champ, dt);
    }

    if (champ.roll) {
      return game.rollGo(champ, dt);
    }

    if (hasBuff(champ, "march")) {
      champ.wind = null;
      if (!champ.path?.length || !champ.marching) {
        walkTo(champ, fountainX(champ.team), 0);
        champ.marching = 1;
      }
      followPath(champ, dt);
      return;
    }

    if (champ.marching) {
      champ.marching = 0;
      champ.path = [];
    }

    if (hasBuff(champ, "spin")) {
      champ.wind = null;
      if (champ.order?.t === "atk" && isAlive(champ.order.e)) {
        if (distance(champ, champ.order.e) > 1.2) {
          walkTo(champ, champ.order.e.x, champ.order.e.z);
        } else {
          champ.path = [];
        }
      }
      followPath(champ, dt);
      return;
    }

    const h = champ.order;

    if (h?.t === "atk") {
      if (isAlive(h.e) && isVisible(champ, h.e)) {
        return attackTarget(champ, h.e, dt);
      }
      champ.order = null;
      champ.path = [];
      champ.wind = null;
    }

    if (h?.t === "amove") {
      const S = nearestEnemy(champ, Math.max(7, champ.st.range + 1));
      if (S) {
        attackTarget(champ, S, dt);
        champ.re2 = 1;
        return;
      }
      if (champ.re2) {
        champ.re2 = 0;
        walkTo(champ, h.x, h.z);
      }
    }

    if (champ.path?.length) {
      followPath(champ, dt);
      if (!champ.path.length && h?.t !== "amove") {
        champ.order = null;
      }
      return;
    }

    const m = !hasBuff(champ, "invis") && nearestEnemy(champ, champ.st.range + 1.2);

    if (m) {
      attackTarget(champ, m, dt, false);
    } else {
      champ.wind = null;
    }
  };

  Object.assign(sim, {
    landAttack,
    attackTarget,
    isVisible,
    nearestEnemy,
    stepChampion,
  });
}
