// Rules for the second wave of grid games. A state is {cells, turn}; players are 0 and 1.
// Placement moves are a cell index. Piece moves are (from + 1) * 1000 + to.
export const pack = (from, to) => (from + 1) * 1000 + to;
export const unpack = (move) => (move < 1000 ? { from: -1, to: move } : { from: Math.floor(move / 1000) - 1, to: move % 1000 });

const AXES = [[0, 1], [1, 0], [1, 1], [1, -1]];
const AROUND = [...AXES, ...AXES.map(([r, c]) => [-r, -c])];
const inside = (r, c, w, h) => r >= 0 && r < h && c >= 0 && c < w;
const free = (cells) => cells.flatMap((v, i) => (v === null ? [i] : []));
const count = (cells, who) => cells.filter((v) => v === who).length;
const most = (a, b) => (a > b ? 0 : b > a ? 1 : "seri");

function windows(w, h, need) {
  const out = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) for (const [dr, dc] of AXES) {
    if (!inside(r + dr * (need - 1), c + dc * (need - 1), w, h)) continue;
    out.push(Array.from({ length: need }, (_, n) => (r + dr * n) * w + c + dc * n));
  }
  return out;
}

function inRow(w, h, need, { misere = false, depth, mistake }) {
  const lines = windows(w, h, need);
  const winner = (cells) => {
    const hit = lines.find((l) => cells[l[0]] !== null && l.every((i) => cells[i] === cells[l[0]]));
    return hit ? cells[hit[0]] : null;
  };
  return {
    w, h, depth, mistake,
    init: () => ({ cells: Array(w * h).fill(null), turn: 0 }),
    moves(s) {
      const all = free(s.cells);
      if (w < 9) return all;
      // On the big board only cells next to a stone are worth looking at.
      if (all.length === w * h) return [Math.floor((w * h) / 2)];
      return all.filter((i) => AROUND.some(([dr, dc]) => {
        const r = Math.floor(i / w) + dr, c = (i % w) + dc;
        return inside(r, c, w, h) && s.cells[r * w + c] !== null;
      }));
    },
    legal: (s) => free(s.cells),
    play(s, i) {
      const cells = s.cells.slice();
      cells[i] = s.turn;
      return { cells, turn: 1 - s.turn };
    },
    result(s) {
      const who = winner(s.cells);
      if (who !== null) return misere ? 1 - who : who;
      return s.cells.every((v) => v !== null) ? "seri" : null;
    },
    score(s, me) {
      if (misere) return 0;
      let total = 0;
      for (const line of lines) {
        let mine = 0, theirs = 0;
        for (const i of line) { if (s.cells[i] === me) mine++; else if (s.cells[i] !== null) theirs++; }
        // The side to move can use its stones first, so they count for more.
        if (!theirs && mine) total += 6 ** mine * (s.turn === me ? 3 : 1);
        if (!mine && theirs) total -= 6 ** theirs * (s.turn === me ? 1 : 3);
      }
      return total;
    },
  };
}

// Hex: player 0 joins left to right, player 1 joins top to bottom.
const HEX = 7;
const HEXN = [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0]];
export function hexCost(cells, who) {
  const cost = Array(HEX * HEX).fill(Infinity), queue = [];
  const step = (i) => (cells[i] === who ? 0 : cells[i] === null ? 1 : Infinity);
  for (let n = 0; n < HEX; n++) {
    const i = who === 0 ? n * HEX : n;
    cost[i] = step(i);
    if (cost[i] < Infinity) queue.push(i);
  }
  let best = Infinity;
  while (queue.length) {
    const i = queue.shift(), r = Math.floor(i / HEX), c = i % HEX;
    if ((who === 0 ? c : r) === HEX - 1) best = Math.min(best, cost[i]);
    for (const [dr, dc] of HEXN) {
      const y = r + dr, x = c + dc, j = y * HEX + x;
      if (!inside(y, x, HEX, HEX)) continue;
      const next = cost[i] + step(j);
      if (next < cost[j]) { cost[j] = next; queue.push(j); }
    }
  }
  return best;
}
const hex = {
  w: HEX, h: HEX, depth: 2, mistake: 0.05,
  init: () => ({ cells: Array(HEX * HEX).fill(null), turn: 0 }),
  moves: (s) => free(s.cells),
  play(s, i) {
    const cells = s.cells.slice();
    cells[i] = s.turn;
    return { cells, turn: 1 - s.turn };
  },
  result: (s) => (hexCost(s.cells, 0) === 0 ? 0 : hexCost(s.cells, 1) === 0 ? 1 : null),
  score: (s, me) => (Math.min(hexCost(s.cells, 1 - me), 50) - Math.min(hexCost(s.cells, me), 50)) * 10,
};

