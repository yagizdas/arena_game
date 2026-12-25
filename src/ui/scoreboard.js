import { $ } from "../core/dom.js";
import { renderMatchTable, summarizeMatch } from "./match-table.js";

export function installScoreboard(ui) {
  const { hud } = ui;

  hud.table = (root, snapshot, full = false) =>
    renderMatchTable(root, summarizeMatch(ui.info.roster, ui.mySlot, snapshot), {
      full,
      extraTitle: "Bağlantı",
      extra:
        hud.online && !full
          ? (slot) => (ui.info.roster[slot].bot ? "bot" : ui.pings[slot] ? `${ui.pings[slot]} ms` : "kurucu")
          : null,
    });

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
