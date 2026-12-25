import ace_ from "../../assets/announcer/ace.mp3";
import ally_ from "../../assets/announcer/ally.mp3";
import boss_ from "../../assets/announcer/boss.mp3";
import bossdown_ from "../../assets/announcer/bossdown.mp3";
import died_ from "../../assets/announcer/died.mp3";
import double_ from "../../assets/announcer/double.mp3";
import first_ from "../../assets/announcer/first.mp3";
import kill_ from "../../assets/announcer/kill.mp3";
import legend_ from "../../assets/announcer/legend.mp3";
import lose_ from "../../assets/announcer/lose.mp3";
import lost_ from "../../assets/announcer/lost.mp3";
import minions_ from "../../assets/announcer/minions.mp3";
import penta_ from "../../assets/announcer/penta.mp3";
import quadra_ from "../../assets/announcer/quadra.mp3";
import rampage_ from "../../assets/announcer/rampage.mp3";
import shut_ from "../../assets/announcer/shut.mp3";
import spree_ from "../../assets/announcer/spree.mp3";
import triple_ from "../../assets/announcer/triple.mp3";
import turret_ from "../../assets/announcer/turret.mp3";
import turretlost_ from "../../assets/announcer/turretlost.mp3";
import unstop_ from "../../assets/announcer/unstop.mp3";
import welcome_ from "../../assets/announcer/welcome.mp3";
import win_ from "../../assets/announcer/win.mp3";

// The voice that comments on the match. Made with Kokoro (Apache 2.0) and processed.
const LINES = {
  ace: ace_,
  ally: ally_,
  boss: boss_,
  bossdown: bossdown_,
  died: died_,
  double: double_,
  first: first_,
  kill: kill_,
  legend: legend_,
  lose: lose_,
  lost: lost_,
  minions: minions_,
  penta: penta_,
  quadra: quadra_,
  rampage: rampage_,
  shut: shut_,
  spree: spree_,
  triple: triple_,
  turret: turret_,
  turretlost: turretlost_,
  unstop: unstop_,
  welcome: welcome_,
  win: win_,
};

export const announcer = { on: true, vol: 0.8 };

const buffers = {};
let output = null;
let playing = null;
let queue = [];

const load = async (context, name) =>
  (buffers[name] ||= context.decodeAudioData(
    Uint8Array.from(atob(LINES[name]), (char) => char.charCodeAt(0)).buffer,
  ));

export const updateAnnouncerVolume = () => {
  if (output) {
    output.gain.value = announcer.on ? announcer.vol ** 1.4 * 1.1 : 0;
  }
};

const next = async (context) => {
  const name = queue.shift();
  if (!name) {
    playing = null;
    return;
  }
  const mine = (playing = { name });
  try {
    const buffer = await load(context, name);
    if (playing !== mine) {
      return;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(output);
    mine.source = source;
    source.start();
    // the echo of one line may run into the next one
    setTimeout(() => playing === mine && next(context), Math.max(300, buffer.duration * 1000 - 550));
  } catch {
    playing = null;
  }
};

/** Says a line. `now` cuts off whatever is being said; otherwise at most two lines wait. */
export function announce(name, now = false) {
  if (!LINES[name] || !announcer.on || !window.AudioContext || !announcer.ready) {
    return;
  }
  const context = new AudioContext();
  if (!output) {
    output = context.createGain();
    output.connect(context.destination);
    updateAnnouncerVolume();
  }
  if (now) {
    playing?.source?.stop();
    playing = null;
    queue = [];
  }
  queue = [...queue.slice(-1), name];
  if (!playing) {
    next(context);
  }
}

export const hushAnnouncer = () => {
  playing?.source?.stop();
  playing = null;
  queue = [];
};
