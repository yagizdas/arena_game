import { $, createEl, setProp, toggleClass } from "../core/dom.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { ITEMS } from "../data/items.js";
import { purchaseError, quotePurchase } from "../data/rules.js";
import { canShop, formatNumber, getItem, itemIconHtml, itemId, itemStatsHtml } from "./format.js";

export function installShop(ui) {
  const { act, hud, showTip } = ui;
  const shopEl = $("#shop");
  const shelfEl = $("#shelf");
  const wareEl = $("#ware");
  const wareButtons = [];

  const buildShelf = () => {
    shelfEl.replaceChildren();
    wareButtons.length = 0;
    const P = Object.keys(ITEMS);
    const ie = CHAMPIONS[ui.info.roster[ui.mySlot].champ].build.filter(
      (he, le, De) => Object.hasOwn(ITEMS, he) && De.indexOf(he) === le,
    );
    for (const [he, le] of [
      ["Sana önerilen, sırayla", ie],
      ["Parçalar", P.filter((De) => !ITEMS[De].from)],
      ["Bitmiş eşyalar", P.filter((De) => ITEMS[De].from)],
    ]) {
      shelfEl.append(createEl("h3", "", he));
      const De = createEl("div", "grid");
      shelfEl.append(De);
      for (const Re of le) {
        const Ve = createEl("button", "ware");
        Ve.type = "button";
        Ve.innerHTML = itemIconHtml(ITEMS[Re]);
        Ve.append(createEl("span", "", ITEMS[Re].n), createEl("small"));
        Ve.addEventListener("click", () => {
          ui.selectedItem = Re;
          ui.shopKey = "";
        });
        Ve.addEventListener("dblclick", () =>
          act({
            c: "buy",
            id: Re,
          }),
        );
        Ve.addEventListener("contextmenu", (et) => {
          et.preventDefault();
          act({
            c: "buy",
            id: Re,
          });
        });
        De.append(Ve);
        wareButtons.push([Re, Ve]);
      }
    }
  };

  const smallWare = (P, ie) => {
    const he = createEl("button", "ware sm");
    he.type = "button";
    he.innerHTML = itemIconHtml(ITEMS[P]);
    he.append(createEl("span", "", ITEMS[P].n));
    toggleClass(he, "own", ie);
    he.addEventListener("click", () => {
      ui.selectedItem = P;
      ui.shopKey = "";
    });
    return he;
  };

  const renderWare = () => {
    if (ui.openPanel !== "shop" || !ui.me) {
      return;
    }

    const P = canShop(ui.myUnit, ui.me, ui.myTeam);
    const ie = ui.me.i.map(itemId);
    const he = [ui.selectedItem, ui.me.g >> 1, ui.me.i, P].join();

    if (he === ui.shopKey) {
      return;
    }

    const le = ui.shopKey.split(",")[0] === String(ui.selectedItem) && document.activeElement?.dataset?.do;
    ui.shopKey = he;
    setProp($("#shopgold"), "textContent", formatNumber(ui.me.g));

    setProp(
      $("#shopsay"),
      "textContent",
      P
        ? document.documentElement.classList.contains("touch")
          ? ""
          : "Çift tıkla, hemen al."
        : "Bakabilirsin ama almak için üssüne dön.",
    );

    for (const [ye, gt] of wareButtons) {
      const g = ITEMS[ye];
      const { cost: M } = quotePurchase(ye, ie);
      setProp(gt.lastChild, "textContent", formatNumber(M));
      toggleClass(gt, "dear", M > ui.me.g);
      toggleClass(gt, "own", g.from && ie.includes(ye));
      toggleClass(gt, "on", ye === ui.selectedItem);
      gt.setAttribute("aria-pressed", ye === ui.selectedItem);
    }

    if (!ui.selectedItem || !Object.hasOwn(ITEMS, ui.selectedItem)) {
      return;
    }

    const De = ITEMS[ui.selectedItem];
    const { cost: Re } = quotePurchase(ui.selectedItem, ie);
    wareEl.replaceChildren();
    const Ve = createEl("div", "head");
    Ve.innerHTML = itemIconHtml(De);
    Ve.append(createEl("h3", "", De.n));
    wareEl.append(Ve);
    const et = createEl("ul");

    for (const ye of itemStatsHtml(De)) {
      et.append(createEl("li", "", ye));
    }

    wareEl.append(et);

    if (De.d) {
      wareEl.append(createEl("p", "", De.d));
    }

    if (De.from) {
      wareEl.append(createEl("h4", "", "Neyden yapılır"));
      const ye = createEl("div", "recipe");
      const gt = [...ie];
      for (const g of De.from) {
        const M = gt.indexOf(g);
        if (M >= 0) {
          gt[M] = null;
        }
        ye.append(smallWare(g, M >= 0));
      }
      wareEl.append(ye);
    }

    const $e = Object.keys(ITEMS).filter((ye) => ITEMS[ye].from?.includes(ui.selectedItem));

    if ($e.length) {
      wareEl.append(createEl("h4", "", "Neye dönüşür"));
      const ye = createEl("div", "recipe");
      $e.forEach((gt) => ye.append(smallWare(gt, false)));
      wareEl.append(ye);
    }

    const L = purchaseError(ui.selectedItem, ui.me.i, ui.me.g);
    const ze = Re > ui.me.g;
    const Oe = createEl("button", "big", L && !ze ? L : `Al, ${formatNumber(Re)} altın`);
    Oe.type = "button";
    Oe.dataset.do = "buy";
    Oe.disabled = !P || !!L;

    Oe.addEventListener("click", () =>
      act({
        c: "buy",
        id: ui.selectedItem,
      }),
    );

    wareEl.append(Oe);

    const Bt =
      L && !ze
        ? ""
        : ze
          ? `${formatNumber(Re - ui.me.g)} altın eksik.`
          : Re < De.cost
            ? `Elindeki parçalar ${formatNumber(De.cost - Re)} altın düşürdü.`
            : "";

    if (Bt) {
      wareEl.append(createEl("small", "", Bt));
    }

    if (ui.me.i.some(Boolean)) {
      wareEl.append(createEl("h4", "", "Çantandakiler"));
      const ye = createEl("div", "sell");
      ui.me.i.forEach((gt, g) => {
        const M = getItem(gt);
        if (!M) {
          return;
        }
        const h = +(gt.split(":")[1] || 1);
        const m = createEl("button", "plain");
        m.type = "button";
        m.innerHTML = itemIconHtml(M);
        m.append(createEl("span", "", `Sat, ${formatNumber(Math.floor(M.cost * 0.6 * h))}`));
        m.setAttribute("aria-label", `${M.n} sat`);
        m.disabled = !P;
        m.addEventListener("click", () =>
          act({
            c: "sell",
            i: g,
          }),
        );
        ye.append(m);
      });
      wareEl.append(ye);
    }

    if (le) {
      wareEl.querySelector(`[data-do=${le}]`)?.focus();
    }
  };

  hud.shop = (P, ie) => {
    if (ui.info) {
      ui.openPanel = P ? "shop" : ui.openPanel === "shop" ? null : ui.openPanel;
      shopEl.hidden = !P;
      if (P) {
        const he = ui.me?.i.map(itemId) || [];
        ui.selectedItem =
          ie ||
          (ui.selectedItem && !he.includes(ui.selectedItem) ? ui.selectedItem : null) ||
          CHAMPIONS[ui.info.roster[ui.mySlot].champ].build.find(
            (le) => Object.hasOwn(ITEMS, le) && !he.includes(le),
          );
        ui.shopKey = "";
        renderWare();
        showTip(null);
        shopEl.querySelector("h2").focus({
          preventScroll: true,
        });
      } else {
        document.activeElement?.blur?.();
      }
    }
  };

  hud.shopOpen = () => ui.openPanel === "shop";

  Object.assign(ui, {
    shopEl,
    buildShelf,
    renderWare,
  });
}
