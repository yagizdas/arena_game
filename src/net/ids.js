import { ROOM_ALPHABET } from "./config.js";

export const randomInts = (count) => {
  const e = new Uint32Array(count);
  crypto.getRandomValues(e);
  return e;
};

export const createRoomCode = () =>
  [...randomInts(5)].map((A) => ROOM_ALPHABET[A % ROOM_ALPHABET.length]).join("");

export const createId = () =>
  [...randomInts(5)]
    .map((A) => A.toString(36))
    .join("")
    .slice(0, 26);

export const normalizeRoomCode = (value) =>
  String(value ?? "")
    .toLocaleUpperCase("en")
    .replace(/[^A-Z]/g, "")
    .slice(0, 5);
