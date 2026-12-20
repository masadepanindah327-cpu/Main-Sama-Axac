"use client";
import { dprCap } from "../../lib/dpr.js";
import { useEffect, useRef, useState } from "react";
import { CAST } from "../../lib/cast";
import { drawHead } from "./arena";
import { Stick } from "./drive";
import { sfx } from "../../lib/sound";
import { fxBegin, fxEnd } from "./puppet";
import { createFx, stepFx, burst, ring, pop, shake, hitstop, flash } from "../../lib/fx";
import { createSnake, stepSnake, snakeBot, steer, SIZE } from "../../lib/snake";
import { createTetris, stepTetris, tetrisBot, collides, W as TW, H as TH } from "../../lib/tetris";
import { create2048, step2048, play, bot2048, GOAL } from "../../lib/g2048";

const KIND_COLOR = { I: "#22d3ee", O: "#facc15", T: "#c084fc", S: "#4ade80", Z: "#f87171", J: "#60a5fa", L: "#fb923c", G: "#7c8597" };
const TILE = { 0: "rgba(255,255,255,.08)", 2: "#fef3c7", 4: "#fde68a", 8: "#fdba74", 16: "#fb923c", 32: "#f87171", 64: "#ef4444", 128: "#a3e635", 256: "#22d3ee" };

