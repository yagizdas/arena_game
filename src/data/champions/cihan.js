import { perRank } from "../scaling.js";

export const cihan = {
  name: "Cihan",
  role: "Destek",
  about: "Sınavı bitmeyen doktor. İğnesi dosta şifa, düşmana ceza. Kontrole gelen pişman oluyor.",
  hp: 600,
  hpl: 92,
  ad: 54,
  adl: 2.7,
  ar: 27,
  as: 0.65,
  range: 5.7,
  ms: 4.65,
  shot: "hap",
  apHit: 0.25,
  ord: "qew",
  build: ["bayramlik", "semaver", "altin", "kolonya", "kombi", "nazar"],
  p: {
    n: "Reçete",
    ic: "tup",
    d: "Yetenek kullanınca sıradaki hapı reçeteli olur: daha sert vurur, çevredeki canı en az dostunu da iyileştirir.",
  },
  meter: "Reçete",
  meterOf: (me) => (me.dose ? 100 : 0),
  cast: (game, me) => {
    me.dose = 1;
  },
  hit(game, me) {
    if (!me.dose) {
      return 0;
    }
    me.dose = 0;
    const friend = [me, ...game.pals(me, 9)].sort((a, b) => a.hp / a.st.hp - b.hp / b.st.hp)[0];
    game.heal(me, friend, 14 + me.lvl * 4 + me.st.ap * 0.19);
    game.fx("sifa", friend.x, friend.z, 1);
    return 8 + me.lvl * 2.5 + me.st.ap * 0.15;
  },
  tick(game, me) {
    const exam = me.exam;
    if (!exam) {
      return;
    }
    const o = exam.target;
    if (o.dead || o.hp <= 0 || game.has(me, "stun") || game.t > exam.till) {
      me.exam = null;
      if (o.dead && me.aug.cihan_r) {
        me.cd.r = 0;
      }
      for (const buff of ["muayene", "root"]) {
        game.unmark(me, buff);
      }
      if (!o.dead && o.hp > 0) {
        for (const buff of ["perde", "stun"]) {
          game.unmark(o, buff);
        }
        game.say(me, "Geçmiş olsun, haftaya gel.");
        game.buff(o, "slow", 0.4, 1.5);
      }
      return;
    }
    // the patient stands behind the folding screen, right in front of the doctor
    o.x = me.x + Math.sin(me.yaw) * 1.15;
    o.z = me.z + Math.cos(me.yaw) * 1.15;
    o.yaw = me.yaw;
    o.path = [];
    o.wind = null;
    game.buff(o, "stun", 1, 0.2);
    game.buff(o, "perde", 1, 0.2);
    if (game.t >= exam.next) {
      exam.next += 0.25;
      exam.count++;
      game.hurt(me, o, exam.dmg, "dot");
      if (exam.count === 3) {
        game.say(o, ["Doktor bey?!", "Bu gerekli mi?!", "Soğukmuş elin!"][Math.floor(game.rnd() * 3)], 1);
      }
      if (exam.count === 7) {
        game.say(me, "Rahat bırak kendini.");
      }
    }
  },
  q: {
    n: "Şırınga",
    clip: "igne",
    i: "shot",
    ic: "igne",
    range: 9.5,
    cd: [6, 5.5, 5, 4.5],
    ind: { t: "line", len: 9.5, w: 0.55 },
    d: "Koca bir şırınga fırlatır. İçinden geçtiği dostlar iyileşir, çarptığı ilk düşman hasar yer ve kolu uyuşur.",
    say: "Hiç acımayacak!",
    ai: (view) =>
      view.pals.find((o) => o.hp < o.st.hp * 0.6 && Math.hypot(o.x - view.c.x, o.z - view.c.z) < 8.5) ||
      (view.f && view.d < 8.8 && !view.fleeing && view.f),
    sp: 19,
    farm: 1,
    go: (game, me, rank, x, z) => {
      // one patient gets one of the needles, however many there are
      const hit = new Set();
      for (const a of me.aug.cihan_q ? [0, -0.22, 0.22] : [0]) {
        game.shot(me, x, z, {
          a,
          hit,
          k: "igne",
          sp: 19,
          r: 0.6,
          range: 9.5,
          weak: 0.2,
          weakT: 2,
          dmg: perRank(rank, 80, 42) + me.st.ap * 0.62,
          pal: (o) => {
            game.heal(me, o, perRank(rank, 47, 25) + me.st.ap * 0.36);
            game.fx("sifa", o.x, o.z, 1.3);
          },
        });
      }
    },
  },
  w: {
    n: "Röntgen",
    clip: "roket",
    i: "cone",
    ic: "rontgen",
    range: 5.2,
    cd: [15, 14, 13, 12],
    ind: { t: "cone", len: 5.4, h: 0.5 },
    d: "Röntgen flaşını patlatır: önündekilerin iskeleti görünür, poz verir gibi donup kalırlar.",
    say: "Nefes al. Tut. Kıpırdama!",
    use: "near",
    go: (game, me, rank, x, z) => {
      const aim = Math.atan2(x - me.x, z - me.z);
      me.yaw = aim;
      game.later(0.14, () => {
        if (me.dead) {
          return;
        }
        game.fx("flas", me.x + Math.sin(aim) * 2.6, me.z + Math.cos(aim) * 2.6, 3);
        game.cone(
          me,
          me.x + Math.sin(aim),
          me.z + Math.cos(aim),
          5.4,
          me.aug.cihan_w ? 1 : 0.5,
          perRank(rank, 65, 36) + me.st.ap * 0.45,
          {
            stun: 1 + rank * 0.1,
            on: (o) => {
              game.buff(o, "rontgen", 1, 1 + rank * 0.1);
              if (o.kind === "c") {
                game.say(o, ["Peyniiir!", "Güzel çıktım mı?", "Tutuyorum…"][Math.floor(game.rnd() * 3)]);
              }
            },
          },
        );
      });
    },
  },
  e: {
    n: "Serum Hattı",
    clip: "heal",
    i: "heal",
    ic: "serum",
    range: 7,
    cd: [16, 15, 14, 13],
    ind: { t: "pick", len: 7, ally: 1 },
    d: "Bir dostuna serum bağlar. Hat durdukça ikisi de zırhlanır, dostu iyileşir ve hızlanır. Dokuz saniye sürer, fazla uzaklaşırsanız kopar. Yanında kimse yoksa serumu kendine takar.",
    say: "Kolunu uzat, ince damar bu.",
    ai: (view) =>
      view.near.length &&
      (view.pals
        .filter((o) => Math.hypot(o.x - view.c.x, o.z - view.c.z) < 6.5)
        .sort((a, b) => a.hp / a.st.hp - b.hp / b.st.hp)[0] ||
        (view.hp < 0.7 && view.c)),
    go: (game, me, rank, x, z) => {
      const o = game.ally(me, x, z, 7);
      const armor = 12 + rank * 7;
      const heal = perRank(rank, 6, 3.5) + me.st.ap * 0.045;
      if (o === me) {
        game.buff(me, "serum", armor * 0.7, 6);
        game.buff(me, "regen", heal * 1.6, 6);
        return;
      }
      game.link(me, o, {
        k: "serum",
        dur: me.aug.cihan_e ? 14 : 9,
        every: 0.5,
        reach: me.aug.cihan_e ? 14 : 9.5,
        pulse: () => {
          game.heal(me, o, heal);
          if (me.aug.cihan_e) {
            game.heal(me, me, heal);
          }
          game.buff(o, "haste", 0.12, 0.7);
          for (const c of [me, o]) {
            game.unmark(c, "serum");
            game.buff(c, "serum", armor, 0.8);
          }
        },
        snap: () => game.fx("koptu", (me.x + o.x) / 2, (me.z + o.z) / 2, 1),
      });
    },
  },
  r: {
    n: "Muayene",
    clip: "eldiven",
    i: "star",
    ic: "eldiven",
    range: 4.6,
    cd: [100, 85],
    ind: { t: "pick", len: 4.6 },
    d: "Eldiveni takar, tuttuğu rakibi paravanın arkasına alıp kontrol eder. İki buçuk saniye boyunca kimse bir yere gidemez, hastanın canı yavaş yavaş erir. Yetenek gücüyle büyür. Cihan sersemlerse muayene biter.",
    say: "Sıradaki! Şöyle geç bakalım.",
    ai: (view) => view.f && view.d < 4.4 && view.odds > -0.5 && !view.fleeing && view.f,
    go: (game, me, rank, x, z) => {
      const o = game.pick(me, x, z, 5, 1);
      if (!o || o.exam || o.eaten) {
        return false;
      }
      if (o.fx.guard && game.t > (o.guardAt || 0)) {
        o.guardAt = game.t + 30;
        game.fx("nazar", o.x, o.z, 1.6);
        return;
      }
      me.yaw = Math.atan2(o.x - me.x, o.z - me.z);
      me.path = [];
      game.buff(me, "muayene", 1, 3.2);
      game.buff(o, "stun", 1, 0.6);
      o.dash = null;
      game.later(0.4, () => {
        if (me.dead || o.dead || game.has(me, "stun")) {
          game.unmark(me, "muayene");
          return;
        }
        me.exam = {
          target: o,
          till: game.t + 2.5,
          next: game.t + 0.1,
          count: 0,
          dmg: ((perRank(rank, 215, 125) + me.st.ap * 1) / 10) * (me.aug.cihan_r ? 1.4 : 1),
        };
        if (me.aug.cihan_r) {
          game.shield(me, me, 120 + me.st.hp * 0.18, 3);
        }
      });
    },
  },
};
