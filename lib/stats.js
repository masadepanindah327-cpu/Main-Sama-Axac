// Local record book: wins, losses and draws per game against the bot.
const KEY = "rekor";

export function readStats() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export function record(id, result, levelIndex = 1, day = null) {
  if (!["menang", "kalah", "seri"].includes(result)) return;
  const all = readStats();
  const now = all[id] || { menang: 0, kalah: 0, seri: 0, runtun: 0, terbaik: 0, susah: 0 };
  now[result] += 1;
  now.runtun = result === "menang" ? now.runtun + 1 : 0;
  now.terbaik = Math.max(now.terbaik, now.runtun);
  if (result === "menang" && levelIndex === 2) now.susah = (now.susah || 0) + 1;
  all[id] = now;
  // The daily challenge: win the game of the day, and keep a streak across days.
  if (result === "menang" && day && day.game === id && all._harian?.terakhir !== day.today) {
    const h = all._harian || { runtun: 0, total: 0 };
    h.runtun = h.terakhir === day.yesterday ? h.runtun + 1 : 1;
    h.total += 1; h.terakhir = day.today;
    all._harian = h;
  }
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {}
  return now;
}

export function totals(all = readStats()) {
  return Object.entries(all).filter(([k]) => !k.startsWith("_")).map(([, g]) => g).reduce((t, g) => ({ menang: t.menang + g.menang, kalah: t.kalah + g.kalah, seri: t.seri + g.seri }), { menang: 0, kalah: 0, seri: 0 });
}
