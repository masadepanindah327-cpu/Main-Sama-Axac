"use client";
import { useEffect, useRef, useState } from "react";
import { createChase, stepChase, chaseBot, MODES } from "../../lib/chase";
import { CAST } from "../../lib/cast";
import { drawHead } from "./arena";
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

function draw(ctx, size, w) {
  const sk = SKIN[w.mode], u = size / 2;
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
  w.players.forEach((p, i) => {
    const x = p.x * u, y = p.y * u, r = u * 0.075;
    ctx.globalAlpha = p.alive ? 1 : 0.28;
    ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.ellipse(x + 2, y + r * 0.9, r, r * 0.45, 0, 0, 7); ctx.fill();
    if (p.it) { ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, r * 1.45 + Math.sin(w.t * 9) * 2, 0, 7); ctx.stroke(); }
    if (p.safe > 0 && Math.floor(w.t * 14) % 2) ctx.globalAlpha *= 0.45;
    ctx.fillStyle = CAST[i].color; ctx.strokeStyle = "#0b1730"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
    const sp = Math.hypot(p.vx, p.vy);
    drawHead(ctx, i, x, y - 1, r * 2.1, !p.alive ? "pusing" : p.it ? "kaget" : sp > 0.6 ? "fokus" : "biasa");
    ctx.globalAlpha = 1;
  });
  ctx.restore();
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
    const size = el.clientWidth, ratio = Math.min(devicePixelRatio || 1, 2);
    el.width = el.height = size * ratio;
    let frame, previous = performance.now(), waiting = 3, lastCount = 3, pool = 0, ended = false, timer;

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
        } else pool += gap;
        while (pool >= 1 / 60) {
          pool -= 1 / 60;
          stepChase(world, world.players.map((_, i) => readInput(i)));
          for (const e of world.events) sfx(e.type === "coin" ? "point" : e.type === "tag" ? "dash" : "clash");
          world.events.length = 0;
        }
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(ctx, size, world);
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
