"use client";
import { useEffect, useRef, useState } from "react";
import { createQuick, stepQuick, pressQuick, COLOR_NAMES } from "../../lib/quick";
import { CAST } from "../../lib/cast";
import { Head } from "../pieces";
import { sfx } from "../../lib/sound";
import { games } from "../../lib/games";
import Crowd from "./crowd";

const KEYS = ["q", "p", "z", "m"];
const INKS = ["#f87171", "#60a5fa", "#4ade80", "#fde047"];
const LIGHTS = { merah: "#ef4444", kuning: "#facc15", hijau: "#22c55e" };
const ARROWS = ["atas", "kanan", "bawah", "kiri"];
const HUES = ["#f87171", "#60a5fa", "#4ade80", "#fde047"];

// Evenly spread dots in a square, same layout every render so the count reads at a glance.
const Dots = ({ n, color = "#fff" }) => {
  const side = Math.ceil(Math.sqrt(n));
  return (
    <svg viewBox="0 0 100 100" className="dots" role="img" aria-label={`${n} titik`}>
      {Array.from({ length: n }, (_, i) => {
        const x = ((i % side) + 0.5) * (100 / side) + (((i * 37) % 7) - 3) * 0.8, y = (Math.floor(i / side) + 0.5) * (100 / side) + (((i * 53) % 7) - 3) * 0.8;
        return <circle key={i} cx={x} cy={y} r={Math.max(5, 34 / side)} fill={color} stroke="#0b1730" strokeWidth="2.5" />;
      })}
    </svg>
  );
};
const SHAPE_D = ["M50 8a42 42 0 100 84a42 42 0 100-84Z", "M12 12h76v76H12Z", "M50 8L92 90H8Z", "M50 6l12 28 30 3-23 20 7 30-26-16-26 16 7-30L8 37l30-3Z"];

export function Card({ card }) {
  if (card.dots !== undefined) return <span className="dotcard"><b className="big">{card.text}</b><Dots n={card.dots} color="#fde047" /></span>;
  if (card.shapes) return <span className="shapes">{card.shapes.map((sh, i) => <svg key={i} viewBox="0 0 100 100" aria-label="bentuk"><path d={SHAPE_D[sh]} fill={HUES[card.hues[i]]} stroke="#0b1730" strokeWidth="4" strokeLinejoin="round" /></svg>)}</span>;
  if (card.groups) return <span className="piles">{card.groups.map((n, i) => <Dots key={i} n={n} color={i ? "#60a5fa" : "#fb923c"} />)}</span>;
  if (card.light) return <span className="lamp" style={{ background: LIGHTS[card.light] }}><span>{card.light}</span></span>;
  if (card.heads) return <span className={`faces n${card.heads.length}`}>{card.heads.map((h, i) => <Head key={i} who={h} />)}</span>;
  if (card.word !== undefined) return <span className="big" style={{ color: INKS[card.ink] }}>{COLOR_NAMES[card.word]}</span>;
  if (card.arrows) return (
    <span className="arrows">{card.arrows.map((a, i) => (
      <svg key={i} viewBox="0 0 40 40" role="img" aria-label={ARROWS[a]} style={{ rotate: `${a * 90}deg` }}><path d="M20 3L36 22H26V37H14V22H4Z" fill="#fff" /></svg>
    ))}</span>
  );
  if (card.numbers) return <span className="numbers">{card.numbers.map((n, i) => <b key={i}>{n}</b>)}</span>;
  return <span className="big">{card.text}</span>;
}

export default function Quick({ id, names, bot, onEnd }) {
  const world = useRef(null);
  const [view, setView] = useState({ count: 3, card: null, out: [], winner: undefined });
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const isBot = (i) => bot && i > 0;

  function press(i) {
    const s = world.current;
    if (s && !pausedRef.current && !isBot(i)) pressQuick(s, i);
  }

  useEffect(() => {
    let frame, previous = performance.now(), waiting = 3, ended = false, timer, seen = "";
    const tick = (now) => {
      const gap = Math.min((now - previous) / 1000, 0.1);
      previous = now;
      if (!pausedRef.current) {
        if (waiting > 0) {
          waiting -= gap;
          if (waiting <= 0) world.current = createQuick(id, names.length);
        } else stepQuick(world.current, gap, isBot);
      }
      const s = world.current;
      const next = { count: Math.max(0, Math.ceil(waiting)), card: s?.card ? { ...s.card, life: s.life } : null, out: s ? s.out.slice() : [], winner: s?.winner };
      const key = `${next.count} ${next.card?.n} ${next.out} ${next.winner}`;
      if (key !== seen) { seen = key; setView(next); }
      if (s && s.winner !== undefined && !ended) { ended = true; timer = setTimeout(() => onEnd(s.winner), 1100); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const key = (e) => {
      const i = KEYS.indexOf(e.key.toLowerCase());
      if (i >= 0 && i < names.length && !e.repeat) press(i);
    };
    addEventListener("keydown", key);
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); removeEventListener("keydown", key); };
  }, []);

  const outCount = (view.out || []).filter(Boolean).length;
  useEffect(() => { if (outCount) sfx(id === "balon" ? "pop" : "wrong"); }, [outCount]);
  useEffect(() => { if (view.winner !== undefined && view.winner !== null && view.count === 0) sfx("ding"); }, [view.winner]);
  const done = view.winner !== undefined;
  const rule = games.find((g) => g.id === id)?.rules;
  return (
    <div className="arena">
      <p className="status" role="status">
        {view.count > 0 ? `Siap-siap ${view.count}` : paused ? "Dijeda" : done ? (view.winner === null ? "Tidak ada yang dapat" : `${names[view.winner]} paling cepat`) : "Tekan kalau cocok"}
      </p>
      <div className="stage" data-yes={view.card ? String(view.card.yes) : undefined}
        data-flash={done && view.winner !== null ? "win" : outCount ? "bad" : undefined}>
        <Crowd n={names.length} out={view.out} winner={view.winner} live={view.count === 0 && !done} />
        {done && view.winner !== null && <b className="burst" aria-hidden="true">{names[view.winner]} dapat!</b>}
        {view.count > 0 && <div className="wait"><b key={view.count}>{view.count}</b><p>{rule}</p></div>}
        {view.card && !paused ? <div key={view.card.n} className="card"><Card card={view.card} /></div> : null}
        {view.card && !done && <span key={`t${view.card.n}`} className={`timer ${paused ? "stop" : ""}`} style={{ "--life": `${view.card.life}s` }} aria-hidden="true" />}
      </div>
      <button className="plain" onClick={() => setPaused(!paused)}>{paused ? "Lanjutkan" : "Jeda"}</button>
      <div className="pads">
        {names.map((name, i) => (
          <button key={i} className={`pad ${view.winner === i ? "down" : ""}`} style={{ "--c": CAST[i].color }}
            disabled={isBot(i) || view.out[i] || view.count > 0}
            onPointerDown={() => press(i)} onClick={(e) => e.detail === 0 && press(i)} onContextMenu={(e) => e.preventDefault()}>
            <strong><Head who={i} mood={view.out[i] ? "pusing" : view.winner === i ? "senang" : "biasa"} className="chip" /> {name}</strong>
            <span>{view.out[i] ? "salah tekan" : isBot(i) ? "dimainkan bot" : `ketuk, atau tombol ${KEYS[i].toUpperCase()}`}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
