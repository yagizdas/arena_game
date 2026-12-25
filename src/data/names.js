import { CHAMPIONS } from "./champions/index.js";

const VOWELS = "aeıioöuü";

/** "Kaan" becomes "KAAAAAN!": the last vowel is dragged out the way you would shout it. */
export const shoutName = (name, extra = 4) => {
  const letters = [...name.toLocaleLowerCase("tr")];
  const last = letters.findLastIndex((letter) => VOWELS.includes(letter));
  if (last >= 0) {
    letters.splice(last, 0, ...Array(extra).fill(letters[last]));
  }
  return `${letters.join("").toLocaleUpperCase("tr")}!`;
};

export const nameToShout = (unit) =>
  shoutName(
    unit.kind === "c"
      ? CHAMPIONS[unit.champ].name
      : unit.kind === "m"
        ? "Minyon"
        : unit.kind === "s"
          ? "Ufaklık"
          : "Koca",
    unit.kind === "c" ? 5 : 3,
  );
