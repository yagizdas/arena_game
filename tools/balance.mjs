// Lets bots play many matches against each other and prints win rates.
// node tools/balance.mjs [matches] [seed]        more seeds in parallel: run it several times
import { AUGMENTS } from "../src/data/augments/index.js";
import { CHAMPIONS } from "../src/data/champions/index.js";
import { createGame } from "../src/engine/game.js";

const matches = +(process.argv[2] ?? 60);
let state = +process.argv[3] || 1;
const asJson = process.argv[4] === "json";
const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;

const ids = Object.keys(CHAMPIONS);
const champs = {};
const augments = {};
const pace = { n: 0, minutes: 0, levels: {} };
const add = (table, id, values) => {
  const row = (table[id] ||= { games: 0, wins: 0 });
  for (const key in values) row[key] = (row[key] || 0) + values[key];
};

for (let n = 0; n < matches; n++) {
  const size = [1, 3, 5][n % 3];
  const order = ids
    .map((id) => [random(), id])
    .sort((a, b) => a[0] - b[0])
    .map(([, id]) => id);
  const players = order
    .slice(0, size * 2)
    .map((champ, i) => ({ champ, team: i < size ? 0 : 1, name: champ, bot: true }));
  const game = createGame(players, { skill: 2, seed: Math.floor(random() * 1e9) });
  const seen = {};
  for (let i = 0; i < 30 * 60 * 28 && game.over < 0; i++) {
    game.tick();
    if (i % 30 === 0) {
      const level = Math.max(...game.champs.map((c) => c.lvl));
      seen[level] ??= game.t;
    }
  }
  pace.n++;
  pace.minutes += game.t / 60;
  for (const level of [5, 11, 14]) {
    const row = (pace.levels[level] ||= [0, 0]);
    if (seen[level]) {
      row[0]++;
      row[1] += seen[level] / 60;
    }
  }
  const minutes = game.t / 60;
  for (const c of game.champs) {
    const won = c.team === game.over ? 1 : 0;
    add(champs, c.champ, {
      games: 1,
      wins: won,
      [`wins${size}`]: won,
      [`games${size}`]: 1,
      k: c.k,
      d: c.d,
      dealt: c.toChamps / minutes,
      taken: c.taken / minutes,
      healed: c.healed / minutes,
      augs: c.augs.length,
    });
    for (const id of c.augs) add(augments, id, { games: 1, wins: won });
  }
}

if (asJson) {
  console.log(JSON.stringify({ champs, augments, pace }));
} else if (matches) {
  report({ champs, augments, pace });
}

export function report(data) {
  const share = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  console.log(`${data.pace.n} maç, ortalama ${(data.pace.minutes / data.pace.n).toFixed(1)} dakika`);
  for (const [level, [count, minutes]] of Object.entries(data.pace.levels)) {
    console.log(
      `  ${level}. seviye: maçların %${share(count, data.pace.n)}, ${(minutes / count).toFixed(1)}. dakika`,
    );
  }
  for (const [id, r] of Object.entries(data.champs).sort(
    (a, b) => b[1].wins / b[1].games - a[1].wins / a[1].games,
  )) {
    const mean = (key) => (r[key] / r.games).toFixed(key === "k" || key === "d" || key === "augs" ? 1 : 0);
    console.log(
      id.padEnd(8),
      `%${share(r.wins, r.games)}`.padEnd(5),
      `1v1 %${share(r.wins1, r.games1)}  3v3 %${share(r.wins3, r.games3)}  5v5 %${share(r.wins5, r.games5)}`.padEnd(
        34,
      ),
      `k ${mean("k")} d ${mean("d")} hasar ${mean("dealt")} yenen ${mean("taken")} şifa ${mean("healed")} aug ${mean("augs")} n ${r.games}`,
    );
  }
  const rows = Object.entries(data.augments)
    .filter(([, r]) => r.games >= 12)
    .sort((a, b) => b[1].wins / b[1].games - a[1].wins / a[1].games);
  const line = ([id, r]) => `${id}(${AUGMENTS[id].t}) %${share(r.wins, r.games)} n${r.games}`;
  console.log("en iyi:", rows.slice(0, 22).map(line).join(", "));
  console.log("en kötü:", rows.slice(-22).map(line).join(", "));
}
