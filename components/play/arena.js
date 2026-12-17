"use client";
import { useEffect, useRef, useState } from "react";
import { createSumo, stepSumo, sumoBot } from "../../lib/sumo";
import { createRace, stepRace, raceBot, points, pointAt, LENGTH, LAPS } from "../../lib/race";

export const COLORS = ["#38bdf8", "#ff7a1a", "#4ade80", "#fde047"];
const KEYS = ["q", "p", "z", "m"];
// The track is taller at the top than at the bottom, so it is centred on its real bounds.
const CENTER_Y = (Math.min(...points.map((p) => p.y)) + Math.max(...points.map((p) => p.y))) / 2;

function drawSumo(ctx, size, s) {
  const mid = size / 2, unit = size * 0.46;
  ctx.fillStyle = "#e8c588";
  ctx.beginPath(); ctx.arc(mid, mid, s.radius * unit, 0, 7); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.stroke();
  s.players.forEach((p, i) => {
    if (!p.alive) return;
    const x = mid + p.x * unit, y = mid + p.y * unit, r = 0.14 * unit;
    ctx.strokeStyle = "#0b1730"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(p.angle) * r * 1.8, y + Math.sin(p.angle) * r * 1.8); ctx.stroke();
    ctx.fillStyle = COLORS[i];
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#0b1730"; ctx.font = `700 ${r}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), x, y);
  });
}

function drawRace(ctx, size, race) {
  const mid = size / 2, unit = size * 0.4, count = race.cars.length;
  const at = (p, side) => [mid + p.x * unit - Math.sin(p.angle) * side, mid + (p.y - CENTER_Y) * unit + Math.cos(p.angle) * side];
  const loop = (width, color, dash = []) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.setLineDash(dash);
    ctx.beginPath(); points.forEach((p) => ctx.lineTo(...at(p, 0))); ctx.closePath(); ctx.stroke();
    ctx.setLineDash([]);
  };
  loop(size * 0.13, "#f4f8ff"); loop(size * 0.115, "#2b3a55"); loop(1.5, "#8fa3c8", [8, 10]);
  // Sharp corners are marked so players know where to brake.
  ctx.fillStyle = "#ef4444";
  points.forEach((p, i) => { if (p.safe < 0.65 && i % 4 === 0) { ctx.beginPath(); ctx.arc(...at(p, -size * 0.075), 3, 0, 7); ctx.fill(); } });
  ctx.fillStyle = "#fff";
  const [sx, sy] = at(points[0], 0);
  ctx.fillRect(sx - size * 0.065, sy - 3, size * 0.13, 6);
  race.cars.forEach((car, i) => {
    const p = pointAt(car.s), [x, y] = at(p, (i - (count - 1) / 2) * size * 0.027);
    ctx.save(); ctx.translate(x, y);
    ctx.rotate(p.angle + (car.spin ? car.spin * 14 : 0));
    ctx.fillStyle = COLORS[i]; ctx.strokeStyle = "#0b1730"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-size * 0.028, -size * 0.014, size * 0.056, size * 0.028, 4); ctx.fill(); ctx.stroke();
    ctx.restore();
  });
}

export default function Arena({ kind, names, bot, onEnd }) {
  const canvas = useRef(null);
  const held = useRef([false, false, false, false]);
  const [count, setCount] = useState(3);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const [laps, setLaps] = useState(names.map(() => 0));
  const [down, setDown] = useState([false, false, false, false]);

  const isBot = (i) => bot && i > 0;
  function hold(i, value) {
    held.current[i] = value;
    setDown(held.current.slice());
  }

  useEffect(() => {
    const world = kind === "sumo" ? createSumo(names.length) : createRace(names.length);
    const el = canvas.current, ctx = el.getContext("2d");
    let frame, previous = performance.now(), waiting = 3, pool = 0, ended = false, timer;
    const size = el.clientWidth, ratio = Math.min(devicePixelRatio || 1, 2);
    el.width = el.height = size * ratio;

    const tick = (now) => {
      // Long gaps (hidden tab) are clamped so nothing teleports.
      const gap = Math.min((now - previous) / 1000, 0.1);
      previous = now;
      if (!pausedRef.current) {
        if (waiting > 0) { waiting -= gap; setCount(Math.max(0, Math.ceil(waiting))); }
        else pool += gap;
        while (pool >= 1 / 60) {
          pool -= 1 / 60;
          const input = names.map((_, i) => (bot && i > 0
            ? (kind === "sumo" ? sumoBot(world, i) && Math.random() < 0.92 : raceBot(world, i))
            : held.current[i]));
          (kind === "sumo" ? stepSumo : stepRace)(world, input);
        }
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, size, size);
      (kind === "sumo" ? drawSumo : drawRace)(ctx, size, world);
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
      <p className="status" role="status">{count > 0 ? `Siap-siap ${count}` : paused ? "Dijeda" : kind === "sumo" ? "Dorong!" : "Gas!"}</p>
      <canvas ref={canvas} role="img" aria-label={kind === "sumo" ? "Arena sumo" : "Lintasan balap"} />
      <button className="plain" onClick={() => setPaused(!paused)}>{paused ? "Lanjutkan" : "Jeda"}</button>
      <div className="pads">
        {names.map((name, i) => (
          <button key={i} className={`pad ${down[i] ? "down" : ""}`} style={{ "--c": COLORS[i] }} disabled={isBot(i)}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); hold(i, true); }}
            onPointerUp={() => hold(i, false)} onPointerCancel={() => hold(i, false)} onLostPointerCapture={() => hold(i, false)}
            onContextMenu={(e) => e.preventDefault()}>
            <strong>{i + 1}. {name}</strong>
            <span>{isBot(i) ? "dimainkan bot" : `tahan, atau tombol ${KEYS[i].toUpperCase()}`}</span>
            {kind === "race" && <span>putaran {laps[i]} dari {LAPS}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
