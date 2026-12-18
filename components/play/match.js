"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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
import { LEVELS, getLevel, setLevel } from "../../lib/level";
import { readStats, record } from "../../lib/stats";

const HOW = {
  chess: ["Ketuk bidak sendiri, titik hijau muncul.", "Ketuk titik untuk jalan.", "Skak mat raja lawan untuk menang."],
  board: ["Giliran kamu dan lawan bergantian.", "Ketuk kotak yang menyala untuk jalan.", "Cek aturan singkat di atas untuk cara menang."],
  sumo: ["Dorong lawan keluar dari ring.", "Tahan tombol kamu untuk menabrak, lepas untuk diam.", "Yang terakhir tersisa dapat poin."],
  race: ["Ketuk tombol kamu cepat supaya mobil melaju.", "Hindari rintangan, lewati garis finis duluan.", "Tiga ronde, poin terbanyak menang."],
  quick: ["Tunggu soal muncul di layar.", "Kalau jawabannya benar, ketuk tombol kamu secepatnya.", "Salah ketuk berarti kamu kena pusing. Yang tercepat dapat poin."],
  tap: ["Ketuk tombol kamu sebanyak dan secepat mungkin.", "Perhatikan tanda di layar: kadang harus menunggu dulu.", "Yang paling cepat dapat poin."],
  ladder: ["Ketuk Lempar dadu di giliran kamu.", "Bidak maju sesuai angka, tangga naik, ular turun.", "Sampai kotak terakhir duluan menang."],
  pig: ["Lempar dadu sebanyak yang kamu berani.", "Angka 1 menghapus poin giliran ini.", "Ketuk Simpan sebelum sial, capai target duluan."],
  memory: ["Ketuk dua kartu untuk membukanya.", "Kalau sama, kartu jadi milikmu dan jalan lagi.", "Kartu terbanyak menang."],
};

const COLORS = ["#38bdf8", "#ff7a1a", "#4ade80", "#fde047", "#f472b6"];
function Confetti() {
  // Fixed pseudo-random layout so server and client agree.
  const bits = Array.from({ length: 36 }, (_, i) => ({
    l: `${(i * 37) % 100}%`, c: COLORS[i % 5], d: `${1.6 + ((i * 7) % 10) / 8}s`, w: `${((i * 5) % 8) / 10}s`,
    x: `${((i * 53) % 120) - 60}px`, r: `${(i * 97) % 720}deg`,
  }));
  return <div className="confetti" aria-hidden="true">{bits.map((b, i) => <i key={i} style={{ "--l": b.l, "--c": b.c, "--d": b.d, "--w": b.w, "--x": b.x, "--r": b.r }} />)}</div>;
}

export default function Match({ id }) {
  const game = games.find((g) => g.id === id);
  const [me, setMe] = useState("Pemain 1");
  const [mode, setMode] = useState("bot");
  const [level, setLvl] = useState(1);
  useEffect(() => setLvl(getLevel()), []);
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

  const [stat, setStat] = useState(null);
  useEffect(() => setStat(readStats()[id] || null), [id, playing]);

  // The score is read through a ref so the effect never sees an older round's value.
  const champRef = useRef(-1);
  champRef.current = champion;
  useEffect(() => {
    if (ended === undefined) return;
    const won = champRef.current;
    // A match win gets the fanfare, a single point a short jingle, a draw a soft double note.
    sfx(won >= 0 ? "win" : ended === null ? "draw" : "point");
    const over = won >= 0 || (game.target === 1 && ended === null);
    if (over && bot) record(id, won < 0 ? "seri" : won === 0 ? "menang" : "kalah");
  }, [ended, round]);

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
          {stat && (
            <p className="record" aria-label="Rekor kamu melawan bot">
              Rekormu: <b>{stat.menang}</b> menang, <b>{stat.kalah}</b> kalah, <b>{stat.seri}</b> seri
              {stat.terbaik > 1 && <> · menang beruntun terbaik <b>{stat.terbaik}</b></>}
            </p>
          )}
          <ol className="how" aria-label="Cara main">
            {(HOW[game.kind] || HOW.board).map((t, i) => <li key={i} style={{ "--i": i }}>{t}</li>)}
          </ol>
          <ul className="cast" aria-label="Pemeran">
            {names.map((n, i) => <li key={i}><Head who={i} />{n}</li>)}
          </ul>
          <fieldset>
            <legend>Lawan siapa?</legend>
            {[["bot", "Lawan bot"], ["local", "Di 1 HP"]].map(([value, label]) => (
              <label key={value}><input type="radio" name="mode" checked={mode === value} onChange={() => setMode(value)} />{label}</label>
            ))}
          </fieldset>
          {mode === "bot" && (
            <fieldset>
              <legend>Tingkat bot</legend>
              {LEVELS.map((label, n) => (
                <label key={label}><input type="radio" name="level" checked={level === n} onChange={() => { setLevel(n); setLvl(n); }} />{label}</label>
              ))}
            </fieldset>
          )}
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
          {champion >= 0 && <Confetti />}
          {game.target > 1 && (
            <ul className="score" aria-label={`Skor, menang di ${game.target} poin`}>
              {names.map((n, i) => <li key={i}><Head who={i} />{n}<b key={score[i]} className={score[i] ? "bump" : ""}>{score[i]}</b></li>)}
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
