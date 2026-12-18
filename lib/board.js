// Pure rules and bots for the grid games. A state is {cells, turn}; players are 0 and 1.
import { more } from "./more.js";
import { byLevel } from "./level.js";
const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1], [0, -1], [-1, 0], [-1, -1], [-1, 1]];

function lineWinner(cells, w, h, need) {
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    const who = cells[r * w + c];
    if (who === null) continue;
    for (const [dr, dc] of DIRS.slice(0, 4)) {
      let n = 1;
      while (n < need) {
        const y = r + dr * n, x = c + dc * n;
        if (y < 0 || y >= h || x < 0 || x >= w || cells[y * w + x] !== who) break;
        n++;
      }
      if (n === need) return who;
    }
  }
  return null;
}

function place(state, index) {
  const cells = state.cells.slice();
  cells[index] = state.turn;
  return { cells, turn: 1 - state.turn };
}

function lineResult(state, w, h, need) {
  const win = lineWinner(state.cells, w, h, need);
  if (win !== null) return win;
  return state.cells.every((c) => c !== null) ? "seri" : null;
}

const tictactoe = {
  w: 3, h: 3, depth: 9, mistake: 0.3,
  init: () => ({ cells: Array(9).fill(null), turn: 0 }),
  moves: (s) => s.cells.flatMap((c, i) => (c === null ? [i] : [])),
  play: place,
  result: (s) => lineResult(s, 3, 3, 3),
  score: () => 0,
};

const empat = {
  w: 7, h: 6, depth: 5, mistake: 0.08,
  init: () => ({ cells: Array(42).fill(null), turn: 0 }),
  // A move is the lowest free cell of a column; middle columns are searched first.
  moves: (s) => [3, 2, 4, 1, 5, 0, 6].flatMap((c) => {
    for (let r = 5; r >= 0; r--) if (s.cells[r * 7 + c] === null) return [r * 7 + c];
    return [];
  }),
  play: place,
  result: (s) => lineResult(s, 7, 6, 4),
  score(s, me) {
    let total = 0;
    for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) for (const [dr, dc] of DIRS.slice(0, 4)) {
      if (r + dr * 3 < 0 || r + dr * 3 >= 6 || c + dc * 3 < 0 || c + dc * 3 >= 7) continue;
      let mine = 0, theirs = 0;
      for (let n = 0; n < 4; n++) {
        const v = s.cells[(r + dr * n) * 7 + c + dc * n];
        if (v === me) mine++; else if (v !== null) theirs++;
      }
      if (!theirs) total += [0, 1, 5, 30, 0][mine];
      if (!mine) total -= [0, 1, 5, 40, 0][theirs];
    }
    return total;
  },
};

function flips(cells, i, who) {
  if (cells[i] !== null) return [];
  const out = [], r = Math.floor(i / 8), c = i % 8;
  for (const [dr, dc] of DIRS) {
    const run = [];
    let y = r + dr, x = c + dc;
    while (y >= 0 && y < 8 && x >= 0 && x < 8 && cells[y * 8 + x] === 1 - who) {
      run.push(y * 8 + x); y += dr; x += dc;
    }
    if (run.length && y >= 0 && y < 8 && x >= 0 && x < 8 && cells[y * 8 + x] === who) out.push(...run);
  }
  return out;
}

const WEIGHT = [
  100, -20, 10, 5, 5, 10, -20, 100, -20, -50, -2, -2, -2, -2, -50, -20,
  10, -2, 1, 1, 1, 1, -2, 10, 5, -2, 1, 0, 0, 1, -2, 5,
  5, -2, 1, 0, 0, 1, -2, 5, 10, -2, 1, 1, 1, 1, -2, 10,
  -20, -50, -2, -2, -2, -2, -50, -20, 100, -20, 10, 5, 5, 10, -20, 100,
];

const othelloMoves = (cells, who) => cells.flatMap((_, i) => (flips(cells, i, who).length ? [i] : []));

const othello = {
  w: 8, h: 8, depth: 3, mistake: 0.05,
  init() {
    const cells = Array(64).fill(null);
    cells[27] = cells[36] = 1; cells[28] = cells[35] = 0;
    return { cells, turn: 0 };
  },
  moves: (s) => othelloMoves(s.cells, s.turn),
  play(s, i) {
    const cells = s.cells.slice();
    for (const j of flips(s.cells, i, s.turn)) cells[j] = s.turn;
    cells[i] = s.turn;
    // The opponent passes when they have no legal move.
    const turn = othelloMoves(cells, 1 - s.turn).length ? 1 - s.turn : s.turn;
    return { cells, turn };
  },
  result(s) {
    if (othelloMoves(s.cells, 0).length || othelloMoves(s.cells, 1).length) return null;
    const diff = s.cells.filter((v) => v === 0).length - s.cells.filter((v) => v === 1).length;
    return diff > 0 ? 0 : diff < 0 ? 1 : "seri";
  },
  score: (s, me) => s.cells.reduce((t, v, i) => (v === null ? t : t + (v === me ? WEIGHT[i] : -WEIGHT[i])), 0),
};

export const boards = { tictactoe, empat, othello, ...more };

function search(rules, state, me, depth, alpha, beta) {
  const end = rules.result(state);
  if (end !== null) return end === "seri" ? 0 : end === me ? 10000 + depth : -10000 - depth;
  if (depth === 0) return rules.score(state, me);
  const maxing = state.turn === me;
  let best = maxing ? -Infinity : Infinity;
  for (const move of rules.moves(state)) {
    const value = search(rules, rules.play(state, move), me, depth - 1, alpha, beta);
    if (maxing) { best = Math.max(best, value); alpha = Math.max(alpha, value); }
    else { best = Math.min(best, value); beta = Math.min(beta, value); }
    if (beta <= alpha) break;
  }
  return best;
}

export function botMove(rules, state, random = Math.random) {
  const mistake = byLevel(Math.max(rules.mistake, 0.4), rules.mistake, rules.mistake * 0.2);
  if (rules.bot) return rules.bot(state, random, mistake);
  const moves = rules.moves(state);
  if (random() < mistake) return moves[Math.floor(random() * moves.length)];
  let best = -Infinity, picks = [];
  for (const move of moves) {
    const value = search(rules, rules.play(state, move), state.turn, byLevel(Math.min(rules.depth, 2), rules.depth, rules.depth) - 1, -Infinity, Infinity);
    if (value > best) { best = value; picks = [move]; }
    else if (value === best) picks.push(move);
  }
  return picks[Math.floor(random() * picks.length)];
}
