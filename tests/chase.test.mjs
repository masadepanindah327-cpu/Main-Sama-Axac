import test from "node:test";
import assert from "node:assert/strict";
import { createChase, stepChase, chaseBot, MODES } from "../lib/chase.js";

function run(mode, n, seconds = 100) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const w = createChase(mode, n, rnd);
  for (let k = 0; k < 60 * seconds && w.winner === undefined; k++) {
    stepChase(w, w.players.map((_, i) => chaseBot(w, i)));
    for (const p of w.players) assert.ok(Number.isFinite(p.x) && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1);
  }
  return w;
}

test("every mode ends inside its time limit", () => {
  for (const mode of Object.keys(MODES)) {
    const w = run(mode, 2);
    assert.notEqual(w.winner, undefined, mode);
    assert.ok(w.t <= MODES[mode].limit + 1, `${mode} ${w.t.toFixed(1)}s`);
  }
});

test("coins: a bot that moves beats a player who stands still", () => {
  const w = createChase("koin", 2, () => 0.5);
  for (let k = 0; k < 60 * 60 && w.winner === undefined; k++) stepChase(w, [{ x: 0, y: 0 }, chaseBot(w, 1)]);
  assert.equal(w.winner, 1);
});

test("dodge: standing in the path of a ball eliminates the player", () => {
  const w = createChase("hindar", 2, () => 0.5);
  w.balls.push({ x: w.players[0].x, y: w.players[0].y - 0.3, vx: 0, vy: 1 });
  for (let k = 0; k < 60; k++) stepChase(w, [{ x: 0, y: 0 }, { x: 0, y: 0 }]);
  assert.equal(w.players[0].alive, false);
});

test("tag: touching the chaser passes it and gives brief immunity", () => {
  const w = createChase("kejar", 2, () => 0.5);
  w.players[0].x = 0; w.players[0].y = 0; w.players[1].x = 0.05; w.players[1].y = 0; // player 1 is it
  stepChase(w, [{ x: 0, y: 0 }, { x: 0, y: 0 }]);
  assert.equal(w.players[0].it, true);
  assert.ok(w.players[1].safe > 0);
});
