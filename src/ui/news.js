import { $, createEl } from "../core/dom.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { FAN_ART } from "../data/fan-art.js";
import { PATCH_NOTES } from "../data/patch-notes.js";
import { portraitPainter } from "./portraits.js";

const KINDS = { yeni: "Yeni", guc: "Güçlendi", zayif: "Zayıfladı", duzen: "Değişti" };

const patchNote = ([who, kind, text]) => {
  const row = createEl("li");
  const words = createEl("div");
  words.append(createEl("em", kind, KINDS[kind]));
  if (who) {
    words.append(createEl("b", "", CHAMPIONS[who].name));
  }
  words.append(createEl("p", "", text));
  row.append(who ? portraitPainter.copy(who, 38) : createEl("span", "dot"), words);
  return row;
};

const patch = ({ name, title, date, notes }, i) => {
  const box = createEl("details");
  box.name = "patch";
  box.open = i === 0;
  const head = createEl("summary");
  head.append(createEl("b", "", name), createEl("span", "", title), createEl("time", "", date));
  const list = createEl("ul");
  list.append(...notes.map(patchNote));
  box.append(head, list);
  return box;
};

const openArt = ({ image, title, about }) => {
  const box = $("#art");
  const picture = box.querySelector("img");
  picture.src = image;
  picture.alt = about;
  box.querySelector("h2").textContent = title;
  box.querySelector("p").textContent = about;
  box.hidden = false;
  box.querySelector("h2").focus({ preventScroll: true });
};

/** Patch notes on the right of the menu, fan art along the bottom. */
export function renderNews() {
  $("#news").append(createEl("h2", "", "Yama notları"), ...PATCH_NOTES.map(patch));
  const row = createEl("div", "row");
  for (const art of FAN_ART) {
    const button = createEl("button");
    button.type = "button";
    const picture = createEl("img");
    Object.assign(picture, { src: art.image, alt: art.about, loading: "lazy" });
    button.append(picture, createEl("span", "", art.title));
    button.addEventListener("click", () => openArt(art));
    row.append(button);
  }
  $("#arts").append(createEl("h2", "", "Fan art"), row);
}
