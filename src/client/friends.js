import { careerCard } from "./career.js";
import { playerName, showMessage } from "./menu.js";
import { joinRoom, makeRoom } from "./rooms.js";
import { app } from "./state.js";
import { $, createEl, setProp } from "../core/dom.js";
import { localStore, parseJson } from "../core/storage.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { ROOM_ALPHABET } from "../net/config.js";
import { createId, normalizeRoomCode, randomInts } from "../net/ids.js";
import { openMailbox } from "../net/mailbox.js";
import { cleanName, hasKey } from "../net/text.js";
import { portraitPainter } from "../ui/portraits.js";

// Friends without a server: everybody keeps the own list, presence and invitations are letters.
const CODE_LENGTH = 8;
const MAX_FRIENDS = 40;
const HELLO_EVERY = 40_000;
const GONE_AFTER = 100_000;
const STATES = { menu: "Menüde", room: "Odada", select: "Karakter seçiyor", game: "Maçta" };

let me = null;
let friends = [];
let requests = [];
let mailbox = null;
let lineUp = false;
let pendingInvite = null;
// presence is not saved: code -> { at, state }
const presence = new Map();

const cleanCode = (value) =>
  [...String(value ?? "").toLocaleUpperCase("en")]
    .filter((letter) => ROOM_ALPHABET.includes(letter))
    .join("")
    .slice(0, CODE_LENGTH);
const prettyCode = (code) => `${code.slice(0, 4)}-${code.slice(4)}`;
const isCode = (value) =>
  typeof value == "string" && value.length === CODE_LENGTH && cleanCode(value) === value;
const isKey = (value) => typeof value == "string" && /^[a-z0-9]{8,40}$/.test(value);

const load = () => {
  const saved = parseJson(localStore.get("friends")) || {};
  me = isCode(saved.code)
    ? saved.code
    : [...randomInts(CODE_LENGTH)].map((n) => ROOM_ALPHABET[n % ROOM_ALPHABET.length]).join("");
  const valid = (entry) => entry && isCode(entry.code) && isKey(entry.key) && entry.code !== me;
  friends = (Array.isArray(saved.friends) ? saved.friends : []).filter(valid).slice(0, MAX_FRIENDS);
  requests = (Array.isArray(saved.requests) ? saved.requests : []).filter(valid).slice(0, 10);
};
const save = () => localStore.set("friends", JSON.stringify({ code: me, friends, requests }));

const myState = () =>
  app.mode === "game" ? "game" : app.view === "select" ? "select" : app.view === "room" ? "room" : "menu";
const friendOf = (code) => friends.find((friend) => friend.code === code);
const isOnline = (code) => Date.now() - (presence.get(code)?.at ?? 0) < GONE_AFTER;

const myRoom = () => (app.session?.online && app.session.code) || "";
const presenceCard = (ask) => ({ state: myState(), room: myRoom(), ask, ...careerCard() });

const letter = (type, key, more = {}) => ({ t: type, from: me, key, name: playerName(), ...more });
const post = (friend, type, more) => mailbox?.send(friend.code, letter(type, friend.key, more));

const greet = (ask = 0) => {
  const card = presenceCard(ask);
  for (const friend of friends) {
    // a request is lost when the other side is away, so it goes out again until they answer
    post(friend, friend.waiting ? "add" : "on", friend.waiting ? {} : card);
  }
};

const learn = (friend, mail) => {
  friend.name = cleanName(mail.name);
  if (Number.isInteger(mail.games) && Number.isInteger(mail.wins)) {
    friend.games = Math.min(99_999, Math.max(0, mail.games));
    friend.wins = Math.min(friend.games, Math.max(0, mail.wins));
  }
  friend.main = hasKey(CHAMPIONS, mail.main) ? mail.main : friend.main;
};

const toast = (text, actions, seconds = 25) => {
  const box = createEl("div", "panel");
  box.append(createEl("p", "", text));
  const row = createEl("div", "row2");
  const close = () => box.remove();
  for (const [label, run, plain] of actions) {
    const button = createEl("button", plain ? "plain" : "big", label);
    button.type = "button";
    button.addEventListener("click", () => {
      close();
      run?.();
    });
    row.append(button);
  }
  box.append(row);
  $("#toasts").replaceChildren(box);
  setTimeout(close, seconds * 1000);
};

const accept = (request) => {
  requests = requests.filter((entry) => entry !== request);
  if (!friendOf(request.code) && friends.length < MAX_FRIENDS) {
    friends.push({ code: request.code, key: request.key, name: request.name });
  }
  save();
  const friend = friendOf(request.code);
  if (friend) {
    post(friend, "yes");
    greet(1);
  }
  render();
};

