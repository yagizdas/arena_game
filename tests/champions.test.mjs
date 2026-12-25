import assert from "node:assert/strict";
import test from "node:test";
import { CHAMPIONS } from "../src/data/champions/index.js";
import { ICONS } from "../src/ui/icons.js";
import { cast, run, startMatch } from "./helpers.mjs";

test("Barış: üçüncü Q havaya kaldırır, R eşyayı yükseltir", () => {
  const game = startMatch(["baris"], ["mehmet"]);
  const [baris, target] = game.champs;
  baris.x = -2;
  target.x = 1.5;
  baris.z = target.z = 0;
  run(game, 0.1);
  let popped = 0;
  for (let hit = 1; hit <= 3; hit++) {
    game.cmd(0, { c: "cast", k: "q", x: target.x, z: target.z });
    for (let i = 0; i < 24; i++) {
      game.tick();
      if (target.pop) popped = hit;
    }
  }
  assert.equal(popped, 3);
  assert.ok(!baris.again.q);

  baris.items = ["doner", null, null, null, null, null];
  cast(game, 0, "r");
  run(game, 0.1);
  assert.equal(baris.formn, 1);
  assert.equal(baris.up, "doner");
  run(game, 12.5);
  assert.ok(!baris.formn);
});

test("Berkay: öfke dolmadan R açılmaz, bar bitince kapanır", () => {
  const game = startMatch(["berkay"], ["ozan"]);
  const [berkay, target] = game.champs;
  target.x = 40;
  berkay.rage = 0;
  cast(game, 0, "r");
  run(game, 0.1);
  assert.ok(!berkay.formn);
  berkay.rage = 100;
  cast(game, 0, "r");
  run(game, 1);
  assert.equal(berkay.formn, 1);
  run(game, 20);
  assert.ok(!berkay.formn);
});

test("Bora: çok ısınınca yetenekleri kilitlenir, sonra soğur", () => {
  const game = startMatch(["bora"], ["ozan"]);
  const bora = game.champs[0];
  bora.heat = 100;
  bora.heatAt = game.t;
  run(game, 0.1);
  assert.ok(game.has(bora, "silence"));
  run(game, 4.5);
  assert.ok(!game.has(bora, "kafa"));
});

test("Bora: Q ısırır, can çalar ve adını uzatarak bağırır", () => {
  const game = startMatch(["bora"], ["kaan"]);
  const [bora, target] = game.champs;
  Object.assign(target, { x: bora.x + 1.5, z: bora.z });
  bora.hp = 300;
  target.hp = target.st.hp;
  cast(game, 0, "q", target.x, target.z);
  const shout = game.ev.find((event) => event[0] === "isim");
  run(game, 0.3);
  assert.match(shout[3], /^KA{6,}N!$/);
  assert.ok(bora.hp > 380);
  assert.ok(target.hp < target.st.hp);
});

test("Bora: keleşle tarayarak hızlanır, tekrar basınca şarjörü boşaltır", () => {
  const game = startMatch(["bora"], ["ozan"]);
  const [bora, target] = game.champs;
  Object.assign(bora, { x: -12, z: 0 });
  Object.assign(target, { x: 4, z: 0 });
  cast(game, 0, "w", 4, 0);
  run(game, 0.5);
  const early = bora.x;
  run(game, 0.5);
  const middle = bora.x;
  run(game, 0.5);
  assert.ok(bora.x - middle > middle - early);
  assert.ok(game.shots.filter((shot) => shot.k === "mermi").length > 2);
  game.cmd(0, { c: "cast", k: "w", x: target.x, z: target.z });
  assert.ok(!bora.charge);
  run(game, 1);
  assert.ok(target.hp < target.st.hp);
});

test("Barış: Q’lar arasında bekleme var, erken basılan sıraya girer", () => {
  const game = startMatch(["baris"], ["mehmet"]);
  const [baris, target] = game.champs;
  Object.assign(target, { x: 20 });
  cast(game, 0, "q", 5, 0);
  run(game, 0.3);
  const before = baris.x;
  game.cmd(0, { c: "cast", k: "q", x: 15, z: 0 });
  run(game, 0.2);
  assert.ok(Math.abs(baris.x - before) < 0.4);
  run(game, 0.6);
  assert.ok(baris.x - before > 1.5);
});

