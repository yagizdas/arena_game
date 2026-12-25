import { perRank } from "../scaling.js";

export const mehmet = {
  name: "Mehmet",
  role: "Tank",
  about: "İnşaat mühendisi. Beton dökülmeden iş bitmiş sayılmaz.",
  hp: 700,
  hpl: 112,
  ad: 57,
  adl: 3.1,
  ar: 37,
  as: 0.66,
  range: 2,
  ms: 4.55,
  ord: "qwe",
  build: ["takunya", "yorgan", "tava", "oklava", "kolonya", "nazar"],
  p: {
    n: "Demir Donatı",
    ic: "tugla",
    d: "Her yetenek üstüne bir kat donatı ekler, altı saniye zırh verir. En fazla dört kat.",
  },
  meter: "Donatı",
  meterOf: (me, game) => (game.t < (me.donatiT || 0) ? me.donati * 25 : 0),
  cast(game, me) {
    me.donati = game.t < (me.donatiT || 0) ? Math.min(4, me.donati + 1) : 1;
    me.donatiT = game.t + 6;
    me.wall = me.donati * (5 + me.lvl * 0.6);
  },
  tick(game, me) {
    if (game.t > (me.donatiT || 0)) {
      me.wall = 0;
    }
  },
  stats(me, st) {
    st.ar += me.wall || 0;
  },
  // the rebar makes every hit in its five seconds heavier
  hit(game, me, target) {
    if (!game.has(me, "demir")) {
      return 0;
    }
    const extra = 11 + me.lvl * 2.5 + me.st.hp * 0.012;
    if (me.aug.mehmet_w) {
      for (const o of game.foes({ team: me.team, x: target.x, z: target.z }, 2.4)) {
        if (o !== target) {
          game.hurt(me, o, me.st.ad * 0.5 + extra * 0.6, "aug");
        }
      }
    }
    return extra;
  },
  q: {
    n: "Sarı Kola",
    clip: "fiskirt",
    i: "zone",
    ic: "kola",
    range: 8,
    cd: [8, 7.4, 6.8, 6.2],
    ind: { t: "spot", len: 8, r: 2.1 },
    d: "Çalkaladığı sarı kolayı hedefe fışkırtır. Patladığı yerde herkes ıslanır, yapış yapış olup yavaşlar.",
    say: "Çalkaladım, açıyorum!",
    use: "hit",
    wait: 0.5,
    farm: 1,
    go: (game, me, rank, x, z) => {
      const s = game.aim(me, x, z, 8);
      game.lob(me, s.x, s.z, {
        k: "kola",
        wait: 0.5,
        r: 2.1,
        pop: me.aug.mehmet_q ? 0.6 : 0,
        dmg: perRank(rank, 72, 40) + me.st.hp * 0.03 + me.st.ap * 0.5,
        slow: 0.3,
        slowT: 1.4,
      });
      game.later(0.52, () =>
        game.zone(me, s.x, s.z, {
          k: "kolagol",
          r: 1.9,
          wait: 0.1,
          dur: 1.8,
          every: 0.4,
          dmg: perRank(rank, 5, 3),
          slow: 0.2,
          slowT: 0.5,
        }),
      );
    },
  },
  w: {
    n: "İnşaat Demiri",
    clip: "demir",
    i: "cone",
    ic: "demir",
    range: 3.6,
    cd: [15, 14, 13, 12],
    ind: { t: "cone", len: 3.8, h: 1 },
    d: "Eline on altılık inşaat demirini alıp önünü biçer. Beş saniye onunla vurur: menzili uzar, her vuruş ağır iner. Alırken kalkan da kazanır.",
    say: "Nervürlü bu, nervürlü!",
    use: "near",
    go: (game, me, rank, x, z) => {
      game.buff(me, "demir", 1, me.aug.mehmet_w ? 9 : 5);
      game.shield(me, me, perRank(rank, 60, 34) + me.st.hp * 0.05, 3.5);
      me.atk = 0;
      game.later(0.18, () => {
        if (!me.dead) {
          game.cone(me, x, z, 3.8, 1, perRank(rank, 62, 34) + me.st.ad * 0.5, {
            knock: 1,
            slow: 0.25,
            slowT: 1,
          });
        }
      });
    },
  },
  e: {
    n: "Çimento Dök",
    clip: "dok",
    i: "zone",
    ic: "mikser",
    range: 6.5,
    cd: [15, 14, 13, 12],
    ind: { t: "spot", len: 6.5, r: 2.5 },
    d: "Torbayı açıp yere yaş çimento döker: içindeki yavaşlar. İki saniye sonra donar, çıkmayan olduğu yere yapışır.",
    say: "Basmayın, yaş!",
    use: "hit",
    wait: 0.6,
    go: (game, me, rank, x, z) => {
      const s = game.aim(me, x, z, 6.5);
      const fast = me.aug.mehmet_e;
      game.lob(me, s.x, s.z, { k: "cimento", wait: 0.4, r: 2.5, dmg: perRank(rank, 30, 18) });
      game.later(0.42, () =>
        game.zone(me, s.x, s.z, {
          k: "beton",
          r: 2.5,
          wait: 0.05,
          dur: fast ? 0.9 : 1.9,
          every: 0.4,
          dmg: perRank(rank, 8, 5),
          slow: 0.42,
          slowT: 0.6,
        }),
      );
      game.later(fast ? 1.4 : 2.4, () =>
        game.circle(me, s.x, s.z, 2.5, perRank(rank, 60, 34) + me.st.hp * 0.02, {
          k: "dondu",
          root: 1 + rank * 0.12 + (fast ? 0.8 : 0),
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
      const seconds = me.aug.mehmet_r ? 18 : 10;
      const more = me.aug.mehmet_r ? 1.4 : 1;
      game.form(me, 1, seconds);
      game.shield(me, me, (perRank(rank, 260, 180) + me.st.hp * 0.08) * more, seconds);
      game.circle(me, me.x, me.z, 3 * more, (perRank(rank, 110, 80) + me.st.hp * 0.04) * more, {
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
