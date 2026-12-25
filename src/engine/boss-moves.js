// The big attack of each boss. Every one is announced on the ground first, so it can be dodged.
export function installBossMoves(sim) {
  const { game } = sim;

  const MOVES = {
    // Karanlık Kaan: three errors, one after another, where you are about to be
    yuttum: (boss, target, power) => {
      for (let i = 0; i < 3; i++) {
        game.later(i * 0.45, () => {
          if (boss.hp > 0 && target.hp > 0) {
            game.zone(boss, target.x, target.z, {
              k: "glitch",
              r: 1.9,
              wait: 0.85,
              dmg: power * 0.55,
              slow: 0.3,
              slowT: 1,
            });
          }
        });
      }
    },
    // Kıvırcık DJ: the bass rolls out in a row of beats
    kaset: (boss, target, power) => {
      const aim = Math.atan2(target.x - boss.x, target.z - boss.z);
      for (let i = 0; i < 4; i++) {
        const far = 1.8 + i * 2.1;
        game.zone(boss, boss.x + Math.sin(aim) * far, boss.z + Math.cos(aim) * far, {
          k: "bas",
          r: 1.7,
          wait: 0.75 + i * 0.2,
          dmg: power * 0.75,
          pop: 0.6,
          big: i === 3 ? 1 : 0,
        });
      }
    },
    // Siber Bora: three laser lines
    neon: (boss, target, power) => {
      const aim = Math.atan2(target.x - boss.x, target.z - boss.z);
      for (const turn of [-0.42, 0, 0.42]) {
        game.line(boss, boss.x + Math.sin(aim + turn) * 5, boss.z + Math.cos(aim + turn) * 5, {
          k: "lazer",
          len: 8.5,
          w: 0.6,
          wait: 0.95,
          dur: 0.4,
          every: 1,
          dmg: power * 0.85,
        });
      }
      boss.yaw = aim;
    },
    // Zombi Doktor: pools of whatever is in his syringe
    plak: (boss, target, power) => {
      for (const [dx, dz] of [
        [0, 0],
        [2.4, 0.9],
        [-1.9, -1.3],
      ]) {
        game.zone(boss, target.x + dx, target.z + dz, {
          k: "asit",
          r: 1.8,
          wait: 0.8,
          dur: 3,
          every: 0.5,
          dmg: power * 0.25,
          slow: 0.35,
          slowT: 0.7,
        });
      }
    },
    // Magma Ozan: one very heavy landing that leaves the floor burning
    araba: (boss, target, power) => {
      const { x, z } = target;
      game.zone(boss, x, z, { k: "magma", r: 3.3, wait: 1.1, dmg: power, stun: 0.7, big: 1 });
      game.later(1.15, () =>
        game.zone(boss, x, z, { k: "yanik", r: 2.6, wait: 0.05, dur: 2.5, every: 0.5, dmg: power * 0.09 }),
      );
    },
  };

  const bossMove = (boss) => {
    MOVES[boss.buff]?.(boss, boss.tgt, 190 + game.t * 0.15);
    boss.cseq = (boss.cseq || 0) + 1;
  };

  Object.assign(sim, { bossMove });
}
