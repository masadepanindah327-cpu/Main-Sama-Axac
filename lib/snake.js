// Snake duel: two snakes share one arena. Hit a wall, yourself or the other snake and you are out.
import { byLevel } from "./level.js";

export const SIZE = 16, LIMIT = 90;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export function createSnake(count, random = Math.random) {
  const starts = [[3, 3, "right"], [12, 12, "left"], [12, 3, "down"], [3, 12, "up"]];
  const snakes = Array.from({ length: count }, (_, i) => {
    const [x, y, d] = starts[i], [dx, dy] = DIRS[d];
    return { body: [[x, y], [x - dx, y - dy], [x - dx * 2, y - dy * 2]], dir: [dx, dy], next: [dx, dy], alive: true, ate: 0, skill: byLevel(0.5, 0.85, 1) };
  });
  const w = { t: 0, acc: 0, snakes, food: [], winner: undefined, random, events: [] };
  while (w.food.length < 2) placeFood(w);
  return w;
}

function placeFood(w) {
  for (let tries = 0; tries < 200; tries++) {
    const p = [Math.floor(w.random() * SIZE), Math.floor(w.random() * SIZE)];
    if (!w.snakes.some((s) => s.body.some(([x, y]) => x === p[0] && y === p[1])) && !w.food.some(([x, y]) => x === p[0] && y === p[1])) { w.food.push(p); return; }
  }
}

// An input vector picks the dominant axis. A snake cannot reverse into itself.
export function steer(s, v) {
  if (!v || (!v.x && !v.y)) return;
  const d = Math.abs(v.x) > Math.abs(v.y) ? [Math.sign(v.x), 0] : [0, Math.sign(v.y)];
  if (d[0] === -s.dir[0] && d[1] === -s.dir[1]) return;
  s.next = d;
}

export const interval = (w) => Math.max(0.075, 0.16 - Math.max(...w.snakes.map((s) => s.body.length)) * 0.002);

function tick(w) {
  for (const s of w.snakes) if (s.alive) s.dir = s.next;
  const heads = w.snakes.map((s) => (s.alive ? [s.body[0][0] + s.dir[0], s.body[0][1] + s.dir[1]] : null));
  const eats = heads.map((h) => (h ? w.food.findIndex(([x, y]) => x === h[0] && y === h[1]) : -1));
  const dead = new Set();
  heads.forEach((h, i) => {
    if (!h) return;
    if (h[0] < 0 || h[1] < 0 || h[0] >= SIZE || h[1] >= SIZE) { dead.add(i); return; }
    w.snakes.forEach((o, j) => {
      if (!o.alive) return;
      // A tail that is about to move away is free, unless that snake just ate.
      const body = o.body.slice(0, eats[j] >= 0 ? o.body.length : o.body.length - 1);
      if (body.some(([x, y]) => x === h[0] && y === h[1]) && !(i === j && false)) dead.add(i);
    });
    heads.forEach((o, j) => { if (j !== i && o && o[0] === h[0] && o[1] === h[1]) dead.add(i); });
  });
  w.snakes.forEach((s, i) => {
    if (!s.alive) return;
    if (dead.has(i)) { s.alive = false; w.events.push({ type: "out", who: i }); return; }
    s.body.unshift(heads[i]);
    if (eats[i] >= 0) { s.ate++; w.events.push({ type: "eat", who: i }); }
    else s.body.pop();
  });
  for (const e of [...new Set(eats.filter((e) => e >= 0))].sort((a, b) => b - a)) { w.food.splice(e, 1); }
  while (w.food.length < 2) placeFood(w);
}

export function stepSnake(w, dt) {
  if (w.winner !== undefined) return w;
  w.t += dt; w.acc += dt;
  while (w.acc >= interval(w) && w.winner === undefined) {
    w.acc -= interval(w);
    tick(w);
    const alive = w.snakes.flatMap((s, i) => (s.alive ? [i] : []));
    if (alive.length <= 1 && w.snakes.length > 1) {
      if (alive.length === 1) w.winner = alive[0];
      else { const len = w.snakes.map((s) => s.body.length), top = Math.max(...len); w.winner = len.filter((l) => l === top).length === 1 ? len.indexOf(top) : null; }
    }
  }
  if (w.winner === undefined && w.t > LIMIT) {
    const len = w.snakes.map((s) => (s.alive ? s.body.length : 0)), top = Math.max(...len);
    w.winner = len.filter((l) => l === top).length === 1 ? len.indexOf(top) : null;
  }
  return w;
}

const free = (w, x, y, depth = 0) => x >= 0 && y >= 0 && x < SIZE && y < SIZE && !w.snakes.some((s) => s.body.slice(0, s.body.length - 1).some(([a, b]) => a === x && b === y));

function reach(w, sx, sy) {
  const seen = new Set([sx + "," + sy]), q = [[sx, sy]];
  while (q.length && seen.size < 80) {
    const [x, y] = q.shift();
    for (const [dx, dy] of Object.values(DIRS)) { const nx = x + dx, ny = y + dy, k = nx + "," + ny; if (!seen.has(k) && free(w, nx, ny)) { seen.add(k); q.push([nx, ny]); } }
  }
  return seen.size;
}

// The bot walks to the nearest food but never into a pocket it cannot leave.
export function snakeBot(w, me) {
  const s = w.snakes[me], [hx, hy] = s.body[0];
  const options = Object.values(DIRS).filter(([dx, dy]) => !(dx === -s.dir[0] && dy === -s.dir[1]) && free(w, hx + dx, hy + dy));
  if (!options.length) return { x: s.dir[0], y: s.dir[1] };
  const need = Math.min(s.body.length, 30);
  let best = options[0], bs = -Infinity;
  for (const [dx, dy] of options) {
    const nx = hx + dx, ny = hy + dy, room = reach(w, nx, ny);
    let food = 99;
    for (const [fx, fy] of w.food) food = Math.min(food, Math.abs(fx - nx) + Math.abs(fy - ny));
    const noise = (w.random() - 0.5) * (1.2 - s.skill) * 8;
    const score = (room < need ? -1000 + room : 0) - food * s.skill + (dx === s.dir[0] && dy === s.dir[1] ? 0.2 : 0) + noise;
    if (score > bs) { bs = score; best = [dx, dy]; }
  }
  return { x: best[0], y: best[1] };
}
