import { now } from "../core/time.js";
import { MAX_CHUNK, MAX_MESSAGE } from "./config.js";

export function createChannel(sendRaw, closeRaw) {
  const channel = {
    onmsg: null,
    onclose: null,
    open: true,
    heard: now(),
    sent: 0,
    got: 0,
  };

  // Messages of the connection itself start with "~" and never reach the game.
  // A relayed channel can move to a direct line while it is in use: each side says "~moved" as
  // its last word on the old line, and holds back what already came in on the new one until then.
  let raw = sendRaw;
  let held = [];
  let moved = false;
  let onOldEmpty = null;

  channel.moveTo = (next, done) => {
    channel.send({ t: "~moved" });
    raw = next;
    moved = true;
    onOldEmpty = done;
    if (!held) {
      done();
    }
  };

  /** Data from the new line. */
  channel.takeNew = (data) => (held ? held.push(data) : channel.take(data));

  const oldIsEmpty = () => {
    const waiting = held || [];
    held = null;
    waiting.forEach(channel.take);
    if (moved) {
      onOldEmpty?.();
    }
  };

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let s = 0;
  let o = null;

  channel.send = (a) => {
    if (!channel.open) {
      return false;
    }
    const c = JSON.stringify(a);
    try {
      if (c.length < MAX_CHUNK / 3) {
        raw.send(c);
        channel.sent += c.length;
        return true;
      }
      const r = encoder.encode(c);
      const B = Math.ceil(r.length / MAX_CHUNK);
      if (B > 250) {
        return false;
      }
      s = (s + 1) & 255;
      channel.sent += r.length;
      for (let l = 0; l < B; l++) {
        const d = r.subarray(l * MAX_CHUNK, (l + 1) * MAX_CHUNK);
        const u = new Uint8Array(d.length + 3);
        u[0] = s;
        u[1] = l;
        u[2] = B;
        u.set(d, 3);
        raw.send(u.buffer);
      }
      return true;
    } catch {
      return false;
    }
  };

  channel.take = (a) => {
    if (!channel.open) {
      return;
    }
    channel.heard = now();
    let c = null;
    if (typeof a == "string") {
      if (a.length > (closeRaw ? MAX_CHUNK : 6e3)) {
        return;
      }
      c = a;
    } else if (closeRaw && a instanceof ArrayBuffer && a.byteLength > 3 && a.byteLength <= MAX_CHUNK + 3) {
      const B = new Uint8Array(a);
      const [l, d, u] = B;
      if (d === 0) {
        o = {
          id: l,
          n: u,
          next: 0,
          size: 0,
          a: [],
        };
      }
      if (!o || o.id !== l || o.n !== u || o.next !== d || (o.size += B.length) > MAX_MESSAGE) {
        o = null;
        return;
      }
      o.a.push(B.subarray(3));
      if (++o.next < u) {
        return;
      }
      const w = new Uint8Array(o.a.reduce((p, Q) => p + Q.length, 0));
      let F = 0;
      for (const p of o.a) {
        w.set(p, F);
        F += p.length;
      }
      o = null;
      c = decoder.decode(w);
    } else {
      return;
    }
    channel.got += c.length;
    let r;
    try {
      r = JSON.parse(c);
    } catch {
      return;
    }
    if (r?.t === "~moved") {
      oldIsEmpty();
    } else if (typeof r?.t == "string" && r.t[0] === "~") {
      channel.onside?.(r);
    } else if (r && typeof r == "object" && typeof r.t == "string") {
      channel.onmsg?.(r);
    }
  };

  channel.buffered = () => raw.bufferedAmount || 0;

  channel.gone = () => {
    if (channel.open) {
      channel.open = false;
      channel.onclose?.();
    }
  };

  channel.close = () => {
    if (channel.open) {
      channel.open = false;
      setTimeout(() => {
        try {
          raw.shut();
        } catch {}
      }, 250);
    }
  };

  return channel;
}
