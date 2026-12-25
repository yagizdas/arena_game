import { world } from "../current-map.js";
import { paintTexture } from "./helpers.js";

// Both maps are painted from one ground shader; these tables swap its colours. The rule is the
// same for both: calm, low-contrast ground, so that characters and skills stand out.
export const GROUND_RECOLOR = [
  // Adakule square: cool grey-green ground, a light stone lane, dark still water
  {
    "#525c30": "#566460",
    "#8f8650": "#6c7a72",
    "#6c7442": "#616f69",
    "#33432a": "#465552",
    "#4f6238": "#56665f",
    "#554634": "#4f5a58",
    "#8a7a62": "#9a958a",
    "#b8a88c": "#bcb5a7",
    "#64553f": "#7c7f78",
    "#8c7759": "#969588",
    "#a89878": "#a8a598",
    "#6b5d3a": "#4d6470",
    "#2f4239": "#2a3d4a",
    "#b58e6c": "#6d8794",
    "#ffd9a0": "#b8cbd2",
    "#d8b890": "#a9bcc2",
    "#3d2f1e": "#3c4648",
    "#54452c": "#6f6f69",
    "#8e7b62": "#a09c92",
    "#b8a485": "#c0bbae",
  },
  // Yeditepe: soft lawn and pale paving
  {
    "#525c30": "#647a52",
    "#8f8650": "#7c9064",
    "#6c7442": "#71865b",
    "#33432a": "#5a7049",
    "#4f6238": "#6b8157",
    "#554634": "#66785a",
    "#8a7a62": "#b3aca0",
    "#b8a88c": "#cdc6b9",
    "#64553f": "#9c968a",
    "#8c7759": "#b8b1a4",
    "#6b5d3a": "#8fb0b8",
    "#2f4239": "#4d8296",
    "#b58e6c": "#b4d0d8",
    "#ffd9a0": "#e8f0f2",
    "#d8b890": "#d4e2e6",
    "#3d2f1e": "#7c8478",
    "#54452c": "#8f897e",
    "#8e7b62": "#b2aca1",
    "#b8a485": "#d3cdc1",
  },
];

export const FOG_COLORS = ["#33475c", "#8b7f86"];

export const LIGHTS = [
  // low winter sun, blue sky light
  { sun: "#ffe3c2", sunPower: 2.7, sky: "#8fb0dc", ground: "#2c3442", skyPower: 1.75 },
  // the last hour of a warm day
  { sun: "#ffd3a2", sunPower: 3.5, sky: "#a3b4d8", ground: "#585048", skyPower: 1.95 },
];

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
    const c = world.currentMap ? ["#56707c", "#b7a682"] : ["#6d4a44", "#b9ad98"];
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
  });
