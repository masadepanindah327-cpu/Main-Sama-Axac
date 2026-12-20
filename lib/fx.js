// Game-feel engine: particles, floating text, screen shake, hit-stop, springs and a
// per-character puppet state. Pure data and math; canvas drawing lives in components/play/puppet.js.
// `rand` is injectable so tests are deterministic.

export function createFx(rand = Math.random) {
  return { rand, parts: [], pops: [], rings: [], shakeA: 0, shakeT: 0, freeze: 0, flash: 0, flashColor: "#fff" };
}

const pick = (list, r) => list[Math.floor(r * list.length) % list.length];

// Radial burst. Every option has a default so a bare call already looks fine.
export function burst(fx, x, y, o = {}) {
  const { n = 12, colors = ["#fff"], speed = 1, life = 0.5, size = 4, gravity = 0, spread = Math.PI * 2, angle = 0, shape = "dot", drag = 1.5 } = o;
  for (let k = 0; k < n; k++) {
    const a = angle + (fx.rand() - 0.5) * spread, v = speed * (0.35 + fx.rand() * 0.9);
    fx.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * (0.6 + fx.rand() * 0.6), max: life, size: size * (0.6 + fx.rand() * 0.8), color: pick(colors, fx.rand()), gravity, drag, shape, rot: fx.rand() * 6, vr: (fx.rand() - 0.5) * 12 });
  }
}

export const ring = (fx, x, y, o = {}) => fx.rings.push({ x, y, r: o.from || 0, to: o.to || 30, life: o.life || 0.35, max: o.life || 0.35, color: o.color || "#fff", width: o.width || 4 });

// Floating text such as "+1". It rises, then fades.
export const pop = (fx, x, y, text, color = "#fff", size = 18) => fx.pops.push({ x, y, text, color, size, life: 0.8, max: 0.8 });

export function shake(fx, amount, seconds = 0.25) { fx.shakeA = Math.max(fx.shakeA, amount); fx.shakeT = Math.max(fx.shakeT, seconds); }
export const hitstop = (fx, seconds) => { fx.freeze = Math.max(fx.freeze, seconds); };
export const flash = (fx, color = "#fff", power = 0.35) => { fx.flash = Math.max(fx.flash, power); fx.flashColor = color; };

// Advance effects. Returns how much game time should pass: 0 while a hit-stop is active.
export function stepFx(fx, dt) {
  for (let k = fx.parts.length - 1; k >= 0; k--) {
    const p = fx.parts[k];
    p.life -= dt;
    if (p.life <= 0) { fx.parts.splice(k, 1); continue; }
    const d = Math.max(0, 1 - p.drag * dt);
    p.vx *= d; p.vy = p.vy * d + p.gravity * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
  }
  for (let k = fx.pops.length - 1; k >= 0; k--) { const p = fx.pops[k]; p.life -= dt; p.y -= dt * 28; if (p.life <= 0) fx.pops.splice(k, 1); }
  for (let k = fx.rings.length - 1; k >= 0; k--) { const r = fx.rings[k]; r.life -= dt; if (r.life <= 0) fx.rings.splice(k, 1); }
  fx.shakeT = Math.max(0, fx.shakeT - dt);
  if (fx.shakeT === 0) fx.shakeA = 0;
  fx.flash = Math.max(0, fx.flash - dt * 2.2);
  if (fx.freeze > 0) { fx.freeze = Math.max(0, fx.freeze - dt); return 0; }
  return 1;
}

// Screen shake offset in pixels, fading out as the timer runs down.
export function shakeOffset(fx, size = 1) {
  if (fx.shakeT <= 0) return [0, 0];
  const k = Math.min(1, fx.shakeT / 0.25) * fx.shakeA * size;
  return [(fx.rand() - 0.5) * 2 * k, (fx.rand() - 0.5) * 2 * k];
}

// Critically underdamped spring used for squash, stretch and pops.
export function spring(s, target, dt, stiff = 220, damp = 13) {
  s.v += (target - s.x) * stiff * dt;
  s.v *= Math.max(0, 1 - damp * dt);
  s.x += s.v * dt;
  return s.x;
}

// One puppet per character on screen. It turns raw positions into walk phase, squash,
// blinking and an occasional emote, so every game animates characters the same way.
export function createPuppet(rand = Math.random) {
  return { rand, x: null, y: null, speed: 0, face: 1, phase: 0, t: 0, sx: { x: 1, v: 0 }, sy: { x: 1, v: 0 }, hop: { x: 0, v: 0 }, blink: 2 + rand() * 3, blinking: 0, emote: null, emoteT: 0, idle: 4 + rand() * 4, lookX: 0, lookY: 0 };
}

export function stepPuppet(p, x, y, dt) {
  if (p.x === null) { p.x = x; p.y = y; }
  const dx = x - p.x, dy = y - p.y;
  const v = dt > 0 ? Math.hypot(dx, dy) / dt : 0;
  p.speed += (v - p.speed) * Math.min(1, dt * 10);
  if (Math.abs(dx) > 0.01) p.face = dx > 0 ? 1 : -1;
  if (v > 1) { p.lookX += ((dx / (v * dt)) - p.lookX) * Math.min(1, dt * 12); p.lookY += ((dy / (v * dt)) - p.lookY) * Math.min(1, dt * 12); }
  p.x = x; p.y = y; p.t += dt;
  p.phase += dt * (3 + Math.min(p.speed, 400) * 0.03);
  // Stretch along motion, squash when idle, springing back smoothly.
  const stretch = Math.min(0.22, p.speed * 0.0006);
  spring(p.sx, 1 + stretch, dt); spring(p.sy, 1 - stretch * 0.7, dt);
  spring(p.hop, 0, dt, 260, 12);
  p.blink -= dt;
  if (p.blink <= 0) { p.blinking = 0.12; p.blink = 2 + p.rand() * 3.5; }
  if (p.blinking > 0) p.blinking -= dt;
  if (p.emoteT > 0) { p.emoteT -= dt; if (p.emoteT <= 0) p.emote = null; }
  else if (v < 8) { p.idle -= dt; if (p.idle <= 0) { p.idle = 5 + p.rand() * 6; setEmote(p, pick(["zzz", "?", "note"], p.rand())); } }
  return p;
}

export function setEmote(p, kind, seconds = 1.2) { p.emote = kind; p.emoteT = seconds; }
// Landing or being hit: squash flat, then spring back.
export function squash(p, amount = 0.35) { p.sx.x = 1 + amount; p.sy.x = 1 - amount; p.sx.v = 0; p.sy.v = 0; }
export function jump(p, power = 9) { p.hop.v = -power * 60; }
