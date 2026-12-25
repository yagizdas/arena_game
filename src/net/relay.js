import { createChannel } from "./channel.js";
import { MAX_CHUNK, MQTT_BROKERS } from "./config.js";
import { noop } from "./host.js";
import { connectMqtt } from "./mqtt.js";

export function openRelay(A, e, t, { link: i, fail: n, big: s }) {
  const mySide = t ? "h" : "c";
  const otherSide = t ? "c" : "h";
  const utf8 = (U) => new TextEncoder().encode(U);
  const brokers = [];
  let channel = null;
  let broker = null;
  let closed = false;
  let sentCount = 0;
  let receivedCount = 1;
  let sendQueue = Promise.resolve();
  let receiveQueue = Promise.resolve();
  let Q = 0;

  const close = () => {
    if (!closed) {
      closed = true;
      clearTimeout(timeout);
      clearInterval(Q);
      brokers.forEach((U) => U.shut());
      if (channel) {
        channel.gone();
      } else {
        n?.("p2p");
      }
    }
  };

  const timeout = setTimeout(
    () => {
      if (!channel) {
        close();
      }
    },
    t ? 25e3 : 12e3,
  );

  const publish = (U, b, D = new Uint8Array(0)) => {
    const W = b > 1 ? ++sentCount : 0;
    sendQueue = sendQueue
      .then(async () => {
        const te = new Uint8Array(5 + D.length);
        const X = crypto.getRandomValues(new Uint8Array(12));
        te[0] = b;
        new DataView(te.buffer).setUint32(1, W);
        te.set(D, 5);
        const j = new Uint8Array(
          await crypto.subtle.encrypt(
            {
              name: "AES-GCM",
              iv: X,
              additionalData: utf8(mySide),
            },
            await e,
            te,
          ),
        );
        const _ = new Uint8Array(12 + j.length);
        _.set(X);
        _.set(j, 12);
        U.send(`ag/${A}/${otherSide}`, _);
      })
      .catch(noop);
  };

  const useBroker = (U) => {
    broker = U;
    clearTimeout(timeout);
    clearInterval(Q);
    brokers.forEach((b) => {
      if (b !== U) {
        b.shut();
      }
    });
    channel = createChannel(
      {
        send: (b) =>
          publish(
            U,
            typeof b == "string" ? 2 : 3,
            typeof b == "string" ? new TextEncoder().encode(b) : new Uint8Array(b),
          ),
        get bufferedAmount() {
          return U.waiting();
        },
        shut: () => {
          publish(U, 4);
          closed = true;
          sendQueue.then(() => setTimeout(() => U.shut(), 200));
        },
      },
      s,
    );
    channel.relayed = true;
    i(channel);
  };

  const onPacket = (U, b) => {
    if (!(b.length < 33 || b.length > MAX_CHUNK * 4)) {
      receiveQueue = receiveQueue
        .then(async () => {
          let D;
          try {
            D = new Uint8Array(
              await crypto.subtle.decrypt(
                {
                  name: "AES-GCM",
                  iv: b.subarray(0, 12),
                  additionalData: utf8(otherSide),
                },
                await e,
                b.subarray(12),
              ),
            );
          } catch {
            return;
          }
          if (closed) {
            return;
          }
          const W = D[0];
          const te = new DataView(D.buffer).getUint32(1);
          if (W === 0 && t) {
            if (broker) {
              if (broker === U && receivedCount === 1) {
                publish(U, 1);
              }
            } else {
              publish(U, 1);
              useBroker(U);
            }
            return;
          }
          if (W === 1 && !t) {
            if (!broker) {
              useBroker(U);
            }
            return;
          }
          if (!(!channel || broker !== U || W < 2)) {
            if (te !== receivedCount) {
              if (te > receivedCount) {
                close();
              }
              return;
            }
            receivedCount++;
            if (W === 4) {
              return close();
            }
            channel.take(W === 2 ? new TextDecoder().decode(D.subarray(5)) : D.slice(5).buffer);
          }
        })
        .catch(noop);
    }
  };

  let brokersLeft = MQTT_BROKERS.length;

  for (const U of MQTT_BROKERS) {
    const b = connectMqtt(U, `ag/${A}/${mySide}`, {
      up() {
        b.on = true;
        if (!t && !broker) {
          publish(b, 0);
        }
      },
      msg: (D) => onPacket(b, D),
      down() {
        brokersLeft--;
        if (broker === b || !brokersLeft) {
          close();
        }
      },
    });
    brokers.push(b);
  }

  if (!t) {
    Q = setInterval(() => {
      if (!broker) {
        for (const U of brokers) {
          if (U.on) {
            publish(U, 0);
          }
        }
      }
    }, 700);
  }

  return {
    cancel() {
      closed = true;
      clearTimeout(timeout);
      clearInterval(Q);
      brokers.forEach((U) => U.shut());
    },
  };
}
