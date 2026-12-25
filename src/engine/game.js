import { clamp } from "../core/math.js";
import { ARENA } from "../data/arena.js";
import { AUGMENT_IDS } from "../data/augments/index.js";
import { BOSSES } from "../data/bosses.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { MAX_LEVEL, xpForLevel } from "../data/rules.js";
import { perRank } from "../data/scaling.js";
import { installAbilities } from "./abilities.js";
import { installAttacks } from "./attacks.js";
import { installAugments } from "./augments.js";
import { installPacks } from "./packs.js";
import { installBots } from "./bots.js";
import { installChampions } from "./champions.js";
import { installCombat } from "./combat.js";
import { installMomentum } from "./momentum.js";
import { installMovement } from "./movement.js";
import { installBossMoves } from "./boss-moves.js";
import { installGrounds } from "./grounds.js";
import { installWorld } from "./setup.js";
import { installTick } from "./tick.js";
import { installUnits } from "./units.js";

// while these are transformed, the meter counts down the transformation instead
const TIMED_FORMS = ["ozan", "mehmet"];

export function createGame(players, options = {}) {
  const sim = {};
  let rngState = options.seed ?? (Math.random() * 1e9) | 0;
  const random = () => (rngState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0) / 4294967296;
  const botSkill = options.skill ?? 1;

  const game = {
    t: 0,
    ents: [],
    shots: [],
    zones: [],
    pets: [],
    jobs: [],
    ev: [],
    over: -1,
    champs: [],
    kills: [0, 0],
    next: 6,
    wave: 0,
    first: false,
    baronAt: 150,
    nid: 1,
  };

  const emit = (...g) => game.ev.push(g);
  const round2 = (value) => Math.round(value * 100) / 100;

  const addEntity = (entity) => {
    entity.id = game.nid++;
    entity.buffs = [];
    entity.st = entity.st || {
      ad: 0,
      ar: 0,
      ms: 0,
    };
    game.ents.push(entity);
    return entity;
  };

  const sideOf = (team) => (team ? -1 : 1);
  const fountainX = (team) => -sideOf(team) * ARENA.F;
  const isAlive = (unit) => unit && unit.hp > 0 && !unit.dead;
  const distance = (from, to) => Math.hypot(from.x - to.x, from.z - to.z);
  const hasBuff = (unit, buff) => unit.buffs.some((h) => h.k === buff);
  const buffTotal = (unit, buff) => unit.buffs.reduce((h, m) => (m.k === buff ? h + m.v : h), 0);
  const isMinion = (unit) => unit.kind === "m";
  const isStructure = (unit) => unit.kind === "t" || unit.kind === "n";
  const CROWD_CONTROL = new Set(["stun", "slow", "root", "silence", "march"]);
  const CLEANSABLE = new Set([...CROWD_CONTROL, "burn", "weak", "shred", "mini", "tpose", "magara"]);
  game.dist = distance;
  game.has = hasBuff;
  game.fx = (name, x, z, radius, big = 0) => emit("fx", name, round2(x), round2(z), radius, big);

  game.buff = (unit, buff, value, seconds) => {
    if (isStructure(unit)) {
      return;
    }
    if (CROWD_CONTROL.has(buff)) {
      if (unit.kind === "b") {
        seconds *= 0.2;
      }
      if (unit.fx?.tough) {
        seconds *= 1 - unit.fx.tough;
      }
    }
    const S = unit.buffs.find((N) => N.k === buff && buff !== "shield");
    if (S) {
      S.v = Math.max(S.v, value);
      S.t = Math.max(S.t, seconds);
    } else {
      unit.buffs.push({
        k: buff,
        v: value,
        t: seconds,
      });
    }
  };

  game.mark = (unit, buff, max, seconds) => {
    let S = unit.buffs.find((N) => N.k === buff);
    if (!S) {
      unit.buffs.push(
        (S = {
          k: buff,
          v: 0,
          t: seconds,
        }),
      );
    }
    S.v = Math.min(max, S.v + 1);
    S.t = seconds;
    return S.v;
  };

  game.marks = (unit, buff) => buffTotal(unit, buff);

  game.unmark = (unit, buff) => {
    unit.buffs = unit.buffs.filter((h) => h.k !== buff);
  };

  game.cleanse = (unit) => {
    unit.buffs = unit.buffs.filter((M) => !CLEANSABLE.has(M.k));
    if (unit.dash?.forced) {
      unit.dash = null;
    }
  };

  game.later = (seconds, action) =>
    game.jobs.push({
      at: game.t + seconds,
      fn: action,
    });

  game.rnd = random;

  // draw one of the five, never one that is already out, never the same twice in a row
  game.draw = (previous) => {
    const M = BOSSES.map((h, m) => m).filter(
      (h) =>
        h &&
        h !== previous &&
        !game.ents.some((m) => (m.kind === "j" || m.kind === "b") && m.hp > 0 && m.tier === h),
    );
    return M[Math.floor(random() * M.length)];
  };

  game.roll = (unit, x, z, damage) => {
    const S = Math.atan2(x - unit.x, z - unit.z);
    unit.roll = {
      t: unit.aug?.bora_e ? 0.9 : 0,
      yaw: S,
      dmg: damage,
      hit: new Set(),
    };
    unit.goal = null;
    unit.order = {
      t: "hold",
    };
    unit.path = [];
    unit.wind = null;
    unit.yaw = S;
    game.buff(unit, "kafasiz", 1, 7);
    game.buff(unit, "yuvar", 1, 7);
  };

  const rollOff = (unit, cooldown) => {
    unit.roll = null;
    delete unit.again.e;
    unit.buffs = unit.buffs.filter((h) => h.k !== "yuvar" && h.k !== "kafasiz");
    if (cooldown) {
      game.buff(unit, "kafasiz", 1, cooldown);
    }
  };

  const rollSize = (unit) => Math.min(1, unit.roll.t / 3.2);

  const rollEnd = (unit) => {
    const M = rollSize(unit);
    const h = unit.roll.dmg * (0.55 + 0.95 * M);
    const m = 0.9 + M * 0.8;
    const S = unit.x + Math.sin(unit.yaw) * m;
    const N = unit.z + Math.cos(unit.yaw) * m;
    rollOff(unit, 0.45);
    game.circle(unit, S, N, 1.6 + M * 1.4, h, {
      k: "kafapat",
      pop: 0.4 + M * 0.55,
      big: 1,
    });
  };

  game.rollShot = (unit, x, z) => {
    if (!unit.roll) {
      return;
    }
    const m = rollSize(unit);
    const S = unit.roll.dmg * (0.55 + 0.95 * m);
    rollOff(unit, 0.75);
    game.shot(unit, x, z, {
      k: "kafa",
      sp: 14,
      r: 0.55 + m * 0.6,
      size: 0.8 + m * 0.9,
      range: 9.5,
      champ: 1,
      dmg: S,
      burst: {
        k: "kafapat",
        r: 1.6 + m * 1.2,
        pop: 0.4 + m * 0.55,
        big: 1,
      },
    });
  };

  game.rollGo = (unit, dt) => {
    const h = unit.roll;
    h.t += dt;

    const m =
      unit.order?.t === "atk" && isAlive(unit.order.e)
        ? [unit.order.e.x, unit.order.e.z]
        : unit.order?.t === "amove"
          ? [unit.order.x, unit.order.z]
          : unit.goal;

    if (m && Math.hypot(m[0] - unit.x, m[1] - unit.z) > 1) {
      let _ = Math.atan2(m[0] - unit.x, m[1] - unit.z) - h.yaw;
      _ = Math.atan2(Math.sin(_), Math.cos(_));
      const q = (3 - h.t * 0.25) * dt;
      h.yaw += clamp(_, -q, q);
    }

    unit.yaw = h.yaw;
    unit.path = [];
    unit.wind = null;
    const S = Math.min(9, 4.4 + h.t * 1.5) * (1 - Math.min(0.6, buffTotal(unit, "slow"))) * dt;
    const N = unit.x;
    const O = unit.z;
    [unit.x, unit.z] = sim.clampToArena(N + Math.sin(h.yaw) * S, O + Math.cos(h.yaw) * S, 0.55, 0);
    const Ae = rollSize(unit);
    const Qe = unit.x + Math.sin(h.yaw) * (0.9 + Ae * 0.8);
    const ae = unit.z + Math.cos(h.yaw) * (0.9 + Ae * 0.8);
    const ge = 0.5 + Ae * 0.7;

    if (
      Math.hypot(unit.x - N, unit.z - O) < S * 0.45 ||
      h.t > 6 ||
      game.ents.some(
        (Je) =>
          isStructure(Je) &&
          Je.hp > 0 &&
          Math.hypot(Je.x - Qe, Je.z - ae) < (Je.kind === "n" ? 2.9 : 1.2) + ge,
      )
    ) {
      return rollEnd(unit);
    }

    if (
      game.walls &&
      game.zones.some((Je) => Je.wall && Je.team !== unit.team && sim.crossesWall(Je, N, O, Qe, ae, 0.3))
    ) {
      return rollEnd(unit);
    }

    for (const Je of game.foes(
      {
        team: unit.team,
        x: Qe,
        z: ae,
      },
      ge + 0.2,
    )) {
      if (h.hit.has(Je)) {
        continue;
      }
      if (Je.kind === "c" || Je.kind === "j" || Je.kind === "b") {
        return rollEnd(unit);
      }
      h.hit.add(Je);
      sim.strike(unit, Je, h.dmg * (0.45 + 0.7 * Ae), {
        knock: 0.9,
      });
    }
  };

  game.say = (unit, text, mood = 0) => emit("say", unit.id, text, mood);

  game.mine = (owner, look) =>
    game.ents.filter((h) => h.kind === "s" && h.owner === owner && h.look === look && h.hp > 0);

  game.summon = (owner, spec) => {
    const [h, m] = sim.clampToArena(
      spec.x ?? owner.x + (random() - 0.5) * 2.6,
      spec.z ?? owner.z + (random() - 0.5) * 2.6,
      0.55,
      0,
      owner,
    );
    const S = addEntity({
      kind: "s",
      team: owner.team,
      owner: owner,
      look: spec.look,
      big: spec.big ? 1 : 0,
      rng: 0,
      art: spec.art ?? 0,
      x: h,
      z: m,
      yaw: owner.yaw,
      aseq: 0,
      atk: 0.4,
      hp: spec.hp,
      till: spec.life ? game.t + spec.life : 1e9,
      a0: random() * 6.28,
      st: {
        hp: spec.hp,
        ad: spec.ad,
        ar: spec.ar ?? 8,
        as: spec.as,
        ms: spec.ms,
        range: spec.range,
      },
    });
    game.fx("puf", h, m, 1.1);
    return S;
  };

  game.send = (owner, target, seconds) => {
    for (const m of game.ents) {
      if (m.kind === "s" && m.owner === owner && m.hp > 0) {
        m.tgt = target;
        m.fix = game.t + seconds;
      }
    }
  };

  game.form = (champ, form, seconds) => {
    if ((champ.formn || 0) === form) {
      return;
    }
    if (form) {
      if (CHAMPIONS[champ.champ].alt.q) {
        champ.old = {
          q: champ.cd.q,
          w: champ.cd.w,
          e: champ.cd.e,
          at: game.t,
        };
        champ.cd.q = champ.cd.w = champ.cd.e = 0;
      } else {
        champ.old = null;
      }
      champ.formTill = seconds ? game.t + seconds : 1e9;
      champ.formR = champ.rank.r;
    } else if (champ.old) {
      for (const m of ["q", "w", "e"]) {
        champ.cd[m] = Math.max(0, champ.old[m] - (game.t - champ.old.at));
      }
    }
    game.brake(champ);
    champ.speed = champ.momentum = 0;
    const N = champ.st.hp;
    champ.formn = form;
    champ.wind = null;
    sim.refreshStats(champ);
    if (champ.st.hp > N) {
      champ.hp += champ.st.hp - N;
    }
  };

  game.revive = (champ, hpShare, x, z) => {
    champ.dead = false;
    champ.respawn = 0;
    sim.refreshStats(champ);
    champ.hp = champ.st.hp * Math.min(1, hpShare);
    [champ.x, champ.z] = sim.clampToArena(x, z, 0.55);
    champ.path = [];
    champ.buffs = [
      {
        k: "inv",
        v: 1,
        t: 1,
      },
    ];
    emit("born", champ.id);
    game.fx("dirilt", champ.x, champ.z, 2.4);
  };

  game.swallow = (champ, target, seconds, damage) => {
    if (
      target.eaten ||
      hasBuff(target, "inv") ||
      (target.fx?.guard &&
        game.t > (target.guardAt || 0) &&
        ((target.guardAt = game.t + 30), game.fx("nazar", target.x, target.z, 1.6), 1))
    ) {
      return;
    }
    target.eaten = {
      by: champ,
      till: game.t + seconds,
      dmg: damage,
    };
    target.dash = null;
    target.wind = null;
    target.path = [];
    game.buff(target, "inv", 1, seconds);
    target.buffs.push(
      {
        k: "ic",
        v: 1,
        t: seconds,
      },
      {
        k: "stun",
        v: 1,
        t: seconds,
      },
    );
  };

  game.paint = (slot, drawing) => {
    const h = game.champs[slot];
    if (!h?.art || h.art.till < game.t || !isAlive(h)) {
      return;
    }
    const { t: m } = h.art;
    let S = 0.45;
    h.art = null;
    h.buffs = h.buffs.filter((O) => O.k !== "ciz" && O.k !== "root");
    if (drawing) {
      let O = 0;
      for (const Ae of drawing.split(";")) {
        O += Ae.length;
      }
      S = clamp(O / 520, 0, 1);
    }
    for (const O of game.mine(h, "tablo")) {
      O.hp = 0;
    }
    const canvas = (side) => ({
      look: "tablo",
      big: 1,
      x: h.x + Math.sin(h.yaw + side) * 1.5,
      z: h.z + Math.cos(h.yaw + side) * 1.5,
      life: 60,
      art: drawing ? 9 : Math.floor(random() * 4),
      hp: (perRank(m, 520, 420) + h.st.ap * 1.6 + h.lvl * 22) * (0.75 + S * 0.6),
      ad: perRank(m, 42, 30) + h.st.ap * 0.22,
      as: 1.05 - S * 0.35,
      ms: 5.3 - S * 0.9,
      range: 1.8,
      ar: 22,
    });
    for (const side of h.aug.emre_r ? [-0.7, 0.7] : [0]) {
      const N = game.summon(h, canvas(side));
      if (drawing) {
        emit("art", N.id, drawing);
      }
      game.fx("canlandi", N.x, N.z, 2.4);
    }
  };

  Object.assign(sim, {
    players,
    random,
    botSkill,
    game,
    emit,
    round2,
    addEntity,
    sideOf,
    fountainX,
    isAlive,
    distance,
    hasBuff,
    buffTotal,
    isMinion,
    isStructure,
    rollEnd,
  });

  installMovement(sim);
  installCombat(sim);
  installAbilities(sim);
  installAugments(sim);
  installChampions(sim);
  installMomentum(sim);
  installAttacks(sim);
  installUnits(sim);
  installBots(sim);
  installWorld(sim);
  installGrounds(sim);
  installPacks(sim);
  installBossMoves(sim);
  installTick(sim);
  const { isExposed } = sim;
  const KIND_CODES = ["c", "m", "t", "n", "j", "b", "s"];

  const LOOK_CODES = {
    ajan: 1,
    ikiz: 2,
    tablo: 3,
  };

  game.snap = () => {
    const g = {
      t: round2(game.t),
      e: [],
      s: [],
      z: [],
      c: [],
      k: game.kills,
      b: game.baronAt ? Math.ceil(game.baronAt - game.t) : -(game.bossLook || 0),
      ev: game.ev,
      o: game.over,
    };

    game.ev = [];

    for (const h of game.ents) {
      if (h.dead) {
        continue;
      }
      const m = h.dash;
      const S = m?.leap
        ? Math.sin(clamp(1 - m.left / m.tot, 0, 1) * Math.PI) * m.leap
        : h.pop
          ? Math.sin((h.pop.t / h.pop.d) * Math.PI) * 1.7
          : 0;
      const N = {};
      for (const ae of h.buffs) {
        N[ae.k] = 1;
      }
      const size = h.kind === "c" ? sim.sizeOf(h) : 0;
      const O =
        (h.path?.length && !h.wind && !N.root ? 1 : 0) |
        (N.stun ? 2 : 0) |
        (N.invis ? 4 : 0) |
        (N.baron || h.buffed ? 8 : 0) |
        (m ? 32 : 0) |
        (N.slow ? 64 : 0) |
        (h.big ? 128 : 0) |
        (h.rng ? 256 : 0) |
        (isStructure(h) && !isExposed(h) ? 512 : 0) |
        (N.inv ? 1024 : 0) |
        (N.silence ? 2048 : 0) |
        (N.root ? 4096 : 0) |
        (N.march ? 8192 : 0) |
        (h.formn ? 16384 : 0) |
        (N.kafa ? 32768 : 0) |
        (N.mini || size < 0 ? 65536 : 0) |
        (N.tpose ? 131072 : 0) |
        (N.kaz ? 262144 : 0) |
        (N.ciz ? 524288 : 0) |
        (N.ic ? 1048576 : 0) |
        (N.sigara ? 2097152 : 0) |
        (N.can ? 4194304 : 0) |
        (N.kafasiz ? 8388608 : 0) |
        (N.magara ? 16777216 : 0) |
        (N.yuvar ? 33554432 : 0);
      const Ae = [
        h.id,
        KIND_CODES.indexOf(h.kind),
        h.team,
        round2(h.x),
        round2(h.z),
        round2(S),
        round2(h.yaw),
        Math.ceil(h.hp),
        Math.round(h.st.hp),
        O,
        h.aseq || 0,
        h.kind === "c" ? h.slot : h.kind === "s" ? LOOK_CODES[h.look] * 10 + (h.art || 0) : h.tier || 0,
        N.shield ? Math.round(buffTotal(h, "shield")) : 0,
        h.cseq || 0,
      ];
      // second flag word, see render/actors/state-flags.js
      Ae.push(
        (h.hidden ? 1 : 0) |
          (N.keles ? 2 : 0) |
          (N.tamgaz ? 4 : 0) |
          (N.driftsol ? 8 : 0) |
          (N.driftsag ? 16 : 0) |
          (N.hile ? 32 : 0) |
          (N.muayene ? 64 : 0) |
          (N.perde ? 128 : 0) |
          (N.serum ? 256 : 0) |
          (N.demir ? 512 : 0) |
          (N.rontgen ? 1024 : 0) |
          (N.huup ? 2048 : 0) |
          (N.evil ? 4096 : 0) |
          (N.turbo ? 8192 : 0) |
          (size === 1 ? 16384 : 0) |
          (size === 2 ? 32768 : 0),
      );
      g.e.push(Ae);
    }

    for (const h of game.shots) {
      const m = [
        h.id,
        h.k,
        h.team,
        round2(h.x),
        round2(h.z),
        round2(Math.atan2(h.vx || 0, h.vz || 0)),
        h.y0 || 1.2,
      ];
      if (h.deco) {
        m.push(h.size || 1, round2(h.y));
      } else if (h.size) {
        m.push(round2(h.size));
      }
      g.s.push(m);
    }

    for (const h of game.pets) {
      g.s.push([h.id, h.k, h.team, round2(h.x), round2(h.z), round2(h.yaw), h.y, 1, h.y]);
    }

    for (const h of game.zones) {
      const m = [
        h.id,
        h.k,
        h.team,
        round2(h.x),
        round2(h.z),
        h.r,
        round2(Math.min(1, h.t / Math.max(0.01, h.wait))),
      ];
      if (h.wall || h.line || h.link) {
        m.push(round2(h.yaw));
      }
      g.z.push(m);
    }

    for (const h of game.champs) {
      g.c.push({
        l: h.lvl,
        x: h.lvl >= MAX_LEVEL ? 1 : round2(h.xp / xpForLevel(h.lvl)),
        g: Math.floor(h.gold),
        kda: [h.k, h.d, h.a],
        cs: h.cs,
        dm: [h.toChamps, h.toTowers, h.taken, h.healed].map((m) =>
          game.over >= 0 ? Math.round(m) : Math.round(m / 50) * 50,
        ),
        i: h.items,
        r: [h.rank.q, h.rank.w, h.rank.e, h.rank.r],
        p: h.pts,
        cd: ["q", "w", "e", "r", "d", "f"].map((m) =>
          h.again[m]?.till > game.t
            ? Math.max(0, Math.ceil((h.again[m].from - game.t) * 10) / 10)
            : Math.ceil(h.cd[m] * 10) / 10,
        ),
        cm: ["q", "w", "e", "r"].map((m) => round2(h.cdm[m])),
        rs: h.dead ? Math.ceil(h.respawn) : 0,
        // what the stat panel shows, see STAT_ROWS in ui/stat-panel.js
        st: [
          h.st.ad,
          h.st.ap,
          h.st.ar,
          h.st.ms * 100,
          h.st.as * 100,
          h.st.cdr * 100,
          Math.min(1, h.st.crit) * 100,
          (h.st.ls + h.mod.vamp) * 100,
          h.st.reg * 10,
          h.st.range * 10,
          ((h.fx.lotto ? 1.9 : 1.75) + h.mod.critDmg) * 100,
          (h.fx.pen || 0) * 100,
          h.mod.vamp * 100,
          (h.fx.tough || 0) * 100,
          // how fast the champion walks right now, for the prediction on the other side
          sim.moveSpeed(h) * 100,
        ].map(Math.round),
        au: h.augs.map((id) => AUGMENT_IDS.indexOf(id)),
        // the open choice: round, tier, three cards, rerolls left per card
        of: h.offer
          ? [
              h.rounds[0],
              h.offer.tier,
              ...h.offer.cards.map((id) => AUGMENT_IDS.indexOf(id)),
              ...h.offer.rolls,
            ]
          : [],
        sh: sim.inShop(h) ? 1 : 0,
        b: h.bot ? 1 : 0,
        f: h.formn ? 1 : 0,
        mt:
          CHAMPIONS[h.champ].meterOf && !(h.formn && TIMED_FORMS.includes(h.champ))
            ? Math.round(CHAMPIONS[h.champ].meterOf(h, game))
            : h.formn && h.formTill < 1e8
              ? Math.round(clamp((h.formTill - game.t) * 10, 0, 100))
              : 0,
        up: h.up ? h.items.indexOf(h.up) : -1,
        bf: BOSSES.reduce((m, S, N) => (S && hasBuff(h, S.k) ? m | (1 << N) : m), 0),
        ag: ["q", "w", "e", "r"].map((m) => (h.again[m]?.till > game.t ? 1 : 0)),
      });
    }

    return g;
  };

  game.setBot = (slot, isBot, name) => {
    const m = game.champs[slot];
    if (m) {
      m.bot = isBot;
      if (name) {
        m.name = name;
      }
      if (!isBot) {
        m.order = null;
      }
    }
  };

  return game;
}
