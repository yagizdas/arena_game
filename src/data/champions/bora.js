import { nameToShout } from "../names.js";
import { perRank } from "../scaling.js";

export const bora = {
  name: "Bora",
  role: "Dövüşçü",
  about: "Kafasında NO AI yazıyor ama kendisi robot. O kafa bazen yerinde bile durmuyor.",
  hp: 870,
  hpl: 121,
  ad: 67,
  adl: 3.7,
  ar: 42,
  as: 0.66,
  range: 2,
  ms: 4.65,
  ord: "qew",
  build: ["takunya", "kombi", "tava", "nazar", "yorgan", "kolonya"],
  p: {
    n: "Aşırı Isınma",
    ic: "ates",
    d: "Yetenekleri onu ısıtır. Yarıyı geçince ısırığı güçlenir, vuruşları da yakar. Sonuna gelirse dört saniye kilitlenir, kendi kafasına göre dolaşır.",
  },
  hit: (game, me) => (me.heat >= 50 ? 8 + me.lvl * 2.5 + me.st.ap * 0.1 : 0),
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
  wait: (me) => (me.heat || 0) > 78 && !me.roll && !me.charge,
  q: {
    n: "Şarj Isırığı",
    clip: "isir",
    i: "cone",
    ic: "nabiz",
    heat: 16,
    range: 2.6,
    cd: [8, 7.3, 6.6, 6],
    ind: { t: "pick", len: 2.6 },
    d: "Yanındakini ısırıp pilini emer: hasar verir, canını doldurur. Isırırken adını uzata uzata bağırır. Minyon ve bosslara çok daha sert.",
    say: "Şarjım bitiyordu.",
    use: "near",
    farm: 1,
    go: (game, me, rank, x, z) => {
      const o = game.pick(me, x, z, 3.1);
      if (!o) {
        return false;
      }
      const hot = me.heat >= 50 ? 1.25 : 1;
      const big = o.kind !== "c";
      me.yaw = Math.atan2(o.x - me.x, o.z - me.z);
      game.ev.push(["isim", Math.round(o.x * 10) / 10, Math.round(o.z * 10) / 10, nameToShout(o)]);
      game.later(0.16, () => {
        if (me.dead || o.hp <= 0) {
          return;
        }
        game.fx("isirik", o.x, o.z, 1.3);
        game.strike(
          me,
          o,
          big
            ? perRank(rank, 260, 130) + me.st.ap * 0.4
            : (perRank(rank, 82, 42) + me.st.ap * 0.5 + me.st.hp * 0.038) * hot,
          { slow: 0.2, slowT: 0.8 },
        );
        const heal =
          (perRank(rank, 68, 34) + me.st.ap * 0.45 + me.st.hp * 0.055) *
          (o.kind === "m" ? 0.6 : 1) *
          (me.hp < me.st.hp * 0.5 ? 1.35 : 1) *
          (me.aug.bora_q ? 1.5 : 1);
        const spare = heal - (me.st.hp - me.hp);
        game.heal(me, me, heal);
        if (me.aug.bora_q && spare > 0) {
          game.shield(me, me, spare, 5);
        }
      });
    },
  },
  w: {
    n: "Keleş, Case Hardened",
    clip: "cek",
    i: "dash",
    ic: "keles",
    heat: 20,
    range: 9,
    cd: [15, 14, 13, 12],
    ind: { t: "cone", len: 8, h: 0.16 },
    d: "Eline case hardened keleşi alıp tarayarak koşar. Koştukça hızlanır, hızlandıkça daha seri sıkar, mouse’la yön verirsin. Tekrar basınca kalan şarjörü boşaltır.",
    say: "Rush B, durma!",
    ai: (view) =>
      !view.fleeing && view.f && view.d > 2 && view.d < 7 && view.odds > 0 && view.hp > 0.35 && view.f,
    go: (game, me, rank, x, z) => {
      const more = me.aug.bora_w;
      game.charge(me, x, z, {
        seconds: more ? 5.6 : 3.6,
        pierce: more ? 1 : 0,
        dmg: (perRank(rank, 12, 6.5) + me.st.ad * 0.09 + me.st.ap * 0.06) * (more ? 1.25 : 1),
      });
      game.again(
        me,
        "w",
        more ? 5.5 : 3.5,
        (i, n) => game.emptyMagazine(me, i, n),
        (g) => g.f && g.d < 4.5 && me.charge?.t > 1.4 && g.f,
      );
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
    d: "Fabrika ayarlarına döndürür: haritadaki bütün rakip şampiyonlar mağara adamı olur, sopayı kapıp dört saniye birbirini döver. Yanında kimse yoksa kendi minyonunu, o da yoksa kendi kafasını döver. Bora’nın yanındakiler ayrıca hasar yer. Kendi ısısı sıfırlanır.",
    say: "Fabrika ayarlarına dönüyoruz!",
    ai: (view) => view.f && view.d < 6.5 && view.odds > -0.7 && view.f,
    go: (game, me, rank) => {
      me.heat = 0;
      game.fx("tasdevri", me.x, me.z, 5);
      const ice = me.aug.bora_r;
      const blow = (perRank(rank, 48, 30) + me.st.ap * 0.18 + me.st.hp * 0.008) * (ice ? 1.3 : 1);
      const L = ["UGA BUGA!", "Ateş? Ateş!", "Ben vurmak!", "Mamut nerede?", "Uga?"];
      for (const o of game.champs) {
        if (o.team !== me.team && !o.dead) {
          game.strike(
            me,
            o,
            Math.hypot(o.x - me.x, o.z - me.z) < 5
              ? perRank(rank, 110, 85) + me.st.ap * 0.5 + me.st.hp * 0.035
              : 0,
            {
              on: (g) => {
                g.buffs = g.buffs.filter((buff) => buff.k !== "magara");
                g.buffs.push({ k: "magara", v: blow, t: ice ? 5.5 : 4, src: me });
                g.brawl = null;
                g.atk = 0.3;
                game.say(g, L[Math.floor(game.rnd() * L.length)], 1);
              },
            },
          );
        }
      }
    },
  },
};
