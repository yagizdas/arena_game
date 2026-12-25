// -------- çizgi tanıma: 0 kalp, 1 çarpı, 2 daire --------
let penTemplates = null;

const resampleStroke = (points, count = 32) => {
  let L = 0;
  for (let i = 1; i < points.length; i++) {
    L += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  const I = L / (count - 1);
  let D = 0;
  const Q = points.map((q) => [...q]);
  const R = [[...points[0]]];
  for (let i = 1; i < Q.length; i++) {
    const d = Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]);
    if (D + d >= I && d > 0) {
      const t = (I - D) / d;
      const q = [Q[i - 1][0] + t * (Q[i][0] - Q[i - 1][0]), Q[i - 1][1] + t * (Q[i][1] - Q[i - 1][1])];
      R.push(q);
      Q.splice(i, 0, q);
      D = 0;
    } else {
      D += d;
    }
    if (R.length > count + 2) {
      break;
    }
  }
  while (R.length < count) {
    R.push([...points.at(-1)]);
  }
  return R.slice(0, count);
};

const normalizeStroke = (points) => {
  let x0 = 1e9;
  let x1 = -1e9;
  let y0 = 1e9;
  let y1 = -1e9;
  for (const [x, y] of points) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const w = Math.max(x1 - x0, (y1 - y0) * 0.3, 1e-6);
  const h = Math.max(y1 - y0, (x1 - x0) * 0.3, 1e-6);
  return points.map(([x, y]) => [(x - (x0 + x1) / 2) / w, (y - (y0 + y1) / 2) / h]);
};

const createPenTemplates = () => {
  const T = [];

  const C = (k, P, cl) =>
    T.push({
      k,
      P: normalizeStroke(resampleStroke(P)),
      cl,
    });

  const h = [];
  const c = [];

  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    h.push([
      16 * Math.sin(t) ** 3,
      -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
    ]);
    c.push([Math.sin(t), -Math.cos(t)]);
  }

  C(0, h, 1);

  C(
    0,
    [
      [0, 0.3],
      [0.12, 0.1],
      [0.3, 0],
      [0.48, 0.12],
      [0.5, 0.35],
      [0.3, 0.7],
      [0, 1],
      [-0.3, 0.7],
      [-0.5, 0.35],
      [-0.48, 0.12],
      [-0.3, 0],
      [-0.12, 0.1],
      [0, 0.3],
    ],
    1,
  );

  C(2, c, 1);

  for (const m of [1, -1]) {
    for (const n of [1, -1]) {
      const f = (P) => P.map(([x, y]) => [m > 0 ? x : 1 - x, n > 0 ? y : 1 - y]);
      C(
        1,
        f([
          [0, 0],
          [1, 1],
          [1, 0],
          [0, 1],
        ]),
      );
      C(
        1,
        f([
          [0, 0],
          [1, 1],
          [0, 1],
          [1, 0],
        ]),
      );
      C(
        1,
        f([
          [0, 0],
          [0.8, 0.8],
          [1, 0.75],
          [1.02, 0.4],
          [0.9, 0.12],
          [0.75, 0.22],
          [0, 1],
        ]),
      );
      C(
        1,
        f([
          [0, 0],
          [0.8, 0.8],
          [0.72, 1],
          [0.4, 1.04],
          [0.12, 0.92],
          [0.22, 0.75],
          [1, 0],
        ]),
      );
    }
  }

  return T;
};

export const recognizeStroke = (points) => {
  if (!points || points.length < 6) {
    return null;
  }
  let L = 0;
  for (let i = 1; i < points.length; i++) {
    L += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  if (L < 1.6) {
    return null;
  }
  penTemplates ||= createPenTemplates();
  const A = normalizeStroke(resampleStroke(points));
  const n = 32;
  let best = [1e9, null];
  for (const T of penTemplates) {
    for (const rv of [0, 1]) {
      for (let o = 0; o < (T.cl ? 32 : 1); o++) {
        let d = 0;
        for (let i = 0; i < n; i++) {
          const q = T.P[T.cl ? (((rv ? o - i : o + i) % n) + n) % n : rv ? n - 1 - i : i];
          d += Math.hypot(A[i][0] - q[0], A[i][1] - q[1]);
        }
        d /= n;
        if (d < best[0]) {
          best = [d, T.k];
        }
      }
    }
  }
  const xs_ = points.map((q) => q[0]);
  const ys_ = points.map((q) => q[1]);
  return {
    s: best[1],
    d: best[0],
    x: (Math.min(...xs_) + Math.max(...xs_)) / 2,
    z: (Math.min(...ys_) + Math.max(...ys_)) / 2,
  };
};

const PEN_SPELL_NAMES = ["Kalp: can", "Çarpı: mayın", "Daire: sersem"];
const PEN_SPELL_COLORS = ["#ff5a7a", "#ff4b3a", "#dcb768"];

export const drawPenStroke = (points, ctx, project, scale) => {
  const S = points.map((q) => project(q[0], 0.1, q[1])).filter(Boolean);
  if (S.length < 2) {
    return;
  }
  const G = recognizeStroke(points);
  const C = G ? PEN_SPELL_COLORS[G.s] : "#ff5ab0";
  ctx.lineCap = ctx.lineJoin = "round";
  for (const [w, c] of [
    [17 * scale, "#0a131cb0"],
    [11 * scale, C],
    [4 * scale, "#ffffffa0"],
  ]) {
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    ctx.beginPath();
    S.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q)));
    ctx.stroke();
  }
  if (G) {
    const q = S.at(-1);
    ctx.font = `800 ${19 * scale}px Gabarito`;
    ctx.textAlign = "center";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#0a131c";
    ctx.strokeText(PEN_SPELL_NAMES[G.s], q[0], q[1] - 26 * scale);
    ctx.fillStyle = C;
    ctx.fillText(PEN_SPELL_NAMES[G.s], q[0], q[1] - 26 * scale);
  }
};
