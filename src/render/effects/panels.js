import { CanvasTexture, SRGBColorSpace, Sprite, SpriteMaterial } from "three";
import { clamp, smoothstep } from "../../core/math.js";

// Small animated signs that float over a character: a name shouted letter by letter,
// a node graph being wired up, and a console with a command being typed.
const WIDTH = 768;
const HEIGHT = 320;
const MONO = 'ui-monospace,"Cascadia Mono",Consolas,monospace';
const TITLE = '"Bagel Fat One",sans-serif';
const LABEL = 'system-ui,"Segoe UI",sans-serif';

const popIn = (t, at, length = 0.16) => {
  const k = clamp((t - at) / length);
  return k <= 0 ? 0 : k < 1 ? k * (1 + 0.55 * Math.sin(k * Math.PI)) : 1;
};

const roundRect = (g, x, y, w, h, r) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};

const drawYell = (g, t, { text }) => {
  const letters = [...text];
  const size = Math.min(176, 1010 / letters.length);
  g.font = `${size}px ${TITLE}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const widths = letters.map((letter) => g.measureText(letter).width * 0.94);
  let x = (WIDTH - widths.reduce((a, b) => a + b, 0)) / 2;
  letters.forEach((letter, i) => {
    const grow = popIn(t, i * 0.045, 0.14);
    if (grow > 0) {
      const middle = Math.sin(((i + 0.5) / letters.length) * Math.PI);
      const shake = Math.sin(t * 46 + i * 2.1) * 5 * (1 - smoothstep(0.6, 1.1, t));
      g.save();
      g.translate(x + widths[i] / 2, HEIGHT * 0.56 - middle * 34 + shake);
      g.rotate((i / Math.max(1, letters.length - 1) - 0.5) * 0.36);
      g.scale(grow, grow * (0.9 + middle * 0.4));
      g.lineWidth = size * 0.2;
      g.strokeStyle = "#5a0d10";
      g.strokeText(letter, 0, 6);
      g.lineWidth = size * 0.13;
      g.strokeStyle = "#fff4dc";
      g.strokeText(letter, 0, 0);
      g.fillStyle = "#e3261f";
      g.fillText(letter, 0, 0);
      g.restore();
    }
    x += widths[i];
  });
};

const NODES = {
  crit: ["Olay: Vuruş", "Kritik Hasar", "#b3362c", "x 2.0"],
  nerf: ["Olay: Q", "Nerf Uygula", "#2f6fd0", "hasar  -30%"],
  buff: ["Olay: W", "Buff Uygula", "#3a9a4a", "hız  +100%"],
  bug: ["Olay: E", "Işınlan", "#8a4ad0", "konum = ???"],
};

const drawNode = (g, x, y, w, title, header, rows, grow) => {
  if (grow <= 0) {
    return;
  }
  const h = 54 + rows.length * 42;
  g.save();
  g.translate(x + w / 2, y + h / 2);
  g.scale(grow, grow);
  g.translate(-w / 2, -h / 2);
  roundRect(g, 0, 0, w, h, 16);
  g.fillStyle = "rgba(18,22,30,.94)";
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = "#0a0d12";
  g.stroke();
  g.save();
  g.clip();
  const fill = g.createLinearGradient(0, 0, w, 0);
  fill.addColorStop(0, header);
  fill.addColorStop(1, "rgba(18,22,30,.2)");
  g.fillStyle = fill;
  g.fillRect(0, 0, w, 46);
  g.restore();
  g.fillStyle = "#fff";
  g.font = `700 27px ${LABEL}`;
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.fillText(title, 16, 25);
  g.font = `600 24px ${LABEL}`;
  rows.forEach(([text, color, side], i) => {
    const row = 74 + i * 42;
    const pin = side ? w - 22 : 22;
    g.beginPath();
    g.arc(pin, row, 9, 0, 7);
    g.fillStyle = color;
    g.fill();
    g.fillStyle = "#d5dce6";
    g.textAlign = side ? "right" : "left";
    g.fillText(text, side ? w - 42 : 42, row);
  });
  g.restore();
};

const drawWire = (g, [ax, ay], [bx, by], color, grown, t) => {
  if (grown <= 0) {
    return;
  }
  const bend = Math.max(60, (bx - ax) * 0.55);
  const point = (k) => {
    const m = 1 - k;
    return [
      m * m * m * ax + 3 * m * m * k * (ax + bend) + 3 * m * k * k * (bx - bend) + k * k * k * bx,
      m * m * m * ay + 3 * m * m * k * ay + 3 * m * k * k * by + k * k * k * by,
    ];
  };
  g.lineCap = "round";
  for (const [width, style] of [
    [13, "rgba(8,10,14,.75)"],
    [7, color],
  ]) {
    g.beginPath();
    g.moveTo(ax, ay);
    for (let i = 1; i <= 22; i++) {
      g.lineTo(...point((i / 22) * grown));
    }
    g.lineWidth = width;
    g.strokeStyle = style;
    g.stroke();
  }
  if (grown < 1) {
    // the mouse that drags the wire
    const [x, y] = point(grown);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 6, y + 40);
    g.lineTo(x + 16, y + 30);
    g.lineTo(x + 32, y + 30);
    g.closePath();
    g.fillStyle = "#fff";
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = "#111";
    g.stroke();
  } else {
    for (let i = 0; i < 3; i++) {
      const [x, y] = point((t * 2.6 + i / 3) % 1);
      g.beginPath();
      g.arc(x, y, 8, 0, 7);
      g.fillStyle = "#fff";
      g.fill();
    }
  }
};

const drawGraph = (g, t, { text }) => {
  const [event, action, color, value] = NODES[text] || NODES.nerf;
  const back = popIn(t, 0, 0.12);
  g.save();
  g.translate(WIDTH / 2, HEIGHT / 2);
  g.scale(back, back);
  g.translate(-WIDTH / 2, -HEIGHT / 2);
  roundRect(g, 8, 8, WIDTH - 16, HEIGHT - 16, 24);
  g.fillStyle = "rgba(30,36,46,.8)";
  g.fill();
  g.save();
  g.clip();
  g.strokeStyle = "rgba(150,170,200,.14)";
  g.lineWidth = 2;
  g.beginPath();
  for (let x = 8 - ((t * 26) % 40); x < WIDTH; x += 40) {
    g.moveTo(x, 0);
    g.lineTo(x, HEIGHT);
  }
  for (let y = 8; y < HEIGHT; y += 40) {
    g.moveTo(0, y);
    g.lineTo(WIDTH, y);
  }
  g.stroke();
  g.restore();
  g.lineWidth = 5;
  g.strokeStyle = "rgba(10,13,18,.9)";
  roundRect(g, 8, 8, WIDTH - 16, HEIGHT - 16, 24);
  g.stroke();
  g.restore();
  drawWire(g, [266, 112], [460, 134], "#f4f6fa", smoothstep(0.1, 0.3, t), t);
  drawWire(g, [266, 154], [460, 176], "#7de06a", smoothstep(0.2, 0.42, t), t);
  drawNode(
    g,
    32,
    38,
    256,
    event,
    "#b3262c",
    [
      ["", "#fff", 1],
      ["hedef", "#7de06a", 1],
    ],
    popIn(t, 0.03),
  );
  drawNode(
    g,
    438,
    60,
    300,
    action,
    color,
    [
      ["", "#fff"],
      ["hedef", "#7de06a"],
      [value, "#ffd23e"],
    ],
    popIn(t, 0.08),
  );
  const done = popIn(t, 0.46);
  if (done > 0) {
    g.save();
    g.translate(170, 262);
    g.scale(done, done);
    roundRect(g, -122, -27, 244, 54, 14);
    g.fillStyle = "#2f9a48";
    g.fill();
    g.fillStyle = "#fff";
    g.font = `800 29px ${LABEL}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("Derlendi ✓", 0, 2);
    g.restore();
  }
};

