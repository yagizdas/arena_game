import { CHAMPIONS } from "../data/champions/index.js";
import { hasKey } from "./text.js";

// Champion select between the lobby and the match. The host runs it; players only ask.
export const DRAFT_SECONDS = 40;
const LAST_SECONDS = 4;

const ids = Object.keys(CHAMPIONS);

/**
 * `people()` lists the seats that take part: { id, team, champ }. A seat keeps the champion it is
 * looking at; the draft only remembers who locked in. Empty places are filled with bots.
 */
export function createDraft({ size, people, random, now, seconds = DRAFT_SECONDS }) {
  const locked = new Set();
  const bots = [];
  let until = now + seconds * 1e3;
  let closing = false;

  const takenByPeople = (team, except) =>
    people()
      .filter((seat) => seat.team === team && seat.id !== except && locked.has(seat.id))
      .map((seat) => seat.champ);

  const takenBy = (team, except) => [
    ...takenByPeople(team, except),
    ...bots.filter((bot) => bot.team === team && bot !== except && bot.lock).map((bot) => bot.champ),
  ];

  const draw = (team, except) => {
    const looking = people()
      .filter((seat) => seat.team === team && seat.id !== except)
      .map((seat) => seat.champ);
    const taken = takenBy(team, except);
    const free = ids.filter((id) => !taken.includes(id));
    const open = free.filter((id) => !looking.includes(id));
    const list = open.length ? open : free;
    return list[Math.floor(random() * list.length)];
  };

  /** People come and go: keeps every team at `size`. */
  const balance = (time) => {
    for (const team of [0, 1]) {
      const wanted = size - people().filter((seat) => seat.team === team).length;
      const mine = () => bots.filter((bot) => bot.team === team);
      while (mine().length > wanted) {
        bots.splice(bots.indexOf(mine().at(-1)), 1);
      }
      while (mine().length < wanted) {
        bots.push({ team, champ: null, lock: 0, at: time + 2500 + random() * 9000 });
      }
    }
  };

  balance(now);

  const draft = {
    locked: (id) => locked.has(id),
    bots: () => bots.map(({ team, champ, lock }) => ({ team, champ: lock ? champ : null })),
    left: (time) => Math.max(0, until - time) / 1e3,
    balance,

    /** May this seat look at this champion? Not after locking, and not if a friend has it. Bots give way. */
    canPick(seat, champ) {
      return (
        hasKey(CHAMPIONS, champ) && !locked.has(seat.id) && !takenByPeople(seat.team, seat.id).includes(champ)
      );
    },

    lock(seat) {
      if (locked.has(seat.id) || takenByPeople(seat.team, seat.id).includes(seat.champ)) {
        return false;
      }
      const mate = bots.find((bot) => bot.team === seat.team && bot.lock && bot.champ === seat.champ);
      locked.add(seat.id);
      if (mate) {
        // people go first
        mate.champ = draw(mate.team, mate);
      }
      return true;
    },

    /** Returns "done" when the match can start, true when something changed. */
    step(time) {
      let changed = false;
      const everyone = people().every((seat) => locked.has(seat.id));
      for (const bot of bots) {
        if (!bot.lock && (time >= bot.at || everyone || until - time < 5e3)) {
          bot.champ = draw(bot.team, bot);
          bot.lock = 1;
          changed = true;
        }
      }
      if (everyone && !closing) {
        closing = true;
        until = Math.min(until, time + LAST_SECONDS * 1e3);
        changed = true;
      } else if (!everyone) {
        closing = false;
      }
      if (time >= until) {
        for (const seat of people()) {
          if (!locked.has(seat.id)) {
            if (takenByPeople(seat.team, seat.id).includes(seat.champ)) {
              seat.champ = draw(seat.team, seat.id);
            }
            draft.lock(seat);
          }
        }
        return "done";
      }
      return changed;
    },
  };

  return draft;
}
