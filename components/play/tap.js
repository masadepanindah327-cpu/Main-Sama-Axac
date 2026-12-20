"use client";
import { useEffect, useRef, useState } from "react";
import { createTap, stepTap, pressTap, barAt, GOAL } from "../../lib/tap";
import { CAST } from "../../lib/cast";
import { Head } from "../pieces";
import { sfx } from "../../lib/sound";
import Crowd from "./crowd";
import { games } from "../../lib/games";

const KEYS = ["q", "p", "z", "m"];
const HINT = { ketuk: "Ketuk secepatnya", tarik: "Tarik ke sisimu", balon: "Pompa, jangan sampai meletus", garis: "Berhenti di garis tengah", kilat: "Tunggu hijau" };

export default function Tap({ id, names, bot, onEnd }) {
  const world = useRef(null);
  const [view, setView] = useState({ count: 3 });
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const isBot = (i) => bot && i > 0;
  const press = (i) => { const s = world.current; if (s && !pausedRef.current && !isBot(i)) pressTap(s, i); };

  useEffect(() => {
    let frame, previous = performance.now(), waiting = 3, ended = false, timer;
    const tick = (now) => {
      const gap = Math.min((now - previous) / 1000, 0.1);
      previous = now;
      if (!pausedRef.current) {
        if (waiting > 0) { waiting -= gap; if (waiting <= 0) world.current = createTap(id, names.length); }
        else stepTap(world.current, gap, isBot);
      }
      const s = world.current;
      setView(s ? { count: 0, taps: s.taps.slice(), out: s.out.slice(), winner: s.winner, pos: s.pos, bar: s.id === "garis" ? barAt(s) : 0,
        stop: s.stop?.slice(), go: s.id === "kilat" && s.t >= s.goAt, pumps: s.pumps, limit: s.limit, popped: s.popped }
        : { count: Math.max(0, Math.ceil(waiting)) });
      if (s && s.winner !== undefined && !ended) { ended = true; timer = setTimeout(() => onEnd(s.winner), 1200); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const key = (e) => { const i = KEYS.indexOf(e.key.toLowerCase()); if (i >= 0 && i < names.length && !e.repeat) press(i); };
    addEventListener("keydown", key);
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); removeEventListener("keydown", key); };
  }, []);

  const outCount = (view.out || []).filter(Boolean).length;
  useEffect(() => { if (outCount) sfx(id === "balon" ? "pop" : "wrong"); }, [outCount]);
  useEffect(() => { if (view.winner !== undefined && view.winner !== null && view.count === 0) sfx("ding"); }, [view.winner]);
  const done = view.winner !== undefined && view.count === 0;
  const live = view.count === 0;
  const size = live && id === "balon" ? 0.45 + 0.55 * (view.pumps / view.limit) : 0.45;
  return (
    <div className="arena">
      <p className="status" role="status">
        {!live ? `Siap-siap ${view.count}` : paused ? "Dijeda" : done ? (view.winner === null ? "Tidak ada yang dapat" : `${names[view.winner]} menang ronde`) : HINT[id]}
      </p>
      <div className={`stage tapstage ${id}`} data-go={id === "kilat" ? String(!!view.go) : undefined}>
        <Crowd n={names.length} out={view.out} winner={view.winner} live={live && view.winner === undefined} taps={view.taps} />
        {!live && <div className="wait"><b key={view.count}>{view.count}</b><p>{games.find((g) => g.id === id)?.rules}</p></div>}
        {live && id === "ketuk" && (
          <ul className="lanes">{names.map((n, i) => (
            <li key={i}><Head who={i} /><span className="bar"><span style={{ width: `${(view.taps[i] / GOAL) * 100}%`, background: CAST[i].color }} /></span></li>
          ))}</ul>
        )}
        {live && id === "tarik" && (
          <div className="rope"><span className="line" /><span className="knot" style={{ left: `${50 + view.pos * 46}%` }} />
            <Head who={0} className="end l" /><Head who={1} className="end r" /></div>
        )}
        {live && id === "balon" && (
          <svg viewBox="0 0 100 120" className="balloon" style={{ scale: size }}>
            <path d="M50 8C22 8 12 32 18 54C24 74 40 84 50 90C60 84 76 74 82 54C88 32 78 8 50 8Z" fill="#ef4444" stroke="#0b1730" strokeWidth="3" />
            <path d="M44 90l6 8 6-8Z M50 98q-8 10 0 20" fill="#ef4444" stroke="#0b1730" strokeWidth="2.5" />
            <ellipse cx="36" cy="30" rx="7" ry="12" fill="#fff" fillOpacity=".4" />
          </svg>
        )}
        {live && id === "garis" && (
          <div className="meter"><span className="mid" /><span className="mark" style={{ left: `${view.bar * 100}%` }} />
            {view.stop?.map((v, i) => v !== null && <span key={i} className="stopped" style={{ left: `${v * 100}%`, background: CAST[i].color }} />)}</div>
        )}
        {live && id === "kilat" && <p className="signal">{view.go ? "SEKARANG" : "tunggu..."}</p>}
      </div>
      <button className="plain" onClick={() => setPaused(!paused)}>{paused ? "Lanjutkan" : "Jeda"}</button>
      <div className="pads">
        {names.map((name, i) => (
          <button key={i} className={`pad ${view.winner === i ? "down" : ""}`} style={{ "--c": CAST[i].color }}
            disabled={isBot(i) || view.out?.[i] || !live || (id === "garis" && view.stop?.[i] != null)}
            onPointerDown={() => press(i)} onClick={(e) => e.detail === 0 && press(i)} onContextMenu={(e) => e.preventDefault()}>
            <strong><Head who={i} mood={view.out?.[i] ? "pusing" : view.winner === i ? "senang" : "biasa"} className="chip" /> {name}</strong>
            <span>{view.out?.[i] ? "gugur" : isBot(i) ? "dimainkan bot" : `ketuk, atau tombol ${KEYS[i].toUpperCase()}`}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
