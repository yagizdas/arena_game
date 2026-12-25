import { now } from "../core/time.js";

export const createRateLimit = (perSecond, burst) => {
  let t = burst;
  let i = now();
  return () => {
    const n = now();
    t = Math.min(burst, t + ((n - i) / 1e3) * perSecond);
    i = n;
    if (t < 1) {
      return false;
    }
    t--;
    return true;
  };
};
