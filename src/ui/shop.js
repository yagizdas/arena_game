import { $, createEl, setProp, toggleClass } from "../core/dom.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { ITEMS } from "../data/items.js";
import { purchaseError, quotePurchase } from "../data/rules.js";
import { canShop, formatNumber, getItem, itemGroup, itemIconHtml, itemId, itemStatsHtml } from "./format.js";

export function installShop(ui) {
  const { act, hud, showTip } = ui;
  const shopEl = $("#shop");
  const shelfEl = $("#shelf");
  const wareEl = $("#ware");
  const wareButtons = [];

  const GROUPS = [
    ["", "Hepsi"],
    ["vurus", "Vuruş"],
    ["buyu", "Yetenek"],
    ["can", "Can ve zırh"],
    ["hiz", "Ayakkabı ve yemek"],
  ];
  let group = "";

  const wareButton = (id, order) => {
    const button = createEl("button", `ware g-${itemGroup(ITEMS[id])}`);
    button.type = "button";
    const picture = createEl("i", "goods");
    picture.innerHTML = itemIconHtml(ITEMS[id]);
    if (order) {
      picture.append(createEl("em", "", order));
    }
    button.append(picture, createEl("span", "", ITEMS[id].n), createEl("small"));
    button.addEventListener("click", () => {
      ui.selectedItem = id;
      ui.shopKey = "";
    });
    button.addEventListener("dblclick", () => act({ c: "buy", id }));
    button.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      act({ c: "buy", id });
    });
    wareButtons.push([id, button]);
    return button;
  };

  const buildShelf = () => {
    shelfEl.replaceChildren();
    wareButtons.length = 0;
    const all = Object.keys(ITEMS);
    const champ = CHAMPIONS[ui.info.roster[ui.mySlot].champ];
    const build = champ.build.filter((id, i, list) => Object.hasOwn(ITEMS, id) && list.indexOf(id) === i);
    const filters = createEl("div", "filters");
    const sections = [];
    const applyFilter = () => {
      for (const button of filters.children) {
        button.setAttribute("aria-pressed", button.dataset.g === group);
      }
      for (const [id, button] of wareButtons) {
        button.hidden = !!group && itemGroup(ITEMS[id]) !== group;
      }
      for (const section of sections) {
        section.hidden = ![...section.querySelectorAll(".ware")].some((button) => !button.hidden);
      }
    };
    for (const [key, label] of GROUPS) {
      const button = createEl("button", `f-${key}`, label);
      button.type = "button";
      button.dataset.g = key;
      button.addEventListener("click", () => {
        group = key;
        applyFilter();
      });
      filters.append(button);
    }
    shelfEl.append(filters);
    for (const [title, ids, kind] of [
      [`${champ.name} için, sırayla`, build, "rec"],
      ["Bitmiş eşyalar", all.filter((id) => ITEMS[id].from), "done"],
      ["Parçalar", all.filter((id) => !ITEMS[id].from), "parts"],
    ]) {
      const section = createEl("section", kind);
      const grid = createEl("div", "grid");
      grid.append(...ids.map((id, i) => wareButton(id, kind === "rec" ? i + 1 : 0)));
      section.append(createEl("h3", "", title), grid);
      sections.push(section);
      shelfEl.append(section);
    }
    applyFilter();
  };

  const smallWare = (P, ie) => {
    const he = createEl("button", `ware sm g-${itemGroup(ITEMS[P])}`);
    he.type = "button";
    const picture = createEl("i", "goods");
    picture.innerHTML = itemIconHtml(ITEMS[P]);
    he.append(picture, createEl("span", "", ITEMS[P].n));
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
    const Ve = createEl("div", `head g-${itemGroup(De)}`);
    const picture = createEl("i", "goods");
    picture.innerHTML = itemIconHtml(De);
    const title = createEl("div");
    title.append(createEl("h3", "", De.n), createEl("b", "price", `${formatNumber(De.cost)} altın`));
    Ve.append(picture, title);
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
