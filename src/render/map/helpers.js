import { CanvasTexture, Color, SRGBColorSpace, Vector3 } from "three";
import { lerp } from "../../core/math.js";
import { world } from "../current-map.js";
import { GROUND_RECOLOR } from "./theme.js";

export const color = (value) => new Color(value);
export const vec3 = (x, y, z) => new Vector3(x, y, z);

export const glslColor = (value) => {
  const e = color(GROUND_RECOLOR[world.currentMap]?.[value] || value);
  return `vec3(${e.r.toFixed(4)},${e.g.toFixed(4)},${e.b.toFixed(4)})`;
};

export const hash2 = (x, y) => {
  let t = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  t = Math.imul(t ^ (t >>> 13), 1274126177);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
};

export const valueNoise = (x, y, offsetX = 0, offsetY = offsetX) => {
  const n = Math.floor(x);
  const s = Math.floor(y);
  let o = x - n;
  let a = y - s;
  o *= o * (3 - 2 * o);
  a *= a * (3 - 2 * a);
  const c = (u, w) => (w ? ((u % w) + w) % w : u);
  const r = c(n, offsetX);
  const B = c(n + 1, offsetX);
  const l = c(s, offsetY);
  const d = c(s + 1, offsetY);
  return lerp(lerp(hash2(r, l), hash2(B, l), o), lerp(hash2(r, d), hash2(B, d), o), a);
};

export const valueNoise3 = (x, y, z) => {
  const i = Math.floor(z);
  let n = z - i;
  n *= n * (3 - 2 * n);
  return lerp(valueNoise(x + i * 37, y + i * 17), valueNoise(x + i * 37 + 37, y + i * 17 + 17), n) * 2 - 1;
};

export const createCanvas = (width, height, draw) => {
  const i = document.createElement("canvas");
  i.width = width;
  i.height = height;
  draw(i.getContext("2d"), width, height);
  return i;
};

export const canvasTexture = (canvas, srgb = true) => {
  const t = new CanvasTexture(canvas);
  if (srgb) {
    t.colorSpace = SRGBColorSpace;
  }
  t.anisotropy = 4;
  return t;
};

export const paintTexture = (width, height, draw) => canvasTexture(createCanvas(width, height, draw));
