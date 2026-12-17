"use client";
import { useEffect, useState } from "react";
import { boards, botMove } from "../../lib/board";

export default function Grid({ id, names, bot, onEnd }) {
  const rules = boards[id];
  const [state, setState] = useState(rules.init);
  const [last, setLast] = useState(null);
  const result = rules.result(state);
  const botTurn = bot && state.turn === 1 && result === null;
  const moves = result === null ? rules.moves(state) : [];

  function play(move) {
    setState(rules.play(state, move));
    setLast(move);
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

  // In Connect Four the whole column is the target.
  const target = (i) => (id === "empat" ? moves.find((m) => m % rules.w === i % rules.w) : moves.includes(i) ? i : undefined);
  const count = (who) => state.cells.filter((v) => v === who).length;

  return (
    <>
      <p className="status" role="status">
        {result !== null ? "Ronde selesai" : botTurn ? "Bot berpikir" : `Giliran ${names[state.turn]}`}
        <i className={`chip p${state.turn}`} aria-hidden="true" />
      </p>
      {id === "othello" && <p className="tally">{names[0]} {count(0)} koin, {names[1]} {count(1)} koin</p>}
      <div className={`grid g-${id}`} style={{ "--w": rules.w }}>
        {state.cells.map((v, i) => {
          const move = botTurn ? undefined : target(i);
          return (
            <button key={i} className={`${last === i ? "last" : ""} ${id === "othello" && move !== undefined ? "hint" : ""}`}
              disabled={move === undefined} onClick={() => play(move)}
              aria-label={`Baris ${Math.floor(i / rules.w) + 1} kolom ${(i % rules.w) + 1}${v === null ? "" : `, ${names[v]}`}`}>
              {v !== null && <span key={v} className={`piece p${v}`}>{id === "tictactoe" ? (v ? "O" : "X") : ""}</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}
