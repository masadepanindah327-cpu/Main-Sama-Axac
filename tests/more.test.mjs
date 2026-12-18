import test from "node:test";
import assert from "node:assert/strict";
import { more, pack, hexCost } from "../lib/more.js";
import { boards, botMove } from "../lib/board.js";
import { games } from "../lib/games.js";

const empty = (g) => g.init().cells.map(() => null);

test("every listed grid game has rules", () => {
  for (const g of games.filter((g) => g.kind === "board")) assert.ok(boards[g.id], g.id);
});

test("gomoku: five wins and the bot blocks an open four", () => {
  const g = more.gomoku, cells = empty(g);
  for (const i of [20, 21, 22, 23]) cells[i] = 0;
  cells[19] = 1;
  assert.equal(botMove(g, { cells, turn: 1 }, () => 0.99), 24);
  assert.equal(g.result(g.play({ cells, turn: 0 }, 24)), 0);
});

test("reverse tic tac toe: making a line loses", () => {
  const cells = empty(more.terbalik);
  cells[0] = cells[1] = 0;
  assert.equal(more.terbalik.result(more.terbalik.play({ cells, turn: 0 }, 2)), 1);
});

test("hex: a full row connects player 0 only", () => {
  const cells = empty(more.hex);
  for (let c = 0; c < 7; c++) cells[21 + c] = 0;
  assert.equal(hexCost(cells, 0), 0);
  assert.equal(more.hex.result({ cells, turn: 1 }), 0);
});

test("dots and boxes: closing a box keeps the turn", () => {
  const cells = empty(more.kotak);
  cells[1] = cells[7] = cells[9] = 1;
  const next = more.kotak.play({ cells, turn: 0 }, 15);
  assert.equal(next.cells[8], 0);
  assert.equal(next.turn, 0);
});

test("matchsticks: shape, removal and last stick loses", () => {
  const g = more.korek, s = g.init();
  assert.equal(s.cells.filter((v) => v === "ada").length, 16);
  assert.equal(g.play(s, 25).cells.filter((v) => v === "ada").length, 16 - 3);
  const one = { cells: empty(g), turn: 0 };
  one.cells[0] = "ada";
  assert.equal(g.result(g.play(one, 0)), 1);
});

test("checkers: capture is forced, chains, and crowns", () => {
  const g = more.dam, cells = empty(g);
  cells[56] = 0; cells[44] = 0; cells[35] = 1; cells[17] = 1;
  const s = { cells, turn: 0, quiet: 0, chain: null };
  assert.deepEqual(g.moves(s), [pack(44, 26)]);
  const next = g.play(s, pack(44, 26));
  assert.equal(next.turn, 0);
  assert.deepEqual(g.moves(next), [pack(26, 8)]);
  const last = empty(g);
  last[9] = 0; last[63] = 1;
  assert.equal(g.play({ cells: last, turn: 0, quiet: 0, chain: null }, pack(9, 0)).cells[0], 2);
});

test("infection: cloning converts neighbours, jumping leaves the square", () => {
  const g = more.infeksi, cells = empty(g);
  cells[0] = 0; cells[2] = 1; cells[48] = 1;
  const cloned = g.play({ cells, turn: 0, plies: 0 }, pack(0, 1));
  assert.deepEqual([cloned.cells[0], cloned.cells[1], cloned.cells[2]], [0, 0, 0]);
  assert.equal(g.play({ cells, turn: 0, plies: 0 }, pack(0, 14)).cells[0], null);
});

test("breakthrough: cannot capture straight ahead", () => {
  const g = more.terobos, cells = empty(g);
  cells[20] = 0; cells[14] = 1;
  assert.ok(!g.moves({ cells, turn: 0 }).includes(pack(20, 14)));
});

test("congklak: seeds are conserved, store gives another turn", () => {
  const g = more.congklak;
  const cells = empty(g).map(() => 0);
  cells[6] = 1; cells[0] = 2; cells[9] = 5;
  const next = g.play({ cells, turn: 0 }, 6);
  assert.equal(next.cells[7], 1);
  assert.equal(next.turn, 0);
  let s = g.init();
  for (let i = 0; i < 300 && g.result(s) === null; i++) {
    s = g.play(s, g.moves(s)[i % g.moves(s).length]);
    assert.equal(s.cells.reduce((a, b) => a + b), 98);
  }
});

test("human move lists include every bot move", () => {
  for (const [id, g] of Object.entries(more)) {
    if (!g.legal) continue;
    const s = g.init();
    for (const m of g.moves(s)) assert.ok(g.legal(s).includes(m), id);
  }
});

test("stones: taking the last stone wins", () => {
  const g = more.tumpuk, s = g.init();
  assert.equal(s.cells.filter((v) => v === "ada").length, 12);
  const one = { cells: s.cells.map(() => null), turn: 0 };
  one.cells[0] = "ada";
  assert.equal(g.result(g.play(one, 0)), 0);
});
