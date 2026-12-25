import { $, createEl, setCssVar, setProp, toggleClass } from "../core/dom.js";
import { BOSSES } from "../data/bosses.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { ITEMS } from "../data/items.js";
import { quotePurchase } from "../data/rules.js";
import { MAX_RANK } from "../data/spells.js";
import {
  ABILITY_KEYS,
  canShop,
  formatClock,
  formatDecimal,
  formatNumber,
  getItem,
  itemIconHtml,
  itemId,
} from "./format.js";
import { ICONS, iconSvg } from "./icons.js";

/** Whose network keeps the two machines from talking directly. */
const relayReason = ({ mine, theirs } = {}) => {
  const bad = (state) => state === "strict" || state === "closed";
  const who =
    bad(mine) && bad(theirs) ? "ikinizin ağı" : bad(mine) ? "senin ağın" : bad(theirs) ? "kurucunun ağı" : "";
  return who ? `aracıdan gidiyor: ${who} doğrudan bağlantıyı engelliyor` : "aracıdan gidiyor";
};

export function installHudUpdate(ui) {
  const {
    faces,
    hud,
    abilityBar,
    feed,
    shoutBox,
    abilityEls,
    passiveEl,
    itemEls,
    abilityOf,
    refreshIcons,
    showTip,
    buildShelf,
    renderWare,
  } = ui;

  const teamTables = [[], []];

  hud.start = (P) => {
    ui.info = P;
    ui.mySlot = P.me;
    ui.myTeam = P.roster[ui.mySlot].team;
    ui.me = ui.snapshot = ui.myUnit = null;
    ui.pings = [];
    ui.shoutQueue = [];
    ui.statEls = [];
    feed.replaceChildren();
    shoutBox.className = "";
    for (const le of ["shop", "board", "end", "pause"]) {
      $("#" + le).hidden = true;
    }
    ui.openPanel = null;
    ui.selectedItem = null;
    $("#dead").hidden = true;
    ui.resetAugments();
    for (const le of ABILITY_KEYS) {
      const De = abilityOf(le);
      abilityEls[le].pic.innerHTML = iconSvg(ICONS[De.ic] || ICONS[De.i] || ICONS.star);
      abilityEls[le].b.setAttribute("aria-label", `${le.toUpperCase()}: ${De.n}`);
      if (abilityEls[le].plus) {
        abilityEls[le].plus.setAttribute("aria-label", `${De.n} geliştir`);
      }
      abilityEls[le].pips.replaceChildren(
        ...Array.from(
          {
            length: MAX_RANK[le] || 0,
          },
          () => createEl("i"),
        ),
      );
    }
    passiveEl.lastChild.innerHTML = iconSvg(ICONS[CHAMPIONS[P.roster[ui.mySlot].champ].p.ic] || ICONS.star);
    passiveEl.setAttribute("aria-label", `Pasif: ${CHAMPIONS[P.roster[ui.mySlot].champ].p.n}`);
    const ie = $("#face canvas");
    const he = ie.getContext("2d");
    he.clearRect(0, 0, 128, 128);
    faces.draw(he, P.roster[ui.mySlot].champ, 0, 0, 128);
    buildShelf();
    toggleClass(document.documentElement, "red", ui.myTeam === 1);
    hud.roster(P.roster);
  };

  hud.roster = (P) => {
    ui.info.roster = P;
    for (const ie of [0, 1]) {
      const he = document.querySelector(`.faces.t${ie}`);
      he.replaceChildren();
      teamTables[ie] = P.map((le, De) => [le, De])
        .filter(([le]) => le.team === ie)
        .map(([le, De]) => {
          const Re = createEl("span", De === ui.mySlot ? "me" : "");
          Re.append(faces.copy(le.champ, 38), createEl("em"), createEl("i"));
          Re.title = le.name;
          he.append(Re);
          return [De, Re];
        });
    }
  };

  hud.pings = (P) => {
    ui.pings = P;
  };

  hud.info = () => ui.info;
  let Be = 0;

  hud.tick = (P, ie) => {
    ui.snapshot = ie.snap;
    ui.myUnit = ie.unit;

    if (!ui.snapshot || !ui.info || ((ui.me = ui.snapshot.c[ui.mySlot]), !ui.me)) {
      return;
    }

    ui.me.id = ie.id;
    ui.me.f = ui.me.f ? 1 : 0;

    if (ui.me.f !== ui.lastF) {
      ui.lastF = ui.me.f;
      refreshIcons();
    }

    {
      const Mc_ = ui.info.roster[ui.mySlot].champ;
      const P_ = CHAMPIONS[Mc_];
      const M_ = $("#mtr");
      const on = !!P_.meter || (ui.me.f && ui.me.mt > 0);
      if (M_.hidden !== !on) {
        M_.hidden = !on;
      }
      if (on) {
        setCssVar(M_, "--v", (ui.me.mt | 0) + "%");
        setProp(
          M_.lastChild,
          "textContent",
          P_.meter && !(ui.me.f && (Mc_ === "ozan" || Mc_ === "mehmet"))
            ? Mc_ === "bora" && ui.me.mt > 78
              ? "Isı: dikkat!"
              : Mc_ === "berkay"
                ? ui.me.f
                  ? "Öfke: ayakta"
                  : ui.me.mt >= 100
                    ? "Öfke dolu, R’ye bas"
                    : `Öfke ${ui.me.mt | 0}/100`
                : Mc_ === "baris"
                  ? ui.me.mt
                    ? `Kombo x${Math.round(ui.me.mt / 33)}`
                    : "Kombo"
                  : Mc_ === "ozan"
                    ? `Lokma: +${Math.round(ui.me.mt * 4)} can`
                    : P_.meter
            : Mc_ === "ozan"
              ? "Açlık"
              : "Yakıt",
        );
        toggleClass(
          M_,
          "hot",
          (Mc_ === "bora" && ui.me.mt >= 50) || (Mc_ === "berkay" && (ui.me.f || ui.me.mt >= 100)),
        );
        toggleClass(M_, "max", Mc_ === "bora" && ui.me.mt > 78);
      }
      const B_ = $("#bufs");
      const k_ = ui.me.bf | 0;
      if (B_.$k !== k_) {
        B_.$k = k_;
        B_.replaceChildren(
          ...BOSSES.flatMap((q, i_) => {
            if (!q || !(k_ & (1 << i_))) {
              return [];
            }
            const c_ = createEl("span", "", q.b);
            c_.style.background = q.c;
            c_.style.color = q.t;
            return [c_];
          }),
        );
      }
      itemEls.forEach((q, i_) => toggleClass(q, "up", ui.me.up === i_));
    }

    const he = ui.me.rs > 0;
    ui.shoutUntil -= P;

    if (ui.shoutUntil <= 0 && ui.shoutQueue.length) {
      const [$e, L, ze] = ui.shoutQueue.shift();
      shoutBox.className = "";
      ui.fillShout(shoutBox, $e);
      shoutBox.offsetWidth;
      shoutBox.className = `${shoutBox.querySelector(".duel") ? "plate " : ""}${ze > 4e3 ? "big " : ""}go ${L}`;
      shoutBox.style.animationDuration = `${ze / 1e3}s`;
      ui.shoutUntil = (ze / 1e3) * 0.82;
    }

    for (const $e of ABILITY_KEYS) {
      const L = ABILITY_KEYS.indexOf($e);
      const ze = abilityOf($e);
      const Oe = abilityEls[$e];
      const Bt = ui.me.cd[L];
      const ye = L < 4 ? ui.me.cm[L] : ze.cd;
      const gt = L < 4 ? ui.me.r[L] : 1;
      setProp(Oe.em, "textContent", Bt > 0 ? (Bt >= 1 ? String(Math.ceil(Bt)) : formatDecimal(Bt)) : "");
      setCssVar(
        Oe.b,
        "--p",
        L < 4 && ui.myUnit?.flags & 16777216
          ? "0%"
          : L === 3 && ui.info.roster[ui.mySlot].champ === "berkay" && !ui.me.f
            ? (ui.me.mt | 0) + "%"
            : Bt > 0
              ? Math.max(0, 100 - (Bt / Math.max(0.1, ye)) * 100).toFixed(0) + "%"
              : "100%",
      );
      toggleClass(
        Oe.b,
        "wait",
        Bt > 0 ||
          (L < 4 && ui.myUnit?.flags & 16777216) ||
          (L === 3 && ui.info.roster[ui.mySlot].champ === "berkay" && !ui.me.f && ui.me.mt < 100),
      );
      toggleClass(Oe.b, "none", !gt);
      toggleClass(Oe.b, "again", !!ui.me.ag?.[L]);
      if (L < 4) {
        const g = ui.me.p > 0 && gt < MAX_RANK[$e] && ($e !== "r" || ui.me.l >= (gt ? 10 : 5));
        toggleClass(Oe.w, "can", g);
        setProp(Oe.plus, "tabIndex", g ? 0 : -1);
        if (Oe.r !== gt) {
          Oe.r = gt;
          [...Oe.pips.children].forEach((M, h) => toggleClass(M, "on", h < gt));
        }
      }
    }

    toggleClass(abilityBar, "pop", ui.me.p > 0);
    const le = ui.myUnit ? ui.myUnit.hp : 0;
    const De = ui.myUnit ? ui.myUnit.max : 1;
    const Re = $("#life");
    setCssVar(Re, "--v", ((le / De) * 100).toFixed(1) + "%");
    setCssVar(Re, "--s", (Math.min(1, ((ui.myUnit?.shield || 0) + le) / De) * 100).toFixed(1) + "%");
    setProp(Re.lastChild, "textContent", he ? "" : `${formatNumber(le)} / ${formatNumber(De)}`);
    Re.setAttribute("aria-valuenow", Math.round((le / De) * 100));
    setCssVar($("#xp"), "--v", (ui.me.x * 100).toFixed(0) + "%");
    setProp($("#lvl"), "textContent", String(ui.me.l));

    setCssVar(
      $("#vig"),
      "opacity",
      he ? ".0" : String(Math.max(0, Math.min(0.6, (0.34 - le / De) * 2.4)).toFixed(2)),
    );

    if ((Be -= P) > 0 && !ie.now) {
      return;
    }

    Be = 0.1;

    ui.me.i.forEach(($e, L) => {
      const ze = itemEls[L];
      if (ze.$s === $e) {
        return;
      }
      ze.$s = $e;
      const Oe = getItem($e);
      ze.innerHTML = Oe
        ? itemIconHtml(Oe) +
          ($e.includes(":") ? `<em>${+$e.split(":")[1] || 1}</em>` : "") +
          `<kbd>${L + 1}</kbd>`
        : "";
      ze.setAttribute("aria-label", Oe ? Oe.n : "Boş göz");
      toggleClass(ze, "use", Oe?.use);
    });

    const Ve = $("#gold");

    if (Ve.$g !== ui.me.g) {
      Ve.$g = ui.me.g;
      if (!Ve.firstChild) {
        Ve.innerHTML = iconSvg(ICONS.coin);
        Ve.append(createEl("b"));
      }
      Ve.lastChild.textContent = formatNumber(ui.me.g);
    }

    const et = CHAMPIONS[ui.info.roster[ui.mySlot].champ].build.find(
      ($e) => Object.hasOwn(ITEMS, $e) && !ui.me.i.some((L) => itemId(L) === $e),
    );

    toggleClass(Ve, "ready", canShop(ui.me) && et && quotePurchase(et, ui.me.i.map(itemId)).cost <= ui.me.g);

    setProp($("#k0"), "textContent", String(ui.snapshot.k[0]));
    setProp($("#k1"), "textContent", String(ui.snapshot.k[1]));
    setProp($("#clock"), "textContent", formatClock(ui.snapshot.t));

    setProp(
      $("#kocat"),
      "textContent",
      ui.snapshot.b > 0
        ? `Sürpriz boss ${formatClock(ui.snapshot.b)}`
        : `${BOSSES[-ui.snapshot.b]?.n || "Boss"} burada`,
    );

    setProp($("#kda"), "textContent", ui.me.kda.join(" / "));
    setProp($("#cs"), "textContent", `${ui.me.cs} minyon`);
    const { ping, relayed, wire, fps, hostFps, networks } = ie;
    setProp($("#ping"), "textContent", ping ? `${Math.round(ping)} ms` : "");
    toggleClass($("#ping"), "bad", relayed || ping > 90);
    // when it is slow, say where the time goes: the wire, this machine or the host's
    setProp(
      $("#net"),
      "textContent",
      ping > 55 || (ping && relayed)
        ? [
            relayed ? relayReason(networks) : wire ? `hat ${Math.round(wire)} ms` : "",
            `sen ${Math.round(fps)} fps`,
            hostFps ? `kurucu ${Math.round(hostFps)} fps` : "",
          ]
            .filter(Boolean)
            .join(", ")
        : "",
    );

    for (const $e of teamTables) {
      for (const [L, ze] of $e) {
        const Oe = ui.snapshot.c[L];
        if (Oe) {
          toggleClass(ze, "out", Oe.rs > 0);
          setProp(ze.children[1], "textContent", Oe.rs > 0 ? String(Oe.rs) : "");
          setProp(ze.children[2], "textContent", String(Oe.l));
        }
      }
    }

    $("#dead").hidden = !he;

    if (he) {
      setProp($("#deadt"), "textContent", String(ui.me.rs));
    }

    ui.renderAugments();
    ui.renderStats();

    renderWare();

    if (!$("#board").hidden && performance.now() - ui.boardAt > 900) {
      ui.boardAt = performance.now();
      hud.table($("#board"), ui.snapshot);
    }

    if (ui.tipTarget && !ui.tipTarget.isConnected) {
      showTip(null);
    }
  };
}
