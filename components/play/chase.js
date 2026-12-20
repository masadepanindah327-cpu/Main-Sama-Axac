"use client";
import { dprCap } from "../../lib/dpr.js";
import { useEffect, useRef, useState } from "react";
import { createChase, stepChase, chaseBot, MODES } from "../../lib/chase";
import { CAST } from "../../lib/cast";
import { drawPuppet, fxBegin, fxEnd } from "./puppet";
import { createFx, createPuppet, stepPuppet, stepFx, burst, ring, pop, shake, hitstop, flash, squash, jump, setEmote } from "../../lib/fx";
import { Stick } from "./drive";
import { sfx } from "../../lib/sound";

const SKIN = {
  koin: { bg: "#1d4ed8", bg2: "#2563eb", line: "rgba(255,255,255,.18)" },
  kejar: { bg: "#c2410c", bg2: "#ea580c", line: "rgba(255,255,255,.2)" },
  hindar: { bg: "#0f766e", bg2: "#14958a", line: "rgba(255,255,255,.16)" },
};
const HINT = {
  koin: "Geser joystick ke arah koin. Duluan 8 koin menang.",
  kejar: "Yang berlingkar merah sedang jaga. Sentuh lawan untuk oper. Paling sebentar jaga menang.",
  hindar: "Geser joystick menghindari bola. Yang bertahan terakhir menang.",
};

