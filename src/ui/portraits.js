import { createEl } from "../core/dom.js";

export const portraits = new Map();

export const portraitPainter = {
  draw(A, e, t, i, n) {
    const s = portraits.get(e);
    if (s) {
      A.drawImage(s, t, i, n, n);
    }
  },
  copy(A, e) {
    const t = createEl("canvas", "pf");
    const i = Math.min(2, devicePixelRatio || 1);
    t.width = t.height = e * i;
    t.setAttribute("aria-hidden", "true");
    portraitPainter.draw(t.getContext("2d"), A, 0, 0, e * i);
    return t;
  },
};
