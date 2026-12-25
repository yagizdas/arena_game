import { units, unitsById } from "./state.js";
import { lerpAngle } from "../core/math.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { installMovement } from "../engine/movement.js";
import { STATE } from "../render/actors/state-flags.js";

// Guests see the host's game a little late. Their own champion should not feel that: it starts
// walking at once, along the same path the engine will choose, and the host's answer only nudges it.

// anything that takes the legs away from the player: stun, dash, root, march, painting, swallowed...
const HELPLESS = 2 | 32 | 4096 | 8192 | 524288 | 1048576 | 16777216 | 33554432;
const HELPLESS2 = STATE.rifle | STATE.rush | STATE.examining | STATE.patient | STATE.inhale;
const TRANSFORMED = 16384;
const SNAP = 2.4;
// the host needs a tick to act and another one to tell
const HOST_LAG = 0.035;

// the walking part of the engine, with the buildings as its only world
const walk = {
  game: { t: 0, ents: [], zones: [] },
  hasBuff: () => false,
  buffTotal: () => 0,
  isMinion: () => false,
  isStructure: () => true,
};
installMovement(walk);

const clock = () => performance.now() / 1e3;

const ghostOf = (match) =>
  (match.ghost ||= {
    ready: false,
    x: 0,
    z: 0,
    yaw: 0,
    order: null,
    path: [],
    trail: [],
    free: false,
    st: { ms: 5 },
  });

/** The player gave an order: walk before the host confirms it. */
export function predictOrder(match, command) {
  const ghost = ghostOf(match);
  if (!ghost.ready) {
    return;
  }
  if (command.c === "move") {
    ghost.order = { t: "move" };
    walk.walkTo(ghost, command.x, command.z);
  } else if (command.c === "atk") {
    ghost.order = { t: "atk", id: command.id };
    ghost.path = [];
  } else if (command.c === "amove") {
    // stops for whatever comes into range, which only the host knows for sure
    ghost.order = null;
    ghost.path = [];
  } else if (command.c === "stop") {
    ghost.order = { t: "hold" };
    ghost.path = [];
  } else if (command.c === "cast") {
    // a blink ends every walk
    if (command.k === "d") {
      ghost.order = { t: "hold" };
      ghost.path = [];
    }
  }
}

const helpless = (row) => !!(row[9] & HELPLESS || (row[14] || 0) & HELPLESS2) || row[7] <= 0;

/** A new picture from the host: compare where it has us with where we were back then. */
export function correctOwn(match, snapshot, ping) {
  const ghost = ghostOf(match);
  const row = snapshot.e.find((entry) => entry[0] === match.myId);
  const self = snapshot.c[match.info.me];
  const wheels = CHAMPIONS[match.info.roster[match.info.me].champ].wheels && !(row?.[9] & TRANSFORMED);
  if (!row || self.rs > 0) {
    ghost.ready = false;
    return;
  }
  ghost.st.ms = (self.st[14] || 500) / 100;
  ghost.range = (self.st[9] || 20) / 10;
  // the wheelchair has its own way of moving, it follows the newest picture instead
  ghost.free = !helpless(row) && !wheels;
  ghost.server = { x: row[3], z: row[4], yaw: row[6], moving: !!(row[9] & 1), at: clock() };
  if (!ghost.ready) {
    Object.assign(ghost, {
      ready: true,
      x: row[3],
      z: row[4],
      yaw: row[6],
      path: [],
      order: null,
      trail: [],
    });
    return;
  }
  if (!ghost.free) {
    ghost.path = [];
    ghost.trail = [];
    return;
  }
  const then = clock() - ping / 1e3 - HOST_LAG;
  while (ghost.trail.length > 1 && ghost.trail[1][0] <= then) {
    ghost.trail.shift();
  }
  const past = ghost.trail[0];
  if (!past || past[0] > then + 0.05) {
    return;
  }
  const dx = row[3] - past[1];
  const dz = row[4] - past[2];
  const off = Math.hypot(dx, dz);
  const still = !ghost.path.length && !ghost.server.moving;
  // small differences while walking are only timing
  const share = off > SNAP ? 1 : still ? 0.3 : off > 0.25 ? 0.12 : 0;
  if (share) {
    ghost.x += dx * share;
    ghost.z += dz * share;
    for (const point of ghost.trail) {
      point[1] += dx * share;
      point[2] += dz * share;
    }
  }
}

/** Every frame: walk on, then put the drawn champion where the player expects it. */
export function predictOwn(match, unit, dt) {
  const ghost = ghostOf(match);
  if (!unit || !ghost.ready || !ghost.server || unit.hp <= 0) {
    ghost.drawn = null;
    return;
  }
  const { server } = ghost;
  if (ghost.free) {
    ghost.team = unit.team;
    if (ghost.order?.t === "atk") {
      const target = unitsById.get(ghost.order.id);
      if (!target || target.hp <= 0) {
        ghost.order = null;
        ghost.path = [];
      } else {
        const room = { n: 2.9, t: 1.2, b: 1.3, m: 0, s: 0 }[target.kind] ?? 0.2;
        const away = Math.hypot(target.x - ghost.x, target.z - ghost.z);
        if (away <= ghost.range + room) {
          ghost.path = [];
        } else {
          walk.walkTo(ghost, target.x, target.z);
        }
      }
    }
    if (ghost.path.length) {
      walk.game.ents = units.filter((other) => other.kind === "t" || other.kind === "n");
      walk.followPath(ghost, Math.min(dt, 0.1));
    } else {
      const pull = 1 - Math.exp(-dt * 10);
      if (!ghost.order) {
        // no order of our own to follow: go with the host
        ghost.x += (server.x - ghost.x) * pull;
        ghost.z += (server.z - ghost.z) * pull;
      }
      if (!ghost.order || !server.moving) {
        ghost.yaw = lerpAngle(ghost.yaw, server.yaw, pull);
      }
    }
    ghost.trail.push([clock(), ghost.x, ghost.z]);
    if (ghost.trail.length > 240) {
      ghost.trail.splice(0, 120);
    }
  } else {
    // pushed, stunned or driving: the newest known place, not the delayed one
    ghost.x = server.x;
    ghost.z = server.z;
    ghost.yaw = server.yaw;
  }
  // the drawn champion glides to the ghost, so that corrections never look like jumps
  const drawn = (ghost.drawn ||= { x: unit.x, z: unit.z, yaw: unit.yaw });
  if (Math.hypot(ghost.x - drawn.x, ghost.z - drawn.z) > SNAP * 1.6) {
    Object.assign(drawn, { x: ghost.x, z: ghost.z });
  }
  const glide = 1 - Math.exp(-dt * (ghost.free ? 30 : 18));
  drawn.x += (ghost.x - drawn.x) * glide;
  drawn.z += (ghost.z - drawn.z) * glide;
  drawn.yaw = lerpAngle(drawn.yaw, ghost.yaw, glide);
  unit.x = drawn.x;
  unit.z = drawn.z;
  unit.yaw = drawn.yaw;
  if (ghost.free && ghost.order) {
    unit.flags = ghost.path.length ? unit.flags | 1 : unit.flags & ~1;
  }
}
