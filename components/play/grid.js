"use client";
import { useEffect, useState } from "react";
import { boards, botMove } from "../../lib/board";
import { pack, unpack } from "../../lib/more";

export default function Grid({ id, names, bot, onEnd }) {
  const rules = boards[id];
  const [state, setState] = useState(rules.init);
  const [last, setLast] = useState(null);
  const [from, setFrom] = useState(null);
  const result = rules.result(state);
  const botTurn = bot && state.turn === 1 && result === null;
  const moves = result === null && !botTurn ? (rules.legal || rules.moves)(state) : [];
  const owner = rules.owner || ((v) => (v === 0 || v === 1 ? v : null));
  // A multiple jump in checkers must continue with the same piece.
  const picked = state.chain ?? from;

  function play(move) {
    setState(rules.play(state, move));
    setLast(unpack(move).to);
    setFrom(null);
  }

  useEffect(() => {
    if (!botTurn) return;
    const timer = setTimeout(() => play(botMove(rules, state)), 550);
    return () => clearTimeout(timer);
  }, [state, botTurn]);

  useEffect(() => {
    if (result === null) return;
    const timer = setTimeout(() => onEnd(result === "seri" ? null : result), 900);
    return () => clearTimeout(timer);
  }, [result]);

  // What tapping cell i does right now, or undefined when nothing.
  function action(i) {
    if (id === "empat") {
      const move = moves.find((m) => m % rules.w === i % rules.w);
      return move === undefined ? undefined : () => play(move);
    }
    if (rules.cellsOf) {
      const move = moves.includes(i) ? i : moves.find((m) => rules.cellsOf(m, state).includes(i));
      return move === undefined ? undefined : () => play(move);
    }
    if (moves.includes(i)) return () => play(i);
    if (!rules.select) return undefined;
    if (picked !== null && moves.includes(pack(picked, i))) return () => play(pack(picked, i));
    if (moves.some((m) => unpack(m).from === i)) return () => setFrom(i);
    return undefined;
  }

  const count = (who) => state.cells.filter((v) => v === who).length;
  const status = (
    <p className="status" role="status">
      {result !== null ? "Ronde selesai" : botTurn ? "Bot berpikir" : `Giliran ${names[state.turn]}`}
      <i className={`chip p${state.turn}`} aria-hidden="true" />
    </p>
  );

  if (id === "congklak") {
    const hole = (i) => {
      const run = action(i);
      return (
        <button key={i} className={`hole p${Math.floor(i / 8)} ${last === i ? "last" : ""}`} disabled={!run} onClick={run}
          style={{ gridRow: i < 7 ? 8 - i : i - 6, gridColumn: i < 7 ? 2 : 1 }}
          aria-label={`Lubang ${(i % 8) + 1} milik ${names[Math.floor(i / 8)]}, ${state.cells[i]} biji`}>
          {state.cells[i]}
        </button>
      );
    };
    const barn = (who) => (
      <div className={`barn p${who}`} style={{ gridRow: who === 0 ? 1 : 9 }}>
        <span>Lumbung {names[who]}</span><b>{state.cells[who * 8 + 7]}</b>
      </div>
    );
    return (
      <>
        {status}
        <div className="holes">
          {barn(0)}
          {state.cells.map((_, i) => (i % 8 === 7 ? null : hole(i)))}
          {barn(1)}
        </div>
      </>
    );
  }

  const boxes = id === "kotak";
  const tally = id === "othello" || id === "infeksi" ? `${names[0]} ${count(0)} koin, ${names[1]} ${count(1)} koin`
    : boxes ? `${names[0]} ${rules.owned(state, 0)} kotak, ${names[1]} ${rules.owned(state, 1)} kotak`
    : id === "hex" ? `${names[0]} kiri ke kanan, ${names[1]} atas ke bawah`
    : id === "domino" ? `${names[0]} mendatar, ${names[1]} tegak` : null;

  return (
    <>
      {status}
      {tally && <p className="tally">{tally}</p>}
      <div className={`grid g-${id}`} style={{ "--w": rules.w }}>
        {state.cells.map((v, i) => {
          const run = action(i);
          const r = Math.floor(i / rules.w), c = i % rules.w;
          const who = owner(v);
          if (boxes && r % 2 === c % 2) {
            return <span key={i} className={r % 2 ? `box ${v === null ? "" : `p${v}`}` : "dot"}>{r % 2 && v !== null ? names[v][0] : ""}</span>;
          }
          const target = picked !== null && moves.includes(pack(picked, i));
          const hint = target || (id === "othello" && run);
          const classes = [
            last === i && "last", hint && "hint", picked === i && "picked",
            id === "dam" && (r + c) % 2 === 0 && "light", boxes && v !== null && `taken p${v}`,
          ].filter(Boolean).join(" ");
          return (
            <button key={i} className={classes} disabled={!run} onClick={run} style={id === "hex" ? { "--r": r } : undefined}
              aria-label={`Baris ${r + 1} kolom ${c + 1}${who === null ? "" : `, ${names[who]}`}${v === "ada" ? ", masih ada" : ""}${v > 1 ? " raja" : ""}`}>
              {v === "ada" && <span className="token">{id === "cokelat" && i === 0 ? "racun" : ""}</span>}
              {who !== null && !boxes && (
                <span key={v} className={`piece p${who}`}>
                  {id === "tictactoe" || id === "terbalik" ? (who ? "O" : "X") : v > 1 ? "R" : ""}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}
