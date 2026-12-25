import hayat from "../../assets/music/hayat.mp3";
import pepepe from "../../assets/music/pepepe.mp3";
import burger from "../../assets/music/burger.mp3";
import kayit from "../../assets/music/kayit.mp3";
import kemal from "../../assets/music/kemal.mp3";
import menu from "../../assets/music/menu.mp3";
import alan from "../../assets/music/alan.mp3";
import kampus from "../../assets/music/kampus.mp3";

// Every track arrives as base64 text and is decoded the first time it plays.
const TRACKS = { hayat, pepepe, burger, kayit, kemal, menu, alan, kampus };

// The PEPI songs belong to champion select, one after another. Menu and match stay calm.
const SELECT_TRACKS = ["kemal", "hayat", "pepepe", "burger", "kayit"];
const MATCH_TRACKS = ["alan", "kampus"];
const LEVELS = { menu: 0.42, alan: 0.34, kampus: 0.34 };

export const music = {
  on: true,
  vol: 0.5,
  el: {},
  cur: null,
  want: null,
  g: {},
};

export let musicContext = null;

export const playTrack = (name) => {
  if (music.want === name) {
    return;
  }
  music.want = name;
  if (music.el[name]) {
    music.el[name].currentTime = 0;
  }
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
    const v = music.on ? (LEVELS[k] ?? 0.34) * Math.pow(music.vol, 1.5) : 0;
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

let nextSelectTrack = Math.floor(Math.random() * SELECT_TRACKS.length);

/** A different song every time champion select opens. */
export const playSelectMusic = () => playTrack(SELECT_TRACKS[nextSelectTrack++ % SELECT_TRACKS.length]);

export const playMatchMusic = (map) => playTrack(MATCH_TRACKS[map] || MATCH_TRACKS[0]);
