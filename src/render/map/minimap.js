import { ARENA, WALL_SEGMENTS } from "../../data/arena.js";
import { SIDE_COLORS } from "../../data/colors.js";
import { world } from "../current-map.js";
import { createCanvas, valueNoise } from "./helpers.js";
import { shoreDistance } from "./land.js";

export function paintMinimap(ctx, width, height) {
  const toX = (u) => ((u + 48) / 96) * width;
  const toY = (u) => ((u + 17.5) / 23.9) * height;
  const scale = width / 96;
  const o = 768;
  const a = 192;
  const c = new ImageData(o, a);

  const [drop, lane, court] = world.currentMap
    ? [
        [30, 58, 70],
        [150, 144, 134],
        [132, 106, 88],
      ]
    : [
        [16, 26, 38],
        [104, 112, 122],
        [78, 88, 98],
      ];

  for (let row = 0, w = 0; row < a; row++) {
    for (let column = 0; column < o; column++, w += 4) {
      const x = -48 + ((column + 0.5) / o) * 96;
      const z = -17.5 + ((row + 0.5) / a) * 23.9;
      const grain = 0.92 + 0.12 * valueNoise(x * 0.5, z * 0.5) + 0.06 * valueNoise(x * 2.2, z * 2.2);
      const fill = shoreDistance(x, z) < 0 ? drop : z < ARENA.WZ ? court : lane;
      for (let i = 0; i < 3; i++) {
        c.data[w + i] = fill[i] * grain;
      }
      c.data[w + 3] = 255;
    }
  }

  ctx.save();
  ctx.imageSmoothingEnabled = true;

  ctx.drawImage(
    createCanvas(o, a, (u) => u.putImageData(c, 0, 0)),
    0,
    0,
    width,
    height,
  );

  ctx.lineCap = "round";

  for (const [u, w] of [
    [0, "#10161c"],
    [-0.35, world.currentMap ? "#6f7a48" : "#8a97a3"],
  ]) {
    ctx.strokeStyle = w;
    ctx.lineWidth = Math.max(1.5, (u ? 1 : 1.9) * scale);
    ctx.beginPath();
    for (const [F, p] of WALL_SEGMENTS) {
      ctx.moveTo(toX(F + 0.8), toY(ARENA.WZ + u));
      ctx.lineTo(toX(p - 0.8), toY(ARENA.WZ + u));
    }
    ctx.stroke();
  }

  for (const u of [0, 1]) {
    const w = toX(u ? 48 : -48);
    const F = ctx.createRadialGradient(w, toY(0), 0, w, toY(0), 17 * scale);
    F.addColorStop(0, SIDE_COLORS[u] + "b0");
    F.addColorStop(1, SIDE_COLORS[u] + "00");
    ctx.fillStyle = F;
    ctx.fillRect(toX(u ? 28 : -48), toY(-8.4), 20 * scale, height);
  }

  ctx.strokeStyle = "#c9a35a";
  ctx.lineWidth = Math.max(1, 0.5 * scale);
  ctx.beginPath();
  ctx.arc(toX(ARENA.PIT[0]), toY(ARENA.PIT[1]), 3.4 * scale, 0, 7);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,234,203,.55)";
  ctx.lineWidth = Math.max(1, 0.3 * scale);

  for (const [u, w] of ARENA.CAMPS) {
    ctx.beginPath();
    ctx.arc(toX(u), toY(w), 2.6 * scale, 0, 7);
    ctx.stroke();
  }

  ctx.restore();
}
