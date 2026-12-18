// One shared difficulty setting that every bot reads when it decides.
export const LEVELS = ["Mudah", "Sedang", "Susah"];
let level = typeof localStorage === "undefined" ? 1 : 0;
try { const saved = localStorage.getItem("tingkat"); if (LEVELS.includes(saved)) level = LEVELS.indexOf(saved); } catch {}
export const getLevel = () => level;
export function setLevel(n) {
  level = n;
  try { localStorage.setItem("tingkat", LEVELS[n]); } catch {}
}
export const byLevel = (easy, normal, hard) => [easy, normal, hard][level];
