import assert from "node:assert/strict";
import test from "node:test";

globalThis.window ??= {};
const { judgeNetwork } = await import("../src/net/webrtc.js");

const line = (ip, port, type) =>
  `candidate:1 1 udp 2113937151 ${ip} ${port} typ ${type} raddr 0.0.0.0 rport 0`;

test("ağın doğrudan bağlantıya açık olup olmadığı adreslerden anlaşılır", () => {
  assert.equal(judgeNetwork([line("abc.local", 5000, "host")]), "closed");
  assert.equal(judgeNetwork([line("85.1.2.3", 6000, "srflx")]), "open");
  assert.equal(judgeNetwork([line("85.1.2.3", 6000, "srflx"), line("85.1.2.3", 6071, "srflx")]), "strict");
  assert.equal(judgeNetwork([line("2a02:e0::5", 5000, "host")]), "open");
  assert.equal(judgeNetwork([line("fe80::1", 5000, "host")]), "closed");
});
