import test from "node:test";
import assert from "node:assert/strict";
import { createSnake, stepSnake, snakeBot, steer, SIZE } from "../lib/snake.js";

const rng = (seed = 5) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

test("two bots finish a match without errors and with a legal winner", () => {
  for (const seed of [1, 2, 3, 4]) {
    const w = createSnake(2, rng(seed));
    for (let k = 0; k < 60 * 100 && w.winner === undefined; k++) {
      w.snakes.forEach((s, i) => s.alive && steer(s, snakeBot(w, i)));
      stepSnake(w, 1 / 60);
      for (const s of w.snakes) for (const [x, y] of s.body) if (s.alive) assert.ok(x >= 0 && y >= 0 && x < SIZE && y < SIZE);
    }
    assert.ok(w.winner === null || w.winner === 0 || w.winner === 1, `seed ${seed}`);
  }
});

test("hitting the wall ends the snake and the other one wins", () => {
  const w = createSnake(2, rng());
  w.snakes[1].next = [0, 1];
  steer(w.snakes[0], { x: 0, y: -1 });
  for (let k = 0; k < 60 * 10 && w.winner === undefined; k++) { steer(w.snakes[1], snakeBot(w, 1)); stepSnake(w, 1 / 60); }
  assert.equal(w.winner, 1);
});

test("a snake cannot reverse straight into itself", () => {
  const w = createSnake(2, rng());
  steer(w.snakes[0], { x: -1, y: 0 });
  assert.deepEqual(w.snakes[0].next, [1, 0]);
});
