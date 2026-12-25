import { perRank } from "../scaling.js";

const CHEATS = [
  ["/speed 2", (game, me, rank, t) => game.buff(me, "haste", 0.3, t)],
  ["/lifesteal 24", (game, me, rank, t) => game.buff(me, "hile", 1, t)],
  ["/aimbot on", (game, me, rank, t) => game.buff(me, "as", 0.25, t)],
  ["/godmode", (game, me, rank) => game.shield(me, me, perRank(rank, 150, 110) + me.st.ad * 0.8, 6)],
];

export const kaan = {
  name: "Kaan",
  role: "Nişancı",
  about: "Game designer. Vuruşlarını node node bağlıyor, sıkışınca hile yazıyor.",
  hp: 515,
  hpl: 85,
  ad: 55,
  adl: 3.1,
  ar: 24,
  as: 0.7,
  range: 5.9,
  ms: 4.65,
  shot: "piksel",
  apHit: 0.1,
  ord: "qew",
  build: ["bayramlik", "matkap", "doner", "piyango", "maket", "anahtar"],
  p: {
    n: "Node Zinciri",
    ic: "kod",
    d: "Her vuruş ve her yetenek zincire bir node ekler. Dördüncü vuruş bütün zinciri çalıştırır, çok daha sert iner.",
  },
  cast: (game, me) => {
    me.combo = Math.min(3, (me.combo || 0) + 1);
  },
  meter: "Combo",
  meterOf: (me) => ((me.combo || 0) / 3) * 100,
  // every fourth shot runs the whole graph: extra damage and a visible node
  hit(game, me, target) {
    me.combo = ((me.combo || 0) + 1) % 4;
    if (me.combo) {
      return 0;
    }
    game.ev.push(["node", me.id, "crit"]);
    return 8 + me.lvl * 3 + me.st.ad * 0.21 + (target.kind === "c" ? (target.st.hp - target.hp) * 0.04 : 0);
  },
  q: {
    n: "Nerf",
    clip: "node",
    i: "shot",
    ic: "asagi",
    range: 10,
    cd: [7.5, 7, 6.5, 6],
    ind: { t: "line", len: 10, w: 0.55 },
    d: "Event’i ateşler: Nerf oku kablo gibi uzayıp hepsinin içinden geçer. Yiyen üç saniye daha az vurur, zırhı da düşer. Şampiyona değerse Kaan hızlanır.",
    say: "Çok güçlüydün, düzelttim.",
    use: "hit",
    sp: 20,
    farm: 1,
    go: (game, me, rank, x, z) => {
      game.ev.push(["node", me.id, "nerf"]);
      for (const a of me.aug.kaan_q ? [-0.26, 0.26, 0] : [0]) {
        game.shot(me, x, z, {
          a,
          k: "nerf",
          sp: 20,
          r: 0.6,
          range: 10,
          pierce: 1,
          weak: 0.25,
          weakT: 3,
          shred: 12,
          dmg: (perRank(rank, 52, 29) + me.st.ad * 0.6 + me.st.ap * 0.45) * (a ? 0.5 : 1),
          on: (o) => {
            if (o.kind === "c") {
              game.fx("nerf", o.x, o.z, 1.2);
              game.buff(me, "haste", 0.2, 1.5);
            }
          },
        });
      }
    },
  },
  w: {
    n: "Buff",
    clip: "node",
    i: "up",
    ic: "yukari",
    range: 6.5,
    cd: [15, 14, 13, 12],
    ind: { t: "pick", len: 6.5, ally: 1 },
    d: "Bir dostuna ya da kendine Set Attack Speed node’u bağlar: hızlı vuruş, kalkan, biraz hız.",
    say: "Bu karakter zayıf kalmıştı.",
    ai: (view) =>
      view.f &&
      view.d < 8 &&
      (view.pals.find((o) => Math.hypot(o.x - view.c.x, o.z - view.c.z) < 6) || view.c),
    go: (game, me, rank, x, z) => {
      game.ev.push(["node", me.id, "buff"]);
      for (const o of me.aug.kaan_w ? [me, ...game.pals(me, 9)] : [game.ally(me, x, z, 6.5)]) {
        game.shield(me, o, perRank(rank, 50, 28) + me.st.ad * 0.4 + me.st.ap * 0.4, 4);
        game.buff(o, "as", 0.28 + rank * 0.07, 4.5);
        game.buff(o, "haste", 0.14, 3);
        game.fx("buff", o.x, o.z, 1.6);
      }
    },
  },
  e: {
    n: "Duvardan Geçme Bug’ı",
    clip: "node",
    i: "dash",
    ic: "bocek",
    range: 5,
    cd: [16, 15, 14, 13],
    ind: { t: "line", len: 5, w: 0.5, stop: 1 },
    d: "Set Actor Location. Işınlanır, eski yerinde kalan hata bir saniye sonra patlar. Sıradaki vuruşu combo’yu tamamlar.",
    say: "Bu bug değil, özellik.",
    use: "flee",
    go: (game, me, rank, x, z) => {
      game.ev.push(["node", me.id, "bug"]);
      game.zone(me, me.x, me.z, {
        k: "glitch",
        r: 2,
        wait: 0.9,
        dmg: perRank(rank, 60, 33) + me.st.ad * 0.5 + me.st.ap * 0.4,
        slow: 0.4,
        slowT: 1.2,
      });
      const from = [me.x, me.z];
      game.blink(me, x, z, 5, "puf");
      me.combo = 3;
      me.atk = 0;
      if (me.aug.kaan_e) {
        game.again(
          me,
          "e",
          4,
          () => {
            game.blink(me, from[0], from[1], 99, "puf");
            game.heal(me, me, me.st.hp * 0.12);
          },
          (view) => view.fleeing || view.hp < 0.45,
        );
      }
    },
  },
  r: {
    n: "/cheats",
    clip: "hile",
    i: "star",
    ic: "kod",
    range: 0,
    cd: [95, 80],
    ind: { t: "self", r: 2 },
    d: "Konsolu açıp hile yazar. /speed: hız. /lifesteal: can çalma ve menzil. /aimbot: çok hızlı vuruş. /godmode: kalkan. Hepsi arka arkaya açılır, sekiz saniye sürer.",
    use: "fight",
    ai: (view) => view.f && view.d < 7.5 && view.odds > -0.6 && view.hp > 0.2 && !view.fleeing && view.f,
    go: (game, me, rank) => {
      CHEATS.forEach(([text, run], i) =>
        game.later(0.1 + i * 0.28, () => {
          if (!me.dead) {
            game.ev.push(["cheat", me.id, text]);
            run(game, me, rank, me.aug.kaan_r ? 14 : 8);
          }
        }),
      );
    },
  },
};
