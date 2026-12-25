import { clamp } from "../core/math.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { ITEMS } from "../data/items.js";
import { DEFAULT_CHAMPION, getAbility, purchaseError, quotePurchase } from "../data/rules.js";
import { MAX_RANK, SPELLS } from "../data/spells.js";

export function installChampions(sim) {
  const {
    players,
    game,
    emit,
    round2,
    addEntity,
    fountainX,
    isAlive,
    distance,
    hasBuff,
    buffTotal,
    clampToArena,
    ghostUntil,
    walkTo,
    isEnemy,
    restoreHp,
    strike,
    enemiesOf,
  } = sim;

  const endDash = (unit, dash, reached) => {
    unit.dash = null;
    if (dash.inv) {
      unit.buffs = unit.buffs.filter((m) => m.k !== "inv");
    }
    [unit.x, unit.z] = clampToArena(unit.x, unit.z, 0.55, ghostUntil(unit));
    if (dash.held && isAlive(dash.held)) {
      strike(unit, dash.held, 0, {
        stun: dash.stun,
      });
      [dash.held.x, dash.held.z] = clampToArena(dash.held.x, dash.held.z, 0.55, 0, unit);
    }
    if (dash.land) {
      game.circle(unit, unit.x, unit.z, dash.land.r, dash.land.dmg, {
        k: "inis",
        ...dash.land,
      });
    }
    dash.end?.(reached);
  };

  const stepDash = (unit, dt) => {
    const h = unit.dash;

    if (h.to) {
      if (!isAlive(h.to) || hasBuff(h.to, "invis") || (h.el += dt) > 1.5) {
        return endDash(unit, h, false);
      }
      h.x = h.to.x;
      h.z = h.to.z;
    }

    if (h.dur) {
      h.el += dt;
      const Ae = Math.min(1, h.el / h.dur);
      unit.x = h.sx + (h.x - h.sx) * Ae;
      unit.z = h.sz + (h.z - h.sz) * Ae;
      h.left = h.tot * (1 - Ae);
      if (Ae >= 1) {
        endDash(unit, h, true);
      }
      return;
    }

    const m = h.x - unit.x;
    const S = h.z - unit.z;
    const N = Math.hypot(m, S);
    const O = h.sp * dt;

    if (h.to && N <= O + 1.1) {
      return endDash(unit, h, true);
    }

    if (N <= O) {
      unit.x = h.x;
      unit.z = h.z;
      return endDash(unit, h, true);
    }

    unit.x += (m / N) * O;
    unit.z += (S / N) * O;
    h.left = N;

    if (h.to && N > 0.2) {
      unit.yaw = Math.atan2(m, S);
    }

    if (h.held) {
      if (isAlive(h.held)) {
        h.held.x = unit.x + (m / N) * 1.1;
        h.held.z = unit.z + (S / N) * 1.1;
        h.held.path = [];
        game.buff(h.held, "stun", 1, 0.12);
      } else {
        h.held = null;
      }
    }

    if (h.catch) {
      for (const Ae of game.shots) {
        if (
          Ae.team !== unit.team &&
          Ae.team < 2 &&
          !Ae.deco &&
          Ae.k !== "kule" &&
          !Ae.dead &&
          Math.hypot(Ae.x - unit.x, Ae.z - unit.z) < 1.6
        ) {
          Ae.dead = 1;
          if (!h.caught) {
            h.caught = 1;
            game.fx("tut", unit.x, unit.z, 1.4);
            h.catch();
          }
        }
      }
    }

    if (h.dmg) {
      for (const Ae of enemiesOf(unit)) {
        if (!h.hit.has(Ae) && distance(Ae, unit) < 1.3) {
          h.hit.add(Ae);
          const Qe = Ae.kind === "c" || Ae.kind === "j";
          strike(unit, Ae, h.dmg, {
            slow: h.slow,
            slowT: h.slowT,
            stun: h.grab ? 0 : h.stun,
          });
          if (!unit.dash) {
            return;
          }
          if (h.grab && Qe && !h.held && isAlive(Ae) && !hasBuff(Ae, "inv")) {
            h.held = Ae;
            Ae.dash = null;
          }
        }
      }
    }
  };

  const refreshStats = (champ) => {
    const M = CHAMPIONS[champ.champ];
    const h = champ.lvl - 1;

    const m = {
      hp: M.hp + M.hpl * h,
      ad: M.ad + M.adl * h,
      ap: 0,
      ar: M.ar + 3.6 * h,
      as: 0,
      ms: M.ms,
      cdr: 0,
      ls: 0,
      reg: 2 + h * 0.35,
      crit: 0,
      range: champ.formn && M.alt ? M.alt.range : M.range,
    };

    const S = {};

    if (champ.formn && M.alt?.st) {
      const N = M.alt.st(champ.formR || 1);
      for (const O in N) {
        m[O] += N[O];
      }
    }

    for (const N of champ.items) {
      const O = N && ITEMS[N.split(":")[0]];
      if (O) {
        const Qe = N === champ.up ? 1.3 + 0.2 * champ.rank.r : 1;
        for (const Ae in O.st) {
          m[Ae] += O.st[Ae] * Qe;
        }
        for (const Ae of ITEM_EFFECTS) {
          if (O[Ae]) {
            S[Ae] = (S[Ae] || 0) + O[Ae];
          }
        }
      }
    }

    {
      let q = buffTotal(champ, "yuttum");
      if (q) {
        m.ls += 0.09 * q;
        m.ad += 11 * q;
        m.ap += 19 * q;
      }
      if ((q = buffTotal(champ, "kaset"))) {
        m.cdr += 0.14 * q;
        m.ms += 0.4 * q;
        m.reg += 2 * q;
      }
      if ((q = buffTotal(champ, "neon"))) {
        m.as += 0.22 * q;
        m.ad += 9 * q;
        m.ap += 18 * q;
      }
      if ((q = buffTotal(champ, "plak"))) {
        m.hp += (110 + champ.lvl * 10) * q;
        m.ar += 14 * q;
        m.reg += 9 * q;
      }
      if ((q = buffTotal(champ, "araba"))) {
        m.ms += 0.6 * q;
      }
    }

    if (hasBuff(champ, "hile")) {
      m.ls += 0.24;
      m.range += 1.1;
      m.as += 0.45;
    }
    if (hasBuff(champ, "demir")) {
      m.range += 0.9;
      m.as += 0.25;
    }
    if (hasBuff(champ, "serum")) {
      m.ar += buffTotal(champ, "serum");
    }

    if (S.fast && game.t - (champ.fought ?? -9) > 3) {
      m.ms *= 1 + S.fast;
    }

    m.ms = Math.min(m.ms, M.ms + 1.9);
    m.as = Math.min(2.2, M.as * (1 + m.as + h * 0.02 + buffTotal(champ, "as")));
    m.cdr = Math.min(0.4, m.cdr);
    champ.st = m;
    champ.fx = S;

    if (CHAMPIONS[champ.champ].stats) {
      CHAMPIONS[champ.champ].stats(champ, m);
    }

    if (hasBuff(champ, "magara")) {
      m.range = Math.min(1.9, m.range);
    }

    if (champ.hp > m.hp) {
      champ.hp = m.hp;
    }
  };

  const ITEM_EFFECTS = [
    "third",
    "drill",
    "lotto",
    "pen",
    "mom",
    "burn",
    "brew",
    "zap",
    "zapnext",
    "thorn",
    "nap",
    "save",
    "guard",
    "revive",
    "gold",
    "fast",
    "tough",
  ];

  game.champs = players.map((g, M) => {
    const h = addEntity({
      kind: "c",
      team: g.team,
      slot: M,
      champ: typeof g.champ == "string" && Object.hasOwn(CHAMPIONS, g.champ) ? g.champ : DEFAULT_CHAMPION,
      name: g.name,
      bot: !!g.bot,
      x: fountainX(g.team),
      z: (M % 5) * 1.4 - 3,
      yaw: g.team ? -Math.PI / 2 : Math.PI / 2,
      lvl: 1,
      xp: 0,
      gold: 500,
      earned: 0,
      items: [null, null, null, null, null, null],
      rank: {
        q: 0,
        w: 0,
        e: 0,
        r: 0,
      },
      pts: 1,
      cd: {
        q: 0,
        w: 0,
        e: 0,
        r: 0,
        d: 0,
        f: 0,
      },
      cdm: {
        q: 1,
        w: 1,
        e: 1,
        r: 1,
      },
      k: 0,
      d: 0,
      a: 0,
      cs: 0,
      // damage to champions, damage to buildings, damage taken, healing done
      toChamps: 0,
      toTowers: 0,
      taken: 0,
      healed: 0,
      by: {},
      again: {},
      aseq: 0,
      atk: 0,
      think: M * 0.05,
      zo: ((M % 3) - 1) * 1.7,
    });
    refreshStats(h);
    h.hp = h.st.hp;
    return h;
  });

  const canLevel = (champ, key) =>
    champ.pts > 0 && champ.rank[key] < MAX_RANK[key] && (key !== "r" || champ.lvl >= (champ.rank.r ? 10 : 5));

  const spendPoints = (champ) => {
    const M = CHAMPIONS[champ.champ].ord || "qwe";
    while (champ.pts > 0) {
      const h = ["r", ...[...M].filter((m) => !champ.rank[m]), ...M].find((m) => canLevel(champ, m));
      if (!h) {
        return;
      }
      champ.rank[h]++;
      champ.pts--;
    }
  };

  const inShop = (champ) => champ.dead || Math.abs(champ.x - fountainX(champ.team)) < 7;

  const buyItem = (champ, item) => {
    if (!inShop(champ) || purchaseError(item, champ.items, champ.gold)) {
      return false;
    }
    const h = ITEMS[item];
    const { cost: m, used: S } = quotePurchase(item, champ.items);
    const N = [...champ.items];
    let O = h.use ? N.findIndex((Qe) => Qe?.startsWith(item + ":")) : -1;
    if (O >= 0) {
      N[O] = `${item}:${+N[O].split(":")[1] + 1}`;
    } else {
      S.forEach((Qe) => {
        N[Qe] = null;
      });
      O = N.indexOf(null);
      N[O] = h.use ? item + ":1" : item;
    }
    champ.items = N;
    champ.gold -= m;
    const Ae = champ.st.hp;
    refreshStats(champ);
    if (isAlive(champ)) {
      champ.hp += Math.max(0, champ.st.hp - Ae);
    }
    emit("buy", champ.slot, item);
    return true;
  };

  const castAbility = (champ, key, x, z, drawing) => {
    if (
      !isAlive(champ) ||
      hasBuff(champ, "stun") ||
      hasBuff(champ, "march") ||
      champ.dash ||
      game.over >= 0
    ) {
      return false;
    }

    if (key === "d" || key === "f") {
      if (champ.cd[key] > 0) {
        return false;
      }
      champ.recall = 0;
      champ.cd[key] = SPELLS[key].cd;
      if (key === "d") {
        game.blink(champ, x, z, 4.6);
      } else {
        restoreHp(champ, champ.st.hp * 0.25);
        game.buff(champ, "haste", 0.3, 1.5);
        emit("fx", "sifa", round2(champ.x), round2(champ.z), 1.5);
      }
      return true;
    }

    const S = getAbility(champ.champ, key, champ.formn);
    const N = champ.rank[key];
    const O = champ.again[key];
    const Ae = game.ev.length;

    if (
      champ.art ||
      !N ||
      hasBuff(champ, "silence") ||
      hasBuff(champ, "magara") ||
      champ.exam ||
      (champ.roll && key !== "e") ||
      (champ.charge && key !== "w") ||
      (S.i === "dash" && hasBuff(champ, "root"))
    ) {
      return false;
    }

    if (O && O.till > game.t) {
      if (O.from > game.t) {
        // pressed a little early: it goes off as soon as it may
        if (!champ.bot) {
          O.early = [x, z];
        }
        return false;
      }
      delete champ.again[key];
      O.fn(x, z);
    } else {
      if (champ.cd[key] > 0) {
        return false;
      }
      const Qe = champ.cd[key];
      champ.cd[key] = S.cd[N - 1] * (1 - champ.st.cdr);
      if (S.go(game, champ, N, x, z, drawing) === false) {
        champ.cd[key] = Qe;
        game.ev.length = Ae;
        emit("no", champ.slot, key);
        return false;
      }
      if (S.heat) {
        champ.heat = Math.min(100, (champ.heat || 0) + S.heat);
        champ.heatAt = game.t;
      }
      champ.cdm[key] = S.cd[N - 1] * (1 - champ.st.cdr);
      if (champ.fx.zapnext && game.t > (champ.zapnextAt || 0)) {
        champ.zapnextAt = game.t + 1.5;
        game.buff(champ, "power", 25 + champ.st.ad * 0.35 + champ.st.ap * 0.4, 5);
      }
    }

    CHAMPIONS[champ.champ].cast?.(game, champ, key);
    champ.recall = 0;

    if (!S.hide) {
      champ.buffs = champ.buffs.filter((Qe) => Qe.k !== "invis");
    }

    champ.cseq = (champ.cseq || 0) + 1;
    game.ev.splice(Ae, 0, ["cast", champ.id, key]);
    champ.wind = null;
    return true;
  };

  const coordinate = (value, limit) =>
    typeof value == "number" && isFinite(value) ? clamp(value, -limit, limit) : null;

  game.cmd = (slot, command) => {
    const h = Number.isInteger(slot) && slot >= 0 ? game.champs[slot] : null;

    if (!h || !command || typeof command != "object" || game.over >= 0) {
      return;
    }

    const m = coordinate(command.x, 60);
    const S = coordinate(command.z, 60);

    if (command.c === "move" && m !== null && S !== null) {
      h.order = {
        t: "move",
      };
      h.goal = [m, S];
      h.wind = null;
      h.recall = 0;
      if (isAlive(h)) {
        walkTo(h, m, S);
      }
    } else if (command.c === "amove" && m !== null && S !== null) {
      h.order = {
        t: "amove",
        x: m,
        z: S,
      };
      h.recall = 0;
      if (isAlive(h)) {
        walkTo(h, m, S);
      }
    } else if (command.c === "atk") {
      const N = game.ents.find((O) => O.id === command.id);
      if (isAlive(N) && isEnemy(h, N)) {
        h.order = {
          t: "atk",
          e: N,
        };
        h.recall = 0;
      }
    } else if (command.c === "stop") {
      h.order = {
        t: "hold",
      };
      h.path = [];
      h.wind = null;
    } else if (
      command.c === "cast" &&
      ["q", "w", "e", "r", "d", "f"].includes(command.k) &&
      m !== null &&
      S !== null
    ) {
      castAbility(h, command.k, m, S, command.s);
    } else if (command.c === "art") {
      game.paint(slot, command.d);
    } else if (command.c === "learn" && ["q", "w", "e", "r"].includes(command.k) && canLevel(h, command.k)) {
      h.rank[command.k]++;
      h.pts--;
    } else if (command.c === "buy" && typeof command.id == "string") {
      buyItem(h, command.id);
    } else if (command.c === "sell" && Number.isInteger(command.i) && h.items[command.i] && inShop(h)) {
      const [N, O] = h.items[command.i].split(":");
      h.gold += Math.floor(ITEMS[N].cost * 0.6 * (+O || 1));
      h.items[command.i] = null;
      refreshStats(h);
    } else if (
      command.c === "use" &&
      Number.isInteger(command.i) &&
      isAlive(h) &&
      h.items[command.i]?.startsWith("simit:") &&
      !hasBuff(h, "regen")
    ) {
      const N = +h.items[command.i].split(":")[1] - 1;
      h.items[command.i] = N ? "simit:" + N : null;
      game.buff(h, "regen", 20, 8);
    } else if (command.c === "recall" && isAlive(h)) {
      h.recall = 6;
      h.wind = null;
      h.path = [];
      h.order = {
        t: "hold",
      };
    }
  };

  Object.assign(sim, {
    stepDash,
    refreshStats,
    spendPoints,
    buyItem,
    castAbility,
  });
}