// every command gets its own line; the newest one is still being typed
const drawConsole = (g, t, { lines }) => {
  const back = popIn(t, 0, 0.12);
  const newest = lines.at(-1).at;
  const flash = 1 - smoothstep(0.2, 0.55, t - newest);
  g.save();
  g.translate(WIDTH / 2, HEIGHT / 2);
  g.scale(back, back);
  g.translate(-WIDTH / 2, -HEIGHT / 2);
  roundRect(g, 14, 10, WIDTH - 28, HEIGHT - 20, 20);
  g.fillStyle = "rgba(6,14,9,.92)";
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = `rgba(110,255,140,${0.35 + flash * 0.65})`;
  g.stroke();
  g.fillStyle = "#2c8f4a";
  g.font = `700 26px ${MONO}`;
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.fillText("konsol", 40, 40);
  g.fillRect(17, 60, WIDTH - 34, 4);
  g.font = `700 46px ${MONO}`;
  lines.slice(-4).forEach(({ text, at }, i) => {
    const age = t - at;
    const y = 98 + i * 58;
    const typed = text.slice(0, Math.ceil(text.length * clamp(age / 0.2)));
    const done = age > 0.22;
    g.fillStyle = done ? "#eafff0" : "#7dff9a";
    g.fillText("> " + typed + (done ? "" : "_"), 40, y);
    if (done) {
      const grow = popIn(age, 0.22, 0.12);
      g.save();
      g.translate(WIDTH - 86, y);
      g.scale(grow, grow);
      g.textAlign = "center";
      g.fillStyle = "#ffd23e";
      g.fillText("OK", 0, 0);
      g.restore();
    }
  });
  g.restore();
};

