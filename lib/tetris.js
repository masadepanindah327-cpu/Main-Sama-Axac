// Block-stacking race for two boards. Clearing two or more lines sends garbage rows to the other board.
import { byLevel } from "./level.js";

export const W = 10, H = 20, LIMIT = 150;
const SHAPES = {
  I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]],
};
export const KINDS = Object.keys(SHAPES);
const SIDE = { I: 4, O: 4 };

const rotate = (cells, n) => cells.map(([x, y]) => [n - 1 - y, x]);

function bag(random) {
  const a = [...KINDS];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function spawn(b, random) {
  if (b.queue.length < 3) b.queue.push(...bag(random));
  const kind = b.queue.shift();
  b.piece = { kind, cells: SHAPES[kind].map((c) => [...c]), n: SIDE[kind] || 3, x: Math.floor((W - (SIDE[kind] || 3)) / 2), y: 0 };
  b.fall = 0;
  if (collides(b, b.piece.cells, b.piece.x, b.piece.y)) b.alive = false;
}

export function collides(b, cells, px, py) {
  return cells.some(([cx, cy]) => {
    const x = px + cx, y = py + cy;
    return x < 0 || x >= W || y >= H || (y >= 0 && b.grid[y][x]);
  });
}

export function createTetris(count, random = Math.random) {
  const boards = Array.from({ length: count }, () => ({ grid: Array.from({ length: H }, () => Array(W).fill(0)), queue: [], piece: null, alive: true, lines: 0, score: 0, garbage: 0, fall: 0, skill: byLevel(0.6, 0.85, 1) }));
  const w = { t: 0, boards, winner: undefined, random, events: [] };
  boards.forEach((b) => spawn(b, random));
  return w;
}

export const gravity = (b) => Math.max(0.09, 0.8 - b.lines * 0.025);

export function move(b, dx) { if (b.alive && !collides(b, b.piece.cells, b.piece.x + dx, b.piece.y)) b.piece.x += dx; }
export function turn(b) {
  if (!b.alive) return;
  const cells = rotate(b.piece.cells, b.piece.n);
  for (const kick of [0, -1, 1, -2, 2]) if (!collides(b, cells, b.piece.x + kick, b.piece.y)) { b.piece.cells = cells; b.piece.x += kick; return; }
}

function lock(w, i) {
  const b = w.boards[i];
  for (const [cx, cy] of b.piece.cells) { const y = b.piece.y + cy; if (y >= 0) b.grid[y][b.piece.x + cx] = b.piece.kind; }
  let cleared = 0;
  for (let y = H - 1; y >= 0; y--) if (b.grid[y].every(Boolean)) { b.grid.splice(y, 1); b.grid.unshift(Array(W).fill(0)); cleared++; y++; }
  if (cleared) {
    b.lines += cleared; b.score += [0, 100, 300, 500, 800][cleared];
    w.events.push({ type: "clear", who: i, n: cleared });
    const send = cleared >= 4 ? 4 : cleared - 1;
    const other = w.boards.findIndex((o, j) => j !== i && o.alive);
    if (send > 0 && other >= 0) w.boards[other].garbage += send;
  } else if (b.garbage) {
    const hole = Math.floor(w.random() * W);
    for (let k = 0; k < b.garbage; k++) {
      if (b.grid[0].some(Boolean)) b.alive = false;
      b.grid.shift(); b.grid.push(Array.from({ length: W }, (_, x) => (x === hole ? 0 : "G")));
    }
    b.garbage = 0;
    w.events.push({ type: "garbage", who: i });
  }
  if (b.alive) spawn(b, w.random);
  if (!b.alive) w.events.push({ type: "out", who: i });
}

export function drop(w, i) {
  const b = w.boards[i];
  if (!b.alive) return;
  while (!collides(b, b.piece.cells, b.piece.x, b.piece.y + 1)) b.piece.y++;
  lock(w, i);
}

export function stepTetris(w, dt, actions) {
  if (w.winner !== undefined) return w;
  w.t += dt;
  w.boards.forEach((b, i) => {
    if (!b.alive) return;
    for (const a of actions[i] || []) {
      if (!b.alive) break;
      if (a === "left") move(b, -1); else if (a === "right") move(b, 1); else if (a === "turn") turn(b);
      else if (a === "drop") drop(w, i);
      else if (a === "down") b.fall += gravity(b);
    }
    if (!b.alive) return;
    b.fall += dt;
    while (b.fall >= gravity(b) && b.alive) {
      b.fall -= gravity(b);
      if (!collides(b, b.piece.cells, b.piece.x, b.piece.y + 1)) b.piece.y++;
      else { lock(w, i); break; }
    }
  });
  const alive = w.boards.flatMap((b, i) => (b.alive ? [i] : []));
  if (w.boards.length > 1 && alive.length <= 1) w.winner = alive.length === 1 ? alive[0] : null;
  else if (w.t > LIMIT) {
    const top = Math.max(...w.boards.map((b) => b.score));
    const best = w.boards.flatMap((b, i) => (b.score === top ? [i] : []));
    w.winner = best.length === 1 ? best[0] : null;
  }
  return w;
}

function evaluate(b, cells, x, y) {
  const g = b.grid.map((r) => r.map(Boolean));
  for (const [cx, cy] of cells) if (y + cy >= 0) g[y + cy][x + cx] = true;
  let lines = 0, holes = 0, bump = 0, sum = 0, last = null;
  g.forEach((r) => { if (r.every(Boolean)) lines++; });
  for (let c = 0; c < W; c++) {
    let top = H;
    for (let r = 0; r < H; r++) if (g[r][c]) { top = r; break; }
    const h = H - top; sum += h;
    for (let r = top; r < H; r++) if (!g[r][c]) holes++;
    if (last !== null) bump += Math.abs(h - last);
    last = h;
  }
  return lines * 7 - holes * 6 - bump * 0.9 - sum * 0.45;
}

// The bot tries every rotation and column, keeps the cleanest landing, then walks there a step at a time.
export function planTetris(w, i) {
  const b = w.boards[i];
  let best = null;
  let cells = b.piece.cells;
  for (let rot = 0; rot < 4; rot++) {
    for (let x = -3; x < W; x++) {
      if (collides(b, cells, x, b.piece.y)) continue;
      let y = b.piece.y;
      while (!collides(b, cells, x, y + 1)) y++;
      let s = evaluate(b, cells, x, y) + (w.random() - 0.5) * (1.1 - b.skill) * 10;
      if (!best || s > best.s) best = { s, x, rot };
    }
    cells = rotate(cells, b.piece.n);
  }
  return best;
}

export function tetrisBot(w, i, state) {
  const b = w.boards[i];
  if (!b.alive) return [];
  if (state.piece !== b.piece) { state.piece = b.piece; state.plan = planTetris(w, i); state.rotated = 0; }
  const plan = state.plan;
  if (!plan) return ["drop"];
  if (state.rotated < plan.rot) { state.rotated++; return ["turn"]; }
  if (b.piece.x < plan.x) return ["right"];
  if (b.piece.x > plan.x) return ["left"];
  return ["drop"];
}
