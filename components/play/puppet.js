// Canvas drawing for the game-feel engine: full-body characters and effects.
import { CAST, INK } from "../../lib/cast";
import { drawHead } from "./arena";
import { shakeOffset } from "../../lib/fx";

const blob = (ctx, x, y, rx, ry, color, edge = true) => {
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, 7); ctx.fill();
  if (edge) { ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, rx * 0.16); ctx.stroke(); }
};

// Each species gets its own tail or wings, drawn behind the body. `w` is the wag angle.
const TAIL = {
  kucing: (c, s, col, w) => { c.strokeStyle = INK; c.lineWidth = s * 0.17; c.lineCap = "round"; c.beginPath(); c.moveTo(-s * 0.2, s * 0.32); c.quadraticCurveTo(-s * 0.62, s * 0.3 + w * s * 0.1, -s * 0.5, -s * 0.04 + w * s * 0.18); c.stroke(); c.strokeStyle = col; c.lineWidth = s * 0.1; c.stroke(); },
  rubah: (c, s, col, w) => { c.save(); c.translate(-s * 0.3, s * 0.3); c.rotate(-0.7 + w * 0.3); blob(c, -s * 0.12, 0, s * 0.3, s * 0.12, col); blob(c, -s * 0.36, 0, s * 0.1, s * 0.09, "#fff", false); c.restore(); },
  ayam: (c, s, col, w) => { for (const a of [-0.5, 0, 0.5]) { c.save(); c.translate(-s * 0.22, s * 0.26); c.rotate(-1.9 + a + w * 0.12); blob(c, 0, -s * 0.16, s * 0.07, s * 0.2, a ? "#ef4444" : "#fb923c"); c.restore(); } },
  kelinci: (c, s) => blob(c, -s * 0.3, s * 0.34, s * 0.1, s * 0.1, "#fff"),
  babi: (c, s, col, w) => { c.strokeStyle = INK; c.lineWidth = s * 0.06; c.lineCap = "round"; c.beginPath(); c.arc(-s * 0.32, s * 0.3, s * 0.07 + w * s * 0.01, 0.3, 5.2); c.stroke(); },
  tikus: (c, s, col, w) => { c.strokeStyle = "#fda4af"; c.lineWidth = s * 0.05; c.lineCap = "round"; c.beginPath(); c.moveTo(-s * 0.24, s * 0.4); c.bezierCurveTo(-s * 0.6, s * 0.5 + w * s * 0.1, -s * 0.4, s * 0.1, -s * 0.62, s * 0.18 + w * s * 0.15); c.stroke(); },
  singa: (c, s, col, w) => { c.strokeStyle = INK; c.lineWidth = s * 0.05; c.lineCap = "round"; c.beginPath(); c.moveTo(-s * 0.2, s * 0.36); c.quadraticCurveTo(-s * 0.5, s * 0.4 + w * s * 0.08, -s * 0.46, s * 0.14); c.stroke(); blob(c, -s * 0.46, s * 0.12, s * 0.07, s * 0.07, "#a16207"); },
  bebek: (c, s, col, w) => { blob(c, -s * 0.3, s * 0.28 + w * s * 0.02, s * 0.12, s * 0.07, col); },
  kodok: () => {},
  panda: (c, s) => blob(c, -s * 0.28, s * 0.36, s * 0.06, s * 0.06, "#fff"),
  pinguin: (c, s, col, w) => { blob(c, -s * 0.3, s * 0.2 + w * s * 0.02, s * 0.1, s * 0.2, "#475569"); },
  koala: () => {},
};

