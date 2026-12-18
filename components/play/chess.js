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

const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9 };
function Tray({ pieces, label }) {
  const lead = pieces.reduce((n, p) => n + (WORTH[p.type] || 0), 0);
  return (
    <p className="tray" aria-label={`${label}: ${pieces.length}`}>
      {pieces.length === 0 ? <span className="none">belum ada</span> : pieces.map((p, i) => <Piece key={i} type={p.type} color={p.color} />)}
      {lead > 0 && <b>+{lead}</b>}
    </p>
  );
}

export default function ChessBoard({ names, bot, onEnd, net, round = 0 }) {
  const game = useRef(new Chess()).current;
  const [fen, setFen] = useState(game.fen());
  const [from, setFrom] = useState(null);
  const [promo, setPromo] = useState(null);
  const [last, setLast] = useState(null);
  const [origin, setOrigin] = useState(null);
  const [taken, setTaken] = useState([]);
  const turn = game.turn() === "w" ? 0 : 1;
  const over = game.isGameOver();
  const botTurn = bot && !net && turn === 1 && !over;
  const waiting = net && turn !== net.slot && !over;
  const moves = from ? game.moves({ square: from, verbose: true }) : [];

  function move(m, remote = false) {
    if (net && !remote) net.send({ from: m.from, to: m.to, promotion: m.promotion });
    const done = game.move(m);
    if (done.captured) setTaken((t) => [...t, { type: done.captured, color: done.color === "w" ? "b" : "w" }]);
    setOrigin(m.from);
    sfx(game.isCheckmate() ? "wrong" : game.inCheck() ? "ding" : "place");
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

  useEffect(() => {
    if (!over) return;
    const timer = setTimeout(() => onEnd(game.isCheckmate() ? 1 - turn : null), 1600);
    return () => clearTimeout(timer);
  }, [over]);

  function tap(square) {
    const found = moves.filter((m) => m.to === square);
    if (found.length > 1) setPromo(square);
    else if (found.length) move(found[0]);
    else setFrom(game.get(square)?.color === game.turn() ? square : null);
  }

  const status = game.isCheckmate() ? `Skakmat! ${names[1 - turn]} menang` : over ? "Remis"
    : botTurn ? "Bot berpikir" : waiting ? `Menunggu ${names[turn]}` : `${game.inCheck() ? "Skak! " : ""}Giliran ${names[turn]} (${turn ? "hitam" : "putih"})`;

  return (
    <>
      <p className="status" role="status">{status}</p>
      <Tray pieces={taken.filter((t) => t.color === "b")} label={`Bidak hitam yang dimakan ${names[0]}`} />
      <div className="grid chess" style={{ "--w": 8 }}>
        {game.board().flatMap((row, r) => row.map((p, c) => {
          const square = "abcdefgh"[c] + (8 - r);
          const can = moves.some((m) => m.to === square);
          return (
            <button key={square} disabled={botTurn || waiting || over} onClick={() => tap(square)}
              className={`${(r + c) % 2 ? "dark" : "light"} ${from === square ? "picked" : ""} ${can ? "hint" : ""} ${last === square || origin === square ? "last" : ""} ${can && p ? "take" : ""}`}
              aria-label={`${square}${p ? ` ${NAMES[p.type]} ${p.color === "w" ? "putih" : "hitam"}` : ""}`}>
              {p && <Piece type={p.type} color={p.color} />}
            </button>
          );
        }))}
      </div>
      <Tray pieces={taken.filter((t) => t.color === "w")} label={`Bidak putih yang dimakan ${names[1]}`} />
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
