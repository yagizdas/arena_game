import { endMatch, receiveSnapshot, startMatch } from "./match.js";
import { ERROR_MESSAGES, clearRoomHash, playerName, selectChampion, showMessage, showView } from "./menu.js";
import { renderSelect } from "./select.js";
import { roomIsReady } from "./friends.js";
import { BOT_LEVELS, app, portraitCache, roomOptions } from "./state.js";
import { $, createEl, rootEl } from "../core/dom.js";
import { localStore, sessionStore } from "../core/storage.js";
import { hostSession } from "../net/host.js";
import { joinSession } from "../net/guest.js";
import { createId } from "../net/ids.js";
import { MAP_NAMES } from "../render/current-map.js";
import { ICONS, iconSvg } from "../ui/icons.js";
import { portraitPainter } from "../ui/portraits.js";

export function leaveSession() {
  if (app.session) {
    const A = app.session;
    app.session = null;
    A.leave();
  }
  sessionStore.set("room", null);
  clearRoomHash();
  $("#rchat .log").replaceChildren();
  $("#chat .log").replaceChildren();
  setJoinStatus(false);
}

const setJoinStatus = (text) => {
  const e = $("#joingo");
  e.disabled = !!text;
  e.textContent = text ? "Bağlanıyor" : "Katıl";
  $("#joinsay").textContent = text || "";
};

/** Opens a room of your own and shows it. */
export function makeRoom() {
  leaveSession();
  app.session = hostSession(
    {
      name: playerName(),
      champ: app.champion,
      size: 3,
      skill: roomOptions.skill,
      online: true,
      map: roomOptions.map,
    },
    createSessionEvents(),
  );
  showView("room");
  renderRoom(app.session.view());
}

export function joinRoom(code, token, quick) {
  leaveSession();
  token = token || createId();
  $("#code").value = code;
  showView("join");
  setJoinStatus(`${code} odası aranıyor.`);
  const i = () => {
    const n = JSON.stringify({
      code: code,
      tok: token,
    });
    sessionStore.set("room", n);
    localStore.set("last", n);
    history.replaceState(null, "", "#oda=" + code);
    setJoinStatus(false);
    if (app.mode === "menu") {
      showView("room");
    }
  };
  app.session = joinSession(
    {
      code: code,
      name: playerName(),
      champ: app.champion,
      tok: token,
      soft: quick,
    },
    createSessionEvents((n) => {
      const s = n.seats.find((o) => o.id === n.you);
      if (s) {
        selectChampion(s.champ, true);
      }
      i();
    }),
  );
}

export function createSessionEvents(onJoined) {
  const e = (createSessionEvents.n = (createSessionEvents.n || 0) + 1);
  const t =
    (i) =>
    (...n) => {
      if (e === createSessionEvents.n && (app.session || i.always)) {
        i(...n);
      }
    };
  return {
    joined: t(onJoined || (() => {})),
    lobby: t((i) => (i.phase === "select" ? renderSelect(i) : renderRoom(i))),
    start: t((i) => startMatch(i)),
    snap: t((i) => receiveSnapshot(i)),
    roster: t((i) => {
      if (app.match) {
        app.match.info.roster = i;
        app.hud.roster(i);
      }
    }),
    pings: t((i) => app.hud.pings(i)),
    chat: t((i) => addChatLine(i)),
    slow: t(() =>
      addChatLine({
        sys: 1,
        s: "Yavaş, klavye yanacak.",
      }),
    ),
    note: t((i, n) =>
      addChatLine({
        sys: 1,
        s: {
          join: `${n} geldi`,
          back: `${n} geri döndü`,
          bot: `${n} çıktı, yerine bot geçti`,
          left: `${n} ayrıldı`,
        }[i],
      }),
    ),
    retry: t(() => {
      app.hud.hint("Bağlantı koptu, yeniden bağlanılıyor", 0);
    }),
    back: t(() => returnToRoom()),
    lost: t((i, n) => {
      const s = app.session;
      app.session = null;
      s?.leave?.();
      sessionStore.set("room", null);
      clearRoomHash();
      rootEl.classList.remove("cut");
      app.hud.hint("");
      setJoinStatus(false);
      const o = app.view;
      endMatch();
      showView(!n && o === "join" ? "join" : "home");
      showMessage(...(ERROR_MESSAGES[i] || ERROR_MESSAGES.broken));
    }),
  };
}