// Dots and boxes on a 7 x 7 layout: dots, edges to tap, and 9 boxes.
const isEdge = (i) => (Math.floor(i / 7) + (i % 7)) % 2 === 1;
const BOXES = [8, 10, 12, 22, 24, 26, 36, 38, 40];
const sides = (b) => [b - 7, b - 1, b + 1, b + 7];
const kotak = {
  w: 7, h: 7, depth: 3, mistake: 0.08,
  init: () => ({ cells: Array(49).fill(null), turn: 0 }),
  moves: (s) => s.cells.flatMap((v, i) => (isEdge(i) && v === null ? [i] : [])),
  play(s, i) {
    const cells = s.cells.slice();
    cells[i] = s.turn;
    let closed = false;
    for (const b of BOXES) {
      if (cells[b] === null && sides(b).every((e) => cells[e] !== null)) { cells[b] = s.turn; closed = true; }
    }
    // Closing a box earns another turn.
    return { cells, turn: closed ? s.turn : 1 - s.turn };
  },
  owned: (s, who) => BOXES.filter((b) => s.cells[b] === who).length,
  result(s) { return kotak.moves(s).length ? null : most(kotak.owned(s, 0), kotak.owned(s, 1)); },
  score(s, me) {
    const ready = BOXES.filter((b) => s.cells[b] === null && sides(b).filter((e) => s.cells[e] !== null).length === 3).length;
    return (kotak.owned(s, me) - kotak.owned(s, 1 - me)) * 10 + ready * (s.turn === me ? 8 : -8);
  },
};

// Exact solver for the two small "take the last one and lose" games.
function solver(rules) {
  const memo = new Map();
  const wins = (s) => {
    const key = s.cells.join();
    if (!memo.has(key)) {
      memo.set(key, rules.result(s) !== null
        ? rules.result(s) === s.turn
        : rules.moves(s).some((m) => !wins(rules.play(s, m))));
    }
    return memo.get(key);
  };
  return (s, random, mistake = rules.mistake) => {
    const moves = rules.moves(s);
    const good = moves.filter((m) => !wins(rules.play(s, m)));
    const pool = good.length && random() >= mistake ? good : moves;
    return pool[Math.floor(random() * pool.length)];
  };
}
function takeAway(w, h, start, eats, normal = false) {
  const rules = {
    w, h, depth: 1, mistake: 0.3,
    init: () => ({ cells: Array.from({ length: w * h }, (_, i) => (start(Math.floor(i / w), i % w) ? "ada" : null)), turn: 0 }),
    moves: (s) => s.cells.flatMap((v, i) => (v === "ada" ? [i] : [])),
    play: (s, move) => ({
      cells: s.cells.map((v, i) => (v === "ada" && eats(Math.floor(move / w), move % w, Math.floor(i / w), i % w) ? null : v)),
      turn: 1 - s.turn,
    }),
    // After the last piece is taken, the turn has already passed to the other player.
    result: (s) => (s.cells.includes("ada") ? null : normal ? 1 - s.turn : s.turn),
  };
  rules.bot = solver(rules);
  return rules;
}
// Matchsticks in rows of 1, 3, 5, 7: tap a stick to take it and every stick to its right.
const korek = takeAway(7, 4, (r, c) => c < r * 2 + 1, (r, c, y, x) => y === r && x >= c);
// Stones in rows of 3, 4 and 5: take any number from one row, and whoever takes the last stone wins.
const tumpuk = takeAway(5, 3, (r, c) => c < r + 3, (r, c, y, x) => y === r && x >= c, true);
// Chocolate: tap a square to eat it and everything below and to the right.
const cokelat = takeAway(6, 4, () => true, (r, c, y, x) => y >= r && x >= c);

