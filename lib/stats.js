// Local record book: wins, losses and draws per game against the bot.
const KEY = "rekor";

export function readStats() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export function record(id, result) {
  if (!["menang", "kalah", "seri"].includes(result)) return;
  const all = readStats();
  const now = all[id] || { menang: 0, kalah: 0, seri: 0, runtun: 0, terbaik: 0 };
  now[result] += 1;
  now.runtun = result === "menang" ? now.runtun + 1 : 0;
  now.terbaik = Math.max(now.terbaik, now.runtun);
  all[id] = now;
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {}
  return now;
}

export function totals(all = readStats()) {
  return Object.values(all).reduce((t, g) => ({ menang: t.menang + g.menang, kalah: t.kalah + g.kalah, seri: t.seri + g.seri }), { menang: 0, kalah: 0, seri: 0 });
}
