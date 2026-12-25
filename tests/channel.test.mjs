import assert from "node:assert/strict";
import test from "node:test";
import { createChannel } from "../src/net/channel.js";

/** Two ends on a slow line that can move to a fast one. Messages wait in `late` until delivered. */
const pair = () => {
  const late = [];
  const [a, b] = [0, 1].map((side) =>
    createChannel({ send: (data) => late.push([side, data]), shut() {} }, true),
  );
  const got = [[], []];
  [a, b].forEach((end, i) => (end.onmsg = (message) => got[i].push(message.n)));
  const deliver = () => {
    for (const [side, data] of late.splice(0)) (side ? a : b).take(data);
  };
  return { a, b, got, deliver };
};

test("aracıdan doğrudan hatta geçerken hiçbir mesaj kaybolmaz, sıra bozulmaz", () => {
  const { a, b, got, deliver } = pair();
  let emptied = 0;
  a.send({ t: "x", n: 1 });
  b.send({ t: "x", n: 10 });
  // a moves first, its next words overtake the ones still on the slow line
  a.moveTo({ send: (data) => b.takeNew(data), shut() {} }, () => emptied++);
  a.send({ t: "x", n: 2 });
  assert.deepEqual(got[1], []);
  b.send({ t: "x", n: 11 });
  deliver();
  assert.deepEqual(got, [
    [10, 11],
    [1, 2],
  ]);
  b.moveTo({ send: (data) => a.takeNew(data), shut() {} }, () => emptied++);
  b.send({ t: "x", n: 12 });
  deliver();
  a.send({ t: "x", n: 3 });
  assert.deepEqual(got, [
    [10, 11, 12],
    [1, 2, 3],
  ]);
  assert.equal(emptied, 2);
});
