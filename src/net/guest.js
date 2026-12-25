import { now } from "../core/time.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { PROTOCOL } from "./config.js";
import { noop } from "./host.js";
import { isLocalLink, joinLocalRoom, joinPeerRoom } from "./rooms.js";
import { decodeSnapshot } from "./snapshot.js";
import { cleanChat, cleanName, cleanText, hasKey } from "./text.js";
import { onTick } from "./ticker.js";
import { cleanCommand, isFiniteNumber, isRowList, isValidSnapshot } from "./validate.js";

const isValidSeat = (seat) =>
  seat &&
  Number.isInteger(seat.id) &&
  typeof seat.name == "string" &&
  hasKey(CHAMPIONS, seat.champ) &&
  (seat.team === 0 || seat.team === 1);

const isValidRoster = (roster) =>
  Array.isArray(roster) &&
  roster.length >= 2 &&
  roster.length <= 10 &&
  roster.every(
    (e) => e && hasKey(CHAMPIONS, e.champ) && (e.team === 0 || e.team === 1) && typeof e.name == "string",
  );

const cleanRoster = (roster) =>
  roster.map((e) => ({
    champ: e.champ,
    team: e.team,
    name: cleanText(e.name, 24) || "?",
    bot: e.bot ? 1 : 0,
  }));

