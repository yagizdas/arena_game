import { perRank } from "../scaling.js";

export const berkay = {
  name: "Berkay",
  role: "Büyücü",
  about: "Sandalyedeyken kimyacı. Ayağa kalkınca kimse kimyadan bahsetmiyor.",
  hp: 540,
  hpl: 80,
  ad: 50,
  adl: 2.8,
  ar: 22,
  as: 0.64,
  range: 5.5,
  ms: 4.6,
  shot: "damla",
  apHit: 0.2,
  ord: "qwe",
  build: ["bayramlik", "kombi", "kumanda", "anne", "kolonya", "priz"],
  meter: "Öfke",
  tick(game, me, dt) {
    me.rage = me.rage || 0;
    if (me.formn) {
      me.rage = Math.max(0, me.rage - dt * (9.4 - me.formR * 1.2));
      if (!me.rage) {
        game.form(me, 0);
        me.cd.r = 1;
        game.fx("puf", me.x, me.z, 1.4);
        game.say(me, "Neyse, yoruldum.");
      }
    } else {
      me.rage = Math.min(100, me.rage + 0.9 * dt);
    }
  },
  meterOf: (me) => me.rage || 0,
  dealt(game, me, target, how) {
    if (how !== "dot") {
      me.rage = Math.min(
        100,
        (me.rage || 0) +
          (target.kind === "c" ? (how === "abi" ? 2.2 : 4.5) : how === "abi" ? 0.4 : 1.4) *
            (me.formn ? 0.45 : 1),
      );
    }
  },
  q: {
    n: "Asit Tüpü",
    clip: "firla",
    i: "zone",
    ic: "tup",
    range: 8,
    cd: [6.5, 6, 5.5, 5],
    ind: {
      t: "spot",
      len: 8,
      r: 1.9,
    },
    d: "Deney tüpü atar. Patladığı yerde iki buçuk saniye kaynayan asit kalır.",
    say: "Bunu evde denemeyin!",
    use: "hit",
    wait: 0.55,
    farm: 1,
    go: (game, me, rank, x, z) => {
      const s = game.aim(me, x, z, 8);
      game.lob(me, s.x, s.z, {
        k: "tup",
        wait: 0.55,
        r: 1.9,
        dmg: perRank(rank, 58, 32) + me.st.ap * 0.5,
      });
      game.later(0.6, () =>
        game.zone(me, s.x, s.z, {
          k: "asit",
          r: 1.9,
          wait: 0.1,
          dur: 2.5,
          every: 0.5,
          dmg: perRank(rank, 9, 6) + me.st.ap * 0.08,
        }),
      );
    },
  },
  w: {
    n: "Oje",
    clip: "firla",
    i: "zone",
    ic: "oje",
    range: 7,
    cd: [13, 12, 11, 10],
    ind: {
      t: "spot",
      len: 7,
      r: 2.3,
    },
    d: "Bir şişe pembe oje devirir. Üstüne basan rakip yapışır, çok yavaşlar.",
    say: "Dur, daha kurumadı!",
    use: "hit",
    wait: 0.45,
    go: (game, me, rank, x, z) => {
      const s = game.aim(me, x, z, 7);
      game.lob(me, s.x, s.z, {
        k: "oje",
        wait: 0.45,
        r: 1.6,
        dmg: perRank(rank, 40, 22) + me.st.ap * 0.35,
        slow: 0.5,
        slowT: 1,
      });
      game.later(0.5, () =>
        game.zone(me, s.x, s.z, {
          k: "ojeli",
          r: 2.3,
          wait: 0.05,
          dur: 3,
          every: 0.3,
          dmg: 1,
          slow: Math.min(0.6, 0.38 + rank * 0.05),
          slowT: 0.5,
        }),
      );
    },
  },
  e: {
    n: "Turbo Tekerlek",
    i: "dash",
    ic: "teker",
    range: 6,
    cd: [15, 14, 13, 12],
    ind: {
      t: "line",
      len: 6,
      w: 0.6,
      stop: 1,
    },
    d: "Tekerlekleri yakıp fırlar. Önüne çıkanı ezip yavaşlatır.",
    say: "Çekilin, frenim tutmuyor!",
    use: "flee",
    go: (game, me, rank, x, z) => {
      game.dash(me, x, z, {
        max: 6,
        sp: 14,
        dmg: perRank(rank, 45, 28) + me.st.ap * 0.35,
        slow: 0.35,
        slowT: 1.2,
      });
      game.buff(me, "haste", 0.2, 2);
    },
  },
  r: {
    n: "Ayağa Kalk",
    clip: "kalk",
    i: "star",
    ic: "kilic",
    range: 0,
    cd: [1.5, 1.5],
    ind: {
      t: "self",
      r: 3,
    },
    d: "Öfke barı dolunca basılır; vurdukça dolar. Sandalyeden kalkar, ışın kılıcını yakar, yetenekleri değişir. Ayaktayken bar azalır, vurdukça biraz uzar. Bitince geri oturur.",
    say: "Mucize!",
    ai: (view) =>
      view.c.rage >= 100 &&
      view.f &&
      view.d < 5.5 &&
      view.odds > -0.4 &&
      view.hp > 0.3 &&
      !view.fleeing &&
      view.f,
    go: (game, me, rank) => {
      if ((me.rage || 0) < 100) {
        return false;
      }
      game.form(me, 1);
      game.heal(me, me, perRank(rank, 90, 90) + me.st.hp * 0.08);
      game.circle(me, me.x, me.z, 3, perRank(rank, 80, 60) + me.st.ap * 0.4, {
        k: "kalkti",
        knock: 1.6,
        big: 1,
      });
    },
  },
  alt: {
    range: 2.3,
    melee: 1,
    st: (t) => ({
      hp: 120 + 120 * t,
      ad: 18 + 14 * t,
      ar: 12 + 9 * t,
      ms: 0.3,
      ls: 0.1,
    }),
    q: {
      n: "Işın Kılıcı",
      clip: "kilic",
      i: "cone",
      ic: "kilic",
      range: 3.4,
      cd: [5, 4.5, 4, 3.5],
      ind: {
        t: "cone",
        len: 3.4,
        h: 1.1,
      },
      d: "Önünü boydan boya biçer.",
      say: "Vızzzt!",
      use: "near",
      farm: 1,
      go: (game, me, rank, x, z) =>
        game.cone(me, x, z, 3.4, 1.1, perRank(rank, 60, 34) + me.st.ad * 0.6 + me.st.ap * 0.4),
    },
    w: {
      n: "Savuştur",
      clip: "kilic",
      i: "shield",
      ic: "kalkan2",
      range: 0,
      cd: [13, 12, 11, 10],
      ind: {
        t: "self",
        r: 1.8,
      },
      d: "Bir buçuk saniye kılıcını çevirir. Üstüne gelen atışlar geri döner.",
      say: "Geri iade!",
      ai: (view) => view.f && view.d < 8 && view.f.st.range > 3 && view.f,
      go: (game, me, rank) => {
        game.buff(me, "parry", 1, 1.5);
        game.shield(me, me, perRank(rank, 50, 30) + me.st.ap * 0.3, 2);
        game.zone(me, me.x, me.z, {
          k: "savustur",
          r: 1.8,
          wait: 0.05,
          dur: 1.45,
          follow: 1,
          dmg: 0,
        });
      },
    },
    e: {
      n: "Atılış",
      clip: "kilic",
      i: "dash",
      ic: "simsek",
      range: 6,
      cd: [9, 8.3, 7.6, 7],
      ind: {
        t: "line",
        len: 6,
        w: 0.6,
        stop: 1,
      },
      d: "Kılıç önde, dümdüz dalar. Değdiğini keser.",
      say: "Güç benimle!",
      use: "gap",
      go: (game, me, rank, x, z) =>
        game.dash(me, x, z, {
          max: 6,
          sp: 19,
          dmg: perRank(rank, 55, 30) + me.st.ad * 0.5,
        }),
    },
    r: {
      n: "Geri Otur",
      i: "up",
      ic: "teker",
      range: 0,
      cd: [1.5, 1.5],
      ind: {
        t: "self",
        r: 1.2,
      },
      d: "Öfke bitmeden kendi isteğiyle oturur. Barda kalan öfke silinmez.",
      say: "Neyse, yoruldum.",
      ai: (view) => !view.f && !view.near.length && view.c.rage > 25 && view.c,
      go: (game, me) => {
        game.form(me, 0);
        game.fx("puf", me.x, me.z, 1.4);
      },
    },
  },
};
