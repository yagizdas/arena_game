import { ARENA } from "../data/arena.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { ITEMS } from "../data/items.js";
import { TOWER_RANGE, getAbility, quotePurchase } from "../data/rules.js";

export function installBots(sim) {
  const {
    random,
    botSkill,
    game,
    sideOf,
    isAlive,
    distance,
    hasBuff,
    isMinion,
    isStructure,
    moveSpeed,
    isEnemy,
    isExposed,
    spendPoints,
    buyItem,
    castAbility,
    isVisible,
  } = sim;

  const botShop = (champ) => {
    const M = CHAMPIONS[champ.champ].build;
    if (
      !champ.items.some((h) => h?.startsWith("simit")) &&
      champ.items.includes(null) &&
      champ.earned < 2500
    ) {
      buyItem(champ, "simit");
    }
    for (let h = 0; h < 6; h++) {
      const m = M.find((Ae) => !champ.items.includes(Ae));
      if (!m) {
        return;
      }
      if (buyItem(champ, m)) {
        continue;
      }
      const { used: S } = quotePurchase(m, champ.items);
      const N = [...(ITEMS[m].from || [])];
      S.forEach((Ae) => N.splice(N.indexOf(champ.items[Ae]), 1));
      if (N.length && N.some((Ae) => buyItem(champ, Ae))) {
        continue;
      }
      const O = champ.items.findIndex((Ae) => Ae?.startsWith("simit"));
      if (O >= 0 && !champ.items.includes(null) && champ.gold > 1200) {
        game.cmd(champ.slot, {
          c: "sell",
          i: O,
        });
        continue;
      }
      return;
    }
  };

  const AI_RULES = {
    hit: (g, M, h) =>
      g.f &&
      g.d < M.range * 0.93 &&
      !(M.far && g.d < 3) &&
      (h !== "r" || (g.f.hp < g.f.st.hp * 0.75 && g.odds > -0.7)) &&
      !g.fleeing &&
      g.f,
    near: (g, M, h) =>
      g.f &&
      g.d < M.range * 0.85 &&
      !g.fleeing &&
      (h !== "r" ||
        (g.odds > -0.6 && (g.f.hp < g.f.st.hp * 0.7 || g.near.filter((m) => m.d < M.range).length > 1))) &&
      g.f,
    gapq: (g, M) => g.f && g.d < M.range && !g.fleeing && g.odds > -0.25 && g.f,
    gap: (g, M) =>
      g.fleeing ? g.d < 6 && g.away : g.f && g.d > 2.4 && g.d < M.range + 1 && g.odds > 0.02 && g.f,
    flee: (g) => (g.fleeing ? g.d < 6 : g.f && g.d < 3 && g.f.st.range < 3) && g.away,
    fight: (g) => g.f && g.d < g.c.st.range + 0.8 && g.odds > -0.3 && !g.fleeing && g.f,
    fast: (g) => (g.fleeing ? g.d < 7 && g.away : g.f && g.d > 3.5 && g.d < 10 && g.odds > 0.1 && g.f),
    hide: (g) => (g.fleeing ? g.d < 7 && g.away : g.f && g.d > 2 && g.d < 8 && g.odds > -0.05 && g.f),
    zone: (g, M) => g.f && g.d < M.range + 1.5 && g.f,
    snipe: (g) =>
      g.foes.filter((M) => M.d < 26 && M.o.hp < M.o.st.hp * (M.d < 10 ? 0.55 : 0.3)).map((M) => M.o)[0],
  };

  const botThink = (champ) => {
    if (champ.pts) {
      spendPoints(champ);
    }

    const M = CHAMPIONS[champ.champ];
    const h = sideOf(champ.team);
    const m = champ.hp / champ.st.hp;
    const S = sim.inShop(champ);
    const N = (Ke) => game.cmd(champ.slot, Ke);

    if (sim.inBase(champ)) {
      sim.botAugment(champ);
    }

    if (S && (botShop(champ), m < 0.9)) {
      return N({
        c: "stop",
      });
    }

    if (champ.dash || hasBuff(champ, "stun") || hasBuff(champ, "march")) {
      return;
    }

    const O = game.champs
      .filter((Ke) => isAlive(Ke) && isEnemy(Ke, champ) && isVisible(champ, Ke))
      .map((Ke) => ({
        o: Ke,
        d: distance(Ke, champ),
      }))
      .sort((Ke, ht) => Ke.d - ht.d);

    const Ae = O.filter((Ke) => Ke.d < 10);

    const Qe = game.champs.filter(
      (Ke) => isAlive(Ke) && Ke !== champ && Ke.team === champ.team && distance(Ke, champ) < 10,
    );

    const ae = game.ents
      .filter((Ke) => isStructure(Ke) && Ke.team !== champ.team && Ke.hp > 0)
      .sort((Ke, ht) => distance(Ke, champ) - distance(ht, champ))[0];

    const ge = [2.2, 1.15, 0.5][botSkill];
    const Je = (Ke) => champ.rank[Ke] && (champ.cd[Ke] <= 0 || champ.again[Ke]?.till > game.t);
    const _e = random() < [0.22, 0.52, 0.8][botSkill];

    const k = {
      x: champ.x - h * 6,
      z: champ.z * 0.8,
    };

    const Z = (Ke, ht) => {
      if (!ht.id || Ke.aimAt) {
        return [ht.x, ht.z];
      }
      const pi = Math.min(0.9, (Ke.wait || 0) + (Ke.sp ? distance(champ, ht) / Ke.sp : 0));
      const un = ht.path?.length && !hasBuff(ht, "stun") && !hasBuff(ht, "root") ? moveSpeed(ht) : 0;
      const kn = un * pi * [0, 0.42, 0.8][botSkill];
      return [
        ht.x + Math.sin(ht.yaw) * kn + (random() - 0.5) * ge,
        ht.z + Math.cos(ht.yaw) * kn + (random() - 0.5) * ge,
      ];
    };

    const z = (Ke) => {
      if (champ.art || M.wait?.(champ)) {
        return 0;
      }
      for (const ht of ["r", "e", "w", "q"]) {
        if (Je(ht)) {
          const pi = getAbility(champ.champ, ht, champ.formn);
          const un = champ.again[ht]?.till > game.t && champ.again[ht];
          const kn = un?.ai ? un.ai(Ke) : pi.ai && !un ? pi.ai(Ke) : AI_RULES[pi.use]?.(Ke, pi, ht);
          if (kn && castAbility(champ, ht, ...Z(pi, kn))) {
            return !champ.path?.length || champ.dash ? 1 : 0;
          }
        }
      }
      return 0;
    };

    if (m < 0.55 && !hasBuff(champ, "regen")) {
      const Ke = champ.items.findIndex((ht) => ht?.startsWith("simit"));
      if (Ke >= 0) {
        N({
          c: "use",
          i: Ke,
        });
      }
    }

    if (m < 0.75 && !(Ae[0]?.d < 4)) {
      const Ke = game.zones.find(
        (ht) => ht.k === "askida" && ht.team === champ.team && distance(ht, champ) < 7,
      );
      if (Ke) {
        return N({
          c: "move",
          x: Ke.x,
          z: Ke.z,
        });
      }
    }

    // hurt: a glass of tea on the lane is worth a detour
    if (m < 0.6 && !(Ae[0]?.d < 5)) {
      const Ke = sim.nearestPack(champ, h);
      if (Ke) {
        return N({
          c: "move",
          x: Ke.x,
          z: Ke.z,
        });
      }
    }

    // a full purse makes dying cheap, then they rather fight on
    if (m < (champ.flee ? 0.4 : champ.gold > 1500 ? 0.14 : 0.23) && !S) {
      champ.flee = 1;
      const Ke = Ae[0];
      if (Ke && Ke.d < 7) {
        if (
          _e &&
          z({
            G: game,
            c: champ,
            f: Ke.o,
            d: Ke.d,
            hp: m,
            odds: -1,
            near: Ae,
            foes: O,
            pals: Qe,
            away: k,
            fleeing: 1,
          }) &&
          champ.dash
        ) {
          return;
        }
        if (m < 0.22 && champ.cd.f <= 0) {
          castAbility(champ, "f", 0, 0);
        }
        if (m < 0.15 && Ke.d < 3.5 && champ.cd.d <= 0) {
          castAbility(champ, "d", k.x, k.z);
        }
      }
      // no way home: wait behind the nearest building that still stands
      const Ue = game.ents
        .filter((ht) => isStructure(ht) && ht.team === champ.team && ht.hp > 0)
        .sort((ht, pi) => distance(ht, champ) - distance(pi, champ))
        .find((ht) => (champ.x - ht.x) * h > -3);
      return N({
        c: "move",
        x: (Ue ? Ue.x : -h * ARENA.N) - h * 2.5,
        z: champ.zo,
      });
    }

    champ.flee = 0;
    const f = game.ents.filter((Ke) => isMinion(Ke) && Ke.hp > 0);
    const J = f.filter((Ke) => Ke.team === champ.team);
    const y = game.t > 540;
    const $ = ae && J.some((Ke) => distance(Ke, ae) < TOWER_RANGE - 0.5);

    if (
      ae &&
      distance(ae, champ) < TOWER_RANGE + 0.6 &&
      ae.kind === "t" &&
      ae.hp > champ.st.ad * 4 &&
      (!$ || (ae.tgt === champ && (m < 0.6 || !y)))
    ) {
      return N({
        c: "move",
        x: champ.x - h * 6,
        z: champ.z,
      });
    }

    if (botSkill && _e) {
      const Ke = game.zones.find(
        (ht) =>
          ht.team !== champ.team &&
          ht.dmg &&
          !ht.follow &&
          ht.t < ht.next &&
          ht.r < 4 &&
          distance(ht, champ) < ht.r + 0.3,
      );
      if (Ke) {
        const [ht, pi] =
          Ke.x === champ.x && Ke.z === champ.z
            ? [-h, 0]
            : [(champ.x - Ke.x) / (distance(Ke, champ) || 1), (champ.z - Ke.z) / (distance(Ke, champ) || 1)];
        return N({
          c: "move",
          x: Ke.x + ht * (Ke.r + 1),
          z: Ke.z + pi * (Ke.r + 1),
        });
      }
    }

    const V = Ae.filter(
      (Ke) =>
        !(
          ae &&
          ae.kind === "t" &&
          distance(ae, Ke.o) < TOWER_RANGE &&
          !($ && (y || Ke.o.hp < Ke.o.st.hp * 0.35))
        ),
    ).sort((Ke, ht) => Ke.o.hp + Ke.d * 60 - ht.o.hp - ht.d * 60)[0];

    const ue = V?.o;

    const re = ue
      ? m + Qe.length * 0.75 + champ.lvl * 0.12 - (ue.hp / ue.st.hp + (Ae.length - 1) * 0.75 + ue.lvl * 0.12)
      : 0;

    const Te = {
      G: game,
      c: champ,
      f: ue,
      d: V ? V.d : 99,
      hp: m,
      odds: re,
      near: Ae,
      foes: O,
      pals: Qe,
      away: k,
      fleeing: 0,
    };

    if (_e && z(Te)) {
      return;
    }

    if (ue) {
      if (re > -0.15 || ue.hp < ue.st.hp * 0.3) {
        return champ.st.range > 3 && V.d < 3 && champ.atk > 0.25
          ? N({
              c: "move",
              x: champ.x - h * 3,
              z: champ.z + champ.zo,
            })
          : N({
              c: "atk",
              id: ue.id,
            });
      }
      if (re < -0.7 && V.d < 7) {
        return N({
          c: "move",
          x: champ.x - h * 6,
          z: champ.z * 0.5,
        });
      }
    }

    if (botSkill && !Ae.length && m > 0.7 && champ.lvl >= 4 && champ.lvl < 13) {
      const Ke = game.ents.find(
        (ht) =>
          ht.kind === "j" &&
          ht.hp > 0 &&
          distance(ht, champ) < 15 &&
          !hasBuff(champ, ht.buff) &&
          (ht.tgt === champ || (!ht.tgt && Math.sign(ht.x) === -h)),
      );
      if (
        Ke &&
        game.champs.filter(
          (ht) => ht.team === champ.team && isAlive(ht) && distance(ht, Ke) < distance(champ, Ke),
        ).length === 0
      ) {
        return N({
          c: "atk",
          id: Ke.id,
        });
      }
    }

    const je = game.ents.find((Ke) => Ke.kind === "b" && Ke.hp > 0);
    const kt = game.champs.filter((Ke) => Ke.team === champ.team);
    const gA = kt.filter(isAlive).length;
    const ZA = game.champs.filter((Ke) => Ke.team !== champ.team && Ke.dead).length;

    if (
      je &&
      champ.lvl >= 6 &&
      m > 0.5 &&
      Math.abs(champ.x) < 26 &&
      (je.tgt?.team === champ.team || (gA >= Math.min(2, kt.length) && ZA >= Math.max(1, kt.length - 2)))
    ) {
      if (distance(champ, je) < 6 && Je("q") && !M.q.aimAt) {
        castAbility(champ, "q", je.x, je.z);
      }
      return N({
        c: "atk",
        id: je.id,
      });
    }

    const mA = [...f, ...game.ents.filter((Ke) => Ke.kind === "s" && Ke.hp > 0)].filter(
      (Ke) =>
        Ke.team !== champ.team &&
        distance(Ke, champ) < 9 &&
        !(ae && ae.kind === "t" && distance(ae, Ke) < TOWER_RANGE - champ.st.range && !$),
    );

    const aA = mA
      .filter((Ke) => Ke.hp < champ.st.ad * 1.15)
      .sort((Ke, ht) => distance(Ke, champ) - distance(ht, champ))[0];

    if (mA.length >= 3) {
      for (const Ke of ["q", "w"]) {
        if (
          M[Ke].farm &&
          !champ.formn &&
          !M.wait?.(champ) &&
          Je(Ke) &&
          random() < (y ? 0.6 : 0.3) &&
          distance(mA[0], champ) < M[Ke].range
        ) {
          const ht = M[Ke].aimAt ? aA : mA[0];
          if (ht) {
            castAbility(champ, Ke, ht.x, ht.z);
          }
          break;
        }
      }
    }

    if (aA) {
      return N({
        c: "atk",
        id: aA.id,
      });
    }

    if (ae && isExposed(ae) && $ && distance(ae, champ) < 13 && !mA.some((Ke) => distance(Ke, champ) < 3)) {
      return N({
        c: "atk",
        id: ae.id,
      });
    }

    if (mA.length && (J.some((Ke) => distance(Ke, champ) < 7) || mA.length < 3)) {
      return N({
        c: "atk",
        id: mA.sort((Ke, ht) => Ke.hp - ht.hp)[0].id,
      });
    }

    const lA = J.reduce((Ke, ht) => Math.max(Ke, ht.x * h), -99);

    const tA = game.ents
      .filter((Ke) => Ke.kind === "t" && Ke.team === champ.team && Ke.hp > 0)
      .reduce((Ke, ht) => Math.max(Ke, ht.x * h), -ARENA.N);

    const $A = Math.max(tA - 1, lA - (champ.st.range > 3 ? 3.2 : 1.2));

    if (Math.abs(champ.x - $A * h) > 1 || Math.abs(champ.z - champ.zo) > 1.2) {
      N({
        c: "move",
        x: $A * h,
        z: champ.zo + (random() - 0.5),
      });
    }
  };

  Object.assign(sim, {
    botShop,
    botThink,
  });
}
