import { ARENA } from "../data/arena.js";
import { ITEMS, STAT_LABELS } from "../data/items.js";
import { iconSvg } from "./icons.js";

export const ABILITY_KEYS = ["q", "w", "e", "r", "d", "f"];
export const formatDecimal = (value) => String(Math.round(value * 10) / 10).replace(".", ",");
export const formatNumber = (value) => Math.round(value).toLocaleString("tr-TR");

export const formatClock = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export const itemId = (entry) => (entry ? entry.split(":")[0] : null);

export const getItem = (entry) => {
  const e = itemId(entry);
  return e && Object.hasOwn(ITEMS, e) ? ITEMS[e] : null;
};

export const itemIconHtml = (item) =>
  item.icon ? iconSvg(item.icon) : `<span class="ini">${[...item.n].slice(0, 2).join("")}</span>`;

export const itemStatsHtml = (item) =>
  Object.entries(item.st || {})
    .filter(([e]) => STAT_LABELS[e])
    .map(([e, t]) => {
      const [i, n, s] = STAT_LABELS[e];
      return s ? `+%${formatDecimal(t * n)} ${i}` : `+${formatDecimal(t * n)} ${i}`;
    });

export const canShop = (unit, me, team) =>
  me?.rs > 0 || (!!unit && Math.abs(unit.x - (team ? ARENA.F : -ARENA.F)) < 7);
