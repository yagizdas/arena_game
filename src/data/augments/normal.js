import { near, perLevel, power, refresh } from "./helpers.js";

// The middle tier: something that changes how you fight.
export const NORMAL = {
  avci: {
    n: "Dev Avcısı",
    ic: "nabiz",
    d: "Senden canlı olana fazla vurursun, fark büyüdükçe artar. En çok %20.",
    out: (me, o) => (o.kind === "c" ? Math.min(0.2, Math.max(0, (o.st.hp / me.st.hp - 1) * 0.25)) : 0),
  },
  cellat: {
    n: "Cellat",
    ic: "kelle",
    d: "Canı %40’ın altındaki rakibe %18 fazla vurursun.",
    out: (me, o) => (o.kind === "c" && o.hp < o.st.hp * 0.4 ? 0.18 : 0),
  },
  kartopu: {
    n: "Kartopu",
    ic: "buyu",
    d: "Her öldürme ve asist kalıcı 4 AD, 6 AP ve 25 can verir.",
    stats(me, s) {
      const n = me.kartopu || 0;
      s.ad += 4 * n;
      s.ap += 6 * n;
      s.hp += 25 * n;
    },
    slain: (game, me, o) => o.kind === "c" && (me.kartopu = (me.kartopu || 0) + 1),
    assist: (game, me) => (me.kartopu = (me.kartopu || 0) + 1),
  },
  yedek: {
    n: "Yedek Mermi",
    ic: "keles",
    d: "Normal vuruşların %35 ihtimalle bir kez daha vurur.",
    fit: "atk",
    hit(game, me, o) {
      if (game.rnd() < 0.35) {
        game.later(
          0.13,
          () => o.hp > 0 && !me.dead && game.hurt(me, o, me.st.ad * 0.75 + me.st.ap * 0.15, "aug"),
        );
      }
      return 0;
    },
  },
  zincir: {
    n: "Zincirleme Kaza",
    ic: "simsek",
    d: "Yeteneğin çarpınca yandaki iki rakibe elektrik atlar. 2,5 saniyede bir.",
    dealt(game, me, o, amount, how) {
      if (how === "abi" && game.ready(me, "zincir", 2.5)) {
        for (const other of game
          .foes({ team: me.team, x: o.x, z: o.z }, 4.5)
          .filter((e) => e !== o)
          .slice(0, 2)) {
          game.fx("elektrik", other.x, other.z, 1);
          game.hurt(me, other, perLevel(me, 50, 11) + power(me) * 0.42, "aug");
        }
      }
    },
  },
  buz: {
    n: "Buz Gibi",
    ic: "nefes",
    d: "Yeteneklerin rakibi 1 saniye %28 yavaşlatır.",
    dealt: (game, me, o, amount, how) => how === "abi" && game.buff(o, "slow", 0.28, 1),
  },
  koz: {
    n: "Közde Biber",
    ic: "ates",
    d: "Yeteneklerin rakibi üç saniye yakar.",
    fit: "abi",
    fx: { burn: 1 },
  },
  sifaci: {
    n: "Anne Eli",
    ic: "heal",
    d: "Verdiğin şifa ve kalkan %35 artar.",
    fit: "heal",
    fx: { brew: 0.35 },
  },
  darbe: {
    n: "Ağır Darbe",
    ic: "cekic",
    d: "%15 kritik şansı, kritiklerin %45 daha sert.",
    fit: "atk",
    st: { crit: 0.15 },
    mod: { critDmg: 0.45 },
  },
  sihirli: {
    n: "Sihirli Kurşun",
    ic: "power",
    d: "Normal vuruşlarına 10 + AP’nin %28’i eklenir.",
    fit: "ap",
    hit: (game, me) => 10 + me.st.ap * 0.28,
  },
  ikidilli: {
    n: "İki Dilli",
    ic: "sohbet",
    d: "Eşyadan gelen AD’nin %55’i kadar AP, AP’nin %35’i kadar AD kazanırsın.",
    stats(me, s) {
      const ad = Math.max(0, s.ad - s.baseAd);
      const ap = s.ap;
      s.ap += ad * 0.55;
      s.ad += ap * 0.35;
    },
  },
  hiztutkunu: {
    n: "Hız Tutkunu",
    ic: "teker",
    d: "40 hareket hızı. Ne kadar hızlıysan o kadar sert vurursun, en çok %18.",
    st: { ms: 0.4 },
    mod: { msCap: 0.3 },
    out: (me) => Math.min(0.18, Math.max(0, (me.st.ms - 4.4) * 0.09)),
  },
  ultikalkan: {
    n: "Koruma Kalkanı",
    ic: "shield",
    d: "R’ye basınca 5 saniyelik büyük kalkan.",
    cast: (game, me, key) => key === "r" && game.shield(me, me, perLevel(me, 130, 26) + me.st.hp * 0.08, 5),
  },
  gaz: {
    n: "Gaz Kesme",
    ic: "nabiz",
    d: "Her yetenek 4 saniye %9 hız verir, beş kere üst üste biner.",
    cast: (game, me) => ((me.gaz = Math.min(5, me.gazAt > game.t ? me.gaz + 1 : 1)), (me.gazAt = game.t + 4)),
    tick: (game, me) => me.gazAt > game.t && game.buff(me, "haste", 0.09 * me.gaz, 0.15),
  },
  ritim: {
    n: "Ritim Duygusu",
    ic: "wave",
    d: "Her normal vuruş 4 saniye %8 saldırı hızı verir, altı kere üst üste biner.",
    fit: "atk",
    hit: (game, me) => (
      (me.ritim = Math.min(6, me.ritimAt > game.t ? me.ritim + 1 : 1)),
      (me.ritimAt = game.t + 4),
      0
    ),
    stats: (me, s, game) => (s.as += me.ritimAt > game.t ? me.ritim * 0.08 : 0),
  },
  kisamola: {
    n: "Kısa Mola",
    ic: "dirilt",
    d: "Devrilince %45 daha çabuk dönersin.",
    mod: { respawn: 0.45 },
  },
  intikam: {
    n: "İntikam",
    ic: "fist",
    d: "Takım arkadaşın devrilince 10 saniye %38 fazla vurur, %20 hızlanırsın.",
    palDied: (game, me) => (
      (me.intikam = game.t + 10),
      game.buff(me, "haste", 0.2, 10),
      game.fx("hile", me.x, me.z, 1.4)
    ),
    out: (me, o, how, game) => (me.intikam > game.t ? 0.38 : 0),
  },
  yangin: {
    n: "Yangın Tüpü",
    ic: "kola",
    d: "Canın %35’in altına inince canının %22’si kadar kalkan. 40 saniyede bir.",
    taken(game, me) {
      if (me.hp > 0 && me.hp < me.st.hp * 0.35 && game.ready(me, "yangin", 40)) {
        game.shield(me, me, me.st.hp * 0.22, 4);
        game.fx("kolonya", me.x, me.z, 2);
      }
    },
  },
  durmak: {
    n: "Durmak Yok",
    ic: "yukari",
    d: "Öldürme ve asist Q, W ve E’nin kalan beklemesini %60 siler.",
    slain: (game, me, o) => o.kind === "c" && refresh(me, ["q", "w", "e"], 0.6),
    assist: (game, me) => refresh(me, ["q", "w", "e"], 0.6),
  },
  zengin: {
    n: "Zengin Çocuğu",
    ic: "coin",
    d: "Harcamadığın her 400 altın için %4 fazla vurursun, en çok %24.",
    out: (me) => Math.min(0.24, Math.floor(me.gold / 400) * 0.04),
  },
  genisaci: {
    n: "Geniş Açı",
    ic: "ring",
    d: "Alan yeteneklerin %22 daha geniş.",
    fit: "abi",
    mod: { area: 0.22 },
  },
  toz: {
    n: "Tozu Dumana",
    ic: "dash",
    d: "Atılınca ya da ışınlanınca kalktığın yerde patlama bırakırsın.",
    dash(game, me, x, z) {
      game.zone(me, x, z, {
        k: "glitch",
        r: 2.1,
        wait: 0.6,
        how: "aug",
        dmg: perLevel(me, 48, 10) + power(me) * 0.35,
        slow: 0.25,
        slowT: 1,
      });
    },
  },
  kartal: { n: "Kartal Gözü", ic: "star", d: "Vuruş menzilin 1 birim uzar.", fit: "atk", st: { range: 1 } },
  kahve: {
    n: "Kızgın Kahve",
    ic: "ates",
    d: "Yeteneklerin %20 daha çabuk dolar, üst sınırı da yükselir.",
    fit: "abi",
    st: { cdr: 0.2 },
    mod: { cdrCap: 0.12 },
  },
  emici: { n: "Emici", ic: "hup", d: "Verdiğin her hasarın %11’i can olarak döner.", mod: { vamp: 0.11 } },
  takasSmart: {
    n: "Takas: Smart Ass",
    ic: "zar",
    d: "Bu augment gider, yerine rastgele bir Smart Ass gelir.",
    gives: [2],
  },
  fan: {
    n: "Fan Kulübü",
    ic: "suru",
    d: "9 yakınındaki minyonların %60 sert vurur. Sen de %5 fazla vurursun.",
    out: () => 0.05,
    tick(game, me) {
      if (game.ready(me, "fan", 0.5)) {
        for (const o of game.ents) {
          if (o.kind === "m" && o.team === me.team && Math.hypot(o.x - me.x, o.z - me.z) < 9) {
            game.buff(o, "hirs", 0.6, 0.8);
          }
        }
      }
    },
  },
  balon: {
    n: "Güdümlü Balon",
    ic: "balon",
    d: "7 saniyede bir en yakın rakip şampiyona balon uçar, değince patlar.",
    tick(game, me) {
      const target = near(game, me, 8.5).find((o) => !o.hidden);
      if (target && game.ready(me, "balon", 7)) {
        game.homing(me, target, "kafa", 9, perLevel(me, 48, 11) + power(me) * 0.35);
      }
    },
  },
  duman: {
    n: "Duman Bombası",
    ic: "puf",
    d: "Canın %40’ın altına inince 1,8 saniye görünmez olur, hızlanırsın. 35 saniyede bir.",
    taken(game, me) {
      if (me.hp > 0 && me.hp < me.st.hp * 0.4 && game.ready(me, "duman", 35)) {
        game.buff(me, "invis", 1, 1.8);
        game.buff(me, "haste", 0.4, 1.8);
        game.fx("puf", me.x, me.z, 2);
      }
    },
  },
};
