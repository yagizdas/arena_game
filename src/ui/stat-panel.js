import { $, createEl, setProp, toggleClass } from "../core/dom.js";
import { formatDecimal } from "./format.js";
import { ICONS, iconSvg } from "./icons.js";

const whole = (v) => String(Math.round(v));
const tenth = (v) => formatDecimal(v / 10);
const share = (v) => `%${Math.round(v)}`;

/** Place in the `st` list of a snapshot row, icon, name, how to write it. */
const MAIN = [
  [0, "kilic", "Vuruş gücü (AD)", whole, "ad"],
  [1, "star", "Yetenek gücü (AP)", whole, "ap"],
  [2, "shield", "Zırh", whole, "ar"],
  [8, "heal", "Saniyede can yenileme", tenth, "hp"],
  [4, "simsek", "Saniyede vuruş", (v) => (v / 100).toFixed(2).replace(".", ","), "as"],
  [5, "gear", "Bekleme süresi azaltma", share, "cd"],
  [6, "nisan", "Kritik şansı", share, "cr"],
  [3, "teker", "Hareket hızı", whole, "ms"],
];
const MORE = [
  [7, "nabiz", "Can çalma", share, "hp"],
  [12, "hup", "Her hasardan can", share, "hp"],
  [10, "fist", "Kritik hasarı", share, "cr"],
  [11, "igne", "Zırh delme", share, "ad"],
  [9, "shot", "Vuruş menzili", tenth, "as"],
  [13, "duvar", "Sersemleme kısaltma", share, "ar"],
];

export function installStatPanel(ui) {
  const mainEl = $("#stats");
  const moreEl = $("#stats2");
  const cells = [];
  const add = (root, rows, named) => {
    for (const [at, icon, label, write, tone] of rows) {
      const cell = createEl("span", `stat s-${tone}`);
      cell.innerHTML = iconSvg(ICONS[icon]);
      if (named) {
        cell.append(createEl("em", "", label));
      }
      cell.append(createEl("b", "", "0"));
      cell.dataset.stat = label;
      root.append(cell);
      cells.push([cell.lastChild, at, write]);
    }
  };
  add(mainEl, MAIN, false);
  // on a phone the small panel does not fit, there this one shows everything
  const all = createEl("div", "touch-only");
  add(all, MAIN, true);
  moreEl.append(createEl("strong", "", "Diğer statlar"), all);
  add(moreEl, MORE, true);

  ui.renderStats = () => {
    for (const [el, at, write] of cells) {
      setProp(el, "textContent", write(ui.me.st[at] ?? 0));
    }
  };

  ui.hud.stats = (open = moreEl.hidden) => {
    moreEl.hidden = !open;
    toggleClass(mainEl, "on", open);
  };
  mainEl.addEventListener("click", () => {
    ui.hud.stats();
    mainEl.blur();
  });
}
