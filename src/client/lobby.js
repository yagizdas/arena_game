import { PerspectiveCamera, Vector3 } from "three";
import { tickSelect } from "./select.js";
import { CHAMPION_IDS, app, glCanvas, overlay } from "./state.js";
import { $, REDUCED_MOTION } from "../core/dom.js";
import { environment } from "../render/environment.js";
import { portraits } from "../ui/portraits.js";

const createLobbyUnit = (id, champ, x, z, yaw, extra) => ({
  id: id,
  kind: "c",
  team: 0,
  x: x,
  z: z,
  y: 0,
  yaw: yaw,
  hp: 1,
  max: 1,
  flags: 0,
  aseq: 0,
  cseq: 0,
  slot: 0,
  tier: 0,
  shield: 0,
  champ: champ,
  name: "",
  me: false,
  big: false,
  rng: false,
  pose: "show",
  ...extra,
});

const aimLobbyLight = () => {
  const A = app.lobby.w.key;
  A.position.copy(app.lobby.w.sun).multiplyScalar(24);
  A.target.updateMatrixWorld();
};

export function renderPortraits() {
  const e = new PerspectiveCamera(13.6, 1, 0.1, 200);
  const t = app.renderer.getPixelRatio();
  app.renderer.setPixelRatio(1);
  app.renderer.setSize(176, 176, false);
  aimLobbyLight();
  environment.look.value.set(0.35, 3.75, 9);
  e.position.set(0.3, 3.75, 7.6);
  e.lookAt(0, 3.36, 0);
  app.renderer.toneMappingExposure = 1.5;
  CHAMPION_IDS.forEach((i, n) => {
    const s = [createLobbyUnit(9e4 + n, i, 0, 0, 0.12)];
    for (let a = 0; a < 4; a++) {
      app.lobby.actors.update(0.05, s);
    }
    app.renderer.render(app.lobby.w.scene, e);
    const o = document.createElement("canvas");
    o.width = o.height = 176;
    o.getContext("2d").drawImage(glCanvas, 0, 0, 176, 176);
    portraits.set(i, o);
  });
  app.lobby.actors.update(0.05, []);
  app.renderer.setPixelRatio(t);
  app.renderer.toneMappingExposure = 1;
}

function updateLobbyLineup() {
  const A = app.session?.view?.();
  const e =
    app.view === "room" && A
      ? A.seats
      : app.view === "select" && A
        ? A.seats.filter((n) => n.team === A.seats.find((o) => o.id === A.you)?.team)
        : null;
  const t = e?.find((n) => n.id === A.you);
  const i = [
    createLobbyUnit(1e3 + CHAMPION_IDS.indexOf(app.champion), app.champion, 0, 0, app.lobby.yaw, {
      team: t?.team ?? 0,
      me: true,
    }),
  ];
  if (e && !app.portrait) {
    const n = [0, 0];
    for (const s of e) {
      if (s !== t) {
        // in champion select my own team stands on both sides of me
        const flank = app.view === "select" ? n[0]++ % 2 : s.team;
        const o = flank ? 1 : -1;
        const a = app.view === "select" ? (n[0] - 1) >> 1 : n[s.team]++;
        i.push(
          createLobbyUnit(
            2e3 + s.id * 20 + CHAMPION_IDS.indexOf(s.champ),
            s.champ,
            o * (1.2 + a * 0.8),
            -1.7 - a * 1.2,
            -o * 0.25,
            {
              team: s.team,
              slot: 1 + (s.id % 9),
              name: s.name,
            },
          ),
        );
      }
    }
  }
  return i;
}

const lobbyPoint = new Vector3();

export function drawLobby(dt) {
  tickSelect();
  app.lobby.t += dt;
  const sway = REDUCED_MOTION ? 0 : Math.sin(app.lobby.t * 0.45) * 0.55;
  app.lobby.yaw = app.lobby.yaw0 + sway;
  environment.time.value += REDUCED_MOTION ? 0 : dt;
  environment.look.value.set(0, 3.7, 9);
  const camera = app.lobby.cam;

  const framing = app.portrait
    ? {
        p: [0, 2.7, 14.2],
        l: [0, 2.25, 0],
      }
    : app.viewHeight < 520
      ? {
          p: [0, 2.6, 14],
          l: [0, 2.1, 0],
        }
      : {
          p: [0, 2.35, 12.6],
          l: [0, 2.3, 0],
        };

  camera.position.set(...framing.p);
  camera.lookAt(...framing.l);
  camera.aspect = app.viewWidth / app.viewHeight;

  if (app.portrait) {
    camera.setViewOffset(
      app.viewWidth,
      app.viewHeight,
      0,
      app.viewHeight * 0.21,
      app.viewWidth,
      app.viewHeight,
    );
  } else {
    const [left, right] = {
      select: ["#d-side", "#info"],
      champs: ["#side", "#info"],
    }[app.view] || ["#side", "#news"];
    const n = $(left).getBoundingClientRect().right;
    const s = $(right).getBoundingClientRect().left;
    camera.setViewOffset(
      app.viewWidth,
      app.viewHeight,
      app.viewWidth / 2 - (n + s) / 2,
      app.viewHeight < 520 ? 0 : app.viewHeight * 0.035,
      app.viewWidth,
      app.viewHeight,
    );
  }

  camera.updateProjectionMatrix();
  app.lobby.units = updateLobbyLineup();
  app.lobby.actors.update(dt, app.lobby.units);
  app.lobby.w.motes?.update?.(dt);
  aimLobbyLight();
  app.renderer.render(app.lobby.w.scene, camera);
  app.post.apply("menu", app.lobby.t);
  overlay.clearRect(0, 0, app.viewWidth, app.viewHeight);
  overlay.textAlign = "center";
  overlay.lineJoin = "round";

  for (const n of app.lobby.units) {
    if (n.name) {
      lobbyPoint.set(n.x / 0.62, 2.75 / 0.62, n.z / 0.62).project(camera);
      const s = ((lobbyPoint.x + 1) / 2) * app.viewWidth;
      const o = ((1 - lobbyPoint.y) / 2) * app.viewHeight;
      overlay.font = "700 17px Gabarito";
      overlay.lineWidth = 4;
      overlay.strokeStyle = "#0a131cc0";
      overlay.strokeText(n.name, s, o);
      overlay.fillStyle = n.team ? "#ffb0a6" : "#a9ccff";
      overlay.fillText(n.name, s, o);
    }
  }
}
