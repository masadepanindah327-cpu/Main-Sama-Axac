// Five tap and timing games on one small engine. Every press goes through pressTap.
export const GOAL = 40;
import { byLevel } from "./level.js";
const rnd = (random, a, b) => a + random() * (b - a);

export function createTap(id, count, random = Math.random) {
  const s = { id, count, random, t: 0, winner: undefined, out: Array(count).fill(false), taps: Array(count).fill(0), bots: Array(count).fill(null) };
  if (id === "tarik") s.pos = 0;
  if (id === "balon") { s.limit = 8 + Math.floor(random() * 20); s.pumps = 0; }
  if (id === "garis") { s.speed = rnd(random, 0.9, 1.4); s.stop = Array(count).fill(null); }
  if (id === "kilat") s.goAt = rnd(random, 2, 5);
  s.bots = s.bots.map(() => botTime(s));
  return s;
}

// When a bot will press, in seconds, with a human-like spread.
function botTime(s) {
  const r = s.random;
  if (s.id === "kilat") return s.goAt + rnd(r, 0.28, 0.6) + byLevel(0.4, 0, -0.1);
  if (s.id === "garis") return rnd(r, 0.3, 1.6 / s.speed);
  return rnd(r, 0.08, 0.16);
}

export const barAt = (s, t = s.t) => Math.abs(((t * s.speed) % 2) - 1);

export function pressTap(s, i) {
  if (s.winner !== undefined || s.out[i]) return s;
  if (s.id === "ketuk") { if (++s.taps[i] >= GOAL) s.winner = i; }
  else if (s.id === "tarik") {
    s.pos += i % 2 ? 0.035 : -0.035;
    if (Math.abs(s.pos) >= 1) s.winner = s.pos < 0 ? 0 : 1;
  } else if (s.id === "balon") {
    s.pumps++; s.taps[i]++;
    if (s.pumps >= s.limit) {
      s.out[i] = true; s.popped = i;
      const left = s.out.flatMap((o, k) => (o ? [] : [k]));
      s.winner = left.length === 1 ? left[0] : undefined;
      if (left.length > 1) { s.limit = s.pumps + 8 + Math.floor(s.random() * 20); s.popped = undefined; s.out[i] = true; }
    }
  } else if (s.id === "garis") {
    if (s.stop[i] !== null) return s;
    s.stop[i] = barAt(s);
    if (s.stop.every((v) => v !== null)) {
      const best = Math.min(...s.stop.map((v) => Math.abs(v - 0.5)));
      s.winner = s.stop.findIndex((v) => Math.abs(v - 0.5) === best);
    }
  } else if (s.id === "kilat") {
    if (s.t < s.goAt) { s.out[i] = true; if (s.out.every(Boolean)) s.winner = null; }
    else s.winner = i;
  }
  return s;
}

const repeating = (id) => id === "ketuk" || id === "tarik" || id === "balon";

export function stepTap(s, dt, isBot = () => false) {
  if (s.winner !== undefined) return s;
  s.t += dt;
  // Anyone who never stops the bar is simply too late.
  if (s.id === "garis" && s.t > 6) {
    const best = Math.min(...s.stop.map((v) => (v === null ? Infinity : Math.abs(v - 0.5))));
    s.winner = best === Infinity ? null : s.stop.findIndex((v) => v !== null && Math.abs(v - 0.5) === best);
    return s;
  }
  for (let i = 0; i < s.count && s.winner === undefined; i++) {
    const at = s.bots[i];
    if (!isBot(i) || at === null || s.t < at) continue;
    pressTap(s, i);
    if (!repeating(s.id)) { s.bots[i] = null; continue; }
    // Steady tapping, a little different per bot; balloon bots hold back as it fills.
    const slow = s.id === "balon" ? 1 + (s.pumps / s.limit) * 6 : 1;
    s.bots[i] = s.t + (0.12 + 0.02 * i + s.random() * 0.06) * slow * byLevel(2.8, 1.2, 0.8);
  }
  return s;
}
