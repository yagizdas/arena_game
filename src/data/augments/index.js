import { CHAMPIONS } from "../champions/index.js";
import { MAX_LEVEL } from "../rules.js";
import { CHAMPION_AUGMENTS } from "./champions.js";
import { DUMB } from "./dumb.js";
import { NORMAL } from "./normal.js";
import { SMART } from "./smart.js";

export const TIERS = ["Dumb Ass", "Normal Ass", "Smart Ass"];
/** A new choice at these levels. The tier of each one is drawn once per match, for everybody. */
export const AUGMENT_LEVELS = [1, 5, 11, MAX_LEVEL];
export const AUGMENT_SLOTS = 5;

const withTier = (group, t) => Object.fromEntries(Object.entries(group).map(([id, a]) => [id, { ...a, t }]));

/**
 * Every augment by id. Fields:
 * n, d, ic      name, description, icon
 * t             tier: 0 Dumb Ass, 1 Normal Ass, 2 Smart Ass
 * c, k          only for this champion, about this skill
 * fit           who it suits: ad, ap, atk, abi, tank, heal, ranged
 * st, pct, fx   flat stats, stat shares, item effects
 * mod           rules it bends, see `mod` in engine/champions.js
 * gives         replaced by random augments of these tiers, -1 is any tier
 * look          "iri", "dev" or "mini": changes the size of the champion
 * hooks         stats, out, in, hit, dealt, taken, cast, dash, slain, assist, palDied, died, save, tick, pick
 */
export const AUGMENTS = {
  ...withTier(DUMB, 0),
  ...withTier(NORMAL, 1),
  ...withTier(SMART, 2),
  ...CHAMPION_AUGMENTS,
};

for (const [id, augment] of Object.entries(AUGMENTS)) {
  augment.id = id;
  if (augment.c) {
    augment.ic = CHAMPIONS[augment.c][augment.k].ic;
  }
}

/** Augments travel over the network as their place in this list. */
export const AUGMENT_IDS = Object.keys(AUGMENTS);
export const augmentAt = (index) => AUGMENTS[AUGMENT_IDS[index]];

/** What each champion is good at. Decides what bots take, and hides what would do nothing. */
export const TAGS = {
  baris: ["ad", "abi", "atk"],
  berkay: ["ap", "abi", "tank"],
  bora: ["tank", "ap", "heal", "atk"],
  cihan: ["ap", "abi", "heal", "ranged"],
  emre: ["ap", "abi", "heal", "ranged"],
  kaan: ["ad", "atk", "heal", "ranged"],
  kemal: ["ad", "atk", "abi"],
  mehmet: ["tank", "atk", "abi"],
  ozan: ["tank", "heal", "abi"],
  ikiz: ["ad", "atk", "abi"],
};

const STRICT = ["ad", "ap", "heal", "ranged"];

/** Would this augment do anything for the champion at all? */
export const suits = (augment, champ) =>
  augment.c
    ? augment.c === champ
    : !augment.not?.includes(champ) &&
      !(STRICT.includes(augment.fit) && !TAGS[champ].includes(augment.fit)) &&
      !(augment.id === "ikidilli" && !["bora", "berkay", "kaan", "cihan", "emre"].includes(champ));