test("Bora: ulti rakipleri mağara adamı yapar, birbirlerini döverler", () => {
  const game = startMatch(["bora"], ["ozan", "emre", "cihan"]);
  const [bora, ...enemies] = game.champs;
  Object.assign(bora, { x: -30, z: 0 });
  enemies.forEach((champ, i) => Object.assign(champ, { x: 4 + i * 4, z: 0 }));
  cast(game, 0, "r");
  run(game, 0.1);
  assert.ok(enemies.every((champ) => game.has(champ, "magara")));
  run(game, 3.6);
  assert.ok(enemies.filter((champ) => champ.hp < champ.st.hp - 40).length >= 2);
  assert.ok(bora.toChamps > 200);
  run(game, 1);
  assert.ok(enemies.every((champ) => !game.has(champ, "magara")));
  const { hp } = enemies[1];
  run(game, 1.5);
  assert.ok(enemies[1].hp >= hp);
});

test("Bora: yalnız kalan mağara adamı kendi kafasına vurur", () => {
  const game = startMatch(["bora"], ["ozan"]);
  const [bora, ozan] = game.champs;
  bora.x = -40;
  Object.assign(ozan, { x: 20, z: 0, hp: ozan.st.hp });
  cast(game, 0, "r");
  run(game, 3);
  assert.ok(ozan.hp < ozan.st.hp && !ozan.dead);
});

test("Cihan: şırınga dostu iyileştirir, düşmanı vurur", () => {
  const game = startMatch(["cihan", "baris"], ["bora"]);
  const [cihan, friend, enemy] = game.champs;
  Object.assign(cihan, { x: -4, z: 0 });
  Object.assign(friend, { x: -2, z: 0, hp: 300 });
  Object.assign(enemy, { x: 2, z: 0 });
  cast(game, 0, "q", 2, 0);
  run(game, 0.5);
  assert.ok(friend.hp > 380);
  assert.ok(enemy.hp < enemy.st.hp);
});

test("Cihan: serum hattı uzaklaşınca kopar", () => {
  const game = startMatch(["cihan", "baris"], ["bora"]);
  const [cihan, friend] = game.champs;
  game.champs[2].x = 40;
  Object.assign(friend, { x: cihan.x + 2, z: cihan.z });
  const armor = friend.st.ar;
  cast(game, 0, "e", friend.x, friend.z);
  run(game, 1);
  assert.ok(friend.st.ar > armor + 20);
  friend.x += 14;
  run(game, 1.5);
  assert.equal(friend.st.ar, armor);
});

test("Cihan: muayene hastayı tutar, canını yavaş yavaş eritir", () => {
  const game = startMatch(["cihan"], ["ozan"]);
  const [cihan, patient] = game.champs;
  Object.assign(patient, { x: cihan.x + 2, z: cihan.z, hp: 1500 });
  cast(game, 0, "r", patient.x, patient.z);
  run(game, 1);
  assert.ok(cihan.exam);
  const early = patient.hp;
  run(game, 1);
  assert.ok(patient.hp < early && patient.hp > 0);
  run(game, 1.2);
  assert.ok(!cihan.exam && !game.has(patient, "stun"));
});

test("Emre: kalp iyileştirir, çarpı vurur, daire sersemletir", () => {
  const game = startMatch(["emre"], ["kaan"]);
  const [emre, target] = game.champs;
  const draw = (shape, x) => {
    Object.assign(target, { x: 3, z: 0, buffs: [], hp: target.st.hp });
    Object.assign(emre, { x: -1, z: 0, hp: 300 });
    cast(game, 0, "q", x, 0, shape);
    run(game, 0.75);
  };
  draw(1, 3);
  assert.ok(target.hp < target.st.hp);
  run(game, 3);
  draw(2, 3);
  assert.ok(game.has(target, "stun"));
  run(game, 3);
  draw(0, -1);
  assert.ok(emre.hp > 330);
});

