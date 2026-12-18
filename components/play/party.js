"use client";
import { useEffect, useState } from "react";
import * as party from "../../lib/party";
import { CAST } from "../../lib/cast";
import { Head, Symbol } from "../pieces";
import { sfx } from "../../lib/sound";

function useEnd(winner, onEnd) {
  useEffect(() => {
    if (winner === undefined) return;
    const timer = setTimeout(() => onEnd(winner), 1100);
    return () => clearTimeout(timer);
  }, [winner]);
}

const Turn = ({ who, names, text }) => (
  <p className="status" role="status">{text || `Giliran ${names[who]}`} <Head who={who} className="chip" /></p>
);

const PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
function Die({ value }) {
  return (
    <svg className="die" viewBox="0 0 60 60" role="img" aria-label={value ? `Dadu ${value}` : "Dadu belum dikocok"}>
      <rect x="2" y="2" width="56" height="56" rx="12" fill="#f8fafc" stroke="#0b1730" strokeWidth="3" />
      {value ? PIPS[value - 1].map((p) => <circle key={p} cx={16 + (p % 3) * 14} cy={16 + Math.floor(p / 3) * 14} r="5" fill="#0b1730" />) : null}
    </svg>
  );
}

// Square 0 is bottom left and rows snake upward.
const place = (n) => {
  const row = Math.floor(n / 6), col = row % 2 ? 5 - (n % 6) : n % 6;
  return { row: 5 - row, col };
};
const centre = (n) => [place(n).col * 10 + 5, place(n).row * 10 + 5];

export function Ladder({ names, bot, onEnd }) {
  const [s, setS] = useState(() => party.createLadder(names.length));
  const botTurn = bot && s.turn > 0 && s.winner === undefined;
  const roll = () => { sfx("dice"); setS((old) => party.rollLadder(old)); };
  useEffect(() => {
    if (!botTurn) return;
    const timer = setTimeout(roll, 800);
    return () => clearTimeout(timer);
  }, [s, botTurn]);
  useEnd(s.winner, onEnd);

  return (
    <>
      <Turn who={s.turn} names={names} />
      <div className="ladder">
        {Array.from({ length: 36 }, (_, n) => {
          const { row, col } = place(n);
          return <span key={n} className={(row + col) % 2 ? "sq odd" : "sq"} style={{ gridRow: row + 1, gridColumn: col + 1 }}>{n + 1}</span>;
        })}
        <svg viewBox="0 0 60 60" aria-hidden="true">
          {Object.entries(party.JUMPS).map(([from, to]) => {
            const [x1, y1] = centre(+from), [x2, y2] = centre(to);
            return to > +from ? (
              <g key={from} stroke="#fcd34d" strokeWidth="1" strokeLinecap="round">
                <path d={`M${x1 - 2} ${y1}L${x2 - 2} ${y2}M${x1 + 2} ${y1}L${x2 + 2} ${y2}`} />
                <path d={`M${x1} ${y1}L${x2} ${y2}`} strokeWidth="4" strokeDasharray="0.9 2.6" strokeLinecap="butt" />
              </g>
            ) : (
              <g key={from} fill="none" strokeLinecap="round">
                <path d={`M${x1} ${y1}C${x1 + 9} ${(y1 + y2) / 2 - 4} ${x2 - 9} ${(y1 + y2) / 2 + 4} ${x2} ${y2}`} stroke="#be123c" strokeWidth="2.4" />
                <circle cx={x1} cy={y1} r="2.4" fill="#be123c" />
                <circle cx={x1} cy={y1} r=".7" fill="#fff" />
              </g>
            );
          })}
        </svg>
        {s.at.map((n, i) => {
          const { row, col } = place(n);
          return (
            <span key={i} className="pawn" style={{ left: `${(col + (i % 2) * 0.4) * 16.66}%`, top: `${(row + Math.floor(i / 2) * 0.4) * 16.66}%` }}
              aria-label={`${names[i]} di kotak ${n + 1}`}>
              <Head who={i} />
            </span>
          );
        })}
      </div>
      <div className="dice">
        <Die value={s.roll} />
        <button className="go" disabled={botTurn || s.winner !== undefined} onClick={roll}>Kocok dadu</button>
      </div>
    </>
  );
}

export function Pig({ names, bot, onEnd }) {
  const [s, setS] = useState(() => party.createPig(names.length));
  const botTurn = bot && s.turn > 0 && s.winner === undefined;
  const roll = () => { sfx("dice"); setS((old) => party.rollPig(old)); };
  const bank = () => { sfx("ding"); setS(party.bankPig); };
  useEffect(() => {
    if (!botTurn) return;
    const timer = setTimeout(party.pigBotRolls(s) ? roll : bank, 800);
    return () => clearTimeout(timer);
  }, [s, botTurn]);
  useEnd(s.winner, onEnd);

  return (
    <>
      <Turn who={s.turn} names={names} text={s.roll === 1 && !s.pot ? `Dapat 1. Giliran ${names[s.turn]}` : null} />
      <ul className="meters" aria-label={`Tabungan, menang di ${party.PIG_GOAL}`}>
        {s.score.map((v, i) => (
          <li key={i}><Head who={i} /><span className="bar"><span style={{ width: `${Math.min(100, (v / party.PIG_GOAL) * 100)}%`, background: CAST[i].color }} /></span><b>{v}</b></li>
        ))}
      </ul>
      <div className="pot">
        <Die value={s.roll} />
        <p>Terkumpul giliran ini <b>{s.pot}</b></p>
      </div>
      <div className="dice">
        <button className="go" disabled={botTurn || s.winner !== undefined} onClick={roll}>Kocok</button>
        <button className="plain" disabled={botTurn || !s.pot || s.winner !== undefined} onClick={bank}>Simpan</button>
      </div>
    </>
  );
}

export function Memory({ names, bot, onEnd }) {
  const [s, setS] = useState(() => party.createMemory(names.length));
  const botTurn = bot && s.turn > 0 && s.winner === undefined;
  useEffect(() => {
    if (s.open.length === 2) {
      const timer = setTimeout(() => setS(party.settle), 900);
      return () => clearTimeout(timer);
    }
    if (!botTurn) return;
    const timer = setTimeout(() => setS((old) => party.flip(old, party.memoryBot(old))), 650);
    return () => clearTimeout(timer);
  }, [s, botTurn]);
  useEnd(s.winner, onEnd);

  return (
    <>
      <Turn who={s.turn} names={names} />
      <p className="tally">{names.map((n, i) => `${n} ${s.score[i]}`).join(", ")} pasang</p>
      <div className="memory">
        {s.cards.map((card, i) => {
          const owner = s.owner[i], up = owner !== null || s.open.includes(i);
          return (
            <button key={i} className={up ? "up" : ""} disabled={botTurn || up || s.open.length === 2}
              style={owner === null ? undefined : { borderColor: CAST[owner].color }}
              onClick={() => setS((old) => party.flip(old, i))}
              aria-label={`Kartu ${i + 1}${up ? `, gambar ${card + 1}` : ", tertutup"}`}>
              {up && <Symbol n={card} />}
            </button>
          );
        })}
      </div>
    </>
  );
}
