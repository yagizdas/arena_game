const advanceSelf = (champ, dt) => {
  champ.cd = champ.cd.map((t) => Math.max(0, t - dt));
  if (champ.rc > 0) {
    champ.rc = Math.max(0, champ.rc - dt);
  }
  return champ;
};

const sameField = (key, before, after) =>
  key === "cd"
    ? before.length === after.length &&
      before.every((i, n) => Math.abs(i - after[n]) < 0.16 && i > 0 == after[n] > 0)
    : key === "rc"
      ? Math.abs(before - after) < 0.2 && before > 0 == after > 0
      : before === after || (typeof before == "object" && JSON.stringify(before) === JSON.stringify(after));

const diffList = (before, after) => {
  const t = new Map(before.map((s) => [s[0], s]));
  const i = [];
  const n = [];
  for (const s of after) {
    const o = t.get(s[0]);
    t.delete(s[0]);
    if (!o || o.length !== s.length || s.length > 30) {
      i.push([s[0], -1, ...s.slice(1)]);
      continue;
    }
    let a = 0;
    const c = [];
    for (let r = 1; r < s.length; r++) {
      if (o[r] !== s[r]) {
        a |= 1 << r;
        c.push(s[r]);
      }
    }
    if (a) {
      i.push([s[0], a, ...c]);
    }
  }
  for (const s of t.keys()) {
    n.push(s);
  }
  return [i, n];
};

const patchList = (list, changes, removed) => {
  const i = new Map(list.map((n) => [n[0], n]));
  for (const n of removed) {
    i.delete(n);
  }
  for (const [n, s, ...o] of changes) {
    if (s === -1) {
      i.set(n, [n, ...o]);
      continue;
    }
    const a = i.get(n);
    if (!a) {
      throw 0;
    }
    const c = a.slice();
    let r = 0;
    for (let B = 1; B < c.length; B++) {
      if (s & (1 << B)) {
        c[B] = o[r++];
      }
    }
    i.set(n, c);
  }
  return [...i.values()];
};

const SNAPSHOT_LISTS = ["e", "s", "z"];

export function encodeSnapshot(previous, snapshot) {
  if (!previous) {
    return [
      {
        t: "S",
        f: snapshot,
      },
      structuredClone(snapshot),
    ];
  }

  const t = {
    t: "S",
    a: snapshot.t,
  };

  const i = {
    ...snapshot,
    c: [],
  };

  for (const o of SNAPSHOT_LISTS) {
    const [a, c] = diffList(previous[o], snapshot[o]);
    if (a.length) {
      t[o] = a;
    }
    if (c.length) {
      t[o + "x"] = c;
    }
  }

  const n = snapshot.t - previous.t;
  const s = [];

  snapshot.c.forEach((o, a) => {
    const c = advanceSelf(
      {
        ...previous.c[a],
      },
      n,
    );
    const r = {};
    let B = 0;
    for (const l in o) {
      if (!sameField(l, o[l], c[l])) {
        r[l] = o[l];
        B = 1;
      }
    }
    if (B) {
      s.push([a, r]);
    }
    i.c.push({
      ...c,
      ...r,
    });
  });

  if (s.length) {
    t.c = s;
  }

  if (snapshot.ev.length) {
    t.ev = snapshot.ev;
  }

  if (String(snapshot.k) !== String(previous.k)) {
    t.k = snapshot.k;
  }

  if (snapshot.b !== previous.b) {
    t.b = snapshot.b;
  }

  if (snapshot.o !== previous.o) {
    t.o = snapshot.o;
  }

  i.k = [...snapshot.k];
  i.ev = [];
  return [t, i];
}

export function decodeSnapshot(previous, message) {
  if (message.f) {
    return message.f;
  }
  if (!previous || typeof message.a != "number") {
    throw 0;
  }
  const t = {
    t: message.a,
    k: message.k ?? previous.k,
    b: message.b ?? previous.b,
    o: message.o ?? previous.o,
    ev: message.ev ?? [],
  };
  for (const i of SNAPSHOT_LISTS) {
    t[i] = patchList(previous[i], message[i] ?? [], message[i + "x"] ?? []);
  }
  t.c = previous.c.map((i) =>
    advanceSelf(
      {
        ...i,
      },
      Math.max(0, message.a - previous.t),
    ),
  );
  for (const [i, n] of message.c ?? []) {
    if (!t.c[i]) {
      throw 0;
    }
    Object.assign(t.c[i], n);
  }
  return t;
}
