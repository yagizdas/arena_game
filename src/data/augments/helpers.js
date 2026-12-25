// Small sums that many augments share.
export const perLevel = (me, base, step) => base + step * (me.lvl - 1);

/** Whatever this champion is good at: attack damage counts in full, ability power a little less. */
export const power = (me) => Math.max(me.st.ad * 1, me.st.ap * 0.85);

/** Enemy champions around a point of the caster. */
export const near = (game, me, range) => game.foes(me, range).filter((o) => o.kind === "c");

/** Reduces the running cooldowns by a share, or by seconds. */
export const refresh = (me, keys, share) => {
  for (const key of keys) {
    me.cd[key] *= 1 - share;
  }
};
