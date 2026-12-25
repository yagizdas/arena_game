import { createChannel } from "./channel.js";
import { ICE_SERVERS, RELAY_AFTER } from "./config.js";
import { createKeyPair, deriveSharedKey, isPublicId } from "./crypto.js";
import { noop } from "./host.js";
import { iceServers } from "./ice.js";
import { createId } from "./ids.js";
import { openRelay } from "./relay.js";

/**
 * Can others reach this machine directly? Reads the addresses that the lookup servers saw.
 * "closed": none of them answered, "strict": the router uses another door for everybody it talks
 * to, so nobody can be told which one to knock on. Both usually mean VPN, mobile data or a firewall.
 */
export function judgeNetwork(candidates) {
  const doors = new Map();
  for (const line of candidates) {
    const [, , protocol, , address, port, , type] = line.split(" ");
    if (protocol?.toLowerCase() !== "udp") {
      continue;
    }
    if (type === "host" && address.includes(":") && !/^f[cde]/i.test(address)) {
      return "open";
    }
    if (type === "srflx") {
      doors.set(address, (doors.get(address) || new Set()).add(port));
    }
  }
  if (!doors.size) {
    return "closed";
  }
  return [...doors.values()].every((ports) => ports.size > 1) ? "strict" : "open";
}

export function openPeer(A, e, { link: t, fail: i, big: n }) {
  const keyPair = createKeyPair();
  let remoteId = "";
  let remoteKey = null;
  let relay = null;
  let r = 0;

  const connection = new RTCPeerConnection({
    iceServers: ICE_SERVERS,
    // addresses are looked up before they are needed
    iceCandidatePoolSize: 1,
  });

  const servers = iceServers()
    .then((list) => connection.setConfiguration({ iceServers: list, iceCandidatePoolSize: 1 }))
    .catch(noop);
  const api = {};
  const addresses = [];

  /**
   * How long the wire itself takes, in ms. The browser measures this outside of the page, so a slow
   * machine does not show up in it.
   */
  const wireTime = async () => {
    const report = await connection.getStats();
    let pair = null;
    for (const entry of report.values()) {
      if (entry.type === "transport" && entry.selectedCandidatePairId) {
        pair = report.get(entry.selectedCandidatePairId);
      }
    }
    pair ||= [...report.values()].find((entry) => entry.type === "candidate-pair" && entry.nominated);
    return Number.isFinite(pair?.currentRoundTripTime) ? pair.currentRoundTripTime * 1e3 : 0;
  };
  let channel = null;
  let pendingCandidates = [];
  let closed = false;
  let F = 0;
  // opened directly, there was never a relay
  let fresh = false;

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
            keepTrying(R);
            t(R);
          },
          fail: close,
          big: n,
        });
        return;
      }
      relay = openRelay(remoteId, remoteKey, false, {
        link: (R) => {
          if (channel || closed) {
            return R.close();
          }
          keepTrying(R);
          t(R);
        },
        fail: close,
        big: n,
      });
    }
  };

  /**
   * The relay works, but every message goes through a server far away. The direct connection keeps
   * trying in the background, its signals travel over the relay, and the game moves once it opens.
   */
  let tries = 0;
  let retryTimer = 0;
  let sideCount = 0;
  const keepTrying = (R) => {
    channel = R;
    R.networks = { mine: "", theirs: "" };
    const tellNetwork = () => {
      if (R.open && R.relayed) {
        R.networks.mine = judgeNetwork(addresses);
        R.send({ t: "~net", v: R.networks.mine });
      }
    };
    setTimeout(tellNetwork, 2500);
    setTimeout(tellNetwork, 12e3);
    const say = (k, d) => R.send({ t: "~sig", k, d });
    A = say;
    R.onside = ({ t: type, k, d, v }) => {
      if (type === "~net" && ["open", "strict", "closed"].includes(v)) {
        R.networks.theirs = v;
        return;
      }
      if (type !== "~sig" || !d || typeof d != "object" || ++sideCount > 400 || closed) {
        return;
      }
      if (k === "OFFER" && !n) {
        answerAgain(d);
      } else if (k === "ANSWER" && n) {
        acceptAgain(d);
      } else if (k === "CANDIDATE") {
        api.ice(d.candidate);
      }
    };
    for (const end of ["close", "gone"]) {
      const run = R[end];
      R[end] = () => {
        giveUp();
        run();
      };
    }
    if (n) {
      retryTimer = setTimeout(tryAgain, connection.connectionState === "failed" ? 500 : 6e3);
    }
  };

  const giveUp = () => {
    if (!channel?.relayed || closed) {
      return;
    }
    closed = true;
    clearTimeout(retryTimer);
    try {
      connection.close();
    } catch {}
  };

  const tryAgain = async () => {
    if (closed || !channel?.open || !channel.relayed) {
      return giveUp();
    }
    if (++tries > 8) {
      return giveUp();
    }
    retryTimer = setTimeout(tryAgain, 12e3 + tries * 4e3);
    try {
      const R = await connection.createOffer({ iceRestart: true });
      await connection.setLocalDescription(R);
      A("OFFER", { sdp: { type: R.type, sdp: R.sdp } });
    } catch {}
  };

  const answerAgain = async (d) => {
    const C = isDescription(d.sdp, "offer");
    if (!C) {
      return;
    }
    try {
      await connection.setRemoteDescription(C);
      await flushCandidates();
      const R = await connection.createAnswer();
      await connection.setLocalDescription(R);
      A("ANSWER", { sdp: { type: R.type, sdp: R.sdp } });
    } catch {}
  };

  const acceptAgain = async (d) => {
    const C = isDescription(d.sdp, "answer");
    if (C && connection.signalingState === "have-local-offer") {
      try {
        await connection.setRemoteDescription(C);
        await flushCandidates();
      } catch {}
    }
  };

  let relayTimer = setTimeout(switchToRelay, n ? RELAY_AFTER : RELAY_AFTER - 1500);

  const attachDataChannel = (R) => {
    R.binaryType = "arraybuffer";
    const line = {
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
    };
    R.onopen = () => {
      if (channel?.relayed && channel.open && !closed) {
        clearTimeout(retryTimer);
        channel.relayed = false;
        channel.wireTime = wireTime;
        channel.moveTo(line, () => setTimeout(() => relay?.cancel(), 1500));
        return;
      }
      if (!(closed || channel)) {
        clearTimeout(relayTimer);
        relay?.cancel();
        channel = createChannel(line, n);
        channel.wireTime = wireTime;
        fresh = true;
        t(channel);
      }
    };
    R.onmessage = (C) => (fresh ? channel.take(C.data) : channel?.takeNew(C.data));
    R.onclose = () => {
      // while the game runs over the relay, a failed attempt changes nothing
      if (!channel?.relayed) {
        close();
      }
    };
  };

  connection.ondatachannel = (R) => {
    if ((!channel || channel.relayed) && R.channel.label === "game") {
      attachDataChannel(R.channel);
    } else {
      R.channel.close();
    }
  };

  connection.onicecandidate = (R) => {
    if (R.candidate?.candidate) {
      addresses.push(R.candidate.candidate);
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
    if (channel?.relayed) {
      return;
    }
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
    await servers;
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
      await servers;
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
