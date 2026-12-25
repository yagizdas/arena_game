import { perRank } from "../scaling.js";

export const ikiz = {
  name: "İkiz",
  role: "Dövüşçü",
  about: "Seri numarası yok, çünkü iki tane basmışlar. Kazmaya bayılır.",
  hp: 715,
  hpl: 100,
  ad: 62,
  adl: 3.4,
  ar: 35,
  as: 0.66,
  range: 2,
  ms: 4.6,
  ord: "qew",
  build: ["takunya", "matkap", "oklava", "maket", "tava", "anahtar"],
  p: {
    n: "Kardeş Payı",
    ic: "ikiz",
    d: "Yetenekten sonraki vuruşu iki tane sayılır: önce biri, hemen arkasından kardeşi vurur.",
  },
  meter: "Kardeş",
  meterOf: (me) => (me.twin ? 100 : 0),
  cast: (game, me) => {
    me.twin = 1;
  },
  hit(game, me, target) {
    if (!me.twin) {
      return 0;
    }
    me.twin = 0;
    game.later(0.16, () => {
      if (!me.dead && target.hp > 0) {
        game.hurt(me, target, 6 + me.lvl * 2 + me.st.ad * 0.5, "atk");
      }
    });
    return 4 + me.lvl;
  },
  q: {
    n: "Kazma Kürek",
    clip: "kaz",
    i: "cone",
    ic: "kazma",
    range: 3.2,
    cd: [6, 5.6, 5.2, 4.8],
    ind: {
      t: "cone",
      len: 3.4,
      h: 0.75,
    },
    d: "Önünü üç kez kazar. Her darbe rakibin zırhını biraz söker.",
    say: "Kazıyorum, durma!",
    use: "near",
    farm: 1,
    go: (game, me, rank, x, z) => {
      const y = Math.atan2(x - me.x, z - me.z);
      for (let s = 0; s < 3; s++) {
        game.later(s * 0.2, () => {
          if (!(me.dead || game.has(me, "stun"))) {
            game.cone(
              me,
              me.x + Math.sin(y),
              me.z + Math.cos(y),
              3.4,
              0.75,
              perRank(rank, 28, 14) + me.st.ad * 0.27,
              {
                shred: 6,
              },
            );
          }
        });
      }
    },
  },
  w: {
    n: "Yeraltı",
    i: "hide",
    ic: "kostebek",
    range: 0,
    cd: [17, 16, 15, 14],
    ind: {
      t: "self",
      r: 2.3,
    },
    d: "Toprağa girer, hızlanır ve kimse dokunamaz. Bir buçuk saniye sonra çıktığı yeri havaya uçurur.",
    say: "Aşağıdan geliyorum!",
    ai: (view) =>
      view.fleeing ? view.d < 6 && view.away : view.f && view.d < 6.5 && view.odds > -0.2 && view.f,
    go: (game, me, rank) => {
      game.buff(me, "inv", 1, 1.5);
      game.buff(me, "kaz", 1, 1.5);
      game.buff(me, "ghost", 1, 1.5);
      game.buff(me, "haste", 0.55, 1.5);
      game.later(1.5, () => {
        if (!me.dead) {
          game.circle(me, me.x, me.z, 2.3, perRank(rank, 72, 40) + me.st.ad * 0.45, {
            k: "toprak",
            pop: 0.65,
          });
        }
      });
    },
  },
  e: {
    n: "Kardeşim",
    clip: "come",
    i: "up",
    ic: "ikiz",
    range: 6,
    cd: [21, 20, 19, 18],
    ind: {
      t: "spot",
      len: 6,
      r: 1,
    },
    d: "İkizini çağırır, sekiz saniye yanında dövüşür.",
    say: "Kalk, iş var!",
    ai: (view) => view.f && view.d < 6 && view.odds > -0.5 && !view.fleeing && view.f,
    go: (game, me, rank, x, z) => {
      const s = game.aim(me, x, z, 6);
      for (const o of game.mine(me, "ikiz")) {
        o.hp = 0;
      }
      game.summon(me, {
        look: "ikiz",
        x: s.x,
        z: s.z,
        life: 8,
        hp: me.st.hp * (0.2 + 0.04 * rank),
        ad: me.st.ad * (0.3 + 0.05 * rank),
        as: 0.75,
        ms: 5,
        range: 1.7,
        ar: 20,
        big: 1,
      });
      game.fx("toprak", s.x, s.z, 1.6);
    },
  },
  r: {
    n: "Kazmaya Başla İkiz!",
    clip: "kaz",
    i: "star",
    ic: "cukur",
    range: 7.5,
    cd: [92, 78],
    ind: {
      t: "spot",
      len: 7.5,
      r: 3.2,
    },
    d: "İki kardeş koca bir çukur kazar. İçine düşen önce saplanır, sonra çukur kapanana kadar hasar yer.",
    say: "Kazmaya başla ikiz!",
    use: "hit",
    wait: 0.6,
    go: (game, me, rank, x, z) => {
      const s = game.aim(me, x, z, 7.5);
      game.zone(me, s.x, s.z, {
        k: "cukurac",
        r: 3.2,
        wait: 0.6,
        dmg: perRank(rank, 110, 75) + me.st.ad * 0.5,
        root: 1.1,
        big: 1,
      });
      game.later(0.62, () =>
        game.zone(me, s.x, s.z, {
          k: "cukur",
          r: 3.2,
          wait: 0.2,
          dur: 3.2,
          every: 0.4,
          dmg: perRank(rank, 22, 14) + me.st.ad * 0.1,
          slow: 0.5,
          slowT: 0.6,
        }),
      );
    },
  },
};
