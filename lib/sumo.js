import { byLevel } from "./level.js";

// Sumo physics. The ring has radius 1 and shrinks late in a round so it always ends.
export function createSumo(count) {
  return {
    t: 0, radius: 1, winner: undefined, events: [], hitAt: {},
    players: Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + Math.PI / 2;
      return { x: Math.cos(a) * 0.6, y: Math.sin(a) * 0.6, vx: 0, vy: 0, angle: a + Math.PI + 1.2, alive: true, charge: 0, held: false, dash: 0 };
    }),
  };
}

const SIZE = 0.14;
const CHARGE_TIME = 0.9;

// One button per player. Aim sweeps by itself; hold to charge (aim slows), release to dash.
// A fuller charge dashes farther and hits harder, so timing and aim both matter.
export function stepSumo(s, held, dt = 1 / 60) {
  if (s.winner !== undefined) return s;
  s.t += dt;
  s.radius = Math.max(0.1, 1 - Math.max(0, s.t - 15) * 0.05);
  s.players.forEach((p, i) => {
    if (!p.alive) return;
    const down = !!held[i];
    if (down) {
      p.charge = Math.min(1, p.charge + dt / CHARGE_TIME);
      p.angle = (p.angle + 0.7 * dt) % (Math.PI * 2);
    } else {
      if (p.held) {
        const power = 0.9 + p.charge * 1.5;
        p.vx += Math.cos(p.angle) * power; p.vy += Math.sin(p.angle) * power;
        p.dash = 0.1 + p.charge * 0.25;
        s.events.push({ type: "dash", who: i, x: p.x, y: p.y, power: p.charge });
        p.charge = 0;
      }
      p.angle = (p.angle + 3.2 * dt) % (Math.PI * 2);
    }
    p.held = down;
    p.dash = Math.max(0, p.dash - dt);
    p.vx *= 0.95; p.vy *= 0.95;
    p.x += p.vx * dt; p.y += p.vy * dt;
  });
  const live = s.players.filter((p) => p.alive);
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001;
    if (d >= SIZE * 2) continue;
    const nx = dx / d, ny = dy / d, overlap = (SIZE * 2 - d) / 2;
    a.x -= nx * overlap; a.y -= ny * overlap; b.x += nx * overlap; b.y += ny * overlap;
    const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (rel < 0) {
      // A dashing player carries extra weight into the hit.
      const wa = 1 + a.dash * 2.2, wb = 1 + b.dash * 2.2;
      const push = -rel * 1.3;
      a.vx -= nx * push * wb / wa; a.vy -= ny * push * wb / wa;
      b.vx += nx * push * wa / wb; b.vy += ny * push * wa / wb;
      const key = `${s.players.indexOf(a)}-${s.players.indexOf(b)}`;
      if (push > 0.25 && (s.hitAt[key] ?? -1) < s.t - 0.2) {
        s.hitAt[key] = s.t;
        s.events.push({ type: "hit", x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: Math.min(1, push / 1.6) });
      }
    }
  }
  for (const p of s.players) if (p.alive && Math.hypot(p.x, p.y) > s.radius) p.alive = false;
  const left = s.players.flatMap((p, i) => (p.alive ? [i] : []));
  if (left.length <= 1) s.winner = left.length ? left[0] : null;
  return s;
}

// Returns whether this bot holds its button. Level sets how patient and precise it is.
export function sumoBot(s, me) {
  const p = s.players[me];
  if (!p.alive) return false;
  const facing = (x, y) => Math.cos(p.angle - Math.atan2(y - p.y, x - p.x));
  const out = Math.hypot(p.x, p.y) / s.radius;
  const aim = byLevel(0.86, 0.92, 0.96);
  const full = byLevel(0.3, 0.55, 0.8);
  // Near the rope: swing around to face the middle, then charge a short dash back in.
  if (out > 0.68) return facing(0, 0) > aim - 0.12 && p.charge < full * 0.6;
  const target = s.players.some((o, i) => i !== me && o.alive && facing(o.x, o.y) > aim);
  if (!target) return false;
  return p.charge < full;
}
