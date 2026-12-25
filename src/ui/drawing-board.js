// -------- Emre'nin tuvali --------
export let drawingBoard = null;

export const initDrawingBoard = (send) => {
  const R = document.querySelector("#tual");
  const c = R.querySelector("canvas");
  const x = c.getContext("2d");
  const bar = R.querySelector("i");
  const pal = ["#e2342b", "#2f6fe0", "#f0b21c", "#2f9a48", "#8a3fd0", "#ff5ab0"];
  let S = [];
  let cur = null;
  let t0 = 0;
  let on = false;

  const paint = () => {
    x.fillStyle = "#fffaf0";
    x.fillRect(0, 0, 360, 360);
    x.strokeStyle = "#e9dcc2";
    x.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      x.beginPath();
      x.moveTo(i * 60, 0);
      x.lineTo(i * 60, 360);
      x.moveTo(0, i * 60);
      x.lineTo(360, i * 60);
      x.stroke();
    }
    x.lineCap = x.lineJoin = "round";
    S.forEach((s, i) => {
      x.lineWidth = 16;
      x.strokeStyle = pal[i % 6];
      x.beginPath();
      s.forEach((q, j) => (j ? x.lineTo(...q) : x.moveTo(...q)));
      if (s.length === 1) {
        x.lineTo(s[0][0] + 0.5, s[0][1]);
      }
      x.stroke();
    });
  };

  const pt_ = (e) => {
    const b = c.getBoundingClientRect();
    return [
      Math.max(0, Math.min(360, ((e.clientX - b.left) / b.width) * 360)),
      Math.max(0, Math.min(360, ((e.clientY - b.top) / b.height) * 360)),
    ];
  };

  const enc = () => {
    let o = "";
    let tot = 0;
    for (const s of S) {
      let l = "";
      let a = "";
      for (const q of s) {
        const h = Math.round((q[0] / 360) * 35).toString(36) + Math.round((q[1] / 360) * 35).toString(36);
        if (h !== l) {
          a += h;
          l = h;
        }
      }
      if (tot + a.length > 1400) {
        break;
      }
      tot += a.length + 1;
      o += (o ? ";" : "") + a;
    }
    return o;
  };

  const close = (go) => {
    if (!on) {
      return;
    }
    on = false;
    R.hidden = true;
    cur = null;
    if (go) {
      send(enc());
    }
  };

  c.addEventListener("pointerdown", (e) => {
    if (!on) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    try {
      c.setPointerCapture(e.pointerId);
    } catch {}
    cur = [pt_(e)];
    S.push(cur);
    paint();
  });

  c.addEventListener("pointermove", (e) => {
    if (!on || !cur) {
      return;
    }
    const q = pt_(e);
    const l = cur.at(-1);
    if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 5) {
      cur.push(q);
      paint();
    }
  });

  for (const k of ["pointerup", "pointercancel"]) {
    c.addEventListener(k, () => (cur = null));
  }

  R.querySelector("button").addEventListener("click", () => close(true));

  drawingBoard = {
    get on() {
      return on;
    },
    tick(want) {
      if (want && !on && !drawingBoard.sent) {
        on = true;
        S = [];
        t0 = performance.now();
        R.hidden = false;
        paint();
        drawingBoard.sent = 1;
      }
      if (!want) {
        drawingBoard.sent = 0;
      }
      if (!on) {
        return;
      }
      if (!want) {
        return close(false);
      }
      const l = 1 - (performance.now() - t0) / 5e3;
      bar.style.setProperty("--v", Math.max(0, l * 100) + "%");
      if (l <= 0) {
        close(true);
      }
    },
    close: () => close(false),
  };
};
