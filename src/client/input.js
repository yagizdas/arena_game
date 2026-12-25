import { announcer } from "../audio/announcer.js";
import { music, playTrack, updateMusicVolume } from "../audio/music.js";
import { screenToGround } from "./camera.js";
import {
  addClickMarker,
  attackMove,
  castAbility,
  castBlockReason,
  isPenSpell,
  ownUnit,
  rightClick,
  sendCommand,
} from "./commands.js";
import { togglePause } from "./match.js";
import { toggleHelp } from "./menu.js";
import { app, overlayCanvas, pointer, settings } from "./state.js";
import { aimPoint, autoAim, getIndicator } from "./targeting.js";
import { $, $$ } from "../core/dom.js";
import { clamp } from "../core/math.js";
import { localStore } from "../core/storage.js";
import { now } from "../core/time.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { getAbility } from "../data/rules.js";
import { SPELLS } from "../data/spells.js";
import { cleanChat } from "../net/text.js";
import { drawingBoard } from "../ui/drawing-board.js";

export const joystick = {
  on: false,
  id: null,
  x: 0,
  y: 0,
  sent: 0,
};

const resetJoystick = () => {
  joystick.on = false;
  joystick.id = null;
  joystick.x = joystick.y = 0;
  $("#stick i").style.cssText = "";
  sendCommand({
    c: "stop",
  });
};

export const resetInput = () => {
  if (app.match) {
    app.match.aim = null;
    app.match.amove = false;
    app.match.hit = false;
  }
  pointer.r = false;
  if (joystick.on) {
    resetJoystick();
  }
  $("#cancel").hidden = true;
};

const isTyping = () => {
  const A = document.activeElement;
  return !!A && /^(INPUT|TEXTAREA)$/.test(A.tagName) && !["checkbox", "radio"].includes(A.type);
};

export const isOverlayOpen = () => ["#pause", "#help", "#end", "#msg"].some((A) => !$(A).hidden);

const onFirstGesture = () => {
  app.gestured = true;
  announcer.ready = true;
  app.match?.fx?.sound.wake();
  if (!music.touch) {
    music.touch = true;
    if (music.want) {
      updateMusicVolume();
    } else {
      playTrack("menu");
    }
    updateMusicVolume();
  }
};

function toggleChat(open) {
  const e = $("#chat form");
  const t = e.firstElementChild;
  e.hidden = !open;
  $("#chat").classList.toggle("on", open);
  if (open) {
    resetInput();
    t.focus();
  } else {
    t.value = "";
    t.blur();
  }
}

