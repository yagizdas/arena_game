import hayat from "../../assets/music/hayat.mp3";
import pepepe from "../../assets/music/pepepe.mp3";
import burger from "../../assets/music/burger.mp3";
import kayit from "../../assets/music/kayit.mp3";
import kemal from "../../assets/music/kemal.mp3";

// Every track arrives as base64 text and is decoded the first time it plays.
const TRACKS = { hayat, pepepe, burger, kayit, kemal };

export const music = {
  on: true,
  vol: 0.5,
  el: {},
  cur: null,
  want: null,
  g: {},
};

const PLAYLISTS = [
  // [saniye, parça]
  [
    [0, "hayat"],
    [170, "pepepe"],
    [420, "kayit"],
    [660, "burger"],
    [900, "pepepe"],
  ],
  [
    [0, "burger"],
    [170, "kemal"],
    [420, "pepepe"],
    [660, "hayat"],
    [900, "kayit"],
  ],
];

export let musicContext = null;

export const playTrack = (name) => {
  if (music.want === name) {
    return;
  }
  music.want = name;
  const c = musicContext;
  for (const q in music.g) {
    if (q !== name && c) {
      music.g[q].gain.cancelScheduledValues(c.currentTime);
      music.g[q].gain.setTargetAtTime(0, c.currentTime, 0.7);
      clearTimeout(music.el[q].$s);
      music.el[q].$s = setTimeout(() => music.want !== q && music.el[q].pause(), 3500);
    }
  }
  updateMusicVolume();
};

export const updateMusicVolume = () => {
  const k = music.want;
  if (!k || !TRACKS[k] || !window.AudioContext || !music.touch) {
    return;
  }
  try {
    musicContext ||= new AudioContext();
    if (!music.el[k]) {
      const b = Uint8Array.from(atob(TRACKS[k]), (q) => q.charCodeAt(0));
      const e = new Audio(
        URL.createObjectURL(
          new Blob([b], {
            type: "audio/mpeg",
          }),
        ),
      );
      e.loop = true;
      music.el[k] = e;
      const g = (music.g[k] = musicContext.createGain());
      g.gain.value = 0;
      musicContext.createMediaElementSource(e).connect(g);
      g.connect(musicContext.destination);
    }
    const v = music.on ? 0.34 * Math.pow(music.vol, 1.5) : 0;
    const t = musicContext.currentTime;
    clearTimeout(music.el[k].$s);
    music.g[k].gain.cancelScheduledValues(t);
    music.g[k].gain.setTargetAtTime(v, t, 0.9);
    if (musicContext.state !== "running") {
      musicContext.resume();
    }
    if (v > 0) {
      if (music.el[k].paused) {
        music.el[k].play().catch(() => {});
      }
    } else {
      music.el[k].pause();
    }
  } catch {}
};

export const updateMusic = (time, map) => {
  const P = PLAYLISTS[map] || PLAYLISTS[0];
  let k = P[0][1];
  for (const [a, b] of P) {
    if (time >= a) {
      k = b;
    }
  }
  playTrack(k);
};
