import { perRank } from "../scaling.js";

export const ozan = {
  name: "Ozan",
  role: "Dövüşçü",
  about: "Aç. Şu an da aç. Bir şey söyledi, gelmesini bekliyor.",
  hp: 690,
  hpl: 106,
  ad: 58,
  adl: 3.2,
  ar: 34,
  as: 0.66,
  range: 2,
  ms: 4.6,
  ord: "qew",
  build: ["takunya", "oklava", "doner", "yorgan", "tava", "kolonya"],
  q: {
    n: "Kemik Fırlat",
    clip: "firla",
    i: "shot",
    ic: "but",
    range: 8,
    cd: [7.5, 7, 6.5, 6],
    ind: {
      t: "line",
      len: 8,
      w: 0.6,
    },
    d: "Kemirdiği butu fırlatır. Değen yavaşlar, Ozan’ın iştahı açılır: biraz iyileşir.",
    say: "Eti bitti zaten.",
    use: "hit",
    sp: 16,
    farm: 1,
    go: (game, me, rank, x, z) =>
      game.shot(me, x, z, {
        k: "kemik",
        sp: 16,
        r: 0.6,
        range: 8,
        slow: 0.35,
        slowT: 1.4,
        dmg: perRank(rank, 62, 34) + me.st.hp * 0.02 + me.st.ad * 0.3,
        on: (o) =>
          game.heal(me, me, (o.kind === "c" ? 1 : 0.35) * (perRank(rank, 18, 10) + me.st.hp * 0.012)),
      }),
  },
  w: {
    n: "Sigara Molası",
    i: "heal",
    ic: "sigara",
    range: 0,
    cd: [18, 17, 16, 15],
    ind: {
      t: "self",
      r: 2.6,
    },
    d: "Bir sigara yakar, dört saniye boyunca iyileşir. Dumanı yiyen rakip öksürür, zayıf vurur.",
    say: "Bi sigara içip geliyom.",
    ai: (view) => view.hp < 0.62 && view.c,
    go: (game, me, rank) => {
      game.buff(me, "regen", perRank(rank, 17, 10) + me.st.hp * 0.013 + me.st.ap * 0.1, 4);
      game.buff(me, "sigara", 1, 4);
      game.zone(me, me.x, me.z, {
        k: "sigaraduman",
        r: 2.6,
        wait: 0.2,
        dur: 3.8,
        every: 0.5,
        follow: 1,
        dmg: perRank(rank, 6, 4),
        weak: 0.25,
        weakT: 0.8,
      });
    },
  },
  e: {
    n: "Göbek Atlayışı",
    i: "dash",
    ic: "gobek",
    range: 6,
    cd: [15, 14, 13, 12],
    ind: {
      t: "line",
      len: 6,
      w: 0.6,
      stop: 1,
      land: 2.3,
    },
    d: "Zıplayıp göbeğinin üstüne iner. Altında kalan yavaşlar.",
    say: "Geliyorum, tutun!",
    use: "gap",
    go: (game, me, rank, x, z) =>
      game.dash(me, x, z, {
        max: 6,
        sp: 13,
        leap: 1.8,
        land: {
          r: 2.3,
          dmg: perRank(rank, 65, 36) + me.st.hp * 0.03,
          slow: 0.4,
          slowT: 1.3,
        },
      }),
  },
  r: {
    n: "KFC Söyledim",
    clip: "ye",
    i: "star",
    ic: "kova",
    range: 0,
    cd: [105, 88],
    ind: {
      t: "self",
      r: 3,
    },
    ind2: {
      t: "pick",
      len: 3.6,
    },
    d: "Siparişi verir, kova gökten iner. On saniye çok acıkır: büyür, hızlanır, R’ye üç kez daha basıp yakındakini yer. Canı az olan bir daha çıkamaz.",
    say: "KFC söyledim ama çok açım!",
    ai: (view) => view.f && view.d < 5 && view.odds > -0.5 && view.hp > 0.15 && !view.fleeing && view.f,
    go: (game, me, rank) => {
      game.form(me, 1, 10);
      game.buff(me, "haste", 0.25, 10);
      game.heal(me, me, me.st.hp * 0.1);
      game.zone(me, me.x, me.z, {
        k: "kovaindi",
        r: 3,
        wait: 0.5,
        dmg: perRank(rank, 100, 70) + me.st.hp * 0.03,
        slow: 0.4,
        slowT: 1.5,
        big: 1,
      });
      const end = game.t + 10;
      let left = 3;
      const ai = (g) => g.f && g.d < 3.4 && g.f;
      const eat = (i, n) => {
        const o = game.pick(me, i, n, 3.8, 1) || game.pick(me, i, n, 3.8);
        if (!o) {
          return end - game.t > 0.5 && game.again(me, "r", end - game.t, eat, ai);
        }
        left--;
        if (o.kind === "m" || o.kind === "s") {
          game.hurt(me, o, o.hp * 3 + 60, "abi");
          game.heal(me, me, me.st.hp * 0.1);
          game.say(me, "Çerezlik.");
        } else if (o.kind === "c" && o.hp < o.st.hp * (0.17 + 0.05 * rank)) {
          game.fx("yuttu", o.x, o.z, 2);
          game.hurt(me, o, o.hp * 4 + 100, "abi");
          game.heal(me, me, me.st.hp * 0.25);
          game.say(me, "Tuzu azmış.", 1);
        } else if (o.kind === "c") {
          game.fx("ham", o.x, o.z, 1.8);
          game.swallow(me, o, 1.5, perRank(rank, 90, 65) + me.st.hp * 0.05);
          game.heal(me, me, me.st.hp * 0.08);
        } else {
          game.hurt(me, o, perRank(rank, 260, 160), "abi");
          game.heal(me, me, me.st.hp * 0.1);
        }
        me.cseq = (me.cseq || 0) + 1;
        if (left > 0 && end - game.t > 0.5) {
          game.again(me, "r", end - game.t, eat, ai);
        }
      };
      game.again(me, "r", 10, eat, ai);
    },
  },
  alt: {
    range: 2.3,
    melee: 1,
    st: (t) => ({
      ad: 10 + 12 * t,
      ar: 8 + 6 * t,
    }),
  },
};