const receive = (mail) => {
  if (!mail || !isCode(mail.from) || mail.from === me || !isKey(mail.key)) {
    return;
  }
  const friend = friendOf(mail.from);
  const name = cleanName(mail.name);

  if (mail.t === "add") {
    if (friend) {
      // they lost their list, or both asked at once: the smaller key counts for both
      friend.key = [friend.key, mail.key].sort()[0];
      friend.waiting = false;
      save();
      post(friend, "yes");
      return greet(1);
    }
    if (requests.length < 10) {
      const known = requests.find((entry) => entry.code === mail.from);
      const request = known || { code: mail.from };
      Object.assign(request, { key: mail.key, name });
      if (!known) {
        requests.push(request);
        if (app.mode !== "game") {
          toast(`${name} seni arkadaş eklemek istiyor.`, [
            ["Kabul et", () => accept(request)],
            ["Sonra", null, true],
          ]);
        }
      }
      save();
      render();
    }
    return;
  }

  // everything else only counts with the key both sides agreed on
  if (!friend || (friend.key !== mail.key && !(mail.t === "yes" && friend.waiting))) {
    return;
  }
  if (mail.t === "yes") {
    friend.key = mail.key;
    friend.waiting = false;
    learn(friend, mail);
    save();
    greet(1);
  } else if (mail.t === "on") {
    friend.waiting = false;
    const known = JSON.stringify(friend);
    learn(friend, mail);
    if (JSON.stringify(friend) !== known) {
      save();
    }
    presence.set(friend.code, {
      at: Date.now(),
      state: hasKey(STATES, mail.state) ? mail.state : "menu",
      room: normalizeRoomCode(mail.room),
    });
    if (mail.ask) {
      post(friend, "on", presenceCard(0));
    }
  } else if (mail.t === "off") {
    presence.delete(friend.code);
  } else if (mail.t === "inv") {
    const room = normalizeRoomCode(mail.room);
    if (room.length !== 5 || app.mode === "game" || app.session?.code === room) {
      return;
    }
    toast(`${friend.name} seni odasına çağırıyor.`, [
      ["Katıl", () => joinRoom(room, null, true)],
      ["Gelemem", () => post(friend, "no"), true],
    ]);
    app.match?.fx?.sound.play("offer");
  } else if (mail.t === "no") {
    toast(`${friend.name} şimdi gelemiyor.`, [["Tamam", null, true]], 6);
  }
  render();
};

const invite = (friend) => {
  const session = app.session;
  if (session?.online && session.code && (!session.host || session.view()?.ready)) {
    post(friend, "inv", { room: session.code });
    friend.asked = Date.now();
    render();
    return;
  }
  // no room yet: open one, the invitation leaves as soon as it has a code
  pendingInvite = friend;
  $("#friends").hidden = true;
  makeRoom();
};

/** The room is ready, so a waiting invitation can go out. */
export const roomIsReady = () => {
  if (pendingInvite && app.session?.view()?.ready) {
    const friend = pendingInvite;
    pendingInvite = null;
    invite(friend);
  }
  render();
};

const statusOf = (friend) =>
  friend.waiting
    ? "İstek gönderildi"
    : isOnline(friend.code)
      ? STATES[presence.get(friend.code).state]
      : "Çevrimdışı";

const friendRow = (friend, short) => {
  const online = !friend.waiting && isOnline(friend.code);
  const row = createEl("li", online ? "on" : "");
  const text = createEl("span");
  const share = friend.games
    ? `, ${friend.games} maç, %${Math.round((friend.wins / friend.games) * 100)}`
    : "";
  text.append(
    createEl("b", "", friend.name || prettyCode(friend.code)),
    createEl("small", "", statusOf(friend) + (short ? "" : share)),
  );
  row.append(portraitPainter.copy(friend.main || Object.keys(CHAMPIONS)[0], 42), text);
  if (online) {
    const fresh = Date.now() - (friend.asked || 0) < 15_000;
    const call = createEl("button", "", fresh ? "Çağrıldı" : "Çağır");
    call.type = "button";
    call.disabled = fresh || presence.get(friend.code).state === "game";
    call.addEventListener("click", () => invite(friend));
    row.append(call);
  }
  if (!short) {
    const drop = createEl("button", "plain", "Sil");
    drop.type = "button";
    drop.addEventListener("click", () => {
      if (drop.textContent === "Sil") {
        drop.textContent = "Emin misin?";
        return;
      }
      friends = friends.filter((entry) => entry !== friend);
      save();
      render();
    });
    row.append(drop);
  }
  return row;
};

