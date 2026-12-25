import assert from "node:assert/strict";
import test from "node:test";
import { BOSSES } from "../src/data/bosses.js";
import { CHAMPIONS } from "../src/data/champions/index.js";
import { ITEMS } from "../src/data/items.js";
import { createGame } from "../src/engine/game.js";
import { decodeSnapshot, encodeSnapshot } from "../src/net/snapshot.js";
import { isValidSnapshot } from "../src/net/validate.js";

const ids = Object.keys(CHAMPIONS);
const bots = (size, shift = 0) =>
  Array.from({ length: size * 2 }, (_, i) => ({
    champ: ids[(i + shift) % ids.length],
    team: i < size ? 0 : 1,
    name: `Bot ${i}`,
    bot: true,
  }));

test("her karakterin dört yeteneği ve geçerli bir dizilişi var", () => {
  for (const [id, champ] of Object.entries(CHAMPIONS)) {
    for (const key of ["q", "w", "e", "r"]) {
      assert.equal(typeof champ[key].go, "function", `${id}.${key}`);
      assert.ok(champ[key].cd.length > 0, `${id}.${key}.cd`);
    }
    for (const item of champ.build) assert.ok(ITEMS[item], `${id}: ${item}`);
  }
});

test("eşya tarifleri var olan eşyalardan oluşuyor", () => {
  for (const [id, item] of Object.entries(ITEMS)) {
    for (const part of item.from || []) assert.ok(ITEMS[part], `${id}: ${part}`);
  }
});

test("botlar 5v5 maçı bitirebiliyor", () => {
  const game = createGame(bots(5), { skill: 2, seed: 11 });
  for (let i = 0; i < 30 * 60 * 40 && game.over < 0; i++) game.tick();
  assert.ok(game.over === 0 || game.over === 1);
});

test("aynı tohum aynı maçı verir", () => {
  const play = () => {
    const game = createGame(bots(3, 2), { skill: 1, seed: 42 });
    for (let i = 0; i < 30 * 240; i++) game.tick();
    return JSON.stringify(game.snap());
  };
  assert.equal(play(), play());
});

test("aynı anda üç farklı boss çıkar, beşi de denk gelir", () => {
  const seen = new Set();
  for (let seed = 1; seed < 120; seed++) {
    const game = createGame(bots(1), { skill: 1, seed: seed * 977 });
    Object.assign(game, { next: 1e9, t: 54.9, baronAt: 55 });
    for (let i = 0; i < 12; i++) game.tick();
    const tiers = game.ents.filter((unit) => unit.kind === "j" || unit.kind === "b").map((unit) => unit.tier);
    assert.equal(new Set(tiers).size, 3);
    for (const tier of tiers) seen.add(tier);
  }
  assert.equal(seen.size, BOSSES.length - 1);
});

test("ağdan giden fark paketi tam görüntüyü geri kurar", () => {
  const game = createGame(bots(3), { skill: 1, seed: 7 });
  let sent = null;
  let received = null;
  for (let i = 0; i < 30 * 200; i++) {
    game.tick();
    if (i % 2) continue;
    const snapshot = structuredClone(game.snap());
    const [message, next] = encodeSnapshot(sent, snapshot);
    sent = next;
    received = decodeSnapshot(received, JSON.parse(JSON.stringify(message)));
    assert.ok(isValidSnapshot(received, 6));
    const byId = (list) => new Map(list.map((row) => [row[0], row]));
    assert.deepEqual(byId(received.e), byId(JSON.parse(JSON.stringify(snapshot.e))));
  }
});
