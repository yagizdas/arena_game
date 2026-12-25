import { RepeatWrapping } from "three";
import { lerp, seededRandom, smoothstep } from "../../core/math.js";
import { ARENA, WALL_SEGMENTS } from "../../data/arena.js";
import { SIDE_COLORS } from "../../data/colors.js";
import { world } from "../current-map.js";
import { canvasTexture, createCanvas, valueNoise } from "./helpers.js";
import { groundWeights } from "./terrain.js";

export function createGroundNormalMap() {
  const t = 85.33333333333333;
  const i = seededRandom(31);

  const n = canvasTexture(
    createCanvas(2048, 1024, (s) => {
      s.fillStyle = "rgb(128,128,128)";
      s.fillRect(0, 0, 2048, 1024);

      const o = (c, r, B) => {
        for (const l of [-2048, 0, 2048]) {
          if (c + l > -90 && c + l < 2138) {
            s.save();
            s.translate(c + l, r);
            B();
            s.restore();
          }
        }
      };

      for (let c = 0; c < 260; c++) {
        const r = i() * 2048;
        const B = i() * 1024;
        const l = 20 + i() * 60;
        const d = i() > 0.5;
        o(r, B, () => {
          const u = s.createRadialGradient(0, 0, 0, 0, 0, l);
          u.addColorStop(0, d ? "rgba(160,160,160,.35)" : "rgba(92,92,92,.3)");
          u.addColorStop(1, "rgba(128,128,128,0)");
          s.fillStyle = u;
          s.fillRect(-l, -l, l * 2, l * 2);
        });
      }

      const a = (c, r, B, l) =>
        o(c, r, () => {
          s.rotate(B);
          s.scale(l * 1.55, 1.55);
          for (const [d, u] of [
            [2.5, "rgba(205,205,205,.45)"],
            [0, "rgba(52,52,52,.55)"],
          ]) {
            s.fillStyle = u;
            s.beginPath();
            s.ellipse(-d, 5 - d, 5.4, 7, 0, 0, 7);
            s.fill();
            s.beginPath();
            s.ellipse(-d + 1, -7 - d, 6.6, 8, 0.1, 0, 7);
            s.fill();
            for (let w = 0; w < 5; w++) {
              s.beginPath();
              s.arc(-d + 6 - w * 3, -17 - d + w * 0.9 + (w > 2 ? w - 2 : 0), 2.3 - w * 0.25, 0, 7);
              s.fill();
            }
          }
        });

      for (let c = 0; c < 11; c++) {
        let r = i() * 2048;
        let B = 1024 * (0.2 + i() * 0.6);
        let l = (i() > 0.5 ? 0 : Math.PI) + (i() - 0.5) * 0.7;
        for (let d = 0; d < 9 + i() * 8; d++) {
          l += (i() - 0.5) * 0.16;
          r += Math.cos(l) * t * 0.74;
          B += Math.sin(l) * t * 0.74;
          const u = d % 2 ? 1 : -1;
          if (B > 30 && B < 994) {
            a(((r + 2048 * 2) % 2048) - Math.sin(l) * u * 15, B + Math.cos(l) * u * 15, l + Math.PI / 2, u);
          }
        }
      }

      for (let c = 0; c < 520; c++) {
        const r = 1.5 + i() * i() * 7;
        const B = i() * 2048;
        const l = i() * 1024;
        const d = (140 + i() * 75) | 0;
        o(B, l, () => {
          s.rotate(i() * 0.01);
          s.fillStyle = "rgba(50,50,50,.5)";
          s.beginPath();
          s.ellipse(r * 0.3, -r * 0.25, r, r * 0.75, 0.4, 0, 7);
          s.fill();
          s.fillStyle = `rgb(${d},${d},${d})`;
          s.beginPath();
          s.ellipse(0, 0, r, r * 0.75, 0.4, 0, 7);
          s.fill();
        });
      }

      s.lineCap = "round";

      for (let c = 0; c < 46; c++) {
        let r = i() * 2048;
        let B = i() * 1024;
        let l = i() * 6.3;
        s.strokeStyle = "rgba(60,60,60,.4)";
        s.lineWidth = 1 + i() * 1.6;
        s.beginPath();
        s.moveTo(r, B);
        for (let d = 0; d < 6; d++) {
          l += (i() - 0.5) * 1.4;
          r += Math.cos(l) * 15;
          B += Math.sin(l) * 15;
          s.lineTo(r, B);
        }
        s.stroke();
      }
    }),
    false,
  );

  n.wrapS = n.wrapT = RepeatWrapping;
  return n;
}

export function paintMinimap(ctx, width, height) {
  const toX = (u) => ((u + 48) / 96) * width;
  const toY = (u) => ((u + 17.5) / 23.9) * height;
  const scale = width / 96;
  const o = 768;
  const a = 192;
  const c = new ImageData(o, a);

  const [r, B, l, d] = world.currentMap
    ? [
        [96, 106, 70],
        [88, 98, 64],
        [150, 144, 134],
        [128, 116, 100],
      ]
    : [
        [128, 144, 164],
        [112, 130, 152],
        [92, 100, 110],
        [96, 106, 118],
      ];

  for (let u = 0, w = 0; u < a; u++) {
    for (let F = 0; F < o; F++, w += 4) {
      const p = -48 + ((F + 0.5) / o) * 96;
      const Q = -17.5 + ((u + 0.5) / a) * 23.9;
      const [E, x, G] = groundWeights(p, Q);
      const H = 0.92 + 0.12 * valueNoise(p * 0.5, Q * 0.5) + 0.06 * valueNoise(p * 2.2, Q * 2.2);
      const R = smoothstep(0.35, 0.6, E) * (1 - smoothstep(-7.5, -8.5, Q));
      const C = smoothstep(0.35, 0.6, G) * (1 - R);
      for (let U = 0; U < 3; U++) {
        c.data[w + U] = lerp(lerp(lerp(r[U], B[U], x), d[U], C), l[U], R) * H;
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

  ctx.fillStyle = world.currentMap ? "#5f6a44" : "#121d29";
  ctx.beginPath();
  ctx.moveTo(0, height);

  for (let u = -48; u <= 48; u += 1) {
    ctx.lineTo(toX(u), toY(6.05 + 0.3 * valueNoise(u * 0.5, 9)));
  }

  ctx.lineTo(width, height);
  ctx.fill();
  ctx.fillStyle = world.currentMap ? "#4b5236" : "#33424f";

  for (const [u, w] of [
    [-48, -36],
    [36, 48],
  ]) {
    ctx.fillRect(toX(u), 0, (w - u) * scale, toY(-8.4));
    [
      [0.2, -11.4],
      [0.55, -12],
      [0.85, -11.2],
    ].forEach(([F, p], Q) => {
      ctx.fillStyle = Q % 2 ? "#f6e7cc" : SIDE_COLORS[u > 0 ? 1 : 0];
      ctx.beginPath();
      ctx.arc(toX(lerp(u, w, F)), toY(p), 1.5 * scale, 0, 7);
      ctx.fill();
    });
    ctx.fillStyle = world.currentMap ? "#4b5236" : "#33424f";
  }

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
