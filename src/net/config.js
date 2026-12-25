export const PROTOCOL = "pepi1b0009";
export const PEER_SERVER = "wss://0.peerjs.com/peerjs";
export const PEER_PREFIX = "arena-game-";

// Address of the worker in tools/turn that hands out passes for a relay close by. Empty: none.
export const TURN_URL = "";

export const ICE_SERVERS = [
  {
    urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"],
  },
  {
    urls: ["stun:stun.cloudflare.com:3478", "stun:stun.nextcloud.com:443"],
  },
];

export const ROOM_ALPHABET = "ABCDEFGHJKLMNPRSTUVYZ";
export const MAX_CHUNK = 15e3;
export const MAX_MESSAGE = 6e5;
export const MQTT_BROKERS = ["wss://broker.hivemq.com:8884/mqtt"];
export const RELAY_AFTER = 5e3;
