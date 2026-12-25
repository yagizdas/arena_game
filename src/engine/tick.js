import { ARENA } from "../data/arena.js";
import { BOSSES } from "../data/bosses.js";
import { SUDDEN_DEATH_AT, TICK } from "../data/rules.js";

export function installTick(sim) {
  const {
    game,
    emit,
    addEntity,
    isAlive,
    distance,
    hasBuff,
    isMinion,
    isStructure,
    clampToArena,
    crossesWall,
    ghostUntil,
    dealDamage,
    restoreHp,
    kill,
    directionTo,
    strike,
    distanceToPath,
    stepDash,
    isVisible,
    stepChampion,
    spawnWave,
    stepMinion,
    stepTower,
    stepSummon,
    stepMonster,
    campTimers,
  } = sim;

  game.tick = (dt = TICK) => {
    if (game.over >= 0) {
      return;
    }

    game.t += dt;

    if (game.t >= game.next) {
      spawnWave();
      game.next += 24;
    }

    for (const h of campTimers) {
      if (h.at && game.t >= h.at) {
        h.at = 0;
        const m = game.t / 60;
        const S = 950 + m * 95;
        addEntity({
          kind: "j",
          team: 2,
          tier: (h.tier = game.draw(h.last)),
          buff: BOSSES[h.tier].k,
          camp: h,
          home: h.p,
          x: h.p[0],
          z: h.p[1],
          yaw: 0,
          aseq: 0,
          atk: 0,
          hp: S,
          st: {
            hp: S,
            ad: 46 + m * 4,
            ar: 18,
            as: 0.65,
            ms: 3.7,
            range: 2,
          },
        });
      }
    }

    if (game.baronAt && game.t >= game.baronAt) {
      game.baronAt = 0;
      const h = 3300 + game.t * 2.8;
      addEntity({
        kind: "b",
        tier: (game.bossLook = game.draw(game.bossLook)),
        buff: BOSSES[game.bossLook].k,
        team: 2,
        home: ARENA.PIT,
        x: ARENA.PIT[0],
        z: ARENA.PIT[1],
        yaw: 0,
        aseq: 0,
        atk: 0,
        hp: h,
        st: {
          hp: h,
          ad: 105 + game.t * 0.09,
          ar: 36,
          as: 0.55,
          ms: 3,
          range: 2.6,
        },
      });
      emit("koca", game.bossLook);
    }

    if (game.t > SUDDEN_DEATH_AT) {
      if (!game.rot) {
        game.rot = 1;
        emit("zam");
      }
      const h = [0, 1].map(
        (S) =>
          game.ents.filter((N) => N.kind === "t" && N.team === S).length * 1e3 +
          game.kills[S] +
          game.champs.reduce((N, O) => (O.team === S ? N + O.earned / 1e4 : N), 0),
      );
      const m = (game.t - SUDDEN_DEATH_AT) / 600;
      for (const S of game.ents) {
        if (
          isStructure(S) &&
          S.hp > 0 &&
          ((S.hp -= ((S.st.hp * 2 * m) / 600) * dt * (h[S.team] < h[1 - S.team] ? 1.7 : 1)),
          S.hp <= 0 && kill(S, null),
          game.over >= 0)
        ) {
          return;
        }
      }
    }

    if (game.jobs.length) {
      const h = game.jobs.filter((m) => m.at <= game.t);
      if (h.length) {
        game.jobs = game.jobs.filter((m) => m.at > game.t);
        for (const m of h) {
          m.fn();
        }
      }
    }

    for (const h of game.ents) {
      if (h.atk > 0) {
        h.atk -= dt;
      }
      if (h.pop && (h.pop.t += dt) >= h.pop.d) {
        h.pop = null;
      }
      if (h.buffs.length) {
        const m = [];
        for (const S of [...h.buffs]) {
          S.t -= dt;
          if (S.k === "burn" && (S.next -= dt) <= 0) {
            S.next = 0.5;
            dealDamage(S.src, h, S.v, "dot");
          }
          if (S.t <= 0 && S.boom) {
            m.push(S);
          }
        }
        h.buffs = h.buffs.filter((S) => S.t > 0);
        for (const S of m) {
          if (isAlive(h) || h.kind !== "c") {
            S.boom(h, S.v);
          }
        }
      }
      if (h.dash && isAlive(h)) {
        stepDash(h, dt);
      }
    }

    sim.updateBushes();
    sim.stepPacks();
    sim.stepGuards(dt);

    for (const h of [...game.ents]) {
      if (h.kind === "c") {
        stepChampion(h, dt);
      } else {
        if (h.hp <= 0) {
          continue;
        }
        if (h.kind === "s") {
          stepSummon(h, dt);
        } else if (h.kind === "m") {
          stepMinion(h, dt);
        } else if (h.kind === "t") {
          stepTower(h, dt);
        } else if (h.kind === "j" || h.kind === "b") {
          stepMonster(h, dt);
        }
      }
    }

    const M = game.ents.filter(
      (h) => isAlive(h) && !isStructure(h) && !h.dash && !h.roll && !h.rush && !h.exam,
    );

    for (let h = 0; h < M.length; h++) {
      for (let m = h + 1; m < M.length; m++) {
        const S = M[h];
        const N = M[m];
        const O = N.x - S.x;
        const Ae = N.z - S.z;
        if (Math.abs(O) > 1.6 || Math.abs(Ae) > 1.6) {
          continue;
        }
        const Qe =
          (isMinion(S) || (S.kind === "s" && !S.big)
            ? 0.34
            : S.kind === "b"
              ? 1.3
              : S.kind === "j"
                ? 0.8
                : 0.5) +
          (isMinion(N) || (N.kind === "s" && !N.big)
            ? 0.34
            : N.kind === "b"
              ? 1.3
              : N.kind === "j"
                ? 0.8
                : 0.5);
        const ae = Math.hypot(O, Ae) || 0.01;
        if (ae < Qe) {
          const ge = (Qe - ae) * Math.min(1, dt * 8);
          const Je =
            S.kind === "b"
              ? 0
              : N.kind === "b"
                ? 1
                : isMinion(S) === isMinion(N)
                  ? 0.5
                  : isMinion(S)
                    ? 0.9
                    : 0.1;
          S.x -= (O / ae) * ge * Je;
          S.z -= (Ae / ae) * ge * Je;
          N.x += (O / ae) * ge * (1 - Je);
          N.z += (Ae / ae) * ge * (1 - Je);
        }
      }
    }

    for (const h of M) {
      [h.x, h.z] = clampToArena(h.x, h.z, isMinion(h) ? 0.3 : 0.55, ghostUntil(h));
    }

    for (const h of game.pets) {
      if (game.t >= h.till || (h.orbit !== undefined && h.src.dead)) {
        h.dead = 1;
        continue;
      }
      h.cd -= dt;
      const m = h.orbit === undefined ? h : h.src;
      if (!isAlive(h.tgt) || !isVisible(h, h.tgt) || distance(m, h.tgt) > h.range + 1) {
        const _e = game
          .foes(
            {
              team: h.team,
              x: m.x,
              z: m.z,
            },
            h.range,
          )
          .filter((k) => !hasBuff(k, "invis"));
        h.tgt = _e.find((k) => k.kind === "c") || _e[0] || null;
      }
      const S = h.tgt;
      if (h.fire) {
        if (S) {
          h.yaw = Math.atan2(S.x - h.x, S.z - h.z);
          if (h.cd <= 0) {
            h.cd = h.every;
            game.shots.push({
              id: game.nid++,
              x: h.x,
              z: h.z,
              home: S,
              sp: 20,
              dmg: h.dmg,
              src: h.src,
              team: h.team,
              k: h.fire,
              how: "dot",
              y0: h.y,
            });
          }
        }
        continue;
      }
      const N = h.orbit + game.t * 3;
      const O = S ? S.x + Math.sin(N) * 0.7 : h.src.x + Math.sin(N) * 1.6;
      const Ae = S ? S.z + Math.cos(N) * 0.7 : h.src.z + Math.cos(N) * 1.6;
      const Qe = O - h.x;
      const ae = Ae - h.z;
      const ge = Math.hypot(Qe, ae) || 0.01;
      const Je = Math.min(ge, h.sp * dt);
      h.x += (Qe / ge) * Je;
      h.z += (ae / ge) * Je;
      h.yaw = Math.atan2(Qe, ae);
      if (S && ge < 0.8 && h.cd <= 0) {
        h.cd = h.every;
        const _e = dealDamage(h.src, S, h.dmg, "dot");
        if (h.leech) {
          restoreHp(h.src, _e * h.leech);
        }
      }
    }

    if (game.pets.length) {
      game.pets = game.pets.filter((h) => !h.dead);
    }

    for (const h of game.champs) {
      if (hasBuff(h, "parry") && isAlive(h)) {
        for (const m of game.shots) {
          if (
            m.team !== h.team &&
            m.team < 2 &&
            !m.deco &&
            !m.dead &&
            m.k !== "kule" &&
            Math.hypot(m.x - h.x, m.z - h.z) < 1.9
          ) {
            m.dead = 1;
            game.fx("savur", h.x, h.z, 1.3);
            if (isAlive(m.src) && !isStructure(m.src) && m.src.kind !== "b") {
              game.shots.push({
                id: game.nid++,
                x: h.x,
                z: h.z,
                home: m.src,
                sp: 20,
                dmg: m.dmg,
                src: h,
                team: h.team,
                k: "isinok",
                how: "abi",
              });
            }
          }
        }
      }
    }

    for (const h of [...game.shots]) {
      if (h.deco) {
        h.el += dt;
        const N = Math.min(1, h.el / h.dur);
        h.x = h.sx + (h.tx - h.sx) * N;
        h.z = h.sz + (h.tz - h.sz) * N;
        h.y = 1.2 * (1 - N) + Math.sin(N * Math.PI) * 4;
        if (N >= 1) {
          h.dead = 1;
        }
        continue;
      }
      const m = h.x;
      const S = h.z;
      if (h.home) {
        const N = h.home;
        if (!isAlive(N)) {
          h.dead = 1;
          continue;
        }
        const [O, Ae, Qe] = directionTo(h, N.x, N.z);
        const ae = h.sp * dt;
        h.vx = O;
        h.vz = Ae;
        if (Qe <= ae + 0.3) {
          h.dead = 1;
          dealDamage(h.src, N, h.dmg, h.how);
          if (h.stun && isAlive(N)) {
            game.buff(N, "stun", 1, h.stun);
          }
        } else {
          h.x += O * ae;
          h.z += Ae * ae;
        }
      } else {
        if (h.back || h.to) {
          const O = h.back ? h.src : h.to;
          if (!isAlive(O)) {
            h.dead = 1;
            continue;
          }
          const [Ae, Qe, ae] = directionTo(h, O.x, O.z);
          h.vx = Ae * h.sp;
          h.vz = Qe * h.sp;
          if (h.back && ae < 0.6) {
            h.dead = 1;
            continue;
          }
        }
        const N = h.sp * dt;
        h.x += h.vx * dt;
        h.z += h.vz * dt;
        h.left -= N;
        h.way += N;
        if (h.grow) {
          h.r = Math.min(1.9, h.r + h.grow * N);
          h.size = h.r / 0.8;
        }
        if (h.left <= 0 && !h.back) {
          if (h.ret) {
            h.back = 1;
            h.left = 99;
            h.hit.clear();
            Object.assign(h, h.ret);
          } else {
            h.dead = 1;
          }
        }
        if (Math.abs(h.x) > ARENA.X + 2 || Math.abs(h.z) > 30) {
          h.dead = 1;
        }
        if (h.carry) {
          for (const O of h.hit) {
            if (
              isAlive(O) &&
              O.kind !== "b" &&
              !hasBuff(O, "inv") &&
              Math.hypot(O.x - h.x, O.z - h.z) < h.r + 1
            ) {
              O.x += h.vx * dt * h.carry;
              O.z += h.vz * dt * h.carry;
              O.wind = null;
              [O.x, O.z] = clampToArena(O.x, O.z);
            }
          }
        }
        if (h.pal) {
          for (const O of game.champs) {
            if (
              O !== h.src &&
              O.team === h.team &&
              isAlive(O) &&
              !h.hit.has(O) &&
              Math.hypot(O.x - h.x, O.z - h.z) < h.r + 0.7
            ) {
              h.hit.add(O);
              h.pal(O);
            }
          }
        }
        for (const O of game.ents) {
          if (
            !h.dead &&
            isAlive(O) &&
            O.team !== h.team &&
            !h.hit.has(O) &&
            (!h.champ || O.kind === "c") &&
            !isStructure(O) &&
            !hasBuff(O, "inv") &&
            distanceToPath(O, m, S, h.x, h.z) < h.r + (isMinion(O) ? 0.35 : O.kind === "b" ? 1.3 : 0.5)
          ) {
            h.hit.add(O);
            const Ae = h.dmg * (h.grow ? 1 + Math.min(0.6, h.way * 0.02) : 1);
            if (h.burst) {
              game.circle(h.src, O.x, O.z, h.burst.r, Ae, h.burst);
              h.dead = 1;
              break;
            }
            strike(h.src, O, Ae, h);
            if (h.stick && isAlive(O)) {
              const Qe = h.stick;
              const ae = h.src;
              O.buffs.push({
                k: "paket",
                v: 1,
                t: Qe.t,
                src: ae,
                boom: (ge, Je) =>
                  game.circle(ae, ge.x, ge.z, Qe.r, Qe.dmg * Je, {
                    k: "paket",
                  }),
              });
            }
            if (h.bounce) {
              const Qe = game
                .foes(
                  {
                    team: h.team,
                    x: O.x,
                    z: O.z,
                  },
                  5.5,
                )
                .find((ae) => !h.hit.has(ae) && !hasBuff(ae, "invis"));
              if (Qe) {
                h.bounce--;
                h.to = Qe;
                h.left = 9;
                h.dmg *= 0.88;
                game.fx("sek", O.x, O.z, 0.7);
                continue;
              }
            }
            if (!h.pierce) {
              h.dead = 1;
            }
          }
        }
      }
      if (game.walls && h.k !== "kule" && !h.dead) {
        for (const N of game.zones) {
          if (N.wall && N.team !== h.team && crossesWall(N, m, S, h.x, h.z, 0.1)) {
            h.dead = 1;
            game.fx("sek", h.x, h.z, 0.9);
            break;
          }
        }
      }
    }

    game.shots = game.shots.filter((h) => !h.dead);

    for (const h of [...game.zones]) {
      h.t += dt;
      const m = h.on || (h.follow && h.src);
      if (m) {
        if (m.dead || m.hp <= 0) {
          h.dead = 1;
          if (h.fin && h.on) {
            h.fin();
          }
          continue;
        }
        h.x = m.x;
        h.z = m.z;
      }
      if (h.t > 90) {
        h.dead = 1;
        continue;
      }
      if (h.wall) {
        if (h.t > h.end) {
          h.dead = 1;
        }
        continue;
      }
      if (h.link) {
        const [from, to] = [h.src, h.link];
        const length = distance(from, to);
        if (h.t > h.end || !isAlive(from) || !isAlive(to) || length > h.reach) {
          h.dead = 1;
          h.snap?.();
          continue;
        }
        h.x = (from.x + to.x) / 2;
        h.z = (from.z + to.z) / 2;
        h.r = Math.max(0.3, length / 2);
        h.yaw = Math.atan2(to.x - from.x, to.z - from.z);
        if (h.t >= h.next) {
          h.next += h.every;
          h.pulse();
        }
        continue;
      }
      if (h.line) {
        if (h.t > h.end) {
          h.dead = 1;
        } else if (h.t > h.wait) {
          const dx = Math.sin(h.yaw) * h.r;
          const dz = Math.cos(h.yaw) * h.r;
          for (const S of game.foes(h, h.r + 1)) {
            if (
              distanceToPath(S, h.x - dx, h.z - dz, h.x + dx, h.z + dz) < h.w + 0.35 &&
              (h.touched.get(S) || 0) < game.t
            ) {
              const again = h.touched.has(S);
              h.touched.set(S, game.t + h.every);
              game.fx(h.k + "!", S.x, S.z, 0.8);
              strike(h.src, S, h.dmg * (again ? 0.35 : 1), h);
            }
          }
        }
        continue;
      }
      if (h.pair) {
        if (h.t > h.end) {
          h.dead = 1;
        } else if (h.t > h.wait) {
          for (const S of game.champs) {
            if (
              S.team === h.team &&
              isAlive(S) &&
              S.goal &&
              game.t > (S.portAt || 0) &&
              !S.dash &&
              distance(S, h) < 1.2 &&
              Math.hypot(S.goal[0] - h.x, S.goal[1] - h.z) < 1.4
            ) {
              game.fx("su", S.x, S.z, 1.2);
              S.x = h.pair.x;
              S.z = h.pair.z;
              S.path = [];
              S.order = S.goal = null;
              S.portAt = game.t + 1;
              game.fx("su", S.x, S.z, 1.2);
            }
          }
        }
        continue;
      }
      if (h.trap) {
        if (h.t > h.end) {
          h.dead = 1;
        } else if (h.t > h.wait) {
          const S = game.ents.find(
            (N) =>
              isAlive(N) &&
              distance(N, h) < h.r + 0.4 &&
              (h.pals
                ? N.kind === "c" && N.team === h.team && N.hp < N.st.hp * 0.97
                : (N.kind === "c" || N.kind === "j") &&
                  N.team !== h.team &&
                  !hasBuff(N, "inv") &&
                  !N.dash?.leap),
          );
          if (S) {
            h.dead = 1;
            if (!h.pals) {
              game.fx(h.k, h.x, h.z, 1.2);
            }
            h.fire(S);
          }
        }
        continue;
      }
      if (h.edge) {
        if (h.t > h.end) {
          h.dead = 1;
        } else if (h.t > h.wait) {
          for (const S of game.foes(h, h.r + h.edge)) {
            if (!h.hit.has(S) && Math.abs(distance(S, h) - h.r) < h.edge) {
              h.hit.add(S);
              game.fx(h.k + "!", S.x, S.z, 0.8);
              strike(h.src, S, h.dmg, h);
            }
          }
        }
        continue;
      }
      if (h.chase && h.t > h.wait) {
        const S = game.foes(h, 9).find((N) => N.kind === "c" && !hasBuff(N, "invis"));
        if (S) {
          const [N, O, Ae] = directionTo(h, S.x, S.z);
          const Qe = Math.min(Ae, h.chase * dt);
          h.x += N * Qe;
          h.z += O * Qe;
        }
      }
      if (h.t >= h.next) {
        if (h.fin) {
          h.dead = 1;
          h.fin();
          continue;
        }
        if (h.heal) {
          game.champs.forEach(
            (S) =>
              S.team === h.team && isAlive(S) && distance(S, h) < h.r + 0.3 && game.heal(h.src, S, h.heal),
          );
        }
        if (h.dmg || h.weak) {
          game.circle(h.src, h.x, h.z, h.r, h.dmg, {
            ...h,
            on: undefined,
            k: h.pulse || h.k + "!",
            slowT: h.slowT || 0.8,
          });
        }
        h.next += h.every || 999;
      }
      if (h.t > h.end + 0.02 && h.t >= h.wait) {
        h.dead = 1;
      }
    }

    game.zones = game.zones.filter((h) => !h.dead);
    game.ents = game.ents.filter((h) => h.hp > 0 || h.kind === "c");
  };
}
