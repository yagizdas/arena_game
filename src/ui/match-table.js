import { createEl } from "../core/dom.js";
import { AUGMENTS, AUGMENT_IDS } from "../data/augments/index.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { augmentBadge } from "./augment-panel.js";
import { formatNumber, getItem, itemIconHtml } from "./format.js";
import { portraitPainter } from "./portraits.js";

/**
 * One match in a form that can be drawn, saved and read back:
 * { kills: [blue, red], players: [{ name, champ, team, me, bot, lvl, kda, cs, items, dm }] }
 * dm is [damage to champions, damage to towers, damage taken, healing].
 */
export const summarizeMatch = (roster, mySlot, snapshot) => ({
  kills: [...(snapshot?.k || [0, 0])],
  players: roster.map((entry, slot) => {
    const row = snapshot?.c[slot];
    return {
      name: entry.name,
      champ: entry.champ,
      team: entry.team,
      bot: entry.bot ? 1 : 0,
      me: slot === mySlot ? 1 : 0,
      lvl: row?.l ?? 1,
      kda: [...(row?.kda || [0, 0, 0])],
      cs: row?.cs ?? 0,
      items: (row?.i || []).map((item) => item || 0),
      dm: [...(row?.dm || [0, 0, 0, 0])],
      augs: (row?.au || []).map((index) => AUGMENT_IDS[index]),
    };
  }),
});

/** Who carried: kills and damage count most, dying costs, healing and tanking help. */
export const bestPlayer = ({ players }) => {
  const top = (i) => Math.max(1, ...players.map((p) => p.dm[i]));
  const score = ({ kda: [k, d, a], dm }) =>
    k * 2 +
    a -
    d * 1.2 +
    (dm[0] / top(0)) * 6 +
    (dm[1] / top(1)) * 2 +
    (dm[2] / top(2)) * 2 +
    (dm[3] / top(3)) * 2;
  return players.reduce((best, p) => (score(p) > score(best) ? p : best), players[0]);
};

const barCell = (value, most, kind) => {
  const cell = createEl("td", `bar ${kind}`);
  const track = createEl("i");
  track.style.setProperty("--p", `${Math.round((value / Math.max(1, most)) * 100)}%`);
  cell.append(createEl("span", "", formatNumber(value)), track);
  return cell;
};

/** Both teams with score, damage and items. `extra(slot)` adds a cell, `full` adds more numbers. */
export function renderMatchTable(root, match, { full = false, extra = null, extraTitle = "" } = {}) {
  root.replaceChildren();
  const { players } = match;
  const most = [0, 1, 2, 3].map((i) => Math.max(1, ...players.map((p) => p.dm[i])));
  const best = full ? bestPlayer(match) : null;
  for (const team of [0, 1]) {
    const table = createEl("table", `score t${team}`);
    const head = createEl("tr");
    for (const title of [
      `${team ? "Kırmızı" : "Mavi"} takım: ${match.kills[team] ?? 0}`,
      "Skor",
      "Minyon",
      "Verdiği hasar",
      ...(full ? ["Yediği hasar", "Kuleye", "Can verdi"] : []),
      "Eşyalar ve augmentler",
      ...(extra ? [extraTitle] : []),
    ]) {
      head.append(createEl("th", "", title));
    }
    const body = createEl("tbody");
    players.forEach((p, slot) => {
      if (p.team !== team) {
        return;
      }
      const row = createEl("tr", p.me ? "me" : "");
      const cell = createEl("td");
      const who = createEl("div", "who");
      cell.append(who);
      const face = createEl("span", "facelvl");
      face.append(portraitPainter.copy(p.champ, 38), createEl("em", "", p.lvl));
      const label = createEl("span");
      label.append(createEl("b", "", p.name), createEl("small", "", CHAMPIONS[p.champ]?.name || ""));
      who.append(face, label);
      if (p === best) {
        who.append(createEl("strong", "mvp", "MVP"));
      }
      const items = createEl("td", "its");
      for (const entry of p.items) {
        const item = getItem(entry);
        const slotEl = createEl("span", "mini");
        if (item) {
          slotEl.innerHTML = itemIconHtml(item);
          slotEl.title = item.n;
        }
        items.append(slotEl);
      }
      const augs = createEl("div", "augrow");
      for (const id of p.augs || []) {
        if (Object.hasOwn(AUGMENTS, id)) {
          const badge = augmentBadge(AUGMENTS[id], "tiny");
          badge.title = `${AUGMENTS[id].n}: ${AUGMENTS[id].d}`;
          augs.append(badge);
        }
      }
      items.append(augs);
      row.append(
        cell,
        createEl("td", "kda", p.kda.join(" / ")),
        createEl("td", "", p.cs),
        barCell(p.dm[0], most[0], "deal"),
      );
      if (full) {
        row.append(
          barCell(p.dm[2], most[2], "take"),
          barCell(p.dm[1], most[1], "tower"),
          barCell(p.dm[3], most[3], "heal"),
        );
      }
      row.append(items);
      if (extra) {
        row.append(createEl("td", "", extra(slot)));
      }
      body.append(row);
    });
    const top = createEl("thead");
    top.append(head);
    table.append(top, body);
    root.append(table);
  }
}