test("Emre: çizdiği tablo canlanır ve ölebilir", () => {
  const game = startMatch(["emre"], ["kaan"]);
  const [emre, enemy] = game.champs;
  cast(game, 0, "r");
  run(game, 1);
  assert.ok(emre.art);
  game.cmd(0, { c: "art", d: "a1b2c3;d4e5" });
  run(game, 0.1);
  const [painting] = game.mine(emre, "tablo");
  assert.ok(painting);
  game.hurt(enemy, painting, 1e5, "atk");
  run(game, 0.1);
  assert.equal(game.mine(emre, "tablo").length, 0);
});

test("Kemal: zamanla ajan biriktirir, R ile sürü çıkarır", () => {
  const game = startMatch(["kemal"], ["kaan"]);
  const [kemal, enemy] = game.champs;
  enemy.x = 30;
  kemal.x = -30;
  run(game, 45);
  assert.equal(game.mine(kemal, "ajan").length, 4);
  cast(game, 0, "r");
  run(game, 0.1);
  assert.equal(game.mine(kemal, "ajan").length, 7);
});

test("Mehmet: ekskavatör yaklaşık 10 saniye sürer", () => {
  const game = startMatch(["mehmet"], ["ozan"]);
  const [mehmet, enemy] = game.champs;
  enemy.x = 30;
  cast(game, 0, "r");
  run(game, 9);
  assert.equal(mehmet.formn, 1);
  run(game, 1.5);
  assert.ok(!mehmet.formn);
});

test("Ozan: R ile yutar, geri tükürür", () => {
  const game = startMatch(["ozan"], ["kaan"]);
  const [ozan, target] = game.champs;
  cast(game, 0, "r");
  run(game, 0.6);
  Object.assign(target, { hp: target.st.hp, x: ozan.x + 1, z: ozan.z });
  game.cmd(0, { c: "cast", k: "r", x: target.x, z: target.z });
  run(game, 0.4);
  assert.ok(target.eaten);
  run(game, 1.6);
  assert.ok(!target.eaten && !target.dead);
});

test("Ozan: içine çeker, sonra geğirip savurur", () => {
  const game = startMatch(["ozan"], ["kaan"]);
  const [ozan, target] = game.champs;
  Object.assign(ozan, { x: -4, z: 0 });
  Object.assign(target, { x: 1, z: 0 });
  cast(game, 0, "q", 1, 0);
  run(game, 0.8);
  assert.ok(target.x - ozan.x < 2.2);
  game.cmd(0, { c: "cast", k: "q", x: target.x, z: 0 });
  run(game, 0.5);
  assert.ok(target.x - ozan.x > 2.4);
  assert.ok(game.has(target, "weak"));
});

test("Berkay: düz yolda hızlanır, Tam Gaz'da çarpınca sersemletir", () => {
  const game = startMatch(["berkay"], ["ozan"]);
  const [berkay, target] = game.champs;
  target.x = 40;
  Object.assign(berkay, { x: -20, z: 0, yaw: Math.PI / 2 });
  game.cmd(0, { c: "move", x: 0, z: 0 });
  run(game, 0.3);
  const slow = berkay.speed;
  run(game, 1.5);
  assert.ok(berkay.speed > slow + 1);

  Object.assign(berkay, { x: -12, z: 0 });
  Object.assign(target, { x: 0, z: 0, path: [] });
  target.hp = target.st.hp;
  cast(game, 0, "q", 0, 0);
  let stunned = false;
  for (let i = 0; i < 90; i++) {
    game.tick();
    stunned ||= game.has(target, "stun");
  }
  assert.ok(stunned && !berkay.rush);
});

test("Berkay: Tam Gaz sırasında el freni drift ve turbo verir", () => {
  const game = startMatch(["berkay"], ["ozan"]);
  const [berkay, target] = game.champs;
  target.x = 40;
  Object.assign(berkay, { x: -12, z: 0 });
  cast(game, 0, "q", 10, 0);
  run(game, 1.6);
  cast(game, 0, "e", berkay.x, 6);
  run(game, 0.2);
  assert.ok(berkay.rush.drift);
  assert.ok(game.zones.some((zone) => zone.k === "patinaj"));
  run(game, 0.4);
  assert.ok(berkay.rush.turbo > 0);
});

