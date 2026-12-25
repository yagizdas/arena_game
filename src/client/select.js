import { selectChampion, showView } from "./menu.js";
import { app } from "./state.js";
import { playSelectMusic, playTrack } from "../audio/music.js";
import { createSoundEffects } from "../audio/sfx.js";
import { $, $$, createEl, setProp, toggleClass } from "../core/dom.js";
import { now } from "../core/time.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { MAP_NAMES } from "../render/current-map.js";
import { portraitPainter } from "../ui/portraits.js";

// Champion select: between the lobby and the match, with a clock. The host decides
// (net/draft.js); this file draws what the room says and passes clicks on.
let endsAt = 0;
let lastSecond = -1;
let mine = null;
let sounds = null;

const beep = (name, volume) => {
  sounds ||= createSoundEffects(() => [0, 0]);
  sounds.on = $("[data-sound-settings] input").checked;
  if (app.gestured) {
    sounds.wake();
    sounds.play(name, volume);
  }
};

const card = ({ name, champ, lock, me, bot, hidden }) => {
  const item = createEl("li", `${lock ? "lock" : "open"}${me ? " me" : ""}`);
  const face = createEl("span", "face");
  if (champ && !hidden) {
    face.append(portraitPainter.copy(champ, 56));
  } else {
    face.append(createEl("b", "", "?"));
  }
  const text = createEl("span", "who");
  text.append(
    createEl("b", "", name),
    createEl(
      "small",
      "",
      lock
        ? CHAMPIONS[champ].name
        : champ && !hidden
          ? `${CHAMPIONS[champ].name}?`
          : bot
            ? "düşünüyor"
            : "seçiyor",
    ),
  );
  item.append(face, text);
  return item;
};

/** Draws the room while it is in champion select; opens the screen the first time. */
export function renderSelect(room) {
  if (app.view !== "select") {
    showView("select");
    playSelectMusic();
    lastSecond = -1;
    $("#d-map").textContent = `${MAP_NAMES[room.map]}, ${room.size}v${room.size}`;
    $("#rchat").hidden = !app.session?.online;
    $("#d-chat").append($("#rchat"));
  }
  endsAt = now() + room.left * 1e3;
  mine = room.seats.find((seat) => seat.id === room.you);
  const team = mine?.team ?? 0;
  for (const side of [0, 1]) {
    const list = $(side === team ? "#d-mine" : "#d-foes");
    list.className = `picks t${side}`;
    const people = room.seats
      .filter((seat) => seat.team === side)
      // the other team's choice stays secret until it is locked
      .map((seat) => ({ ...seat, me: seat === mine, hidden: side !== team && !seat.lock }));
    const bots = room.bots
      .filter((bot) => bot.team === side)
      .map((bot) => ({ name: "Bot", champ: bot.champ, lock: !!bot.champ, bot: 1 }));
    const key = JSON.stringify([people.map((p) => [p.id, p.name, p.champ, p.lock, p.me]), bots]);
    if (list.$key !== key) {
      if (list.$key) {
        beep("click", 0.6);
      }
      list.$key = key;
      list.replaceChildren(...[...people, ...bots].map(card));
    }
  }
  const taken = new Set(
    room.seats.filter((seat) => seat.team === team && seat.lock && seat !== mine).map((seat) => seat.champ),
  );
  for (const button of $$("#strip button")) {
    button.disabled = taken.has(button.dataset.id) || (!!mine?.lock && button.dataset.id !== mine.champ);
  }
  if (mine && mine.champ !== app.champion) {
    selectChampion(mine.champ, true);
  }
  const lock = $("#lock");
  lock.disabled = !mine || mine.lock || taken.has(mine.champ);
  lock.textContent = mine?.lock ? "Kilitlendi" : `${CHAMPIONS[app.champion].name} ile kilitle`;
}

/** Every frame while the menu is on screen: runs the clock. */
export function tickSelect() {
  if (app.view !== "select") {
    return;
  }
  const left = Math.max(0, (endsAt - now()) / 1e3);
  const second = Math.ceil(left);
  if (second !== lastSecond) {
    lastSecond = second;
    setProp($("#d-time"), "textContent", String(second));
    toggleClass($("#draft"), "soon", second <= 10);
    if (second <= 5 && second > 0) {
      beep("ready", 0.7);
    }
  }
  $("#d-bar").style.setProperty("--v", `${Math.min(100, (left / 40) * 100).toFixed(1)}%`);
  setProp($("#d-say"), "textContent", mine?.lock ? "Diğerleri bekleniyor" : "Karakterini seç");
}

/** Back to the menu or the room: puts everything back where it was. */
export function closeSelect() {
  for (const button of $$("#strip button")) {
    button.disabled = false;
  }
  for (const list of ["#d-mine", "#d-foes"]) {
    $(list).$key = null;
  }
  $("#v-room .stack.row").before($("#rchat"));
  $("#rchat").hidden = false;
  if (app.mode === "menu") {
    playTrack("menu");
  }
}

export function initSelect() {
  $("#lock").addEventListener("click", () => {
    app.session?.lock?.();
    beep("buy", 0.9);
  });
  $("#d-leave").addEventListener("click", () => $("#rleave").click());
}
