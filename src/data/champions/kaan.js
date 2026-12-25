import { perRank } from "../scaling.js";

export const kaan = {
  name: "Kaan",
  role: "Büyücü",
  about: "Game designer. Oyunu canlıda düzenliyor, yedeğini almadı.",
  hp: 540,
  hpl: 80,
  ad: 52,
  adl: 2.8,
  ar: 23,
  as: 0.65,
  range: 5.6,
  ms: 4.65,
  shot: "piksel",
  apHit: 0.2,
  ord: "qwe",
  build: ["bayramlik", "kumanda", "kombi", "priz", "anne", "nazar"],
  q: {
    n: "Nerf",
    clip: "yaz",
    i: "shot",
    ic: "asagi",
    range: 9,
    cd: [6.5, 6, 5.5, 5],
    ind: {
      t: "line",
      len: 9,
      w: 0.55,
    },
    d: "Koca bir nerf oku atar. Yiyen üç saniye daha az vurur, zırhı da düşer.",
    say: "Çok güçlüydün, düzelttim.",
    use: "hit",
    sp: 17,
    farm: 1,
    go: (game, me, rank, x, z) =>
      game.shot(me, x, z, {
        k: "nerf",
        sp: 17,
        r: 0.6,
        range: 9,
        weak: 0.25,
        weakT: 3,
        shred: 12,
        dmg: perRank(rank, 68, 37) + me.st.ap * 0.6,
        on: (o) => o.kind === "c" && game.fx("nerf", o.x, o.z, 1.2),
      }),
  },
  w: {
    n: "Buff",
    clip: "yaz",
    i: "up",
    ic: "yukari",
    range: 6.5,
    cd: [14, 13, 12, 11],
    ind: {
      t: "pick",
      len: 6.5,
      ally: 1,
    },
    d: "Bir dostunu ya da kendini buff’lar: kalkan, hız, hızlı vuruş.",
    say: "Bu karakter zayıf kalmıştı.",
    ai: (view) =>
      view.f &&
      view.d < 8 &&
      (view.pals.find((o) => Math.hypot(o.x - view.c.x, o.z - view.c.z) < 6) || view.c),
    go: (game, me, rank, x, z) => {
      const o = game.ally(me, x, z, 6.5);
      game.shield(me, o, perRank(rank, 60, 34) + me.st.ap * 0.45, 4);
      game.buff(o, "as", 0.2 + rank * 0.06, 4);
      game.buff(o, "haste", 0.2, 3);
      game.fx("buff", o.x, o.z, 1.6);
    },
  },
  e: {
    n: "Duvardan Geçme Bug’ı",
    i: "dash",
    ic: "bocek",
    range: 5,
    cd: [16, 15, 14, 13],
    ind: {
      t: "line",
      len: 5,
      w: 0.5,
      stop: 1,
    },
    d: "Işınlanır. Eski yerinde bir hata kalır, bir saniye sonra patlar.",
    say: "Bu bug değil, özellik.",
    use: "flee",
    go: (game, me, rank, x, z) => {
      game.zone(me, me.x, me.z, {
        k: "glitch",
        r: 2,
        wait: 0.9,
        dmg: perRank(rank, 60, 33) + me.st.ap * 0.5,
        slow: 0.4,
        slowT: 1.2,
      });
      game.blink(me, x, z, 5, "puf");
    },
  },
  r: {
    n: "Canlı Yama",
    clip: "yaz",
    i: "star",
    ic: "kod",
    range: 9,
    cd: [95, 80],
    ind: {
      t: "spot",
      len: 9,
      r: 4,
    },
    d: "Bir alanda konsolu açar, altı saniye boyunca oyuna rastgele yama atar: yerçekimi, boyut, FPS, T-pose, altın hilesi. Test etmedi.",
    say: "Production’a atıyorum!",
    use: "hit",
    wait: 0.5,
    go: (game, me, rank, x, z) => {
      const s = game.aim(me, x, z, 9);
      const d = perRank(rank, 42, 26) + me.st.ap * 0.2;

      game.zone(me, s.x, s.z, {
        k: "konsol",
        r: 4,
        wait: 0.4,
        dur: 6,
        dmg: 0,
      });

      const L = [
        [
          "yercekimi",
          {
            pop: 0.75,
          },
        ],
        [
          "kucult",
          {
            weak: 0.3,
            weakT: 2.4,
            slow: 0.25,
            slowT: 2.4,
            on: (o) => game.buff(o, "mini", 1, 2.4),
          },
        ],
        [
          "fps",
          {
            stun: 0.6,
          },
        ],
        [
          "tpose",
          {
            silence: 1.6,
            on: (o) => game.buff(o, "tpose", 1, 1.6),
          },
        ],
        [
          "hizx2",
          {
            on: 0,
          },
        ],
        [
          "para",
          {
            on: 0,
          },
        ],
      ].sort(() => game.rnd() - 0.5);

      L.forEach(([k, m], q) =>
        game.later(0.6 + q, () => {
          if (me.dead) {
            return;
          }
          game.circle(me, s.x, s.z, 4, d, {
            ...m,
            on: m.on || undefined,
            k: "yama",
          });
          game.fx(k, s.x, s.z, 3.6);
          if (k === "hizx2") {
            [me, ...game.pals(me, 12)].forEach((o) => {
              game.buff(o, "haste", 0.35, 2.5);
              game.buff(o, "as", 0.3, 2.5);
            });
          }
          if (k === "para") {
            [me, ...game.pals(me, 12)].forEach((o) => {
              o.gold += 45;
              o.earned += 45;
              game.ev.push(["gold", o.slot, o.id, 45]);
            });
          }
        }),
      );
    },
  },
};
