"use client";
import Chess3D from "./chess3d";
import { useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import { chessBotMove } from "../../lib/chess-bot";
import { sfx } from "../../lib/sound";

// Staunton-style set drawn for this site: plinth, body and one landmark per piece, layered so the silhouettes read at 40px.
const BASE = "M10 40h25v-2.500c0-1.500-1.500-2.500-3-3H13c-1.500.500-3 1.500-3 3z";
const SHAPES = {
  p: { body: ["M16.500 34c0-7 2.500-10 6-12.500 3.500 2.500 6 5.500 6 12.500z", "M15 22.500h15l-1.500 3h-12z"], head: ["M22.500 7.500a5.500 5.500 0 110 11 5.500 5.500 0 010-11z"] },
  r: { body: ["M14.500 17h16l-1.500 4.500v12l3 1.500H13l3-1.500v-12z", "M11.500 8h5v3h3.500V8h5v3H29V8h5v9H11.500z"], line: ["M14.500 17h16"] },
  b: { body: ["M17 27h11c0 5 2 6.500 4.500 8H12.500c2.500-1.500 4.500-3 4.500-8z", "M15 24h15v3.500H15z"], head: ["M22.500 5.500c4.500 0 7.500 4 7.500 8.500 0 3.500-2.500 7-5 8.500h-5c-2.500-1.500-5-5-5-8.500 0-4.500 3-8.500 7.500-8.500z", "M22.500 2.500a2.200 2.200 0 110 4.400 2.200 2.200 0 010-4.400z"], line: ["M20 14.500l5 5"] },
  n: { body: ["M12.500 35c-.500-8 2-12.500 7.500-16.500l-7.500 3-3.500-3.500c2.500-6 8-10.500 13.500-11.500l1.500-3.500 3 3.500c7.500 2 12.500 9 12 18.500-.200 4-.800 7-1.500 10z"], line: ["M23.500 9.500l-1.500 4"], dot: [[19.500, 14]] },
  q: { body: ["M12 34l-3.500-18 7.500 7.500 3.500-11 3.500 11 3.500-11 3.500 11 7.500-7.500L33 34z", "M13 34h19v3H13z"], dot: [[8.500, 14.500], [15.500, 9.500], [22.500, 7.500], [29.500, 9.500], [36.500, 14.500]], dotR: 2.300 },
  k: { body: ["M13 35c-4.500-5.500-5.500-13 .500-15.500 3.500-1.200 6.500.800 9 4 2.500-3.200 5.500-5.200 9-4 6 2.500 5 10 .500 15.500z"], head: ["M21 2.500h3V5.500h3v3h-3V11.500h-3V8.500h-3v-3h3z"], line: ["M22.500 12.500v10"] },
};
export const BOARDS = [["turnamen", "Turnamen"], ["kayu", "Kayu"], ["marmer", "Marmer"], ["biru", "Biru"]];
export const boardTheme = () => { try { return localStorage.getItem("papan") || "turnamen"; } catch { return "turnamen"; } };
const NAMES = { p: "pion", r: "benteng", n: "kuda", b: "gajah", q: "ratu", k: "raja" };

const Piece = ({ type, color }) => {
  const sh = SHAPES[type];
  const fill = `url(#chess-${color})`;
  return (
    <svg viewBox="0 0 45 45" aria-hidden="true" className={`man ${color}`}>
      <path d={BASE} fill={fill} />
      {sh.body.map((d, i) => <path key={i} d={d} fill={fill} />)}
      {sh.head && sh.head.map((d, i) => <path key={`h${i}`} d={d} fill={fill} />)}
      {sh.dot && sh.dot.map(([x, y], i) => <circle key={`c${i}`} cx={x} cy={y} r={sh.dotR || 1.300} className={sh.dotR ? undefined : "eye"} fill={sh.dotR ? fill : undefined} />)}
      {sh.line && sh.line.map((d, i) => <path key={`l${i}`} d={d} className="cut" fill="none" />)}
    </svg>
  );
};

// Gradients live in one zero-size svg so every piece (and the drag ghost) can point at them.
const Defs = () => (
  <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="chess-w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fffdf6" /><stop offset=".55" stopColor="#efe4c8" /><stop offset="1" stopColor="#c2b08a" /></linearGradient>
      <linearGradient id="chess-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6b7082" /><stop offset=".5" stopColor="#2a2e3b" /><stop offset="1" stopColor="#0c0e15" /></linearGradient>
    </defs>
  </svg>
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
  const [pre, setPre] = useState(null);
  const [resigned, setResigned] = useState(null);
  const [ask, setAsk] = useState(false);
  const [copied, setCopied] = useState(false);
  const [full3d, setFull3d] = useState(false);
  useEffect(() => { try { const v = localStorage.getItem("catur3d"); if (v === "on" || (v !== "off" && document.documentElement.dataset.view === "3d")) setFull3d(true); } catch {} }, []);
  function toggle3d() { const n = !full3d; setFull3d(n); try { localStorage.setItem("catur3d", n ? "on" : "off"); } catch {} }
  const dragRef = useRef(null);
  const skipClick = useRef(false);
  // Clock: seconds left per side. It starts after White's first move and only runs without a net.
  const [left, setLeft] = useState([clock * 60, clock * 60]);
  const timeUp = clock > 0 && (left[0] <= 0 || left[1] <= 0);
  const turn = game.turn() === "w" ? 0 : 1;
  const over = game.isGameOver() || timeUp || resigned !== null;
  const botTurn = bot && !net && turn === 1 && !over;
  const waiting = net && turn !== net.slot && !over;
  // While the bot thinks the player may queue one move. Targets come from the same position with White to move.
  const sim = (() => { if (!botTurn || !from) return null; try { const f = game.fen().split(" "); f[1] = "w"; f[3] = "-"; return new Chess(f.join(" ")); } catch { return null; } })();
  const moves = from ? (botTurn ? (sim ? sim.moves({ square: from, verbose: true }) : []) : game.moves({ square: from, verbose: true })) : [];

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

  // A queued move plays as soon as it is the player's turn, or is dropped with a buzz if the bot made it illegal.
  useEffect(() => {
    if (!pre || over || botTurn || turn !== 0 || net) return;
    const found = game.moves({ verbose: true }).find((m) => m.from === pre.from && m.to === pre.to && (!m.promotion || m.promotion === "q"));
    setPre(null);
    if (!found) { sfx("wrong"); return; }
    const timer = setTimeout(() => move(found), 160);
    return () => clearTimeout(timer);
  }, [fen]);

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
    const timer = setTimeout(() => onEnd(resigned !== null ? 1 - resigned : timeUp ? (left[0] <= 0 ? 1 : 0) : game.isCheckmate() ? 1 - turn : null), 1600);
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
    if (botTurn) {
      if (pre && (pre.from === square || pre.to === square)) { setPre(null); setFrom(null); return; }
      const target = moves.find((m) => m.to === square);
      if (from && target) { setPre({ from, to: square }); setFrom(null); sfx("tick"); return; }
      setFrom(game.get(square)?.color === "w" ? square : null);
      return;
    }
    const found = moves.filter((m) => m.to === square);
    if (found.length > 1) setPromo(square);
    else if (found.length) move(found[0]);
    else setFrom(game.get(square)?.color === game.turn() ? square : null);
  }

  const status = resigned !== null ? `${names[resigned]} menyerah. ${names[1 - resigned]} menang` : timeUp ? `Waktu habis! ${names[left[0] <= 0 ? 1 : 0]} menang` : game.isCheckmate() ? `Skakmat! ${names[1 - turn]} menang` : over ? "Remis"
    : timeUp ? `Waktu habis! ${names[left[0] <= 0 ? 1 : 0]} menang` : botTurn ? "Bot berpikir" : waiting ? `Menunggu ${names[turn]}` : `${game.inCheck() ? "Skak! " : ""}Giliran ${names[turn]} (${turn ? "hitam" : "putih"})`;

  return (
    <>
      <p className="status" role="status">{status}</p>
      {clock > 0 && !net && <Clock left={left[1]} name={names[1]} active={turn === 1 && !over && history.length > 0} />}
      <Tray pieces={taken.filter((t) => t.color === "b")} label={`Bidak hitam yang dimakan ${names[0]}`} />
      <Defs />
      {full3d ? (
        <Chess3D onFail={() => setFull3d(false)} board={game.board()} selected={from} hints={moves.map((m) => m.to)} last={origin && last ? [origin, last] : null} disabled={waiting || over} onSquare={tap} startView={net && net.slot === 1 ? "hitam" : "putih"} />
      ) : (
      <div className="grid chess" data-board={boardTheme()} style={{ "--w": 8 }}>
        {game.board().flatMap((row, r) => row.map((p, c) => {
          const square = "abcdefgh"[c] + (8 - r);
          const can = moves.some((m) => m.to === square);
          return (
            <button key={square} data-square={square} disabled={waiting || over} onClick={() => tap(square)}
              onPointerDown={(e) => press(e, square, p)}
              className={`${(r + c) % 2 ? "dark" : "light"} ${from === square ? "picked" : ""} ${can ? "hint" : ""} ${last === square || origin === square ? "last" : ""} ${can && p ? "take" : ""} ${pre && (pre.from === square || pre.to === square) ? "pre" : ""}`}
              aria-label={`${square}${p ? ` ${NAMES[p.type]} ${p.color === "w" ? "putih" : "hitam"}` : ""}`}>
              {c === 0 && <i className="co rk">{8 - r}</i>}
              {r === 7 && <i className="co fl">{"abcdefgh"[c]}</i>}
              {p && <Piece type={p.type} color={p.color} />}
            </button>
          );
        }))}
      </div>
      )}
      <Tray pieces={taken.filter((t) => t.color === "w")} label={`Bidak putih yang dimakan ${names[1]}`} />
      {clock > 0 && !net && <Clock left={left[0]} name={names[0]} active={turn === 0 && !over && history.length > 0} />}
      {history.length > 0 && (
        <ol className="moves" aria-label="Daftar langkah" ref={(el) => el && (el.scrollLeft = el.scrollWidth)}>
          {history.map((san, i) => <li key={i}>{i % 2 === 0 && <i>{i / 2 + 1}.</i>}{san}</li>)}
        </ol>
      )}
      <div className="chessbar"><button className="plain" aria-pressed={full3d} onClick={toggle3d}>{full3d ? "Papan biasa" : "Papan 3D penuh"}</button></div>
      {!over && (
        <div className="chessbar">
          {!net && history.length > 0 && (ask
            ? (<><button className="plain" onClick={() => { setResigned(botTurn ? 0 : turn); setAsk(false); sfx("wrong"); }}>Yakin menyerah</button><button className="plain" onClick={() => setAsk(false)}>Batal</button></>)
            : <button className="plain" onClick={() => setAsk(true)}>Menyerah</button>)}
          {pre && <button className="plain" onClick={() => setPre(null)}>Batalkan langkah antrean</button>}
          {history.length > 0 && <button className="plain" onClick={async () => {
            const text = game.pgn();
            try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement("textarea"); t.value = text; document.body.append(t); t.select(); try { document.execCommand("copy"); } catch {} t.remove(); }
            setCopied(true); setTimeout(() => setCopied(false), 1600);
          }}>{copied ? "PGN tersalin" : "Salin PGN"}</button>}
        </div>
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
