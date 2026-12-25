import { perRank } from "../scaling.js";

export const kemal = {
  name: "Kemal",
  role: "Suikastçı",
  about: "İşi agent’lara yaptırıyor. Kendi sadece prompt yazıyor.",
  hp: 650,
  hpl: 96,
  ad: 58,
  adl: 3.3,
  ar: 31,
  as: 0.68,
  range: 2,
  ms: 4.75,
  ord: "qew",
  build: ["bayramlik", "maket", "kumanda", "oklava", "doner", "anahtar"],
  meter: "Agent",
  cap: (e) => 3 + e.rank.r,
  meterOf: (me, A) => Math.round((A.mine(me, "ajan").length / (3 + me.rank.r)) * 100),
  tick(game, me, dt) {
    me.ajanT = (me.ajanT ?? 5) - dt;
    if (me.ajanT <= 0) {
      me.ajanT = Math.max(8, 14 - me.lvl * 0.5);
      if (game.mine(me, "ajan").length < 3 + me.rank.r) {
        kemal.spawn(game, me);
      }
    }
  },
  spawn: (A, e, m = {}) =>
    A.summon(e, {
      look: "ajan",
      hp: 125 + e.lvl * 26,
      ad: 8 + e.lvl * 1.3 + e.st.ad * 0.09,
      as: 0.9,
      ms: 5.4,
      range: 1.3,
      ...m,
    }),
  q: {
    n: "Prompt",
    clip: "yaz",
    i: "shot",
    ic: "sohbet",
    range: 8.5,
    cd: [7.5, 6.9, 6.3, 5.7],
    ind: {
      t: "line",
      len: 8.5,
      w: 0.55,
    },
    d: "Bir prompt fırlatır. Kime değerse bütün agent’lar ona saldırır.",
    say: "Bunu düzelt, hata yapma.",
    use: "hit",
    sp: 18,
    farm: 1,
    go: (game, me, rank, x, z) =>
      game.shot(me, x, z, {
        k: "prompt",
        sp: 18,
        r: 0.6,
        range: 8.5,
        dmg: perRank(rank, 54, 30) + me.st.ad * 0.55,
        slow: 0.25,
        slowT: 1,
        on: (o) => game.send(me, o, 4),
      }),
  },
  w: {
    n: "Token Kalkanı",
    i: "shield",
    ic: "kalkan2",
    range: 0,
    cd: [14, 13, 12, 11],
    ind: {
      t: "self",
      r: 1.4,
    },
    d: "Kalan token’larıyla kalkan açar. Yanındaki her agent kalkanı büyütür, agent’lar da iyileşir.",
    say: "Limitim dolmadan!",
    use: "fight",
    go: (game, me, rank) => {
      const L = game.mine(me, "ajan");
      game.shield(me, me, perRank(rank, 50, 28) + L.length * (14 + rank * 6), 3.5);
      for (const o of L) {
        o.hp = Math.min(o.st.hp, o.hp + o.st.hp * 0.5);
      }
    },
  },
  e: {
    n: "Deploy",
    i: "dash",
    ic: "roket",
    range: 5.8,
    cd: [13, 12, 11, 10],
    ind: {
      t: "line",
      len: 5.8,
      w: 0.6,
      stop: 1,
    },
    d: "Hedefe deploy olur, yolundakini ezer. Agent’lar da peşinden gelir.",
    say: "Main’e pushladım!",
    use: "gap",
    go: (game, me, rank, x, z) => {
      game.dash(me, x, z, {
        max: 5.8,
        sp: 17,
        dmg: perRank(rank, 55, 30) + me.st.ad * 0.5,
        end: () => {
          for (const o of game.mine(me, "ajan")) {
            o.x = me.x + (game.rnd() - 0.5) * 2.4;
            o.z = me.z + (game.rnd() - 0.5) * 2.4;
            o.path = [];
          }
        },
      });
    },
  },
  r: {
    n: "Agent Sürüsü",
    clip: "come",
    i: "star",
    ic: "suru",
    range: 9,
    cd: [90, 75],
    ind: {
      t: "pick",
      len: 9,
    },
    d: "Bütün agent’ları aynı anda açar, üstüne fazladan üç tane daha. Hepsi hedefe çullanır, sekiz saniye hızlı ve güçlüler.",
    say: "Hepinizi aynı işe veriyorum!",
    ai: (view) => view.f && view.d < 8 && view.odds > -0.5 && !view.fleeing && view.f,
    go: (game, me, rank, x, z) => {
      for (let g = game.mine(me, "ajan").length; g < 3 + rank; g++) {
        kemal.spawn(game, me);
      }
      for (let g = 0; g < 3; g++) {
        kemal.spawn(game, me, {
          life: 9,
        });
      }
      const o = game.pick(me, x, z, 10, 1) || game.pick(me, x, z, 10);
      for (const g of game.mine(me, "ajan")) {
        g.hp = g.st.hp;
        game.buff(g, "haste", 0.45, 8);
        game.buff(g, "hirs", 0.35 + 0.1 * rank, 8);
      }
      if (o) {
        game.send(me, o, 8);
      }
      game.buff(me, "haste", 0.3, 5);
      game.buff(me, "as", 0.3, 8);
      game.fx("suru", me.x, me.z, 3);
    },
  },
};
