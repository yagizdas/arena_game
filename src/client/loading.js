import { Group, PerspectiveCamera } from "three";
import { sendCommand } from "./commands.js";
import { applyGraphics, frame, resize } from "./frame.js";
import { initInput } from "./input.js";
import { renderPortraits } from "./lobby.js";
import { initMenu, selectChampion, showView } from "./menu.js";
import { joinRoom } from "./rooms.js";
import { CHAMPION_IDS, app } from "./state.js";
import { $, REDUCED_MOTION, bodyEl } from "../core/dom.js";
import { parseJson, sessionStore } from "../core/storage.js";
import { normalizeRoomCode } from "../net/ids.js";
import { createActors } from "../render/actors/index.js";
import { applyDaylight } from "../render/environment.js";
import { createLobbyScene } from "../render/lobby/scene.js";
import { MINION_FIGURE } from "../render/minion/data.js";
import { initDrawingBoard } from "../ui/drawing-board.js";
import { createHud } from "../ui/hud.js";
import { portraitPainter } from "../ui/portraits.js";

export async function loadGame() {
  app.anisotropy = Math.min(8, app.renderer.capabilities.getMaxAnisotropy());
  const small = Math.min(innerWidth, innerHeight) < 560;

  await Promise.all([
    document.fonts.load('20px "Bagel Fat One"', "Aşğİ"),
    document.fonts.load('700 20px "Cinzel"', "Aşğİ"),
    document.fonts.load("600 20px Gabarito", "Aş"),
    document.fonts.load("900 20px Gabarito", "Aş"),
  ]).catch(() => {});

  const backdrop = createLobbyScene(small ? 0.5 : 0.8);
  const camera = new PerspectiveCamera(32, 1, 0.1, 400);
  const group = new Group();
  group.scale.setScalar(1 / 0.62);
  backdrop.scene.add(group);
  applyDaylight(backdrop, 0.5);

  app.lobby = {
    w: backdrop,
    cam: camera,
    g: group,
    units: [],
    t: 0,
    yaw: 0,
    yaw0: 0,
    actors: await createActors(group, MINION_FIGURE, {
      still: REDUCED_MOTION,
      aniso: app.anisotropy,
      champs: CHAMPION_IDS,
    }),
  };

  renderPortraits();

  initDrawingBoard((d) =>
    sendCommand({
      c: "art",
      d,
    }),
  );

  app.hud = createHud({
    act: sendCommand,
    faces: portraitPainter,
    still: REDUCED_MOTION,
  });

  initMenu();
  initInput();
  applyGraphics();
  addEventListener("resize", resize);
  selectChampion(app.champion, true);
  showView("home");
  $("#load").classList.add("off");
  bodyEl.classList.remove("loading");
  bodyEl.classList.add("ready");

  setTimeout(
    () => {
      if (app.mode === "menu") {
        $("#load").hidden = true;
      }
    },
    REDUCED_MOTION ? 0 : 500,
  );

  requestAnimationFrame(frame);
  const invitedCode = normalizeRoomCode(new URLSearchParams(location.hash.slice(1)).get("oda"));
  const savedRoom = parseJson(sessionStore.get("room"));

  if (invitedCode.length === 5) {
    if (savedRoom?.code === invitedCode && savedRoom.tok) {
      joinRoom(invitedCode, savedRoom.tok);
    } else {
      $("#code").value = invitedCode;
      showView("join");
      $("#joinsay").textContent = `${invitedCode} odasına davetlisin.`;
    }
  }
}