function draw(ctx, size, w, fx, pups) {
  const sk = SKIN[w.mode], u = size / 2;
  fxBegin(ctx, fx, size);
  ctx.fillStyle = sk.bg; ctx.fillRect(0, 0, size, size);
  const cell = size / 8;
  ctx.fillStyle = sk.bg2;
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if ((x + y) & 1) ctx.fillRect(x * cell, y * cell, cell, cell);
  ctx.strokeStyle = sk.line; ctx.lineWidth = 3; ctx.strokeRect(4, 4, size - 8, size - 8);
  ctx.save(); ctx.translate(u, u);
  for (const c of w.coins) {
    const squash = Math.abs(Math.cos(w.t * 5 + c.x * 9));
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(c.x * u + 2, c.y * u + 8, 11, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#fbbf24"; ctx.strokeStyle = "#92400e"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(c.x * u, c.y * u - 3, 4 + 9 * squash, 12, 0, 0, 7); ctx.fill(); ctx.stroke();
  }
  for (const b of w.balls) {
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(b.x * u + 2, b.y * u + 9, 11, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(239,68,68,.35)"; ctx.beginPath(); ctx.arc((b.x - b.vx * 0.05) * u, (b.y - b.vy * 0.05) * u, 12, 0, 7); ctx.fill();
    ctx.fillStyle = "#ef4444"; ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x * u, b.y * u, 13, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.arc(b.x * u - 4, b.y * u - 4, 4, 0, 7); ctx.fill();
  }
  // Draw back to front so a player lower on the screen covers one behind them.
  const order = w.players.map((p, i) => i).sort((a, b) => w.players[a].y - w.players[b].y);
  for (const i of order) {
    const p = w.players[i], x = p.x * u, y = p.y * u, r = u * 0.075;
    if (p.it) { ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, y + r * 0.9, r * 1.6 + Math.sin(w.t * 9) * 2, r * 0.7, 0, 0, 7); ctx.stroke(); }
    const blink = p.safe > 0 && Math.floor(w.t * 14) % 2;
    const sp = Math.hypot(p.vx, p.vy);
    drawPuppet(ctx, i, x, y + r * 1.15, r * 2.6, pups[i], { alpha: !p.alive ? 0.3 : blink ? 0.45 : 1, mood: !p.alive ? "pusing" : p.it ? "kaget" : sp > 0.6 ? "fokus" : "biasa" });
  }
  ctx.restore();
  fxEnd(ctx, fx, size);
}

export default function Chase({ id, names, bot, onEnd }) {
  const canvas = useRef(null);
  const sticks = useRef(names.map(() => ({ x: 0, y: 0 })));
  const keys = useRef({});
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState("");
  pausedRef.current = paused;
  const humans = bot ? 1 : names.length;

  useEffect(() => {
    const world = createChase(id, names.length);
    const el = canvas.current, ctx = el.getContext("2d");
    const size = el.clientWidth, ratio = dprCap();
    el.width = el.height = size * ratio;
    let frame, previous = performance.now(), waiting = 3, lastCount = 3, pool = 0, ended = false, timer, dust = 0;
    const u = size / 2, fx = createFx(), pups = names.map(() => createPuppet());
    const at = (v) => v * u + u;
    // Turn rule events into effects: every hit, pickup and knock-out gets its own reaction.
    const react = (e) => {
      const P = world.players[e.who], x = at(P.x), y = at(P.y);
      if (e.type === "coin") {
        const cx = at(e.x), cy = at(e.y);
        burst(fx, cx, cy, { n: 12, colors: ["#fde047", "#fbbf24", "#fff"], speed: 150, life: 0.5, size: 5, shape: "star", gravity: 120 });
        ring(fx, cx, cy, { to: 34, color: "#fde047" }); pop(fx, x, y - 34, "+1", "#fde047");
        jump(pups[e.who], 6); squash(pups[e.who], 0.18);
      } else if (e.type === "tag") {
        burst(fx, x, y, { n: 18, colors: ["#ef4444", "#fff", "#fb923c"], speed: 220, life: 0.5, size: 5, shape: "square" });
        ring(fx, x, y, { to: 60, color: "#ef4444", width: 6 }); shake(fx, 6, 0.25); hitstop(fx, 0.07); flash(fx, "#ef4444", 0.25);
        squash(pups[e.who], 0.4); setEmote(pups[e.who], "!", 1);
      } else if (e.type === "out") {
        burst(fx, x, y, { n: 28, colors: [CAST[e.who].color, "#fff", "#ef4444"], speed: 260, life: 0.8, size: 6, gravity: 260, shape: "square" });
        ring(fx, x, y, { to: 80, color: "#fff", width: 6 }); shake(fx, 9, 0.35); hitstop(fx, 0.1); flash(fx, "#fff", 0.35);
        squash(pups[e.who], 0.5); setEmote(pups[e.who], "?", 2);
      }
    };

    const readInput = (i) => {
      if (bot && i > 0) return chaseBot(world, i);
      const k = keys.current, solo = bot || humans === 1;
      const set = i === 0 && !solo ? ["a", "d", "w", "s"] : i === 0 ? null : ["arrowleft", "arrowright", "arrowup", "arrowdown"];
      const kx = set ? (k[set[1]] ? 1 : 0) - (k[set[0]] ? 1 : 0) : (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0);
      const ky = set ? (k[set[3]] ? 1 : 0) - (k[set[2]] ? 1 : 0) : (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0);
      const s = sticks.current[i];
      return { x: kx || s.x, y: ky || s.y };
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
        } else pool += gap * stepFx(fx, gap);
        while (pool >= 1 / 60) {
          pool -= 1 / 60;
          stepChase(world, world.players.map((_, i) => readInput(i)));
          for (const e of world.events) { sfx(e.type === "coin" ? "point" : e.type === "tag" ? "dash" : "clash"); react(e); }
          world.events.length = 0;
        }
      }
      if (waiting > 0 && !pausedRef.current) stepFx(fx, gap);
      world.players.forEach((p, i) => {
        stepPuppet(pups[i], at(p.x), at(p.y), pausedRef.current ? 0 : gap);
        // Kick up dust while running.
        if (!pausedRef.current && p.alive && pups[i].speed > 90) { dust -= gap; if (dust <= 0) { dust = 0.05; burst(fx, at(p.x), at(p.y) + u * 0.1, { n: 2, colors: ["rgba(255,255,255,.7)"], speed: 30, life: 0.35, size: 4, spread: 1.2, angle: Math.PI * 1.5 }); } }
      });
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(ctx, size, world, fx, pups);
      const lim = MODES[id];
      const text = id === "koin" ? names.map((n, i) => `${n} ${world.players[i].score}`).join(" | ")
        : id === "kejar" ? `Sisa waktu ${Math.max(0, Math.ceil(lim.limit - world.t))} detik`
          : `Bertahan ${Math.floor(world.t)} detik, sisa ${world.players.filter((p) => p.alive).length} pemain`;
      setHud((old) => (old === text ? old : text));
      if (world.winner !== undefined && !ended) { ended = true; timer = setTimeout(() => onEnd(world.winner), 1100); }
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
      <p className="status" role="status">{count > 0 ? `Siap-siap ${count}` : paused ? "Dijeda" : hud}</p>
      <canvas ref={canvas} role="img" aria-label={MODES[id].name} />
      <button className="plain" onClick={() => setPaused(!paused)}>{paused ? "Lanjutkan" : "Jeda"}</button>
      <div className={`sticks n${humans}`}>
        {names.slice(0, humans).map((n, i) => (
          <Stick key={i} who={i} name={n} hint={`${n}: geser ke segala arah`} onChange={(v) => { sticks.current[i] = v; }} />
        ))}
      </div>
    </div>
  );
}
