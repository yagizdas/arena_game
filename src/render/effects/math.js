import { Color } from "three";

export const cachedColor = (() => {
  const A = new Map();
  return (e) => {
    let t = A.get(e);
    if (!t) {
      t = new Color(e);
      A.set(e, t);
    }
    return t;
  };
})();
