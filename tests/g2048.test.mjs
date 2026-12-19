import test from "node:test";
import assert from "node:assert/strict";
import { apply, create2048, play, step2048, bot2048, GOAL } from "../lib/g2048.js";

const rng = (seed = 11) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

test("slide merges each pair once and reports the gain", () => {
  const r = apply([[2, 2, 2, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], "left");
  assert.deepEqual(r.grid[0], [4, 4, 0, 0]);
  assert.equal(r.gain, 8);
});

test("every direction slides a tile to the matching wall", () => {
  const base = [[0, 0, 0, 0], [0, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  assert.equal(apply(base, "left").grid[1][0], 2);
  assert.equal(apply(base, "right").grid[1][3], 2);
  assert.equal(apply(base, "up").grid[0][1], 2);
  assert.equal(apply(base, "down").grid[3][1], 2);
});

test("a bot reaches a high tile and the race has a winner", () => {
  const w = create2048(2, rng());
  for (let k = 0; k < 6000 && w.winner === undefined; k++) { for (const i of [0, 1]) { const d = bot2048(w, i); if (d) play(w, i, d); } step2048(w, 0.1); }
  assert.ok(w.winner === 0 || w.winner === 1 || w.winner === null);
  assert.ok(Math.max(...w.players.map((p) => p.best)) >= 128, "best " + Math.max(...w.players.map((p) => p.best)));
});
