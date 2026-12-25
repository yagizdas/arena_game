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
        sendRaw.send(c);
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
        sendRaw.send(u.buffer);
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
      if (a.length > (closeRaw ? MAX_CHUNK : 2e3)) {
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
    if (r && typeof r == "object" && typeof r.t == "string") {
      channel.onmsg?.(r);
    }
  };

  channel.buffered = () => sendRaw.bufferedAmount || 0;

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
          sendRaw.shut();
        } catch {}
      }, 250);
    }
  };

  return channel;
}
