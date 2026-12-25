import assert from "node:assert/strict";
import test from "node:test";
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
    for (let i = 0; i < 16; i++) {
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
  for (let i = 0; i < 5; i++) {
    cast(game, 0, "q", 2, 0);
    run(game, 0.15);
  }
  assert.ok(game.has(bora, "silence"));
  run(game, 4.5);
  assert.ok(!game.has(bora, "kafa"));
});

test("Bora: ulti herkesi 5 saniye mağara adamı yapar", () => {
  const game = startMatch(["bora"], ["ozan", "emre", "cihan"]);
  const enemies = game.champs.slice(1);
  cast(game, 0, "r");
  run(game, 0.1);
  assert.ok(enemies.every((champ) => game.has(champ, "magara")));
  run(game, 5.2);
  assert.ok(enemies.every((champ) => !game.has(champ, "magara")));
});

test("Cihan: R ölen arkadaşını diriltir", () => {
  const game = startMatch(["cihan", "baris"], ["bora"]);
  const [, friend, enemy] = game.champs;
  game.hurt(enemy, friend, 1e6, "abi");
  run(game, 0.2);
  assert.ok(friend.dead);
  cast(game, 0, "r");
  run(game, 0.2);
  assert.ok(!friend.dead);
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
  assert.equal(game.mine(kemal, "ajan").length, 5);
  cast(game, 0, "r");
  run(game, 0.1);
  assert.equal(game.mine(kemal, "ajan").length, 8);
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
