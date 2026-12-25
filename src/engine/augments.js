import { AUGMENTS, AUGMENT_IDS, AUGMENT_LEVELS, AUGMENT_SLOTS, TAGS, suits } from "../data/augments/index.js";

// One augment of the champion itself is this many times as likely as a general one.
const OWN_WEIGHT = 2;
const OVERFLOW_GOLD = 600;

/** Choosing augments and running what they do. */
export function installAugments(sim) {
  const { game, random, emit, isAlive, hasBuff, buffTotal, fountainX, botSkill, restoreHp } = sim;

  // drawn once: everybody chooses from the same tier in the same round
  game.tiers = AUGMENT_LEVELS.map(() => Math.floor(random() * 3));

  /** Once every `seconds` for this champion. */
  game.ready = (champ, name, seconds) => {
    champ.timers ||= {};
    if (game.t < (champ.timers[name] ?? 0)) {
      return false;
    }
    champ.timers[name] = game.t + seconds;
    return true;
  };

  game.sum = buffTotal;

  /** Healing that is not a spell: no bonus from items, no number when it trickles. */
  game.mend = (champ, amount, quiet) => {
    const before = champ.hp;
    restoreHp(champ, amount);
    champ.healed += champ.hp - before;
    if (!quiet && champ.hp - before >= 8) {
      emit("heal", champ.id, Math.round(champ.hp - before));
    }
  };

  game.shred = (unit, amount) => {
    const buff = unit.buffs.find((b) => b.k === "shred");
    if (buff) {
      buff.v = Math.min(45, buff.v + amount);
      buff.t = 4;
    } else {
      unit.buffs.push({ k: "shred", v: amount, t: 4 });
    }
  };

  game.homing = (champ, target, look, speed, damage) =>
    game.shots.push({
      id: game.nid++,
      x: champ.x,
      z: champ.z,
      home: target,
      sp: speed,
      dmg: damage,
      src: champ,
      team: champ.team,
      k: look,
      how: "aug",
      y0: 1.4,
    });

  // asked for on every hit, so the list is only built again when something was added
  const owned = (champ) => {
    if (champ.ownFrom !== champ.augs || champ.own.length !== champ.augs.length) {
      champ.ownFrom = champ.augs;
      champ.own = champ.augs.map((id) => AUGMENTS[id]);
    }
    return champ.own;
  };

  /** Calls one hook of everything the champion owns. */
  const fire = (champ, hook, ...args) => {
    for (const augment of owned(champ)) {
      augment[hook]?.(game, champ, ...args);
    }
  };

  /** Adds up a hook that returns a share, such as extra damage. */
  const total = (champ, hook, ...args) => {
    let sum = 0;
    for (const augment of owned(champ)) {
      sum += augment[hook]?.(champ, ...args, game) || 0;
    }
    return sum;
  };

  const roundsLeft = (champ) => AUGMENT_LEVELS.filter((level) => level > champ.lvl).length;

  const pool = (champ, tier, skip) => {
    const free = AUGMENT_SLOTS - champ.augs.length - Math.max(0, champ.rounds.length - 1) - roundsLeft(champ);
    return AUGMENT_IDS.filter((id) => {
      const augment = AUGMENTS[id];
      return (
        augment.t === tier &&
        suits(augment, champ.champ) &&
        !champ.augs.includes(id) &&
        !champ.took.includes(id) &&
        !skip.includes(id) &&
        // a double needs a free slot
        !(augment.gives?.length > 1 && free < 2)
      );
    });
  };

  const drawOne = (ids) => {
    const weight = (id) => (AUGMENTS[id].c ? OWN_WEIGHT : 1);
    let at = random() * ids.reduce((sum, id) => sum + weight(id), 0);
    return ids.find((id) => (at -= weight(id)) <= 0) ?? ids.at(-1);
  };

  const makeOffer = (champ) => {
    if (champ.offer || !champ.rounds.length) {
      return;
    }
    const tier = game.tiers[champ.rounds[0]];
    const cards = [];
    for (let i = 0; i < 3; i++) {
      cards.push(drawOne(pool(champ, tier, cards)));
    }
    champ.offer = { tier, cards, seen: [...cards], rolls: [1, 1, 1] };
  };

  /** Called for the start and for every level: opens the next round when it is due. */
  const openRound = (champ) => {
    const round = AUGMENT_LEVELS.indexOf(champ.lvl);
    if (round >= 0) {
      champ.rounds.push(round);
      makeOffer(champ);
    }
  };

  const inBase = (champ) => champ.dead || Math.abs(champ.x - fountainX(champ.team)) < 7;

  const gain = (champ, id) => {
    const augment = AUGMENTS[id];
    champ.took.push(id);
    if (augment.gives) {
      for (const tier of augment.gives) {
        const wanted = tier < 0 ? Math.floor(random() * 3) : tier;
        const ids = pool(champ, wanted, []).filter((other) => !AUGMENTS[other].gives);
        if (champ.augs.length < AUGMENT_SLOTS && ids.length) {
          gain(champ, drawOne(ids));
        } else {
          champ.gold += OVERFLOW_GOLD;
        }
      }
      return;
    }
    champ.augs.push(id);
    champ.aug[id] = 1;
    augment.pick?.(game, champ);
    emit("aug", champ.slot, AUGMENT_IDS.indexOf(id));
  };

  const takeAugment = (champ, card) => {
    if (!champ.offer?.cards[card] || !inBase(champ)) {
      return false;
    }
    const id = champ.offer.cards[card];
    const before = champ.st.hp;
    champ.offer = null;
    champ.rounds.shift();
    gain(champ, id);
    sim.refreshStats(champ);
    if (isAlive(champ)) {
      champ.hp += Math.max(0, champ.st.hp - before);
    }
    makeOffer(champ);
    return true;
  };

  const rerollCard = (champ, card) => {
    const { offer } = champ;
    if (!offer?.rolls[card]) {
      return;
    }
    const ids = pool(champ, offer.tier, offer.seen);
    if (ids.length) {
      offer.rolls[card]--;
      offer.cards[card] = drawOne(ids);
      offer.seen.push(offer.cards[card]);
    }
  };

  /** Bots look at what fits them; easy bots mostly guess. */
  const botAugment = (champ) => {
    if (!champ.offer || !inBase(champ)) {
      return;
    }
    const care = [0.3, 0.8, 1][botSkill];
    const score = (id) => {
      const { c, fit } = AUGMENTS[id];
      return (c ? 1.2 : !fit ? 0.8 : TAGS[champ.champ].includes(fit) ? 1.2 : 0) * care + random() * 1.4;
    };
    const scores = champ.offer.cards.map(score);
    takeAugment(champ, scores.indexOf(Math.max(...scores)));
  };

  const sizeOf = (champ) => {
    let size = hasBuff(champ, "devlesti") ? 2 : 0;
    for (const { look } of owned(champ)) {
      const name = typeof look == "function" ? look(champ) : look;
      size = name === "dev" ? 2 : name === "iri" ? Math.max(1, size) : name === "mini" && !size ? -1 : size;
    }
    return size;
  };

  Object.assign(sim, {
    fire,
    total,
    openRound,
    takeAugment,
    rerollCard,
    botAugment,
    inBase,
    sizeOf,
    ownedAugments: owned,
  });
}
