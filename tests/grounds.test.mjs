import assert from "node:assert/strict";
import test from "node:test";
import { ARENA } from "../src/data/arena.js";
import { BOSSES } from "../src/data/bosses.js";
import { shoutName } from "../src/data/names.js";
import { cast, run, startMatch } from "./helpers.mjs";

test("çalı saklar, rakip aynı çalıya girince ya da vurunca görünür", () => {
  const game = startMatch(["emre"], ["ozan"]);
  const [emre, ozan] = game.champs;
  const [x, z] = ARENA.BUSHES[0];
  Object.assign(emre, { x, z, order: { t: "hold" } });
  Object.assign(ozan, { x: x + 9, z: 0 });
  run(game, 0.1);
  assert.ok(emre.hidden);
  assert.ok(game.snap().e.find((row) => row[0] === emre.id)[14] & 1);
  Object.assign(ozan, { x: x + 0.8, z });
  run(game, 0.1);
  assert.ok(!emre.hidden);
  Object.assign(ozan, { x: x + 6, z: 1 });
  run(game, 0.1);
  assert.ok(emre.hidden);
  cast(game, 0, "w", ozan.x, ozan.z);
  run(game, 0.5);
  assert.ok(!emre.hidden);
});

test("bekçi rakibin üssüne gireni hemen devirir, kendi takımına dokunmaz", () => {
  const game = startMatch(["ozan"], ["mehmet"]);
  const [ozan, mehmet] = game.champs;
  Object.assign(ozan, { x: 45, z: 0 });
  Object.assign(mehmet, { x: 44, z: 3 });
  run(game, 2.6);
  assert.ok(ozan.dead);
  assert.ok(!mehmet.dead);
});

test("skor tablosu için hasar sayılır", () => {
  const game = startMatch(["baris"], ["ozan"]);
  const [baris, ozan] = game.champs;
  game.hurt(baris, ozan, 200, "abi");
  assert.ok(baris.toChamps > 100);
  assert.equal(Math.round(ozan.taken), Math.round(baris.toChamps));
});

test("isimler son ünlüden uzar", () => {
  assert.equal(shoutName("Kaan"), "KAAAAAAN!");
  assert.equal(shoutName("Emre"), "EMREEEEE!");
  assert.equal(shoutName("İkiz"), "İKİİİİİZ!");
});

test("her bossun kendi saldırısı var ve can yakar", () => {
  for (const [tier, boss] of BOSSES.entries()) {
    if (!boss) {
      continue;
    }
    const game = startMatch(["mehmet"], ["ozan"]);
    const [mehmet] = game.champs;
    game.baronAt = game.t;
    run(game, 0.1);
    const monster = game.ents.find((unit) => unit.kind === "b");
    Object.assign(monster, { tier, buff: boss.k, tgt: mehmet, slam: 0.05 });
    Object.assign(monster.st, { ad: 0 });
    Object.assign(mehmet, { x: ARENA.PIT[0] + 1, z: ARENA.PIT[1] + 1.5, order: { t: "hold" }, path: [] });
    const { hp } = mehmet;
    run(game, 2.2);
    assert.ok(monster.cseq > 0, boss.k);
    assert.ok(mehmet.hp < hp - 60, `${boss.k}: ${hp - mehmet.hp}`);
  }
});