// Each game: how to build it, how to draw it, and the canvas shape. Rules live in lib/.
const GAMES = {
  ular: {
    ratio: 1,
    make: (n) => createSnake(n),
    draw(ctx, size, w) {
      const c = size / SIZE;
      for (let x = 0; x < SIZE; x++) for (let y = 0; y < SIZE; y++) { ctx.fillStyle = (x + y) & 1 ? "#14532d" : "#166534"; ctx.fillRect(x * c, y * c, c, c); }
      for (const [x, y] of w.food) {
        ctx.fillStyle = "#ef4444"; ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc((x + 0.5) * c, (y + 0.58) * c, c * 0.34, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#4ade80"; ctx.fillRect((x + 0.46) * c, y * c + c * 0.1, c * 0.1, c * 0.22);
      }
      w.snakes.forEach((s, i) => {
        ctx.globalAlpha = s.alive ? 1 : 0.3;
        for (let k = s.body.length - 1; k >= 1; k--) {
          const [x, y] = s.body[k];
          ctx.fillStyle = CAST[i].color; ctx.strokeStyle = "#0b1730"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(x * c + 2, y * c + 2, c - 4, c - 4, c * 0.3); ctx.fill(); ctx.stroke();
        }
        const [hx, hy] = s.body[0];
        drawHead(ctx, i, (hx + 0.5) * c, (hy + 0.5) * c, c * 1.25, s.alive ? "fokus" : "pusing");
        ctx.globalAlpha = 1;
      });
    },
    hud: (w, names) => names.map((n, i) => `${n} ${w.snakes[i].body.length}`).join(" | "),
    input: "stick",
  },
  tetris: {
    ratio: (TW * 2 + 3) / (TH + 2),
    make: (n) => createTetris(n),
    draw(ctx, size, w, ratio) {
      const h = size / ratio, c = h / (TH + 2), pad = c;
      ctx.fillStyle = "#0b1226"; ctx.fillRect(0, 0, size, h);
      w.boards.forEach((b, i) => {
        const ox = pad + i * (TW * c + pad), oy = pad;
        ctx.fillStyle = "rgba(255,255,255,.05)"; ctx.fillRect(ox, oy, TW * c, TH * c);
        ctx.strokeStyle = CAST[i].color; ctx.lineWidth = 3; ctx.strokeRect(ox - 1, oy - 1, TW * c + 2, TH * c + 2);
        const cell = (x, y, color, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = color; ctx.fillRect(ox + x * c + 1, oy + y * c + 1, c - 2, c - 2); ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.fillRect(ox + x * c + 1, oy + y * c + 1, c - 2, 3); ctx.globalAlpha = 1; };
        b.grid.forEach((row, y) => row.forEach((v, x) => { if (v) cell(x, y, KIND_COLOR[v]); }));
        if (b.alive) {
          let gy = b.piece.y; while (!collides(b, b.piece.cells, b.piece.x, gy + 1)) gy++;
          for (const [cx, cy] of b.piece.cells) cell(b.piece.x + cx, gy + cy, KIND_COLOR[b.piece.kind], 0.22);
          for (const [cx, cy] of b.piece.cells) cell(b.piece.x + cx, b.piece.y + cy, KIND_COLOR[b.piece.kind]);
        } else { ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(ox, oy, TW * c, TH * c); }
        drawHead(ctx, i, ox + c * 1.2, oy + c * 1.2, c * 2, b.alive ? "fokus" : "pusing");
        if (b.garbage) { ctx.fillStyle = "#ef4444"; ctx.fillRect(ox + TW * c - 6, oy + TH * c - b.garbage * c, 6, b.garbage * c); }
      });
    },
    hud: (w, names) => names.map((n, i) => `${n} ${w.boards[i].lines} baris`).join(" | "),
    input: "pad",
  },
  g2048: {
    ratio: 2.12,
    make: (n) => create2048(n),
    draw(ctx, size, w, ratio) {
      const h = size / ratio;
      ctx.fillStyle = "#1e1b4b"; ctx.fillRect(0, 0, size, h);
      const bs = (size - size * 0.06) / 2, gap = size * 0.02;
      w.players.forEach((p, i) => {
        const ox = size * 0.02 + i * (bs + size * 0.02), oy = (h - bs) / 2, cs = (bs - gap * 5) / 4;
        ctx.fillStyle = CAST[i].color; ctx.beginPath(); ctx.roundRect(ox - 3, oy - 3, bs + 6, bs + 6, 12); ctx.fill();
        ctx.fillStyle = "#312e81"; ctx.beginPath(); ctx.roundRect(ox, oy, bs, bs, 10); ctx.fill();
        p.grid.forEach((row, y) => row.forEach((v, x) => {
          ctx.fillStyle = TILE[v] || "#f0abfc"; ctx.beginPath(); ctx.roundRect(ox + gap + x * (cs + gap), oy + gap + y * (cs + gap), cs, cs, 6); ctx.fill();
          if (v) { ctx.fillStyle = v <= 4 ? "#78350f" : "#fff"; ctx.font = `700 ${cs * (v > 99 ? 0.36 : 0.44)}px "Russo One",sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(v, ox + gap + x * (cs + gap) + cs / 2, oy + gap + y * (cs + gap) + cs / 2 + 1); }
        }));
        if (!p.alive) { ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.beginPath(); ctx.roundRect(ox, oy, bs, bs, 10); ctx.fill(); }
      });
    },
    hud: (w, names) => names.map((n, i) => `${n} ${w.players[i].best}`).join(" | ") + ` (target ${GOAL})`,
    input: "swipe",
  },
};

const ARROWS = { left: "◀", right: "▶", up: "▲", down: "▼" };

export default function Duel({ id, names, bot, onEnd }) {
  const spec = GAMES[id];
  const canvas = useRef(null);
  const sticks = useRef(names.map(() => ({ x: 0, y: 0 })));
  const queue = useRef(names.map(() => []));
  const keys = useRef({});
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState("");
  pausedRef.current = paused;
  const humans = bot ? 1 : names.length;
  const send = (i, a) => queue.current[i].push(a);

  useEffect(() => {
    const world = spec.make(names.length);
    const el = canvas.current, ctx = el.getContext("2d");
    const size = el.clientWidth, h = size / spec.ratio, ratio = dprCap();
    el.width = size * ratio; el.height = h * ratio;
    let frame, previous = performance.now(), waiting = 3, lastCount = 3, ended = false, timer;
    const botState = names.map(() => ({})), botClock = names.map(() => 0);
    const solo = bot || humans === 1;

    const keyActions = (e, down) => {
      const k = e.key.toLowerCase();
      keys.current[k] = down;
      if (!down) return;
      const map0 = solo ? { a: "left", arrowleft: "left", d: "right", arrowright: "right", w: "up", arrowup: "up", s: "down", arrowdown: "down", " ": "drop" } : { a: "left", d: "right", w: "up", s: "down", q: "drop" };
      const map1 = { arrowleft: "left", arrowright: "right", arrowup: "up", arrowdown: "down", enter: "drop" };
      if (map0[k]) { queue.current[0].push(id === "tetris" && map0[k] === "up" ? "turn" : map0[k]); }
      if (!solo && map1[k]) queue.current[1].push(id === "tetris" && map1[k] === "up" ? "turn" : map1[k]);
      if (e.key.startsWith("Arrow") || e.key === " ") e.preventDefault();
    };

    const fx = createFx();
    // Where an event happened on the canvas, per game, so effects land on the action.
    const where = (e) => {
      if (id === "ular") { const [hx, hy] = world.snakes[e.who].body[0]; const c = size / SIZE; return [(hx + 0.5) * c, (hy + 0.5) * c]; }
      if (id === "tetris") { const c = h / (TH + 2); return [c + e.who * (TW * c + c) + (TW * c) / 2, c + TH * c * 0.65]; }
      return [(size * (e.who + 0.5)) / world.players.length, h * 0.35];
    };
    const react = (e) => {
      if (e.who === undefined) return;
      const [x, y] = where(e), col = CAST[e.who].color;
      if (e.type === "eat") { burst(fx, x, y, { n: 12, colors: ["#ef4444", "#fca5a5", "#fff"], speed: 130, life: 0.45, size: 4, gravity: 160 }); pop(fx, x, y - 16, "+1", "#fde047", 16); ring(fx, x, y, { to: 30, color: "#fff" }); }
      else if (e.type === "out") { burst(fx, x, y, { n: 30, colors: [col, "#fff", "#ef4444"], speed: 240, life: 0.8, size: 6, gravity: 240, shape: "square" }); shake(fx, 8, 0.35); hitstop(fx, 0.1); flash(fx, "#fff", 0.3); }
      else if (e.type === "clear") {
        burst(fx, x, y, { n: 10 + e.n * 12, colors: [col, "#fde047", "#fff"], speed: 180 + e.n * 40, life: 0.6, size: 5, shape: "star", gravity: 120 });
        pop(fx, x, y - 10, e.n > 1 ? `${e.n} baris!` : "+1 baris", "#fde047", 18 + e.n * 2);
        if (e.n > 1) { shake(fx, 3 + e.n * 1.5, 0.25); ring(fx, x, y, { to: 70, color: col, width: 6 }); }
      }
      else if (e.type === "garbage") { flash(fx, "#ef4444", 0.22); shake(fx, 4, 0.2); }
      else if (e.type === "merge") { burst(fx, x, y, { n: 8, colors: ["#fde047", "#fb923c", "#fff"], speed: 110, life: 0.4, size: 4, shape: "star" }); ring(fx, x, y, { to: 26, color: "#fde047", width: 3 }); }
    };

    const tick = (now) => {
      const gap = Math.min((now - previous) / 1000, 0.1) * (pausedRef.current ? 1 : stepFx(fx, Math.min((now - previous) / 1000, 0.1)));
      previous = now;
      if (!pausedRef.current) {
        if (waiting > 0) {
          waiting -= gap;
          const shown = Math.max(0, Math.ceil(waiting));
          if (shown !== lastCount) { lastCount = shown; sfx(shown ? "tick" : "go"); }
          setCount(shown);
        } else if (world.winner === undefined) {
          if (id === "ular") {
            world.snakes.forEach((s, i) => {
              if (!s.alive) return;
              const dir = bot && i > 0 ? snakeBot(world, i) : (() => {
                const q = queue.current[i], k = keys.current;
                const key = i === 0 && solo ? { x: (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0), y: (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0) } : null;
                q.length = 0;
                return key && (key.x || key.y) ? key : sticks.current[i];
              })();
              steer(s, dir);
            });
            stepSnake(world, gap);
          } else if (id === "tetris") {
            const acts = world.boards.map((_, i) => {
              if (bot && i > 0) { botClock[i] += gap; if (botClock[i] > 0.12 - 0.04 * world.boards[i].skill) { botClock[i] = 0; return tetrisBot(world, i, botState[i]); } return []; }
              const a = queue.current[i].splice(0); return a.map((x) => (x === "up" ? "turn" : x));
            });
            stepTetris(world, gap, acts);
          } else {
            world.players.forEach((p, i) => {
              if (bot && i > 0) { botClock[i] += gap; if (botClock[i] > 0.75 - 0.4 * p.skill) { botClock[i] = 0; const d = bot2048(world, i); if (d) play(world, i, d); } return; }
              for (const d of queue.current[i].splice(0)) if (ARROWS[d]) play(world, i, d);
            });
            step2048(world, gap);
          }
          for (const e of world.events) react(e);
          for (const e of world.events) sfx(e.type === "eat" ? "point" : e.type === "out" ? "clash" : e.type === "clear" ? "ding" : e.type === "garbage" ? "take" : e.type === "merge" ? "tick" : "tap");
          world.events.length = 0;
        }
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      fxBegin(ctx, fx, size);
      spec.draw(ctx, size, world, spec.ratio);
      fxEnd(ctx, fx, size);
      const text = spec.hud(world, names);
      setHud((old) => (old === text ? old : text));
      if (world.winner !== undefined && !ended) { ended = true; timer = setTimeout(() => onEnd(world.winner), 1100); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const down = (e) => keyActions(e, true), up = (e) => keyActions(e, false);
    addEventListener("keydown", down); addEventListener("keyup", up);
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); removeEventListener("keydown", down); removeEventListener("keyup", up); };
  }, []);

  // Swipes on the 2048 canvas: left half belongs to player one in a two-human game.
  const touch = useRef(null);
  const onDown = (e) => { touch.current = { x: e.clientX, y: e.clientY, half: e.clientX - e.currentTarget.getBoundingClientRect().left > e.currentTarget.clientWidth / 2 ? 1 : 0 }; };
  const onUp = (e) => {
    const t = touch.current; touch.current = null;
    if (!t || id !== "g2048") return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    const who = humans === 1 ? 0 : t.half;
    send(who, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
  };

  const Pad = ({ i }) => (
    <div className="dpad" style={{ "--c": CAST[i].color }}>
      {id === "tetris" ? (
        <>
          <HoldButton label="◀" aria="Geser kiri" fire={() => send(i, "left")} />
          <HoldButton label="⟳" aria="Putar" fire={() => send(i, "turn")} once />
          <HoldButton label="▶" aria="Geser kanan" fire={() => send(i, "right")} />
          <HoldButton label="▼" aria="Turun pelan" fire={() => send(i, "down")} />
          <HoldButton label="⤓" aria="Jatuhkan langsung" fire={() => send(i, "drop")} once wide />
        </>
      ) : (
        ["up", "left", "down", "right"].map((d) => <HoldButton key={d} label={ARROWS[d]} aria={d} fire={() => send(i, d)} once cls={d} />)
      )}
    </div>
  );

  return (
    <div className="arena drive duel">
      <p className="status" role="status">{count > 0 ? `Siap-siap ${count}` : paused ? "Dijeda" : hud}</p>
      <canvas ref={canvas} role="img" aria-label={`Papan ${id}`} style={{ aspectRatio: spec.ratio, width: "100%", maxWidth: `min(100%, ${Math.round(52 * spec.ratio)}svh)` }} onPointerDown={onDown} onPointerUp={onUp} />
      <button className="plain" onClick={() => setPaused(!paused)}>{paused ? "Lanjutkan" : "Jeda"}</button>
      {spec.input === "stick" ? (
        <div className={`sticks n${humans}`}>
          {names.slice(0, humans).map((n, i) => <Stick key={i} who={i} name={n} hint={`${n}: geser ke arah ular`} onChange={(v) => { sticks.current[i] = v; }} />)}
        </div>
      ) : (
        <div className={`pads n${humans}`}>{names.slice(0, humans).map((n, i) => <Pad key={i} i={i} />)}</div>
      )}
      {spec.input === "swipe" && <p className="hintline">Geser jari di papan atau pakai tombol panah.</p>}
    </div>
  );
}

// A button that fires once on press, or keeps firing while held (for steady left and right moves).
function HoldButton({ label, aria, fire, once, wide, cls }) {
  const timer = useRef(null);
  const stop = () => { clearInterval(timer.current); timer.current = null; };
  useEffect(() => stop, []);
  return (
    <button className={`dbtn ${cls || ""} ${wide ? "wide" : ""}`} aria-label={aria}
      onPointerDown={(e) => { e.preventDefault(); fire(); if (!once && !timer.current) timer.current = setInterval(fire, 110); }}
      onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}>{label}</button>
  );
}
