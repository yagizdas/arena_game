import { $, createEl, setProp, toggleClass } from "../core/dom.js";
import { ARENA } from "../data/arena.js";
import { AUGMENT_LEVELS, AUGMENT_SLOTS, TIERS, augmentAt } from "../data/augments/index.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { ICONS, iconSvg } from "./icons.js";

/** A framed sign, coloured by tier. Used in the slots, on the cards and in the score table. */
export const augmentBadge = (augment, className = "") => {
  const badge = createEl("span", `aug tier${augment ? augment.t : "x"} ${className}`);
  if (augment) {
    badge.innerHTML = iconSvg(ICONS[augment.ic] || ICONS.star);
  }
  return badge;
};

const kindOf = ({ c, k }) => (c ? `${CHAMPIONS[c].name}, ${k.toUpperCase()}` : "Herkese açık");

export function installAugmentPanel(ui) {
  const { act, hud } = ui;
  const pickEl = $("#augpick");
  const chipEl = $("#augchip");
  const slotsEl = $("#augs");
  const slots = Array.from({ length: AUGMENT_SLOTS }, (_, i) => {
    const slot = createEl("button", "augslot");
    slot.type = "button";
    slot.dataset.a = i;
    slotsEl.append(slot);
    return slot;
  });
  let drawn = "";
  let owned = null;
  let folded = false;
  let sentAt = 0;

  const mayChoose = () =>
    ui.me.rs > 0 || (ui.myUnit && Math.abs(ui.myUnit.x - (ui.myTeam ? ARENA.F : -ARENA.F)) < 7);

  const send = (command) => {
    // one click, one choice: the answer takes a moment on a slow connection
    if (performance.now() - sentAt > 350) {
      sentAt = performance.now();
      act(command);
    }
  };

  const card = (index, slot, rolls) => {
    const augment = augmentAt(index);
    const box = createEl("div", "augcard");
    const take = createEl("button", "take");
    take.type = "button";
    take.append(
      augmentBadge(augment, "large"),
      createEl("b", "", augment.n),
      createEl("small", augment.c ? "own" : "", kindOf(augment)),
      createEl("p", "", augment.d),
    );
    take.addEventListener("click", () => send({ c: "aug", i: slot }));
    const roll = createEl("button", "roll", rolls ? "Değiştir" : "Hakkın bitti");
    roll.type = "button";
    roll.disabled = !rolls;
    roll.addEventListener("click", () => send({ c: "roll", i: slot }));
    box.append(take, roll);
    return box;
  };

  const drawOffer = ([round, tier, a, b, c, ra, rb, rc]) => {
    const title = createEl("h2", "", TIERS[tier]);
    title.lang = "en";
    const cards = createEl("div", "augcards");
    cards.append(card(a, 0, ra), card(b, 1, rb), card(c, 2, rc));
    const fold = createEl("button", "plain fold", "Sonra seçerim");
    fold.type = "button";
    fold.addEventListener("click", () => {
      folded = true;
      ui.renderAugments();
    });
    pickEl.className = `tier${tier}`;
    pickEl.replaceChildren(
      title,
      createEl(
        "p",
        "",
        `${round + 1}. augment, toplam ${AUGMENT_LEVELS.length}. Bu tur herkese aynı sınıf geldi.`,
      ),
      cards,
      fold,
    );
  };

  chipEl.addEventListener("click", () => {
    if (mayChoose()) {
      folded = false;
      if (ui.openPanel === "shop") {
        hud.shop(false);
      }
      ui.renderAugments();
    } else {
      hud.hint("Augment üssünde ya da ölünce seçilir.", 2600);
    }
    chipEl.blur();
  });

  ui.resetAugments = () => {
    drawn = "";
    owned = null;
    folded = false;
    pickEl.hidden = chipEl.hidden = true;
    for (const slot of slots) {
      slot.className = "augslot";
      slot.replaceChildren();
    }
  };

  ui.renderAugments = () => {
    const { of: offer, au } = ui.me;
    const key = offer.join();
    if (key !== drawn) {
      if (offer.length && drawn.split(",")[0] !== String(offer[0])) {
        folded = false;
      }
      drawn = key;
      sentAt = 0;
      if (offer.length) {
        drawOffer(offer);
      }
    }
    const open = offer.length > 0 && mayChoose() && !folded && ui.openPanel !== "shop";
    if (pickEl.hidden === open) {
      pickEl.hidden = !open;
    }
    toggleClass($("#hud"), "picking", open);
    if (chipEl.hidden === (offer.length > 0 && !open)) {
      chipEl.hidden = !(offer.length > 0 && !open);
    }
    if (offer.length) {
      chipEl.className = `tier${offer[1]}${mayChoose() ? " now" : ""}`;
      setProp(
        chipEl.lastChild,
        "textContent",
        mayChoose() ? "Augment seç" : `${TIERS[offer[1]]} hazır, ölünce seçersin`,
      );
    }
    const mine = au.join();
    if (mine !== owned) {
      owned = mine;
      slots.forEach((slot, i) => {
        const augment = au[i] === undefined ? null : augmentAt(au[i]);
        slot.replaceChildren(augmentBadge(augment));
        slot.setAttribute("aria-label", augment ? augment.n : "Boş augment yeri");
      });
    }
  };
  const sign = createEl("span", "aug small");
  sign.innerHTML = iconSvg(ICONS.star);
  chipEl.append(sign, createEl("span"));
}
