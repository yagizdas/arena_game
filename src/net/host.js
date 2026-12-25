import { now } from "../core/time.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { TICK } from "../data/rules.js";
import { createGame } from "../engine/game.js";
import { PROTOCOL } from "./config.js";
import { createDraft } from "./draft.js";
import { createRoomCode, randomInts } from "./ids.js";
import { createRateLimit } from "./rate-limit.js";
import { hostLocalRoom, hostPeerRoom, isLocalLink } from "./rooms.js";
import { encodeSnapshot } from "./snapshot.js";
import { cleanChat, cleanName, hasKey } from "./text.js";
import { onTick } from "./ticker.js";
import { cleanCommand, isFiniteNumber } from "./validate.js";

const BOT_NAMES = [
  "Simit",
  "Terlik",
  "Kolonya",
  "Çaydanlık",
  "Ayran",
  "Tombala",
  "Şemsiye",
  "Poğaça",
  "Tavla",
  "Battaniye",
  "Kestane",
  "Dolmuş",
  "Leblebi",
  "Mandal",
  "Turşu",
];

export const noop = () => {};

const shuffle = (list) => {
  const e = [...list];
  for (let t = e.length - 1; t > 0; t--) {
    const i = randomInts(1)[0] % (t + 1);
    [e[t], e[i]] = [e[i], e[t]];
  }
  return e;
};

