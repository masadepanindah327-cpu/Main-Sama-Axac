"use client";
import { useEffect, useRef } from "react";

const COLORS = ["#38bdf8", "#2563eb", "#ff7a1a"];

// Light trails that cross the screen; a tap throws sparks from that point.
export default function Backdrop({ moving, theme }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, frame = 0;
    let sparks = [];

    const trail = (anywhere) => {
      const speed = 1.2 + Math.random() * 2.2;
      return {
        x: anywhere ? Math.random() * w : -80, y: Math.random() * h * 1.2,
        vx: speed, vy: -speed * 0.45, len: 30 + Math.random() * 45,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      };
    };
    let trails = [];

    const line = (p, length, alpha, width) => {
      const tx = p.x - p.vx * length, ty = p.y - p.vy * length;
      const g = ctx.createLinearGradient(p.x, p.y, tx, ty);
      g.addColorStop(0, p.color);
      g.addColorStop(1, p.color + "00");
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = g;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      trails = trails.map((t) => {
        t.x += t.vx; t.y += t.vy;
        line(t, t.len, theme === "gelap" ? 1 : 0.6, 3.5);
        return t.x - t.vx * t.len > w || t.y - t.vy * t.len < 0 ? trail(false) : t;
      });
      sparks = sparks.filter((s) => s.life > 0);
      for (const s of sparks) {
        s.x += s.vx; s.y += s.vy; s.vx *= 0.95; s.vy *= 0.95; s.life -= 0.025;
        line(s, 5, Math.max(s.life, 0), 3);
      }
    };

    const loop = () => { draw(); frame = requestAnimationFrame(loop); };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * ratio; canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      trails = Array.from({ length: Math.min(30, Math.round(w / 24)) }, () => trail(true));
      draw();
    };

    const burst = (e) => {
      if (!moving) return;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        sparks.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6,
          life: 1, color: COLORS[i % COLORS.length] });
      }
    };

    resize();
    if (moving) frame = requestAnimationFrame(loop);
    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", burst);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", burst);
    };
  }, [moving, theme]);

  return (
    <div className="backdrop" aria-hidden="true">
      <i className="aurora a1" /><i className="aurora a2" /><i className="aurora a3" />
      <canvas ref={ref} />
    </div>
  );
}
