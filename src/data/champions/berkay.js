import { perRank } from "../scaling.js";

export const berkay = {
  name: "Berkay",
  role: "Dalıcı",
  about: "Kimyacı ama sandalyenin motoruyla daha çok ilgileniyor. Düz yolda hızlanır, virajda yana yatar.",
  hp: 845,
  hpl: 110,
  ad: 59,
  adl: 3,
  ar: 40,
  as: 0.66,
  range: 4.4,
  ms: 4.7,
  // the chair has its own driving model, see engine/momentum.js
  wheels: 1,
  shot: "damla",
  apHit: 0.15,
  ord: "qew",
  build: ["bayramlik", "kolonya", "kombi", "yorgan", "nazar", "anne"],
  p: {
    n: "Düz Yol",
    ic: "nabiz",
    d: "Durmadan sürdükçe hızlanır, sert viraj hızını keser. Hızlıyken ilk vuruşu çok daha sert iner, Tam Gaz da o hızla başlar.",
  },
  meter: "Öfke",
  tick(game, me, dt) {
    me.rage = me.rage || 0;
    if (me.formn) {
      me.rage = Math.max(0, me.rage - dt * (9.4 - me.formR * 1.2) * (me.aug.berkay_r ? 0.5 : 1));
      if (!me.rage) {
        game.form(me, 0);
        me.cd.r = 1;
        game.fx("puf", me.x, me.z, 1.4);
        game.say(me, "Neyse, yoruldum.");
      }
    } else {
      // driving fast makes him angry too
      me.rage = Math.min(100, me.rage + (me.rush ? 3 : 0.8 + (me.momentum || 0) * 0.6) * dt);
    }
  },
  meterOf: (me) => me.rage || 0,
  // the first hit after gathering speed lands harder and spends half of the speed
  hit(game, me) {
    if (me.formn || !(me.momentum > 0.35)) {
      return 0;
    }
    const power = me.momentum;
    me.momentum *= 0.5;
    return (24 + me.lvl * 6 + me.st.ap * 0.34) * power;
  },
  dealt(game, me, target, how) {
    if (how !== "dot") {
      me.rage = Math.min(
        100,
        (me.rage || 0) +
          (target.kind === "c" ? (how === "abi" ? 4 : 4.5) : how === "abi" ? 0.4 : 1.4) *
            (me.formn ? 0.45 : 1),
      );
    }
  },
  q: {
    n: "Tam Gaz",
    clip: "teker",
    i: "dash",
    ic: "teker",
    range: 14,
    cd: [11, 10, 9, 8],
    ind: { t: "line", len: 7, w: 0.8 },
    d: "Tek teker kaldırıp gazlar: gittikçe hızlanır, mouse’la sürersin. Sert dönünce drift atar, drift bitince turbo verir. Şampiyona ya da duvara ne kadar hızlı çarparsa o kadar sert vurur ve sersemletir. Tekrar basınca frenler.",
    say: "Çekilin, frenim tutmuyor!",
    ai: (view) =>
      view.fleeing
        ? view.d < 9 && view.away
        : view.f && view.d > 3 && view.d < 13 && view.odds > -0.2 && view.f,
    go: (game, me, rank, x, z) => {
      const nitro = me.aug.berkay_q;
      if (nitro) {
        me.speed = 9.5;
        game.fx("turbo", me.x, me.z, 1.3);
      }
      const seconds = nitro ? 9 : 6;
      game.rush(me, x, z, {
        seconds,
        dmg: (perRank(rank, 124, 64) + me.st.ap * 0.75 + me.st.hp * 0.03) * (nitro ? 1.35 : 1),
        trail: perRank(rank, 10, 6) + me.st.ap * 0.06,
      });
      game.again(
        me,
        "q",
        seconds,
        () => game.brake(me),
        () => 0,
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
        dmg: perRank(rank, 46, 25) + me.st.ap * 0.38,
        slow: 0.5,
        slowT: 1,
      });
      game.later(0.5, () =>
        game.zone(me, s.x, s.z, {
          k: "ojeli",
          r: me.aug.berkay_w ? 2.9 : 2.3,
          wait: 0.05,
          dur: me.aug.berkay_w ? 6 : 3,
          every: 0.3,
          dmg: 1,
          slow: Math.min(0.6, 0.38 + rank * 0.05),
          slowT: 0.5,
        }),
      );
    },
  },
  e: {
    n: "El Freni",
    clip: "patinaj",
    i: "zone",
    ic: "drift",
    range: 3,
    cd: [12, 11, 10, 9],
    ind: { t: "self", r: 2.8 },
    d: "El frenini çekip olduğu yerde tam tur atar: yanındakileri biçer, yavaşlatır, çıkışta tam hızla başlar. Tam Gaz sırasında basarsan mouse’a doğru drift atar, arkasında yanan lastik izi bırakır ve turbo kazanır.",
    say: "Yanlıyoruuum!",
    ai: (view) =>
      view.c.rush
        ? view.f && view.d > 2 && view.d < 7 && view.f
        : view.f && view.d < 2.8 && !view.fleeing && view.f,
    go: (game, me, rank, x, z) => {
      if (me.rush) {
        game.handbrake(me, x, z);
        return;
      }
      me.momentum = 1;
      me.speed = 0;
      game.buff(me, "patinajda", 1, 0.5);
      game.buff(me, "haste", 0.3, 2);
      for (const wait of me.aug.berkay_e ? [0.08, 0.34, 0.6, 0.86] : [0.08, 0.34]) {
        game.later(wait, () => {
          if (!me.dead) {
            game.circle(me, me.x, me.z, 2.8, perRank(rank, 44, 25) + me.st.ap * 0.34 + me.st.ad * 0.2, {
              k: "patinajla",
              slow: 0.35,
              slowT: 1.3,
            });
          }
        });
      }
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
      game.heal(me, me, perRank(rank, 110, 100) + me.st.hp * 0.1);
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
      go: (game, me, rank, x, z) => {
        const damage = perRank(rank, 68, 38) + me.st.ad * 0.68 + me.st.ap * 0.4;
        game.cone(me, x, z, 3.4, 1.1, damage);
        if (me.aug.berkay_r) {
          game.shot(me, x, z, { k: "bigimlec", sp: 20, r: 0.8, range: 9, pierce: 1, dmg: damage * 0.6 });
        }
      },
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
