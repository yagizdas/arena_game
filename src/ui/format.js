import { ARENA } from "../data/arena.js";
import { ITEMS, STAT_LABELS } from "../data/items.js";
import { iconSvg } from "./icons.js";
import { itemArt } from "./item-art.js";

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

const idOfItem = new Map(Object.entries(ITEMS).map(([id, item]) => [item, id]));

export const itemIconHtml = (item) =>
  itemArt(idOfItem.get(item)) ||
  (item.icon ? iconSvg(item.icon) : `<span class="ini">${[...item.n].slice(0, 2).join("")}</span>`);

/** What an item is mainly for; the shop colours and filters by this. */
export const itemGroup = ({ st = {}, boots, use }) =>
  use || boots ? "hiz" : (st.ap || 0) > (st.ad || 0) ? "buyu" : st.ad || st.as || st.crit ? "vurus" : "can";

export const itemStatsHtml = (item) =>
  Object.entries(item.st || {})
    .filter(([e]) => STAT_LABELS[e])
    .map(([e, t]) => {
      const [i, n, s] = STAT_LABELS[e];
      return s ? `+%${formatDecimal(t * n)} ${i}` : `+${formatDecimal(t * n)} ${i}`;
    });

export const canShop = (unit, me, team) =>
  me?.rs > 0 || (!!unit && Math.abs(unit.x - (team ? ARENA.F : -ARENA.F)) < 7);
