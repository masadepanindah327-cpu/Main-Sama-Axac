// 2048 race: each player has their own board, first to reach the goal tile wins.
import { byLevel } from "./level.js";

export const GOAL = 256, LIMIT = 150;
const N = 4;

function addTile(g, random) {
  const empty = [];
  g.forEach((r, y) => r.forEach((v, x) => { if (!v) empty.push([x, y]); }));
  if (!empty.length) return;
  const [x, y] = empty[Math.floor(random() * empty.length)];
  g[y][x] = random() < 0.9 ? 2 : 4;
}

// Slide one line toward index 0 and merge equal neighbours once.
function slide(line) {
  const t = line.filter(Boolean), out = []; let gain = 0;
  for (let i = 0; i < t.length; i++) {
    if (t[i] === t[i + 1]) { out.push(t[i] * 2); gain += t[i] * 2; i++; } else out.push(t[i]);
  }
  while (out.length < N) out.push(0);
  return [out, gain];
}

export function apply(grid, dir) {
  const g = grid.map((r) => [...r]); let gain = 0, moved = false;
  const read = (k) => dir === "left" ? g[k] : dir === "right" ? [...g[k]].reverse() : dir === "up" ? g.map((r) => r[k]) : g.map((r) => r[k]).reverse();
  for (let k = 0; k < N; k++) {
    const before = read(k), [after, add] = slide(before);
    gain += add;
    if (after.some((v, i) => v !== before[i])) moved = true;
    const set = dir === "left" ? after : dir === "right" ? [...after].reverse() : after;
    for (let i = 0; i < N; i++) {
      if (dir === "left" || dir === "right") g[k][i] = set[i];
      else g[dir === "up" ? i : N - 1 - i][k] = after[i];
    }
  }
  return { grid: g, gain, moved };
}

export const canMove = (g) => ["left", "right", "up", "down"].some((d) => apply(g, d).moved);

export function create2048(count, random = Math.random) {
  const players = Array.from({ length: count }, () => {
    const grid = Array.from({ length: N }, () => Array(N).fill(0));
    addTile(grid, random); addTile(grid, random);
    return { grid, score: 0, best: 2, alive: true, wait: 0, skill: byLevel(0.6, 0.85, 1) };
  });
  return { t: 0, players, winner: undefined, random, events: [] };
}

export function play(w, i, dir) {
  const p = w.players[i];
  if (!p.alive || w.winner !== undefined) return false;
  const r = apply(p.grid, dir);
  if (!r.moved) return false;
  p.grid = r.grid; p.score += r.gain;
  addTile(p.grid, w.random);
  p.best = Math.max(...p.grid.flat());
  w.events.push({ type: r.gain ? "merge" : "slide", who: i });
  if (p.best >= GOAL) w.winner = i;
  else if (!canMove(p.grid)) { p.alive = false; w.events.push({ type: "out", who: i }); }
  return true;
}

export function step2048(w, dt) {
  if (w.winner !== undefined) return w;
  w.t += dt;
  const alive = w.players.flatMap((p, i) => (p.alive ? [i] : []));
  if (w.players.length > 1 && alive.length === 0) {
    const top = Math.max(...w.players.map((p) => p.best)), best = w.players.flatMap((p, i) => (p.best === top ? [i] : []));
    w.winner = best.length === 1 ? best[0] : null;
  } else if (w.players.length > 1 && alive.length === 1 && w.players.some((p) => !p.alive)) w.winner = alive[0];
  else if (w.t > LIMIT) {
    const top = Math.max(...w.players.map((p) => p.score)), best = w.players.flatMap((p, i) => (p.score === top ? [i] : []));
    w.winner = best.length === 1 ? best[0] : null;
  }
  return w;
}

function heuristic(g) {
  const flat = g.flat(), empty = flat.filter((v) => !v).length;
  let mono = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N - 1; x++) mono -= Math.abs(Math.log2(g[y][x] || 1) - Math.log2(g[y][x + 1] || 1));
  const corner = Math.max(g[0][0], g[0][N - 1], g[N - 1][0], g[N - 1][N - 1]) === Math.max(...flat) ? 1 : 0;
  return empty * 2.5 + mono * 0.8 + corner * 4;
}

// The bot plays the move whose result looks best; weaker levels sometimes pick any legal move.
export function bot2048(w, i) {
  const p = w.players[i], options = ["left", "right", "up", "down"].map((d) => ({ d, r: apply(p.grid, d) })).filter((o) => o.r.moved);
  if (!options.length) return null;
  if (w.random() > p.skill) return options[Math.floor(w.random() * options.length)].d;
  options.sort((a, b) => heuristic(b.r.grid) + b.r.gain * 0.05 - (heuristic(a.r.grid) + a.r.gain * 0.05));
  return options[0].d;
}
