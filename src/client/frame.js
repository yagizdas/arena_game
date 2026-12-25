import { playMatchMusic } from "../audio/music.js";
import { screenToGround, updateCamera, worldToScreen } from "./camera.js";
import { addClickMarker, isPenSpell, rightClick, sendCommand } from "./commands.js";
import { isOverlayOpen, joystick } from "./input.js";
import { drawLobby } from "./lobby.js";
import { interpolate } from "./match.js";
import { app, overlay, overlayCanvas, pointer, settings, units, unitsById } from "./state.js";
import { drawIndicators, nearestTarget, unitAt } from "./targeting.js";
import { REDUCED_MOTION, rootEl } from "../core/dom.js";
import { clamp } from "../core/math.js";
import { now } from "../core/time.js";
import { ARENA, WALL_SEGMENTS, bushAt } from "../data/arena.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { environment } from "../render/environment.js";
import { VIEW, screenToWorld } from "../render/view.js";
import { drawingBoard } from "../ui/drawing-board.js";
import { drawPenStroke } from "../ui/pen-spells.js";

function updatePlayerInput(match, me, dt) {
  const now2 = now();
  match.hover = !app.touch && pointer.in && !isOverlayOpen() ? unitAt(pointer.x, pointer.y) : null;
  const cursor = match.aim || match.amove ? "crosshair" : match.hover ? "pointer" : "default";

  if (overlayCanvas.$c !== cursor) {
    overlayCanvas.style.cursor = overlayCanvas.$c = cursor;
  }

  if (pointer.r && now2 - pointer.sent > 140 && !isOverlayOpen()) {
    pointer.sent = now2;
    rightClick(pointer.x, pointer.y, true);
  }

  if (joystick.on && me && now2 - joystick.sent > 95 && Math.hypot(joystick.x, joystick.y) > 0.22) {
    joystick.sent = now2;
    const s = Math.hypot(joystick.x, joystick.y);
    const [dirX, dirZ] = screenToWorld(joystick.x / s, joystick.y / s);
    const o = me.x + dirX * 3;
    const a = (d, u) => WALL_SEGMENTS.every(([w, F]) => d < w - u || d > F + u);
    let c = me.z + dirZ * 3;
    const r = me.z < ARENA.WZ;
    const B = c < ARENA.WZ;
    if (!(a(o, 0.2) && a(me.x, 0.3)) && (r !== B || Math.abs(c - ARENA.WZ) < ARENA.WT + 0.56)) {
      c = ARENA.WZ + (r ? -1 : 1) * (ARENA.WT + 0.57);
    }
    sendCommand({
      c: "move",
      x: o,
      z: c,
    });
  }

  if (match.hit && me && now2 - match.hitAt > 240) {
    const s = CHAMPIONS[me.champ].range + 4.5;
    const o =
      nearestTarget(me.x, me.z, 0, s - 1, (a) => a.kind === "c") ||
      nearestTarget(me.x, me.z, 0, s, (a) => a.kind === "m" && a.hp < 90) ||
      nearestTarget(me.x, me.z, 0, s);
    if (o) {
      if (o.id !== match.hitId || now2 - match.hitAt > 900) {
        sendCommand({
          c: "atk",
          id: o.id,
        });
        match.hitAt = now2;
        if (o.id !== match.hitId) {
          addClickMarker(o.x, o.z, "#ff4b3a", o.kind === "t" ? 1.9 : o.kind === "n" ? 3.4 : 1);
        }
        match.hitId = o.id;
      }
    } else if (!joystick.on) {
      sendCommand({
        c: "amove",
        x: me.x + (me.team ? -5 : 5),
        z: me.z,
      });
      match.hitAt = now2 + 400;
    }
  } else if (!match.hit) {
    match.hitId = 0;
  }

  if (
    !match.lock &&
    !match.center &&
    !match.peek &&
    !match.endAt &&
    !app.touch &&
    pointer.in &&
    !isOverlayOpen() &&
    !app.hud.shopOpen()
  ) {
    const o = 27 * dt;
    const [panX, panZ] = screenToWorld(
      (pointer.x > app.viewWidth - 22) - (pointer.x < 22),
      (pointer.y > app.viewHeight - 22) - (pointer.y < 22),
    );
    match.cx += panX * o;
    match.cz += panZ * o;
  }
}

export function resize() {
  app.viewWidth = innerWidth;
  app.viewHeight = innerHeight;
  app.portrait = app.viewWidth / app.viewHeight < 0.8;
  app.touch = matchMedia("(hover:none) and (pointer:coarse)").matches || false;
  rootEl.classList.toggle("touch", app.touch);
  rootEl.classList.toggle("tall", app.portrait);
  app.maxPixelRatio = Math.min(devicePixelRatio || 1, 1.75);
  app.pixelRatio = Math.min(app.pixelRatio, app.maxPixelRatio);
  app.renderer.setPixelRatio(app.pixelRatio);
  app.renderer.setSize(app.viewWidth, app.viewHeight, false);
  overlayCanvas.width = app.viewWidth * app.maxPixelRatio;
  overlayCanvas.height = app.viewHeight * app.maxPixelRatio;
  overlay.setTransform(app.maxPixelRatio, 0, 0, app.maxPixelRatio, 0, 0);
  if (app.mode === "game") {
    app.hud?.sizeMap(app.maxPixelRatio);
  }
}

/**
 * Watches the frame rate and trades looks for speed. A frame that takes long also holds up the
 * messages of the other players, so an online match gives in earlier than one against bots.
 */
