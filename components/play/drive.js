"use client";
import { dprCap } from "../../lib/dpr.js";
import { useEffect, useRef, useState } from "react";
import { createDrive, stepDrive, driveBot, progress, TRACKS, trackById, LAPS } from "../../lib/drive";
import { CAST } from "../../lib/cast";
import { drawHead } from "./arena";
import { Head } from "../pieces";
import { sfx } from "../../lib/sound";

const THEMES = {
  taman: { ground: "#2f8f4e", ground2: "#3aa35c", edge: ["#f4f8ff", "#dc2626"], road: "#2b3a55", dash: "#8fa3c8", deco: "pohon" },
  gurun: { ground: "#d9a45b", ground2: "#e6b873", edge: ["#fff7e0", "#c2410c"], road: "#4a3b32", dash: "#d9c3a5", deco: "kaktus" },
  salju: { ground: "#dbe9f6", ground2: "#eef5fc", edge: ["#ffffff", "#38bdf8"], road: "#5b7089", dash: "#e2edf8", deco: "cemara" },
};

// Scenery is placed once per track, away from the road, from a fixed seed so it never flickers.
const scenery = new Map();
function sceneryFor(track) {
  if (scenery.has(track.id)) return scenery.get(track.id);
  let seed = track.id.length * 7919;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const items = [];
  for (let tries = 0; tries < 900 && items.length < 46; tries++) {
    const x = (rnd() * 2 - 1) * 1.45, y = (rnd() * 2 - 1) * 1.45;
    if (track.pts.some((p, i) => i % 4 === 0 && (p.x - x) ** 2 + (p.y - y) ** 2 < (track.half + 0.1) ** 2)) continue;
    items.push({ x, y, k: 0.7 + rnd() * 0.7 });
  }
  scenery.set(track.id, items);
  return items;
}

function drawScenery(ctx, kind, x, y, r) {
  ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.beginPath(); ctx.ellipse(x + r * 0.25, y + r * 0.45, r * 0.9, r * 0.4, 0, 0, 7); ctx.fill();
  if (kind === "kaktus") {
    ctx.fillStyle = "#3f8f4a"; ctx.strokeStyle = "#1f5a2d"; ctx.lineWidth = 2;
    for (const [dx, dy, w, h] of [[-0.18, -0.9, 0.36, 1.5], [-0.75, -0.45, 0.28, 0.7], [0.5, -0.6, 0.28, 0.8]]) {
      ctx.beginPath(); ctx.roundRect(x + dx * r, y + dy * r, w * r, h * r, r * 0.16); ctx.fill(); ctx.stroke();
    }
  } else if (kind === "cemara") {
    for (const [dy, w] of [[-1.5, 0.7], [-0.95, 1], [-0.4, 1.3]]) {
      ctx.fillStyle = "#2f7d5b"; ctx.beginPath(); ctx.moveTo(x, y + dy * r); ctx.lineTo(x + w * r, y + (dy + 0.9) * r); ctx.lineTo(x - w * r, y + (dy + 0.9) * r); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(x, y + dy * r); ctx.lineTo(x + w * r * 0.45, y + (dy + 0.4) * r); ctx.lineTo(x - w * r * 0.45, y + (dy + 0.4) * r); ctx.fill();
    }
  } else {
    ctx.fillStyle = "#6b4423"; ctx.fillRect(x - r * 0.12, y - r * 0.2, r * 0.24, r * 0.7);
    ctx.fillStyle = "#1f8f4a"; ctx.beginPath(); ctx.arc(x, y - r * 0.7, r * 0.85, 0, 7); ctx.fill();
    ctx.fillStyle = "#4ade80"; ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.95, r * 0.35, 0, 7); ctx.fill();
  }
}

