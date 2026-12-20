import test from "node:test";
import assert from "node:assert/strict";
import { makers } from "../lib/quick.js";

test("titik: true exactly when dots equal the number", () => {
  for (let i = 0; i < 400; i++) { const yes = i % 2 === 0, c = makers.titik(yes, Math.random); assert.equal(c.dots === Number(c.text), yes); assert.ok(c.dots >= 1); }
});
test("bentuk: true exactly when shapes match", () => {
  for (let i = 0; i < 400; i++) { const yes = i % 2 === 0, c = makers.bentuk(yes, Math.random); assert.equal(c.shapes[0] === c.shapes[1], yes); }
});
test("banyak: true exactly when left pile is bigger", () => {
  for (let i = 0; i < 400; i++) { const yes = i % 2 === 0, c = makers.banyak(yes, Math.random); assert.equal(c.groups[0] > c.groups[1], yes); assert.ok(c.groups[1] >= 1); }
});
