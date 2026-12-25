import { perRank } from "../scaling.js";

const around = (count, i) => (count < 2 ? 0 : (i / (count - 1) - 0.5) * Math.min(2.6, 0.75 * count));

export const kemal = {
  name: "Kemal",
  role: "Suikastçı",
  about: "İşi agent’lara yaptırıyor. Sürü onunla koşar, onunla atlar, onunla ısırır.",
  hp: 775,
  hpl: 102,
  ad: 61,
  adl: 3.4,
  ar: 36,
  as: 0.7,
  range: 2,
  ms: 4.85,
  ord: "qew",
  build: ["bayramlik", "maket", "kumanda", "oklava", "doner", "anahtar"],
  p: {
    n: "Arka Plan İşleri",
    ic: "sohbet",
    d: "Agent’lar kendiliğinden birikir, peşinden koşar, vurduğuna saldırır. Bir şampiyonu devirince hemen yeni bir agent açılır, atılması da beklemeden döner.",
  },
  slain(game, me, victim) {
    if (victim.kind === "c") {
      kemal.spawn(game, me);
      me.cd.e = 0;
    }
  },
  meter: "Agent",
  cap: (e) => 2 + e.rank.r + (e.aug.kemal_r ? 2 : 0),
  meterOf: (me, A) => Math.round((A.mine(me, "ajan").length / kemal.cap(me)) * 100),
  tick(game, me, dt) {
    me.ajanT = (me.ajanT ?? 3) - dt;
    const pack = game.mine(me, "ajan");
    if (me.hunt && (me.hunt.o.dead || game.t > me.hunt.till)) {
      const { o, till, rank } = me.hunt;
      me.hunt = null;
      if (o.dead && game.t < till) {
        // the prey is down: one more jump
        game.again(
          me,
          "r",
          6,
          (x, z) => {
            const next = game.pick(me, x, z, 10, 1);
            if (next) {
              kemal.leap(game, me, next, rank);
            }
          },
          (view) => view.f && view.d < 8.5 && view.odds > -0.6 && view.f,
        );
      }
    }
    if (me.ajanT <= 0) {
      me.ajanT = Math.max(6, 11.5 - me.lvl * 0.45);
      if (pack.length < kemal.cap(me)) {
        kemal.spawn(game, me);
      }
    }
    // the pack runs in a loose fan behind him and catches up smoothly when it falls behind
    pack.forEach((g, i) => {
      g.a0 = me.yaw + Math.PI + around(pack.length, i);
      g.st.ms = 5.6 + Math.min(6, Math.max(0, Math.hypot(g.x - me.x, g.z - me.z) - 2.2) * 2.2);
    });
  },
  spawn: (A, e, m = {}) =>
    A.summon(e, {
      look: "ajan",
      hp: (110 + e.lvl * 23) * (e.aug.kemal_r ? 1.5 : 1),
      ad: (8 + e.lvl * 1.4 + e.st.ad * 0.1) * (e.aug.kemal_r ? 1.5 : 1),
      as: 1,
      ms: 5.6,
      range: 1.3,
      ...m,
    }),
  /** Every agent leaps at a spot around the target and bites on landing. */
  pounce(game, me, x, z, damage, target) {
    const pack = game.mine(me, "ajan");
    pack.forEach((g, i) => {
      const side = me.yaw + Math.PI + around(pack.length, i) * 1.2;
      game.later(i * 0.035, () => {
        if (g.hp > 0 && !g.dash) {
          game.dash(g, x + Math.sin(side) * 0.9, z + Math.cos(side) * 0.9, {
            max: 11,
            sp: 21,
            leap: 0.9,
            end: () => {
              for (const o of game.foes(g, 1.5).slice(0, 1)) {
                game.hurt(g, o, damage, "abi");
              }
              if (target) {
                g.tgt = target;
                g.fix = game.t + 3;
              }
            },
          });
        }
      });
    });
  },
  /** Kemal and the whole pack jump on one target and land together. */
  leap(game, me, o, rank) {
    kemal.pounce(game, me, o.x, o.z, 14 + rank * 12 + me.st.ad * 0.12, o);
    game.dash(me, o.x, o.z, {
      max: 11,
      sp: 19,
      leap: 2.4,
      end: () => {
        const close = o.hp > 0 && Math.hypot(o.x - me.x, o.z - me.z) < 3;
        game.circle(me, me.x, me.z, 2.2, perRank(rank, 60, 40) + me.st.ad * 0.4, { k: "deploy", big: 1 });
        if (close) {
          game.hurt(
            me,
            o,
            perRank(rank, 65, 45) + me.st.ad * 0.45 + (o.st.hp - o.hp) * (0.1 + rank * 0.04),
            "abi",
          );
        }
        me.atk = 0;
        me.order = o.hp > 0 && close ? { t: "atk", e: o } : me.order;
      },
    });
  },
  q: {
    n: "Prompt",
    clip: "at",
    i: "shot",
    ic: "sohbet",
    range: 8.8,
    cd: [8, 7.4, 6.8, 6.2],
    ind: { t: "line", len: 8.8, w: 0.6 },
    d: "Prompt fırlatır, değdiğini kanatır. Dört saniye içinde ikinci kez atabilirsin: işaretliye değerse çok daha sert vurur ve Kemal’i iyileştirir. İki atışta da sürü hedefe atlar.",
    say: "Bunu düzelt, hata yapma.",
    use: "hit",
    sp: 21,
    farm: 1,
    go: (game, me, rank, x, z) => {
      const first = perRank(rank, 38, 20) + me.st.ad * 0.4;
      const fire = (i, n, second) =>
        game.shot(me, i, n, {
          k: "prompt",
          sp: 21,
          r: 0.6,
          range: me.aug.kemal_q ? 11.9 : 8.8,
          size: second ? 1.3 : 1,
          dmg: second ? first * 0.8 : first,
          slow: 0.2,
          slowT: 1,
          on: (o) => {
            if (second && game.marks(o, "prompt")) {
              game.unmark(o, "prompt");
              game.fx("tamam", o.x, o.z, 1.3);
              game.hurt(me, o, first * 0.9 + (o.kind === "c" ? (o.st.hp - o.hp) * 0.08 : 0), "abi");
              game.heal(me, me, perRank(rank, 28, 16) + me.st.ad * 0.3);
            } else if (!second) {
              game.mark(o, "prompt", 1, 4.5);
            }
            kemal.pounce(game, me, o.x, o.z, 6 + rank * 5 + me.st.ad * 0.08, o);
          },
        });
      fire(x, z, 0);
      game.again(
        me,
        "q",
        4,
        (i, n) => {
          fire(i, n, 1);
          me.cseq = (me.cseq || 0) + 1;
        },
        (g) => g.f && g.d < 8 && !g.fleeing && g.f,
      );
    },
  },
  w: {
    n: "Token Kalkanı",
    clip: "come",
    i: "shield",
    ic: "kalkan2",
    range: 0,
    cd: [14, 13, 12, 11],
    ind: { t: "self", r: 1.4 },
    d: "Kalan token’larıyla kalkan açar ve hızlanır. Yanındaki her agent kalkanı büyütür, agent’lar da iyileşir.",
    say: "Limitim dolmadan!",
    use: "fight",
    go: (game, me, rank) => {
      const L = game.mine(me, "ajan");
      const free = me.aug.kemal_w;
      game.shield(me, me, (perRank(rank, 62, 32) + L.length * (16 + rank * 7)) * (free ? 1.45 : 1), 3.5);
      game.buff(me, "haste", 0.2, 2);
      for (const o of L) {
        o.hp = Math.min(o.st.hp, o.hp + o.st.hp * 0.5);
        game.buff(o, "haste", 0.2, 2);
        if (free) {
          game.buff(o, "hirs", 0.45, 6);
        }
      }
    },
  },
  e: {
    n: "Deploy",
    clip: "dal",
    i: "dash",
    ic: "roket",
    range: 6.4,
    cd: [13, 12, 11, 10],
    ind: { t: "line", len: 6.4, w: 0.7, stop: 1 },
    d: "Hedefe atılır, bütün sürü onunla aynı anda atlar. İnerken yanındakileri keser, sıradaki vuruşu hemen gelir.",
    say: "Main’e pushladım!",
    use: "gap",
    go: (game, me, rank, x, z) => {
      const jump = (i, n) => {
        const s = game.aim(me, i, n, 6.4);
        game.dash(me, i, n, {
          max: 6.4,
          sp: 20,
          dmg: perRank(rank, 42, 24) + me.st.ad * 0.4,
          end: () => {
            game.circle(me, me.x, me.z, 2, perRank(rank, 30, 18) + me.st.ad * 0.3, { k: "deploy" });
            me.atk = 0;
          },
        });
        kemal.pounce(game, me, s.x, s.z, 10 + rank * 7 + me.st.ad * 0.12);
      };
      jump(x, z);
      if (me.aug.kemal_e) {
        game.again(me, "e", 4, jump, (view) =>
          view.fleeing ? view.away : view.f && view.d > 2 && view.d < 7 && view.f,
        );
      }
    },
  },
  r: {
    n: "Agent Sürüsü",
    clip: "dal",
    i: "star",
    ic: "suru",
    range: 9,
    cd: [90, 75],
    ind: { t: "pick", len: 9 },
    d: "Üç agent daha açar, sonra Kemal bütün sürüyle birlikte havadan hedefin üstüne iner. Canı azaldıkça daha çok acıtır. Sekiz saniye hepsi hızlı ve güçlü. Hedef o sırada devrilirse bir kez daha atlayabilir.",
    say: "Hepinizi aynı işe veriyorum!",
    ai: (view) => view.f && view.d < 8 && view.odds > -0.5 && !view.fleeing && view.f,
    go: (game, me, rank, x, z) => {
      for (let g = game.mine(me, "ajan").length; g < 2 + rank; g++) {
        kemal.spawn(game, me);
      }
      for (let g = 0; g < 3; g++) {
        kemal.spawn(game, me, { life: 9 });
      }
      for (const g of game.mine(me, "ajan")) {
        g.hp = g.st.hp;
        game.buff(g, "hirs", 0.35 + 0.1 * rank, 8);
      }
      const o = game.pick(me, x, z, 10, 1) || game.pick(me, x, z, 10);
      if (o) {
        me.hunt = { o, till: game.t + 8, rank };
        kemal.leap(game, me, o, rank);
        game.send(me, o, 8);
      }
      game.buff(me, "haste", 0.3, 5);
      game.buff(me, "as", 0.3, 8);
      game.fx("suru", me.x, me.z, 3);
    },
  },
};
