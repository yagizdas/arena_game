import { MQTT_BROKERS } from "./config.js";
import { noop } from "./host.js";
import { isLocalLink } from "./rooms.js";
import { connectMqtt } from "./mqtt.js";

// Small sealed letters between friends. Every player has an address made from the friend code;
// the code itself is the key, so the relay in the middle sees neither names nor codes.
const utf8 = new TextEncoder();
const MAX_LETTER = 4000;

const digest = async (text) => new Uint8Array(await crypto.subtle.digest("SHA-256", utf8.encode(text)));
const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");

const boxes = new Map();
/** Address and key that belong to a friend code. */
const boxOf = (code) => {
  if (!boxes.has(code)) {
    boxes.set(
      code,
      (async () => ({
        topic: `pepi/mail/${hex(await digest(`adres:${code}`)).slice(0, 40)}`,
        key: await crypto.subtle.importKey("raw", await digest(`anahtar:${code}`), "AES-GCM", false, [
          "encrypt",
          "decrypt",
        ]),
      }))(),
    );
  }
  return boxes.get(code);
};

const seal = async (code, letter) => {
  const { topic, key } = await boxOf(code);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, utf8.encode(JSON.stringify(letter)));
  const packet = new Uint8Array(12 + body.byteLength);
  packet.set(iv);
  packet.set(new Uint8Array(body), 12);
  return [topic, packet];
};

const open = async (code, packet) => {
  const { key } = await boxOf(code);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: packet.subarray(0, 12) },
    key,
    packet.subarray(12),
  );
  return JSON.parse(new TextDecoder().decode(plain));
};

/** Two tabs of a debug build talk without the internet. */
const localLine = (topic, { up, msg }) => {
  const line = new BroadcastChannel("pepi-mail");
  line.onmessage = ({ data }) => data.topic === topic && msg(data.packet);
  setTimeout(up, 5);
  return { send: (to, packet) => line.postMessage({ topic: to, packet }), shut: () => line.close() };
};

/**
 * Listens on the mailbox of `code` and keeps the line open.
 * on.letter(letter) for everything that could be read, on.line(connected) when that changes.
 */
export function openMailbox(code, on) {
  let line = null;
  let connected = false;
  let closed = false;
  let wait = 1500;
  let seen = 0;

  const setLine = (state) => {
    if (connected !== state) {
      connected = state;
      on.line(state);
    }
  };

  const receive = async (packet) => {
    // a stranger who floods the address is ignored, not processed
    if (packet.length < 30 || packet.length > MAX_LETTER || seen > 40) {
      return;
    }
    seen++;
    try {
      on.letter(await open(code, packet));
    } catch {
      // not for us, or broken
    }
  };
  const calm = setInterval(() => (seen = 0), 10_000);

  const connect = async () => {
    const { topic } = await boxOf(code);
    if (closed) {
      return;
    }
    const dial = isLocalLink() ? (_, ...rest) => localLine(...rest) : connectMqtt;
    line = dial(MQTT_BROKERS[0], topic, {
      up() {
        wait = 1500;
        setLine(true);
      },
      msg: receive,
      down() {
        setLine(false);
        line = null;
        if (!closed) {
          setTimeout(connect, wait);
          wait = Math.min(60_000, wait * 2);
        }
      },
    });
  };
  connect().catch(noop);

  return {
    get connected() {
      return connected;
    },
    async send(to, letter) {
      const [topic, packet] = await seal(to, letter);
      line?.send(topic, packet);
    },
    close() {
      closed = true;
      clearInterval(calm);
      line?.shut();
    },
  };
}
