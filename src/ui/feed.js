import { $, createEl, setProp, toggleClass } from "../core/dom.js";
import { BOSSES } from "../data/bosses.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { getAbility } from "../data/rules.js";
import { ICONS, iconSvg } from "./icons.js";

export function installFeed(ui) {
  const { faces, hud, abilityBar, feed } = ui;

  const queueShout = (P, ie = "", he = 1900) => {
    if (ui.shoutQueue.length > 3) {
      ui.shoutQueue.shift();
    }
    ui.shoutQueue.push([P, ie, he]);
  };

  const playerNameOf = (P) => ui.info.roster[P]?.name || "?";

  const addFeed = (...P) => {
    const ie = createEl("li");
    ie.append(...P);
    feed.append(ie);
    while (feed.children.length > 5) {
      feed.firstChild.remove();
    }
    setTimeout(() => ie.remove(), 7e3);
    return ie;
  };

  const playerTag = (P) => {
    const ie = createEl("span", "who t" + ui.info.roster[P].team);
    ie.append(faces.copy(ui.info.roster[P].champ, 30), createEl("b", "", playerNameOf(P)));
    return ie;
  };

  const iconTag = (P, ie = "") => {
    const he = createEl("span", "pic " + ie);
    he.innerHTML = iconSvg(P);
    return he;
  };

  hud.event = (P, ie) => {
    const [he, le, De, Re, Ve] = P;
    const et = ui.info.roster;

    if (he === "kill" && et[De]) {
      if (et[le]) {
        addFeed(playerTag(le), iconTag(ICONS.fist), playerTag(De));
      } else {
        addFeed(iconTag(ICONS.fist, "t2"), playerTag(De));
      }
      if (De === ui.mySlot) {
        setProp($("#deadby"), "textContent", et[le] ? `Deviren: ${playerNameOf(le)}` : "");
      }
      if (Re && et[le]) {
        queueShout(`İlk tokat: ${playerNameOf(le)}`, "t" + et[le].team);
      } else if (le === ui.mySlot) {
        queueShout(
          Ve >= 7
            ? "Buralar senden soruluyor"
            : Ve >= 5
              ? "Kimse durduramıyor"
              : Ve >= 3
                ? "Coştun!"
                : `${playerNameOf(De)} yerde`,
          "t" + ui.myTeam,
        );
      } else if (et[le] && Ve >= 3) {
        queueShout(`${playerNameOf(le)} ${Ve >= 5 ? "durdurulamıyor" : "coştu"}`, "t" + et[le].team);
      }
    } else if (he === "tower") {
      const $e = le === ui.myTeam;
      addFeed(
        iconTag(ICONS.home, "t" + le),
        createEl("b", "", $e ? "Kulemiz yıkıldı" : "Rakip kule yıkıldı"),
      );
      queueShout($e ? "Kulemiz yıkıldı" : "Kule devrildi!", "t" + (1 - le));
    } else if (he === "koca") {
      queueShout(`${BOSSES[le]?.n || "Boss"} geldi`, "t2", 2400);
      addFeed(
        iconTag(ICONS.star, "t2"),
        createEl("b", "", `${BOSSES[le]?.n || "Boss"} arkada: ${BOSSES[le]?.d || ""}`),
      );
    } else if (he === "baron") {
      queueShout(
        `${BOSSES[De]?.b || "Boss"} buff’ı ${le === ui.myTeam ? "bizde" : "onlarda"}: ${BOSSES[De]?.d || ""}`,
        "t" + le,
        2400,
      );
    } else if (he === "no" && le === ui.mySlot) {
      hud.hint("Menzilde hedef yok");
    } else if (he === "cast") {
      const $e = ie.get(le);
      const L = $e && CHAMPIONS[$e.champ] && getAbility($e.champ, De, $e.flags & 16384)?.say;
      if (
        L &&
        (De === "r" || Math.random() < ($e.me ? 0.6 : 0.35)) &&
        !ui.statEls.some((ze) => ze.id === le && ze.big)
      ) {
        ui.statEls = ui.statEls.filter((ze) => ze.id !== le);
        ui.statEls.push({
          id: le,
          s: L,
          t: 0,
          big: De === "r",
        });
        if (ui.statEls.length > 4) {
          ui.statEls.shift();
        }
      }
    } else if (he === "say") {
      ui.statEls = ui.statEls.filter((ze) => ze.id !== le);
      ui.statEls.push({
        id: le,
        s: String(De),
        t: 0,
        big: !!Re,
      });
      if (ui.statEls.length > 5) {
        ui.statEls.shift();
      }
    } else if (he === "obuf") {
      queueShout(
        `${le === ui.myTeam ? "Bizim" : "Onların"}: ${BOSSES[De]?.b} (${BOSSES[De]?.d})`,
        "t" + le,
        2200,
      );
    } else if (he === "lvl" && le === ui.me?.id) {
      toggleClass(abilityBar, "pop", true);
    } else if (he === "buy" && le === ui.mySlot) {
      ui.shopKey = "";
    }
  };

  hud.say = queueShout;

  hud.hint = (P, ie = 1800) => {
    const he = $("#hint");
    he.textContent = P;
    toggleClass(he, "on", !!P);
    clearTimeout(hud.ht);
    if (ie) {
      hud.ht = setTimeout(() => toggleClass(he, "on", false), ie);
    }
  };
}
