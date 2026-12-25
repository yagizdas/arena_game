import { createChannel } from "./channel.js";
import { PEER_PREFIX } from "./config.js";
import { createId } from "./ids.js";
import { createRateLimit } from "./rate-limit.js";
import { connectSignaling } from "./signaling.js";
import { openPeer } from "./webrtc.js";

export function hostPeerRoom(code, handlers) {
  const peers = new Map();
  const mayConnect = createRateLimit(3, 14);
  const signaling = connectSignaling(PEER_PREFIX + code, {
    ready: handlers.ready,
    fail: handlers.fail,
    msg(s, o, a) {
      if (!o || typeof a.connectionId != "string" || a.connectionId.length > 60) {
        return;
      }
      const c = o + "/" + a.connectionId;
      const r = peers.get(c);
      if (s === "OFFER" && !r) {
        if (peers.size >= 24 || !mayConnect()) {
          return;
        }
        const B = openPeer((l, d) => signaling.send(l, o, d), a.connectionId, {
          big: false,
          link: (l) => {
            handlers.link(l);
            const d = l.onclose;
            l.onclose = () => {
              peers.delete(c);
              d?.();
            };
          },
          fail: () => peers.delete(c),
        });
        peers.set(c, B);
        B.answer(a);
        setTimeout(() => {
          if (!B.live()) {
            peers.delete(c);
            B.end();
          }
        }, 21e3);
      } else if (s === "CANDIDATE") {
        r?.ice(a.candidate);
      }
    },
  });
  return {
    close: () => signaling.close(),
    get up() {
      return signaling.up;
    },
  };
}

export function joinPeerRoom(code, handlers) {
  const connectionId = "dc_" + createId().slice(0, 12);
  const hostId = PEER_PREFIX + code;
  let peer = null;
  let finished = false;
  const fail = (c) => {
    if (!finished) {
      finished = true;
      signaling.close();
      peer?.end();
      handlers.fail(c);
    }
  };
  const signaling = connectSignaling(PEER_PREFIX + "p-" + createId().slice(0, 16), {
    fail: fail,
    ready() {
      if (!(peer || finished)) {
        peer = openPeer((c, r) => signaling.send(c, hostId, r), connectionId, {
          big: true,
          quick: handlers.quick,
          fail: fail,
          link: (c) => {
            finished = true;
            setTimeout(() => signaling.close(), 3e3);
            handlers.link(c);
          },
        });
        peer.offer().catch(() => fail("p2p"));
      }
    },
    msg(c, r, B) {
      if (c === "EXPIRE" && !peer?.live()) {
        return fail("nocode");
      }
      if (!(r !== hostId || B.connectionId !== connectionId)) {
        if (c === "ANSWER") {
          peer?.accept(B);
        } else if (c === "CANDIDATE") {
          peer?.ice(B.candidate);
        }
      }
    },
  });
  return {
    cancel() {
      finished = true;
      signaling.close();
      peer?.end();
    },
  };
}

export function hostLocalRoom(code, handlers) {
  const broadcast = new BroadcastChannel("ag-" + code);
  const peers = new Map();
  setTimeout(handlers.ready, 5);
  broadcast.onmessage = (n) => {
    const { from: s, to: o, k: a, d: c } = n.data;
    if (o !== "host") {
      return;
    }
    let r = peers.get(s);
    if (a === "hi") {
      r = createChannel(
        {
          send: (B) =>
            broadcast.postMessage({
              from: "host",
              to: s,
              k: "d",
              d: B,
            }),
          shut: () =>
            broadcast.postMessage({
              from: "host",
              to: s,
              k: "x",
            }),
        },
        false,
      );
      peers.set(s, r);
      broadcast.postMessage({
        from: "host",
        to: s,
        k: "ok",
      });
      handlers.link(r);
    } else if (a === "d") {
      r?.take(c);
    } else if (a === "x") {
      r?.gone();
    }
  };
  return {
    close: () => setTimeout(() => broadcast.close(), 400),
    up: true,
  };
}

export function joinLocalRoom(code, handlers) {
  const broadcast = new BroadcastChannel("ag-" + code);
  const clientId = createId();
  let channel;
  const timeout = setTimeout(() => {
    broadcast.close();
    handlers.fail("nocode");
  }, 900);
  broadcast.onmessage = (o) => {
    const { from: a, to: c, k: r, d: B } = o.data;
    if (!(c !== clientId || a !== "host")) {
      if (r === "ok") {
        clearTimeout(timeout);
        channel = createChannel(
          {
            send: (l) =>
              broadcast.postMessage({
                from: clientId,
                to: "host",
                k: "d",
                d: l,
              }),
            shut: () => {
              broadcast.postMessage({
                from: clientId,
                to: "host",
                k: "x",
              });
              broadcast.close();
            },
          },
          true,
        );
        handlers.link(channel);
      } else if (r === "d") {
        channel?.take(B);
      } else if (r === "x") {
        channel?.gone();
      }
    }
  };
  broadcast.postMessage({
    from: clientId,
    to: "host",
    k: "hi",
  });
  return {
    cancel() {
      clearTimeout(timeout);
      broadcast.close();
    },
  };
}

// Debug builds can play a whole room between two tabs, without a server.
export const isLocalLink = () => __DEBUG__ && window.arenaLocalLink === true;
