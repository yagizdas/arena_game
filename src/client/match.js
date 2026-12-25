import { PerspectiveCamera, Scene } from "three";
import { playTrack } from "../audio/music.js";
import { updateCamera } from "./camera.js";
import { resize } from "./frame.js";
import { saveMatch } from "./history.js";
import { resetInput } from "./input.js";
import { showView } from "./menu.js";
import { correctOwn, predictOwn } from "./predict.js";
import { app, lastSeen, settings, units, unitsById } from "./state.js";
import { createAimMarkers } from "./targeting.js";
import { $, REDUCED_MOTION, bodyEl, rootEl } from "../core/dom.js";
import { clamp, lerpAngle } from "../core/math.js";
import { now, sleep } from "../core/time.js";
import { ARENA } from "../data/arena.js";
import { LOOKS } from "../data/looks.js";
import { createActors } from "../render/actors/index.js";
import { STATE } from "../render/actors/state-flags.js";
import { createBuildings } from "../render/buildings/index.js";
import { world } from "../render/current-map.js";
import { createEffects } from "../render/effects/index.js";
import { createCommentary } from "./commentary.js";
import { hushAnnouncer } from "../audio/announcer.js";
import { applyDaylight } from "../render/environment.js";
import { createMap } from "../render/map/index.js";
import { MINION_FIGURE } from "../render/minion/data.js";
import { drawingBoard } from "../ui/drawing-board.js";

export async function startMatch(info) {
  endMatch(true);
  app.mode = "game";
  if (app.view === "select") {
    showView(app.session?.online ? "room" : "home");
  }
  bodyEl.classList.add("playing");
  rootEl.classList.remove("cut");
  app.hud.hint("");
  $("#menu").hidden = true;
  $("#hud").hidden = false;

  for (const o of ["#help", "#msg", "#pause", "#end"]) {
    $(o).hidden = true;
  }

  const loadingEl = $("#load");
  loadingEl.hidden = false;
  loadingEl.classList.remove("off");
  loadingEl.lastElementChild.textContent = world.currentMap ? "Kampüs kuruluyor" : "Sahne kuruluyor";
  const myTeam = info.roster[info.me].team;

  const i = (app.match = {
    info: info,
    buf: [],
    cur: null,
    off: null,
    rt: 0,
    jit: 0,
    step: 0.033,
    delay: app.session.host ? 0.05 : 0.1,
    lock: settings.cam || app.touch,
    fx: null,
    cx: myTeam ? ARENA.F : -ARENA.F,
    cz: 0,
    fz: 0,
    zoom: app.portrait ? 1.12 : 1,
    over: -1,
    t: 0,
    aim: null,
    amove: false,
    clicks: [],
    easy: 0,
  });

  world.currentMap = info.map ? 1 : 0;
  app.hud.online = !!app.session.online;
  app.hud.start(info);
  resize();
  document.activeElement?.blur?.();
  await sleep(60);

  if (app.match !== i) {
    return;
  }

  if (app.stage && app.stage.mapN !== world.currentMap) {
    app.stage.map.dispose();
    app.stage = null;
  }

  if (!app.stage) {
    const o = new Scene();
    const a = new PerspectiveCamera(35, 1, 0.5, 260);
    const c = Math.min(app.viewWidth, app.viewHeight) < 560 ? 0.6 : 1;
    app.stage = {
      scene: o,
      mapN: world.currentMap,
      cam: a,
      map: createMap(o, {
        still: REDUCED_MOTION,
        density: c,
      }),
      aim: createAimMarkers(o),
    };
  }

  const champs = [...new Set(info.roster.map((o) => o.champ))];

  const actors = await createActors(app.stage.scene, MINION_FIGURE, {
    still: REDUCED_MOTION,
    aniso: app.anisotropy,
    champs: champs,
  });

  if (app.match !== i) {
    actors.dispose?.();
    return;
  }

  Object.assign(i, {
    actors: actors,
    build: createBuildings(app.stage.scene, {
      still: REDUCED_MOTION,
    }),
    commentary: createCommentary({ roster: info.roster, me: info.me, hud: app.hud }),
    fx: createEffects(app.stage.scene, {
      still: REDUCED_MOTION,
      looks: LOOKS || {
        shots: {},
        zones: {},
      },
      camera: app.stage.cam,
      me: () => app.match && [app.match.myId, app.match.info.me],
    }),
  });

  i.fx.sound.on = settings.snd;
  i.fx.team = myTeam;
  i.fx.sound.prepare(champs);

  if (app.gestured) {
    i.fx.sound.wake();
  }

  updateCamera(i, 0, true);

  try {
    await app.renderer.compileAsync(app.stage.scene, app.stage.cam);
  } catch {}

  actors.setCamera?.(app.stage.cam);

  if (app.match === i) {
    i.live = true;
    resize();
    loadingEl.classList.add("off");
    setTimeout(
      () => {
        if (loadingEl.classList.contains("off")) {
          loadingEl.hidden = true;
        }
      },
      REDUCED_MOTION ? 0 : 500,
    );
    app.hud.say(myTeam ? "Kırmızı takımdasın" : "Mavi takımdasın", "t" + myTeam, 2200);
  }
}

