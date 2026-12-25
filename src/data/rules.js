import { CHAMPIONS } from "./champions/index.js";
import { ITEMS } from "./items.js";

export const TICK = 1 / 30;
export const MAX_LEVEL = 14;
export const TOWER_RANGE = 7.8;
export const xpForLevel = (level) => 70 + 47 * level;
export const DEFAULT_CHAMPION = Object.keys(CHAMPIONS)[0];
export const SUDDEN_DEATH_AT = 1080;

export const getAbility = (champ, key, form) =>
  (form && CHAMPIONS[champ].alt?.[key]) || CHAMPIONS[champ][key];

export function quotePurchase(item, bag) {
  const t = ITEMS[item];
  const i = [...bag];
  const n = [];
  let s = t.cost;
  for (const o of t.from || []) {
    const a = i.indexOf(o);
    if (a >= 0) {
      i[a] = null;
      n.push(a);
      s -= ITEMS[o].cost;
    }
  }
  return {
    cost: s,
    used: n,
  };
}

export function purchaseError(item, bag, gold) {
  if (typeof item != "string" || !Object.hasOwn(ITEMS, item)) {
    return "Böyle bir eşya yok";
  }
  const i = ITEMS[item];
  const { cost: n, used: s } = quotePurchase(item, bag);
  const o = bag.map((a, c) => (s.includes(c) ? null : a));
  if (i.use) {
    const a = bag.find((c) => c?.startsWith(item + ":"));
    if (a && +a.split(":")[1] >= 5) {
      return "Daha fazla taşıyamazsın";
    }
    if (!a && !bag.includes(null)) {
      return "Çantan dolu";
    }
  } else {
    if (i.from && bag.includes(item)) {
      return "Zaten sende var";
    }
    if (i.boots && o.some((a) => a && ITEMS[a.split(":")[0]].boots)) {
      return "Ayağında zaten bir şey var";
    }
    if (!o.includes(null)) {
      return "Çantan dolu";
    }
  }
  return gold < n ? "Altın yetmiyor" : "";
}
