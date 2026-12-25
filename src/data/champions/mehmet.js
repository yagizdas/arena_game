import { perRank } from "../scaling.js";

export const mehmet = {
  name: "Mehmet",
  role: "Tank",
  about: "İnşaat mühendisi. Beton dökülmeden iş bitmiş sayılmaz.",
  hp: 730,
  hpl: 112,
  ad: 57,
  adl: 3.1,
  ar: 37,
  as: 0.66,
  range: 2,
  ms: 4.55,
  ord: "qwe",
  build: ["takunya", "yorgan", "tava", "oklava", "kolonya", "nazar"],
  q: {
    n: "Tuğla",
    clip: "firla",
    i: "shot",
    ic: "tugla",
    range: 8,
    cd: [7.5, 7, 6.5, 6],
    ind: {
      t: "line",
      len: 8,
      w: 0.6,
    },
    d: "Kafaya tuğla. Yiyen geri savrulur ve yavaşlar.",
    say: "Baret takın demiştim!",
    use: "hit",
    sp: 15,
    farm: 1,
    go: (game, me, rank, x, z) =>
      game.shot(me, x, z, {
        k: "tugla",
        sp: 15,
        r: 0.6,
        range: 8,
        knock: 1.3,
        slow: 0.3,
        slowT: 1.2,
        dmg: perRank(rank, 62, 34) + me.st.hp * 0.025 + me.st.ap * 0.4,
      }),
  },
  w: {
    n: "Beton Bariyer",
    i: "wall",
    ic: "duvar",
    range: 4.5,
    cd: [18, 17, 16, 15],
    ind: {
      t: "wall",
      len: 2.6,
      r: 2.8,
    },
    d: "Önüne sabit bariyer dizer. Rakipler de atışları da geçemez.",
    say: "Şantiyeye girmek yasak!",
    ai: (view) =>
      view.f && (view.fleeing || (view.d < 7 && (view.f.st.range > 3 || view.odds < 0))) && view.f,
    go: (game, me, rank, x, z) => {
      const s = game.aim(me, x, z, 2.6);
      game.wall(me, s.x, s.z, Math.atan2(x - me.x, z - me.z), 2.6 + rank * 0.25, 4 + rank * 0.7);
      game.shield(me, me, perRank(rank, 50, 30) + me.st.hp * 0.03, 3);
    },
  },
  e: {
    n: "Beton Dök",
    clip: "firla",
    i: "zone",
    ic: "mikser",
    range: 6.5,
    cd: [15, 14, 13, 12],
    ind: {
      t: "spot",
      len: 6.5,
      r: 2.4,
    },
    d: "Yere yaş beton döker: içindeki yavaşlar. İki saniye sonra donar, çıkmayan yapışır kalır.",
    say: "Basmayın, yaş!",
    use: "hit",
    wait: 0.6,
    go: (game, me, rank, x, z) => {
      const s = game.aim(me, x, z, 6.5);
      game.zone(me, s.x, s.z, {
        k: "beton",
        r: 2.4,
        wait: 0.35,
        dur: 2,
        every: 0.4,
        dmg: perRank(rank, 8, 5),
        slow: 0.4,
        slowT: 0.6,
      });
      game.later(2.4, () =>
        game.circle(me, s.x, s.z, 2.4, perRank(rank, 60, 34) + me.st.hp * 0.02, {
          k: "dondu",
          root: 1 + rank * 0.12,
        }),
      );
    },
  },
  r: {
    n: "Ekskavatör",
    i: "star",
    ic: "kepce",
    range: 0,
    cd: [105, 88],
    ind: {
      t: "self",
      r: 3,
    },
    d: "Ekskavatörü çağırıp içine atlar. On saniye kepçeyle döver, yetenekleri değişir, çok sağlam olur.",
    say: "Makine geldi, açılın!",
    ai: (view) => view.f && view.d < 6 && view.odds > -0.6 && view.hp > 0.2 && view.f,
    go: (game, me, rank) => {
      game.form(me, 1, 10);
      game.shield(me, me, perRank(rank, 260, 180) + me.st.hp * 0.08, 10);
      game.circle(me, me.x, me.z, 3, perRank(rank, 110, 80) + me.st.hp * 0.04, {
        k: "makine",
        pop: 0.7,
        big: 1,
      });
    },
  },
  alt: {
    range: 3.3,
    melee: 1,
    st: (t) => ({
      hp: 200 * t,
      ad: 24 + 20 * t,
      ar: 22 + 12 * t,
      ms: 0.15,
    }),
    q: {
      n: "Kepçe",
      i: "cone",
      ic: "kepce",
      range: 4.2,
      cd: [4.5, 4.2, 3.9, 3.6],
      ind: {
        t: "cone",
        len: 4.4,
        h: 0.8,
      },
      d: "Önündekileri kepçeyle havaya kaldırır.",
      say: "Hafriyat!",
      use: "near",
      farm: 1,
      go: (game, me, rank, x, z) =>
        game.cone(me, x, z, 4.4, 0.8, perRank(rank, 65, 36) + me.st.ad * 0.5, {
          pop: 0.55,
          big: 1,
        }),
    },
    w: {
      n: "Kır Dök",
      i: "zone",
      ic: "cekic",
      range: 4,
      cd: [7, 6.5, 6, 5.5],
      ind: {
        t: "spot",
        len: 4,
        r: 2.8,
      },
      d: "Kepçeyi yere çakar, herkes yavaşlar.",
      say: "Kolon değilmiş!",
      use: "hit",
      wait: 0.4,
      go: (game, me, rank, x, z) => {
        const s = game.aim(me, x, z, 4);
        game.zone(me, s.x, s.z, {
          k: "kirdok",
          r: 2.8,
          wait: 0.4,
          dmg: perRank(rank, 75, 40) + me.st.ad * 0.4,
          slow: 0.5,
          slowT: 1.5,
          big: 1,
        });
      },
    },
    e: {
      n: "Tam Gaz",
      i: "dash",
      ic: "roket",
      range: 7,
      cd: [8, 7.5, 7, 6.5],
      ind: {
        t: "line",
        len: 7,
        w: 1,
        stop: 1,
      },
      d: "Paletlerle önündekini katıp götürür.",
      say: "Geri manevra yok!",
      use: "gap",
      go: (game, me, rank, x, z) =>
        game.dash(me, x, z, {
          max: 7,
          full: 1,
          sp: 12,
          grab: 1,
          dmg: perRank(rank, 60, 32) + me.st.ad * 0.3,
          stun: 0.5,
        }),
    },
    r: {
      n: "Paydos",
      i: "up",
      ic: "asagi",
      range: 0,
      cd: [105, 88],
      ind: {
        t: "self",
        r: 1.2,
      },
      d: "Makineden erken iner.",
      say: "Paydos!",
      ai: () => 0,
      go: (game, me) => {
        game.form(me, 0);
      },
    },
  },
};
