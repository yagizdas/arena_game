import { perLevel, power } from "./helpers.js";

// The bottom tier. Small, simple, sometimes silly.
export const DUMB = {
  kas: {
    n: "Kas Dökümü",
    ic: "kas",
    d: "Vuruş gücün artar, seviyeyle büyür.",
    fit: "ad",
    stats: (me, s) => (s.ad += perLevel(me, 9, 1.6)),
  },
  kitap: {
    n: "Kitap Kurdu",
    ic: "kitap",
    d: "Yetenek gücün artar, seviyeyle büyür.",
    fit: "ap",
    stats: (me, s) => (s.ap += perLevel(me, 16, 3)),
  },
  parmak: { n: "Hızlı Parmaklar", ic: "simsek", d: "%30 saldırı hızı.", fit: "atk", st: { as: 0.3 } },
  tombul: {
    n: "Tombul",
    ic: "gobek",
    d: "Canın artar, seviyeyle büyür.",
    fit: "tank",
    stats: (me, s) => (s.hp += perLevel(me, 130, 22)),
  },
  deri: {
    n: "Kalın Derili",
    ic: "kalkan2",
    d: "Zırhın artar, seviyeyle büyür.",
    fit: "tank",
    stats: (me, s) => (s.ar += perLevel(me, 13, 1.6)),
  },
  espresso: { n: "Espresso", ic: "kola", d: "Yeteneklerin %12 daha çabuk dolar.", st: { cdr: 0.12 } },
  terlik: { n: "Terlik Devri", ic: "teker", d: "45 hareket hızı.", st: { ms: 0.45 }, mod: { msCap: 0.3 } },
  vampir: { n: "Plastik Vampir Dişi", ic: "nabiz", d: "%9 can çalma.", fit: "atk", st: { ls: 0.09 } },
  zar: { n: "Hileli Zar", ic: "zar", d: "%20 kritik şansı.", fit: "atk", st: { crit: 0.2 } },
  cimri: {
    n: "Cimri",
    ic: "coin",
    d: "Saniyede 1,6 altın fazladan gelir, hemen de 250 altın alırsın.",
    fx: { gold: 1.6 },
    pick: (game, me) => (me.gold += 250),
  },
  harclik: { n: "Harçlık", ic: "coin", d: "Hemen 800 altın.", pick: (game, me) => (me.gold += 800) },
  zula: {
    n: "Nugget Zulası",
    ic: "but",
    d: "Canın yarıya inince cebinden nugget çıkar: 6 saniyede canının %18’i dolar. 40 saniyede bir.",
    tick(game, me) {
      if (me.hp < me.st.hp * 0.5 && game.ready(me, "zula", 40)) {
        game.buff(me, "regen", (me.st.hp * 0.18) / 6, 6);
        game.fx("sifa", me.x, me.z, 1.2);
      }
    },
  },
  agir: {
    n: "Ağır Abi",
    ic: "kepce",
    d: "Biraz büyürsün: %12 can, biraz daha yavaş yürürsün.",
    fit: "tank",
    pct: { hp: 0.12 },
    st: { ms: -0.12 },
    look: "iri",
  },
  minik: {
    n: "Cep Boy",
    ic: "asagi",
    d: "Küçülürsün: 55 hareket hızı, atışlardan kaçmak kolaylaşır. Canın %5 azalır.",
    pct: { hp: -0.05 },
    st: { ms: 0.55 },
    mod: { msCap: 0.3 },
    look: "mini",
  },
  yikim: {
    n: "Kaçak Yapı Ekibi",
    ic: "cekic",
    d: "Kulelere ve ana binaya %45 fazla vurursun.",
    out: (me, o) => (o.kind === "t" || o.kind === "n" ? 0.45 : 0),
  },
  coban: {
    n: "Minyon Çobanı",
    ic: "suru",
    d: "Minyonlara %60 fazla vurursun, devirdiğin her minyon canını %1,5 doldurur.",
    out: (me, o) => (o.kind === "m" ? 0.6 : 0),
    slain: (game, me, o) => o.kind === "m" && game.mend(me, me.st.hp * 0.015),
  },
  sonnefes: {
    n: "Son Nefes",
    ic: "boom",
    d: "Devrilince patlarsın, yanındakiler senden çok korkar.",
    died: (game, me) =>
      game.circle(me, me.x, me.z, 3.2, perLevel(me, 110, 22) + me.st.hp * 0.05, {
        k: "boyapat",
        how: "aug",
        slow: 0.4,
        slowT: 1.5,
      }),
  },
  sekerleme: {
    n: "Şekerleme",
    ic: "sigara",
    d: "Beş saniye dövüşmezsen saniyede canının %2’si dolar.",
    fx: { nap: 0.02 },
  },
  dikenli: {
    n: "Dikenli Gömlek",
    ic: "nefes",
    d: "Sana normal vuruş yapan şampiyonun eli yanar.",
    fit: "tank",
    fx: { thorn: 18 },
  },
  muz: {
    n: "Muz Kabuğu",
    ic: "muz",
    d: "Yetenek kullanınca arkana muz kabuğu düşer, basan kayıp sersemler. 9 saniyede bir.",
    cast(game, me) {
      if (game.ready(me, "muz", 9)) {
        game.trap(me, me.x - Math.sin(me.yaw) * 1.2, me.z - Math.cos(me.yaw) * 1.2, {
          k: "muz",
          r: 0.8,
          wait: 0.4,
          dur: 20,
          max: 3,
          on: (o) => {
            game.hurt(me, o, perLevel(me, 30, 7), "aug");
            game.buff(o, "stun", 1, 0.8);
            game.fx("kaydi", o.x, o.z, 1);
          },
        });
      }
    },
  },
  pusu: {
    n: "Pusucu",
    ic: "hide",
    d: "Çalıdan çıkınca 3 saniye %30 hızlanırsın, ilk vuruşun çok sert iner.",
    tick(game, me) {
      if (me.wasInBush && me.bush < 0) {
        game.buff(me, "haste", 0.3, 3);
        me.pusu = game.t + 3;
      }
      me.wasInBush = me.bush >= 0;
    },
    hit(game, me) {
      if (!(me.pusu > game.t)) {
        return 0;
      }
      me.pusu = 0;
      return perLevel(me, 35, 9) + power(me) * 0.3;
    },
  },
  kolpa: {
    n: "Kolpa Kalkan",
    ic: "shield",
    d: "Bir şampiyondan hasar yiyince kalkanın açılır. 18 saniyede bir.",
    taken(game, me, from) {
      if (from?.kind === "c" && game.ready(me, "kolpa", 18)) {
        game.shield(me, me, perLevel(me, 70, 14), 4);
      }
    },
  },
  mola: {
    n: "Çay Molası",
    ic: "tup",
    d: "İki saniye kıpırdamazsan saniyede canının %2’si dolar.",
    tick(game, me, dt) {
      const still = me.lastX === me.x && me.lastZ === me.z;
      me.lastX = me.x;
      me.lastZ = me.z;
      me.still = still ? (me.still || 0) + dt : 0;
      if (me.still > 2) {
        game.mend(me, me.st.hp * 0.02 * dt, true);
      }
    },
  },
  vadeli: { n: "Vadeli Ulti", ic: "star", d: "R yeteneğin %18 daha çabuk dolar.", mod: { cdr: 0.18 } },
  isinlan: { n: "Işınlan Aboneliği", ic: "yukari", d: "D’nin beklemesi %45 kısalır.", mod: { cdd: 0.45 } },
  ciger: {
    n: "Derin Ciğer",
    ic: "nefes",
    d: "F’nin beklemesi %35 kısalır, basınca bir de kalkan verir.",
    mod: { cdf: 0.35 },
    cast: (game, me, key) => key === "f" && game.shield(me, me, me.st.hp * 0.12, 4),
  },
  yazitura: {
    n: "Yazı Tura",
    ic: "coin",
    d: "Her hasarın yazı tura atar: ya %32 fazla ya %8 az vurur.",
    out: (me, o, how, game) => (game.rnd() < 0.5 ? 0.32 : -0.08),
  },
  teyze: {
    n: "Meraklı Teyze",
    ic: "goz",
    d: "Yakınındaki çalılarda saklananları görürsün, onlara %8 fazla vurursun.",
    mod: { nosy: 8 },
    out: (me, o) => (o.kind === "c" && o.bush >= 0 ? 0.08 : 0.03),
  },
  takim: {
    n: "Takım Ruhu",
    ic: "ally",
    d: "8 yakınındaki her takım arkadaşın için %4 fazla vurursun.",
    out: (me, o, how, game) => Math.min(4, game.pals(me, 8).length) * 0.04,
  },
  yalniz: {
    n: "Yalnız Kurt",
    ic: "kelle",
    d: "Yanında takım arkadaşın yoksa %10 fazla vurur, 14 zırh kazanırsın.",
    out: (me) => (me.alone ? 0.1 : 0),
    stats: (me, s) => (s.ar += me.alone ? 14 : 0),
    tick: (game, me) => (me.alone = !game.pals(me, 7).length),
  },
  indirim: {
    n: "Öğrenci İndirimi",
    ic: "coin",
    d: "Aldığın her eşyanın %12’si geri döner.",
    mod: { refund: 0.12 },
  },
  takasNormal: {
    n: "Takas: Normal Ass",
    ic: "zar",
    d: "Bu augment gider, yerine rastgele bir Normal Ass gelir.",
    gives: [1],
  },
  ikidumb: {
    n: "Bir Alana Bir Bedava",
    ic: "ikiz",
    d: "Rastgele iki Dumb Ass augment alırsın.",
    gives: [0, 0],
  },
  ekmek: {
    n: "Ekmek Arası",
    ic: "but",
    d: "Öldürme ve asist canının %14’ünü doldurur.",
    slain: (game, me, o) => o.kind === "c" && game.mend(me, me.st.hp * 0.14),
    assist: (game, me) => game.mend(me, me.st.hp * 0.14),
  },
  korna: {
    n: "Korna",
    ic: "sound",
    d: "8 saniyede bir normal vuruşun rakibi geri iter ve yavaşlatır.",
    fit: "atk",
    hit(game, me, o) {
      if (o.kind !== "c" || !game.ready(me, "korna", 8)) {
        return 0;
      }
      const away = Math.atan2(o.x - me.x, o.z - me.z);
      game.shove(o, Math.sin(away) * 1.8, Math.cos(away) * 1.8);
      game.buff(o, "slow", 0.3, 1.2);
      return perLevel(me, 12, 3);
    },
  },
};
