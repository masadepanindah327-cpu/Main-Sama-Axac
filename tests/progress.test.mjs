import test from "node:test";
import assert from "node:assert/strict";

// Minimal localStorage for node.
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { record, totals, readStats } = await import("../lib/stats.js");
const { dailyGame, today, earned, newAchievements, dailyStatus } = await import("../lib/progress.js");

test("tantangan harian: game sama untuk hari sama, berganti antar hari", () => {
  assert.equal(dailyGame("2026-12-19").id, dailyGame("2026-12-19").id);
  const ids = new Set(Array.from({ length: 30 }, (_, i) => dailyGame(`2026-12-${String(i + 1).padStart(2, "0")}`).id));
  assert.ok(ids.size > 8);
});

test("rekor: menang, kalah, runtun, dan total mengabaikan kunci internal", () => {
  store.clear();
  record("sumo", "menang"); record("sumo", "menang"); record("sumo", "kalah"); record("catur", "seri");
  const all = readStats();
  assert.equal(all.sumo.menang, 2); assert.equal(all.sumo.terbaik, 2); assert.equal(all.sumo.runtun, 0);
  assert.deepEqual(totals(all), { menang: 2, kalah: 1, seri: 1 });
});

test("pencapaian muncul sekali saja", () => {
  store.clear();
  assert.equal(newAchievements().length, 0);
  record("dam", "menang");
  assert.deepEqual(newAchievements().map((a) => a.id), ["pertama"]);
  assert.equal(newAchievements().length, 0);
  record("dam", "menang", 2);
  assert.deepEqual(newAchievements().map((a) => a.id), ["susah"]);
});

test("harian: selesai hanya jika menang di game hari ini, runtun naik antar hari", () => {
  store.clear();
  const day1 = { game: "sumo", today: "2026-12-19", yesterday: "2026-12-18" };
  record("catur", "menang", 1, day1);
  assert.equal(readStats()._harian, undefined);
  record("sumo", "menang", 1, day1);
  record("sumo", "menang", 1, day1);
  assert.equal(readStats()._harian.total, 1);
  record("sumo", "menang", 1, { game: "sumo", today: "2026-12-20", yesterday: "2026-12-19" });
  assert.equal(readStats()._harian.runtun, 2);
  record("sumo", "menang", 1, { game: "sumo", today: "2026-12-23", yesterday: "2026-12-22" });
  assert.equal(readStats()._harian.runtun, 1);
  assert.ok(earned(readStats()).includes("harian"));
});