// Domineering: player 0 lays flat dominoes, player 1 upright ones. No room means you lose.
const DOM = 6;
const domCells = (move, turn) => [move, move + (turn === 0 ? 1 : DOM)];
const domMoves = (cells, turn) => cells.flatMap((v, i) => {
  if (v !== null || (turn === 0 ? i % DOM === DOM - 1 : i >= DOM * (DOM - 1))) return [];
  return cells[domCells(i, turn)[1]] === null ? [i] : [];
});
const domino = {
  w: DOM, h: DOM, depth: 3, mistake: 0.06,
  init: () => ({ cells: Array(DOM * DOM).fill(null), turn: 0, laid: [] }),
  moves: (s) => domMoves(s.cells, s.turn),
  cellsOf: (move, s) => domCells(move, s.turn),
  play(s, i) {
    const cells = s.cells.slice();
    for (const j of domCells(i, s.turn)) cells[j] = s.turn;
    return { cells, turn: 1 - s.turn, laid: [...(s.laid || []), { at: i, who: s.turn }] };
  },
  result: (s) => (domMoves(s.cells, s.turn).length ? null : 1 - s.turn),
  score: (s, me) => domMoves(s.cells, me).length - domMoves(s.cells, 1 - me).length,
};

// Checkers: forced captures, multiple jumps, kings step one square in any diagonal.
// Cell values: 0 and 1 are men, 2 and 3 are the kings of players 0 and 1.
const owner = (v) => (v === null ? null : v % 2);
function damSteps(cells, i, jump) {
  const v = cells[i], r = Math.floor(i / 8), c = i % 8;
  const forward = v % 2 === 0 ? [-1] : [1];
  const out = [];
  for (const dr of v > 1 ? [-1, 1] : forward) for (const dc of [-1, 1]) {
    const y = r + dr * (jump ? 2 : 1), x = c + dc * (jump ? 2 : 1);
    if (!inside(y, x, 8, 8) || cells[y * 8 + x] !== null) continue;
    if (jump) {
      const mid = owner(cells[(r + dr) * 8 + c + dc]);
      if (mid === null || mid === v % 2) continue;
    }
    out.push(pack(i, y * 8 + x));
  }
  return out;
}
function damMoves(s) {
  const mine = s.cells.flatMap((v, i) => (owner(v) === s.turn ? [i] : []));
  if (s.chain !== undefined && s.chain !== null) return damSteps(s.cells, s.chain, true);
  const jumps = mine.flatMap((i) => damSteps(s.cells, i, true));
  return jumps.length ? jumps : mine.flatMap((i) => damSteps(s.cells, i, false));
}
const dam = {
  w: 8, h: 8, depth: 5, mistake: 0.05, select: true,
  init: () => ({
    cells: Array.from({ length: 64 }, (_, i) => {
      const r = Math.floor(i / 8), dark = (r + (i % 8)) % 2 === 1;
      return dark && r < 3 ? 1 : dark && r > 4 ? 0 : null;
    }),
    turn: 0, quiet: 0, chain: null,
  }),
  moves: damMoves,
  owner: (v) => owner(v),
  play(s, move) {
    const { from, to } = unpack(move), cells = s.cells.slice();
    const piece = cells[from], jumped = Math.abs(Math.floor(to / 8) - Math.floor(from / 8)) === 2;
    cells[from] = null;
    const crowned = piece < 2 && Math.floor(to / 8) === (piece === 0 ? 0 : 7);
    cells[to] = crowned ? piece + 2 : piece;
    if (jumped) cells[(from + to) / 2] = null;
    const again = jumped && !crowned && damSteps(cells, to, true).length > 0;
    return { cells, turn: again ? s.turn : 1 - s.turn, chain: again ? to : null, quiet: jumped || piece < 2 ? 0 : s.quiet + 1 };
  },
  result(s) {
    if (s.quiet >= 60) return "seri";
    return damMoves(s).length ? null : 1 - s.turn;
  },
  score: (s, me) => s.cells.reduce((t, v, i) => {
    if (v === null) return t;
    const advance = v === 0 ? 7 - Math.floor(i / 8) : v === 1 ? Math.floor(i / 8) : 0;
    const worth = v > 1 ? 180 : 100 + advance * 4;
    return t + (v % 2 === me ? worth : -worth);
  }, 0),
};

