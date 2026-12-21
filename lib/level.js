// One shared difficulty setting that every bot reads when it decides.
// "Adaptif" starts in the middle and moves with how the player does: two wins raise it, a loss lowers it.
export const LEVELS = ["Mudah", "Sedang", "Susah", "Adaptif"];
const ADAPTIVE = 3;
const browser = typeof localStorage !== "undefined";
// New players start on Mudah. Adaptif is opt-in.
let level = browser ? 0 : 1;
// Adaptive starts gentle: a new player meets the easy bots first and moves up by winning.
let heat = 0.4;
try {
  const saved = localStorage.getItem("tingkat");
  if (LEVELS.includes(saved)) level = LEVELS.indexOf(saved);
  const h = parseFloat(localStorage.getItem("adaptif"));
  if (h >= 0 && h <= 2) heat = h;
} catch {}
export const getLevel = () => level;
// The level the bots actually play at: 0 to 2.
export const effective = () => (level === ADAPTIVE ? Math.round(heat) : level);
export function setLevel(n) {
  level = n;
  try { localStorage.setItem("tingkat", LEVELS[n]); } catch {}
}
export function adapt(result) {
  if (level !== ADAPTIVE) return;
  if (result === "menang") heat = Math.min(2, heat + 0.34);
  else if (result === "kalah") heat = Math.max(0, heat - 1);
  try { localStorage.setItem("adaptif", String(heat)); } catch {}
}
export const byLevel = (easy, normal, hard) => [easy, normal, hard][effective()];
