import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { boards, botMove } from "../lib/board.js";
import { chessBotMove } from "../lib/chess-bot.js";
import { createSumo, stepSumo, sumoBot } from "../lib/sumo.js";
import { createRace, stepRace, raceBot, points } from "../lib/race.js";

let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test("tic tac toe: winner, draw, bot takes and blocks", () => {
  const g = boards.tictactoe;
  const at = (cells, turn) => ({ cells: cells.split("").map((c) => (c === "." ? null : +c)), turn });
  assert.equal(g.result(at("000......", 1)), 0);
  assert.equal(g.result(at("010011101", 0)), "seri");
  assert.equal(botMove(g, at("00.11....", 0), () => 0.99), 2);
  assert.equal(botMove(g, at("00..1....", 1), () => 0.99), 2);
});

test("empat sejajar: coins stack and four wins", () => {
  const g = boards.empat;
  let s = g.init();
  for (const col of [0, 1, 0, 1, 0, 1, 0]) s = g.play(s, g.moves(s).find((i) => i % 7 === col));
  assert.equal(g.result(s), 0);
});

test("othello: opening has four moves and flips one coin", () => {
  const g = boards.othello;
  const s = g.init();
  assert.deepEqual(g.moves(s), [19, 26, 37, 44]);
  assert.equal(g.play(s, 19).cells.filter((c) => c === 0).length, 4);
});

for (const id of Object.keys(boards)) {
  test(`${id}: bot games always finish with legal moves`, () => {
    for (let n = 0; n < 8; n++) {
      const g = boards[id];
      let s = g.init(), turns = 0;
      while (g.result(s) === null) {
        const move = botMove(g, s, random);
        assert.ok(g.moves(s).includes(move));
        s = g.play(s, move);
        assert.ok(++turns <= 400, "game does not end");
      }
    }
  });
}

test("chess bot: mates in one and only plays legal moves", () => {
  const mate = chessBotMove("6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1", random);
  assert.equal(mate.to, "a8");
  const game = new Chess();
  for (let i = 0; i < 16 && !game.isGameOver(); i++) game.move(chessBotMove(game.fen(), random));
});

for (const count of [2, 3, 4]) {
  test(`sumo ${count} players: every round ends`, () => {
    for (let n = 0; n < 40; n++) {
      const s = createSumo(count);
      for (let f = 0; f < 60 * 40 && s.winner === undefined; f++) stepSumo(s, s.players.map((_, i) => sumoBot(s, i)));
      assert.notEqual(s.winner, undefined);
    }
  });
  test(`race ${count} cars: bots finish`, () => {
    for (let n = 0; n < 20; n++) {
      const r = createRace(count, random);
      while (r.winner === undefined) stepRace(r, r.cars.map((_, i) => raceBot(r, i)));
      assert.equal(typeof r.winner, "number");
      assert.ok(r.t > 6 && r.t < 40, `lap time ${r.t}`);
    }
  });
}

test("sumo: idle players still end the round", () => {
  const s = createSumo(2);
  for (let f = 0; f < 60 * 40; f++) stepSumo(s, [false, false]);
  assert.notEqual(s.winner, undefined);
});

test("race: holding the gas all the time spins out", () => {
  const r = createRace(2, random);
  let spun = false;
  for (let f = 0; f < 600; f++) { stepRace(r, [true, false]); spun ||= r.cars[0].spin > 0; }
  assert.ok(spun);
  assert.ok(points.some((p) => p.safe < 1.5));
});

test("sumo: charging longer dashes farther", () => {
  const dist = (frames) => {
    const s = createSumo(2);
    s.players[0].x = 0; s.players[0].y = 0; s.players[0].angle = 0;
    s.players[1].x = -0.6; s.players[1].y = 0.6;
    for (let f = 0; f < frames; f++) stepSumo(s, [true, false]);
    const x0 = s.players[0].x;
    for (let f = 0; f < 60; f++) stepSumo(s, [false, false]);
    return Math.hypot(s.players[0].x - x0, s.players[0].y);
  };
  assert.ok(dist(60) > dist(6) * 1.5);
});

test("balap: dua boost pad berbeda, melewatinya memberi boost", async () => {
  const { createRace, stepRace, PADS } = await import("../lib/race.js");
  assert.equal(PADS.length, 2);
  assert.ok(Math.abs(PADS[0] - PADS[1]) > 1);
  for (const pad of PADS) {
    const r = createRace(1);
    r.cars[0].s = pad - 0.002; r.cars[0].v = 1.0;
    let boosted = false;
    for (let f = 0; f < 6; f++) {
      stepRace(r, [true]);
      if (r.events?.some((e) => e.type === "boost")) boosted = true;
    }
    assert.ok(boosted && r.cars[0].boost > 0 && r.cars[0].spin === 0, `pad ${pad}`);
  }
});
