import test from "node:test";
import assert from "node:assert/strict";
import { createTap, pressTap, stepTap, barAt, GOAL } from "../lib/tap.js";
let seed = 5;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test("ketuk: first to the goal wins", () => {
  const s = createTap("ketuk", 2, random);
  for (let i = 0; i < GOAL; i++) pressTap(s, 1);
  assert.equal(s.winner, 1);
});
test("tarik: pulls toward the presser's side", () => {
  const s = createTap("tarik", 2, random);
  for (let i = 0; i < 40; i++) pressTap(s, 0);
  assert.equal(s.winner, 0);
});
test("balon: popper is out, last one left wins", () => {
  const s = createTap("balon", 3, random);
  s.limit = 3;
  pressTap(s, 0); pressTap(s, 1); pressTap(s, 2);
  assert.equal(s.out[2], true);
  assert.equal(s.winner, undefined);
  assert.ok(s.limit > 3);
});
test("garis: closest to the middle wins, one press each", () => {
  const s = createTap("garis", 2, random);
  s.speed = 1; s.t = 0.5; pressTap(s, 0); pressTap(s, 0);
  s.t = 0.9; pressTap(s, 1);
  assert.equal(s.winner, 0);
});
test("kilat: early press is out, press after go wins", () => {
  const s = createTap("kilat", 2, random);
  pressTap(s, 0);
  assert.equal(s.out[0], true);
  s.t = s.goAt + 0.1; pressTap(s, 0);
  assert.equal(s.winner, undefined);
  pressTap(s, 1);
  assert.equal(s.winner, 1);
});
test("bar stays within 0..1", () => {
  const s = createTap("garis", 2, random);
  for (let t = 0; t < 20; t += 0.05) assert.ok(barAt(s, t) >= 0 && barAt(s, t) <= 1);
});
for (const id of ["ketuk", "tarik", "balon", "garis", "kilat"]) {
  test(`${id}: bots alone always finish`, () => {
    for (let n = 0; n < 50; n++) {
      const s = createTap(id, id === "tarik" ? 2 : 4, random);
      for (let i = 0; i < 20000 && s.winner === undefined; i++) stepTap(s, 1 / 60, () => true);
      assert.notEqual(s.winner, undefined, id);
    }
  });
}

test("garis: a player who never presses cannot stall the round", () => {
  const s = createTap("garis", 2, random);
  for (let i = 0; i < 1000 && s.winner === undefined; i++) stepTap(s, 1 / 60, (k) => k === 1);
  assert.equal(s.winner, 1);
});
