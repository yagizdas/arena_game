import { $, createEl } from "../core/dom.js";
import { AUGMENT_LEVELS, TIERS, augmentAt } from "../data/augments/index.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { getAbility } from "../data/rules.js";
import { SPELLS } from "../data/spells.js";
import { ABILITY_KEYS, formatDecimal, getItem, itemStatsHtml } from "./format.js";
import { ICONS, iconSvg } from "./icons.js";

export function installTooltip(ui) {
  const { hud, tip, abilityEls } = ui;

  const abilityOf = (P) =>
    "df".includes(P) ? SPELLS[P] : getAbility(ui.info.roster[ui.mySlot].champ, P, ui.me?.f);

  ui.lastF = 0;

  const refreshIcons = () => {
    for (const P of ABILITY_KEYS) {
      const ie = abilityOf(P);
      abilityEls[P].pic.innerHTML = iconSvg(ICONS[ie.ic] || ICONS[ie.i] || ICONS.star);
      abilityEls[P].b.setAttribute("aria-label", `${P.toUpperCase()}: ${ie.n}`);
    }
  };

  ui.tipTarget = null;

  const fillTip = (P) => {
    if (P.matches(".ab,.plus")) {
      const ie = P.dataset.k || P.dataset.learn;
      if (ie === "p") {
        const { n, d } = CHAMPIONS[ui.info.roster[ui.mySlot].champ].p;
        tip.replaceChildren(
          createEl("b", "", n),
          createEl("p", "", d),
          createEl("small", "", "Pasif, hep açık"),
        );
        return true;
      }
      const he = abilityOf(ie);
      const le = ui.me?.r["qwer".indexOf(ie)] ?? 1;
      tip.replaceChildren(createEl("b", "", he.n), createEl("p", "", he.d));
      const De = Array.isArray(he.cd) ? he.cd[Math.max(0, le - 1)] : he.cd;
      tip.append(
        createEl(
          "small",
          "",
          `${formatDecimal(De)} sn bekleme` +
            (he.range && he.range < 40 ? `, ${formatDecimal(he.range)} menzil` : "") +
            ("qwer".includes(ie)
              ? le
                ? `, ${le}. seviye`
                : ie === "r"
                  ? ", 5. seviyede açılır"
                  : ", henüz öğrenmedin"
              : ""),
        ),
      );
      return true;
    }
    if (P.matches(".item")) {
      const ie = ui.me?.i[+P.dataset.i];
      const he = getItem(ie);
      if (!he) {
        return false;
      }
      tip.replaceChildren(createEl("b", "", he.n));
      for (const le of itemStatsHtml(he)) {
        tip.append(createEl("p", "", le));
      }
      if (he.d) {
        tip.append(createEl("p", "", he.d));
      }
      return true;
    }
    if (P.matches(".augslot")) {
      const index = ui.me?.au[+P.dataset.a];
      if (index === undefined) {
        tip.replaceChildren(
          createEl("b", "", "Boş augment yeri"),
          createEl("p", "", `Augment ${AUGMENT_LEVELS.join(", ")}. seviyelerde gelir.`),
        );
        return true;
      }
      const augment = augmentAt(index);
      const tier = createEl("small", "", TIERS[augment.t]);
      tier.lang = "en";
      tip.replaceChildren(createEl("b", "", augment.n), createEl("p", "", augment.d), tier);
      return true;
    }
    if (P.matches(".stat")) {
      tip.replaceChildren(createEl("b", "", P.dataset.stat), createEl("small", "", "Diğer statlar için C"));
      return true;
    }
    if (P.id === "gold") {
      tip.replaceChildren(
        createEl("b", "", "Dükkân (P)"),
        createEl("p", "", "Maç başında üsten çıkana kadar ve her ölünce açıktır."),
      );
      return true;
    }
    return false;
  };

  const showTip = (P) => {
    if (!P || !fillTip(P)) {
      tip.hidden = true;
      ui.tipTarget = null;
      return;
    }
    ui.tipTarget = P;
    tip.hidden = false;
    const ie = P.getBoundingClientRect();
    const he = tip.offsetWidth;
    const le = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - he - 8, ie.left + ie.width / 2 - he / 2)) + "px";
    tip.style.top = Math.max(8, ie.top - le - 12) + "px";
  };

  $("#bar").addEventListener("pointerover", (P) => {
    if (P.pointerType === "mouse") {
      showTip(P.target.closest(".ab,.plus,.item,.augslot,.stat,#gold"));
    }
  });

  $("#bar").addEventListener("pointerleave", () => showTip(null));

  $("#bar").addEventListener("focusin", (P) => {
    if (P.target.matches(":focus-visible")) {
      showTip(P.target.closest(".ab,.plus,.item,.augslot,.stat,#gold"));
    }
  });

  $("#bar").addEventListener("focusout", () => showTip(null));
  $("#gold").addEventListener("click", () => hud.shop(ui.openPanel !== "shop"));

  Object.assign(ui, {
    abilityOf,
    refreshIcons,
    showTip,
  });
}
