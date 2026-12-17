// Sumo physics. The ring has radius 1 and shrinks late in a round so it always ends.
export function createSumo(count) {
  return {
    t: 0, radius: 1, winner: undefined,
    players: Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + Math.PI / 2;
      return { x: Math.cos(a) * 0.6, y: Math.sin(a) * 0.6, vx: 0, vy: 0, angle: a + Math.PI + 1.2, alive: true };
    }),
  };
}

const SIZE = 0.14;

export function stepSumo(s, held, dt = 1 / 60) {
  if (s.winner !== undefined) return s;
  s.t += dt;
  s.radius = Math.max(0.1, 1 - Math.max(0, s.t - 15) * 0.05);
  s.players.forEach((p, i) => {
    if (!p.alive) return;
    if (held[i]) { p.vx += Math.cos(p.angle) * 2.6 * dt; p.vy += Math.sin(p.angle) * 2.6 * dt; }
    else p.angle = (p.angle + 3.2 * dt) % (Math.PI * 2);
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
      const push = -rel * 1.3;
      a.vx -= nx * push; a.vy -= ny * push; b.vx += nx * push; b.vy += ny * push;
    }
  }
  for (const p of s.players) if (p.alive && Math.hypot(p.x, p.y) > s.radius) p.alive = false;
  const left = s.players.flatMap((p, i) => (p.alive ? [i] : []));
  if (left.length <= 1) s.winner = left.length ? left[0] : null;
  return s;
}

export function sumoBot(s, me) {
  const p = s.players[me];
  if (!p.alive) return false;
  const facing = (x, y) => Math.cos(p.angle - Math.atan2(y - p.y, x - p.x));
  const out = Math.hypot(p.x, p.y) / s.radius;
  if (out > 0.68) return facing(0, 0) > 0.75;
  return s.players.some((o, i) => i !== me && o.alive && facing(o.x, o.y) > 0.93);
}