function keepSmooth(match, delta) {
  countedFrames++;
  if (delta > (app.session?.online ? 0.0205 : 0.024)) {
    slowFrames++;
  }
  if (delta < 0.0175) {
    fastFrames++;
  }
  if (countedFrames < 60) {
    return;
  }
  const slow = slowFrames > 24;
  const fast = fastFrames > 57;
  countedFrames = slowFrames = fastFrames = 0;
  if (settings.gfx !== "oto") {
    return;
  }
  if (slow) {
    match.easy = -20;
    if (app.pixelRatio > 1.25) {
      app.pixelRatio = Math.max(1.25, app.pixelRatio * 0.8);
      resize();
    } else if (app.post.on) {
      app.post.on = false;
    } else if (app.shadowEvery === 1) {
      app.shadowEvery = 2;
    } else if (app.pixelRatio > 0.65) {
      app.pixelRatio = Math.max(0.65, app.pixelRatio * 0.82);
      resize();
    }
  } else if (fast && app.pixelRatio < app.maxPixelRatio && ++match.easy > 8) {
    app.pixelRatio = Math.min(app.maxPixelRatio, app.pixelRatio * 1.12);
    match.easy = 0;
    resize();
  }
}

/** What the player asked for: "oto" adapts, "guzel" keeps everything, "akici" keeps the least. */
export function applyGraphics() {
  const light = settings.gfx === "akici";
  app.pixelRatio = light ? Math.min(1, app.maxPixelRatio) : app.maxPixelRatio;
  if (app.post) {
    app.post.on = !light;
  }
  app.shadowEvery = light ? 2 : 1;
  resize();
}

let frameCount = 0;
let lastFrameAt = 0;
let slowFrames = 0;
let countedFrames = 0;
let fastFrames = 0;
let minimapIn = 0;
let averageFps = 60;

export function frame(time) {
  requestAnimationFrame(frame);
  const rawDelta = Math.min(0.25, (time - lastFrameAt) / 1e3 || 0.016);
  const dt = Math.min(0.1, rawDelta);
  lastFrameAt = time;
  averageFps += (1 / Math.max(0.001, rawDelta) - averageFps) * 0.05;

  if (app.mode === "menu") {
    return drawLobby(dt);
  }

  const match2 = app.match;

  if (!match2?.live) {
    return;
  }

  match2.t += dt;

  if (rawDelta < 0.2 && !document.hidden) {
    if (app.session?.host) {
      app.session.fps = averageFps;
    }
    keepSmooth(match2, rawDelta);
  }

  const sample = interpolate(dt);

  if (!sample || app.match !== match2) {
    return;
  }

  rootEl.classList.toggle("cut", !!app.session && !app.session.host && !app.session.link());
  const me = unitsById.get(match2.myId);
  const simDelta = app.session?.paused ? 0 : dt;

  for (const c of units) {
    c.$h = (c.kind === "t" || c.kind === "n" ? match2.build : match2.actors).height(c);
  }

  updatePlayerInput(match2, me, dt);
  updateCamera(match2, dt);
  const shake = REDUCED_MOTION ? 0 : Math.min(0.6, (match2.actors.shake || 0) + (match2.fx.shake || 0));

  if (shake > 0.004) {
    const c = app.stage.cam;
    const r = match2.t * 61;
    c.position.x += Math.sin(r) * shake * 0.5 * VIEW.cos;
    c.position.z += Math.sin(r) * shake * 0.5 * VIEW.sin;
    c.position.y += Math.sin(r * 1.37 + 1) * shake * 0.4;
    c.updateMatrixWorld();
  }

  if (!REDUCED_MOTION) {
    environment.time.value += simDelta;
  }

  match2.actors.update(simDelta, units);
  match2.build.update(simDelta, units);

  app.stage.map.update(
    simDelta,
    {
      x: match2.cx,
      z: match2.fz,
    },
    units.filter((c) => c.kind !== "t" && c.kind !== "n"),
    me && me.hp > 0 ? bushAt(me.x, me.z) : -1,
  );

  drawIndicators(match2, me, dt);
  match2.fx.update(simDelta, sample);
  // shadows are a quarter of the work and hardly change from one frame to the next
  app.renderer.shadowMap.autoUpdate = ++frameCount % app.shadowEvery === 0;
  app.renderer.render(app.stage.scene, app.stage.cam);
  app.renderer.shadowMap.autoUpdate = true;
  app.post.apply(app.stage.mapN, match2.t);
  overlay.clearRect(0, 0, app.viewWidth, app.viewHeight);

  app.hud.bars(
    overlay,
    simDelta,
    units,
    worldToScreen,
    match2.hover,
    clamp(Math.min(app.viewWidth, app.viewHeight * 1.4) / 1150, 0.68, 1.12),
    match2.t,
  );

  app.hud.tick(dt, {
    snap: match2.cur.s,
    unit: me,
    id: match2.myId,
    ping: app.session?.host ? 0 : app.session?.ping,
    relayed: !app.session?.host && app.session?.relayed,
    wire: app.session?.wire,
    networks: app.session?.link?.()?.networks,
    fps: averageFps,
    hostFps: app.session?.hostFps,
  });

  if (match2.aim?.pts && isPenSpell(match2.aim.k)) {
    drawPenStroke(match2.aim.pts, overlay, worldToScreen, clamp(app.viewHeight / 900, 0.7, 1.2));
  }

  drawingBoard?.tick(!!(me && me.flags & 524288) && match2.over < 0);

  if (match2.over < 0) {
    match2.commentary?.tick(match2.cur.s.t);
    playMatchMusic(match2.info.map | 0);
  }

  if ((minimapIn -= dt) <= 0) {
    minimapIn = 0.066;
    const corners = [
      [0, 0.02],
      [1, 0.02],
      [1, 1],
      [0, 1],
    ].map(([x, y]) => screenToGround(x * app.viewWidth, y * app.viewHeight, true));
    if (corners.every(Boolean)) {
      app.hud.drawMap(units, corners);
    }
  }
}
