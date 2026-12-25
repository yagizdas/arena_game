import assert from "node:assert/strict";
import test from "node:test";
import { AUGMENTS, AUGMENT_LEVELS, AUGMENT_SLOTS, suits } from "../src/data/augments/index.js";
import { CHAMPIONS } from "../src/data/champions/index.js";
import { createGame } from "../src/engine/game.js";
import { cleanCommand, isValidSnapshot } from "../src/net/validate.js";
import { ICONS } from "../src/ui/icons.js";
import { cast, run, startMatch } from "./helpers.mjs";

const ids = Object.keys(CHAMPIONS);
const all = Object.values(AUGMENTS);
const people = (size) =>
  Array.from({ length: size * 2 }, (_, i) => ({ champ: ids[i], team: i % 2, name: `P${i}` }));

/** Gives an augment without the choice. */
const give = (game, slot, id) => {
  const champ = game.champs[slot];
  champ.augs.push(id);
  champ.aug[id] = 1;
  AUGMENTS[id].pick?.(game, champ);
  game.tick();
};

test("140 augment var: 100 genel, her karakterin her yeteneğine bir tane", () => {
  assert.equal(all.length, 140);
  assert.equal(all.filter((a) => !a.c).length, 100);
  for (const champ of ids) {
    assert.deepEqual(
      all
        .filter((a) => a.c === champ)
        .map((a) => a.k)
        .sort(),
      ["e", "q", "r", "w"],
    );
  }
  for (const augment of all) {
    assert.ok(augment.n && augment.d && ICONS[augment.ic], augment.id);
    assert.ok([0, 1, 2].includes(augment.t), augment.id);
  }
  assert.equal(new Set(all.map((a) => a.n)).size, 140);
});

test("bir turda herkese aynı sınıftan üç farklı kart gelir", () => {
  for (let seed = 1; seed < 60; seed++) {
    const game = createGame(people(5), { seed });
    for (const champ of game.champs) {
      const { cards } = champ.offer;
      assert.equal(new Set(cards).size, 3);
      for (const id of cards) {
        assert.equal(AUGMENTS[id].t, game.tiers[0]);
        assert.ok(suits(AUGMENTS[id], champ.champ), `${champ.champ}: ${id}`);
      }
    }
  }
});

test("turların sınıfı maçtan maça değişir, maç içinde değişmez", () => {
  const seen = new Set();
  for (let seed = 1; seed < 80; seed++) {
    const game = createGame(people(1), { seed: seed * 7 });
    const before = game.tiers.join();
    assert.equal(game.tiers.length, AUGMENT_LEVELS.length);
    run(game, 1);
    assert.equal(game.tiers.join(), before);
    seen.add(before);
  }
  assert.ok(seen.size > 25);
});

test("augment üssünde seçilir, sahada seçilmez, ölünce yine seçilir", () => {
  const game = createGame(people(1), { seed: 3 });
  const [me] = game.champs;
  me.x = 0;
  game.cmd(0, { c: "aug", i: 0 });
  assert.equal(me.took.length, 0);
  me.dead = true;
  me.respawn = 9;
  game.cmd(0, { c: "aug", i: 0 });
  assert.equal(me.took.length, 1);
  assert.equal(me.offer, null);
});

test("her kart bir kere değişir", () => {
  const game = createGame(people(1), { seed: 4 });
  const [me] = game.champs;
  const first = me.offer.cards[1];
  game.cmd(0, { c: "roll", i: 1 });
  const second = me.offer.cards[1];
  assert.notEqual(second, first);
  game.cmd(0, { c: "roll", i: 1 });
  assert.equal(me.offer.cards[1], second);
});

test("iki tane veren augment yerine iki augment bırakır, sonra bir daha gelmez", () => {
  const game = createGame(people(1), { seed: 5 });
  const [me] = game.champs;
  me.offer.cards[0] = "ikidumb";
  game.cmd(0, { c: "aug", i: 0 });
  assert.equal(me.augs.length, 2);
  assert.ok(me.augs.every((id) => AUGMENTS[id].t === 0 && id !== "ikidumb"));
});

test("botlar maç boyunca dört tur seçer, beş yer aşılmaz", () => {
  let most = 0;
  for (const seed of [21, 22, 23]) {
    const game = createGame(
      people(3).map((player) => ({ ...player, bot: true })),
      { seed, skill: 2 },
    );
    for (let i = 0; i < 30 * 60 * 12 && game.over < 0; i++) {
      game.tick();
    }
    for (const champ of game.champs) {
      assert.ok(champ.augs.length <= AUGMENT_SLOTS);
      assert.equal(new Set(champ.augs).size, champ.augs.length);
      most = Math.max(most, champ.augs.length);
    }
  }
  assert.ok(most >= 4);
});

test("seçim ağdan geçer, uydurma komut geçmez", () => {
  assert.deepEqual(cleanCommand({ c: "aug", i: 2, x: 5 }), { c: "aug", i: 2 });
  assert.equal(cleanCommand({ c: "aug", i: 3 }), null);
  assert.equal(cleanCommand({ c: "roll", i: "1" }), null);
  assert.equal(cleanCommand({ c: "recall" }), null);
  const game = createGame(people(1), { seed: 8 });
  assert.ok(isValidSnapshot(JSON.parse(JSON.stringify(game.snap())), 2));
});

test("augmentler söylediklerini yapar", () => {
  const game = startMatch(["baris", "kemal"], ["ozan", "mehmet"]);
  const [baris, kemal] = game.champs;
  const cooldown = () => {
    cast(game, 0, "e", 1, 0);
    return baris.cd.e;
  };
  const before = cooldown();
  run(game, 1);
  give(game, 0, "baris_e");
  assert.ok(cooldown() < before * 0.75);

  const hp = kemal.st.hp;
  give(game, 1, "dev");
  assert.ok(kemal.st.hp > hp * 1.25);

  give(game, 1, "kedi");
  game.hurt(game.champs[2], kemal, 1e6, "atk");
  assert.ok(!kemal.dead && kemal.hp > 0);
  kemal.buffs = [];
  game.hurt(game.champs[2], kemal, 1e6, "atk");
  assert.ok(kemal.dead);
});

test("Q Q Q Q dördüncü kez basılır, yoksa basılmaz", () => {
  for (const [more, wanted] of [
    [false, 3],
    [true, 4],
  ]) {
    const game = startMatch(["baris"], ["ozan"]);
    game.champs[1].x = 30;
    if (more) {
      give(game, 0, "baris_q");
    }
    game.champs[0].cd.q = 0;
    let presses = 0;
    for (let i = 0; i < 6; i++) {
      const before = game.champs[0].cseq || 0;
      game.cmd(0, { c: "cast", k: "q", x: -20, z: 0 });
      presses += (game.champs[0].cseq || 0) > before;
      run(game, 0.8);
    }
    assert.equal(presses, wanted);
  }
});