// Infection (Ataxx): step to clone, leap two squares to jump; neighbours change colour.
const INF = 7;
const near = (i, j) => Math.max(Math.abs(Math.floor(i / INF) - Math.floor(j / INF)), Math.abs((i % INF) - (j % INF)));
function infMoves(cells, turn) {
  const out = [], mine = cells.flatMap((v, i) => (v === turn ? [i] : []));
  for (const to of free(cells)) {
    let cloned = false;
    for (const from of mine) {
      const d = near(from, to);
      // Every clone onto one square gives the same board, so one is enough.
      if (d === 1 && !cloned) { out.push(pack(from, to)); cloned = true; }
      else if (d === 2) out.push(pack(from, to));
    }
  }
  return out;
}
const infeksi = {
  w: INF, h: INF, depth: 2, mistake: 0.05, select: true,
  init() {
    const cells = Array(INF * INF).fill(null);
    cells[0] = cells[48] = 0; cells[6] = cells[42] = 1;
    return { cells, turn: 0, plies: 0 };
  },
  moves: (s) => infMoves(s.cells, s.turn),
  // Humans may clone from any neighbouring piece, not only the one the bot picks.
  legal: (s) => s.cells.flatMap((v, from) => (v !== s.turn ? [] : free(s.cells).filter((to) => near(from, to) <= 2).map((to) => pack(from, to)))),
  play(s, move) {
    const { from, to } = unpack(move), cells = s.cells.slice();
    if (near(from, to) === 2) cells[from] = null;
    cells[to] = s.turn;
    cells.forEach((v, i) => { if (v === 1 - s.turn && near(i, to) === 1) cells[i] = s.turn; });
    const turn = infMoves(cells, 1 - s.turn).length ? 1 - s.turn : s.turn;
    return { cells, turn, plies: s.plies + 1 };
  },
  result(s) {
    const a = count(s.cells, 0), b = count(s.cells, 1);
    if (!a) return 1;
    if (!b) return 0;
    return s.plies >= 150 || !infMoves(s.cells, s.turn).length ? most(a, b) : null;
  },
  score: (s, me) => (count(s.cells, me) - count(s.cells, 1 - me)) * 10,
};

// Breakthrough: move one step forward; capture only diagonally; reach the far side.
const BT = 6;
function btMoves(cells, turn) {
  const dr = turn === 0 ? -1 : 1;
  return cells.flatMap((v, i) => {
    if (v !== turn) return [];
    const r = Math.floor(i / BT) + dr, c = i % BT;
    return [-1, 0, 1].flatMap((dc) => {
      if (!inside(r, c + dc, BT, BT)) return [];
      const to = r * BT + c + dc;
      return cells[to] === null || (dc !== 0 && cells[to] !== turn) ? [pack(i, to)] : [];
    });
  });
}
const terobos = {
  w: BT, h: BT, depth: 4, mistake: 0.05, select: true,
  init: () => ({ cells: Array.from({ length: BT * BT }, (_, i) => (i < BT * 2 ? 1 : i >= BT * (BT - 2) ? 0 : null)), turn: 0 }),
  moves: (s) => btMoves(s.cells, s.turn),
  play(s, move) {
    const { from, to } = unpack(move), cells = s.cells.slice();
    cells[to] = cells[from]; cells[from] = null;
    return { cells, turn: 1 - s.turn };
  },
  result(s) {
    if (s.cells.slice(0, BT).includes(0)) return 0;
    if (s.cells.slice(-BT).includes(1)) return 1;
    return btMoves(s.cells, s.turn).length ? null : 1 - s.turn;
  },
  score: (s, me) => s.cells.reduce((t, v, i) => {
    if (v === null) return t;
    const advance = v === 0 ? BT - 1 - Math.floor(i / BT) : Math.floor(i / BT);
    return t + (v === me ? 1 : -1) * (10 + advance * advance);
  }, 0),
};

