import { world } from "../current-map.js";
import { paintTexture } from "./helpers.js";

// Calm, low-contrast ground on both maps, so that characters and skills stand out.

/** Round paving under towers, camps and the boss: joint, dark stone, light stone. */
export const PAVING = [
  ["#4d555c", "#8f9194", "#aaaba9"],
  ["#7a7166", "#a39a8c", "#c2b9aa"],
];

export const FOG_COLORS = ["#33475c", "#8b7f86"];

export const LIGHTS = [
  // low winter sun, blue sky light
  { sun: "#ffe3c2", sunPower: 3, sky: "#94b2da", ground: "#2f3846", skyPower: 1.95 },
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
