import { WebGLRenderer } from "three";
import { $ } from "../core/dom.js";
import { clamp } from "../core/math.js";
import { localStore } from "../core/storage.js";
import { CHAMPIONS } from "../data/champions/index.js";

export const settings = {
  snd: localStore.get("snd") !== "0",
  fast: localStore.get("fast") === "1",
  cam: localStore.get("cam") !== "0",
  gfx: ["guzel", "akici"].includes(localStore.get("gfx")) ? localStore.get("gfx") : "oto",
  vol: clamp(+(localStore.get("vol") ?? 80) || 0, 0, 100),
};

export const CHAMPION_IDS = Object.keys(CHAMPIONS);
export const TEAM_SIZES = [1, 2, 3, 5];
export const BOT_LEVELS = ["Kolay", "Normal", "Zor"];
export const app = {};

app.champion = Object.hasOwn(CHAMPIONS, localStore.get("champ") || "")
  ? localStore.get("champ")
  : CHAMPION_IDS[Math.floor(Math.random() * CHAMPION_IDS.length)];

app.session = null;
app.mode = "menu";
app.view = "home";

export const roomOptions = {
  size: +(localStore.get("size") || 1),
  skill: +(localStore.get("skill") ?? 1),
  map: +(localStore.get("map") || 0) ? 1 : 0,
};

if (!TEAM_SIZES.includes(roomOptions.size)) {
  roomOptions.size = 1;
}

if (!BOT_LEVELS[roomOptions.skill]) {
  roomOptions.skill = 1;
}

app.match = null;
app.stage = null;
app.lobby = null;
app.hud = null;
app.anisotropy = 4;
app.gestured = false;
export const units = [];
export const unitsById = new Map();
export const lastSeen = new Map();
export const portraitCache = {};
export const indicatorCache = new Map();

export const pointer = {
  x: 0,
  y: 0,
  in: false,
  r: false,
  sent: 0,
};

export const glCanvas = $("#gl");
export const overlayCanvas = $("#over");
export const overlay = overlayCanvas.getContext("2d");
app.renderer = null;
app.post = null;
app.viewWidth = 1;
app.viewHeight = 1;
app.portrait = false;
app.touch = false;
app.maxPixelRatio = Math.min(devicePixelRatio || 1, 1.75);
app.shadowEvery = 1;
app.pixelRatio = app.maxPixelRatio;

try {
  app.renderer = new WebGLRenderer({
    canvas: glCanvas,
    // a dense screen hides the edges by itself, smoothing them again is wasted work
    antialias: (devicePixelRatio || 1) < 1.6,
    powerPreference: "high-performance",
  });
} catch {}
