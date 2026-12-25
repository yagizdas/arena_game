import { ITEMS } from "../items.js";
import { perRank } from "../scaling.js";

export const baris = {
  name: "Barış",
  role: "Dövüşçü",
  about: "Ranked’da Riven main. İçi karanlık, klavyesi ışıklı.",
  hp: 815,
  hpl: 107,
  ad: 64,
  adl: 3.4,
  ar: 38,
  as: 0.68,
  range: 2,
  ms: 4.75,
  ord: "qew",
  build: ["bayramlik", "oklava", "doner", "maket", "anahtar", "tava"],
  p: {
    n: "Kas Hafızası",
    ic: "klavye",
    d: "Her yetenek sıradaki bir vuruşu ağırlaştırır, en fazla üç tane birikir. Yüklü her vuruş E’nin beklemesini yarım saniye kısaltır.",
  },
  meter: "Kombo",
  tick(game, me) {
    if (me.kombo && game.t > me.komboT) {
      me.kombo = 0;
    }
  },
  meterOf: (me) => Math.round(((me.kombo || 0) / 3) * 100),
  // every skill loads one hard hit, three at most
  tus(game, me) {
    me.kombo = Math.min(3, (me.kombo || 0) + 1);
    me.komboT = game.t + 5;
  },
  hit(game, me) {
    if (me.kombo) {
      me.kombo--;
      game.cool(me, "e", 0.5);
      return 10 + me.lvl * 3 + me.st.ad * 0.23;
    }
    return 0;
  },
  q: {
    n: "Q Q Q",
    clip: "kilic",
    i: "dash",
    ic: "kilic",
    range: 3.6,
    cd: [12, 11, 10, 9],
    ind: {
      t: "line",
      len: 2.6,
      w: 0.8,
    },
    d: "Kırık klavyesiyle öne atılıp biçer. Dört saniye içinde üç kere basılır, üçüncüsü zıplayıp havaya kaldırır.",
    say: "Q, Q, Q! Animasyon iptal!",
    use: "gapq",
    farm: 1,
    go: (game, me, rank, x, z) => {
      const ai = (g) => g.f && g.d < 4.2 && !g.fleeing && g.f;
      const vur = (s) => (i, n) => {
        baris.tus(game, me);
        game.dash(me, i, n, {
          max: s >= 3 ? 2.9 : 2.3,
          full: 1,
          sp: s >= 3 ? 10 : 15,
          leap: s >= 3 ? 1.5 : 0,
          end: () => {
            const R = me.formn ? 0.5 : 0;
            game.circle(
              me,
              me.x + Math.sin(me.yaw) * 0.9,
              me.z + Math.cos(me.yaw) * 0.9,
              (s >= 3 ? 2.4 : 1.9) + R,
              (perRank(rank, 36, 20) + me.st.ad * 0.54) * (s === 4 ? 2 : 1),
              {
                k: s >= 3 ? "kombo3" : "kombo",
                pop: s >= 3 ? 0.7 : 0,
                big: s >= 3 ? 1 : 0,
              },
            );
          },
        });
        if (s < (me.aug.baris_q ? 4 : 3)) {
          game.again(me, "q", 4, vur(s + 1), ai, 0.65);
        }
      };
      vur(1)(x, z);
    },
  },
  w: {
    n: "Klavye Kır",
    clip: "indir",
    i: "zone",
    ic: "klavye",
    range: 2.6,
    cd: [11, 10, 9, 8],
    ind: {
      t: "self",
      r: 2.6,
    },
    d: "Sinirlenip klavyeyi yere çakar. Yanındaki herkes sersemler, tuşlar havada uçar.",
    say: "Bu takımla olmuyor!",
    use: "near",
    go: (game, me, rank) => {
      baris.tus(game, me);
      const r = (2.6 + (me.formn ? 0.4 : 0)) * (me.aug.baris_w ? 1.4 : 1);
      game.circle(me, me.x, me.z, r, perRank(rank, 55, 32) + me.st.ad * 0.7, {
        k: "klavyekir",
        stun: me.aug.baris_w ? 1.15 : 0.75,
        big: 1,
      });
    },
  },
  e: {
    n: "Flash’ım Vardı",
    i: "dash",
    ic: "simsek",
    range: 3.8,
    cd: [9, 8.2, 7.4, 6.6],
    ind: {
      t: "line",
      len: 3.8,
      w: 0.5,
      stop: 1,
    },
    d: "Kısa bir mesafe kayar, üstüne kapüşon gibi kalkan geçirir.",
    say: "Flash’ım vardı zaten.",
    use: "gap",
    go: (game, me, rank, x, z) => {
      baris.tus(game, me);
      game.dash(me, x, z, {
        max: 3.8,
        sp: 18,
      });
      game.shield(me, me, (perRank(rank, 75, 38) + me.st.ad * 0.75) * (me.aug.baris_e ? 1.4 : 1), 2);
    },
  },
  r: {
    n: "Full Build",
    clip: "flex",
    i: "star",
    ic: "yukari",
    range: 0,
    cd: [90, 75],
    ind: {
      t: "self",
      r: 1.4,
    },
    ind2: {
      t: "line",
      len: 9,
      w: 1.8,
    },
    d: "Çantasındaki en pahalı bitmiş eşyayı kalıcı yükseltir. Klavye 12 saniye tamamlanır: daha uzun, daha sert. Bu sürede R’ye tekrar basınca GG EZ fırlatır: canı az olana çok daha fazla vurur.",
    say: "Full build oldum, toplanın!",
    ai: (view) => view.f && view.d < 5 && view.odds > -0.5 && !view.fleeing && view.f,
    go: (game, me, rank) => {
      let b = null;
      for (const g of me.items) {
        const m = g && ITEMS[g.split(":")[0]];
        if (m && m.from && !m.boots && (!b || m.cost > ITEMS[b].cost)) {
          b = g;
        }
      }
      if (b) {
        me.up = b;
      }
      baris.tus(game, me);
      const seconds = me.aug.baris_r ? 18 : 12;
      game.form(me, 1, seconds);
      game.fx("upgrade", me.x, me.z, 2.2);
      let throws = me.aug.baris_r ? 2 : 1;
      const ai = (g) => g.f && g.d < 8 && (g.f.hp < g.f.st.hp * 0.45 || me.formTill - game.t < 2) && g.f;
      const ggez = (i, n) => {
        const hit = new Set();
        const d = perRank(rank, 85, 60) + me.st.ad * 0.5;
        baris.tus(game, me);
        game.say(me, "GG EZ!", 1);
        for (const a of me.aug.baris_r ? [-0.4, -0.2, 0, 0.2, 0.4] : [-0.2, 0, 0.2]) {
          game.shot(me, i, n, {
            a,
            hit,
            k: "ggez",
            sp: 19,
            r: 0.75,
            range: 9.5,
            pierce: 1,
            dmg: d,
            on: (o) => {
              if (o.kind === "c") {
                game.hurt(me, o, d * 1.5 * (1 - o.hp / o.st.hp), "abi");
              }
            },
          });
        }
        if (--throws > 0 && me.formTill - game.t > 1) {
          game.again(me, "r", me.formTill - game.t, ggez, ai, 1);
        }
      };
      game.again(me, "r", seconds, ggez, ai);
    },
  },
  alt: {
    range: 2.6,
    melee: 1,
    st: (t) => ({
      ad: 12 + 14 * t,
      ms: 0.2,
    }),
  },
};
