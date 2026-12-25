import { app, settings } from "./state.js";
import { announcer, updateAnnouncerVolume } from "../audio/announcer.js";
import { updateMasterVolume } from "../audio/context.js";
import { music, updateMusicVolume } from "../audio/music.js";
import { $$, createEl } from "../core/dom.js";
import { clamp } from "../core/math.js";
import { localStore } from "../core/storage.js";

// The same two sliders appear in the menu, in champion select and in the pause window.
const CHANNELS = {
  sound: {
    label: "Ses",
    isOn: () => settings.snd,
    level: () => settings.vol,
    setOn(on) {
      settings.snd = on;
      localStore.set("snd", on ? "1" : "0");
      if (app.match?.fx) {
        app.match.fx.sound.on = on;
      }
    },
    setLevel(level) {
      settings.vol = level;
      localStore.set("vol", level);
      updateMasterVolume();
    },
  },
  voice: {
    label: "Spiker",
    isOn: () => announcer.on,
    level: () => Math.round(announcer.vol * 100),
    setOn(on) {
      announcer.on = on;
      localStore.set("spk", on ? "1" : "0");
      updateAnnouncerVolume();
    },
    setLevel(level) {
      announcer.vol = level / 100;
      localStore.set("spkv", level);
      updateAnnouncerVolume();
    },
  },
  music: {
    label: "Müzik",
    isOn: () => music.on,
    level: () => Math.round(music.vol * 100),
    setOn(on) {
      music.on = on;
      localStore.set("muz", on ? "1" : "0");
      updateMusicVolume();
    },
    setLevel(level) {
      music.vol = level / 100;
      localStore.set("muzv", level);
      updateMusicVolume();
    },
  },
};

const refreshers = [];
export const refreshSoundSettings = () => refreshers.forEach((refresh) => refresh());

const createRow = ({ label, isOn, level, setOn, setLevel }) => {
  const row = createEl("div", "vol");
  const box = createEl("label", "sw");
  const check = createEl("input");
  check.type = "checkbox";
  box.append(check, createEl("span", "", label));
  const slider = createEl("input");
  Object.assign(slider, { type: "range", min: 0, max: 100, step: 5 });
  slider.setAttribute("aria-label", `${label} yüksekliği`);
  row.append(box, slider);
  check.addEventListener("change", () => {
    setOn(check.checked);
    refreshSoundSettings();
  });
  slider.addEventListener("input", () => {
    setLevel(+slider.value);
    if (!isOn()) {
      setOn(true);
    }
    refreshSoundSettings();
  });
  refreshers.push(() => {
    check.checked = isOn();
    slider.value = level();
    slider.style.setProperty("--v", `${level()}%`);
  });
  return row;
};

export function initSoundSettings() {
  music.on = localStore.get("muz") !== "0";
  music.vol = clamp(+(localStore.get("muzv") ?? 50) || 0, 0, 100) / 100;
  announcer.on = localStore.get("spk") !== "0";
  announcer.vol = clamp(+(localStore.get("spkv") ?? 80) || 0, 0, 100) / 100;
  for (const place of $$("[data-sound-settings]")) {
    place.append(createRow(CHANNELS.sound), createRow(CHANNELS.voice), createRow(CHANNELS.music));
  }
  updateMasterVolume();
  refreshSoundSettings();
}
