"use client";
import { dprCap } from "../../lib/dpr.js";
import { useEffect, useRef } from "react";
import { createFx, createPuppet, stepPuppet, stepFx, burst, ring, pop, shake, squash, jump, setEmote } from "../../lib/fx";
import { drawPuppet, fxBegin, fxEnd } from "./puppet";
import { CAST } from "../../lib/cast";

// Players standing along the bottom of a reaction stage. They bob, blink, jump on a win,
// flop on a wrong press and hop on every tap. Draws on a transparent canvas over the stage.
export default function Crowd({ n, out = [], winner, live, taps }) {
  const canvas = useRef(null);
  const props = useRef({});
  props.current = { n, out, winner, live, taps };

  useEffect(() => {
    const el = canvas.current, ctx = el.getContext("2d");
    const fx = createFx(), pups = Array.from({ length: 4 }, () => createPuppet());
    const prev = { out: [], winner: undefined, taps: [] };
    let frame, last = performance.now(), W = 0, H = 0, dpr = 1;
    const fit = () => {
      dpr = dprCap();
      W = el.clientWidth; H = el.clientHeight;
      el.width = W * dpr; el.height = H * dpr;
    };
    fit();
    const spot = (i, count) => [W * (count === 1 ? 0.5 : 0.14 + (0.72 * i) / (count - 1)), H - 22];
    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.1); last = now;
      if (el.clientWidth !== W || el.clientHeight !== H) fit();
      const P = props.current, count = P.n;
      for (let i = 0; i < count; i++) {
        const [x, y] = spot(i, count), pu = pups[i];
        if (P.out[i] && !prev.out[i]) { squash(pu, 0.45); setEmote(pu, "?", 1.6); burst(fx, x, y - 30, { n: 14, colors: [CAST[i].color, "#fff"], speed: 120, life: 0.5, size: 4, shape: "square", gravity: 220 }); shake(fx, 3, 0.2); }
        if (P.taps && P.taps[i] > (prev.taps[i] || 0)) { jump(pu, 4); squash(pu, 0.12); }
        prev.out[i] = P.out[i]; prev.taps[i] = P.taps ? P.taps[i] : 0;
        stepPuppet(pu, x, y, dt);
      }
      if (P.winner !== prev.winner) {
        if (P.winner !== undefined && P.winner !== null) {
          const [x, y] = spot(P.winner, count);
          jump(pups[P.winner], 12); setEmote(pups[P.winner], "!", 1.5);
          burst(fx, W / 2, H * 0.35, { n: 40, colors: ["#fde047", "#f87171", "#60a5fa", "#4ade80", "#fff"], speed: 260, life: 1.1, size: 6, shape: "square", gravity: 300, spread: Math.PI * 1.1, angle: -Math.PI / 2 });
          ring(fx, x, y - 30, { to: 60, color: "#fde047", width: 5 }); pop(fx, x, y - 90, "menang!", "#fde047", 20);
        }
        prev.winner = P.winner;
      }
      stepFx(fx, dt);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      fxBegin(ctx, fx, W);
      const s = Math.min(46, W / (count + 1.5), H * 0.24);
      for (let i = 0; i < count; i++) {
        const [x, y] = spot(i, count);
        const mood = P.out[i] ? "pusing" : P.winner === i ? "senang" : P.live ? "fokus" : "biasa";
        drawPuppet(ctx, i, x, y, s, pups[i], { mood, alpha: P.winner !== undefined && P.winner !== null && P.winner !== i ? 0.6 : 1 });
      }
      fxEnd(ctx, { ...fx, flash: 0 }, W);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvas} className="crowd" aria-hidden="true" />;
}
