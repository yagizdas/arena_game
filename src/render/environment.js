import { Color, Vector3 } from "three";
import { clamp, smoothstep } from "../core/math.js";

export const environment = {
  time: {
    value: 0,
  },
  gust: {
    value: 0,
  },
  look: {
    value: new Vector3(0, 3.6, 8),
  },
  feet: {
    value: new Vector3(0, 0, 0),
  },
  follow: {
    value: 1,
  },
  top: {
    value: new Color(),
  },
  hor: {
    value: new Color(),
  },
  night: {
    value: 0,
  },
};

const DAY_KEYFRAMES = [
  {
    t: 0,
    top: "#6c93a8",
    hor: "#cdbf9e",
    key: "#fff0d2",
    ki: 3.3,
    el: 52,
    sky: "#d5e2e4",
    gr: "#5a4524",
    hi: 1.7,
  },
  {
    t: 0.5,
    top: "#5a4a7c",
    hor: "#c08a72",
    key: "#ffcb93",
    ki: 3.7,
    el: 16,
    sky: "#b99c88",
    gr: "#3d1f0b",
    hi: 1.25,
  },
  {
    t: 0.7,
    top: "#2f2830",
    hor: "#5e3d30",
    key: "#ffc896",
    ki: 4.5,
    el: 17,
    sky: "#8a7078",
    gr: "#2a1408",
    hi: 1.15,
  },
  {
    t: 1,
    top: "#060b18",
    hor: "#1c2940",
    key: "#c4d2ff",
    ki: 3.3,
    el: 30,
    sky: "#5f78ac",
    gr: "#17131c",
    hi: 1.5,
  },
].map((A) => ({
  ...A,
  top: new Color(A.top),
  hor: new Color(A.hor),
  key: new Color(A.key),
  sky: new Color(A.sky),
  gr: new Color(A.gr),
}));

export function applyDaylight(lobby, time) {
  let t = 0;
  while (t < DAY_KEYFRAMES.length - 2 && time > DAY_KEYFRAMES[t + 1].t) {
    t++;
  }
  const i = DAY_KEYFRAMES[t];
  const n = DAY_KEYFRAMES[t + 1];
  const s = clamp((time - i.t) / (n.t - i.t));
  const o = (c) => i[c] + (n[c] - i[c]) * s;
  environment.top.value.lerpColors(i.top, n.top, s);
  environment.hor.value.lerpColors(i.hor, n.hor, s);
  environment.night.value = smoothstep(0.68, 1, time);
  lobby.key.color.lerpColors(i.key, n.key, s);
  lobby.key.intensity = o("ki");
  lobby.hemi.color.lerpColors(i.sky, n.sky, s);
  lobby.hemi.groundColor.lerpColors(i.gr, n.gr, s);
  lobby.hemi.intensity = o("hi");
  const a = (o("el") * Math.PI) / 180;
  lobby.sun.set(-0.55 * Math.cos(a), Math.sin(a), 0.83 * Math.cos(a)).normalize();
  lobby.scene.fog.color.copy(environment.hor.value);
  lobby.tent.color.setRGB(0.2, 0.5, 0.1).multiplyScalar(0.6 + environment.night.value * 2.2);
}