const byPresence = (a, b) =>
  isOnline(b.code) - isOnline(a.code) || (a.name || "").localeCompare(b.name || "", "tr");

function render() {
  const online = friends.filter((friend) => !friend.waiting && isOnline(friend.code)).length;
  const badge = requests.length ? `${requests.length} istek` : online ? `${online} çevrimiçi` : "";
  setProp($("#frbadge"), "textContent", badge);
  $("#frbadge").hidden = !badge;

  const roomList = $("#rfriends");
  const callable = friends
    .filter(
      (friend) => !friend.waiting && isOnline(friend.code) && presence.get(friend.code).room !== myRoom(),
    )
    .sort(byPresence);
  roomList.parentElement.hidden = !callable.length;
  roomList.replaceChildren(...callable.map((friend) => friendRow(friend, true)));

  if ($("#friends").hidden) {
    return;
  }
  setProp($("#frcode"), "textContent", prettyCode(me));
  setProp(
    $("#frsay"),
    "textContent",
    lineUp ? "" : "Arkadaş hattına bağlanılıyor. Olmuyorsa ağın engelliyor olabilir.",
  );
  $("#frreq").replaceChildren(
    ...requests.map((request) => {
      const row = createEl("li", "ask");
      const text = createEl("span");
      text.append(createEl("b", "", request.name), createEl("small", "", "Arkadaş olmak istiyor"));
      const yes = createEl("button", "", "Kabul et");
      const no = createEl("button", "plain", "Reddet");
      yes.type = no.type = "button";
      yes.addEventListener("click", () => accept(request));
      no.addEventListener("click", () => {
        requests = requests.filter((entry) => entry !== request);
        save();
        render();
      });
      row.append(text, yes, no);
      return row;
    }),
  );
  $("#frlist").replaceChildren(...[...friends].sort(byPresence).map((friend) => friendRow(friend, false)));
  $("#frempty").hidden = friends.length + requests.length > 0;
}

const addFriend = (value) => {
  const code = cleanCode(value);
  if (code.length !== CODE_LENGTH) {
    return "Kod sekiz harf olacak.";
  }
  if (code === me) {
    return "Bu senin kodun.";
  }
  const request = requests.find((entry) => entry.code === code);
  if (request) {
    accept(request);
    return `${request.name} eklendi.`;
  }
  if (friendOf(code) && !friendOf(code).waiting) {
    return "Zaten arkadaşsınız.";
  }
  if (!friendOf(code)) {
    if (friends.length >= MAX_FRIENDS) {
      return "Liste dolu.";
    }
    friends.push({ code, key: createId(), name: "", waiting: true });
  }
  connect();
  save();
  mailbox.send(code, letter("add", friendOf(code).key));
  return "İstek gitti. O da oyunu açınca görecek.";
};

function connect() {
  if (mailbox) {
    return;
  }
  mailbox = openMailbox(me, {
    letter: receive,
    line(up) {
      lineUp = up;
      if (up) {
        greet(1);
      }
      render();
    },
  });
}

export function initFriends() {
  load();
  save();
  $("#fr").addEventListener("click", () => {
    $("#friends").hidden = false;
    localStore.set("frseen", "1");
    connect();
    render();
    $("#friends h2").focus({ preventScroll: true });
  });
  $("#frform").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("#frinput");
    $("#frresult").textContent = addFriend(input.value);
    if (cleanCode(input.value).length === CODE_LENGTH) {
      input.value = "";
    }
    render();
  });
  $("#frinput").addEventListener("input", (event) => {
    const code = cleanCode(event.target.value);
    event.target.value = code.length > 4 ? prettyCode(code) : code;
  });
  $("#frcopy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(prettyCode(me));
      $("#frcopy").textContent = "Kopyalandı";
      setTimeout(() => ($("#frcopy").textContent = "Kopyala"), 1600);
    } catch {
      showMessage("Kodun", prettyCode(me));
    }
  });
  let last = "";
  setInterval(() => {
    const state = myState();
    if (state !== last && last) {
      greet();
    }
    last = state;
    if (app.mode !== "game") {
      render();
    }
  }, 4000);
  setInterval(() => greet(1), HELLO_EVERY);
  addEventListener("pagehide", () => {
    for (const friend of friends) {
      post(friend, "off");
    }
  });
  // requests can only arrive on an open line; whoever never used friends stays offline
  if (friends.length || localStore.get("frseen")) {
    connect();
  }
  render();
}
