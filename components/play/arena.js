"use client";
import { useEffect, useRef, useState } from "react";
import { createSumo, stepSumo, sumoBot } from "../../lib/sumo";
import { createRace, stepRace, raceBot, points, pointAt, LENGTH, LAPS, PADS } from "../../lib/race";
import { CAST, INK, face } from "../../lib/cast";
import { Head } from "../pieces";
import { sfx } from "../../lib/sound";
import { byLevel } from "../../lib/level";

const KEYS = ["q", "p", "z", "m"];
// The track is taller at the top than at the bottom, so it is centred on its real bounds.
const CENTER_Y = (Math.min(...points.map((p) => p.y)) + Math.max(...points.map((p) => p.y))) / 2;

const paths = new Map();
// `look` is a direction vector for the pupils. It is snapped to a coarse grid so the Path2D cache stays small.
const snap = (v) => Math.round(Math.max(-1, Math.min(1, v || 0)) * 2) / 2;
export function drawHead(ctx, who, x, y, size, mood, look) {
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 100, size / 100);
  ctx.lineCap = ctx.lineJoin = "round";
  for (const p of face(who, mood, look ? [snap(look[0]), snap(look[1])] : undefined)) {
    if (!paths.has(p.d)) paths.set(p.d, new Path2D(p.d));
    const path = paths.get(p.d);
    if (p.fill) { ctx.fillStyle = p.fill; ctx.fill(path); }
    if (p.stroke) { ctx.strokeStyle = p.stroke; ctx.lineWidth = p.width; ctx.stroke(path); }
  }
  ctx.restore();
}

export const ball = (ctx, x, y, r, color, width = 3) => {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  if (width) { ctx.strokeStyle = INK; ctx.lineWidth = width; ctx.stroke(); }
};

// Wrestler: round body with a belt, two hands reaching where it will charge, and a head.
function wrestler(ctx, i, x, y, r, angle, pushing, mood) {
  const reach = pushing ? 1.45 : 1.12;
  for (const side of [-0.55, 0.55]) ball(ctx, x + Math.cos(angle + side) * r * reach, y + Math.sin(angle + side) * r * reach, r * 0.3, CAST[i].color);
  ball(ctx, x, y, r, CAST[i].color);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r - 1.5, 0, 7); ctx.clip();
  ctx.fillStyle = "#7f1d1d"; ctx.fillRect(x - r, y + r * 0.42, r * 2, r * 0.36);
  ctx.fillStyle = "#fef3c7"; ctx.fillRect(x - r * 0.18, y + r * 0.42, r * 0.36, r * 0.6);
  ctx.restore();
  drawHead(ctx, i, x, y - r * 0.28, r * 1.75, mood);
}

