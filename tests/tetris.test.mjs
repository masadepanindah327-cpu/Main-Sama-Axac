import test from "node:test";
import assert from "node:assert/strict";
import { createTetris, stepTetris, tetrisBot, drop, W, H } from "../lib/tetris.js";

const rng = (seed = 3) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

test("a bot clears lines and keeps the stack low", () => {
  const w = createTetris(1, rng());
  const st = {};
  for (let k = 0; k < 60 * 40 && w.boards[0].alive; k++) stepTetris(w, 1 / 60, [k % 3 === 0 ? tetrisBot(w, 0, st) : []]);
  assert.ok(w.boards[0].alive, "bot survived 40s");
  assert.ok(w.boards[0].lines >= 8, `lines ${w.boards[0].lines}`);
});

test("a player who only hard-drops in place loses", () => {
  const w = createTetris(2, rng());
  const st = {};
  for (let k = 0; k < 60 * 60 && w.winner === undefined; k++) stepTetris(w, 1 / 60, [k % 10 === 0 ? ["drop"] : [], k % 3 === 0 ? tetrisBot(w, 1, st) : []]);
  assert.equal(w.winner, 1);
});

test("clearing multiple lines sends garbage to the opponent", () => {
  const w = createTetris(2, rng());
  const b = w.boards[0];
  for (const y of [H - 1, H - 2]) b.grid[y] = Array(W).fill("G");
  for (const y of [H - 1, H - 2]) b.grid[y][4] = 0;
  b.piece = { kind: "O", cells: [[1, 0], [2, 0], [1, 1], [2, 1]], n: 4, x: 3, y: 0 };
  b.piece.cells = [[0, 0], [0, 1]]; b.piece.x = 4; // a vertical bar fills the shared hole
  drop(w, 0);
  assert.equal(b.lines, 2);
  assert.equal(w.boards[1].garbage, 1);
});
