import { ARENA } from "../data/arena.js";

// Tea glasses along the lane. There is no way home to heal, so these keep a fight going.
const RESPAWN = 45;

export function installPacks(sim) {
  const { game, isAlive, distance } = sim;

  const packs = ARENA.PACKS.map(([x, z]) => ({ x, z, at: 40, zone: null }));

  sim.stepPacks = () => {
    for (const pack of packs) {
      if (!pack.zone && game.t >= pack.at) {
        pack.zone = {
          id: game.nid++,
          k: "askida",
          team: 2,
          x: pack.x,
          z: pack.z,
          r: 1,
          t: 0,
          wait: 0.1,
          next: 1e9,
          end: 1e9,
          src: { team: 2 },
          pack,
        };
        game.zones.push(pack.zone);
      }
      if (!pack.zone) {
        continue;
      }
      pack.zone.t = 0.1;
      const drinker = game.champs.find(
        (champ) => isAlive(champ) && champ.hp < champ.st.hp * 0.97 && distance(champ, pack) < 1.5,
      );
      if (drinker) {
        pack.zone.dead = 1;
        pack.zone = null;
        pack.at = game.t + RESPAWN;
        game.fx("sifa", pack.x, pack.z, 1.6);
        for (const champ of game.champs) {
          if (champ.team === drinker.team && isAlive(champ) && distance(champ, pack) < 4) {
            const missing = champ.st.hp - champ.hp;
            game.heal(champ, champ, 40 + champ.st.hp * 0.05 + missing * 0.22);
          }
        }
      }
    }
  };

  /** The closest glass a bot could walk to without crossing the enemy. */
  sim.nearestPack = (champ, side, reach = 14) =>
    packs
      .filter((pack) => pack.zone && distance(pack, champ) < reach && (pack.x - champ.x) * side < 4)
      .sort((a, b) => distance(a, champ) - distance(b, champ))[0];
}
