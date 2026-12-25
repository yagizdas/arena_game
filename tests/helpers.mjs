import { createGame } from "../src/engine/game.js";

const roster = (blue, red) => [
  ...blue.map((champ) => ({ champ, team: 0, name: champ })),
  ...red.map((champ) => ({ champ, team: 1, name: champ })),
];

/** A match with everyone at level 11, every skill learned, no lane minions. */
export const startMatch = (blue, red) => {
  const game = createGame(roster(blue, red), { skill: 1, seed: 5 });
  for (const champ of game.champs) {
    Object.assign(champ, { lvl: 11, rank: { q: 4, w: 4, e: 4, r: 2 }, pts: 0, gold: 1e4 });
    champ.x = champ.team ? 2 : -1;
    champ.z = champ.slot % 5;
  }
  for (let i = 0; i < 4; i++) game.tick();
  for (const champ of game.champs) champ.hp = champ.st.hp;
  game.next = 1e9;
  return game;
};

export const run = (game, seconds) => {
  for (let i = 0; i < seconds * 30; i++) game.tick();
};

export const cast = (game, slot, key, x = 0, z = 0, s = undefined) => {
  game.champs[slot].cd[key] = 0;
  game.cmd(slot, { c: "cast", k: key, x, z, s });
};