const PANELS = {
  yell: { draw: drawYell, size: 7.4, up: 3.6, time: 1.55, rise: 1.1 },
  node: { draw: drawGraph, size: 4.2, up: 5.9, time: 1.25, rise: 0.25 },
  cheat: { draw: drawConsole, size: 4.5, up: 6.1, time: 1.2, rise: 0 },
};

export function installPanels(fx) {
  const { scene, TRANSPARENT } = fx;
  const pool = [];
  let next = 0;

  const createPanel = () => {
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    const sprite = new Sprite(
      new SpriteMaterial({ ...TRANSPARENT, map: texture, depthTest: false, fog: false, toneMapped: false }),
    );
    sprite.renderOrder = 10;
    sprite.visible = false;
    scene.add(sprite);
    return { canvas, texture, sprite, t: 9 };
  };

  /** kind: yell, node or cheat. With `unit` the panel stays over that unit's head. */
  const showPanel = (kind, text, x, z, unit = 0) => {
    const same = unit && pool.find((p) => p.sprite.visible && p.unit === unit && p.kind === kind);
    if (same?.lines && kind === "cheat") {
      same.lines.push({ text, at: same.t });
      return;
    }
    if (!same && pool.length < 4) {
      pool.push(createPanel());
    }
    const panel = same || pool.find((p) => !p.sprite.visible) || pool[next++ % pool.length];
    Object.assign(panel, { kind, text, x, z, unit, t: 0, look: PANELS[kind], lines: [{ text, at: 0.1 }] });
    panel.sprite.visible = true;
  };

  const updatePanels = (dt) => {
    for (const panel of pool) {
      if (!panel.sprite.visible) {
        continue;
      }
      panel.t += dt;
      const { look, t, sprite } = panel;
      const end = look.time + (panel.kind === "cheat" ? panel.lines.at(-1).at : 0);
      if (t >= end) {
        sprite.visible = false;
        continue;
      }
      const unit = panel.unit && fx.trackedUnits.get(panel.unit);
      if (unit) {
        panel.x = unit.x;
        panel.z = unit.z;
      }
      const g = panel.canvas.getContext("2d");
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, WIDTH, HEIGHT);
      g.lineJoin = "round";
      look.draw(g, t, panel);
      panel.texture.needsUpdate = true;
      sprite.position.set(panel.x, look.up + look.rise * t, panel.z);
      sprite.scale.set(look.size, (look.size * HEIGHT) / WIDTH, 1);
      sprite.material.opacity = 1 - smoothstep(end - 0.25, end, t);
    }
  };

  const disposePanels = () => {
    for (const { sprite, texture } of pool) {
      scene.remove(sprite);
      sprite.material.dispose();
      texture.dispose();
    }
    pool.length = 0;
  };

  Object.assign(fx, { showPanel, updatePanels, disposePanels });
}