export function endMatch(keepAudio) {
  hushAnnouncer();
  if (app.match) {
    app.match.actors?.dispose?.();
    app.match.build?.dispose?.();
    app.match.fx?.dispose?.();
    app.stage?.aim.off();
    app.match = null;
  }
  units.length = 0;
  unitsById.clear();
  lastSeen.clear();
  if (!keepAudio) {
    app.hud?.stop();
    app.hud?.hint("");
    app.mode = "menu";
    drawingBoard?.close();
    playTrack("menu");
    bodyEl.classList.remove("playing");
    $("#hud").hidden = true;
    $("#menu").hidden = false;
    $("#load").hidden = true;
    for (const e of ["#pause", "#end", "#board", "#shop", "#help", "#history", "#friends"]) {
      $(e).hidden = true;
    }
    if (app.lobby) {
      applyDaylight(app.lobby.w, 0.5);
      resize();
    }
  }
}

export function receiveSnapshot(snapshot) {
  const e = app.match;
  if (!e) {
    return;
  }
  const t = now() / 1e3 - snapshot.t;
  if (e.off === null || Math.abs(t - e.off) > 0.6) {
    e.off = t;
  } else {
    e.jit += (Math.abs(t - e.off) - e.jit) * 0.05;
    e.step += (Math.min(0.1, snapshot.t - (e.buf.at(-1)?.s.t ?? snapshot.t - 0.033)) - e.step) * 0.05;
    e.off += (t - e.off) * (t < e.off ? 0.4 : 0.02);
  }
  e.buf.push({
    s: snapshot,
    m: null,
  });
  if (!app.session?.host) {
    correctOwn(e, snapshot, app.session?.ping || 0);
  }
  if (e.buf.length > 120) {
    e.buf.splice(0, e.buf.length - 60);
  }
}

const entitiesById = (sample) => sample.m || (sample.m = new Map(sample.s.e.map((e) => [e[0], e])));
const UNIT_KINDS = "cmtnjbs";

export function interpolate(dt) {
  const match2 = app.match;
  const buffer = match2.buf;

  if (!buffer.length) {
    return null;
  }

  if (!app.session?.host) {
    // others are drawn as little in the past as the line allows
    const p = clamp(match2.step * 1.3 + match2.jit * 2.5, 0.05, 0.3);
    match2.delay += (p - match2.delay) * Math.min(1, dt);
  }

  const newest = buffer.at(-1).s.t;
  const target = Math.min(now() / 1e3 - match2.off - match2.delay, newest);

  if (!match2.cur) {
    match2.rt = target;
    match2.cur = buffer[0];
  }

  const drift = target - match2.rt;

  if (Math.abs(drift) > 0.5) {
    match2.rt = target;
  } else {
    match2.rt = Math.min(
      newest,
      match2.rt + dt * (app.session?.paused ? 0 : 1 + clamp(drift * 4, -0.3, 0.3)),
    );
  }

  if (match2.cur !== buffer[0]) {
    match2.cur = buffer[0];
  }

  let o = 0;

  while (buffer.length > 1 && buffer[1].s.t <= match2.rt + 1e-4) {
    buffer.shift();
    match2.cur = buffer[0];
    const p = buffer.length > 24;
    for (const Q of match2.cur.s.ev) {
      if (!p || !["h", "cast", "cone", "fx"].includes(Q[0])) {
        handleEvent(Q);
      }
    }
    if (app.match !== match2 || ++o > 200) {
      break;
    }
  }

  const current = match2.cur;
  const next = buffer[1] || current;
  const span = next.s.t - current.s.t;
  const blend = span > 0 ? clamp((match2.rt - current.s.t) / span) : 0;
  const nextById = entitiesById(next);
  const myTeam = match2.info.roster[match2.info.me].team;
  const maxStep = 32 * span + 0.7;
  const seen = new Set();
  units.length = 0;

  for (const p of current.s.e) {
    const Q = nextById.get(p[0]) || p;
    const E = p[0];
    let x = lastSeen.get(E);
    if (!x) {
      x = {
        id: E,
        kind: UNIT_KINDS[p[1]],
        team: p[2],
        me: false,
        name: "",
        champ: null,
        lvl: 1,
      };
      lastSeen.set(E, x);
    }
    seen.add(E);
    const G = Math.hypot(Q[3] - p[3], Q[4] - p[4]) > maxStep ? 0 : blend;
    x.x = p[3] + (Q[3] - p[3]) * G;
    x.z = p[4] + (Q[4] - p[4]) * G;
    x.y = p[5] + (Q[5] - p[5]) * G;
    x.yaw = lerpAngle(p[6], Q[6], G);
    x.hp = p[7];
    x.max = p[8] || 1;
    x.flags = p[9];
    x.aseq = p[10];
    x.cseq = p[13];
    x.fx2 = p[14] || 0;
    x.shield = p[12];
    x.big = !!(p[9] & 128);
    x.rng = !!(p[9] & 256);
    x.slot = x.kind === "c" ? p[11] : -1;
    x.tier = x.kind === "c" ? 0 : p[11];
    if (x.kind === "c") {
      const H = match2.info.roster[p[11]];
      x.champ = H.champ;
      x.name = H.name;
      x.me = p[11] === match2.info.me;
      x.lvl = current.s.c[p[11]].l;
      if (x.me) {
        match2.myId = E;
      }
    }
    // invisible, or standing in a bush where nobody of my team can see
    if ((x.flags & 4 || x.fx2 & STATE.hidden) && x.team !== myTeam) {
      unitsById.delete(E);
      continue;
    }
    units.push(x);
    unitsById.set(E, x);
  }

  for (const p of lastSeen.keys()) {
    if (!seen.has(p)) {
      lastSeen.delete(p);
      unitsById.delete(p);
    }
  }

  if (!app.session?.host) {
    predictOwn(match2, unitsById.get(match2.myId), dt);
  }

  const F = (p) => {
    const Q = next === current ? null : new Map(next.s[p].map((E) => [E[0], E]));
    return current.s[p].map((E) => {
      const x = Q?.get(E[0]);
      if (!x) {
        return E;
      }
      const G = E.slice();
      G[3] += (x[3] - E[3]) * blend;
      G[4] += (x[4] - E[4]) * blend;
      if (p === "s") {
        G[5] = lerpAngle(E[5], x[5], blend);
      } else {
        G[6] += (x[6] - E[6]) * blend;
      }
      return G;
    });
  };

  return {
    ...current.s,
    t: match2.rt,
    s: F("s"),
    z: F("z"),
  };
}