export function hostSession(
  { name: name, champ: champ, size = 1, skill = 1, online = false, team = 0, map: map2 = 0 },
  events,
) {
  const session = {
    host: true,
    online: online,
    code: "",
    ready: !online,
    phase: "lobby",
    size: size,
    skill: skill,
    map: map2 ? 1 : 0,
    ping: 0,
    pings: [],
    stats: {
      bytes: 0,
      snaps: 0,
      biggest: 0,
    },
  };

  let nextSeatId = 1;
  let game = null;
  let draft = null;
  const waiting = () => session.phase === "lobby" || session.phase === "select";
  let roster = [];
  let net = null;
  let stopTicker = noop;
  let accumulator = 0;
  let lastStep = 0;
  let eventQueue = [];
  let p = 0;
  let paused = false;
  let startTimer;
  let closed = false;
  const H = new Set();

  const seats = [
    {
      id: 0,
      name: cleanName(name),
      champ: champ,
      team: team,
      host: 1,
      on: 1,
      slot: -1,
    },
  ];

  const channels = new Set();

  const broadcast = (se, Be) => {
    for (const xe of seats) {
      if (xe.link && xe.link !== Be) {
        xe.link.send(se);
      }
    }
  };

  const lobbyView = (se) => ({
    code: session.code,
    size: session.size,
    skill: session.skill,
    map: session.map,
    phase: session.phase,
    ready: session.ready,
    you: se,
    left: draft ? draft.left(now()) : 0,
    bots: draft ? draft.bots() : [],
    seats: seats
      .filter((Be) => Be.on || waiting())
      .map((Be) => ({
        id: Be.id,
        name: Be.name,
        champ: Be.champ,
        team: Be.team,
        host: Be.host ? 1 : 0,
        on: Be.on ? 1 : 0,
        lock: draft?.locked(Be.id) ? 1 : 0,
        ping: Math.round(Be.ping || 0),
      })),
  });

  const sendLobby = () => {
    for (const se of seats) {
      se.link?.send({
        t: "lobby",
        v: lobbyView(se.id),
      });
    }
    events.lobby?.(lobbyView(0));
  };

  const publicRoster = () =>
    roster.map((se) => ({
      champ: se.champ,
      team: se.team,
      name: se.name,
      bot: se.bot ? 1 : 0,
    }));

  const sendRoster = () => {
    for (const se of seats) {
      se.link?.send({
        t: "roster",
        r: publicRoster(),
      });
    }
    events.roster?.(publicRoster());
  };

  const notice = (se, Be) => {
    broadcast({
      t: "note",
      k: se,
      n: Be,
    });
    events.note?.(se, Be);
  };

  const teamCount = (se) => seats.filter((Be) => Be.team === se).length;

  const uniqueName = (se, Be) => {
    let xe = se;
    let de = 2;
    while (seats.some((me) => me !== Be && me.name === xe) || roster.some((me) => me.name === xe && me.bot)) {
      xe = [...se].slice(0, 13).join("") + " " + de++;
    }
    return xe;
  };

  const freeSlot = () => {
    const se = new Set(seats.filter((me) => me.on).map((me) => me.slot));
    const Be = roster.map((me, Pe) => Pe).filter((me) => roster[me].bot && !se.has(me));
    if (!Be.length) {
      return -1;
    }
    const xe = (me) => roster.filter((Pe) => Pe.team === me && !Pe.bot).length;
    const de = new Set(seats.map((me) => me.slot));
    return Be.sort(
      (me, Pe) => de.has(me) - de.has(Pe) || xe(roster[me].team) - xe(roster[Pe].team) || me - Pe,
    )[0];
  };

  const takeSlot = (se, Be) => {
    se.slot = Be;
    const xe = roster[Be];
    se.team = xe.team;
    se.champ = xe.champ;
    xe.name = se.name;
    xe.bot = false;
    game.setBot(Be, false, se.name);
    se.base = null;
  };

  const startMessage = (se) => ({
    t: "start",
    r: publicRoster(),
    me: se.slot,
    map: session.map,
    size: session.size,
    over: session.phase === "over" ? 1 : 0,
  });

  function handleHello(se, Be) {
    const xe = (Ze) => {
      se.send({
        t: "no",
        why: Ze,
      });
      se.close();
    };

    if (Be.v !== PROTOCOL) {
      return xe("version");
    }

    const de = typeof Be.tok == "string" && /^[a-z0-9]{12,30}$/.test(Be.tok) ? Be.tok : null;

    if (!de) {
      return xe("version");
    }

    if (H.has(de)) {
      return xe("kicked");
    }

    let me = seats.find((Ze) => Ze.tok === de);
    let Pe = false;

    if (me?.on && Be.soft) {
      return xe("dup");
    }

    if (me?.on) {
      const Ze = me.link;
      me.link = null;
      Ze?.send({
        t: "no",
        why: "dup",
      });
      Ze?.close();
      Pe = true;
    } else if (me) {
      Pe = true;
    }

    if (!me) {
      if (waiting()) {
        const Ze = teamCount(0) <= teamCount(1) ? 0 : 1;
        const Fe = teamCount(Ze) < session.size ? Ze : 1 - Ze;
        if (teamCount(Fe) >= session.size) {
          return xe("full");
        }
        me = {
          id: nextSeatId++,
          tok: de,
          team: Fe,
          slot: -1,
        };
      } else {
        const Ze = freeSlot();
        if (Ze < 0) {
          return xe("full");
        }
        for (const Fe of [...seats]) {
          if (!Fe.on && Fe.slot === Ze) {
            seats.splice(seats.indexOf(Fe), 1);
          }
        }
        me = {
          id: nextSeatId++,
          tok: de,
          team: 0,
          slot: Ze,
        };
      }
      me.champ = hasKey(CHAMPIONS, Be.champ) ? Be.champ : Object.keys(CHAMPIONS)[0];
      seats.push(me);
    }

    me.name = uniqueName(cleanName(Be.name), me);
    me.on = 1;
    me.link = se;
    me.base = null;
    me.ping = 0;
    se.seat = me;
    clearTimeout(se.wait);

    if (!waiting()) {
      takeSlot(me, me.slot);
    }
    draft?.balance(now());

    se.send({
      t: "hi",
      v: lobbyView(me.id),
    });

    sendLobby();

    if (!waiting()) {
      se.send(startMessage(me));
      sendRoster();
      if (session.phase === "over" && fe) {
        se.send({
          t: "S",
          f: fe,
        });
      }
    }

    notice(Pe ? "back" : "join", me.name);
  }

  function dropSeat(se) {
    channels.delete(se);
    const Be = se.seat;
    if (!(!Be || Be.link !== se)) {
      Be.link = null;
      Be.on = 0;
      Be.base = null;
      if (waiting()) {
        seats.splice(seats.indexOf(Be), 1);
        draft?.balance(now());
      } else if (roster[Be.slot]) {
        const xe = roster[Be.slot];
        xe.bot = true;
        xe.name = [...Be.name].slice(0, 12).join("") + " (bot)";
        game.setBot(Be.slot, true, xe.name);
        sendRoster();
      }
      notice(session.phase === "play" ? "bot" : "left", Be.name);
      sendLobby();
    }
  }

  function relayChat(se, Be) {
    const xe = cleanChat(Be);
    if (!xe) {
      return;
    }
    const de = {
      t: "chat",
      n: se.name,
      team: se.team,
      s: xe,
    };
    broadcast(de);
    events.chat?.(de);
  }

  function handleMessage(se, Be) {
    const xe = se.seat;

    if (!se.may()) {
      if (++se.bad > 900) {
        se.close();
        dropSeat(se);
      }
      return;
    }

    if (!xe) {
      if (Be.t === "hi") {
        handleHello(se, Be);
      }
      return;
    }

    if (xe.link === se) {
      if (Be.t === "cmd") {
        if (session.phase === "play" && xe.slot >= 0) {
          const de = cleanCommand(Be.m);
          if (de) {
            game.cmd(xe.slot, de);
          }
        }
      } else if (Be.t === "p") {
        se.send({
          t: "q",
          n: isFiniteNumber(Be.n) ? Be.n : 0,
        });
      } else if (Be.t === "q") {
        if (isFiniteNumber(Be.n)) {
          const de = now() - Be.n;
          if (de >= 0 && de < 2e4) {
            xe.ping = xe.ping ? xe.ping * 0.6 + de * 0.4 : de;
          }
        }
      } else if (Be.t === "pick") {
        choose(xe, Be.c);
      } else if (Be.t === "lock") {
        lockIn(xe);
      } else if (Be.t === "side") {
        if (
          session.phase === "lobby" &&
          (Be.v === 0 || Be.v === 1) &&
          Be.v !== xe.team &&
          teamCount(Be.v) < session.size
        ) {
          xe.team = Be.v;
          sendLobby();
        }
      } else if (Be.t === "chat") {
        if (se.mayChat()) {
          relayChat(xe, Be.s);
        } else {
          se.send({
            t: "slow",
          });
        }
      } else if (Be.t === "bye") {
        se.close();
        dropSeat(se);
      }
    }
  }

  function choose(seat, champ) {
    if (session.phase === "lobby" ? hasKey(CHAMPIONS, champ) : draft?.canPick(seat, champ)) {
      seat.champ = champ;
      sendLobby();
    }
  }

  function lockIn(seat) {
    if (draft?.lock(seat)) {
      sendLobby();
    }
  }

  const acceptChannel = (se) => {
    channels.add(se);
    se.bad = 0;
    se.may = createRateLimit(60, 140);
    se.mayChat = createRateLimit(0.7, 4);
    se.wait = setTimeout(() => {
      if (!se.seat) {
        se.close();
        channels.delete(se);
      }
    }, 8e3);
    se.onmsg = (Be) => handleMessage(se, Be);
    se.onclose = () => dropSeat(se);
  };

  if (online) {
    let se = 0;
    const Be = () => {
      session.code = createRoomCode();
      net = (isLocalLink() ? hostLocalRoom : hostPeerRoom)(session.code, {
        link: acceptChannel,
        ready() {
          if (closed) {
            return;
          }
          const xe = !session.ready;
          session.ready = true;
          if (xe) {
            sendLobby();
          }
        },
        fail(xe) {
          if (!closed) {
            if (xe === "taken" && se++ < 4) {
              return Be();
            }
            events.lost?.(xe);
          }
        },
      });
    };
    Be();
  }

  let fe = null;
  let lastPingAt = 0;

  stopTicker = onTick(() => {
    const se = now();

    if (se - lastPingAt > 2e3) {
      lastPingAt = se;
      for (const de of [...channels]) {
        if (se - de.heard > (session.phase === "play" ? 7e3 : 11e3)) {
          de.close();
          if (de.seat) {
            dropSeat(de);
          } else {
            channels.delete(de);
          }
        } else if (de.seat) {
          de.send({
            t: "p",
            n: se,
            f: Math.round(session.fps || 0),
          });
        }
      }
      if (!waiting()) {
        session.pings = roster.map((de, me) =>
          Math.round(seats.find((Pe) => Pe.on && Pe.slot === me)?.ping || 0),
        );
        broadcast({
          t: "pings",
          a: session.pings,
        });
        events.pings?.(session.pings);
      } else if (channels.size) {
        events.lobby?.(lobbyView(0));
      }
    }

    if (draft) {
      const moved = draft.step(se);
      if (moved === "done") {
        beginMatch(draft.bots());
      } else if (moved) {
        sendLobby();
      }
      return;
    }

    if (session.phase !== "play" || !game) {
      return;
    }

    accumulator = Math.min(0.3, accumulator + (se - lastStep) / 1e3);
    lastStep = se;

    if (paused) {
      accumulator = 0;
      return;
    }

    let Be = 0;

    while (accumulator >= TICK) {
      game.tick(TICK);
      accumulator -= TICK;
      Be++;
    }

    if (!Be) {
      return;
    }

    const xe = game.snap();
    xe.k = [...xe.k];

    for (const de of xe.c) {
      de.i = [...de.i];
    }

    fe = {
      ...xe,
      ev: [],
    };

    events.snap?.(xe);
    p += Be;
    eventQueue.push(...xe.ev);

    if (eventQueue.length > 700) {
      eventQueue = eventQueue.slice(-700);
    }

    if (p >= (seats.length > 6 ? 2 : 1) || game.over >= 0) {
      p = 0;
      const de = {
        ...xe,
        ev: eventQueue,
      };
      const me = session.base;
      const Pe = [];
      eventQueue = [];
      for (const Ze of seats) {
        if (Ze.link) {
          if (Ze.link.buffered() > 2e5) {
            Ze.base = null;
          } else {
            Pe.push(Ze);
          }
        }
      }
      if (Pe.length) {
        const [Ze, Fe] = encodeSnapshot(me, de);
        const P = {
          t: "S",
          f: {
            ...Fe,
            ev: de.ev,
          },
        };
        Fe.ev = [];
        for (const he of Pe) {
          he.link.send(me && he.base === me ? Ze : P);
          he.base = Fe;
        }
        session.base = Fe;
        const ie = JSON.stringify(Ze).length;
        session.stats.bytes += ie;
        session.stats.snaps++;
        session.stats.biggest = Math.max(session.stats.biggest, ie);
      } else {
        session.base = null;
      }
    }

    if (game.over >= 0) {
      session.phase = "over";
      sendLobby();
    }
  });

  function beginMatch(bots) {
    const Be = shuffle(BOT_NAMES);
    const xe = Object.keys(CHAMPIONS);
    const chosen = [0, 1].map((team) =>
      bots
        .filter((bot) => bot.team === team && bot.champ)
        .map((bot) => bot.champ)
        .reverse(),
    );
    draft = null;
    roster = [];

    for (const de of [0, 1]) {
      const me = seats.filter((Ze) => Ze.team === de);
      const Pe = shuffle(xe.filter((Ze) => !me.some((Fe) => Fe.champ === Ze)));
      for (let Ze = 0; Ze < session.size; Ze++) {
        const Fe = me[Ze];
        if (Fe) {
          Fe.slot = roster.length;
          roster.push({
            champ: Fe.champ,
            team: de,
            name: Fe.name,
            bot: false,
          });
        } else {
          roster.push({
            champ: chosen[de].pop() || Pe.pop() || xe[Ze % xe.length],
            team: de,
            name: Be.pop() + " (bot)",
            bot: true,
          });
        }
      }
    }

    game = createGame(
      roster.map((de) => ({
        ...de,
      })),
      {
        skill: session.skill,
        seed: startTimer,
      },
    );

    if (__DEBUG__) {
      window.arenaGame = game;
    }
    session.phase = "play";
    session.base = null;
    accumulator = 0;
    lastStep = now();
    eventQueue = [];
    p = 0;
    paused = false;

    session.stats = {
      bytes: 0,
      snaps: 0,
      biggest: 0,
      at: lastStep,
    };

    for (const de of seats) {
      de.base = null;
      de.link?.send(startMessage(de));
    }

    sendLobby();

    events.start?.({
      roster: publicRoster(),
      me: seats[0].slot,
      size: session.size,
      map: session.map,
    });
  }

  Object.assign(session, {
    view: () => lobbyView(0),
    slot: () => seats[0].slot,
    pick(se) {
      choose(seats[0], se);
    },
    lock() {
      lockIn(seats[0]);
    },
    rename(se) {
      seats[0].name = uniqueName(cleanName(se), seats[0]);
      sendLobby();
    },
    side(se) {
      if (session.phase === "lobby" && se !== seats[0].team && teamCount(se) < session.size) {
        seats[0].team = se;
        sendLobby();
      }
    },
    config(se) {
      if (session.phase === "lobby") {
        if ([1, 2, 3, 5].includes(se.size) && Math.max(teamCount(0), teamCount(1)) <= se.size) {
          session.size = se.size;
        }
        if ([0, 1, 2].includes(se.skill)) {
          session.skill = se.skill;
        }
        if ([0, 1].includes(se.map)) {
          session.map = se.map;
        }
        sendLobby();
      }
    },
    kick(se) {
      const Be = seats.find((de) => de.id === se && !de.host);
      if (!Be) {
        return;
      }
      H.add(Be.tok);
      const xe = Be.link;
      xe?.send({
        t: "no",
        why: "kicked",
      });
      if (xe) {
        dropSeat(xe);
        xe.close();
      }
    },
    /** Opens champion select; the match follows when everybody is locked in or time is up. */
    start(options) {
      if (session.phase !== "lobby") {
        return;
      }
      session.phase = "select";
      draft = createDraft({
        size: session.size,
        people: () => seats.filter((seat) => seat.on),
        random: () => randomInts(1)[0] / 2 ** 32,
        now: now(),
        ...options,
      });
      sendLobby();
    },
    cmd(se) {
      if (session.phase === "play" && !paused) {
        const Be = cleanCommand(se);
        if (Be) {
          game.cmd(seats[0].slot, Be);
        }
      }
    },
    chat(se) {
      relayChat(seats[0], se);
    },
    pause(se) {
      if (!online) {
        paused = se;
      }
    },
    get paused() {
      return paused;
    },
    toLobby() {
      for (const se of [...seats]) {
        if (!se.on) {
          seats.splice(seats.indexOf(se), 1);
        }
      }
      for (const se of seats) {
        se.slot = -1;
      }
      session.phase = "lobby";
      draft = null;
      game = null;
      roster = [];
      sendLobby();
      events.back?.();
      broadcast({
        t: "back",
      });
    },
    leave() {
      if (!closed) {
        closed = true;
        broadcast({
          t: "bye",
        });
        stopTicker();
        for (const se of channels) {
          se.close();
        }
        net?.close();
      }
    },
    seed(se) {
      startTimer = se;
    },
  });

  setTimeout(sendLobby, 0);
  return session;
}
