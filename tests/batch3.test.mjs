import test from "node:test";
import assert from "node:assert/strict";
import { makers, createQuick, stepQuick, pressQuick } from "../lib/quick.js";
import * as party from "../lib/party.js";
import { more, pack } from "../lib/more.js";
import { games } from "../lib/games.js";

let seed = 11;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Independent check of what each card really shows.
const truth = {
  kecil: (c) => c.numbers[0] < c.numbers[1],
  tigasama: (c) => new Set(c.heads).size === 1,
  kurang: (c) => { const [a, b, x] = c.text.match(/\d+/g).map(Number); return a - b === x; },
  kali: (c) => { const [a, b, x] = c.text.match(/\d+/g).map(Number); return a * b === x; },
  ganjil: (c) => +c.text % 2 === 1,
  lima5: (c) => +c.text % 5 === 0,
  hurufsama: (c) => c.text[0] === c.text[2],
  kodok: (c) => c.heads.includes(2),
  konsonan: (c) => !"AIUEO".includes(c.text),
  panahatas: (c) => c.arrows.includes(0),
  tengah: (c) => c.numbers[1] > c.numbers[0] && c.numbers[1] > c.numbers[2],
  angkakembar: (c) => c.numbers[0] === c.numbers[1],
  lampu: (c) => c.light === "hijau",
  kembar: (c) => c.heads[0] === c.heads[1],
  hitung: (c) => { const [a, b, sum] = c.text.match(/\d+/g).map(Number); return a + b === sum; },
  warna: (c) => c.word === c.ink,
  sepuluh: (c) => c.numbers[0] + c.numbers[1] === 10,
  genap: (c) => +c.text % 2 === 0,
  bebek: (c) => c.heads.filter((h) => h === 3).length === 3,
  panah: (c) => new Set(c.arrows).size === 1,
  urut: (c) => c.numbers[0] < c.numbers[1] && c.numbers[1] < c.numbers[2],
  vokal: (c) => "AIUEO".includes(c.text),
  besar: (c) => c.numbers[0] > c.numbers[1],
  kuadrat: (c) => { const m = c.text.match(/(\d+)² = (\d+)/); return +m[2] === m[1] * m[1]; },
  setengah: (c) => { const m = c.text.match(/Setengah (\d+) = (\d+)/); return +m[2] === m[1] / 2; },
  kelipatan3: (c) => Number(c.text) % 3 === 0,
  cermin: (c) => c.text === [...c.text].reverse().join(""),
  lebih50: (c) => Number(c.text) > 50,
  dobel: (c) => c.numbers[1] === 2 * c.numbers[0],
  jumlahkembar: (c) => { const [a, b, x, d] = c.text.match(/\d+/g).map(Number); return a + b === x + d; },
  abjad: (c) => { const l = c.text.split(" "); return l.join("") === [...l].sort().join(""); },
  selisih1: (c) => Math.abs(c.numbers[0] - c.numbers[1]) === 1,
  prima: (c) => { const n = Number(c.text); for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return n > 1; },
  titik: (c) => c.dots === Number(c.text),
  bentuk: (c) => c.shapes[0] === c.shapes[1],
  banyak: (c) => c.groups[0] > c.groups[1],
};

test("every reflex game has a card maker and a check", () => {
  for (const g of games.filter((g) => g.kind === "quick")) assert.ok(makers[g.id] && truth[g.id], g.id);
});

for (const id of Object.keys(makers)) {
  test(`${id}: cards match their answer`, () => {
    for (let n = 0; n < 2000; n++) {
      const yes = n % 2 === 0, card = makers[id](yes, random);
      assert.equal(truth[id](card), yes, JSON.stringify(card));
      for (const v of card.numbers || []) assert.ok(v > 0);
      if (card.arrows) assert.ok(card.arrows.every((a) => a >= 0 && a < 4));
    }
  });
}

test("reflex: wrong press knocks out, right press wins, bots finish rounds", () => {
  const s = createQuick("genap", 2, () => 0.9);
  assert.equal(s.card.yes, false);
  pressQuick(s, 0);
  assert.equal(s.out[0], true);
  pressQuick(s, 1);
  assert.equal(s.winner, null);
  for (let n = 0; n < 60; n++) {
    const q = createQuick("lampu", 4, random);
    for (let i = 0; i < 20000 && q.winner === undefined; i++) stepQuick(q, 1 / 60, () => true);
    assert.notEqual(q.winner, undefined);
  }
});

test("ladder, greedy dice and memory always finish", () => {
  for (let n = 0; n < 100; n++) {
    const count = 2 + (n % 3);
    let a = party.createLadder(count), b = party.createPig(count), c = party.createMemory(count, random);
    for (let i = 0; i < 5000 && a.winner === undefined; i++) a = party.rollLadder(a, random);
    for (let i = 0; i < 5000 && b.winner === undefined; i++) b = party.pigBotRolls(b) || !b.pot ? party.rollPig(b, random) : party.bankPig(b);
    for (let i = 0; i < 5000 && c.winner === undefined; i++) c = c.open.length === 2 ? party.settle(c) : party.flip(c, party.memoryBot(c, random));
    assert.ok(a.winner >= 0 && b.winner >= 0 && c.winner !== undefined);
    assert.equal(c.score.reduce((x, y) => x + y), 8);
  }
});

test("ladder jumps never chain", () => {
  for (const to of Object.values(party.JUMPS)) assert.ok(!(to in party.JUMPS) && to !== party.GOAL);
});

const blank = (g) => g.init().cells.map(() => null);

test("obstruction blocks the neighbours", () => {
  const next = more.rebut.play(more.rebut.init(), 0);
  assert.deepEqual([next.cells[1], next.cells[6], next.cells[7], next.cells[2]], ["x", "x", "x", null]);
});

test("pente captures a trapped pair", () => {
  const cells = blank(more.jepit);
  cells[1] = cells[2] = 1; cells[3] = 0;
  const next = more.jepit.play({ cells, turn: 0, caught: [0, 0] }, 0);
  assert.deepEqual([next.cells[1], next.cells[2], next.caught[0]], [null, null, 1]);
});

test("konane jumps twice in a line", () => {
  const cells = blank(more.konane);
  cells[0] = 0; cells[1] = cells[3] = 1;
  const s = { cells, turn: 0 };
  assert.ok(more.konane.moves(s).includes(pack(0, 4)));
  const next = more.konane.play(s, pack(0, 4));
  assert.deepEqual([next.cells[1], next.cells[3], next.cells[4]], [null, null, 0]);
});

test("isolation: step then break, same player", () => {
  const g = more.kurung, moved = g.play(g.init(), pack(22, 17));
  assert.deepEqual([moved.turn, moved.breaking], [0, true]);
  const broken = g.play(moved, 12);
  assert.deepEqual([broken.turn, broken.cells[12]], [1, "x"]);
});

test("notakto: whoever completes the line loses", () => {
  const cells = blank(more.silang);
  cells[0] = cells[1] = "X";
  assert.equal(more.silang.result(more.silang.play({ cells, turn: 0 }, 2)), 1);
});