export function renderRoom(room) {
  if (app.view === "select" && room?.phase === "lobby") {
    showView("room");
  }

  if (app.view !== "room" || !room || room.phase !== "lobby") {
    return;
  }

  if (room.ready) {
    roomIsReady();
  }

  const isHost = !!app.session?.host;
  $("#rcode").textContent = room.ready ? room.code : ".....";
  $("#copy").hidden = !room.ready;
  $("#hostonly").hidden = !isHost;
  $("#rstart").hidden = !isHost;
  $("#rstart").disabled = !room.ready;
  portraitCache.rsize();
  portraitCache.rmap();
  portraitCache.rskill();
  const capacity = room.size * 2;
  const emptySeats = capacity - room.seats.length;

  const summary =
    `${room.size}v${room.size} · ${MAP_NAMES[room.map | 0]} · ${room.seats.length}/${capacity} oyuncu` +
    (emptySeats ? ` · Şimdi başlarsa ${emptySeats} bot eklenecek.` : " · Takımlar tam.");

  const statusText = room.ready
    ? isHost
      ? summary + " Maç boyunca bu sekmeyi açık tut."
      : summary
    : "Oda açılıyor.";

  if ($("#roomsay").textContent !== statusText) {
    $("#roomsay").textContent = statusText;
  }

  $("#rstart").textContent = `${room.size}v${room.size} Başlat`;
  $("#guestsay").hidden = isHost;

  $("#guestsay").textContent =
    (emptySeats ? `Botlar ${BOT_LEVELS[room.skill].toLocaleLowerCase("tr")}. ` : "") +
    "Kurucu başlatınca karakter seçmeye geçilir.";

  const mySeat = room.seats.find((a) => a.id === room.you);

  for (const a of [0, 1]) {
    const c = room.seats.filter((u) => u.team === a);
    const r = $(`.team.t${a} ul`);
    const B = JSON.stringify([
      c.map((u) => [u.id, u.name, u.champ, Math.round(u.ping / 5)]),
      room.size,
      mySeat?.team,
    ]);
    if (r.$k === B) {
      continue;
    }
    r.$k = B;
    const l = [];
    for (const u of c) {
      const w = createEl("li", u === mySeat ? "me" : "");
      const F = createEl("span");
      F.append(
        createEl("b", "", u.name),
        createEl("small", "", u.host ? "kurucu" : u.ping ? `${u.ping} ms` : "hazır"),
      );
      w.append(portraitPainter.copy(u.champ, 42), F);
      if (isHost && !u.host) {
        const p = createEl("button", "plain");
        p.type = "button";
        p.innerHTML = iconSvg(ICONS.x);
        p.setAttribute("aria-label", `${u.name} odadan çıkar`);
        p.addEventListener("click", () => app.session.kick(u.id));
        w.append(p);
      }
      l.push(w);
    }
    const d = room.size - c.length;
    if (d > 0) {
      const u = createEl("li", "empty");
      u.append(createEl("span", "", d > 1 ? `${d} bot girecek` : "Bir bot girecek"));
      if (mySeat && mySeat.team !== a) {
        const w = createEl("button", "plain", "Bu takıma geç");
        w.type = "button";
        w.addEventListener("click", () => app.session.side(a));
        u.append(w);
      }
      l.push(u);
    }
    r.replaceChildren(...l);
  }
}

function addChatLine(line) {
  [$("#rchat .log"), $("#chat .log")].forEach((e, t) => {
    const i = createEl("li", line.sys ? "sys" : "t" + line.team);
    if (!line.sys) {
      i.append(createEl("b", "", line.n + ": "));
    }
    i.append(line.s);
    e.append(i);
    while (e.children.length > (t ? 8 : 60)) {
      e.firstChild.remove();
    }
    e.scrollTop = 1e6;
    if (t) {
      setTimeout(() => i.classList.add("old"), 9e3);
    }
  });
}

export function returnToRoom() {
  endMatch();
  if (app.session?.online) {
    showView("room");
    const A = app.session.view();
    if (A) {
      renderRoom({
        ...A,
        phase: "lobby",
      });
    }
    if (!app.session.host && app.session.phase !== "lobby") {
      $("#guestsay").textContent = "Kurucu yeni maçı başlatınca oynarsın.";
    }
  }
}
