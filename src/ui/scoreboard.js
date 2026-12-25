import { $, createEl } from "../core/dom.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { getItem, itemIconHtml } from "./format.js";

export function installScoreboard(ui) {
  const { faces, hud } = ui;

  const boardRow = (P, ie, he) => {
    const le = he?.c[ie];
    const De = createEl("tr", ie === ui.mySlot ? "me" : "");
    const Re = createEl("td", "who");
    Re.append(faces.copy(P.champ, 34), Object.assign(createEl("span"), {}));
    Re.lastChild.append(createEl("b", "", P.name), createEl("small", "", CHAMPIONS[P.champ].name));
    De.append(
      Re,
      createEl("td", "", le ? le.l : 1),
      createEl("td", "", le ? le.kda.join(" / ") : ""),
      createEl("td", "", le ? le.cs : 0),
    );
    const Ve = createEl("td", "its");
    for (const et of le?.i || []) {
      const $e = getItem(et);
      const L = createEl("span", "mini");
      if ($e) {
        L.innerHTML = itemIconHtml($e);
        L.title = $e.n;
      }
      Ve.append(L);
    }
    De.append(Ve);
    if (hud.online) {
      De.append(createEl("td", "", P.bot ? "bot" : ui.pings[ie] ? `${ui.pings[ie]} ms` : "kurucu"));
    }
    return De;
  };

  hud.table = (P, ie) => {
    P.replaceChildren();
    for (const he of [0, 1]) {
      const le = createEl("table", "t" + he);
      const De = createEl("tr");
      for (const et of [
        `${he ? "Kırmızı" : "Mavi"} takım: ${ie?.k[he] ?? 0}`,
        "Seviye",
        "Skor",
        "Minyon",
        "Eşyalar",
        ...(hud.online ? ["Bağlantı"] : []),
      ]) {
        De.append(createEl("th", "", et));
      }
      const Re = createEl("thead");
      const Ve = createEl("tbody");
      Re.append(De);
      ui.info.roster.forEach((et, $e) => et.team === he && Ve.append(boardRow(et, $e, ie)));
      le.append(Re, Ve);
      P.append(le);
    }
  };

  ui.boardAt = 0;

  hud.board = (P) => {
    const ie = $("#board");
    if (P !== !ie.hidden) {
      ie.hidden = !P;
      if (P) {
        hud.table(ie, ui.snapshot);
        ui.boardAt = performance.now();
      }
    }
  };
}
