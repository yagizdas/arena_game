import { screenToGround } from "./camera.js";
import { predictOrder } from "./predict.js";
import { app, unitsById } from "./state.js";
import { unitAt } from "./targeting.js";
import { ABILITY_KEYS, canShop } from "../ui/format.js";
import { recognizeStroke } from "../ui/pen-spells.js";

export const sendCommand = (command) => {
  if (app.match && app.match.over < 0 && !app.session?.host) {
    predictOrder(app.match, command);
  }
  if (!(!app.match || app.match.over >= 0) && (app.session?.cmd(command), command.c === "buy")) {
    const e = app.hud.my();
    if (e && !canShop(e)) {
      app.hud.hint("Dükkân ölünce açılır");
    }
  }
};

export function castBlockReason(key) {
  const e = app.hud.my();
  const t = ABILITY_KEYS.indexOf(key);
  return !e || e.rs > 0
    ? "Önce bir ayağa kalk"
    : t < 4 && !e.r[t]
      ? app.touch
        ? "Bu yeteneği daha öğrenmedin"
        : `Önce öğren: Shift + ${key.toUpperCase()}`
      : (ownUnit()?.flags | 0) & 16777216
        ? "Uga? Mağara adamı yetenek bilmez"
        : key === "r" && app.match.info.roster[app.match.info.me].champ === "berkay" && !e.f && e.mt < 100
          ? `Öfke dolmadı: ${e.mt | 0}/100. Vurdukça dolar`
          : e.cd[t] > 0.12 && !e.ag?.[t]
            ? "Daha hazır değil"
            : true;
}

export const isPenSpell = (key) =>
  key === "q" && app.match && app.match.info.roster[app.match.info.me].champ === "emre";

export function castAbility(key, point, drawing) {
  const t = castBlockReason(key);
  if (t !== true) {
    return app.hud.hint(t);
  }
  if (isPenSpell(key)) {
    const G = recognizeStroke(drawing);
    return sendCommand({
      c: "cast",
      k: key,
      x: G ? G.x : point.x,
      z: G ? G.z : point.z,
      s: G ? G.s : null,
    });
  }
  sendCommand({
    c: "cast",
    k: key,
    x: point.x,
    z: point.z,
  });
}

export const ownUnit = () => unitsById.get(app.match?.myId);

export const addClickMarker = (x, z, fill, radius = 0.8) => {
  if (app.match) {
    app.match.clicks.push({
      x: x,
      z: z,
      c: fill,
      r: radius,
      t: 0,
    });
    if (app.match.clicks.length > 2) {
      app.match.clicks.shift();
    }
  }
};

export function rightClick(x, y, quiet) {
  const i = screenToGround(x, y);
  if (!i) {
    return;
  }
  const n = unitAt(x, y);
  if (n) {
    if (n.flags & 512) {
      if (!quiet) {
        app.hud.hint("Önce öndeki kuleyi devir");
      }
      return;
    }
    sendCommand({
      c: "atk",
      id: n.id,
    });
    if (!quiet) {
      addClickMarker(
        n.x,
        n.z,
        "#ff4b3a",
        {
          t: 1.9,
          n: 3.6,
          b: 2.2,
        }[n.kind] || 1.1,
      );
    }
    return;
  }
  sendCommand({
    c: "move",
    x: i.x,
    z: i.z,
  });
  if (!quiet) {
    addClickMarker(i.x, i.z, "#ffeacb");
  }
}

export function attackMove(x, y) {
  app.match.amove = false;
  const t = unitAt(x, y);
  const i = screenToGround(x, y);
  if (t && !(t.flags & 512)) {
    sendCommand({
      c: "atk",
      id: t.id,
    });
    addClickMarker(t.x, t.z, "#ff4b3a", 1.2);
  } else if (i) {
    sendCommand({
      c: "amove",
      x: i.x,
      z: i.z,
    });
    addClickMarker(i.x, i.z, "#ff4b3a");
  }
}
