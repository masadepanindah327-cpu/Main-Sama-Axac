import test from "node:test";
import assert from "node:assert/strict";
import { createFx, burst, pop, shake, hitstop, stepFx, shakeOffset, spring, createPuppet, stepPuppet, squash, setEmote } from "../lib/fx.js";

const seeded = () => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

test("burst spawns particles that all die", () => {
  const fx = createFx(seeded());
  burst(fx, 0, 0, { n: 20, life: 0.3 });
  assert.equal(fx.parts.length, 20);
  for (let i = 0; i < 40; i++) stepFx(fx, 0.02);
  assert.equal(fx.parts.length, 0);
});

test("pop rises and expires", () => {
  const fx = createFx(seeded());
  pop(fx, 5, 50, "+1");
  stepFx(fx, 0.4);
  assert.ok(fx.pops[0].y < 50);
  stepFx(fx, 0.5);
  assert.equal(fx.pops.length, 0);
});

test("hit-stop returns zero game time then recovers", () => {
  const fx = createFx(seeded());
  hitstop(fx, 0.05);
  assert.equal(stepFx(fx, 0.02), 0);
  assert.equal(stepFx(fx, 0.02), 0);
  assert.equal(stepFx(fx, 0.02), 0);
  assert.equal(stepFx(fx, 0.02), 1);
});

test("shake offset is bounded and decays to zero", () => {
  const fx = createFx(seeded());
  shake(fx, 6, 0.25);
  for (let i = 0; i < 20; i++) { const [x, y] = shakeOffset(fx); assert.ok(Math.abs(x) <= 6 && Math.abs(y) <= 6); }
  for (let i = 0; i < 20; i++) stepFx(fx, 0.02);
  assert.deepEqual(shakeOffset(fx), [0, 0]);
});

test("spring settles on its target", () => {
  const s = { x: 2, v: 0 };
  for (let i = 0; i < 200; i++) spring(s, 1, 1 / 60);
  assert.ok(Math.abs(s.x - 1) < 0.01);
});

test("puppet faces its motion and stretches while moving", () => {
  const p = createPuppet(seeded());
  let x = 0;
  for (let i = 0; i < 30; i++) { x -= 4; stepPuppet(p, x, 0, 1 / 60); }
  assert.equal(p.face, -1);
  assert.ok(p.speed > 100);
  assert.ok(p.sx.x > 1 && p.sy.x < 1);
});

test("puppet squash springs back and emote expires", () => {
  const p = createPuppet(seeded());
  stepPuppet(p, 0, 0, 1 / 60);
  squash(p, 0.4);
  assert.ok(p.sy.x < 0.7);
  for (let i = 0; i < 180; i++) stepPuppet(p, 0, 0, 1 / 60);
  assert.ok(Math.abs(p.sy.x - 1) < 0.05);
  setEmote(p, "?", 0.1);
  for (let i = 0; i < 20; i++) stepPuppet(p, 0, 0, 1 / 60);
  assert.equal(p.emote === "?", false);
});
