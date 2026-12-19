"use client";
import { useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import { chessBotMove } from "../../lib/chess-bot";
import { sfx } from "../../lib/sound";

const SHAPES = {
  p: "M22.5 9a6 6 0 014 10.5c4 2 6 5 6 9h-5c0 4 2 6 5 7v3h-20v-3c3-1 5-3 5-7h-5c0-4 2-7 6-9a6 6 0 014-10.5z",
  r: "M10 9h6v4h4V9h5v4h4V9h6v9l-4 3v11l4 3v4H10v-4l4-3V21l-4-3z",
  n: "M12 39c0-9 8-11 9-18-5 2-9 6-12 3s3-10 9-15l1-6 6 5c11 2 15 14 10 31z",
  b: "M22.5 4a3.5 3.5 0 012 6.4c5 4 8 9 8 13.600 0 3-2 5-4 6l1 4 6 2v3h-26v-3l6-2 1-4c-2-1-4-3-4-6 0-4.600 3-9.600 8-13.600a3.500 3.500 0 012-6.400z",
  q: "M7 12l8 8 2-13 5.500 12L28 7l2 13 8-8-5 20 1 7H11l1-7z",
  k: "M20 3h5v4h4v5h-4v4c8-6 16 0 13 8l-6 9 1 6H12l1-6-6-9c-3-8 5-14 13-8v-4h-4V7h4z",
};
const NAMES = { p: "pion", r: "benteng", n: "kuda", b: "gajah", q: "ratu", k: "raja" };

const Piece = ({ type, color }) => (
  <svg viewBox="0 0 45 45" aria-hidden="true" className={`man ${color}`}><path d={SHAPES[type]} /></svg>
);

const mmss = (s) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, "0")}`;
function Clock({ left, name, active }) {
  return <p className={`clock ${active ? "on" : ""} ${left <= 10 ? "low" : ""}`} aria-label={`Jam ${name}`}><span>{name}</span><b>{mmss(left)}</b></p>;
}

const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9 };
function Tray({ pieces, label }) {
  const lead = pieces.reduce((n, p) => n + (WORTH[p.type] || 0), 0);
  return (
    <p className="tray" aria-label={`${label}: ${pieces.length}`}>
      {pieces.map((p, i) => <Piece key={i} type={p.type} color={p.color} />)}
      {lead > 0 && <b>+{lead}</b>}
    </p>
  );
}

export default function ChessBoard({ names, bot, onEnd, net, round = 0, clock = 0 }) {
  const game = useRef(new Chess()).current;
  const [fen, setFen] = useState(game.fen());
  const [from, setFrom] = useState(null);
  const [promo, setPromo] = useState(null);
  const [last, setLast] = useState(null);
  const [origin, setOrigin] = useState(null);
  const [taken, setTaken] = useState([]);
  const [history, setHistory] = useState([]);
  const [drag, setDrag] = useState(null);
  const dragRef = useRef(null);
  const skipClick = useRef(false);
  // Clock: seconds left per side. It starts after White's first move and only runs without a net.
  const [left, setLeft] = useState([clock * 60, clock * 60]);
  const timeUp = clock > 0 && (left[0] <= 0 || left[1] <= 0);
  const turn = game.turn() === "w" ? 0 : 1;
  const over = game.isGameOver() || timeUp;
  const botTurn = bot && !net && turn === 1 && !over;
  const waiting = net && turn !== net.slot && !over;
  const moves = from ? game.moves({ square: from, verbose: true }) : [];

  function move(m, remote = false) {
    if (net && !remote) net.send({ from: m.from, to: m.to, promotion: m.promotion });
    const done = game.move(m);
    setHistory(game.history());
    sfx(done.captured ? "take" : done.flags.includes("k") || done.flags.includes("q") ? "castle" : null);
    if (done.captured) setTaken((t) => [...t, { type: done.captured, color: done.color === "w" ? "b" : "w" }]);
    setOrigin(m.from);
    if (game.isCheckmate()) sfx("win"); else if (game.inCheck()) sfx("ding"); else if (!done.captured && !done.flags.includes("k") && !done.flags.includes("q")) sfx("place");
    setFrom(null); setPromo(null); setLast(m.to); setFen(game.fen());
  }

  useEffect(() => {
    if (!net) return;
    return net.listen(round, (m) => {
      if (game.isGameOver() || (game.turn() === "w" ? 0 : 1) === net.slot) return;
      let found = null;
      try { found = game.moves({ verbose: true }).find((x) => x.from === m.from && x.to === m.to && (x.promotion || "") === (m.promotion || "")); } catch {}
      if (found) move(found, true);
    });
  }, [net, round]);

  useEffect(() => {
    if (!botTurn) return;
    const timer = setTimeout(() => move(chessBotMove(game.fen())), 400);
    return () => clearTimeout(timer);
  }, [fen, botTurn]);

  // The side to move loses seconds once the game is under way.
  useEffect(() => {
    if (!clock || net || over || history.length === 0) return;
    const id = setInterval(() => setLeft((l) => l.map((v, i) => (i === turn ? Math.max(0, v - 0.25) : v))), 250);
    return () => clearInterval(id);
  }, [clock, turn, over, history.length]);
  useEffect(() => { if (clock && !net && !over && history.length && left[turn] > 0 && left[turn] <= 10 && Math.abs(left[turn] % 1) < 0.01) sfx("tick"); }, [left]);

  useEffect(() => {
    if (!over) return;
    const timer = setTimeout(() => onEnd(timeUp ? (left[0] <= 0 ? 1 : 0) : game.isCheckmate() ? 1 - turn : null), 1600);
    return () => clearTimeout(timer);
  }, [over]);

  // Dragging: press an own piece, move, and release over a square. A short tap still works as before.
  function press(e, square, p) {
    if (e.button > 0 || botTurn || waiting || over || !p || p.color !== game.turn()) return;
    dragRef.current = { square, x: e.clientX, y: e.clientY, moved: false, piece: p };
    skipClick.current = false;
    const move_ = (ev) => {
      const d = dragRef.current;
      if (!d) return;
      if (!d.moved && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > 8) { d.moved = true; setFrom(d.square); }
      if (d.moved) setDrag({ x: ev.clientX, y: ev.clientY, piece: d.piece });
    };
    const up = (ev) => {
      removeEventListener("pointermove", move_); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
      const d = dragRef.current; dragRef.current = null; setDrag(null);
      if (!d?.moved) return;
      skipClick.current = true;
      const over_ = document.elementFromPoint(ev.clientX, ev.clientY)?.closest("[data-square]")?.dataset.square;
      const legal = game.moves({ square: d.square, verbose: true }).filter((m) => m.to === over_);
      if (legal.length > 1) { setFrom(d.square); setPromo(over_); }
      else if (legal.length) move(legal[0]);
      else setFrom(null);
    };
    addEventListener("pointermove", move_); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  }

  function tap(square) {
    if (skipClick.current) { skipClick.current = false; return; }
    const found = moves.filter((m) => m.to === square);
    if (found.length > 1) setPromo(square);
    else if (found.length) move(found[0]);
    else setFrom(game.get(square)?.color === game.turn() ? square : null);
  }

  const status = timeUp ? `Waktu habis! ${names[left[0] <= 0 ? 1 : 0]} menang` : game.isCheckmate() ? `Skakmat! ${names[1 - turn]} menang` : over ? "Remis"
    : timeUp ? `Waktu habis! ${names[left[0] <= 0 ? 1 : 0]} menang` : botTurn ? "Bot berpikir" : waiting ? `Menunggu ${names[turn]}` : `${game.inCheck() ? "Skak! " : ""}Giliran ${names[turn]} (${turn ? "hitam" : "putih"})`;

  return (
    <>
      <p className="status" role="status">{status}</p>
      {clock > 0 && !net && <Clock left={left[1]} name={names[1]} active={turn === 1 && !over && history.length > 0} />}
      <Tray pieces={taken.filter((t) => t.color === "b")} label={`Bidak hitam yang dimakan ${names[0]}`} />
      <div className="grid chess" style={{ "--w": 8 }}>
        {game.board().flatMap((row, r) => row.map((p, c) => {
          const square = "abcdefgh"[c] + (8 - r);
          const can = moves.some((m) => m.to === square);
          return (
            <button key={square} data-square={square} disabled={botTurn || waiting || over} onClick={() => tap(square)}
              onPointerDown={(e) => press(e, square, p)}
              className={`${(r + c) % 2 ? "dark" : "light"} ${from === square ? "picked" : ""} ${can ? "hint" : ""} ${last === square || origin === square ? "last" : ""} ${can && p ? "take" : ""}`}
              aria-label={`${square}${p ? ` ${NAMES[p.type]} ${p.color === "w" ? "putih" : "hitam"}` : ""}`}>
              {p && <Piece type={p.type} color={p.color} />}
            </button>
          );
        }))}
      </div>
      <Tray pieces={taken.filter((t) => t.color === "w")} label={`Bidak putih yang dimakan ${names[1]}`} />
      {clock > 0 && !net && <Clock left={left[0]} name={names[0]} active={turn === 0 && !over && history.length > 0} />}
      {history.length > 0 && (
        <ol className="moves" aria-label="Daftar langkah" ref={(el) => el && (el.scrollLeft = el.scrollWidth)}>
          {history.map((san, i) => <li key={i}>{i % 2 === 0 && <i>{i / 2 + 1}.</i>}{san}</li>)}
        </ol>
      )}
      {drag && <span className="ghost" style={{ left: drag.x, top: drag.y }}><Piece type={drag.piece.type} color={drag.piece.color} /></span>}
      {promo && (
        <div className="promo" role="group" aria-label="Pilih bidak promosi">
          <span>Pion jadi</span>
          {["q", "r", "b", "n"].map((type) => (
            <button key={type} aria-label={NAMES[type]} onClick={() => move(moves.find((m) => m.to === promo && m.promotion === type))}>
              <Piece type={type} color={game.turn()} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}
