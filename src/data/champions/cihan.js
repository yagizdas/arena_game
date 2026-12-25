import { perRank } from "../scaling.js";

export const cihan = {
  name: "Cihan",
  role: "Destek",
  about: "Sınavı bitmeyen doktor. Ölüyü bile diriltir, yeter ki nöbeti bitsin.",
  hp: 585,
  hpl: 88,
  ad: 53,
  adl: 2.6,
  ar: 25,
  as: 0.64,
  range: 5.4,
  ms: 4.65,
  shot: "hap",
  apHit: 0.2,
  ord: "qwe",
  build: ["bayramlik", "semaver", "altin", "kolonya", "kombi", "nazar"],
  q: {
    n: "İğne",
    clip: "firla",
    i: "shot",
    ic: "igne",
    range: 9,
    cd: [6.5, 6, 5.5, 5],
    ind: {
      t: "line",
      len: 9,
      w: 0.5,
    },
    d: "Koca bir iğne fırlatır. Yiyenin kolu uyuşur, vuruşları zayıflar.",
    say: "Hiç acımayacak!",
    use: "hit",
    sp: 18,
    farm: 1,
    go: (game, me, rank, x, z) =>
      game.shot(me, x, z, {
        k: "igne",
        sp: 18,
        r: 0.55,
        range: 9,
        weak: 0.2,
        weakT: 2,
        dmg: perRank(rank, 88, 46) + me.st.ap * 0.65,
      }),
  },
  w: {
    n: "Pansuman",
    clip: "heal",
    i: "heal",
    ic: "arti",
    range: 6.5,
    cd: [12, 11, 10, 9],
    ind: {
      t: "pick",
      len: 6.5,
      ally: 1,
    },
    d: "Bir dostunu ya da kendini iyileştirir, üstündeki dertleri siler.",
    say: "Geçmiş olsun.",
    ai: (view) =>
      [view.c, ...view.pals]
        .filter((o) => o.hp < o.st.hp * 0.68 && Math.hypot(o.x - view.c.x, o.z - view.c.z) < 6.5)
        .sort((a, b) => a.hp / a.st.hp - b.hp / b.st.hp)[0],
    go: (game, me, rank, x, z) => {
      const o = game.ally(me, x, z, 6.5);
      game.cleanse(o);
      game.heal(me, o, perRank(rank, 70, 38) + me.st.ap * 0.55);
      game.fx("sifa", o.x, o.z, 1.6);
    },
  },
  e: {
    n: "Defibrilatör",
    clip: "sok",
    i: "cone",
    ic: "nabiz",
    range: 3.2,
    cd: [15, 14, 13, 12],
    ind: {
      t: "cone",
      len: 3.4,
      h: 0.8,
    },
    d: "Önündekilere elektrik verir: geri savrulur ve sersemlerler.",
    say: "Açılın, şok veriyorum!",
    use: "near",
    go: (game, me, rank, x, z) =>
      game.cone(me, x, z, 3.4, 0.8, perRank(rank, 75, 38) + me.st.ap * 0.5, {
        stun: 0.95,
        knock: 1.4,
      }),
  },
  r: {
    n: "Geri Gel!",
    clip: "sok",
    i: "star",
    ic: "kalp",
    range: 8,
    cd: [100, 80],
    ind: {
      t: "pick",
      len: 8,
      ally: 1,
    },
    d: "Ölmüş bir takım arkadaşını yanında diriltir. Ölen yoksa bir dostuna ya da kendine sekiz saniyelik ikinci can verir.",
    say: "Geri gel, geri gel!",
    ai: (view) =>
      (view.G.champs.some((o) => o.team === view.c.team && o.dead && o.respawn > 6) && view.c) ||
      [view.c, ...view.pals].find((o) => o.hp < o.st.hp * 0.32 && view.near.length),
    go: (game, me, rank, x, z) => {
      const o = game.champs
        .filter((g) => g.team === me.team && g.dead && !g.eaten)
        .sort((a, b) => b.respawn - a.respawn)[0];
      if (o) {
        game.revive(o, 0.35 + 0.2 * rank, me.x + Math.sin(me.yaw) * 1.2, me.z + Math.cos(me.yaw) * 1.2);
        return;
      }
      const g = game.ally(me, x, z, 8);
      game.buff(g, "can", 0.35 + 0.15 * rank, 8);
      game.fx("ikincican", g.x, g.z, 1.8);
    },
  },
};
