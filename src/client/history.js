import { addToCareer, renderCareer, showProfileName } from "./career.js";
import { $, createEl } from "../core/dom.js";
import { localStore, parseJson } from "../core/storage.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { MAP_NAMES } from "../render/current-map.js";
import { formatClock, getItem, itemIconHtml } from "../ui/format.js";
import { bestPlayer, renderMatchTable, summarizeMatch } from "../ui/match-table.js";
import { portraitPainter } from "../ui/portraits.js";

// The last matches played in this browser, newest first.
const KEPT = 20;

const isMatch = (match) =>
  match &&
  Array.isArray(match.kills) &&
  Array.isArray(match.players) &&
  match.players.length > 0 &&
  match.players.every(
    (p) =>
      p &&
      Object.hasOwn(CHAMPIONS, p.champ) &&
      Array.isArray(p.kda) &&
      Array.isArray(p.items) &&
      Array.isArray(p.dm) &&
      p.dm.length === 4,
  );

const readHistory = () => {
  const saved = parseJson(localStore.get("history"));
  return Array.isArray(saved) ? saved.filter(isMatch) : [];
};

export function saveMatch(match, won) {
  const snapshot = match.cur?.s;
  if (!snapshot || match.saved) {
    return;
  }
  match.saved = true;
  const before = readHistory();
  const entry = {
    ...summarizeMatch(match.info.roster, match.info.me, snapshot),
    at: Date.now(),
    map: match.info.map ? 1 : 0,
    seconds: Math.round(snapshot.t),
    won: won ? 1 : 0,
  };
  addToCareer(entry, before);
  localStore.set("history", JSON.stringify([entry, ...before].slice(0, KEPT)));
}

const agoText = (at) => {
  const minutes = Math.max(0, Math.round((Date.now() - at) / 6e4));
  if (minutes < 1) {
    return "az önce";
  }
  if (minutes < 60) {
    return `${minutes} dakika önce`;
  }
  if (minutes < 60 * 24) {
    return `${Math.floor(minutes / 60)} saat önce`;
  }
  return new Date(at).toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
};

const summaryLine = (match) => {
  const me = match.players.find((p) => p.me) || match.players[0];
  const button = createEl("summary", match.won ? "won" : "lost");
  const result = createEl("span", "res");
  result.append(
    createEl("b", "", match.won ? "Kazandın" : "Kaybettin"),
    createEl("small", "", `${MAP_NAMES[match.map] || ""}, ${formatClock(match.seconds || 0)}`),
  );
  const score = createEl("span", "kda");
  score.append(createEl("b", "", me.kda.join(" / ")), createEl("small", "", CHAMPIONS[me.champ].name));
  const items = createEl("span", "its");
  for (const entry of me.items) {
    const item = getItem(entry);
    const slot = createEl("span", "mini");
    if (item) {
      slot.innerHTML = itemIconHtml(item);
      slot.title = item.n;
    }
    items.append(slot);
  }
  const teams = createEl("span", "teams");
  for (const team of [0, 1]) {
    const faces = createEl("span", `t${team}`);
    faces.append(
      ...match.players.filter((p) => p.team === team).map((p) => portraitPainter.copy(p.champ, 26)),
    );
    teams.append(faces);
  }
  button.append(portraitPainter.copy(me.champ, 52), result, score);
  if (bestPlayer(match) === me) {
    button.append(createEl("strong", "mvp", "MVP"));
  }
  button.append(items, teams, createEl("time", "", agoText(match.at)));
  return button;
};

export function openHistory() {
  const list = $("#hislist");
  const matches = readHistory();
  list.replaceChildren();
  showProfileName(localStore.get("name"));
  renderCareer($("#career"), matches);
  $("#hissay").textContent = matches.length
    ? `Bu tarayıcıda saklanır, hep buradan girersen birikir. Son ${matches.length} maçın aşağıda, tıklayınca açılır.`
    : "Henüz bitmiş maçın yok. Bir maçı sonuna kadar oyna, istatistiklerin burada birikir.";
  $("#histitle").hidden = !matches.length;
  for (const match of matches) {
    const row = createEl("details");
    row.name = "his";
    const table = createEl("div", "tables");
    row.append(summaryLine(match), table);
    row.addEventListener("toggle", () => {
      if (row.open && !table.firstChild) {
        renderMatchTable(table, match, { full: true });
      }
    });
    list.append(row);
  }
  $("#history").hidden = false;
  $("#history h2").focus({ preventScroll: true });
}
