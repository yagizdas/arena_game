import { perRank } from "../scaling.js";

const around = (count, i) => (count < 2 ? 0 : (i / (count - 1) - 0.5) * Math.min(2.6, 0.75 * count));

export const kemal = {
  name: "Kemal",
  role: "Suikastçı",
  about: "İşi agent’lara yaptırıyor. Sürü onunla koşar, onunla atlar, onunla ısırır.",
  hp: 640,
  hpl: 95,
  ad: 59,
  adl: 3.4,
  ar: 31,
  as: 0.7,
  range: 2,
  ms: 4.85,
  ord: "qew",
  build: ["bayramlik", "maket", "kumanda", "oklava", "doner", "anahtar"],
  meter: "Agent",
  cap: (e) => 2 + e.rank.r,
  meterOf: (me, A) => Math.round((A.mine(me, "ajan").length / kemal.cap(me)) * 100),
  tick(game, me, dt) {
    me.ajanT = (me.ajanT ?? 3) - dt;
    const pack = game.mine(me, "ajan");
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
      hp: 95 + e.lvl * 20,
      ad: 8 + e.lvl * 1.4 + e.st.ad * 0.1,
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
          range: 8.8,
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
      game.shield(me, me, perRank(rank, 50, 28) + L.length * (14 + rank * 6), 3.5);
      game.buff(me, "haste", 0.2, 2);
      for (const o of L) {
        o.hp = Math.min(o.st.hp, o.hp + o.st.hp * 0.5);
        game.buff(o, "haste", 0.2, 2);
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
      const s = game.aim(me, x, z, 6.4);
      game.dash(me, x, z, {
        max: 6.4,
        sp: 20,
        dmg: perRank(rank, 42, 24) + me.st.ad * 0.4,
        end: () => {
          game.circle(me, me.x, me.z, 2, perRank(rank, 30, 18) + me.st.ad * 0.3, { k: "deploy" });
          me.atk = 0;
        },
      });
      kemal.pounce(game, me, s.x, s.z, 10 + rank * 7 + me.st.ad * 0.12);
    },
  },
  r: {
    n: "Agent Sürüsü",
    clip: "come",
    i: "star",
    ic: "suru",
    range: 9,
    cd: [90, 75],
    ind: { t: "pick", len: 9 },
    d: "Bütün agent’ları açar, üstüne üç tane daha. Hepsi hedefin üstüne atlar, sekiz saniye hızlı ve güçlüler. Kemal de hızlanır.",
    say: "Hepinizi aynı işe veriyorum!",
    ai: (view) => view.f && view.d < 8 && view.odds > -0.5 && !view.fleeing && view.f,
    go: (game, me, rank, x, z) => {
      for (let g = game.mine(me, "ajan").length; g < 2 + rank; g++) {
        kemal.spawn(game, me);
      }
      for (let g = 0; g < 3; g++) {
        kemal.spawn(game, me, { life: 9 });
      }
      const o = game.pick(me, x, z, 10, 1) || game.pick(me, x, z, 10);
      for (const g of game.mine(me, "ajan")) {
        g.hp = g.st.hp;
        game.buff(g, "hirs", 0.35 + 0.1 * rank, 8);
      }
      if (o) {
        game.later(0.25, () => kemal.pounce(game, me, o.x, o.z, 14 + rank * 12 + me.st.ad * 0.12, o));
        game.send(me, o, 8);
      }
      game.buff(me, "haste", 0.3, 5);
      game.buff(me, "as", 0.3, 8);
      game.fx("suru", me.x, me.z, 3);
    },
  },
};
