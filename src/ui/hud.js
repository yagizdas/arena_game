import { $, createEl } from "../core/dom.js";
import { STATE } from "../render/actors/state-flags.js";
import { VIEW, screenToWorld, worldToView } from "../render/view.js";
import { ARENA } from "../data/arena.js";
import { TEAM_COLORS, TEAM_TEXT_COLORS } from "../data/colors.js";
import { paintMinimap } from "../render/map/minimap.js";
import { installAugmentPanel } from "./augment-panel.js";
import { installFeed } from "./feed.js";
import { ABILITY_KEYS, getItem, itemId } from "./format.js";
import { installHudUpdate } from "./hud-update.js";
import { ICONS, iconSvg } from "./icons.js";
import { installScoreboard } from "./scoreboard.js";
import { installShop } from "./shop.js";
import { installStatPanel } from "./stat-panel.js";
import { installTooltip } from "./tooltip.js";

export function createHud({ act: act, faces: faces, still: still }) {
  const ui = {};
  const hud = {};
  const abilityBar = $("#abs");
  const itemBar = $("#items");
  const feed = $("#feed");
  const shoutBox = $("#shout");
  const tip = $("#tip");
  const abilityEls = {};
  const itemEls = [];
  ui.info = null;
  ui.mySlot = 0;
  ui.myTeam = 0;
  ui.me = null;
  ui.snapshot = null;
  ui.openPanel = null;
  ui.selectedItem = null;
  ui.shopKey = "";
  ui.shoutQueue = [];
  ui.shoutUntil = 0;
  ui.statEls = [];
  ui.pings = [];
  ui.myUnit = null;
  let lastUnit = null;

  for (const P of document.querySelectorAll(".x")) {
    P.innerHTML = iconSvg(ICONS.x);
  }

  $("#b-chat").innerHTML = iconSvg(ICONS.chat);
  $("#b-score").innerHTML = iconSvg(ICONS.list);
  $("#b-menu").innerHTML = iconSvg(ICONS.gear);
  $("#b-atk").innerHTML = iconSvg(ICONS.fist);

  // the passive sits before Q: nothing to press, only to read
  const passiveEl = createEl("button", "ab passive");
  passiveEl.type = "button";
  passiveEl.dataset.k = "p";
  passiveEl.append(createEl("span", "pic"));
  {
    const slot = createEl("div", "slot sm kp");
    slot.append(passiveEl);
    abilityBar.append(slot);
  }

  for (const P of ABILITY_KEYS) {
    const ie = createEl("div", "slot " + (P > "c" && P < "g" && P !== "e" ? "sm" : "") + " k" + P);
    ie.innerHTML = `<button type="button" class="ab" data-k="${P}"><span class="pic"></span><i class="cd"></i><em></em><kbd>${P.toUpperCase()}</kbd></button><button type="button" class="plus" data-learn="${P}">${iconSvg(ICONS.plus)}</button><span class="pips"></span>`;
    abilityBar.append(ie);
    abilityEls[P] = {
      w: ie,
      b: ie.firstChild,
      pic: ie.querySelector(".pic"),
      em: ie.querySelector("em"),
      plus: ie.querySelector(".plus"),
      pips: ie.querySelector(".pips"),
    };
    if ("df".includes(P)) {
      abilityEls[P].plus.remove();
    }
  }

  for (let P = 0; P < 6; P++) {
    const ie = createEl("button", "item");
    ie.type = "button";
    ie.dataset.i = P;
    itemBar.append(ie);
    itemEls.push(ie);
    ie.addEventListener("click", () => {
      if (getItem(ui.me?.i[P])?.use) {
        act({
          c: "use",
          i: P,
        });
      } else {
        hud.shop(true, itemId(ui.me?.i[P]));
      }
    });
  }

  Object.assign(ui, {
    act,
    faces,
    hud,
    abilityBar,
    feed,
    shoutBox,
    tip,
    abilityEls,
    passiveEl,
    itemEls,
  });

  installTooltip(ui);
  installShop(ui);
  installScoreboard(ui);
  installFeed(ui);
  installAugmentPanel(ui);
  installStatPanel(ui);
  installHudUpdate(ui);
  const { showTip, shopEl } = ui;
  const mapCanvas = $("#map");
  const mapCtx = mapCanvas.getContext("2d");
  let mapWidth = 0;
  let mapHeight = 0;
  const mapZ0 = ARENA.Z0;
  const mapZ1 = ARENA.Z1;

  // the minimap is turned like the camera: the lane goes from the bottom left to the top right
  const MAP_SPAN_X = 2 * ARENA.X * VIEW.cos + (mapZ1 - mapZ0) * VIEW.sin;
  const midZ = (mapZ0 + mapZ1) / 2;
  const toMap = (x, z) => {
    const [right, down] = worldToView(x, z - midZ);
    const scale = mapWidth / MAP_SPAN_X;
    return [mapWidth / 2 + right * scale, mapHeight / 2 + down * scale];
  };

  hud.mapAt = (P, ie) => {
    const he = mapCanvas.getBoundingClientRect();
    const scale = MAP_SPAN_X / he.width;
    const [x, z] = screenToWorld((P - he.left - he.width / 2) * scale, (ie - he.top - he.height / 2) * scale);
    return {
      x: Math.max(-ARENA.X, Math.min(ARENA.X, x)),
      z: Math.max(mapZ0, Math.min(mapZ1, z + midZ)),
    };
  };

  hud.sizeMap = (P) => {
    const ie = mapCanvas.getBoundingClientRect();
    if (!ie.width) {
      return;
    }
    mapWidth = mapCanvas.width = Math.round(ie.width * P);
    mapHeight = mapCanvas.height = Math.round(ie.height * P);
    lastUnit = document.createElement("canvas");
    lastUnit.width = mapWidth;
    lastUnit.height = mapHeight;
    // painted straight first, then turned into place
    const scale = mapWidth / MAP_SPAN_X;
    const flat = document.createElement("canvas");
    flat.width = Math.round(2 * ARENA.X * scale);
    flat.height = Math.round((mapZ1 - mapZ0) * scale);
    const he = flat.getContext("2d");
    he.fillStyle = "#5a4323";
    he.fillRect(0, 0, flat.width, flat.height);
    try {
      paintMinimap?.(he, flat.width, flat.height);
    } catch {}
    he.fillStyle = "#4f9a3cd0";
    for (const [x, z, w, d] of ARENA.BUSHES) {
      he.beginPath();
      he.ellipse((x + ARENA.X) * scale, (z - mapZ0) * scale, w * scale, d * scale, 0, 0, 7);
      he.fill();
    }
    const out = lastUnit.getContext("2d");
    out.translate(mapWidth / 2, mapHeight / 2);
    out.rotate(-VIEW.angle);
    out.lineWidth = 3 * P;
    out.strokeStyle = "#0a131c";
    out.beginPath();
    out.roundRect(-flat.width / 2, -flat.height / 2, flat.width, flat.height, 7 * P);
    out.stroke();
    out.clip();
    out.drawImage(flat, -flat.width / 2, -flat.height / 2);
  };

  hud.drawMap = (P, ie, he) => {
    if (!lastUnit) {
      return;
    }
    const Re = mapHeight / 150;
    mapCtx.clearRect(0, 0, mapWidth, mapHeight);
    mapCtx.drawImage(lastUnit, 0, 0);
    for (const Ve of P) {
      if (Ve.kind !== "c") {
        mapCtx.fillStyle = TEAM_COLORS[Ve.team];
        const [et, $e] = toMap(Ve.x, Ve.z);
        if (Ve.kind === "t" || Ve.kind === "n") {
          const L = (Ve.kind === "n" ? 13 : 9) * Re;
          mapCtx.strokeStyle = "#0a131c";
          mapCtx.lineWidth = 2 * Re;
          mapCtx.beginPath();
          mapCtx.roundRect(et - L / 2, $e - L / 2, L, L, 2 * Re);
          mapCtx.fill();
          mapCtx.stroke();
        } else {
          mapCtx.beginPath();
          mapCtx.arc(et, $e, (Ve.kind === "b" ? 5.5 : Ve.kind === "j" ? 3 : 1.9) * Re, 0, 7);
          mapCtx.fill();
        }
      }
    }
    for (const Ve of P) {
      if (Ve.kind === "c") {
        const [et, $e] = toMap(Ve.x, Ve.z);
        const L = (Ve.me ? 10 : 8.5) * Re;
        mapCtx.save();
        mapCtx.beginPath();
        mapCtx.arc(et, $e, L, 0, 7);
        mapCtx.fillStyle = TEAM_COLORS[Ve.team];
        mapCtx.fill();
        mapCtx.beginPath();
        mapCtx.arc(et, $e, L - 1.6 * Re, 0, 7);
        mapCtx.clip();
        faces.draw(mapCtx, Ve.champ, et - L, $e - L, L * 2);
        mapCtx.restore();
        if (Ve.me) {
          mapCtx.strokeStyle = "#fff";
          mapCtx.lineWidth = 1.7 * Re;
          mapCtx.beginPath();
          mapCtx.arc(et, $e, L, 0, 7);
          mapCtx.stroke();
        }
      }
    }
    mapCtx.strokeStyle = "#e9e2d2cc";
    mapCtx.lineWidth = 1.5 * Re;
    mapCtx.beginPath();
    for (const { x, z } of ie) {
      mapCtx.lineTo(...toMap(x, z));
    }
    mapCtx.closePath();
    mapCtx.stroke();
  };

  const depth = (unit) => worldToView(unit.x, unit.z)[1];

  hud.bars = (P, ie, he, le, De, Re, Ve) => {
    P.textAlign = "center";
    P.textBaseline = "middle";
    P.lineJoin = "round";
    const et = [...he].sort((L, ze) => (L.kind === "c") - (ze.kind === "c") || depth(L) - depth(ze));
    const $e = [];

    for (const L of et) {
      L.$up = 0;
    }

    for (const L of et
      .filter((ze) => ze.kind === "c" && ze.hp > 0)
      .sort((ze, Oe) => Oe.me - ze.me || depth(Oe) - depth(ze))) {
      const ze = le(L.x, L.y + (L.$h || 2), L.z);
      if (!ze) {
        continue;
      }
      let Oe = ze[1];
      for (let Bt = 0; Bt < 4; Bt++) {
        const ye = $e.find((gt) => Math.abs(gt[0] - ze[0]) < 112 * Re && Math.abs(gt[1] - Oe) < 31 * Re);
        if (!ye) {
          break;
        }
        Oe = ye[1] - 32 * Re;
      }
      L.$goal = Math.max(-96 * Re, Oe - ze[1]);
      $e.push([ze[0], ze[1] + L.$goal]);
      L.$off = (L.$off || 0) + (L.$goal - (L.$off || 0)) * Math.min(1, ie * 10);
      L.$up = L.$off;
    }

    for (const L of et) {
      if (
        L.hp <= 0 ||
        (L.kind === "m" && L.hp >= L.max && L !== De) ||
        (L.kind === "s" && !L.big && L.hp >= L.max && L !== De) ||
        L.flags & 1310720 ||
        (L.kind === "j" && L.hp >= L.max && L !== De)
      ) {
        continue;
      }
      const ze = le(L.x, L.y + (L.$h || 2), L.z);
      if (!ze) {
        continue;
      }
      ze[1] += L.$up;
      const Oe = L.kind === "c";
      const Bt =
        {
          c: 92,
          m: L.big ? 46 : 34,
          t: 104,
          n: 138,
          j: 84,
          b: 150,
          s: L.big ? 52 : 28,
        }[L.kind] * Re;
      const ye =
        {
          c: 12,
          m: 5,
          t: 9,
          n: 11,
          j: 8,
          b: 12,
          s: L.big ? 6 : 4,
        }[L.kind] * Re;
      const gt = Math.round(ze[0] - Bt / 2 + (Oe ? 8 * Re : 0));
      const g = Math.round(ze[1] - ye - (Oe ? 8 : 4) * Re);
      P.fillStyle = "#0a131ce6";
      P.beginPath();
      P.roundRect(gt - 2, g - 2, Bt + 4, ye + 4, Math.min(5, ye / 2 + 2));
      P.fill();
      const M = Math.max(L.max, L.hp + L.shield);
      const h = L.hp / M;
      const m = L.shield / M;
      P.fillStyle = L.flags & 512 ? "#8d7f70" : L.me ? "#56c26a" : TEAM_COLORS[L.team];
      P.beginPath();
      P.roundRect(gt, g, Math.max(1, Bt * h), ye, 3);
      P.fill();
      if (m > 0) {
        P.fillStyle = "#fff3df";
        P.fillRect(gt + Bt * h, g, Bt * m, ye);
      }
      if (Oe) {
        P.fillStyle = "#ffffff30";
        P.fillRect(gt, g, Bt * h, ye * 0.35);
        P.fillStyle = "#0a131c99";
        const S = L.max > 2400 ? 200 : 100;
        for (let Qe = S; Qe < M; Qe += S) {
          P.fillRect(gt + (Bt * Qe) / M, g, Qe % 1e3 ? 1 : 2, Qe % 1e3 ? ye * 0.55 : ye);
        }
        const N = 20 * Re;
        P.fillStyle = "#0a131c";
        P.beginPath();
        P.roundRect(gt - N - 1, g - (N - ye) / 2 - 1, N + 1, N + 2, 6 * Re);
        P.fill();
        P.fillStyle = "#e9e2d2";
        P.font = `800 ${14 * Re}px Gabarito`;
        P.fillText(String(L.lvl || 1), gt - N / 2, g + ye / 2 + 1);
        P.font = `700 ${13.5 * Re}px Gabarito`;
        P.lineWidth = 3.5;
        P.strokeStyle = "#0a131cd0";
        P.fillStyle = L.me ? "#ffffff" : TEAM_TEXT_COLORS[L.team];
        const O = g - 11 * Re;
        P.strokeText(L.name, ze[0], O);
        P.fillText(L.name, ze[0], O);
        const Ae =
          L.flags & 16777216
            ? "mağara adamı"
            : L.flags & 32768
              ? "aşırı ısındı"
              : L.flags & 131072
                ? "T-pose"
                : L.flags & 524288
                  ? "çiziyor"
                  : L.flags & 2
                    ? "sersem"
                    : L.flags & 4194304
                      ? "ikinci can"
                      : L.fx2 & STATE.hidden
                        ? "gizli"
                        : "";
        if (Ae) {
          P.font = `600 ${12 * Re}px Gabarito`;
          P.strokeText(Ae, ze[0], g + ye + 11 * Re);
          P.fillStyle = "#dcb768";
          P.fillText(Ae, ze[0], g + ye + 11 * Re);
        }
        if (L.me) {
          const Qe = still ? 0 : Math.sin(Ve * 4) * 2.5;
          const ae = ze[0];
          const ge = O - 13 * Re + Qe;
          P.strokeStyle = "#df1d1c";
          P.lineCap = "round";
          P.lineWidth = 4.5 * Re;
          P.beginPath();
          P.moveTo(ae + 3 * Re, ge - 20 * Re);
          P.quadraticCurveTo(ae - 3 * Re, ge - 10 * Re, ae, ge);
          P.moveTo(ae - 8 * Re, ge - 7 * Re);
          P.lineTo(ae, ge);
          P.lineTo(ae + 8 * Re, ge - 8 * Re);
          P.stroke();
        }
      }
    }

    for (const L of ui.statEls) {
      L.t += ie;
      const ze = he.find((m) => m.id === L.id);
      const Oe = ze && le(ze.x, ze.y + (ze.$h || 2), ze.z);
      if (!Oe) {
        continue;
      }
      const Bt = Re * (L.big ? 1.2 : 1);
      const ye = Math.min(1, (1.9 - L.t) / 0.25);
      const gt = still ? 1 : L.t < 0.12 ? 0.7 + L.t * 2.9 : 1;
      const g = Oe[1] + (ze.$up || 0) - (ze.me ? 72 : 48) * Re;
      P.save();
      P.globalAlpha = Math.max(0, ye);
      P.translate(Math.round(Oe[0] + 14 * Bt), Math.round(g));
      P.scale(gt, gt);
      P.font = `700 ${15 * Bt}px Gabarito`;
      const M = P.measureText(L.s).width + 20 * Bt;
      const h = 27 * Bt;
      P.fillStyle = L.big ? "#df1d1c" : "#e9e2d2";
      P.beginPath();
      P.roundRect(-M / 2, -h, M, h, 11 * Bt);
      P.moveTo(-15 * Bt, -2);
      P.lineTo(-13 * Bt, 9 * Bt);
      P.lineTo(-3 * Bt, -2);
      P.fill();
      P.fillStyle = L.big ? "#fff" : "#0a131c";
      P.fillText(L.s, 0, -h / 2 + 1);
      P.restore();
    }

    ui.statEls = ui.statEls.filter((L) => L.t < 1.9);
  };

  hud.stop = () => {
    ui.info = null;
    ui.me = ui.snapshot = ui.myUnit = null;
    shopEl.hidden = true;
    ui.openPanel = null;
    $("#board").hidden = true;
    ui.resetAugments();
    hud.stats(false);
    showTip(null);
  };

  hud.my = () => ui.me;

  hud.esc = () => {
    if (ui.openPanel === "shop") {
      hud.shop(false);
      return true;
    }
    return false;
  };

  return hud;
}
// ---------- pepi: harita, müzik, çizim ----------