function drawSumo(ctx, size, s, input, fallen) {
  const mid = size / 2, unit = size * 0.46, R = s.radius * unit;
  // The ring: clay floor, straw rope around it, and two starting lines.
  ball(ctx, mid, mid, R, "#e8c588", 0);
  ctx.strokeStyle = "#f6e2ae"; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(mid, mid, R, 0, 7); ctx.stroke();
  ctx.strokeStyle = "#a9762f"; ctx.lineWidth = 9; ctx.setLineDash([5, 8]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = "#fff8e6";
  for (const side of [-1, 1]) ctx.fillRect(mid + side * unit * 0.12 - 3, mid - unit * 0.1, 6, unit * 0.2);
  const r = 0.14 * unit;
  s.players.forEach((p, i) => {
    const x = mid + p.x * unit, y = mid + p.y * unit;
    if (!p.alive) {
      // Someone pushed out tumbles away for a moment.
      if (!fallen[i]) { fallen[i] = { t: s.t, x, y }; sfx("fall"); fallen.hit = true; }
      const age = (s.t - fallen[i].t) / 0.6;
      if (age < 1) {
        ctx.save(); ctx.translate(fallen[i].x, fallen[i].y); ctx.rotate(age * 8);
        drawHead(ctx, i, 0, 0, r * 2 * (1 - age), "pusing");
        ctx.restore();
      }
      return;
    }
    ball(ctx, x, y + r * 0.35, r * 0.95, "rgba(60,30,0,.22)", 0);
    if (p.charge > 0.02) {
      // Charge ring fills as the dash gets stronger.
      ctx.strokeStyle = p.charge > 0.95 ? "#fde047" : CAST[i].color; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(x, y, r * 1.45, -Math.PI / 2, -Math.PI / 2 + p.charge * Math.PI * 2); ctx.stroke();
    }
    if (input[i]) for (const k of [1, 2]) ball(ctx, x - Math.cos(p.angle) * r * (1 + k * 0.45), y - Math.sin(p.angle) * r * (1 + k * 0.45), r * (0.34 - k * 0.08), "rgba(255,248,230,.85)", 0);
    wrestler(ctx, i, x, y, r, p.angle, input[i], s.winner === i ? "senang" : Math.hypot(p.x, p.y) > s.radius * 0.85 ? "kaget" : p.charge > 0.25 ? "fokus" : "biasa");
    ctx.fillStyle = INK; ctx.beginPath();
    for (const [a, d] of [[0, 2.15], [0.28, 1.7], [-0.28, 1.7]]) ctx.lineTo(x + Math.cos(p.angle + a) * r * d, y + Math.sin(p.angle + a) * r * d);
    ctx.fill();
  });
}

const rect = (ctx, x, y, w, h, r, color) => {
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
};

function car(ctx, i, size, mood) {
  const L = size * 0.082, W = size * 0.048;
  for (const x of [-L * 0.34, L * 0.3]) for (const y of [-W * 0.62, W * 0.62]) rect(ctx, x - L * 0.13, y - W * 0.17, L * 0.26, W * 0.34, 2, "#05070d");
  rect(ctx, -L / 2, -W / 2, L, W, W * 0.4, CAST[i].color);
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  rect(ctx, L * 0.14, -W * 0.34, L * 0.17, W * 0.68, 3, "#dbeafe");
  rect(ctx, -L * 0.55, -W * 0.56, L * 0.12, W * 1.12, 2, INK);
  rect(ctx, L * 0.4, -W * 0.3, L * 0.07, W * 0.18, 1, "#fff7c2");
  rect(ctx, L * 0.4, W * 0.12, L * 0.07, W * 0.18, 1, "#fff7c2");
}

function drawRace(ctx, size, race) {
  const mid = size / 2, unit = size * 0.4, count = race.cars.length;
  const at = (p, side) => [mid + p.x * unit - Math.sin(p.angle) * side, mid + (p.y - CENTER_Y) * unit + Math.cos(p.angle) * side];
  const loop = (width, color, dash = []) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.setLineDash(dash);
    ctx.beginPath(); points.forEach((p) => ctx.lineTo(...at(p, 0))); ctx.closePath(); ctx.stroke();
    ctx.setLineDash([]);
  };
  // Trees and a pond sit inside the loop.
  ball(ctx, mid + size * 0.04, mid + size * 0.1, size * 0.075, "#38a3c7", 0);
  for (const [x, y, k] of [[-0.1, -0.02, 1], [0.08, -0.08, 0.8], [-0.08, 0.14, 0.7], [0, -0.2, 0.65]]) {
    ball(ctx, mid + x * size, mid + y * size + 4, size * 0.04 * k, "rgba(0,0,0,.25)", 0);
    ball(ctx, mid + x * size, mid + y * size, size * 0.04 * k, "#22a559", 2);
    ball(ctx, mid + x * size - 3, mid + y * size - 3, size * 0.017 * k, "#4ade80", 0);
  }
  loop(size * 0.14, "#f4f8ff"); loop(size * 0.14, "#dc2626", [10, 10]); loop(size * 0.122, "#2b3a55"); loop(1.5, "#8fa3c8", [8, 10]);
  // Cones mark the sharp corners so players know where to brake.
  points.forEach((p, i) => {
    if (p.safe >= 0.65 || i % 6) return;
    const [x, y] = at(p, -size * 0.085);
    ctx.fillStyle = "#fb923c"; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 4, y + 3); ctx.lineTo(x - 4, y + 3); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillRect(x - 2.5, y - 1, 5, 2);
  });
  // Boost pads: green chevrons on the road.
  for (const pad of PADS) {
    const p = pointAt(pad);
    for (const k of [-1, 0, 1]) {
      const q = pointAt(pad + k * 0.05), [bx, by] = at(q, 0);
      ctx.save(); ctx.translate(bx, by); ctx.rotate(q.angle); ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-5, -8); ctx.lineTo(3, 0); ctx.lineTo(-5, 8); ctx.stroke(); ctx.restore();
    }
  }
  const [sx, sy] = at(points[0], 0), cell = size * 0.0122;
  for (let k = 0; k < 10; k++) for (let j = 0; j < 2; j++) {
    ctx.fillStyle = (k + j) % 2 ? "#05070d" : "#fff";
    ctx.fillRect(sx - cell * 5 + k * cell, sy - cell + j * cell, cell, cell);
  }
  const heads = [];
  race.cars.forEach((c, i) => {
    const p = pointAt(c.s), [x, y] = at(p, (i - (count - 1) / 2) * size * 0.034);
    if (c.spin) for (let k = 0; k < 4; k++) ball(ctx, x + Math.cos(k * 1.6 + c.spin * 9) * 12, y + Math.sin(k * 1.6 + c.spin * 9) * 12, 4 + k, "rgba(226,232,240,.6)", 0);
    ctx.save(); ctx.translate(x, y); ctx.rotate(p.angle + (c.spin ? c.spin * 14 : 0)); car(ctx, i, size); ctx.restore();
    heads.push([i, x, y, c.spin ? "pusing" : race.winner === i ? "senang" : "biasa"]);
  });
  // Speed lines streak in from the edges when anyone is flying.
  const top = Math.max(...race.cars.map((c) => c.v));
  if (top > 1.05) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.5, (top - 1.05) * 1.2)})`; ctx.lineWidth = 2;
    for (let k = 0; k < 16; k++) {
      const ang = (k / 16) * Math.PI * 2 + 0.2, phase = ((race.t * 2.4 + k * 0.37) % 1), r0 = size * (0.46 - phase * 0.06), r1 = r0 + size * 0.05 * top;
      ctx.beginPath(); ctx.moveTo(mid + Math.cos(ang) * r0, mid + Math.sin(ang) * r0); ctx.lineTo(mid + Math.cos(ang) * r1, mid + Math.sin(ang) * r1); ctx.stroke();
    }
  }
  // Drivers stay upright and are drawn last so no car hides another driver.
  for (const [i, x, y, mood] of heads) drawHead(ctx, i, x, y - 3, size * 0.072, mood);
}

export default function Arena({ kind, names, bot, onEnd }) {
  const canvas = useRef(null);
  const held = useRef([false, false, false, false]);
  const [count, setCount] = useState(3);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const [laps, setLaps] = useState(names.map(() => 0));
  const [ranks, setRanks] = useState(names.map(() => 1));
  const [down, setDown] = useState([false, false, false, false]);

  const isBot = (i) => bot && i > 0;
  function hold(i, value) {
    held.current[i] = value;
    setDown(held.current.slice());
  }

  useEffect(() => {
    const world = kind === "sumo" ? createSumo(names.length) : createRace(names.length);
    const el = canvas.current, ctx = el.getContext("2d");
    let lastCount = 3, frame, previous = performance.now(), waiting = 3, pool = 0, ended = false, timer;
    const size = el.clientWidth, ratio = Math.min(devicePixelRatio || 1, 2);
    el.width = el.height = size * ratio;

    const paused_ = () => pausedRef.current || waiting > 0;
    const fallen = [];
    let input = [];
    // Physics runs at a fixed 60 Hz; drawing blends the last two steps so 90 and 120 Hz screens stay smooth.
    const lerp = (a, b, t) => a + (b - a) * t;
    const turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
    let before = null, freeze = 0;
    const sparks = [];
    const burst = (x, y, power, color) => {
      for (let k = 0; k < 8 + power * 14; k++) {
        const ang = Math.random() * Math.PI * 2, sp = 0.4 + Math.random() * (0.8 + power * 1.4);
        sparks.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 0.35 + Math.random() * 0.3, max: 0.65, color });
      }
    };
    const shakeCanvas = () => { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); };
    const juice = () => {
      for (const e of world.events || []) {
        if (e.type === "hit") { burst(e.x, e.y, e.power, "#fff8e6"); sfx("clash"); freeze = 0.04 + e.power * 0.08; if (e.power > 0.5) shakeCanvas(); }
        else if (e.type === "dash" && e.power > 0.15) { burst(e.x, e.y, e.power * 0.4, "#f6e2ae"); sfx("dash"); }
      }
      if (world.events) world.events.length = 0;
    };
    const snapshot = () => (kind === "sumo"
      ? world.players.map((p) => ({ x: p.x, y: p.y, angle: p.angle }))
      : world.cars.map((c) => c.s));
    const blend = (t) => {
      if (!before) return world;
      if (kind === "sumo") return { ...world, players: world.players.map((p, i) => ({ ...p, x: lerp(before[i].x, p.x, t), y: lerp(before[i].y, p.y, t), angle: turn(before[i].angle, p.angle, t) })) };
      return { ...world, cars: world.cars.map((c, i) => ({ ...c, s: lerp(before[i], c.s, t) })) };
    };
    const tick = (now) => {
      // Long gaps (hidden tab) are clamped so nothing teleports.
      const gap = Math.min((now - previous) / 1000, 0.1);
      previous = now;
      if (!pausedRef.current) {
        if (waiting > 0) {
          waiting -= gap;
          const shown = Math.max(0, Math.ceil(waiting));
          if (shown !== lastCount) { lastCount = shown; sfx(shown ? "tick" : "go"); }
          setCount(shown);
        }
        else pool += gap;
        // A strong hit freezes the game for a few frames so it feels heavy.
        if (freeze > 0) { freeze -= gap; pool = 0; }
        while (pool >= 1 / 60) {
          pool -= 1 / 60;
          before = snapshot();
          input = names.map((_, i) => (bot && i > 0
            ? (kind === "sumo" ? sumoBot(world, i) : raceBot(world, i))
            : held.current[i]));
          (kind === "sumo" ? stepSumo : stepRace)(world, input);
          if (kind === "sumo") { juice(); if (freeze > 0) break; }
        }
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, size, size);
      const view = blend(paused_() ? 1 : Math.min(1, pool * 60));
      if (kind === "sumo") drawSumo(ctx, size, view, input, fallen);
      else drawRace(ctx, size, view);
      if (kind === "sumo") {
        const unit = size * 0.46, mid = size / 2;
        for (let k = sparks.length - 1; k >= 0; k--) {
          const sp = sparks[k];
          sp.life -= gap; sp.x += sp.vx * gap; sp.y += sp.vy * gap;
          if (sp.life <= 0) { sparks.splice(k, 1); continue; }
          ctx.globalAlpha = Math.min(1, sp.life / sp.max * 1.6); ctx.fillStyle = sp.color;
          ctx.beginPath(); ctx.arc(mid + sp.x * unit, mid + sp.y * unit, 3.5, 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      if (fallen.hit) { fallen.hit = false; el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
      if (kind === "race") {
        for (const e of world.events || []) if (e.type === "boost" && !(bot && e.who > 0)) sfx("dash");
        if (world.events) world.events.length = 0;
        const order = world.cars.map((c, i) => [c.s, i]).sort((x, y) => y[0] - x[0]);
        const next = world.cars.map((_, i) => order.findIndex(([, j]) => j === i) + 1);
        setRanks((old) => (next.join() === old.join() ? old : next));
        if (world.cars.some((c) => c.spin > 1.05)) shakeCanvas();
      }
      if (kind === "race") setLaps((old) => {
        const next = world.cars.map((c) => Math.min(LAPS, Math.floor(c.s / LENGTH) + 1));
        return next.join() === old.join() ? old : next;
      });
      if (world.winner !== undefined && !ended) { ended = true; timer = setTimeout(() => onEnd(world.winner), 1100); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const key = (value) => (e) => {
      const i = KEYS.indexOf(e.key.toLowerCase());
      if (i >= 0 && i < names.length && !(bot && i > 0)) hold(i, value);
    };
    const press = key(true), release = key(false);
    const drop = () => { held.current = [false, false, false, false]; setDown(held.current.slice()); };
    addEventListener("keydown", press); addEventListener("keyup", release); addEventListener("blur", drop);
    return () => {
      cancelAnimationFrame(frame); clearTimeout(timer);
      removeEventListener("keydown", press); removeEventListener("keyup", release); removeEventListener("blur", drop);
    };
  }, []);

  return (
    <div className="arena">
      <p className="status" role="status">{count > 0 ? `Siap-siap ${count}` : paused ? "Dijeda" : kind === "sumo" ? "Tahan isi tenaga, lepas untuk dash" : "Gas!"}</p>
      <canvas ref={canvas} role="img" aria-label={kind === "sumo" ? "Arena sumo" : "Lintasan balap"} />
      <button className="plain" onClick={() => setPaused(!paused)}>{paused ? "Lanjutkan" : "Jeda"}</button>
      <div className="pads">
        {names.map((name, i) => (
          <button key={i} className={`pad ${down[i] ? "down" : ""}`} style={{ "--c": CAST[i].color }} disabled={isBot(i)}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); hold(i, true); }}
            onPointerUp={() => hold(i, false)} onPointerCancel={() => hold(i, false)} onLostPointerCapture={() => hold(i, false)}
            onContextMenu={(e) => e.preventDefault()}>
            <strong><Head who={i} mood={down[i] ? "senang" : "biasa"} className="chip" /> {name}</strong>
            <span>{isBot(i) ? "dimainkan bot" : kind === "sumo" ? `tahan lalu lepas, atau tombol ${KEYS[i].toUpperCase()}` : `tahan, atau tombol ${KEYS[i].toUpperCase()}`}</span>
            {kind === "race" && <span>posisi {ranks[i]}, putaran {laps[i]} dari {LAPS}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
