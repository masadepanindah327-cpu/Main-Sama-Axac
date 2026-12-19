// Slot car racing on a closed track. All cars share the same physics.
const N = 400;
const raw = Array.from({ length: N }, (_, i) => {
  const t = (i / N) * Math.PI * 2;
  const r = 1 + 0.16 * Math.sin(3 * t);
  return { x: Math.cos(t) * r * 0.82, y: Math.sin(t) * r };
});

let total = 0;
const track = raw.map((p, i) => {
  const next = raw[(i + 1) % N];
  const at = total;
  total += Math.hypot(next.x - p.x, next.y - p.y);
  return { ...p, at, angle: Math.atan2(next.y - p.y, next.x - p.x) };
});

track.forEach((p, i) => {
  const a = track[(i + N - 4) % N].angle, b = track[(i + 4) % N].angle;
  const turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
  const span = (track[(i + 4) % N].at - track[(i + N - 4) % N].at + total) % total;
  p.safe = Math.min(1.9, Math.sqrt(0.55 / Math.max(turn / span, 0.001)));
});

export const LENGTH = total;

// Boost pads sit at the start of the two longest fast straights. A boost goes past the
// safe speed of the corner after it, so the driver has to lift off in time.
function pickPads() {
  const runs = [];
  for (let i = 0; i < N; i++) {
    if (track[(i + N - 1) % N].safe >= 1.6 || track[i].safe < 1.6) continue;
    let run = 0;
    while (run < N && track[(i + run) % N].safe >= 1.6) run++;
    runs.push({ i, run });
  }
  runs.sort((a, b) => b.run - a.run);
  const first = runs[0];
  // The second pad must be on a different straight, well away from the first.
  const apart = (r) => { const d = Math.abs(track[r.i].at - track[first.i].at); return Math.min(d, total - d) > total * 0.25; };
  const second = runs.find(apart) || runs[1];
  return [first, second].map((r) => track[r.i].at);
}
export const PADS = pickPads();
export const LAPS = 2;
export const points = track;

export function pointAt(s) {
  const d = ((s % total) + total) % total;
  let i = Math.min(N - 1, Math.floor((d / total) * N));
  while (i > 0 && track[i].at > d) i--;
  while (i < N - 1 && track[i + 1].at <= d) i++;
  return track[i];
}

import { byLevel } from "./level.js";

export function createRace(count, random = Math.random) {
  return {
    t: 0, winner: undefined,
    cars: Array.from({ length: count }, () => ({ s: 0, v: 0, spin: 0, boost: 0, skill: byLevel(0.62, 0.84, 0.93) + random() * 0.08 })),
  };
}

export function stepRace(race, held, dt = 1 / 60) {
  if (race.winner !== undefined) return race;
  race.t += dt;
  race.cars.forEach((car, i) => {
    if (car.spin > 0) { car.spin = Math.max(0, car.spin - dt); return; }
    car.boost = Math.max(0, car.boost - dt);
    const cap = car.boost > 0 ? 1.75 : 1.5;
    car.v = Math.max(0, Math.min(cap, car.v + (held[i] ? 0.8 + (car.boost > 0 ? 1.4 : 0) : -1.3) * dt));
    const was = car.s % total;
    car.s += car.v * dt;
    const now = car.s % total;
    for (const pad of PADS) if ((was < pad && now >= pad) || (now < was && (pad > was || pad <= now))) { car.boost = 0.9; (race.events ||= []).push({ type: "boost", who: i }); }
    if (car.v > pointAt(car.s).safe) { car.spin = 1.1; car.v = 0; }
  });
  const goal = LENGTH * LAPS;
  const done = race.cars.flatMap((c, i) => (c.s >= goal ? [i] : []));
  if (done.length) race.winner = done.sort((a, b) => race.cars[b].s - race.cars[a].s)[0];
  // Nobody moving for a long time ends the round without a point.
  else if (race.t > 90) race.winner = null;
  return race;
}

export function raceBot(race, me) {
  const car = race.cars[me];
  for (let d = 0; d < 0.7; d += 0.03) {
    const limit = pointAt(car.s + d).safe * car.skill;
    if (car.v * car.v > limit * limit + 2 * 1.3 * d) return false;
  }
  return true;
}
