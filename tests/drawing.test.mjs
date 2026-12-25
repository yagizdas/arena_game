import assert from "node:assert/strict";
import test from "node:test";
import { recognizeStroke } from "../src/ui/pen-spells.js";

let seed = 9;
const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const jitter = (amount) => (random() - 0.5) * amount;
const curve = (steps, at) => Array.from({ length: steps + 1 }, (_, i) => at((i / steps) * 2 * Math.PI));
const dense = (corners) =>
  corners.slice(1).flatMap(([x, y], i) => {
    const [fromX, fromY] = corners[i];
    return Array.from({ length: 6 }, (_, k) => [
      fromX + ((x - fromX) * k) / 5,
      fromY + ((y - fromY) * k) / 5,
    ]);
  });

const shapes = {
  kalp: () =>
    curve(24, (a) => [
      16 * Math.sin(a) ** 3,
      -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)),
    ]),
  çarpı: () =>
    dense([
      [-15, -15],
      [15, 15],
      [15, -15],
      [-15, 15],
    ]),
  daire: () => curve(26, (a) => [15 * Math.sin(a), 15 * Math.cos(a)]),
};

Object.entries(shapes).forEach(([name, make], expected) => {
  test(`el titrese de ${name} tanınıyor`, () => {
    let hits = 0;
    for (let i = 0; i < 200; i++) {
      const turn = jitter(0.4);
      const points = make().map(([x, y]) => {
        const px = x + jitter(2);
        const py = y + jitter(2);
        return [
          (px * Math.cos(turn) - py * Math.sin(turn)) * 0.08,
          (px * Math.sin(turn) + py * Math.cos(turn)) * 0.08,
        ];
      });
      if (recognizeStroke(points)?.s === expected) hits++;
    }
    assert.ok(hits > 180, `${hits}/200`);
  });
});
