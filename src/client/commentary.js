import { announce } from "../audio/announcer.js";

// Watches the match and decides what the announcer says and which banner is shown.
const MULTI = { 2: ["double", "Double Kill"], 3: ["triple", "Triple Kill"], 4: ["quadra", "Quadra Kill"] };
const PENTA = ["penta", "Penta Kill"];
const MULTI_WINDOW = 10;

const STREAKS = [
  [9, "legend", "Legendary"],
  [7, "unstop", "Unstoppable"],
  [5, "rampage", "Rampage"],
  [3, "spree", "Killing Spree"],
];

export function createCommentary({ roster, me, hud }) {
  const team = roster[me]?.team ?? 0;
  const chains = new Map();
  const streaks = new Map();
  let welcomed = false;
  let marched = false;

  const kill = (killer, victim, first, streak, units, time) => {
    const by = roster[killer];
    const down = roster[victim];
    if (!down) {
      return;
    }
    let line = victim === me ? "died" : down.team === team ? "lost" : killer === me ? "kill" : "ally";
    let title = {
      died: "Devrildin",
      lost: "Takım arkadaşın devrildi",
      kill: "Rakibi devirdin",
      ally: "Rakip devrildi",
    }[line];
    if (by) {
      const chain = chains.get(killer);
      const count = chain && time - chain.at < MULTI_WINDOW ? chain.count + 1 : 1;
      chains.set(killer, { count, at: time });
      const run = STREAKS.find(([needed]) => streak === needed || (needed === 9 && streak > 9));
      if (count >= 2) {
        [line, title] = MULTI[count] || PENTA;
      } else if (first) {
        [line, title] = ["first", "First Blood"];
      } else if ((streaks.get(victim) || 0) >= 3) {
        [line, title] = ["shut", "Shut Down"];
      } else if (run) {
        [, line, title] = run;
      }
      streaks.set(killer, streak);
    }
    streaks.set(victim, 0);
    announce(line);
    const en = !["died", "lost", "kill", "ally"].includes(line);
    hud.say({ title, en, left: by ? killer : null, right: victim }, `t${by ? by.team : 1 - down.team}`, 2100);

    const size = roster.filter((player) => player.team === down.team).length;
    const standing = units.some(
      (u) => u.kind === "c" && u.team === down.team && u.hp > 0 && u.slot !== victim,
    );
    if (size > 1 && !standing) {
      announce("ace");
      hud.say({ title: "Ace", en: true }, `t${1 - down.team}`, 1700);
    }
  };

  return {
    /** `time` is the match clock in seconds. */
    tick(time) {
      if (!welcomed) {
        welcomed = true;
        if (time < 4) {
          announce("welcome");
        }
      }
      if (!marched && time > 5.5) {
        marched = true;
        if (time < 12) {
          announce("minions");
        }
      }
    },
    event([name, a, b, c, d], units, time) {
      if (name === "kill") {
        kill(a, b, c, d, units, time);
      } else if (name === "tower") {
        announce(a === team ? "turretlost" : "turret");
      } else if (name === "koca") {
        announce("boss");
      } else if (name === "baron") {
        announce("bossdown");
      } else if (name === "over") {
        announce(a === team ? "win" : "lose", true);
      }
    },
  };
}
