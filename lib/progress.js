// Local progress: achievements and a daily challenge, all derived from the record book.
import { readStats, totals } from "./stats.js";
import { games } from "./games.js";

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Everyone gets the same game on the same day.
export function dailyGame(day = today()) {
  let h = 2166136261;
  for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return games[h % games.length];
}

export const ACHIEVEMENTS = [
  { id: "pertama", name: "Kemenangan pertama", desc: "Menang sekali melawan bot.", test: (a) => totals(a).menang >= 1 },
  { id: "sepuluh", name: "Sepuluh kemenangan", desc: "Menang 10 kali melawan bot.", test: (a) => totals(a).menang >= 10 },
  { id: "lima", name: "Lima beruntun", desc: "Menang 5 kali berturut-turut di satu game.", test: (a) => Object.values(a).some((g) => g.terbaik >= 5) },
  { id: "penjelajah", name: "Penjelajah", desc: "Menamatkan pertandingan di 10 game berbeda.", test: (a) => Object.keys(a).filter((k) => !k.startsWith("_")).length >= 10 },
  { id: "susah", name: "Jagoan", desc: "Menang melawan bot di tingkat Susah.", test: (a) => Object.values(a).some((g) => g.susah >= 1) },
  { id: "harian", name: "Rajin", desc: "Selesaikan tantangan harian.", test: (a) => (a._harian?.total || 0) >= 1 },
  { id: "tigahari", name: "Tiga hari berturut", desc: "Selesaikan tantangan harian 3 hari berturut-turut.", test: (a) => (a._harian?.runtun || 0) >= 3 },
];

export const earned = (all = readStats()) => ACHIEVEMENTS.filter((a) => a.test(all)).map((a) => a.id);

const SEEN = "pencapaian";
// Returns achievements earned since the last call, and remembers them.
export function newAchievements() {
  let seen = [];
  try { seen = JSON.parse(localStorage.getItem(SEEN)) || []; } catch {}
  const now = earned();
  const fresh = ACHIEVEMENTS.filter((a) => now.includes(a.id) && !seen.includes(a.id));
  if (fresh.length) { try { localStorage.setItem(SEEN, JSON.stringify(now)); } catch {} }
  return fresh;
}

export function dailyStatus(all = readStats(), day = today()) {
  const h = all._harian || {};
  return { game: dailyGame(day), done: h.terakhir === day, runtun: h.runtun || 0, total: h.total || 0 };
}
