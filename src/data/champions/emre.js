import { perRank } from "../scaling.js";

export const emre = {
  name: "Emre",
  role: "Büyücü",
  about: "Sanatçı. Ne çizerse o oluyor, o yüzden çizerken dikkat ediyor.",
  hp: 520,
  hpl: 78,
  ad: 49,
  adl: 2.6,
  ar: 21,
  as: 0.62,
  range: 5.5,
  ms: 4.6,
  shot: "boya",
  apHit: 0.2,
  ord: "qwe",
  build: ["bayramlik", "kombi", "kumanda", "priz", "semaver", "kolonya"],
  q: {
    n: "Yere Çiz",
    clip: "firca",
    i: "zone",
    ic: "firca",
    range: 7.5,
    cd: [7, 6.4, 5.8, 5.2],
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
      if (drawing == null) {
        drawing = me.hp < me.st.hp * 0.5 ? 0 : game.foes(me, 9).some((o) => o.kind === "c") ? 2 : 1;
      }
      if (drawing === 0) {
        game.zone(me, s.x, s.z, {
          k: "kalp",
          r: 2.2,
          wait: 0.25,
          dur: 3,
          every: 0.5,
          heal: (perRank(rank, 85, 45) + me.st.ap * 0.5) / 7,
        });
      } else if (drawing === 1) {
        game.trap(me, s.x, s.z, {
          k: "carpi",
          r: 0.95,
          wait: 0.5,
          dur: 45,
          max: 3,
          on: () =>
            game.circle(me, s.x, s.z, 2.4, perRank(rank, 85, 46) + me.st.ap * 0.6, {
              k: "boyapat",
              slow: 0.35,
              slowT: 1.4,
            }),
        });
      } else {
        game.zone(me, s.x, s.z, {
          k: "daire",
          r: 2.2,
          wait: 0.6,
          dmg: perRank(rank, 58, 32) + me.st.ap * 0.45,
          stun: 0.95 + rank * 0.1,
        });
      }
    },
  },
  w: {
    n: "Boya Kovası",
    clip: "firca",
    i: "zone",
    ic: "kova",
    range: 7.5,
    cd: [9, 8.4, 7.8, 7],
    ind: {
      t: "spot",
      len: 7.5,
      r: 2,
    },
    d: "Bir kova boya savurur. Boyanan yavaşlar, zırhı akar.",
    say: "Pastel sevmem.",
    use: "hit",
    wait: 0.5,
    farm: 1,
    go: (game, me, rank, x, z) => {
      const s = game.aim(me, x, z, 7.5);
      game.lob(me, s.x, s.z, {
        k: "boyakova",
        wait: 0.5,
        r: 2,
        dmg: perRank(rank, 65, 36) + me.st.ap * 0.55,
        slow: 0.35,
        slowT: 1.5,
        shred: 10,
      });
    },
  },
  e: {
    n: "Fırça Darbesi",
    clip: "firca",
    i: "dash",
    ic: "simsek",
    range: 5,
    cd: [16, 15, 14, 13],
    ind: {
      t: "line",
      len: 5,
      w: 0.5,
      stop: 1,
    },
    d: "Fırçanın ucunda kayar, arkasında kaygan boya bırakır.",
    say: "Tek fırçada.",
    use: "flee",
    go: (game, me, rank, x, z) => {
      game.zone(me, me.x, me.z, {
        k: "boyaiz",
        r: 1.8,
        wait: 0.1,
        dur: 2.6,
        every: 0.4,
        dmg: perRank(rank, 8, 5),
        slow: 0.4,
        slowT: 0.6,
      });
      game.dash(me, x, z, {
        max: 5,
        sp: 17,
      });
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
    d: "Beş saniyen var: ne çizersen canlanıp yanında savaşır. Çok boya sürersen dayanıklı, az sürersen hızlı olur. Ölebilir.",
    say: "Modelim kıpırdamasın!",
    ai: (view) => view.f && view.d < 9 && view.odds > -0.6 && !view.fleeing && view.f,
    go: (game, me, rank) => {
      me.art = {
        till: game.t + 5.6,
        t: rank,
      };
      game.buff(me, "root", 1, 5.6);
      game.buff(me, "ciz", 1, 5.6);
      me.path = [];
      if (me.bot) {
        game.later(2.2, () => game.paint(me.slot, null));
      }
    },
  },
};
