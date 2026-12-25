import { ARENA } from "../data/arena.js";
import { TOWER_RANGE } from "../data/rules.js";

export function installWorld(sim) {
  const { players, addEntity, sideOf } = sim;
  const teamSize = Math.max(1, ...[0, 1].map((g) => players.filter((M) => M.team === g).length));
  const scaleForTeams = (value) =>
    Math.round((value * (teamSize > 3 ? 1 + 0.8 * (teamSize - 3) : 0.64 + 0.12 * teamSize)) / 50) * 50;
  for (const g of [0, 1]) {
    const M = -sideOf(g);
    const h = scaleForTeams(3400);
    [
      [ARENA.T1, 1, scaleForTeams(2400)],
      [ARENA.T2, 2, scaleForTeams(3e3)],
    ].forEach(([m, S, N]) =>
      addEntity({
        kind: "t",
        team: g,
        tier: S,
        x: M * m,
        z: 0,
        yaw: 0,
        hp: N,
        aseq: 0,
        atk: 0,
        st: {
          hp: N,
          ad: 150,
          ar: 45,
          range: TOWER_RANGE,
        },
      }),
    );
    addEntity({
      kind: "n",
      team: g,
      tier: 3,
      x: M * ARENA.N,
      z: 0,
      yaw: 0,
      hp: h,
      aseq: 0,
      st: {
        hp: h,
        ad: 0,
        ar: 30,
      },
    });
  }
  const campTimers = ARENA.CAMPS.map((g, M) => ({
    p: g,
    at: 55,
    n: M + 1,
  }));
  Object.assign(sim, {
    teamSize,
    campTimers,
  });
}
