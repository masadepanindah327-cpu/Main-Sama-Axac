// Free-steering racing. A virtual joystick turns the car, gas is automatic, pulling back brakes.
import { byLevel } from "./level.js";

const N = 360;
export const LAPS = 2;
export const VMAX = 1.1;
const TURN = 2.6;

const DEFS = [
  { id: "taman", name: "Taman", half: 0.13, grip: 9, curve: (t) => { const r = 1 + 0.16 * Math.sin(3 * t); return [Math.cos(t) * r * 0.82, Math.sin(t) * r]; } },
  { id: "gurun", name: "Gurun", half: 0.12, grip: 7, curve: (t) => { const r = 1 + 0.17 * Math.sin(2 * t + 0.6) + 0.07 * Math.sin(5 * t); return [Math.cos(t) * r, Math.sin(t) * r * 0.8]; } },
  { id: "salju", name: "Salju", half: 0.14, grip: 3.2, curve: (t) => { const r = 1 + 0.14 * Math.sin(4 * t); return [Math.cos(t) * r * 0.9, Math.sin(t) * r]; } },
];

function build(def) {
  const raw = Array.from({ length: N }, (_, i) => def.curve((i / N) * Math.PI * 2));
  const fit = Math.max(...raw.flatMap(([x, y]) => [Math.abs(x), Math.abs(y)]));
  const pts = raw.map(([x, y]) => ({ x: x / fit, y: y / fit }));
  let total = 0;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % N];
    p.at = total; total += Math.hypot(q.x - p.x, q.y - p.y);
    p.angle = Math.atan2(q.y - p.y, q.x - p.x);
  });
  pts.forEach((p, i) => {
    const a = pts[(i + N - 4) % N].angle, b = pts[(i + 4) % N].angle;
    const turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
    const span = (pts[(i + 4) % N].at - pts[(i + N - 4) % N].at + total) % total;
    p.k = turn / Math.max(span, 1e-6);
    p.safe = Math.min(VMAX, (TURN * 0.8) / Math.max(p.k, 0.001));
  });
  return { ...def, pts, length: total };
}
export const TRACKS = DEFS.map(build);
export const trackById = (id) => TRACKS.find((t) => t.id === id) || TRACKS[0];

export function createDrive(trackId, count, random = Math.random) {
  const base = trackById(trackId);
  // Easier levels get a wider road, so a slip off the edge is rarer.
  const track = { ...base, half: base.half * byLevel(1.3, 1.12, 1) };
  const cars = Array.from({ length: count }, (_, i) => {
    const idx = N - 6 - Math.floor(i / 2) * 7, side = i % 2 ? 1 : -1;
    const p = track.pts[idx];
    const x = p.x - Math.sin(p.angle) * side * track.half * 0.5, y = p.y + Math.cos(p.angle) * side * track.half * 0.5;
    return { x, y, vx: 0, vy: 0, a: p.angle, speed: 0, idx, lap: -1, off: false, boost: 0, skill: byLevel(0.55, 0.68, 0.93) + random() * 0.04 };
  });
  return { t: 0, track, cars, winner: undefined };
}

const wrap = (i) => (i + N) % N;
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export const progress = (w, i) => w.cars[i].lap * w.track.length + w.track.pts[w.cars[i].idx].at;

export function stepDrive(w, inputs, dt = 1 / 60) {
  if (w.winner !== undefined) return w;
  w.t += dt;
  const { pts, half, grip } = w.track;
  w.cars.forEach((c, i) => {
    const inp = inputs[i] || { x: 0, brake: false };
    const speed = Math.hypot(c.vx, c.vy);
    c.a += inp.x * TURN * Math.min(1, speed / 0.3) * dt;
    // Off the road the car is nudged back toward the way the track runs, so one slip is not a spiral.
    if (c.off) c.a += angleDiff(pts[c.idx].angle, c.a) * 1.6 * dt;
    const vmax = c.off ? VMAX * 0.6 : VMAX;
    c.speed += (inp.brake ? -2 : 0.85) * dt;
    c.speed = Math.max(0, Math.min(c.speed, vmax));
    if (c.off && c.speed > vmax) c.speed = vmax;
    const k = Math.min(1, grip * dt);
    c.vx += (Math.cos(c.a) * c.speed - c.vx) * k;
    c.vy += (Math.sin(c.a) * c.speed - c.vy) * k;
    c.x += c.vx * dt; c.y += c.vy * dt;
    // Nearest centre point within a window keeps progress honest: no jumping across the infield.
    let best = c.idx, bd = Infinity;
    for (let d = -18; d <= 18; d++) {
      const j = wrap(c.idx + d), dd = (pts[j].x - c.x) ** 2 + (pts[j].y - c.y) ** 2;
      if (dd < bd) { bd = dd; best = j; }
    }
    if (c.idx > N * 0.75 && best < N * 0.25) c.lap += 1;
    else if (c.idx < N * 0.25 && best > N * 0.75) c.lap -= 1;
    c.idx = best;
    c.off = Math.sqrt(bd) > half;
  });
  // Cars bump apart instead of ghosting through each other.
  for (let i = 0; i < w.cars.length; i++) for (let j = i + 1; j < w.cars.length; j++) {
    const a = w.cars[i], b = w.cars[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < 0.07) {
      const push = (0.07 - d) / 2, ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      a.speed *= 0.97; b.speed *= 0.97;
      (w.events ||= []).push({ type: "bump" });
    }
  }
  const done = w.cars.flatMap((c, i) => (c.lap >= LAPS ? [i] : []));
  if (done.length) w.winner = done.sort((a, b) => progress(w, b) - progress(w, a))[0];
  else if (w.t > 120) w.winner = null;
  return w;
}

// The bot reads the road ahead: aim at a point further out when fast, brake before tight corners.
export function driveBot(w, me) {
  const c = w.cars[me], pts = w.track.pts;
  const look = 7 + Math.round(c.speed * 10);
  const aim = pts[wrap(c.idx + look)];
  const want = Math.atan2(aim.y - c.y, aim.x - c.x);
  const x = Math.max(-1, Math.min(1, angleDiff(want, c.a) * 2.4));
  let limit = VMAX;
  for (let d = 4; d <= 36; d += 4) limit = Math.min(limit, pts[wrap(c.idx + d)].safe * (1 + d * 0.012));
  return { x, brake: c.speed > limit * c.skill || c.off && c.speed > 0.5 };
}
