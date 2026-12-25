import { createChannel } from "./channel.js";
import { ICE_SERVERS, RELAY_AFTER } from "./config.js";
import { createKeyPair, deriveSharedKey, isPublicId } from "./crypto.js";
import { noop } from "./host.js";
import { createId } from "./ids.js";
import { openRelay } from "./relay.js";

export function openPeer(A, e, { link: t, fail: i, big: n }) {
  const keyPair = createKeyPair();
  let remoteId = "";
  let remoteKey = null;
  let relay = null;
  let r = 0;

  const connection = new RTCPeerConnection({
    iceServers: ICE_SERVERS,
  });

  const api = {};
  let channel = null;
  let pendingCandidates = [];
  let closed = false;
  let F = 0;

  const close = () => {
    if (!closed) {
      closed = true;
      clearTimeout(relayTimer);
      if (channel) {
        channel.gone();
      } else {
        i?.("p2p");
      }
      try {
        connection.close();
      } catch {}
    }
  };

  const switchToRelay = () => {
    if (!(channel || closed || relay)) {
      clearTimeout(relayTimer);
      if (!remoteKey) {
        if (++r > 28) {
          return close();
        }
        relayTimer = setTimeout(switchToRelay, 500);
        return;
      }
      if (!n) {
        relay = openRelay(remoteId, remoteKey, true, {
          link: (R) => {
            if (channel || closed) {
              return R.close();
            }
            channel = R;
            closed = true;
            try {
              connection.close();
            } catch {}
            t(R);
          },
          fail: close,
          big: n,
        });
        return;
      }
      closed = true;
      try {
        connection.close();
      } catch {}
      relay = openRelay(remoteId, remoteKey, false, {
        link: t,
        fail: i,
        big: n,
      });
    }
  };

  let relayTimer = setTimeout(switchToRelay, n ? RELAY_AFTER : RELAY_AFTER - 1500);

  const attachDataChannel = (R) => {
    R.binaryType = "arraybuffer";
    R.onopen = () => {
      if (!(closed || channel)) {
        clearTimeout(relayTimer);
        relay?.cancel();
        channel = createChannel(
          {
            send: (C) => R.send(C),
            get bufferedAmount() {
              return R.bufferedAmount;
            },
            shut: () => {
              closed = true;
              try {
                connection.close();
              } catch {}
            },
          },
          n,
        );
        t(channel);
      }
    };
    R.onmessage = (C) => channel?.take(C.data);
    R.onclose = close;
  };

  connection.ondatachannel = (R) => {
    if (!channel && R.channel.label === "game") {
      attachDataChannel(R.channel);
    } else {
      R.channel.close();
    }
  };

  connection.onicecandidate = (R) => {
    if (R.candidate?.candidate) {
      A("CANDIDATE", {
        candidate: R.candidate.toJSON(),
        type: "data",
        connectionId: e,
      });
    }
  };

  connection.onconnectionstatechange = () => {
    const R = connection.connectionState;
    clearTimeout(F);
    if (R === "failed") {
      if (channel) {
        close();
      } else {
        switchToRelay();
      }
    } else if (R === "disconnected") {
      F = setTimeout(close, 7e3);
    }
  };

  const flushCandidates = async () => {
    const R = pendingCandidates;
    pendingCandidates = null;
    for (const C of R || []) {
      try {
        await connection.addIceCandidate(C);
      } catch {}
    }
  };

  const isDescription = (R, C) =>
    R && R.type === C && typeof R.sdp == "string" && R.sdp.length < 2e4
      ? {
          type: C,
          sdp: R.sdp,
        }
      : null;

  api.offer = async () => {
    attachDataChannel(
      connection.createDataChannel("game", {
        ordered: true,
      }),
    );
    remoteId = createId();
    const R = await connection.createOffer();
    const C = (await keyPair).pub;
    await connection.setLocalDescription(R);
    A("OFFER", {
      rk: C,
      rt: remoteId,
      sdp: {
        type: R.type,
        sdp: R.sdp,
      },
      type: "data",
      connectionId: e,
      label: e,
      reliable: true,
      serialization: "json",
      browser: "web",
    });
  };

  api.answer = async (R) => {
    const C = isDescription(R.sdp, "offer");
    if (!C) {
      return close();
    }
    try {
      if (isPublicId(R.rt)) {
        remoteId = R.rt;
        remoteKey = keyPair.then((D) => deriveSharedKey(D, R.rk));
        remoteKey.catch(noop);
      }
      const U = (await keyPair).pub;
      await connection.setRemoteDescription(C);
      await flushCandidates();
      const b = await connection.createAnswer();
      await connection.setLocalDescription(b);
      A("ANSWER", {
        rk: U,
        sdp: {
          type: b.type,
          sdp: b.sdp,
        },
        type: "data",
        connectionId: e,
        browser: "web",
      });
    } catch {
      close();
    }
  };

  api.accept = async (R) => {
    const C = isDescription(R.sdp, "answer");
    if (C && !remoteKey) {
      try {
        if (R.rk) {
          remoteKey = keyPair.then((U) => deriveSharedKey(U, R.rk));
          remoteKey.catch(noop);
        }
        await connection.setRemoteDescription(C);
        await flushCandidates();
      } catch {
        close();
      }
    }
  };

  api.ice = (R) => {
    if (!R || typeof R.candidate != "string" || R.candidate.length > 1e3) {
      return;
    }
    const C = {
      candidate: R.candidate,
      sdpMid: R.sdpMid ?? null,
      sdpMLineIndex: R.sdpMLineIndex ?? null,
      usernameFragment: R.usernameFragment ?? undefined,
    };
    if (pendingCandidates) {
      if (pendingCandidates.length < 40) {
        pendingCandidates.push(C);
      }
    } else {
      connection.addIceCandidate(C).catch(() => {});
    }
  };

  api.end = () => {
    relay?.cancel();
    close();
  };

  api.live = () => !!channel;
  return api;
}