export function initInput() {
  addEventListener("pointerdown", onFirstGesture, {
    capture: true,
  });

  addEventListener("keydown", onFirstGesture, {
    capture: true,
  });

  addEventListener("pointermove", (r) => {
    if (r.pointerType === "mouse") {
      pointer.x = r.clientX;
      pointer.y = r.clientY;
      pointer.in = true;
    }
  });

  document.addEventListener("pointerleave", () => {
    pointer.in = false;
  });

  addEventListener("contextmenu", (r) => {
    if (app.mode === "game" && !isTyping()) {
      r.preventDefault();
    }
  });

  overlayCanvas.addEventListener("pointerdown", (r) => {
    if (!(app.mode !== "game" || !app.match?.live || isOverlayOpen() || r.pointerType !== "mouse")) {
      if (isTyping()) {
        toggleChat(false);
      }
      document.activeElement?.blur?.();
      pointer.x = r.clientX;
      pointer.y = r.clientY;
      if (r.button === 2) {
        if (app.match.aim) {
          app.match.aim = null;
          return;
        }
        app.match.amove = false;
        pointer.r = true;
        pointer.sent = now();
        rightClick(r.clientX, r.clientY);
      } else if (r.button === 0) {
        if (app.match.aim?.via === "click" && isPenSpell(app.match.aim.k)) {
          app.match.aim.via = "pen";
          app.match.aim.pts = [];
        } else if (app.match.aim?.via === "click") {
          const B = app.match.aim.k;
          const l = screenToGround(r.clientX, r.clientY);
          app.match.aim = null;
          if (l) {
            castAbility(B, l);
          }
        } else if (app.match.amove) {
          attackMove(r.clientX, r.clientY);
        } else if (app.hud.shopOpen()) {
          app.hud.shop(false);
        }
      }
    }
  });

  addEventListener("pointerup", (r) => {
    if (r.button === 2) {
      pointer.r = false;
    }
    if (r.button === 0 && app.match?.aim?.via === "pen") {
      const B = app.match.aim;
      const l = screenToGround(r.clientX, r.clientY);
      app.match.aim = null;
      if (l) {
        castAbility(B.k, l, B.pts);
      }
    }
  });

  addEventListener("blur", () => {
    resetInput();
    app.hud.board(false);
  });

  overlayCanvas.addEventListener(
    "wheel",
    (r) => {
      if (app.match) {
        r.preventDefault();
        app.match.zoom = clamp(app.match.zoom * Math.exp(r.deltaY * 0.0012), 0.8, 1.3);
      }
    },
    {
      passive: false,
    },
  );

  const KEY_TO_ABILITY = {
    KeyQ: "q",
    KeyW: "w",
    KeyE: "e",
    KeyR: "r",
    KeyD: "d",
    KeyF: "f",
  };

  const heldKeys = new Set();

  addEventListener("keydown", (r) => {
    const B = r.code;

    if (app.mode !== "game" || !app.match) {
      if (B === "Escape" && !$("#help").hidden) {
        toggleHelp(false);
      } else if (B === "Escape") {
        for (const id of ["#history", "#sound", "#art"]) {
          $(id).hidden = true;
        }
      }
      return;
    }

    if (isTyping()) {
      if (B === "Escape") {
        r.preventDefault();
        toggleChat(false);
      }
      return;
    }

    if (drawingBoard?.on && B !== "Escape") {
      if (B === "Enter") {
        document.querySelector("#tual button").click();
      }
      return r.preventDefault();
    }

    if (B === "Escape") {
      r.preventDefault();
      return $("#help").hidden
        ? app.match.aim || app.match.amove
          ? resetInput()
          : app.hud.esc() || !$("#end").hidden || !$("#msg").hidden
            ? undefined
            : togglePause($("#pause").hidden)
        : toggleHelp(false);
    }

    if (isOverlayOpen()) {
      return;
    }

    if (B === "Tab" && !app.hud.shopOpen()) {
      r.preventDefault();
      app.hud.board(true);
      return;
    }

    if (r.metaKey || (document.activeElement?.closest?.("button") && (B === "Enter" || B === "Space"))) {
      return;
    }

    if (B === "Enter" || B === "NumpadEnter") {
      r.preventDefault();
      if (app.session?.online) {
        toggleChat(true);
      } else {
        app.hud.hint("Botlar okuma bilmiyor");
      }
      return;
    }

    const d = KEY_TO_ABILITY[B];

    if (d && (r.ctrlKey || r.shiftKey || r.altKey)) {
      r.preventDefault();
      if ("qwer".includes(d)) {
        sendCommand({
          c: "learn",
          k: d,
        });
      }
      return;
    }

    if (r.ctrlKey || r.altKey) {
      return;
    }

    if (d) {
      r.preventDefault();
      if (r.repeat || heldKeys.has(B)) {
        return;
      }
      heldKeys.add(B);
      const F = castBlockReason(d);
      if (F !== true) {
        return app.hud.hint(F);
      }
      app.match.amove = false;
      if (settings.fast && !isPenSpell(d)) {
        const p = screenToGround(pointer.x, pointer.y);
        if (p) {
          castAbility(d, p);
        }
      } else {
        app.match.aim = {
          k: d,
          via: "key",
          c: B,
        };
      }
      return;
    }

    const u = /^(?:Digit|Numpad)([1-6])$/.exec(B);

    if (u) {
      r.preventDefault();
      if (!r.repeat) {
        sendCommand({
          c: "use",
          i: u[1] - 1,
        });
      }
      return;
    }

    const w = {
      KeyA: () => {
        if (settings.fast) {
          attackMove(pointer.x, pointer.y);
        } else {
          app.match.aim = null;
          app.match.amove = true;
        }
      },
      KeyS: () =>
        sendCommand({
          c: "stop",
        }),
      KeyP: () => app.hud.shop(!app.hud.shopOpen()),
      KeyB: () =>
        sendCommand({
          c: "recall",
        }),
      KeyY: () => {
        app.match.lock = settings.cam = !app.match.lock;
        $("#s-cam").checked = app.match.lock;
        localStore.set("cam", app.match.lock ? "1" : "0");
        app.hud.hint(app.match.lock ? "Kamera seni takip ediyor" : "Kamera serbest");
      },
      Space: () => {
        app.match.center = true;
      },
    }[B];

    if (w) {
      r.preventDefault();
      if (!r.repeat) {
        w();
      }
    }
  });

  addEventListener("keyup", (r) => {
    const B = r.code;
    heldKeys.delete(B);
    if (
      !!app.match &&
      (B === "Tab" && app.hud.board(false),
      B === "Space" && (app.match.center = false),
      app.match.aim?.via === "key" && app.match.aim.c === B)
    ) {
      const l = app.match.aim.k;
      const d = screenToGround(pointer.x, pointer.y);
      const P_ = app.match.aim.pts;
      app.match.aim = null;
      if (d && !isOverlayOpen()) {
        castAbility(l, d, P_);
      }
    }
  });

  $("#chat form").addEventListener("submit", (r) => {
    r.preventDefault();
    const B = cleanChat(r.target.firstElementChild.value);
    if (B) {
      app.session?.chat?.(B);
    }
    toggleChat(false);
  });

  $("#b-chat").addEventListener("click", () =>
    app.session?.online ? toggleChat($("#chat form").hidden) : app.hud.hint("Botlar okuma bilmiyor"),
  );

  $("#b-menu").addEventListener("click", () => togglePause(true));
  $("#b-score").addEventListener("click", () => app.hud.board($("#board").hidden));
  $("#board").addEventListener("click", () => app.hud.board(false));

  $("#b-home").addEventListener("click", (r) => {
    sendCommand({
      c: "recall",
    });
    r.currentTarget.blur();
  });

  for (const r of $$("#abs .plus")) {
    r.addEventListener("click", () => {
      sendCommand({
        c: "learn",
        k: r.dataset.learn,
      });
      r.blur();
    });
  }

  $("#abs .passive").addEventListener("click", (event) => {
    event.currentTarget.blur();
    if (app.touch && app.match) {
      const { n, d } = CHAMPIONS[app.match.info.roster[app.match.info.me].champ].p;
      app.hud.hint(`${n}: ${d}`, 3200);
    }
  });

  for (const r of $$("#abs .ab:not(.passive)")) {
    const B = r.dataset.k;
    let l = null;
    r.addEventListener("click", (u) => {
      if (!app.match || (app.touch && u.detail !== 0)) {
        return;
      }
      r.blur();
      const w = castBlockReason(B);
      if (w !== true) {
        return app.hud.hint(w);
      }
      if (getIndicator(app.match.info.roster[app.match.info.me].champ, B).t === "self" || u.detail === 0) {
        const F = ownUnit();
        if (F) {
          castAbility(B, autoAim(B, F));
        }
      } else {
        app.match.aim = {
          k: B,
          via: "click",
        };
      }
    });
    r.addEventListener("pointerdown", (u) => {
      if (!app.touch || !app.match || app.match.aim) {
        return;
      }
      u.preventDefault();
      const w = castBlockReason(B);
      if (w !== true) {
        return app.hud.hint(w);
      }
      try {
        r.setPointerCapture(u.pointerId);
      } catch {}
      l = [u.clientX, u.clientY];
      const F = "df".includes(B)
        ? SPELLS[B]
        : getAbility(app.match.info.roster[app.match.info.me].champ, B, app.hud.my()?.f);
      app.match.aim = {
        k: B,
        via: "touch",
        dx: 0,
        dy: 0,
        moved: false,
        id: u.pointerId,
      };
      clearTimeout(r.$t);
      r.$t = setTimeout(() => {
        if (app.match?.aim?.k === B) {
          app.hud.hint(`${F.n}: ${F.d}`, 2600);
        }
      }, 420);
    });
    r.addEventListener("pointermove", (u) => {
      const w = app.match?.aim;
      if (!l || !w || w.id !== u.pointerId) {
        return;
      }
      let F = (u.clientX - l[0]) / 74;
      let p = (u.clientY - l[1]) / 74;
      const Q = Math.hypot(F, p);
      if (Q > 0.16) {
        w.moved = true;
      }
      if (Q > 1) {
        F /= Q;
        p /= Q;
      }
      w.dx = F;
      w.dy = p;
      const E = $("#cancel");
      E.hidden = !w.moved;
      const x = E.getBoundingClientRect();
      w.off =
        w.moved &&
        u.clientX > x.left - 14 &&
        u.clientX < x.right + 14 &&
        u.clientY > x.top - 14 &&
        u.clientY < x.bottom + 14;
      E.classList.toggle("on", w.off);
    });
    const d = (u) => (w) => {
      const F = app.match?.aim;
      clearTimeout(r.$t);
      if (!l || F?.id !== w.pointerId) {
        l = null;
        return;
      }
      l = null;
      const p = ownUnit();
      if (u && p && !F.off) {
        castAbility(B, aimPoint(app.match, p), F.moved ? F.pts : null);
      }
      app.match.aim = null;
      $("#cancel").hidden = true;
    };
    r.addEventListener("pointerup", d(true));
    r.addEventListener("pointercancel", d(false));
  }

  const stickEl = $("#stick");
  const stickKnob = stickEl.querySelector("i");
  let stickCenter = [0, 0];

  stickEl.addEventListener("pointerdown", (r) => {
    if (!app.match || isOverlayOpen() || joystick.on) {
      return;
    }
    r.preventDefault();
    if (isTyping()) {
      toggleChat(false);
    }
    app.hud.board(false);
    try {
      stickEl.setPointerCapture(r.pointerId);
    } catch {}
    joystick.id = r.pointerId;
    joystick.on = true;
    const B = stickEl.getBoundingClientRect();
    stickCenter = [clamp(r.clientX, 66, B.right - 40), clamp(r.clientY, B.top + 40, app.viewHeight - 66)];
    stickKnob.style.left = stickCenter[0] - B.left + "px";
    stickKnob.style.top = stickCenter[1] - B.top + "px";
    stickKnob.style.bottom = "auto";
  });

  stickEl.addEventListener("pointermove", (r) => {
    if (joystick.id !== r.pointerId) {
      return;
    }
    let B = (r.clientX - stickCenter[0]) / 52;
    let l = (r.clientY - stickCenter[1]) / 52;
    const d = Math.hypot(B, l);
    if (d > 1) {
      B /= d;
      l /= d;
    }
    joystick.x = B;
    joystick.y = l;
    stickKnob.style.setProperty("--x", B);
    stickKnob.style.setProperty("--y", l);
  });

  for (const r of ["pointerup", "pointercancel"]) {
    stickEl.addEventListener(r, (B) => {
      if (joystick.id === B.pointerId) {
        resetJoystick();
      }
    });
  }

  const attackButton = $("#b-atk");

  attackButton.addEventListener("pointerdown", (r) => {
    r.preventDefault();
    if (!(!app.match || isOverlayOpen())) {
      try {
        attackButton.setPointerCapture(r.pointerId);
      } catch {}
      app.match.hit = true;
      app.match.hitAt = 0;
    }
  });

  for (const r of ["pointerup", "pointercancel"]) {
    attackButton.addEventListener(r, () => {
      if (app.match) {
        app.match.hit = false;
      }
    });
  }

  const minimapEl = $("#map");
  let draggingMap = false;

  const moveMapView = (r) => {
    const B = app.hud.mapAt(r.clientX, r.clientY);
    app.match.peek = true;
    app.match.cx = B.x;
    app.match.cz = B.z;
  };

  minimapEl.addEventListener("pointerdown", (r) => {
    if (!(!app.match || isOverlayOpen())) {
      r.preventDefault();
      if (r.button === 2) {
        const B = app.hud.mapAt(r.clientX, r.clientY);
        sendCommand({
          c: "move",
          x: B.x,
          z: B.z,
        });
        addClickMarker(B.x, B.z, "#ffeacb");
        return;
      }
      draggingMap = true;
      try {
        minimapEl.setPointerCapture(r.pointerId);
      } catch {}
      moveMapView(r);
    }
  });

  minimapEl.addEventListener("pointermove", (r) => {
    if (draggingMap && app.match) {
      moveMapView(r);
    }
  });

  for (const r of ["pointerup", "pointercancel"]) {
    minimapEl.addEventListener(r, () => {
      draggingMap = false;
      if (app.match) {
        app.match.peek = false;
      }
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && app.match?.live && app.session && !app.session.online && app.match.over < 0) {
      togglePause(true);
    }
  });

  addEventListener("beforeunload", (r) => {
    if (app.session?.phase === "play" && app.session.host) {
      r.preventDefault();
    }
  });

  addEventListener("pagehide", () => {
    if (app.session?.online) {
      if (app.session.host) {
        app.session.leave();
      } else {
        app.session.link?.()?.send({
          t: "bye",
        });
      }
    }
  });

  addEventListener("gesturestart", (r) => r.preventDefault());

  document.addEventListener(
    "touchmove",
    (r) => {
      if (app.mode === "game" && !r.target.closest(".panel")) {
        r.preventDefault();
      }
    },
    {
      passive: false,
    },
  );
}
