"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { games } from "../../lib/games";
import Grid from "./grid";
import ChessBoard from "./chess";
import Arena from "./arena";
import Quick from "./quick";
import { SoundToggle } from "../sound";
import { sfx } from "../../lib/sound";
import Tap from "./tap";
import { Ladder, Pig, Memory } from "./party";
import { Head } from "../pieces";

export default function Match({ id }) {
  const game = games.find((g) => g.id === id);
  const [me, setMe] = useState("Pemain 1");
  const [mode, setMode] = useState("bot");
  const [count, setCount] = useState(2);
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState([]);
  const [round, setRound] = useState(0);
  const [ended, setEnded] = useState(undefined);

  useEffect(() => {
    try { setMe(localStorage.getItem("nama")?.trim() || "Pemain 1"); } catch {}
  }, []);

  const bot = mode === "bot";
  const names = Array.from({ length: count }, (_, i) =>
    i === 0 ? me : bot ? (count > 2 ? `Bot ${i}` : "Bot") : `Pemain ${i + 1}`);
  const champion = score.findIndex((s) => s >= game.target);

  useEffect(() => {
    if (ended === undefined) return;
    // A match win gets the fanfare, a single point a short jingle, a draw a soft double note.
    sfx(champion >= 0 ? "win" : ended === null ? "draw" : "point");
  }, [ended]);

  function start() {
    sfx("go");
    setScore(Array(count).fill(0));
    setEnded(undefined);
    setRound((r) => r + 1);
    setPlaying(true);
  }

  function finish(winner) {
    setEnded(winner);
    if (winner !== null) setScore((s) => s.map((v, i) => (i === winner ? v + 1 : v)));
  }

  function next() {
    setEnded(undefined);
    setRound((r) => r + 1);
  }

  const props = { names, bot, onEnd: finish };

  return (
    <main className={`play ${game.id}`}>
      <header>
        <Link className="plain" href="/#game">Kembali</Link>
        <h1>{game.name}</h1>
        <SoundToggle short className="plain hush" />
      </header>

      {!playing ? (
        <section className="setup">
          <p>{game.rules}</p>
          <ul className="cast" aria-label="Pemeran">
            {names.map((n, i) => <li key={i}><Head who={i} />{n}</li>)}
          </ul>
          <fieldset>
            <legend>Lawan siapa?</legend>
            {[["bot", "Lawan bot"], ["local", "Di 1 HP"]].map(([value, label]) => (
              <label key={value}><input type="radio" name="mode" checked={mode === value} onChange={() => setMode(value)} />{label}</label>
            ))}
          </fieldset>
          {game.max > 2 && (
            <fieldset>
              <legend>Jumlah pemain</legend>
              {[2, 3, 4].map((n) => (
                <label key={n}><input type="radio" name="count" checked={count === n} onChange={() => setCount(n)} />{n}</label>
              ))}
            </fieldset>
          )}
          <button className="go" onClick={start}>Mulai main</button>
          <p className="note">Mode online belum tersedia.</p>
        </section>
      ) : (
        <>
          {game.target > 1 && (
            <ul className="score" aria-label={`Skor, menang di ${game.target} poin`}>
              {names.map((n, i) => <li key={i}><Head who={i} />{n}<b>{score[i]}</b></li>)}
            </ul>
          )}
          {game.kind === "board" && <Grid key={round} id={game.id} {...props} />}
          {game.kind === "chess" && <ChessBoard key={round} {...props} />}
          {game.kind === "quick" && <Quick key={round} id={game.id} {...props} />}
          {game.kind === "tap" && <Tap key={round} id={game.id} {...props} />}
          {game.kind === "ladder" && <Ladder key={round} {...props} />}
          {game.kind === "pig" && <Pig key={round} {...props} />}
          {game.kind === "memory" && <Memory key={round} {...props} />}
          {(game.kind === "sumo" || game.kind === "race") && <Arena key={round} kind={game.kind} {...props} />}
          <button className="plain" onClick={() => setPlaying(false)}>Berhenti dan ganti mode</button>

          {ended !== undefined && (
            <div className="result" role="alertdialog" aria-label="Hasil">
              <div>
                {(champion >= 0 || ended !== null) && <Head who={champion >= 0 ? champion : ended} mood="senang" className="winner" />}
                <h2>{champion >= 0 ? `${names[champion]} menang!` : ended === null ? "Seri" : `Poin untuk ${names[ended]}`}</h2>
                {champion >= 0 || (game.target === 1 && ended === null) ? (
                  <>
                    <button className="go" autoFocus onClick={start}>Main lagi</button>
                    <Link className="plain" href="/#game">Pilih permainan</Link>
                    <Link className="plain" href="/">Selesai</Link>
                  </>
                ) : (
                  <button className="go" autoFocus onClick={next}>Ronde berikutnya</button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}