// Little speech-bubble style emotes above the head.
function emoteMark(ctx, kind, x, y, s, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 6) * s * 0.02);
  ctx.font = `700 ${s * 0.3}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.lineJoin = "round"; ctx.lineWidth = s * 0.07; ctx.strokeStyle = INK; ctx.fillStyle = "#fde047";
  const text = kind === "note" ? "♪" : kind;
  ctx.strokeText(text, 0, 0); ctx.fillText(text, 0, 0);
  ctx.restore();
}

// Full-body character. (x, y) is the point on the ground between the feet; `size` is the head width.
// `st` is a puppet from lib/fx.js and supplies walk phase, squash, facing and blink.
export function drawPuppet(ctx, who, x, y, size, st, o = {}) {
  const { mood = "biasa", alpha = 1, spin = 0, shadow = true } = o;
  const s = size, moving = Math.min(1, st.speed / 140), sw = Math.sin(st.phase * 2);
  const hopY = st.hop.x, bob = Math.sin(st.t * 3) * s * 0.012 * (1 - moving) + Math.abs(sw) * s * 0.05 * moving;
  const col = CAST[who].color, id = CAST[who].id;
  ctx.save(); ctx.globalAlpha *= alpha;
  if (shadow) { ctx.fillStyle = "rgba(0,0,0,.28)"; const k = 1 - Math.min(0.5, Math.max(0, -hopY) / (s * 0.6)); ctx.beginPath(); ctx.ellipse(x, y + s * 0.02, s * 0.36 * k, s * 0.1 * k, 0, 0, 7); ctx.fill(); }
  ctx.translate(x, y + hopY); if (spin) ctx.rotate(spin);
  // Squash and stretch pivots on the feet, and the whole body mirrors to face its motion.
  ctx.scale(st.face * st.sx.x, st.sy.x);
  const footLift = (k) => Math.max(0, Math.sin(st.phase * 2 + k * Math.PI)) * s * 0.1 * moving;
  const wag = Math.sin(st.t * (4 + moving * 8));
  TAIL[id]?.(ctx, s, col, wag);
  // Feet, then body, arms, head: the head sits on the body with a small delay-free bob.
  for (const k of [0, 1]) blob(ctx, (k ? 1 : -1) * s * 0.17, -s * 0.06 - footLift(k), s * 0.13, s * 0.08, id === "pinguin" || id === "bebek" ? "#f59e0b" : col);
  const by = -s * 0.34 - bob;
  blob(ctx, 0, by, s * 0.27, s * 0.3, col);
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, by, s * 0.27, s * 0.3, 0, 0, 7); ctx.clip();
  ctx.fillStyle = id === "pinguin" ? "#f8fafc" : "rgba(255,255,255,.34)"; ctx.beginPath(); ctx.ellipse(0, by + s * 0.1, s * 0.17, s * 0.19, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.13)"; ctx.fillRect(-s * 0.3, by + s * 0.17, s * 0.6, s * 0.2);
  ctx.restore();
  for (const k of [-1, 1]) blob(ctx, k * s * 0.3, by + s * 0.02 + (moving ? sw * k * s * 0.08 : Math.sin(st.t * 2.4 + k) * s * 0.012), s * 0.08, s * 0.1, id === "panda" ? "#111827" : col);
  const mood2 = mood === "biasa" && st.blinking > 0 ? "kedip" : mood;
  const look = [st.lookX * st.face, st.lookY];
  drawHead(ctx, who, 0, by - s * 0.42 - bob * 0.5, s, mood2, look);
  if (st.emote) emoteMark(ctx, st.emote, 0, by - s * 1.0, s, st.t);
  ctx.restore();
}

// Effects. Call fxBegin before drawing the world (applies screen shake) and fxEnd after.
export function fxBegin(ctx, fx, size) { ctx.save(); const [dx, dy] = shakeOffset(fx, size / 300); ctx.translate(dx, dy); }
export function fxEnd(ctx, fx, size) {
  drawFx(ctx, fx);
  ctx.restore();
  if (fx.flash > 0.01) { ctx.globalAlpha = Math.min(0.5, fx.flash); ctx.fillStyle = fx.flashColor; ctx.fillRect(0, 0, size, size); ctx.globalAlpha = 1; }
}

export function drawFx(ctx, fx) {
  for (const r of fx.rings) {
    const k = 1 - r.life / r.max;
    ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.color; ctx.lineWidth = r.width * (1 - k * 0.6);
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r + (r.to - r.r) * k, 0, 7); ctx.stroke();
  }
  for (const p of fx.parts) {
    const k = Math.max(0, p.life / p.max);
    ctx.globalAlpha = Math.min(1, k * 1.8); ctx.fillStyle = p.color;
    if (p.shape === "square") { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6); ctx.restore(); }
    else if (p.shape === "star") {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? p.size * 0.4 : p.size; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.fill(); ctx.restore();
    } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.4 + k * 0.6), 0, 7); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  for (const p of fx.pops) {
    const k = p.life / p.max;
    ctx.globalAlpha = Math.min(1, k * 2); ctx.font = `800 ${p.size * (k > 0.8 ? 1 + (k - 0.8) * 2 : 1)}px system-ui, sans-serif`;
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(p.text, p.x, p.y); ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}
