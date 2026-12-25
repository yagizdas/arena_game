import { AUGMENT_IDS, AUGMENT_SLOTS } from "../data/augments/index.js";
import { ITEMS } from "../data/items.js";
import { hasKey } from "./text.js";

export const isFiniteNumber = Number.isFinite;

const isNumberList = (value, length) =>
  Array.isArray(value) && value.length === length && value.every(isFiniteNumber);

export const isRowList = (value, maxLength) =>
  Array.isArray(value) &&
  value.length <= maxLength &&
  value.every(
    (t) =>
      isFiniteNumber(t) || typeof t == "boolean" || t === null || (typeof t == "string" && t.length <= 64),
  );

const isAugment = (value) => Number.isInteger(value) && value >= 0 && value < AUGMENT_IDS.length;
const isAugmentList = (value) =>
  Array.isArray(value) && value.length <= AUGMENT_SLOTS && value.every(isAugment);
const isOffer = (value) =>
  Array.isArray(value) &&
  (value.length === 0 ||
    (isNumberList(value, 8) && [0, 1, 2].includes(value[1]) && value.slice(2, 5).every(isAugment)));

const isDrawing = (value) => typeof value == "string" && value.length <= 1500 && /^[0-9a-z;]*$/.test(value);

export function isValidSnapshot(snapshot, playerCount) {
  if (
    !snapshot ||
    !isFiniteNumber(snapshot.t) ||
    !isNumberList(snapshot.k, 2) ||
    !isFiniteNumber(snapshot.b) ||
    ![-1, 0, 1].includes(snapshot.o) ||
    ![snapshot.e, snapshot.s, snapshot.z, snapshot.c, snapshot.ev].every(Array.isArray) ||
    snapshot.e.length > 500 ||
    snapshot.s.length > 500 ||
    snapshot.z.length > 300 ||
    snapshot.ev.length > 800 ||
    snapshot.c.length !== playerCount
  ) {
    return false;
  }

  for (const t of snapshot.e) {
    if (!isRowList(t, 24) || t.length < 14) {
      return false;
    }
    for (let i = 0; i < 14; i++) {
      if (!isFiniteNumber(t[i])) {
        return false;
      }
    }
    if (
      !(t[1] >= 0 && t[1] <= 6) ||
      ![0, 1, 2].includes(t[2]) ||
      (t[1] === 0 && !(Number.isInteger(t[11]) && t[11] >= 0 && t[11] < playerCount))
    ) {
      return false;
    }
  }

  for (const t of [snapshot.s, snapshot.z]) {
    for (const i of t) {
      if (
        !isRowList(i, 20) ||
        i.length < 7 ||
        !isFiniteNumber(i[0]) ||
        typeof i[1] != "string" ||
        !isFiniteNumber(i[3]) ||
        !isFiniteNumber(i[4]) ||
        !isFiniteNumber(i[5]) ||
        !isFiniteNumber(i[6])
      ) {
        return false;
      }
    }
  }

  for (const t of snapshot.ev) {
    if (
      typeof t?.[0] != "string" ||
      (t[0] === "art" ? !(t.length === 3 && isFiniteNumber(t[1]) && isDrawing(t[2])) : !isRowList(t, 20))
    ) {
      return false;
    }
  }

  for (const t of snapshot.c) {
    if (
      !t ||
      !isFiniteNumber(t.l) ||
      !isFiniteNumber(t.x) ||
      !isFiniteNumber(t.g) ||
      !isNumberList(t.kda, 3) ||
      !isFiniteNumber(t.cs) ||
      !isRowList(t.i, 6) ||
      t.i.length !== 6 ||
      !isNumberList(t.r, 4) ||
      !isFiniteNumber(t.p) ||
      !isNumberList(t.cd, 6) ||
      !isNumberList(t.cm, 4) ||
      !isNumberList(t.dm, 4) ||
      !isFiniteNumber(t.rs) ||
      !isRowList(t.st, 16) ||
      !isAugmentList(t.au) ||
      !isOffer(t.of) ||
      !isFiniteNumber(t.sh)
    ) {
      return false;
    }
  }

  return true;
}

export function cleanCommand(command) {
  if (!command || typeof command != "object") {
    return null;
  }

  const e = isFiniteNumber(command.x) ? command.x : null;
  const t = isFiniteNumber(command.z) ? command.z : null;
  const i = Number.isInteger(command.i) && command.i >= 0 && command.i < 6 ? command.i : null;

  switch (command.c) {
    case "move":
    case "amove":
      return e === null || t === null
        ? null
        : {
            c: command.c,
            x: e,
            z: t,
          };
    case "cast":
      return e === null || t === null || !"qwerdf".includes(command.k) || String(command.k).length !== 1
        ? null
        : {
            c: "cast",
            k: command.k,
            x: e,
            z: t,
            s: [0, 1, 2].includes(command.s) ? command.s : null,
          };
    case "art":
      return isDrawing(command.d)
        ? {
            c: "art",
            d: command.d,
          }
        : null;
    case "atk":
      return Number.isInteger(command.id)
        ? {
            c: "atk",
            id: command.id,
          }
        : null;
    case "stop":
      return {
        c: "stop",
      };
    case "aug":
    case "roll":
      return i === null || i > 2
        ? null
        : {
            c: command.c,
            i,
          };
    case "learn":
      return ["q", "w", "e", "r"].includes(command.k)
        ? {
            c: "learn",
            k: command.k,
          }
        : null;
    case "buy":
      return hasKey(ITEMS, command.id)
        ? {
            c: "buy",
            id: command.id,
          }
        : null;
    case "sell":
    case "use":
      return i === null
        ? null
        : {
            c: command.c,
            i,
          };
  }

  return null;
}