// Three stones: place three each, then slide along the board lines to make a row.
const LINES3 = windows(3, 3, 3);
const linked = (a, b) => {
  const dr = Math.abs(Math.floor(a / 3) - Math.floor(b / 3)), dc = Math.abs((a % 3) - (b % 3));
  return dr + dc === 1 || (dr === 1 && dc === 1 && (a === 4 || b === 4));
};
function stoneMoves(s) {
  if (count(s.cells, s.turn) < 3) return free(s.cells);
  return s.cells.flatMap((v, from) => (v !== s.turn ? [] : free(s.cells).filter((to) => linked(from, to)).map((to) => pack(from, to))));
}
const tigabatu = {
  w: 3, h: 3, depth: 6, mistake: 0.15, select: true,
  init: () => ({ cells: Array(9).fill(null), turn: 0, plies: 0 }),
  moves: stoneMoves,
  play(s, move) {
    const { from, to } = unpack(move), cells = s.cells.slice();
    if (from >= 0) cells[from] = null;
    cells[to] = s.turn;
    return { cells, turn: 1 - s.turn, plies: s.plies + 1 };
  },
  result(s) {
    const hit = LINES3.find((l) => s.cells[l[0]] !== null && l.every((i) => s.cells[i] === s.cells[l[0]]));
    if (hit) return s.cells[hit[0]];
    if (s.plies >= 40) return "seri";
    return stoneMoves(s).length ? null : 1 - s.turn;
  },
  score: () => 0,
};

// Congklak: holes 0-6 and store 7 belong to player 0, holes 8-14 and store 15 to player 1.
const store = (who) => who * 8 + 7;
const holes = (who) => Array.from({ length: 7 }, (_, i) => who * 8 + i);
const congklakMoves = (cells, who) => holes(who).filter((i) => cells[i] > 0);
const congklak = {
  w: 2, h: 8, depth: 5, mistake: 0.08,
  init: () => ({ cells: Array.from({ length: 16 }, (_, i) => (i % 8 === 7 ? 0 : 7)), turn: 0 }),
  moves: (s) => congklakMoves(s.cells, s.turn),
  play(s, move) {
    const cells = s.cells.slice(), me = s.turn;
    let at = move, hand = cells[move], again = false;
    cells[move] = 0;
    // The cap only guards against an endless relay.
    for (let n = 0; hand > 0 && n < 600; n++) {
      at = (at + 1) % 16;
      if (at === store(1 - me)) continue;
      cells[at]++; hand--;
      if (hand > 0) continue;
      if (at === store(me)) again = true;
      else if (cells[at] > 1) { hand = cells[at]; cells[at] = 0; }
      else if (holes(me).includes(at) && cells[14 - at] > 0) {
        // Landing in your own empty hole captures the hole across the board.
        cells[store(me)] += cells[14 - at] + 1;
        cells[14 - at] = 0; cells[at] = 0;
      }
    }
    let turn = again ? me : 1 - me;
    if (!congklakMoves(cells, turn).length) turn = 1 - turn;
    return { cells, turn };
  },
  result(s) {
    if (congklakMoves(s.cells, 0).length || congklakMoves(s.cells, 1).length) return null;
    return most(s.cells[7], s.cells[15]);
  },
  score: (s, me) => (s.cells[store(me)] - s.cells[store(1 - me)]) * 10,
};

