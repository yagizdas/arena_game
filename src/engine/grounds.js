import { ARENA, bushAt } from "../data/arena.js";

// Places that do something by themselves: bushes hide you, the guards protect the spawns.
export function installGrounds(sim) {
  const { game, fountainX, isAlive, hasBuff } = sim;

  const updateBushes = () => {
    for (const champ of game.champs) {
      champ.bush = isAlive(champ) ? bushAt(champ.x, champ.z) : -1;
    }
    for (const champ of game.champs) {
      champ.hidden =
        champ.bush >= 0 &&
        !((champ.seenTill || 0) > game.t) &&
        !champ.charge &&
        !champ.rush &&
        !champ.exam &&
        !game.champs.some(
          (other) =>
            other.team !== champ.team &&
            isAlive(other) &&
            (other.bush === champ.bush ||
              (other.mod.nosy && Math.hypot(other.x - champ.x, other.z - champ.z) < other.mod.nosy)),
        );
    }
    // helpers would give their owner away, so they hide with him
    for (const unit of game.ents) {
      if (unit.kind === "s") {
        unit.hidden =
          !!unit.owner.hidden && !unit.wind && Math.hypot(unit.x - unit.owner.x, unit.z - unit.owner.z) < 3.4;
      }
    }
  };

  const guards = [0, 1].map((team) => ({
    kind: "g",
    id: 0,
    team,
    x: Math.sign(fountainX(team)) * ARENA.GUARD.x,
    z: ARENA.GUARD.z,
    buffs: [],
    st: { ad: 0 },
    wait: 0,
  }));

  /** Nobody walks into the other team's spawn: the guard throws them out fast. */
  const stepGuards = (dt) => {
    for (const guard of guards) {
      guard.wait -= dt;
      const intruder = game.champs.find(
        (champ) =>
          champ.team !== guard.team &&
          isAlive(champ) &&
          !hasBuff(champ, "inv") &&
          Math.abs(champ.x - fountainX(guard.team)) < ARENA.GUARD.reach,
      );
      if (!intruder || guard.wait > 0) {
        continue;
      }
      guard.wait = 0.4;
      game.ev.push(["guard", guard.team, intruder.id]);
      game.shots.push({
        id: game.nid++,
        x: guard.x,
        z: guard.z,
        home: intruder,
        sp: 34,
        dmg: 170 + intruder.st.hp * 0.24,
        src: guard,
        team: guard.team,
        k: "duduk",
        how: "guard",
        y0: 2,
      });
      game.buff(intruder, "slow", 0.35, 0.6);
    }
  };

  Object.assign(sim, { updateBushes, stepGuards });
}