export function joinSession({ code: code, name: name, champ: champ, tok: token, soft: soft }, events) {
  const session = {
    host: false,
    online: true,
    code: code,
    phase: "join",
    ping: 0,
    pings: [],
    me: -1,
    stats: {
      bytes: 0,
      snaps: 0,
      biggest: 0,
    },
  };

  let channel = null;
  let transport = null;
  let snapshot = null;
  let B = 0;
  let closed = false;
  let d = 0;
  let u = 0;
  let w = null;
  let F = false;
  let p = 0;
  let Q = 0;
  let E = 0;

  const fail = (U) => {
    if (!closed) {
      closed = true;
      stopTicker();
      clearTimeout(E);
      transport?.cancel?.();
      channel?.close();
      events.lost?.(U, F);
    }
  };

  const reconnect = (U) => {
    if (!closed) {
      if (!F) {
        return fail(U);
      }
      if (!u) {
        u = now();
      }
      if (now() - u > 25e3 || (U === "nocode" && ++d > 4)) {
        return fail("host");
      }
      events.retry?.();
      E = setTimeout(connect, U === "nocode" ? 2500 : 700);
    }
  };

  const connect = () => {
    if (!closed) {
      transport = (isLocalLink() ? joinLocalRoom : joinPeerRoom)(code, {
        quick: F,
        fail: reconnect,
        link(U) {
          if (closed) {
            return U.close();
          }
          channel = U;
          snapshot = null;
          U.onclose = () => {
            if (channel === U) {
              channel = null;
              reconnect("drop");
            }
          };
          U.onmsg = handleMessage;
          U.send({
            t: "hi",
            v: PROTOCOL,
            name: cleanName(name),
            champ: champ,
            tok: token,
            soft: soft && !F ? 1 : 0,
          });
        },
      });
    }
  };

  function handleMessage(U) {
    if (!closed) {
      if (U.t === "S") {
        try {
          const b = decodeSnapshot(snapshot, U);
          if (!isValidSnapshot(b, B)) {
            throw 0;
          }
          snapshot = {
            ...b,
            ev: [],
          };
          session.stats.snaps++;
          Q = 0;
          events.snap?.(b);
        } catch {
          if (++Q > 60) {
            fail("broken");
          }
        }
      } else if (U.t === "p") {
        session.hostFps = isFiniteNumber(U.f) ? Math.max(0, Math.min(400, U.f)) : 0;
        channel.wireTime?.().then((ms) => (session.wire = ms), noop);
        channel.send({
          t: "q",
          n: isFiniteNumber(U.n) ? U.n : 0,
        });
      } else if (U.t === "q") {
        if (isFiniteNumber(U.n)) {
          const b = now() - U.n;
          if (session.relayed !== !!channel.relayed) {
            session.relayed = !!channel.relayed;
            session.ping = 0;
          }
          if (b >= 0 && b < 2e4) {
            session.ping = session.ping ? session.ping * 0.6 + b * 0.4 : b;
            events.ping?.(session.ping);
          }
        }
      } else if (U.t === "hi" || U.t === "lobby") {
        const b = U.v;
        if (
          !b ||
          !Array.isArray(b.seats) ||
          b.seats.length > 24 ||
          !b.seats.every(isValidSeat) ||
          ![1, 2, 3, 5].includes(b.size) ||
          ![0, 1, 2].includes(b.skill)
        ) {
          return;
        }
        w = {
          code: code,
          size: b.size,
          skill: b.skill,
          map: b.map ? 1 : 0,
          phase: ["play", "over", "select"].includes(b.phase) ? b.phase : "lobby",
          left: isFiniteNumber(b.left) ? Math.max(0, Math.min(120, b.left)) : 0,
          bots: (Array.isArray(b.bots) ? b.bots.slice(0, 10) : [])
            .filter((D) => D && (D.team === 0 || D.team === 1))
            .map((D) => ({ team: D.team, champ: hasKey(CHAMPIONS, D.champ) ? D.champ : null })),
          ready: true,
          you: b.you,
          seats: b.seats.map((D) => ({
            id: D.id,
            name: cleanText(D.name, 24) || "?",
            champ: D.champ,
            team: D.team,
            host: !!D.host,
            on: !!D.on,
            lock: !!D.lock,
            ping: isFiniteNumber(D.ping) ? D.ping : 0,
          })),
        };
        session.phase = w.phase;
        if (U.t === "hi") {
          F = true;
          d = 0;
          u = 0;
          events.joined?.(w);
        }
        events.lobby?.(w);
      } else if (U.t === "start") {
        if (!isValidRoster(U.r) || !Number.isInteger(U.me) || !U.r[U.me]) {
          return;
        }
        B = U.r.length;
        snapshot = null;
        session.me = U.me;
        session.phase = U.over ? "over" : "play";
        events.start?.({
          roster: cleanRoster(U.r),
          me: U.me,
          size: B / 2,
          map: U.map ? 1 : 0,
        });
      } else if (U.t === "roster") {
        if (isValidRoster(U.r) && U.r.length === B) {
          events.roster?.(cleanRoster(U.r));
        }
      } else if (U.t === "pings") {
        if (isRowList(U.a, 10)) {
          session.pings = U.a.map((b) => (isFiniteNumber(b) ? b : 0));
          events.pings?.(session.pings);
        }
      } else if (U.t === "chat") {
        const b = cleanChat(U.s);
        if (b) {
          events.chat?.({
            n: cleanText(U.n, 24) || "?",
            team: U.team === 1 ? 1 : 0,
            s: b,
          });
        }
      } else if (U.t === "slow") {
        events.slow?.();
      } else if (U.t === "note") {
        if (["join", "back", "bot", "left"].includes(U.k)) {
          events.note?.(U.k, cleanText(U.n, 24) || "?");
        }
      } else if (U.t === "back") {
        snapshot = null;
        session.phase = "lobby";
        events.back?.();
      } else if (U.t === "no") {
        fail(["version", "full", "dup", "kicked"].includes(U.why) ? U.why : "broken");
      } else if (U.t === "bye") {
        fail("host");
      }
    }
  }

  const stopTicker = onTick(() => {
    const U = now();
    if (
      channel &&
      (U - p > 1e3 &&
        ((p = U),
        channel.send({
          t: "p",
          n: U,
        })),
      U - channel.heard > (session.phase === "play" ? 7e3 : 11e3))
    ) {
      const b = channel;
      channel = null;
      b.close();
      reconnect("drop");
    }
  });

  Object.assign(session, {
    view: () => w,
    cmd(U) {
      if (session.phase === "play") {
        const b = cleanCommand(U);
        if (b) {
          channel?.send({
            t: "cmd",
            m: b,
          });
        }
      }
    },
    pick(U) {
      champ = U;
      channel?.send({
        t: "pick",
        c: U,
      });
    },
    lock() {
      channel?.send({
        t: "lock",
      });
    },
    side(U) {
      channel?.send({
        t: "side",
        v: U,
      });
    },
    chat(U) {
      U = cleanChat(U);
      if (U) {
        channel?.send({
          t: "chat",
          s: U,
        });
      }
    },
    pause: noop,
    paused: false,
    link: () => channel,
    leave() {
      if (!closed) {
        closed = true;
        stopTicker();
        clearTimeout(E);
        channel?.send({
          t: "bye",
        });
        channel?.close();
        transport?.cancel?.();
      }
    },
  });

  setTimeout(connect, 0);
  return session;
}
