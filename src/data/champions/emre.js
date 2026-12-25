import { perRank } from "../scaling.js";

export const emre = {
  name: "Emre",
  role: "Büyücü",
  about: "Sanatçı. Ne çizerse o oluyor, o yüzden çizerken dikkat ediyor.",
  hp: 525,
  hpl: 82,
  ad: 50,
  adl: 2.6,
  ar: 21,
  as: 0.62,
  range: 5.8,
  ms: 4.6,
  shot: "boya",
  apHit: 0.2,
  ord: "qwe",
  build: ["bayramlik", "kombi", "kumanda", "priz", "semaver", "kolonya"],
  p: {
    n: "Islak Boya",
    ic: "tablo",
    d: "Yetenekleri rakibi boyar. Üçüncü kat boya patlar: canının bir kısmını götürür ve yavaşlatır.",
  },
  dealt(game, me, target, how) {
    if (how !== "abi" || !["c", "j", "b"].includes(target.kind)) {
      return;
    }
    const coat = (target.coat ||= { n: 0, at: -9 });
    if (coat.own || game.t - coat.at < 0.9) {
      return;
    }
    coat.n = game.t - coat.at > 6 ? 1 : coat.n + 1;
    coat.at = game.t;
    if (coat.n >= 3) {
      coat.n = 0;
      coat.own = 1;
      game.fx("boyapat", target.x, target.z, 1.6);
      const part = target.kind === "c" ? target.st.hp * 0.016 : 40;
      game.hurt(me, target, 10 + me.lvl * 3.6 + me.st.ap * 0.11 + part, "abi");
      if (target.hp > 0) {
        game.buff(target, "slow", 0.25, 1);
      }
      coat.own = 0;
    }
  },
  q: {
    n: "Yere Çiz",
    clip: "firca",
    i: "zone",
    ic: "firca",
    range: 7.5,
    cd: [7.5, 7, 6.5, 6],
    ind: {
      t: "draw",
      len: 7.5,
      r: 2.2,
    },
    d: "Q’ya basılı tut, mouse’la yere çiz, bırak. Kalp can verir, çarpı mayın olur, daire sersemletir.",
    say: "Bu bir başyapıt.",
    farm: 0,
    ai: (view) => (view.hp < 0.5 && view.near.length ? view.c : view.f && view.d < 7 && view.f),
    go: (game, me, rank, x2, z, drawing) => {
      const s = game.aim(me, x2, z, 7.5);
      const wide = me.aug.emre_q ? 1.3 : 1;
      if (drawing == null) {
        drawing = me.hp < me.st.hp * 0.5 ? 0 : game.foes(me, 9).some((o) => o.kind === "c") ? 2 : 1;
      }
      if (drawing === 0) {
        game.zone(me, s.x, s.z, {
          k: "kalp",
          r: 2.2 * wide,
          wait: 0.25,
          dur: 3,
          every: 0.5,
          heal: (perRank(rank, 78, 41) + me.st.ap * 0.5) / 7,
        });
      } else if (drawing === 1) {
        game.trap(me, s.x, s.z, {
          k: "carpi",
          r: 0.95 * wide,
          wait: 0.5,
          dur: 45,
          max: 3,
          on: () =>
            game.circle(me, s.x, s.z, 2.4 * wide, perRank(rank, 66, 36) + me.st.ap * 0.5, {
              k: "boyapat",
              slow: 0.35,
              slowT: 1.4,
            }),
        });
      } else {
        game.zone(me, s.x, s.z, {
          k: "daire",
          r: 2.2 * wide,
          wait: 0.6,
          dmg: perRank(rank, 48, 27) + me.st.ap * 0.4,
          stun: 0.85 + rank * 0.1,
        });
      }
    },
  },
  w: {
    n: "Tek Çizgi",
    clip: "ciz",
    i: "shot",
    ic: "cizgi",
    range: 9,
    cd: [9, 8.3, 7.6, 7],
    ind: { t: "line", len: 9.2, w: 0.7 },
    d: "İleriye tek hamlede kalın bir çizgi çeker. Çizilirken değen hasar yer. Boya iki buçuk saniye yaş kalır, üstüne basan yine yanar.",
    say: "Cetvelsiz çizdim.",
    use: "hit",
    wait: 0.3,
    farm: 1,
    go: (game, me, rank, x, z) => {
      const aim = Math.atan2(x - me.x, z - me.z);
      // the middle one last, so that he looks along it
      for (const side of me.aug.emre_w ? [-0.42, 0.42, 0] : [0]) {
        game.line(me, me.x + Math.sin(aim + side) * 5, me.z + Math.cos(aim + side) * 5, {
          k: "cizgi",
          len: 8.6,
          w: 0.75,
          wait: 0.28,
          dur: 2.5,
          every: 0.7,
          dmg: (perRank(rank, 60, 32) + me.st.ap * 0.52) * (side ? 0.35 : 1),
          slow: 0.2,
          slowT: 0.7,
          shred: 8,
        });
      }
    },
  },
  e: {
    n: "Sulu Boya",
    clip: "firca",
    i: "zone",
    ic: "kova",
    range: 7,
    cd: [15, 14, 13, 12],
    ind: { t: "spot", len: 7, r: 2.8 },
    d: "Yere kocaman bir boya gölü açar. İçindeki rakipler çok yavaşlar, Emre ve dostları üstünde kayarak hızlanır.",
    say: "Zemin kaygan, uyarayım.",
    ai: (view) => (view.fleeing ? view.d < 7 && view.f : view.f && view.d < 7.5 && view.f),
    go: (game, me, rank, x, z) => {
      const s = game.aim(me, x, z, 7);
      const more = me.aug.emre_e;
      game.zone(me, s.x, s.z, {
        k: "boyagol",
        r: 2.8 * (more ? 1.3 : 1),
        wait: 0.3,
        dur: more ? 6 : 4,
        every: 0.35,
        dmg: perRank(rank, 6, 4) + me.st.ap * 0.04,
        slow: 0.32 + rank * 0.045,
        slowT: 0.6,
      });
      for (let i = 1; i <= (more ? 15 : 10); i++) {
        game.later(0.3 + i * 0.4, () => {
          for (const o of [me, ...game.pals(me, 14)]) {
            if (Math.hypot(o.x - s.x, o.z - s.z) < (more ? 3.8 : 3)) {
              game.buff(o, "haste", 0.25, 0.6);
              if (more) {
                game.heal(me, o, 4 + rank * 2 + me.st.ap * 0.025);
              }
            }
          }
        });
      }
    },
  },
  r: {
    n: "Tablo",
    i: "star",
    ic: "tablo",
    range: 0,
    cd: [100, 82],
    ind: {
      t: "self",
      r: 1.6,
    },
    d: "Sekiz saniyen var: ne çizersen canlanıp bir dakika yanında savaşır. Çok boya sürersen dayanıklı, az sürersen hızlı olur. Ölebilir.",
    say: "Modelim kıpırdamasın!",
    ai: (view) => view.f && view.d < 9 && view.odds > -0.6 && !view.fleeing && view.f,
    go: (game, me, rank) => {
      me.art = {
        till: game.t + 8.6,
        t: rank,
      };
      game.buff(me, "root", 1, 8.6);
      game.buff(me, "ciz", 1, 8.6);
      me.path = [];
      if (me.bot) {
        game.later(2.2, () => game.paint(me.slot, null));
      }
    },
  },
};
