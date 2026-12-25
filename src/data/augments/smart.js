import { near, perLevel, power, refresh } from "./helpers.js";

// The top tier: a build of its own.
export const SMART = {
  cift: {
    n: "Çift Tabanca",
    ic: "keles",
    d: "Her normal vuruşun arkasından %60 hasarla bir tane daha gider.",
    fit: "atk",
    hit(game, me, o) {
      game.later(
        0.11,
        () => o.hp > 0 && !me.dead && game.hurt(me, o, me.st.ad * 0.6 + me.st.ap * 0.18, "aug"),
      );
      return 0;
    },
  },
  dev: {
    n: "Dev",
    ic: "buyu",
    d: "Kocaman olursun: %28 can, %12 fazla hasar.",
    pct: { hp: 0.28 },
    out: () => 0.12,
    look: "dev",
  },
  eldiven: {
    n: "Taşlı Eldiven",
    ic: "eldiven",
    d: "%25 kritik şansı. Yeteneklerin de kritik vurabilir.",
    fit: "abi",
    st: { crit: 0.25 },
    mod: { abiCrit: 1 },
  },
  devoldur: {
    n: "Dev Öldüren",
    ic: "kelle",
    d: "Küçülür ve hızlanırsın. Senden canlı olana %40’a kadar fazla vurursun.",
    st: { ms: 0.5 },
    mod: { msCap: 0.4 },
    look: "mini",
    out: (me, o) => (o.kind === "c" ? 0.08 + Math.min(0.32, Math.max(0, (o.st.hp / me.st.hp - 1) * 0.4)) : 0),
  },
  buldum: {
    n: "Buldum!",
    ic: "kod",
    d: "45 AP. Her 10 AP bekleme sürelerini %1 daha kısaltır, üst sınır %60’a çıkar.",
    fit: "ap",
    st: { ap: 45 },
    mod: { cdrCap: 0.2 },
    stats: (me, s) => (s.cdr += s.ap * 0.001),
  },
  dongu: {
    n: "Sonsuz Döngü",
    ic: "ring",
    d: "Her yetenek öbür yeteneklerinin beklemesini 1 saniye kısaltır.",
    fit: "abi",
    cast(game, me, key) {
      for (const other of ["q", "w", "e", "r"]) {
        if (other !== key) {
          game.cool(me, other, 1);
        }
      }
    },
  },
  sasi: {
    n: "Şasi Numarası Silinmiş",
    ic: "teker",
    d: "Hep çok hızlısın: 130 hareket hızı, üst sınır yok. %12 de fazla vurursun.",
    st: { ms: 1.3 },
    out: () => 0.12,
    mod: { msCap: 2 },
  },
  bayram: {
    n: "Kanlı Bayram",
    ic: "nabiz",
    d: "Verdiğin her hasarın %20’si can olur. Canın doluyken kalkana dönüşür.",
    mod: { vamp: 0.2 },
    dealt(game, me, o, amount, how) {
      if (how !== "aug" && me.hp >= me.st.hp && game.sum(me, "shield") < me.st.hp * 0.2) {
        game.buff(me, "shield", amount * 0.2, 5);
      }
    },
  },
  karadelik: {
    n: "Kara Delik",
    ic: "pull",
    d: "Yeteneğin şampiyona değince çevredekileri oraya çeker. 13 saniyede bir.",
    fit: "abi",
    dealt(game, me, o, amount, how) {
      if (how === "abi" && o.kind === "c" && game.ready(me, "karadelik", 13)) {
        game.fx("cukur", o.x, o.z, 3.6, 1);
        for (const e of game.foes({ team: me.team, x: o.x, z: o.z }, 4)) {
          if (e !== o) {
            game.shove(e, (o.x - e.x) * 0.8, (o.z - e.z) * 0.8, 16);
          }
          game.hurt(me, e, perLevel(me, 48, 10) + power(me) * 0.3, "aug");
          game.buff(e, "slow", 0.35, 1);
        }
      }
    },
  },
  kedi: {
    n: "Dokuz Canlı",
    ic: "dirilt",
    d: "Ölünce %45 canla kalkarsın. 100 saniyede bir.",
    save(game, me) {
      if (!game.ready(me, "kedi", 100)) {
        return false;
      }
      me.hp = me.st.hp * 0.45;
      me.buffs = [
        { k: "inv", v: 1, t: 1.4 },
        { k: "stun", v: 1, t: 1.1 },
      ];
      me.dash = null;
      game.fx("dirilt", me.x, me.z, 2.2);
      return true;
    },
  },
  olmem: {
    n: "Ölmem Ben",
    ic: "kalp",
    d: "Öldürücü hasar yiyince 2,5 saniye canın 1’in altına inmez, bu sırada %35 fazla vurursun. 70 saniyede bir.",
    save(game, me) {
      if (me.olmem > game.t) {
        me.hp = 1;
        return true;
      }
      if (!game.ready(me, "olmem", 70)) {
        return false;
      }
      me.olmem = game.t + 2.5;
      me.hp = 1;
      game.fx("hile", me.x, me.z, 2);
      game.say(me, "Ölmem ben!", 1);
      return true;
    },
    out: (me, o, how, game) => (me.olmem > game.t ? 0.35 : 0),
    tick: (game, me) => me.olmem > game.t && game.buff(me, "haste", 0.25, 0.15),
  },
  kiralik: {
    n: "Kiralık İkiz",
    ic: "ikiz",
    d: "Dövüşte yanına 10 saniyeliğine robot gelir. 16 saniyede bir.",
    tick(game, me) {
      if (near(game, me, 7).length && game.ready(me, "kiralik", 16)) {
        game.summon(me, {
          look: "ikiz",
          life: 10,
          hp: me.st.hp * 0.45 + 200,
          ad: power(me) * 0.55 + 20,
          as: 0.9,
          ms: 5.2,
          range: 1.7,
          ar: 20,
          big: 1,
        });
      }
    },
  },
  suru: {
    n: "Sürü Sahibi",
    ic: "suru",
    d: "Peşinde hep üç agent koşar, düşeni 6 saniyede yenilenir.",
    not: ["kemal"],
    tick(game, me) {
      if (game.mine(me, "ajan").length < 3 && game.ready(me, "suru", 6)) {
        game.summon(me, {
          look: "ajan",
          hp: 110 + me.lvl * 24,
          ad: 12 + me.lvl * 1.8 + power(me) * 0.14,
          as: 1,
          ms: 6.2,
          range: 1.3,
        });
      }
    },
  },
  meteor: {
    n: "Göktaşı",
    ic: "boom",
    d: "8 saniyede bir yakındaki bir şampiyonun üstüne göktaşı düşer.",
    tick(game, me) {
      const target = near(game, me, 8).find((o) => !o.hidden);
      if (target && game.ready(me, "meteor", 8)) {
        game.zone(me, target.x, target.z, {
          k: "magma",
          r: 2.2,
          wait: 0.85,
          how: "aug",
          big: 1,
          dmg: perLevel(me, 85, 19) + power(me) * 0.6,
          slow: 0.35,
          slowT: 1.2,
        });
      }
    },
  },
  klima: {
    n: "Klima",
    ic: "nefes",
    d: "4 yakınındaki rakipler üşür: %22 yavaşlar ve %12 az vurur.",
    fit: "tank",
    tick(game, me) {
      if (game.ready(me, "klima", 0.4)) {
        for (const o of game.foes(me, 4)) {
          game.buff(o, "slow", 0.22, 0.6);
          game.buff(o, "weak", 0.12, 0.6);
        }
      }
    },
  },
  ates: {
    n: "Ateşten Gömlek",
    ic: "ates",
    d: "3 yakınındaki rakipler sürekli yanar. Ne kadar canlıysan o kadar yakar.",
    fit: "tank",
    tick(game, me) {
      if (game.ready(me, "ates", 0.5)) {
        for (const o of game.foes(me, 3)) {
          game.hurt(me, o, (perLevel(me, 14, 2.6) + me.st.hp * 0.011) * 0.5, "aug");
        }
      }
    },
  },
  altin: { n: "Altın Çocuk", ic: "coin", d: "Kazandığın her altın %40 artar.", mod: { gold: 0.4 } },
  sonboss: {
    n: "Son Boss",
    ic: "star",
    d: "R’ye basınca 9 saniye boss olursun: büyürsün, %30 fazla vurur, %25 az hasar yersin.",
    cast: (game, me, key) => key === "r" && ((me.sonboss = game.t + 9), game.buff(me, "devlesti", 1, 9)),
    out: (me, o, how, game) => (me.sonboss > game.t ? 0.3 : 0),
    in: (me, from, how, game) => (me.sonboss > game.t ? 0.25 : 0),
  },
  saat: {
    n: "Kurmalı Bomba",
    ic: "boom",
    d: "Şampiyona vurdukça kurulur. Beşinci vuruşta patlar: hedefin canının %7’si ve ek hasar.",
    dealt(game, me, o, amount, how) {
      if (how !== "aug" && how !== "dot" && o.kind === "c") {
        o.saat = (o.saatAt > game.t ? o.saat : 0) + 1;
        o.saatAt = game.t + 5;
        if (o.saat >= 5) {
          o.saat = 0;
          game.fx("boyapat", o.x, o.z, 2);
          game.hurt(me, o, perLevel(me, 45, 10) + o.st.hp * 0.07, "aug");
        }
      }
    },
  },
  stat: {
    n: "Stat Üstüne Stat",
    ic: "yukari",
    d: "Beş kere rastgele stat alırsın: can, AD, AP, zırh, hız ya da bekleme azaltma.",
    pick(game, me) {
      me.statlar ||= {};
      const pool = [
        ["hp", 170],
        ["ad", 15],
        ["ap", 24],
        ["ar", 16],
        ["as", 0.16],
        ["cdr", 0.07],
        ["ms", 0.22],
      ];
      for (let i = 0; i < 5; i++) {
        const [key, value] = pool[Math.floor(game.rnd() * pool.length)];
        me.statlar[key] = (me.statlar[key] || 0) + value;
      }
    },
    stats(me, s) {
      for (const key in me.statlar) {
        s[key] += me.statlar[key];
      }
    },
  },
  vurkac: {
    n: "Vur Kaç",
    ic: "dash",
    d: "%35 saldırı hızı. Her normal vuruş seni 1,2 saniye %22 hızlandırır.",
    fit: "atk",
    st: { as: 0.35 },
    mod: { msCap: 0.5 },
    hit: (game, me) => (game.buff(me, "haste", 0.22, 1.2), 0),
  },
  nisan: {
    n: "Keskin Nişan",
    ic: "shot",
    d: "Uzaktaki rakibe daha sert vurursun: mesafe arttıkça %30’a kadar.",
    fit: "ranged",
    out: (me, o) => Math.min(0.3, Math.max(0, (Math.hypot(o.x - me.x, o.z - me.z) - 2) * 0.055)),
  },
  sinek: {
    n: "Yerinde Duramayan",
    ic: "yukari",
    d: "D 22 saniyede dolar ve indiğin yerde patlar.",
    mod: { cdd: 0.8 },
    cast(game, me, key) {
      if (key === "d") {
        game.circle(me, me.x, me.z, 2.4, perLevel(me, 60, 13) + power(me) * 0.4, {
          k: "boyapat",
          how: "aug",
          slow: 0.3,
          slowT: 1,
        });
      }
    },
  },
  cam: {
    n: "Cam Kemik",
    ic: "wall",
    d: "%35 fazla vurursun ama canın %12 azalır.",
    pct: { hp: -0.12 },
    out: () => 0.35,
  },
  obur: {
    n: "Büyüyen Çocuk",
    ic: "gobek",
    d: "Her öldürme ve asist canını kalıcı %6 artırır. Büyüdükçe büyürsün.",
    fit: "tank",
    pct: { hp: 0.12 },
    stats: (me, s) => (s.hp *= 1 + 0.06 * Math.min(14, me.obur || 0)),
    slain: (game, me, o) => o.kind === "c" && (me.obur = (me.obur || 0) + 1),
    assist: (game, me) => (me.obur = (me.obur || 0) + 1),
    look: (me) => ((me.obur || 0) >= 6 ? "dev" : (me.obur || 0) >= 3 ? "iri" : ""),
  },
  kusatma: {
    n: "Kuşatma Ustası",
    ic: "kepce",
    d: "Kuleler sana %55 az vurur, sen kulelere %80, şampiyonlara %8 fazla vurursun.",
    out: (me, o) => (o.kind === "t" || o.kind === "n" ? 0.8 : 0.08),
    in: (me, from) => (from?.kind === "t" ? 0.55 : 0),
  },
  zaman: {
    n: "Zaman Hırsızı",
    ic: "saat",
    d: "Şampiyon devirince Q, W, E hemen dolar, R’nin yarısı silinir. Asistte bunun yarısı.",
    slain: (game, me, o) => o.kind === "c" && (refresh(me, ["q", "w", "e"], 1), refresh(me, ["r"], 0.5)),
    assist: (game, me) => (refresh(me, ["q", "w", "e"], 0.5), refresh(me, ["r"], 0.25)),
  },
  yanki: {
    n: "Yankı",
    ic: "wave",
    d: "Yetenek hasarının %28’i yarım saniye sonra bir daha gelir.",
    fit: "abi",
    dealt(game, me, o, amount, how) {
      if (how === "abi") {
        game.later(0.5, () => o.hp > 0 && game.hurt(me, o, amount * 0.28, "aug"));
      }
    },
  },
  jenerator: {
    n: "Kalkan Jeneratörü",
    ic: "shield",
    d: "9 saniyede bir canının %13’ü kadar kalkan alırsın.",
    fit: "tank",
    tick: (game, me) =>
      game.t - (me.fought ?? -99) < 6 &&
      game.ready(me, "jenerator", 9) &&
      game.shield(me, me, me.st.hp * 0.13, 7),
  },
  kanli: {
    n: "Kan Anlaşması",
    ic: "nabiz",
    d: "Q, W ve E’nin beklemesi %38 kısalır ama her basış canının %3’ünü yer.",
    fit: "abi",
    mod: { cdq: 0.38, cdw: 0.38, cde: 0.38 },
    cast: (game, me, key) => "qwe".includes(key) && (me.hp = Math.max(1, me.hp - me.hp * 0.03)),
  },
  zehir: {
    n: "Zehirli Dil",
    ic: "igne",
    d: "Zırhın %18’ini yok sayarsın. Her normal vuruş 6 zırh daha söker.",
    fit: "atk",
    fx: { pen: 0.18 },
    dealt: (game, me, o, amount, how) => (how === "atk" || how === "crit") && game.shred(o, 6),
  },
  ayna: {
    n: "Ayna",
    ic: "kalkan2",
    st: { ar: 20 },
    d: "Şampiyonlardan yediğin hasarın %30’u sahibine geri döner. 20 zırh da kazanırsın.",
    fit: "tank",
    taken: (game, me, from, amount, how) =>
      from?.kind === "c" && how !== "aug" && game.hurt(me, from, amount * 0.3, "aug"),
  },
  kalabalik: {
    n: "Kalabalık Sevmem",
    ic: "ring",
    d: "5 yakınındaki her rakip şampiyon için %9 fazla vurur, 11 zırh kazanırsın.",
    tick: (game, me) => (me.kalabalik = near(game, me, 5).length),
    out: (me) => 0.09 * Math.min(5, me.kalabalik || 0),
    stats: (me, s) => (s.ar += 11 * Math.min(5, me.kalabalik || 0)),
  },
  toptanci: { n: "Toptancı", ic: "ikiz", d: "Rastgele iki Normal Ass augment alırsın.", gives: [1, 1] },
  kaos: {
    n: "Kaos Kutusu",
    ic: "zar",
    d: "Rastgele iki augment alırsın. Hangi sınıftan geleceği hiç belli olmaz.",
    gives: [-1, -1],
  },
  tekme: {
    n: "Uçan Tekme",
    ic: "fist",
    d: "9 saniyede bir şampiyona normal vuruşun onu havaya kaldırır, canının %8’i kadar da vurur.",
    fit: "atk",
    hit(game, me, o) {
      if (o.kind !== "c" || !game.ready(me, "tekme", 9)) {
        return 0;
      }
      game.buff(o, "stun", 1, 0.7);
      o.pop = { t: 0, d: 0.7 };
      return perLevel(me, 20, 5) + o.st.hp * 0.08;
    },
  },
};
