import { noop } from "./host.js";
import { createId } from "./ids.js";

export function connectMqtt(url, topic, { up: up, msg: msg, down: down }) {
  const encoder = new TextEncoder();

  const mqttString = (u) => {
    const w = encoder.encode(u);
    return [w.length >> 8, w.length & 255, ...w];
  };

  let socket;
  let pending = new Uint8Array(0);
  let closed = false;
  let pingTimer = 0;

  const sendPacket = (u, w, F = new Uint8Array(0)) => {
    let p = w.length + F.length;
    const Q = [];
    do {
      let x = p & 127;
      p >>= 7;
      if (p) {
        x |= 128;
      }
      Q.push(x);
    } while (p);
    const E = new Uint8Array(1 + Q.length + w.length + F.length);
    E.set([u, ...Q, ...w]);
    E.set(F, 1 + Q.length + w.length);
    return E;
  };

  const close = () => {
    if (!closed) {
      closed = true;
      clearInterval(pingTimer);
      try {
        socket.close();
      } catch {}
      down?.();
    }
  };

  try {
    socket = new WebSocket(url, "mqtt");
  } catch {
    setTimeout(close, 0);
    return {
      send: noop,
      shut: noop,
      waiting: () => 0,
    };
  }

  socket.binaryType = "arraybuffer";
  socket.onerror = socket.onclose = close;

  socket.onopen = () =>
    socket.send(
      sendPacket(16, [...mqttString("MQTT"), 4, 2, 0, 40, ...mqttString("ag" + createId().slice(0, 18))]),
    );

  socket.onmessage = (u) => {
    if (closed || !(u.data instanceof ArrayBuffer)) {
      return;
    }
    const w = new Uint8Array(u.data);
    const F = new Uint8Array(pending.length + w.length);
    F.set(pending);
    F.set(w, pending.length);
    pending = F;
    if (pending.length > 2e6) {
      return close();
    }
    for (;;) {
      let p = 0;
      let Q = 1;
      let E = 1;
      let x;
      do {
        if (Q >= pending.length) {
          return;
        }
        x = pending[Q++];
        p += (x & 127) * E;
        E *= 128;
      } while (x & 128 && Q < 5);
      if (pending.length < Q + p) {
        return;
      }
      const G = pending[0] >> 4;
      const H = pending.subarray(Q, Q + p);
      pending = pending.slice(Q + p);
      if (G === 2) {
        if (H[1] !== 0) {
          return close();
        }
        socket.send(sendPacket(130, [0, 1, ...mqttString(topic), 0]));
        pingTimer = setInterval(() => socket.readyState === 1 && socket.send(new Uint8Array([192, 0])), 2e4);
      } else if (G === 9) {
        up();
      } else if (G === 3) {
        const R = (H[0] << 8) | H[1];
        msg(H.slice(2 + R));
      }
    }
  };

  return {
    send(u, w) {
      if (socket.readyState === 1) {
        socket.send(sendPacket(48, mqttString(u), w));
      }
    },
    shut() {
      down = null;
      close();
    },
    waiting: () => socket.bufferedAmount,
  };
}
