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
      draw(ctx, size, world, cam, puffs);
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
      <button className="plain" onClick={() => setPaused(!paused)}>{paused ? "Lanjutkan" : "Jeda"}</button>
      <div className={`sticks n${humans}`}>
        {names.slice(0, humans).map((n, i) => (
          <Stick key={i} who={i} name={n} onChange={(v) => { sticks.current[i] = v; }} />
        ))}
      </div>
    </div>
  );
}
