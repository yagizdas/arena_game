import { now } from "../core/time.js";
import { PEER_SERVER } from "./config.js";
import { createId } from "./ids.js";
import { onTick } from "./ticker.js";

export function connectSignaling(peerId, { ready: ready, msg: msg, fail: fail }) {
  const token = createId();
  let socket;
  let closed = false;
  let retryDelay = 800;
  let c = false;
  let r = now();
  let B = true;

  const stopTicker = onTick(() => {
    if (socket?.readyState === 1 && now() - r > 5e3) {
      r = now();
      socket.send('{"type":"HEARTBEAT"}');
    }
  });

  const open = () => {
    if (closed) {
      return;
    }

    let u = false;

    try {
      socket = new WebSocket(`${PEER_SERVER}?key=peerjs&id=${peerId}&token=${token}&version=1.5.4`);
    } catch {
      return fail?.("broker");
    }

    const w = socket;

    const F = setTimeout(() => {
      if (!u) {
        w.close();
      }
    }, 9e3);

    socket.onmessage = (p) => {
      if (w !== socket || typeof p.data != "string" || p.data.length > 6e4) {
        return;
      }
      let Q;
      try {
        Q = JSON.parse(p.data);
      } catch {
        return;
      }
      if (!(!Q || typeof Q != "object")) {
        if (Q.type === "OPEN") {
          u = true;
          clearTimeout(F);
          retryDelay = 800;
          c = true;
          ready?.();
        } else if (Q.type === "ID-TAKEN") {
          u = true;
          if (!c) {
            closed = true;
            stopTicker();
            fail?.("taken");
          }
        } else if (Q.type === "ERROR" || Q.type === "INVALID-KEY") {
          if (!c) {
            closed = true;
            stopTicker();
            fail?.("broker");
          }
        } else if (["OFFER", "ANSWER", "CANDIDATE", "EXPIRE", "LEAVE"].includes(Q.type)) {
          msg(
            Q.type,
            typeof Q.src == "string" ? Q.src.slice(0, 80) : "",
            Q.payload && typeof Q.payload == "object" ? Q.payload : {},
          );
        }
      }
    };

    socket.onclose = () => {
      clearTimeout(F);
      if (!(closed || w !== socket)) {
        if (!c && !B) {
          closed = true;
          stopTicker();
          return fail?.("broker");
        }
        B = false;
        setTimeout(open, retryDelay);
        retryDelay = Math.min(15e3, retryDelay * 1.8);
      }
    };
  };

  open();

  return {
    send: (u, w, F) => {
      if (socket?.readyState === 1) {
        socket.send(
          JSON.stringify({
            type: u,
            dst: w,
            payload: F,
          }),
        );
      }
    },
    close() {
      closed = true;
      stopTicker();
      try {
        socket.close();
      } catch {}
    },
    get up() {
      return socket?.readyState === 1;
    },
  };
}
