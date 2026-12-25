import { clamp } from "../core/math.js";
import { ARENA } from "../data/arena.js";
import { TOWER_RANGE } from "../data/rules.js";

export function installUnits(sim) {
  const {
    random,
    game,
    emit,
    round2,
    addEntity,
    sideOf,
    fountainX,
    isAlive,
    distance,
    hasBuff,
    isMinion,
    isStructure,
    clampToArena,
    walkTo,
    followPath,
    isExposed,
    landAttack,
    attackTarget,
    isVisible,
    nearestEnemy,
  } = sim;

  const spawnWave = () => {
    const g = ++game.wave;
    const M = game.t / 60;
    for (const h of [0, 1]) {
      const m = game.blessed && game.blessed.team === h && game.blessed.till > game.t;
      for (let S = 0; S < 5 + (g % 3 === 0); S++) {
        const N = S > 2 && S < 5;
        const O = S === 5;
        const Ae = m ? 1.45 : 1;
        addEntity({
          kind: "m",
          team: h,
          rng: N,
          big: O,
          buffed: m,
          x: fountainX(h) + sideOf(h) * (5 - S * 1.1),
          z: (S % 2 ? 1 : -1) * (0.9 + (S % 3) * 0.5),
          lane: (S % 2 ? 1 : -1) * (1.7 + (S % 3) * 0.35),
          yaw: 0,
          aseq: 0,
          atk: 0,
          hp: (O ? 720 + M * 60 : N ? 230 + M * 14 : 360 + M * 24) * Ae,
          st: {
            ad: (O ? 34 + M * 2.4 : N ? 21 + M * 1.2 : 13 + M) * Ae,
            ar: O ? 25 : 0,
            as: N ? 0.65 : 0.9,
            ms: 3.5,
            range: N ? 5 : 1.3,
          },
        });
        const Qe = game.ents.at(-1);
        Qe.st.hp = Qe.hp;
      }
    }
  };

  const stepMinion = (minion, dt) => {
    if (minion.dash || hasBuff(minion, "stun")) {
      return;
    }
    if (
      !isAlive(minion.tgt) ||
      !isVisible(minion, minion.tgt) ||
      distance(minion, minion.tgt) > 7.5 ||
      (minion.look = (minion.look || random()) - dt) <= 0
    ) {
      minion.look = 0.6;
      minion.tgt =
        nearestEnemy(minion, 6.2, (S) => S.team < 2 && S.kind !== "c") ||
        nearestEnemy(minion, 4.8, (S) => S.kind === "c");
    }
    if (minion.tgt) {
      return attackTarget(minion, minion.tgt, dt);
    }
    minion.wind = null;
    const h = sideOf(minion.team);
    const m = clamp(minion.x + h * 4, -ARENA.N, ARENA.N);
    minion.path = [[m, minion.lane]];
    followPath(minion, dt);
  };

  const stepTower = (tower, dt) => {
    const h = (m) => isAlive(m) && distance(tower, m) < TOWER_RANGE && isVisible(tower, m);
    if (!tower.focus || !h(tower.focus)) {
      tower.focus = null;
    }
    if (tower.focus) {
      tower.tgt = tower.focus;
    }
    if (!h(tower.tgt)) {
      tower.tgt =
        nearestEnemy(tower, TOWER_RANGE, (m) => isMinion(m) || m.kind === "s") ||
        nearestEnemy(tower, TOWER_RANGE, (m) => m.kind === "c");
      tower.heat = 0;
    }
    if (tower.tgt && tower.atk <= 0) {
      tower.atk = 1.1;
      tower.aseq++;
      tower.yaw = Math.atan2(tower.tgt.x - tower.x, tower.tgt.z - tower.z);
      const m = tower.tgt.kind === "c";
      tower.heat = m ? Math.min(4, (tower.heat || 0) + 1) : 0;
      tower.st.ad = m
        ? (125 + game.t * 0.1 + tower.heat * 40) * (sim.teamSize > 3 ? 1.35 : 1)
        : tower.tgt.big
          ? 170
          : 150;
      landAttack(tower, tower.tgt);
    }
  };

  const stepSummon = (summon, dt) => {
    const h = summon.owner;
    if (game.t > summon.till) {
      game.fx("puf", summon.x, summon.z, 1);
      summon.hp = 0;
      emit("die", summon.id, round2(summon.x), round2(summon.z), 0, 0);
      return;
    }
    if (summon.dash || hasBuff(summon, "stun")) {
      return;
    }
    if (h.dead) {
      return;
    }
    const m = distance(summon, h);
    if (m > 14 && !(summon.fix > game.t)) {
      summon.x = h.x + Math.sin(summon.a0);
      summon.z = h.z + Math.cos(summon.a0);
      [summon.x, summon.z] = clampToArena(summon.x, summon.z);
      summon.path = [];
      summon.tgt = null;
      game.fx("puf", summon.x, summon.z, 0.9);
      return;
    }
    const S = h.order?.t === "atk" && isAlive(h.order.e) && distance(h.order.e, h) < 7 ? h.order.e : null;
    if (
      !isAlive(summon.tgt) ||
      !isVisible(summon, summon.tgt) ||
      !isExposed(summon.tgt) ||
      (!(summon.fix > game.t) &&
        (distance(summon.tgt, h) > 7.5 || (summon.look2 = (summon.look2 || 0) - dt) <= 0))
    ) {
      summon.look2 = 0.7;
      summon.tgt =
        S ||
        nearestEnemy(summon, summon.big ? 6 : 4.6, (N) => N.kind === "c" || N.kind === "s") ||
        nearestEnemy(summon, 4.2, (N) => !isStructure(N) && ((N.kind !== "j" && N.kind !== "b") || N.tgt)) ||
        (summon.big ? nearestEnemy(summon, 4, isStructure) : null);
    }
    if (summon.tgt) {
      return attackTarget(summon, summon.tgt, dt);
    }
    summon.wind = null;
    const N = h.x + Math.sin(summon.a0) * (summon.big ? 2.1 : 1.7);
    const O = h.z + Math.cos(summon.a0) * (summon.big ? 2.1 : 1.7);
    if (Math.hypot(N - summon.x, O - summon.z) > 0.7) {
      if ((summon.re3 = (summon.re3 || 0) - dt) <= 0 || !summon.path?.length) {
        walkTo(summon, N, O);
        summon.re3 = 0.3;
      }
      followPath(summon, dt);
    } else {
      summon.path = [];
    }
  };

  const stepMonster = (monster, dt) => {
    if (monster.dash || hasBuff(monster, "stun")) {
      return;
    }
    const h = monster.home[0];
    const m = monster.home[1];
    const S = monster.kind === "b" ? 8 : 7;
    if (
      monster.tgt &&
      (!isAlive(monster.tgt) ||
        Math.hypot(monster.tgt.x - h, monster.tgt.z - m) > S ||
        !isVisible(monster, monster.tgt))
    ) {
      monster.tgt = nearestEnemy(monster, 5, (N) => N.kind === "c" && Math.hypot(N.x - h, N.z - m) < S);
      if (!monster.tgt) {
        monster.wind = null;
      }
    }
    if (monster.tgt) {
      if (monster.kind === "b" && (monster.slam = (monster.slam ?? 5) - dt) <= 0) {
        monster.slam = 6;
        game.zone(monster, monster.tgt.x, monster.tgt.z, {
          r: 3,
          wait: 1,
          dmg: 190 + game.t * 0.15,
          stun: 0.7,
          k: "koca",
          big: 1,
        });
        monster.cseq = (monster.cseq || 0) + 1;
      }
      return attackTarget(monster, monster.tgt, dt);
    }
    if (Math.hypot(monster.x - h, monster.z - m) > 0.3) {
      monster.path = [[h, m]];
      followPath(monster, dt);
    }
    monster.hp = Math.min(monster.st.hp, monster.hp + monster.st.hp * 0.08 * dt);
  };

  Object.assign(sim, {
    spawnWave,
    stepMinion,
    stepTower,
    stepSummon,
    stepMonster,
  });
}
