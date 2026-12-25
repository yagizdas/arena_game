import { world } from "../current-map.js";
import { paintTexture } from "./helpers.js";
import { createCampusWall } from "./yeditepe.js";

// ---------- iki harita: PEPI Meydanı ve Yeditepe ----------
export const GROUND_RECOLOR = [
  // ground recolours per map
  {
    "#525c30": "#5a5a62",
    "#8f8650": "#9c8292",
    "#6c7442": "#7a6c86",
    "#33432a": "#4a4664",
    "#4f6238": "#75608c",
    "#8a7a62": "#8f7c74",
    "#b8a88c": "#d3bba2",
    "#6b5d3a": "#6a4a6e",
    "#2f4239": "#33284e",
    "#b58e6c": "#d98a6a",
    "#ffd9a0": "#ffc08a",
    "#d8b890": "#e0a8c0",
  },
  {
    "#525c30": "#4f7f35",
    "#8f8650": "#7fb04a",
    "#6c7442": "#6da043",
    "#33432a": "#3c7036",
    "#4f6238": "#5c9444",
    "#554634": "#5f7a48",
    "#8a7a62": "#a8a39a",
    "#b8a88c": "#dcd6ca",
    "#64553f": "#8f8a80",
    "#8c7759": "#c6bfb2",
    "#6b5d3a": "#8fc4cf",
    "#2f4239": "#3d8fb0",
    "#b58e6c": "#bfe6f2",
    "#ffd9a0": "#ffffff",
    "#d8b890": "#eafcff",
    "#3d2f1e": "#7c8c80",
    "#54452c": "#8b867c",
    "#8e7b62": "#b5afa4",
    "#b8a485": "#e6e1d6",
  },
];

export const FOG_COLORS = ["#7a5a86", "#bfd9e6"];

export const createHedge = (add, x0, x1) => createCampusWall(add, x0, x1);

export const createRug = (side) =>
  paintTexture(512, 320, (e, t, i) => {
    const c = side ? ["#8a1f24", "#ff8b3c", "#fff0dc"] : ["#1f3f86", "#8ad0ff", "#fff0dc"];
    e.fillStyle = "#1b1420";
    e.fillRect(0, 0, t, i);
    e.fillStyle = c[0];
    e.fillRect(12, 12, t - 24, i - 24);
    e.strokeStyle = c[1];
    e.lineWidth = 8;
    e.strokeRect(30, 30, t - 60, i - 60);
    e.textAlign = "center";
    e.textBaseline = "middle";
    e.fillStyle = c[2];
    e.font = '110px "Bagel Fat One",Gabarito,sans-serif';
    e.fillText(world.currentMap ? "7TEPE" : "BİLGİ", t / 2, i / 2 + 6, t - 100);
    for (const q of [74, t - 74]) {
      for (const v of [74, i - 74]) {
        e.beginPath();
        e.arc(q, v, 15, 0, 7);
        e.fill();
      }
    }
  });

// nobody knows which of the five comes: question mark rings
export const createPitTexture = () =>
  paintTexture(1024, 683, (e, t, i) => {
    const c = world.currentMap ? ["#1f4f7a", "#e2b04a"] : ["#b3161c", "#f2dfb8"];
    e.clearRect(0, 0, t, i);
    e.strokeStyle = c[0];
    e.lineWidth = 22;
    e.beginPath();
    e.ellipse(t / 2, i / 2, 300, 210, 0, 0, 7);
    e.stroke();
    e.strokeStyle = c[1];
    e.lineWidth = 7;
    e.beginPath();
    e.ellipse(t / 2, i / 2, 274, 190, 0, 0, 7);
    e.stroke();
    e.textAlign = "center";
    e.textBaseline = "middle";
    e.fillStyle = c[1];
    e.font = '250px "Bagel Fat One",Gabarito,sans-serif';
    e.fillText("?", t / 2, i / 2 + 14);
    for (let q = 0; q < 10; q++) {
      const a = (q / 10) * 6.283 + 0.31;
      e.save();
      e.translate(t / 2 + Math.cos(a) * 232, i / 2 + Math.sin(a) * 158);
      e.font = '44px "Bagel Fat One",Gabarito,sans-serif';
      e.fillStyle = c[0];
      e.fillText(["?", "!"][q % 2], 0, 0);
      e.restore();
    }
  });