// Obstruction: a mark also blocks every neighbouring square. No square left means you lose.
const rebut = {
  w: 6, h: 6, depth: 3, mistake: 0.08,
  init: () => ({ cells: Array(36).fill(null), turn: 0 }),
  moves: (s) => free(s.cells),
  play(s, i) {
    const cells = s.cells.slice(), r = Math.floor(i / 6), c = i % 6;
    cells[i] = s.turn;
    for (const [dr, dc] of AROUND) if (inside(r + dr, c + dc, 6, 6) && cells[(r + dr) * 6 + c + dc] === null) cells[(r + dr) * 6 + c + dc] = "x";
    return { cells, turn: 1 - s.turn };
  },
  result: (s) => (s.cells.includes(null) ? null : 1 - s.turn),
  score: (s, me) => (free(s.cells).length % 2 === (s.turn === me ? 1 : 0) ? 3 : -3),
};

const SIDE = [[-1, 0], [1, 0], [0, -1], [0, 1]];

// Clobber: pieces capture an orthogonal neighbour. The last player able to move wins.
function clobberMoves(cells, turn) {
  return cells.flatMap((v, i) => (v !== turn ? [] : SIDE.flatMap(([dr, dc]) => {
    const r = Math.floor(i / 5) + dr, c = (i % 5) + dc;
    return inside(r, c, 5, 6) && cells[r * 5 + c] === 1 - turn ? [pack(i, r * 5 + c)] : [];
  })));
}
const tabrak = {
  w: 5, h: 6, depth: 3, mistake: 0.08, select: true,
  init: () => ({ cells: Array.from({ length: 30 }, (_, i) => (Math.floor(i / 5) + (i % 5)) % 2), turn: 0 }),
  moves: (s) => clobberMoves(s.cells, s.turn),
  play(s, move) {
    const { from, to } = unpack(move), cells = s.cells.slice();
    cells[to] = cells[from]; cells[from] = null;
    return { cells, turn: 1 - s.turn };
  },
  result: (s) => (clobberMoves(s.cells, s.turn).length ? null : 1 - s.turn),
  score: (s, me) => clobberMoves(s.cells, me).length - clobberMoves(s.cells, 1 - me).length,
};

// Isolation: step one square, then break any empty square. Stuck means you lose.
const steps = (cells, i) => AROUND.flatMap(([dr, dc]) => {
  const r = Math.floor(i / 5) + dr, c = (i % 5) + dc;
  return inside(r, c, 5, 5) && cells[r * 5 + c] === null ? [r * 5 + c] : [];
});
const kurungMoves = (s) => {
  if (s.breaking) return free(s.cells);
  const from = s.cells.indexOf(s.turn);
  return steps(s.cells, from).map((to) => pack(from, to));
};
const kurung = {
  w: 5, h: 5, depth: 3, mistake: 0.05, select: true,
  init() {
    const cells = Array(25).fill(null);
    cells[22] = 0; cells[2] = 1;
    return { cells, turn: 0, breaking: false };
  },
  moves: kurungMoves,
  play(s, move) {
    const { from, to } = unpack(move), cells = s.cells.slice();
    if (from < 0) { cells[to] = "x"; return { cells, turn: 1 - s.turn, breaking: false }; }
    cells[to] = s.turn; cells[from] = null;
    return { cells, turn: s.turn, breaking: true };
  },
  result: (s) => (!s.breaking && !steps(s.cells, s.cells.indexOf(s.turn)).length ? 1 - s.turn : null),
  score: (s, me) => (steps(s.cells, s.cells.indexOf(me)).length - steps(s.cells, s.cells.indexOf(1 - me)).length) * 10,
};