function drawCar(ctx, i, c, unit, mood) {
  const L = unit * 0.1, W = unit * 0.058;
  ctx.save(); ctx.translate(c.x * unit, c.y * unit); ctx.rotate(c.a);
  ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.ellipse(1, 3, L * 0.62, W * 0.7, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#10131c";
  for (const [dx, dy] of [[0.28, -0.5], [0.28, 0.5], [-0.28, -0.5], [-0.28, 0.5]]) ctx.fillRect(dx * L - L * 0.12, dy * W * 1.7 - W * 0.14, L * 0.24, W * 0.28);
  ctx.fillStyle = CAST[i].color; ctx.strokeStyle = "#0b1730"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-L / 2, -W / 2, L, W, W * 0.35); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(-L * 0.1, -W * 0.38, L * 0.34, W * 0.76);
  ctx.fillStyle = "#fde68a"; ctx.fillRect(L * 0.42, -W * 0.4, L * 0.07, W * 0.22); ctx.fillRect(L * 0.42, W * 0.18, L * 0.07, W * 0.22);
  ctx.restore();
  ctx.save(); ctx.translate(c.x * unit, c.y * unit); drawHead(ctx, i, 0, -unit * 0.012, unit * 0.075, mood); ctx.restore();
}

function draw(ctx, size, w, cam, puffs) {
  const th = THEMES[w.track.id], { pts, half } = w.track;
  const unit = size * 0.42 * cam.zoom;
  ctx.fillStyle = th.ground; ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2 - cam.x * unit, size / 2 - cam.y * unit);
  // Ground stripes so motion reads when the camera follows.
  ctx.fillStyle = th.ground2;
  const step = unit * 0.5, x0 = Math.floor((cam.x * unit - size / 2) / step) * step, y0 = Math.floor((cam.y * unit - size / 2) / step) * step;
  for (let gx = x0; gx < cam.x * unit + size / 2 + step; gx += step) for (let gy = y0; gy < cam.y * unit + size / 2 + step; gy += step) if (((gx / step) + (gy / step)) & 1) ctx.fillRect(gx, gy, step, step);
  for (const s of sceneryFor(w.track)) drawScenery(ctx, th.deco, s.x * unit, s.y * unit, unit * 0.075 * s.k);
  const loop = (width, color, dash = []) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.setLineDash(dash);
    ctx.beginPath(); pts.forEach((p) => ctx.lineTo(p.x * unit, p.y * unit)); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
  };
  const kerb = unit * 0.045;
  loop(half * 2 * unit + kerb * 2, th.edge[0]); loop(half * 2 * unit + kerb * 2, th.edge[1], [unit * 0.05, unit * 0.05]);
  loop(half * 2 * unit, th.road); loop(2, th.dash, [unit * 0.04, unit * 0.05]);
  // Start line.
  const s = pts[0], cell = unit * 0.026;
  ctx.save(); ctx.translate(s.x * unit, s.y * unit); ctx.rotate(s.angle);
  for (let k = 0; k < 8; k++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (k + j) % 2 ? "#05070d" : "#fff"; ctx.fillRect(-cell + j * cell, -half * unit + k * (half * 2 * unit) / 8, cell, (half * 2 * unit) / 8); }
  ctx.restore();
  for (const p of puffs) { ctx.globalAlpha = p.life * 1.6; ctx.fillStyle = th.deco === "cemara" ? "#fff" : "#e5e7eb"; ctx.beginPath(); ctx.arc(p.x * unit, p.y * unit, unit * 0.02 * (2 - p.life * 2), 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  w.cars.forEach((c, i) => drawCar(ctx, i, c, unit, c.off ? "pusing" : w.winner === i ? "senang" : Math.hypot(c.vx, c.vy) > 0.9 ? "fokus" : "biasa"));
  ctx.restore();
}


// First-person and chase cameras. The track is a list of centre points, so the road is projected segment by segment
// (far to near) onto a perspective view. Scenery and rival cars are billboards sorted by depth.
const NEAR = 0.03;
function drawPov(ctx, W, H, w, me, mode, cam, mood) {
  const th = THEMES[w.track.id], { pts, half } = w.track, N = pts.length, c = w.cars[me];
  const back = mode === "kokpit" ? 0 : 0.17, camH = mode === "kokpit" ? 0.028 : 0.07;
  const ca = Math.cos(cam.a), sa = Math.sin(cam.a);
  const cx = cam.x - ca * back, cy = cam.y - sa * back;
  const F = W * 0.62, hor = H * (mode === "kokpit" ? 0.44 : 0.4);
  const sky = ctx.createLinearGradient(0, 0, 0, hor);
  sky.addColorStop(0, th.deco === "cemara" ? "#9ec5e8" : "#4aa8f0"); sky.addColorStop(1, th.deco === "kaktus" ? "#ffd9a0" : "#d6ecff");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hor + 1);
  ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.arc(W * 0.78, hor * 0.4, W * 0.05, 0, 7); ctx.fill();
  ctx.fillStyle = th.ground; ctx.fillRect(0, hor, W, H - hor);
  const proj = (x, y) => { const dx = x - cx, dy = y - cy, z = dx * ca + dy * sa, lx = -dx * sa + dy * ca; return { z, lx }; };
  const scr = (lx, z) => [W / 2 + (lx / z) * F, hor + (camH / z) * F];
  // Clip an edge to the near plane, then project both ends.
  const edge = (a, b) => {
    if (a.z < NEAR && b.z < NEAR) return null;
    let p = a, q = b;
    if (a.z < NEAR) { const t = (NEAR - a.z) / (b.z - a.z); p = { z: NEAR, lx: a.lx + (b.lx - a.lx) * t }; }
    else if (b.z < NEAR) { const t = (NEAR - b.z) / (a.z - b.z); q = { z: NEAR, lx: b.lx + (a.lx - b.lx) * t }; }
    return [scr(p.lx, p.z), scr(q.lx, q.z)];
  };
  const quad = (A, B, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(A[0][0], A[0][1]); ctx.lineTo(A[1][0], A[1][1]); ctx.lineTo(B[1][0], B[1][1]); ctx.lineTo(B[0][0], B[0][1]); ctx.closePath(); ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.stroke(); };
  const side = (i, k) => { const p = pts[(i + N) % N]; return proj(p.x - Math.sin(p.angle) * k, p.y + Math.cos(p.angle) * k); };
  const kerb = half + 0.035;
  for (let d = 78; d >= -10; d--) {
    const i = c.idx + d, j = i + 1, band = ((i >> 2) & 1) === 0;
    const gl = edge(side(i, 5), side(j, 5)), gr = edge(side(i, -5), side(j, -5));
    if (gl && gr) { ctx.fillStyle = band ? th.ground : th.ground2; const y1 = gl[0][1], y2 = gl[1][1]; ctx.fillRect(0, Math.min(y1, y2), W, Math.abs(y2 - y1) + 1); }
    const kl = edge(side(i, kerb), side(j, kerb)), kr = edge(side(i, -kerb), side(j, -kerb));
    const rl = edge(side(i, half), side(j, half)), rr = edge(side(i, -half), side(j, -half));
    if (rl && rr) quad(rl, rr, band ? th.road : "#33445f");
    // Kerbs are two strips beside the road. A full-width kerb quad under the road leaves hairlines across it.
    if (kl && rl) quad(kl, rl, band ? th.edge[0] : th.edge[1]);
    if (kr && rr) quad(rr, kr, band ? th.edge[0] : th.edge[1]);
    const ml = edge(side(i, 0.006), side(j, 0.006)), mr = edge(side(i, -0.006), side(j, -0.006));
    if (ml && mr && ((i >> 1) & 1) === 0) quad(ml, mr, th.dash);
  }
  // Billboards: scenery and rival cars together, far to near.
  const list = [];
  for (const sc of sceneryFor(w.track)) { const q = proj(sc.x, sc.y); if (q.z > 0.06 && q.z < 1.7) list.push({ q, k: sc.k, kind: "s" }); }
  w.cars.forEach((o, j) => { if (j === me && mode === "kokpit") return; const q = proj(o.x, o.y); if (q.z > 0.05) list.push({ q, j, o, kind: "c" }); });
  list.sort((a, b) => b.q.z - a.q.z);
  for (const it of list) {
    const [sx, sy] = scr(it.q.lx, it.q.z), u = F / it.q.z;
    if (sx < -W * 0.3 || sx > W * 1.3) continue;
    if (it.kind === "s") drawScenery(ctx, th.deco, sx, sy, 0.075 * it.k * u);
    else {
      const bw = 0.074 * u, bh = 0.036 * u;
      ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(sx, sy, bw * 0.62, bh * 0.28, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#10131c"; ctx.fillRect(sx - bw * 0.58, sy - bh * 0.55, bw * 0.2, bh * 0.55); ctx.fillRect(sx + bw * 0.38, sy - bh * 0.55, bw * 0.2, bh * 0.55);
      ctx.fillStyle = CAST[it.j].color; ctx.strokeStyle = "#0b1730"; ctx.lineWidth = Math.max(1, u * 0.002);
      ctx.beginPath(); ctx.roundRect(sx - bw / 2, sy - bh * 1.15, bw, bh * 0.95, bh * 0.25); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(sx - bw * 0.36, sy - bh * 1.02, bw * 0.72, bh * 0.28);
      ctx.fillStyle = "#ef4444"; ctx.fillRect(sx - bw * 0.46, sy - bh * 0.5, bw * 0.16, bh * 0.14); ctx.fillRect(sx + bw * 0.3, sy - bh * 0.5, bw * 0.16, bh * 0.14);
      ctx.save(); ctx.translate(sx, sy - bh * 1.55); drawHead(ctx, it.j, 0, 0, 0.07 * u, it.j === me ? mood : "biasa"); ctx.restore();
    }
  }
  if (mode === "kokpit") {
    const g = ctx.createLinearGradient(0, H * 0.78, 0, H); g.addColorStop(0, CAST[me].color); g.addColorStop(1, "#05070d");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H * 0.9); ctx.quadraticCurveTo(W / 2, H * 0.74, W, H * 0.9); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = `700 ${Math.round(W * 0.05)}px "Russo One", system-ui, sans-serif`; ctx.textAlign = "center";
    ctx.fillText(`${Math.round(Math.hypot(c.vx, c.vy) * 200)} km/j`, W / 2, H * 0.96);
  }
  // Speed streaks at the edges sell the sense of speed.
  const sp = Math.hypot(c.vx, c.vy);
  if (sp > 0.7) { ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.5, (sp - 0.7) * 1.4)})`; ctx.lineWidth = 2; for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283 + w.t * 3, r0 = W * 0.36, r1 = W * (0.5 + 0.1 * ((k * 7) % 3)); ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * r0, hor + Math.sin(a) * r0 * 0.5); ctx.lineTo(W / 2 + Math.cos(a) * r1, hor + Math.sin(a) * r1 * 0.5); ctx.stroke(); } }
}

// Corner minimap: the whole track outline with a dot per car, so the camera zoom never hides where everyone is.
function drawMini(ctx, size, w) {
  const m = size * 0.2, x0 = size - m - 8, y0 = 8, pad = m * 0.1, k = (m - pad * 2) / 2;
  ctx.save();
  ctx.fillStyle = "rgba(5,10,24,.55)"; ctx.beginPath(); ctx.roundRect(x0, y0, m, m, 10); ctx.fill();
  ctx.translate(x0 + m / 2, y0 + m / 2);
  ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 3; ctx.lineJoin = "round";
  ctx.beginPath(); w.track.pts.forEach((p) => ctx.lineTo(p.x * k, p.y * k)); ctx.closePath(); ctx.stroke();
  const s = w.track.pts[0]; ctx.fillStyle = "#fff"; ctx.fillRect(s.x * k - 2, s.y * k - 4, 4, 8);
  w.cars.forEach((c, i) => { ctx.fillStyle = CAST[i].color; ctx.strokeStyle = "#0b1730"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(c.x * k, c.y * k, 4.5, 0, 7); ctx.fill(); ctx.stroke(); });
  ctx.restore();
}

const clockText = (t) => (t == null ? "-" : `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`);

// A thumb stick: push left or right to steer, pull down to brake.
export function Stick({ who, name, onChange, disabled, hint }) {
  const base = useRef(null), [knob, setKnob] = useState([0, 0]);
  function move(e) {
    const r = base.current.getBoundingClientRect(), rad = r.width / 2;
    let dx = e.clientX - (r.left + rad), dy = e.clientY - (r.top + rad);
    const d = Math.hypot(dx, dy);
    if (d > rad) { dx = (dx / d) * rad; dy = (dy / d) * rad; }
    setKnob([dx, dy]);
    onChange({ x: Math.abs(dx / rad) < 0.12 ? 0 : dx / rad, y: Math.abs(dy / rad) < 0.12 ? 0 : dy / rad, brake: dy / rad > 0.6 });
  }
  const release = () => { setKnob([0, 0]); onChange({ x: 0, y: 0, brake: false }); };
  return (
    <div className="stickbox" style={{ "--c": CAST[who].color }}>
      <div ref={base} className="stick" role="group" aria-label={`Joystick ${name}`} onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => { if (disabled) return; e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
        onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e); }}
        onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
        <span className="knob" style={{ transform: `translate(${knob[0]}px, ${knob[1]}px)` }}><Head who={who} className="chip" /></span>
      </div>
      <small>{hint || `${name}: geser kiri kanan untuk belok, tarik ke bawah untuk rem`}</small>
    </div>
  );
}

export default function Drive({ names, bot, onEnd }) {
  const canvas = useRef(null);
  const sticks = useRef(names.map(() => ({ x: 0, brake: false })));
  const keys = useRef({});
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [count, setCount] = useState(3);
  const [info, setInfo] = useState(names.map(() => ({ lap: 1, rank: 1 })));
  const [stats, setStats] = useState(null);
  const [kamera, setKamera] = useState("atas");
  const kameraRef = useRef("atas");
  const povOk = !!bot;
  useEffect(() => {
    let v = "atas";
    try { const saved = localStorage.getItem("kamera"); v = saved || (document.documentElement.dataset.view === "3d" ? "kejar" : "atas"); } catch {}
    kameraRef.current = v; setKamera(v);
  }, []);
  function pickCamera(v) { kameraRef.current = v; setKamera(v); try { localStorage.setItem("kamera", v); } catch {} }
  pausedRef.current = paused;
  const humans = bot ? 1 : names.length;

  useEffect(() => {
    const trackId = (() => { try { return localStorage.getItem("trek"); } catch { return null; } })();
    const world = createDrive(trackId || "taman", names.length);
    const el = canvas.current, ctx = el.getContext("2d");
    const size = el.clientWidth, ratio = dprCap();
    el.width = el.height = size * ratio;
    let frame, previous = performance.now(), waiting = 3, lastCount = 3, pool = 0, ended = false, timer;
    const puffs = [];
    const lapSeen = world.cars.map(() => -1), lapStart = world.cars.map(() => 0), best = world.cars.map(() => null), top = world.cars.map(() => 0);
    const cam = { x: 0, y: 0, zoom: bot ? 2.3 : 1 };
    const pcam = { x: 0, y: 0, a: 0, init: false };
    const follow = () => { const c = world.cars[0]; cam.x += (c.x - cam.x) * 0.18; cam.y += (c.y - cam.y) * 0.18; };
    if (bot) { cam.x = world.cars[0].x; cam.y = world.cars[0].y; }

    const readInput = (i) => {
      if (bot && i > 0) return driveBot(world, i);
      const s = sticks.current[i], k = keys.current;
      const left = i === 0 && (bot || humans === 1) ? k.a || k.arrowleft : i === 0 ? k.a : k.arrowleft;
      const right = i === 0 && (bot || humans === 1) ? k.d || k.arrowright : i === 0 ? k.d : k.arrowright;
      const down = i === 0 && (bot || humans === 1) ? k.s || k.arrowdown : i === 0 ? k.s : k.arrowdown;
      const kx = (right ? 1 : 0) - (left ? 1 : 0);
      return { x: kx || s.x, brake: s.brake || !!down };
    };

    const tick = (now) => {
      const gap = Math.min((now - previous) / 1000, 0.1);
      previous = now;
      if (!pausedRef.current) {
        if (waiting > 0) {
          waiting -= gap;
          const shown = Math.max(0, Math.ceil(waiting));
          if (shown !== lastCount) { lastCount = shown; sfx(shown ? "tick" : "go"); }
          setCount(shown);
        } else pool += gap;
        while (pool >= 1 / 60) {
          pool -= 1 / 60;
          stepDrive(world, world.cars.map((_, i) => readInput(i)));
          for (const e of world.events || []) if (e.type === "bump") sfx("clash");
          if (world.events) world.events.length = 0;
          world.cars.forEach((c, i) => {
            const sp0 = Math.hypot(c.vx, c.vy); if (sp0 > top[i]) top[i] = sp0;
            if (c.lap > lapSeen[i]) {
              if (c.lap >= 1) { const lt = world.t - lapStart[i]; if (best[i] === null || lt < best[i]) best[i] = lt; }
              lapSeen[i] = c.lap; lapStart[i] = world.t;
            }
          });
          for (const c of world.cars) {
            const sp = Math.hypot(c.vx, c.vy), slip = Math.hypot(c.vx - Math.cos(c.a) * c.speed, c.vy - Math.sin(c.a) * c.speed);
            if ((slip > 0.2 || c.off) && sp > 0.3 && puffs.length < 60) puffs.push({ x: c.x - Math.cos(c.a) * 0.04, y: c.y - Math.sin(c.a) * 0.04, life: 0.5 });
          }
          for (let k = puffs.length - 1; k >= 0; k--) { puffs[k].life -= 1 / 60; if (puffs[k].life <= 0) puffs.splice(k, 1); }
        }
      }
      if (bot) follow();
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const km = bot ? kameraRef.current : "atas";
      if (km !== "atas") {
        const me = world.cars[0];
        if (!pcam.init) { pcam.x = me.x; pcam.y = me.y; pcam.a = me.a; pcam.init = true; }
        pcam.x += (me.x - pcam.x) * 0.5; pcam.y += (me.y - pcam.y) * 0.5;
        pcam.a += Math.atan2(Math.sin(me.a - pcam.a), Math.cos(me.a - pcam.a)) * (km === "kokpit" ? 0.35 : 0.16);
        drawPov(ctx, size, size, world, 0, km, pcam, me.off ? "pusing" : world.winner === 0 ? "senang" : "fokus");
      } else draw(ctx, size, world, cam, puffs);
      drawMini(ctx, size, world);
      const order = world.cars.map((_, i) => [progress(world, i), i]).sort((a, b) => b[0] - a[0]);
      const next = world.cars.map((c, i) => ({ lap: Math.min(LAPS, Math.max(0, c.lap) + 1), rank: order.findIndex(([, j]) => j === i) + 1 }));
      setInfo((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
      if (world.winner !== undefined && !ended) {
        ended = true;
        setStats(world.cars.map((c, i) => ({ total: world.t, best: best[i], top: Math.round(top[i] * 200) })));
        timer = setTimeout(() => onEnd(world.winner), 2600);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const key = (value) => (e) => { keys.current[e.key.toLowerCase()] = value; if (e.key.startsWith("Arrow")) e.preventDefault(); };
    const down = key(true), up = key(false);
    addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", () => { keys.current = {}; });
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); removeEventListener("keydown", down); removeEventListener("keyup", up); };
  }, []);

  return (
    <div className="arena drive">
      <p className="status" role="status">{count > 0 ? `Siap-siap ${count}` : paused ? "Dijeda" : names.map((n, i) => (bot && i > 0 ? null : `${n}: posisi ${info[i].rank}, putaran ${info[i].lap} dari ${LAPS}`)).filter(Boolean).join(" | ")}</p>
      <canvas ref={canvas} role="img" aria-label="Lintasan balap setir" />
      {stats && (
        <div className="racestats" role="status">
          <b>Selesai! {names[info.findIndex((x) => x.rank === 1)] || ""} juara</b>
          <ul>{names.map((n, i) => (bot && i > 0 && false ? null : <li key={i}><span>{n}</span><span>lap terbaik {clockText(stats[i].best)}</span><span>maks {stats[i].top} km/j</span></li>))}</ul>
        </div>
      )}
      {povOk && (
        <div className="camrow" role="radiogroup" aria-label="Sudut kamera">
          {[["atas", "Dari atas"], ["kejar", "Kamera kejar"], ["kokpit", "Kokpit (POV)"]].map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={kamera === v} className={kamera === v ? "on" : ""} onClick={() => pickCamera(v)}>{l}</button>
          ))}
        </div>
      )}
      <button className="plain" onClick={() => setPaused(!paused)}>{paused ? "Lanjutkan" : "Jeda"}</button>
      <div className={`sticks n${humans}`}>
        {names.slice(0, humans).map((n, i) => (
          <Stick key={i} who={i} name={n} onChange={(v) => { sticks.current[i] = v; }} />
        ))}
      </div>
    </div>
  );
}
