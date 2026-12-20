import test from "node:test";
import assert from "node:assert/strict";
import { openNet } from "../lib/online.js";

// A stand-in for the Supabase client: one channel that records what is sent and lets the test push incoming moves.
function fake() {
  const sent = []; let handler = null; let subscribed = false, removed = false;
  const channel = {
    on(_t, _f, fn) { handler = fn; return channel; },
    subscribe() { subscribed = true; },
    send(m) { sent.push(m); },
  };
  const client = { channel: () => channel, removeChannel() { removed = true; } };
  return { sent, push: (p) => handler({ payload: p }), load: async () => ({ createClient: () => client }), state: () => ({ subscribed, removed }) };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

test("moves sent before the client loads are delivered once it does", async () => {
  const f = fake();
  const net = openNet({ code: "ABCDE", slot: 0 }, undefined, f.load);
  net.send({ x: 1 }); net.send({ x: 2 });
  assert.equal(f.sent.length, 0);
  await tick();
  assert.deepEqual(f.sent.map((s) => s.payload.m), [{ x: 1 }, { x: 2 }]);
  net.send({ x: 3 });
  assert.equal(f.sent.length, 3);
  assert.equal(f.state().subscribed, true);
});

test("moves that arrive before the board listens are replayed in the right round", async () => {
  const f = fake();
  const net = openNet({ code: "ABCDE", slot: 1 }, undefined, f.load);
  await tick();
  f.push({ r: 2, m: "early" }); f.push({ r: 1, m: "old" });
  const got = [];
  net.listen(2, (m) => got.push(m));
  assert.deepEqual(got, ["early"]);
  f.push({ r: 2, m: "live" });
  assert.deepEqual(got, ["early", "live"]);
});

test("closing before the client loads never opens a channel", async () => {
  const f = fake(); let gone = 0;
  const net = openNet({ code: "ABCDE", slot: 0 }, () => gone++, f.load);
  net.close();
  await tick();
  assert.equal(f.state().subscribed, false);
  assert.equal(gone, 1);
});
