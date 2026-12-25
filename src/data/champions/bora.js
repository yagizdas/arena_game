import { perRank } from "../scaling.js";

export const bora = {
  name: "Bora",
  role: "Dövüşçü",
  about: "Kafasında NO AI yazıyor ama kendisi robot. O kafa bazen yerinde bile durmuyor.",
  hp: 690,
  hpl: 107,
  ad: 60,
  adl: 3.4,
  ar: 34,
  as: 0.66,
  range: 2,
  ms: 4.65,
  ord: "qew",
  build: ["takunya", "kombi", "tava", "nazar", "yorgan", "kolonya"],
  meter: "Isı",
  tick(game, me, dt) {
    me.heat = me.heat || 0;
    if (game.has(me, "kafa")) {
      me.heat = Math.max(0, me.heat - 25 * dt);
      if ((me.sap = (me.sap || 0) - dt) <= 0) {
        me.sap = 1.1;
        if (game.rnd() < 0.45 && me.path?.length && !me.dash) {
          me.path = [[me.x + (game.rnd() - 0.5) * 5, me.z + (game.rnd() - 0.5) * 3], ...me.path];
        }
        if (game.rnd() < 0.4) {
          game.say(me, game.rnd() < 0.5 ? "CS giriyoz mu?" : "Bi CS atalım mı?");
        }
      }
    } else {
      if (game.t - (me.heatAt || -9) > 1.6) {
        me.heat = Math.max(0, me.heat - 7 * dt);
      }
      if (me.heat >= 100) {
        me.sap = 1;
        game.buff(me, "silence", 1, 4);
        game.buff(me, "kafa", 1, 4);
        game.buff(me, "as", 0.4, 4);
        game.say(me, "CS giriyoz mu?", 1);
        game.fx("isindi", me.x, me.z, 2);
      }
    }
  },
  meterOf: (me) => me.heat || 0,
  wait: (me) => (me.heat || 0) > 78 && !me.roll,
  q: {
    n: "Fan Arızası",
    i: "cone",
    ic: "ates",
    heat: 28,
    range: 3.6,
    cd: [6.5, 6, 5.5, 5],
    ind: {
      t: "cone",
      len: 3.8,
      h: 0.7,
    },
    d: "Bir buçuk saniye önüne alev üfler. Isısı ellinin üstündeyse daha çok yakar.",
    say: "Fan ses yapıyor.",
    use: "near",
    farm: 1,
    go: (game, me, rank, x, z) => {
      const h = me.heat >= 50 ? 1.3 : 1;
      for (let s = 0; s < 4; s++) {
        game.later(0.05 + s * 0.38, () => {
          if (me.dead || game.has(me, "stun")) {
            return;
          }
          const y = s ? me.yaw : Math.atan2(x - me.x, z - me.z);
          game.fx("alev", me.x + Math.sin(y) * 2.2, me.z + Math.cos(y) * 2.2, 1.5);
          game.cone(
            me,
            me.x + Math.sin(y),
            me.z + Math.cos(y),
            3.8,
            0.7,
            (perRank(rank, 28, 15) + me.st.ap * 0.16 + me.st.ad * 0.12) * h,
          );
        });
      }
    },
  },
  w: {
    n: "Firewall",
    i: "shield",
    ic: "duvar",
    heat: 20,
    range: 0,
    cd: [11, 10, 9, 8],
    ind: {
      t: "self",
      r: 1.4,
    },
    d: "Güvenlik duvarını açar: kalkan alır, hızlanır. Sıcaksa kalkan daha kalın.",
    say: "Erişim engellendi.",
    use: "fast",
    go: (game, me, rank) => {
      game.shield(
        me,
        me,
        (perRank(rank, 60, 34) + me.st.hp * 0.04 + me.st.ap * 0.3) * (me.heat >= 50 ? 1.3 : 1),
        3,
      );
      game.buff(me, "haste", 0.28, 2.2);
    },
  },
  e: {
    n: "Kelle Yuvarla",
    clip: "firla",
    i: "dash",
    ic: "kelle",
    heat: 24,
    range: 12,
    cd: [16, 15, 14, 13],
    ind: {
      t: "line",
      len: 9,
      w: 0.9,
    },
    d: "Kafasını söküp önünde yuvarlar. Yuvarladıkça büyür ve hızlanır, mouse’la yön verirsin. Rakip şampiyona ya da duvara çarpınca patlayıp havaya kaldırır. Tekrar basınca ileri fırlatır.",
    say: "Kafam gitti, tutun!",
    ai: (view) =>
      !view.fleeing &&
      view.f &&
      view.d > 3.5 &&
      view.d < 11 &&
      view.odds > -0.1 &&
      !view.G.ents.some(
        (o) =>
          o.kind === "t" &&
          o.team !== view.c.team &&
          o.hp > 0 &&
          Math.hypot(o.x - view.f.x, o.z - view.f.z) < 9,
      ) &&
      view.f,
    go: (game, me, rank, x, z) => {
      game.roll(me, x, z, perRank(rank, 75, 42) + me.st.ad * 0.35 + me.st.ap * 0.5);
      game.again(
        me,
        "e",
        6,
        (i, n) => game.rollShot(me, i, n),
        (g) => g.f && g.d < 6 && me.roll?.t > 1.2 && g.f,
      );
    },
  },
  r: {
    n: "Taş Devri",
    clip: "indir",
    i: "star",
    ic: "sopa",
    range: 6.5,
    cd: [105, 88],
    ind: {
      t: "self",
      r: 5,
    },
    d: "Fabrika ayarlarına döndürür: haritadaki bütün rakip şampiyonlar 5 saniye mağara adamı olur. Yetenek kullanamaz, sadece sopayla yakından vurabilirler. Bora’nın yanındakiler hasar da yer. Kendi ısısı sıfırlanır.",
    say: "Fabrika ayarlarına dönüyoruz!",
    ai: (view) => view.f && view.d < 6.5 && view.odds > -0.7 && view.f,
    go: (game, me, rank) => {
      me.heat = 0;
      game.fx("tasdevri", me.x, me.z, 5);
      const L = ["UGA BUGA!", "Ateş? Ateş!", "Ben vurmak!", "Mamut nerede?", "Uga?"];
      for (const o of game.champs) {
        if (o.team !== me.team && !o.dead) {
          game.strike(
            me,
            o,
            Math.hypot(o.x - me.x, o.z - me.z) < 5
              ? perRank(rank, 90, 70) + me.st.ap * 0.5 + me.st.hp * 0.03
              : 0,
            {
              on: (g) => {
                game.buff(g, "magara", 1, 5);
                g.recall = 0;
                game.say(g, L[Math.floor(game.rnd() * L.length)], 1);
              },
            },
          );
        }
      }
    },
  },
};
