import test from "node:test";
import assert from "node:assert/strict";
import { TRACKS, createDrive, stepDrive, driveBot, LAPS } from "../lib/drive.js";

test("every track road is wider than its tightest corner needs", () => {
  for (const t of TRACKS) {
    const minRadius = 1 / Math.max(...t.pts.map((p) => p.k));
    assert.ok(minRadius > t.half * 1.3, `${t.id} radius ${minRadius.toFixed(3)} half ${t.half}`);
  }
});

test("a bot finishes the race on every track without getting stuck", () => {
  for (const t of TRACKS) {
    const w = createDrive(t.id, 2, () => 0.5);
    for (let k = 0; k < 60 * 100 && w.winner === undefined; k++) stepDrive(w, w.cars.map((_, i) => driveBot(w, i)));
    assert.ok(w.winner === 0 || w.winner === 1, `${t.id} winner ${w.winner} at ${w.t.toFixed(1)}s`);
    assert.ok(w.t < 60, `${t.id} took ${w.t.toFixed(1)}s`);
  }
});

test("a player who does nothing does not win, and leaving the road slows the car", () => {
  const w = createDrive("taman", 2, () => 0.5);
  for (let k = 0; k < 60 * 20; k++) stepDrive(w, [{ x: 0, brake: false }, driveBot(w, 1)]);
  assert.ok(w.cars[0].lap < LAPS);
  // Put the car well off the road at full tilt: its speed must fall to the off-road cap.
  const fresh = createDrive("taman", 2, () => 0.5), c = fresh.cars[0];
  c.x = 3; c.y = 3; c.speed = 1.1; c.vx = 1.1; c.vy = 0;
  for (let k = 0; k < 120; k++) stepDrive(fresh, [{ x: 0, brake: false }, { x: 0, brake: true }]);
  assert.ok(c.off);
  assert.ok(c.speed <= 1.1 * 0.6 + 1e-9);
});