function handleEvent(event) {
  const e = app.match;
  e.actors?.event(event);
  e.build?.event(event);
  e.fx?.event(event, units);
  app.hud.event(event, unitsById);
  e.commentary?.event(event, units, e.cur?.s?.t ?? e.t);
  if (event[0] === "over" && e.over < 0) {
    e.over = event[1];
    const t = event[1] === e.info.roster[e.info.me].team;
    app.hud.say({ title: t ? "Victory" : "Defeat", big: true, en: true }, t ? "won" : "lost", 5200, true);
    saveMatch(e, t);
    const i = unitsById.size && units.find((n) => n.kind === "n" && n.team !== event[1]);
    if (i) {
      e.lock = false;
      e.endAt = [i.x, i.z];
    }
    resetInput();
    setTimeout(() => {
      if (app.match === e) {
        showResults(t);
      }
    }, 5600);
  }
}

function showResults(winner) {
  const e = app.match.cur?.s;
  const t = e?.c[app.match.info.me];
  const i = Math.max(1, Math.round((e?.t || 0) / 60));
  app.hud.shop(false);
  app.hud.board(false);
  $("#pause").hidden = true;
  const n = $("#end");
  n.className = "panel dlg " + (winner ? "won" : "lost");
  n.querySelector("h2").lang = "en";
  n.querySelector("h2").textContent = winner ? "Victory" : "Defeat";
  $("#endsay").textContent =
    (winner
      ? world.currentMap
        ? "Rakip kampüs yaz tatiline girdi."
        : "Rakip Bilgi’nin ışıkları söndü."
      : world.currentMap
        ? "Bizim kampüs yaz tatiline girdi."
        : "Bizim Bilgi’nin ışıkları söndü.") +
    ` Maç ${i} dakika sürdü` +
    (t ? `, sen ${t.kda.join("/")} yaptın.` : ".");
  app.hud.table($("#endboard"), e, true);
  saveMatch(app.match, winner);
  $("#e-again").textContent = app.session?.online ? "Lobiye dön" : "Tekrar oyna";
  n.hidden = false;
  $("#e-again").focus({
    preventScroll: true,
  });
}

export function togglePause(open) {
  if (!app.match || app.match.over >= 0) {
    return;
  }
  const e = $("#pause");
  e.hidden = !open;
  app.session?.pause(open);
  $("#pausesay").textContent = app.session?.online
    ? "Online maç durmaz, sen buradayken herkes oynuyor."
    : "Oyun durdu, millet seni bekliyor.";
  $("#p-lobby").hidden = !(app.session?.online && app.session.host);
  if (open) {
    app.hud.shop(false);
    resetInput();
    e.querySelector("h2").focus({
      preventScroll: true,
    });
  } else {
    document.activeElement?.blur?.();
  }
}