test("Emre: W çizgisi değeni yakar, E gölü yavaşlatır", () => {
  const game = startMatch(["emre"], ["ozan"]);
  const [emre, target] = game.champs;
  Object.assign(emre, { x: -4, z: 0 });
  Object.assign(target, { x: 1, z: 0 });
  cast(game, 0, "w", 1, 0);
  run(game, 0.6);
  assert.ok(target.hp < target.st.hp);
  cast(game, 0, "e", 1, 0);
  run(game, 0.6);
  assert.ok(game.has(target, "slow"));
});

test("Mehmet: inşaat demiri menzil ve hasar verir", () => {
  const game = startMatch(["mehmet"], ["ozan"]);
  const [mehmet, target] = game.champs;
  const range = mehmet.st.range;
  Object.assign(target, { x: mehmet.x + 1.5, z: mehmet.z });
  cast(game, 0, "w", target.x, target.z);
  run(game, 0.4);
  assert.ok(mehmet.st.range > range);
  assert.ok(target.hp < target.st.hp);
});

test("Kaan: /cheats hız, can çalma ve kalkan açar", () => {
  const game = startMatch(["kaan"], ["ozan"]);
  const kaan = game.champs[0];
  game.champs[1].x = 30;
  cast(game, 0, "r");
  run(game, 1.2);
  assert.ok(kaan.st.ls > 0.2);
  assert.ok(game.has(kaan, "haste") && game.has(kaan, "shield"));
});

test("Kemal: R ile sürüyle birlikte hedefin üstüne atlar, devirirse bir daha atlar", () => {
  const game = startMatch(["kemal"], ["kaan", "emre"]);
  const [kemal, prey, next] = game.champs;
  Object.assign(kemal, { x: -8, z: 0 });
  Object.assign(prey, { x: -1, z: 0 });
  Object.assign(next, { x: 6, z: 0 });
  cast(game, 0, "r", prey.x, prey.z);
  run(game, 0.9);
  assert.ok(Math.hypot(kemal.x - prey.x, kemal.z - prey.z) < 3);
  assert.ok(prey.hp < prey.st.hp - 150);
  game.hurt(kemal, prey, 1e5, "atk");
  run(game, 0.5);
  assert.ok(kemal.again.r);
  next.x = kemal.x + 7;
  const { x } = kemal;
  game.cmd(0, { c: "cast", k: "r", x: next.x, z: next.z });
  run(game, 0.8);
  assert.ok(kemal.x - x > 3);
});

test("her karakterin pasifi var ve bir işe yarar", () => {
  for (const [id, champ] of Object.entries(CHAMPIONS)) {
    assert.ok(champ.p?.n && champ.p.d && ICONS[champ.p.ic], id);
  }
  const game = startMatch(["mehmet", "ozan", "cihan"], ["emre", "ikiz"]);
  const [mehmet, ozan, cihan, target, ikiz] = game.champs;
  const armor = mehmet.st.ar;
  cast(game, 0, "w", 5, 0);
  run(game, 0.1);
  assert.ok(mehmet.st.ar > armor + 8);
  const { hp } = ozan.st;
  game.hurt(ozan, target, 50, "abi");
  run(game, 0.1);
  assert.equal(Math.round(ozan.st.hp - hp), 5);
  cast(game, 2, "w", 5, 0);
  assert.equal(cihan.dose, 1);
  cast(game, 4, "e", ikiz.x, ikiz.z);
  assert.equal(ikiz.twin, 1);
});

test("Emre: üçüncü kat boya patlar", () => {
  const game = startMatch(["emre"], ["ozan"]);
  const [emre, target] = game.champs;
  const taken = () => {
    const before = target.hp;
    game.hurt(emre, target, 40, "abi");
    const lost = before - target.hp;
    run(game, 1);
    return lost;
  };
  const [first, , third] = [taken(), taken(), taken()];
  assert.ok(third > first + 30);
});
