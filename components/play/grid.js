"use client";
import { useEffect, useState } from "react";
import { boards, botMove } from "../../lib/board";
import { sfx } from "../../lib/sound";
import { pack, unpack } from "../../lib/more";
import { Head, Mark, Crown, Match, Chocolate, Seeds } from "../pieces";

export default function Grid({ id, names, bot, onEnd, net, round = 0 }) {
  const rules = boards[id];
  const [state, setState] = useState(rules.init);
  const [last, setLast] = useState(null);
  const [from, setFrom] = useState(null);
  const [trail, setTrail] = useState(null);
  const result = rules.result(state);
  const botTurn = bot && !net && state.turn === 1 && result === null;
  const waiting = net && state.turn !== net.slot && result === null;
  const moves = result === null && !botTurn && !waiting ? (rules.legal || rules.moves)(state) : [];
  const owner = rules.owner || ((v) => (v === 0 || v === 1 ? v : null));
  // A multiple jump in checkers must continue with the same piece.
  const picked = state.chain ?? from;

  // Apply a move that came from the other phone, only if the rules allow it right now.
  useEffect(() => {
    if (!net) return;
    return net.listen(round, (move) => setState((s) => {
      if (rules.result(s) !== null || s.turn === net.slot) return s;
      if (!(rules.legal || rules.moves)(s).includes(move)) return s;
      sfx("place");
      const u = unpack(move);
      setLast(u.to);
      setTrail(rules.select && u.from >= 0 && u.from !== u.to ? { ...u, n: Date.now() } : null);
      return rules.play(s, move);
    }));
  }, [net, round]);

  function play(move) {
    net?.send(move);
    sfx("place");
    setState(rules.play(state, move));
    const u = unpack(move);
    setLast(u.to);
    // Piece games: remember where the piece came from so it can slide over.
    setTrail(rules.select && u.from >= 0 && u.from !== u.to ? { ...u, n: (trail?.n || 0) + 1 } : null);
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
    // Removal squares are plain cell numbers, piece moves are packed.
    if (!rules.select) return undefined;
    if (picked !== null && moves.includes(pack(picked, i))) return () => play(pack(picked, i));
    if (moves.some((m) => unpack(m).from === i)) return () => setFrom(i);
    return undefined;
  }

  const count = (who) => state.cells.filter((v) => v === who).length;
  const status = (
    <p className="status" role="status">
      {result !== null ? "Ronde selesai" : botTurn ? "Bot berpikir" : waiting ? `Menunggu ${names[state.turn]}` : `Giliran ${names[state.turn]}`}
      <Head who={state.turn} className="chip" />
    </p>
  );

  if (id === "congklak") {
    const hole = (i) => {
      const run = action(i);
      return (
        <button key={i} className={`hole p${Math.floor(i / 8)} ${last === i ? "last" : ""}`} disabled={!run} onClick={run}
          style={{ gridRow: i < 7 ? 8 - i : i - 6, gridColumn: i < 7 ? 2 : 1 }}
          aria-label={`Lubang ${(i % 8) + 1} milik ${names[Math.floor(i / 8)]}, ${state.cells[i]} biji`}>
          <Seeds count={state.cells[i]} /><b>{state.cells[i]}</b>
        </button>
      );
    };
    const barn = (who) => (
      <div className={`barn p${who}`} style={{ gridRow: who === 0 ? 1 : 9 }}>
        <span><Head who={who} className="chip" /> Lumbung {names[who]}</span><b>{state.cells[who * 8 + 7]}</b>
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
    : id === "jepit" ? `Jepitan: ${names[0]} ${state.caught[0]}, ${names[1]} ${state.caught[1]} dari 5`
    : id === "kurung" ? (state.breaking ? "Sekarang hancurkan satu kotak" : "Pindah satu langkah")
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
            return <span key={i} className={r % 2 ? `box ${v === null ? "" : `p${v}`}` : "dot"}>{r % 2 && v !== null ? <Head who={v} mood="senang" /> : null}</span>;
          }
          const target = picked !== null && moves.includes(pack(picked, i));
          const hint = target || (id === "othello" && run);
          const classes = [
            last === i && "last", hint && "hint", picked === i && "picked",
            id === "dam" && (r + c) % 2 === 0 && "light", v === "x" && "blocked", boxes && v !== null && `taken p${v}`,
          ].filter(Boolean).join(" ");
          return (
            <button key={i} className={classes} disabled={!run} onClick={run} style={id === "hex" ? { "--r": r } : id === "domino" ? { gridRow: r + 1, gridColumn: c + 1 } : undefined}
              aria-label={`Baris ${r + 1} kolom ${c + 1}${who === null ? "" : `, ${names[who]}`}${v === "ada" ? ", masih ada" : ""}${v > 1 ? " raja" : ""}`}>
              {v === "X" && <span className="piece"><Mark who={0} /></span>}
              {v === "ada" && (id === "korek" ? <Match /> : id === "tumpuk" ? <span className="stone" /> : <Chocolate poison={i === 0} />)}
              {who !== null && !boxes && id !== "domino" && (
                <span key={trail && trail.to === i ? `m${trail.n}` : v} className={`piece ${trail && trail.to === i ? "slide" : ""}`}
                  style={trail && trail.to === i ? { "--dx": (trail.from % rules.w) - c, "--dy": Math.floor(trail.from / rules.w) - r } : undefined}>
                  {id === "tictactoe" || id === "terbalik" ? <Mark who={who} /> : <Head who={who} mood={result === who ? "senang" : "biasa"} />}
                  {v > 1 && <Crown />}
                </span>
              )}
            </button>
          );
        })}
        {/* Each domino is one tile across its two squares. */}
        {(state.laid || []).map(({ at, who }) => (
          <span key={at} className={`bone p${who}`} style={{
            gridRow: `${Math.floor(at / rules.w) + 1} / span ${who === 0 ? 1 : 2}`,
            gridColumn: `${(at % rules.w) + 1} / span ${who === 0 ? 2 : 1}`,
          }}>
            <Head who={who} /><Head who={who} />
          </span>
        ))}
      </div>
    </>
  );
}
