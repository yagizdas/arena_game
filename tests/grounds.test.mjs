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

test("dükkân üsten çıkınca kapanır, ölünce açılır", () => {
  const game = startMatch(["baris"], ["ozan"]);
  const [me] = game.champs;
  me.x = -44;
  me.left = false;
  run(game, 0.1);
  game.cmd(0, { c: "buy", id: "simit" });
  assert.ok(me.items.includes("simit:1"));
  me.x = -20;
  run(game, 0.1);
  me.x = -44;
  run(game, 0.1);
  game.cmd(0, { c: "buy", id: "simit" });
  assert.ok(me.items.includes("simit:1"));
  game.hurt(game.champs[1], me, 1e6, "atk");
  assert.ok(me.dead);
  game.cmd(0, { c: "buy", id: "simit" });
  assert.ok(me.items.includes("simit:2"));
});

test("çalıdaki karakterin yanındaki ajanlar da görünmez", () => {
  const game = startMatch(["kemal"], ["ozan"]);
  const [kemal, ozan] = game.champs;
  ozan.x = 6;
  ozan.z = 0;
  [kemal.x, kemal.z] = [0, 5.2];
  kemal.path = [];
  kemal.seenTill = 0;
  const agent = game.summon(kemal, { look: "ajan", hp: 100, ad: 1, as: 1, ms: 5, range: 1, x: 0.5, z: 5 });
  game.tick();
  assert.ok(kemal.hidden);
  assert.ok(agent.hidden);
});

test("koridordaki çay can doldurur, sonra yeniden gelir", () => {
  const game = startMatch(["ozan"], ["emre"]);
  const [me, foe] = game.champs;
  foe.x = 40;
  game.t = 45;
  game.tick();
  const tea = () => game.zones.filter((zone) => zone.k === "askida").length;
  assert.equal(tea(), 4);
  me.hp = me.st.hp * 0.3;
  [me.x, me.z] = [-9, -3.4];
  const before = me.hp;
  game.tick();
  assert.ok(me.hp > before * 1.4);
  assert.equal(tea(), 3);
  me.x = -30;
  run(game, 46);
  assert.equal(tea(), 4);
});
