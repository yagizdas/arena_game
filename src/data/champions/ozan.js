import { perRank } from "../scaling.js";

export const ozan = {
  name: "Ozan",
  role: "Tank",
  about: "Aç. Şu an da aç. Bir şey söyledi, gelmesini bekliyor.",
  hp: 720,
  hpl: 110,
  ad: 56,
  adl: 3,
  ar: 38,
  as: 0.66,
  range: 2,
  ms: 4.6,
  ord: "qwe",
  build: ["takunya", "yorgan", "tava", "oklava", "nazar", "kolonya"],
  p: {
    n: "Doymaz",
    ic: "but",
    d: "Yeteneği bir şampiyona değince ya da birini devirince lokma alır, en fazla canı kalıcı artar. Üst sınırı 400 can.",
  },
  meter: "Lokma",
  meterOf: (me) => (me.tok || 0) / 4,
  bite(me, amount) {
    const more = Math.min(amount, 400 - (me.tok || 0));
    me.tok = (me.tok || 0) + more;
    me.hp += more;
  },
  dealt(game, me, target, how) {
    if (how === "abi" && target.kind === "c" && game.t > (target.lokma || 0)) {
      target.lokma = game.t + 1.5;
      ozan.bite(me, 5);
    }
  },
  slain: (game, me, victim) => ozan.bite(me, victim.kind === "c" ? 25 : 1),
  stats(me, st) {
    st.hp += me.tok || 0;
  },
  /** Slides on his belly and takes the first champion along. */
  slide(game, me, rank, x, z) {
    const from = [me.x, me.z];
    game.shield(me, me, perRank(rank, 40, 25) + me.st.hp * 0.05, 3);
    game.dash(me, x, z, {
      max: 7,
      sp: 13.5,
      grab: 1,
      dmg: perRank(rank, 48, 28) + me.st.hp * 0.02,
      stun: 0.2,
      end: () => {
        const around = game.foes(me, 2.4).filter((o) => o.kind === "c").length;
        game.shield(me, me, around * (perRank(rank, 35, 20) + me.st.hp * 0.04), 3);
        game.circle(me, me.x, me.z, 2.2, perRank(rank, 30, 18) + me.st.hp * 0.015, {
          k: "sapla",
          pop: 0.55,
          big: 1,
        });
      },
    });
    game.line({ ...me, yaw: me.yaw }, x, z, {
      k: "yag",
      len: Math.min(7, Math.hypot(x - from[0], z - from[1])) || 1,
      w: 0.7,
      wait: 0.2,
      dur: 2.4,
      every: 0.6,
      dmg: 2,
      slow: 0.3,
      slowT: 0.6,
      src: me,
    });
  },
  q: {
    n: "Hüüüp!",
    clip: "hup",
    i: "pull",
    ic: "hup",
    range: 6.4,
    cd: [12, 11, 10, 9],
    ind: { t: "cone", len: 6.4, h: 0.42 },
    d: "Önündeki kokuyu içine çeker, rakipler de peşinden sürüklenir. Üç saniye içinde tekrar basınca geğirir: herkes savrulur, midesi bulanıp zayıf vurur.",
    say: "Bu koku ne ya?",
    ai: (view) => view.f && view.d > 1.6 && view.d < 5.8 && view.odds > -0.5 && !view.fleeing && view.f,
    farm: 0,
    go: (game, me, rank, x, z) => {
      const aim = Math.atan2(x - me.x, z - me.z);
      game.buff(me, "huup", 1, 0.5);
      game.buff(me, "root", 1, 0.35);
      game.later(0.22, () => {
        if (!me.dead) {
          game.cone(
            me,
            me.x + Math.sin(aim),
            me.z + Math.cos(aim),
            me.aug.ozan_q ? 8.3 : 6.4,
            0.42,
            perRank(rank, 45, 25) + me.st.hp * 0.018,
            { pull: 1.5, slow: 0.35, slowT: 1.2 },
          );
        }
      });
      game.again(
        me,
        "q",
        3.2,
        (i, n) => {
          game.fx("gegir", me.x, me.z, 3.4, 1);
          game.say(me, "GEĞĞĞRK!", 1);
          const loud = me.aug.ozan_q;
          game.cone(me, i, n, 4.4, 0.8, (perRank(rank, 55, 32) + me.st.hp * 0.035) * (loud ? 1.5 : 1), {
            knock: 1.8,
            stun: loud ? 0.6 : 0,
            weak: 0.25,
            weakT: 2.5,
            big: 1,
          });
          me.cseq = (me.cseq || 0) + 1;
        },
        (g) => g.f && g.d < 3.6 && g.f,
      );
    },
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
      const seconds = me.aug.ozan_w ? 6 : 4;
      game.buff(me, "regen", perRank(rank, 17, 10) + me.st.hp * 0.013 + me.st.ap * 0.1, seconds);
      game.buff(me, "sigara", 1, seconds);
      game.zone(me, me.x, me.z, {
        k: "sigaraduman",
        r: me.aug.ozan_w ? 3.9 : 2.6,
        wait: 0.2,
        dur: seconds - 0.2,
        every: 0.5,
        follow: 1,
        dmg: perRank(rank, 6, 4),
        weak: 0.25,
        weakT: 0.8,
      });
    },
  },
  e: {
    n: "Göbek Kaydırağı",
    clip: "kay",
    i: "dash",
    ic: "gobek",
    range: 7,
    cd: [15, 14, 13, 12],
    ind: { t: "line", len: 7, w: 1, stop: 1, land: 2.2 },
    d: "Yağlı göbeğinin üstüne atlayıp kayar, ilk çarptığı şampiyonu önüne katıp götürür. Sonunda zıplatır. Çarptığı herkes için kalkan kazanır.",
    say: "Yağladım, kayıyom!",
    use: "gap",
    go: (game, me, rank, x, z) => {
      const slide = (x, z) => ozan.slide(game, me, rank, x, z);
      slide(x, z);
      if (me.aug.ozan_e) {
        game.again(me, "e", 4, slide, (view) =>
          view.fleeing ? view.away : view.f && view.d > 2 && view.d < 7 && view.f,
        );
      }
    },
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
      const seconds = me.aug.ozan_r ? 16 : 10;
      game.form(me, 1, seconds);
      game.buff(me, "haste", 0.25, seconds);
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
      const end = game.t + seconds;
      let left = me.aug.ozan_r ? 6 : 3;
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
        } else if (o.kind === "c" && o.hp < o.st.hp * (0.15 + 0.05 * rank)) {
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
      game.again(me, "r", seconds, eat, ai);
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
