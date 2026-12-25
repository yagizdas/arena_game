import assert from "node:assert/strict";
import test from "node:test";
import { createDraft } from "../src/net/draft.js";

const setup = (seats, size = 3, seed = 3) => {
  let state = seed;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  return createDraft({ size, people: () => seats, random, now: 0 });
};

test("karakter seçme: kilitlenen karakteri takım arkadaşı alamaz, rakip alabilir", () => {
  const seats = [
    { id: 0, team: 0, champ: "bora" },
    { id: 1, team: 0, champ: "emre" },
    { id: 2, team: 1, champ: "bora" },
  ];
  const draft = setup(seats);
  assert.ok(draft.lock(seats[0]));
  assert.ok(!draft.canPick(seats[1], "bora"));
  assert.ok(draft.canPick(seats[1], "ozan"));
  assert.ok(!draft.canPick(seats[1], "yokboyle"));
  assert.ok(!draft.canPick(seats[0], "ozan"));
  assert.ok(draft.lock(seats[2]));
});

test("karakter seçme: herkes kilitlenince kısa sayım, botlar takımda aynı karakteri almaz", () => {
  const seats = [{ id: 0, team: 0, champ: "kemal" }];
  const draft = setup(seats, 5);
  assert.equal(draft.step(100), false);
  assert.ok(draft.left(100) > 30);
  draft.lock(seats[0]);
  assert.equal(draft.step(1000), true);
  assert.ok(draft.left(1000) <= 4);
  assert.equal(draft.step(6000), "done");
  const bots = draft.bots();
  assert.equal(bots.length, 9);
  for (const team of [0, 1]) {
    const picks = bots.filter((bot) => bot.team === team).map((bot) => bot.champ);
    if (!team) picks.push("kemal");
    assert.ok(picks.every(Boolean));
    assert.equal(new Set(picks).size, 5);
  }
});

test("karakter seçme: süre bitince seçmeyen de girer, çakışan başka karakter alır", () => {
  const seats = [
    { id: 0, team: 0, champ: "kaan" },
    { id: 1, team: 0, champ: "kaan" },
  ];
  const draft = setup(seats, 2);
  draft.lock(seats[0]);
  assert.equal(draft.step(41_000), "done");
  assert.notEqual(seats[1].champ, "kaan");
});

test("karakter seçme: biri çıkınca yerine bot gelir", () => {
  const seats = [
    { id: 0, team: 0, champ: "kaan" },
    { id: 1, team: 1, champ: "emre" },
  ];
  const draft = setup(seats, 1);
  assert.equal(draft.bots().length, 0);
  seats.pop();
  draft.balance(50);
  assert.deepEqual(
    draft.bots().map((bot) => bot.team),
    [1],
  );
});