// Five in a row, or capture five pairs by trapping two enemy stones between yours.
const five = inRow(9, 9, 5, { depth: 2, mistake: 0.03 });
const jepit = {
  ...five,
  init: () => ({ cells: Array(81).fill(null), turn: 0, caught: [0, 0] }),
  play(s, i) {
    const cells = s.cells.slice(), caught = s.caught.slice(), r = Math.floor(i / 9), c = i % 9;
    cells[i] = s.turn;
    for (const [dr, dc] of AROUND) {
      if (!inside(r + dr * 3, c + dc * 3, 9, 9)) continue;
      const [a, b, end] = [1, 2, 3].map((n) => (r + dr * n) * 9 + c + dc * n);
      if (cells[a] === 1 - s.turn && cells[b] === 1 - s.turn && cells[end] === s.turn) {
        cells[a] = cells[b] = null;
        caught[s.turn]++;
      }
    }
    return { cells, turn: 1 - s.turn, caught };
  },
  result: (s) => (s.caught[0] >= 5 ? 0 : s.caught[1] >= 5 ? 1 : five.result(s)),
  score: (s, me) => five.score(s, me) + (s.caught[me] - s.caught[1 - me]) * 500,
};

// Konane (Hawaiian checkers): only jumps, possibly several in one straight line.
function konaneMoves(cells, turn) {
  return cells.flatMap((v, i) => (v !== turn ? [] : SIDE.flatMap(([dr, dc]) => {
    const out = [];
    let r = Math.floor(i / 6), c = i % 6;
    while (inside(r + dr * 2, c + dc * 2, 6, 6) && cells[(r + dr) * 6 + c + dc] === 1 - turn && cells[(r + dr * 2) * 6 + c + dc * 2] === null) {
      r += dr * 2; c += dc * 2;
      out.push(pack(i, r * 6 + c));
    }
    return out;
  })));
}
const konane = {
  w: 6, h: 6, depth: 4, mistake: 0.08, select: true,
  init() {
    const cells = Array.from({ length: 36 }, (_, i) => (Math.floor(i / 6) + (i % 6)) % 2);
    cells[14] = cells[15] = null;
    return { cells, turn: 0 };
  },
  moves: (s) => konaneMoves(s.cells, s.turn),
  play(s, move) {
    const { from, to } = unpack(move), cells = s.cells.slice();
    const step = (Math.abs(to - from) < 6 ? 1 : 6) * Math.sign(to - from);
    // Every other square along the path held a jumped piece.
    for (let n = 1; n < (to - from) / step; n += 2) cells[from + step * n] = null;
    cells[to] = cells[from]; cells[from] = null;
    return { cells, turn: 1 - s.turn };
  },
  result: (s) => (konaneMoves(s.cells, s.turn).length ? null : 1 - s.turn),
  score: (s, me) => konaneMoves(s.cells, me).length - konaneMoves(s.cells, 1 - me).length,
};

// Notakto on 4 x 4: both players draw X; completing three in a row loses.
const THREES = windows(4, 4, 3);
const silangDone = (cells) => THREES.some((l) => l.every((i) => cells[i] === "X"));
const silang = {
  w: 4, h: 4, depth: 5, mistake: 0.08,
  init: () => ({ cells: Array(16).fill(null), turn: 0 }),
  moves: (s) => free(s.cells),
  play(s, i) {
    const cells = s.cells.slice();
    cells[i] = "X";
    return { cells, turn: 1 - s.turn };
  },
  result: (s) => (silangDone(s.cells) ? s.turn : null),
  score: () => 0,
};

export const more = {
  gomoku: inRow(9, 9, 5, { depth: 2, mistake: 0.03 }),
  terbalik: inRow(3, 3, 3, { misere: true, depth: 9, mistake: 0.25 }),
  lima: inRow(5, 5, 4, { depth: 3, mistake: 0.06 }),
  tumpuk, enam: inRow(6, 6, 4, { depth: 3, mistake: 0.06 }), terbalik5: inRow(5, 5, 3, { misere: true, depth: 4, mistake: 0.2 }),
  gomoku7: inRow(7, 7, 5, { depth: 2, mistake: 0.04 }),
  hex, rebut, tabrak, kurung, jepit, konane, silang, kotak, korek, cokelat, domino, dam, infeksi, terobos, tigabatu, congklak,
};
