import { $, createEl } from "../core/dom.js";
import { localStore, parseJson } from "../core/storage.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { formatDecimal, formatNumber } from "../ui/format.js";
import { bestPlayer } from "../ui/match-table.js";
import { portraitPainter } from "../ui/portraits.js";

// Everything this player ever did in this browser, added up. Matches themselves are in history.js.
const FIELDS = ["games", "wins", "k", "d", "a", "cs", "dmg", "secs", "mvp"];
const emptyRow = () => Object.fromEntries(FIELDS.map((key) => [key, 0]));

const count = (career, match) => {
  const me = match.players.find((p) => p.me);
  if (!me) {
    return career;
  }
  const add = {
    games: 1,
    wins: match.won ? 1 : 0,
    k: me.kda[0],
    d: me.kda[1],
    a: me.kda[2],
    cs: me.cs || 0,
    dmg: me.dm[0],
    secs: match.seconds || 0,
    mvp: bestPlayer(match) === me ? 1 : 0,
  };
  const row = (career.champs[me.champ] ||= emptyRow());
  for (const key of FIELDS) {
    career[key] += add[key];
    row[key] += add[key];
  }
  career.streak = match.won ? Math.max(0, career.streak) + 1 : Math.min(0, career.streak) - 1;
  career.best = Math.max(career.best, career.streak);
  career.topKills = Math.max(career.topKills, me.kda[0]);
  return career;
};

const fresh = () => ({ ...emptyRow(), streak: 0, best: 0, topKills: 0, champs: {} });

const isCareer = (value) =>
  value &&
  typeof value.champs == "object" &&
  [...FIELDS, "streak", "best", "topKills"].every((key) => Number.isFinite(value[key]));

/** The totals. The first time they are added up from the matches that were already saved. */
export const readCareer = (history = []) => {
  const saved = parseJson(localStore.get("career"));
  return isCareer(saved) ? saved : [...history].reverse().reduce(count, fresh());
};

export const addToCareer = (match, history) =>
  localStore.set("career", JSON.stringify(count(readCareer(history), match)));

const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
const ratio = ({ k, d, a }) => formatDecimal((k + a) / Math.max(1, d));

const tile = (value, label) => {
  const box = createEl("div", "tile2");
  box.append(createEl("b", "", value), createEl("span", "", label));
  return box;
};

export function renderCareer(root, history) {
  const career = readCareer(history);
  root.replaceChildren();
  if (!career.games) {
    return;
  }
  const hours = career.secs / 3600;
  const tiles = createEl("div", "tiles");
  tiles.append(
    tile(formatNumber(career.games), "maç"),
    tile(`%${percent(career.wins, career.games)}`, `kazanma, ${career.wins} galibiyet`),
    tile(ratio(career), `KDA: ${[career.k, career.d, career.a].map(formatNumber).join(" / ")}`),
    tile(formatNumber(career.dmg / Math.max(1, career.secs / 60)), "dakikada hasar"),
    tile(formatNumber(career.mvp), "kez MVP"),
    tile(formatNumber(career.topKills), "bir maçta en çok öldürme"),
    tile(formatNumber(career.best), "en uzun galibiyet serisi"),
    tile(hours < 1 ? `${Math.round(hours * 60)} dk` : `${formatDecimal(hours)} sa`, "oyunda geçen süre"),
  );
  const champs = createEl("div", "mains");
  const rows = Object.entries(career.champs)
    .filter(([id]) => Object.hasOwn(CHAMPIONS, id))
    .sort((a, b) => b[1].games - a[1].games || b[1].wins - a[1].wins);
  for (const [id, row] of rows) {
    const line = createEl("div", "main");
    const share = percent(row.wins, row.games);
    const bar = createEl("i");
    bar.style.setProperty("--p", `${share}%`);
    line.append(
      portraitPainter.copy(id, 40),
      createEl("b", "", CHAMPIONS[id].name),
      createEl("span", "", `${row.games} maç`),
      createEl("span", "", `${ratio(row)} KDA`),
      createEl("span", "wr", `%${share}`),
      bar,
    );
    champs.append(line);
  }
  root.append(tiles, createEl("h3", "", "Karakterlerin"), champs);
}

/** The short version friends get to see. */
export const careerCard = () => {
  const career = readCareer();
  const main = Object.entries(career.champs).sort((a, b) => b[1].games - a[1].games)[0];
  return { games: career.games, wins: career.wins, main: main ? main[0] : null };
};

export const showProfileName = (name) => {
  $("#hisname").textContent = name || "Profil";
};
