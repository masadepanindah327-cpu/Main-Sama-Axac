// Three joystick arena games on one field: grab coins, tag, and dodge balls.
import { byLevel } from "./level.js";

export const MODES = {
  koin: { name: "Rebut koin", goal: 8, limit: 50 },
  kejar: { name: "Kejar-kejaran", limit: 30 },
  hindar: { name: "Hindari bola", limit: 90 },
};
const R = 0.07, SPEED = 0.95;

export function createChase(mode, count, random = Math.random) {
  const spots = [[-0.6, 0.6], [0.6, -0.6], [-0.6, -0.6], [0.6, 0.6]];
  return {
    mode, t: 0, winner: undefined, random, events: [], coins: [], balls: [], spawn: 0,
    players: Array.from({ length: count }, (_, i) => ({
      x: spots[i][0], y: spots[i][1], vx: 0, vy: 0, alive: true, score: 0, held: 0, safe: 0,
      it: mode === "kejar" && i === count - 1, skill: byLevel(0.7, 0.88, 1) + random() * 0.04, diedAt: 0,
    })),
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function stepChase(w, inputs, dt = 1 / 60) {
  if (w.winner !== undefined) return w;
  w.t += dt;
  const lim = MODES[w.mode];
  for (const [i, p] of w.players.entries()) {
    if (!p.alive) continue;
    const inp = inputs[i] || { x: 0, y: 0 };
    const len = Math.hypot(inp.x, inp.y), k = len > 1 ? 1 / len : 1;
    const top = SPEED * (w.mode === "kejar" && p.it ? 1.08 : 1);
    p.vx += (inp.x * k * top - p.vx) * Math.min(1, 9 * dt);
    p.vy += (inp.y * k * top - p.vy) * Math.min(1, 9 * dt);
    p.x = clamp(p.x + p.vx * dt, -0.93, 0.93); p.y = clamp(p.y + p.vy * dt, -0.93, 0.93);
    p.safe = Math.max(0, p.safe - dt);
  }

  if (w.mode === "koin") {
    w.spawn -= dt;
    if (w.coins.length < 3 && w.spawn <= 0) { w.coins.push({ x: (w.random() * 2 - 1) * 0.8, y: (w.random() * 2 - 1) * 0.8 }); w.spawn = 0.6; }
    for (const [i, p] of w.players.entries()) for (let c = w.coins.length - 1; c >= 0; c--) {
      if (Math.hypot(w.coins[c].x - p.x, w.coins[c].y - p.y) < R + 0.05) { const got = w.coins.splice(c, 1)[0]; p.score++; w.events.push({ type: "coin", who: i, x: got.x, y: got.y }); }
    }
    const best = Math.max(...w.players.map((p) => p.score));
    if (best >= lim.goal) w.winner = w.players.findIndex((p) => p.score === best);
    else if (w.t > lim.limit) {
      const top = w.players.filter((p) => p.score === best);
      w.winner = top.length === 1 ? w.players.indexOf(top[0]) : null;
    }
  }

  if (w.mode === "kejar") {
    const it = w.players.findIndex((p) => p.it);
    w.players[it].held += dt;
    const others = w.players.map((p, i) => i).filter((i) => i !== it);
    for (const j of others) {
      const a = w.players[it], b = w.players[j];
      if (b.safe <= 0 && Math.hypot(a.x - b.x, a.y - b.y) < R * 2) { a.it = false; b.it = true; a.safe = 0.9; b.safe = 0.9; w.events.push({ type: "tag", who: j }); break; }
    }
    if (w.t > lim.limit) {
      const least = Math.min(...w.players.map((p) => p.held));
      const top = w.players.filter((p) => p.held === least);
      w.winner = top.length === 1 ? w.players.indexOf(top[0]) : null;
    }
  }

  if (w.mode === "hindar") {
    w.spawn -= dt;
    const rate = Math.max(0.28, 0.9 - w.t * 0.012);
    if (w.spawn <= 0 && w.t > 1.5) {
      w.spawn = rate;
      const side = Math.floor(w.random() * 4), pos = (w.random() * 2 - 1) * 0.9, sp = (0.4 + Math.min(0.6, w.t * 0.01) + w.random() * 0.25) * Math.min(1, 0.6 + w.t * 0.08);
      // Early balls are slower so nobody is out before they have moved.

      const [x, y, vx, vy] = [[pos, -1, 0, sp], [pos, 1, 0, -sp], [-1, pos, sp, 0], [1, pos, -sp, 0]][side];
      w.balls.push({ x, y, vx, vy });
    }
    for (let b = w.balls.length - 1; b >= 0; b--) {
      const ball = w.balls[b];
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (Math.abs(ball.x) > 1.15 || Math.abs(ball.y) > 1.15) { w.balls.splice(b, 1); continue; }
      for (const [i, p] of w.players.entries()) {
        if (p.alive && Math.hypot(ball.x - p.x, ball.y - p.y) < R + 0.045) { p.alive = false; p.diedAt = w.t; w.events.push({ type: "out", who: i }); }
      }
    }
    const alive = w.players.filter((p) => p.alive);
    if (alive.length <= 1 && (w.players.length > 1)) {
      if (alive.length === 1) w.winner = w.players.indexOf(alive[0]);
      else { const last = Math.max(...w.players.map((p) => p.diedAt)); const top = w.players.filter((p) => p.diedAt === last); w.winner = top.length === 1 ? w.players.indexOf(top[0]) : null; }
    } else if (w.t > lim.limit) w.winner = null;
  }
  return w;
}

// Bots: head for the nearest coin, flee when tagged-free, and sidestep balls by predicting where they will be.
export function chaseBot(w, me) {
  const p = w.players[me], sloppy = 1.25 - p.skill;
  const toward = (x, y, s = 1) => { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy) || 1; return { x: (dx / d) * s * p.skill, y: (dy / d) * s * p.skill }; };
  if (w.mode === "koin") {
    let best = null, bd = Infinity;
    for (const c of w.coins) { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d < bd) { bd = d; best = c; } }
    return best ? toward(best.x, best.y) : toward(0, 0, 0.3);
  }
  if (w.mode === "kejar") {
    const others = w.players.filter((q, i) => i !== me);
    if (p.it) {
      let t = others[0];
      for (const q of others) if (Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(t.x - p.x, t.y - p.y)) t = q;
      return toward(t.x + t.vx * 0.15 * (1 - sloppy), t.y + t.vy * 0.15 * (1 - sloppy));
    }
    const it = w.players.find((q) => q.it);
    const dx = p.x - it.x, dy = p.y - it.y, d = Math.hypot(dx, dy) || 1;
    // Flee, bending toward the middle so the bot does not pin itself in a corner.
    const cx = -p.x * 0.5, cy = -p.y * 0.5;
    const fx = dx / d + cx * (1 - Math.min(1, d)), fy = dy / d + cy * (1 - Math.min(1, d));
    const l = Math.hypot(fx, fy) || 1;
    return { x: (fx / l) * p.skill, y: (fy / l) * p.skill };
  }
  let ax = 0, ay = 0;
  for (const b of w.balls) {
    for (const look of [0.15, 0.4, 0.7]) {
      const bx = b.x + b.vx * look, by = b.y + b.vy * look, dx = p.x - bx, dy = p.y - by, d = Math.hypot(dx, dy);
      if (d < 0.38 * p.skill + 0.1) { ax += (dx / (d || 1)) * (0.4 - d) * 4; ay += (dy / (d || 1)) * (0.4 - d) * 4; }
    }
  }
  if (!ax && !ay) return toward(0, 0, Math.hypot(p.x, p.y) > 0.25 ? 0.5 : 0);
  const l = Math.hypot(ax, ay) || 1;
  return { x: ax / l, y: ay / l };
}
