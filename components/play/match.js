"use client";
import { startPlay, submitResult, validName } from "../../lib/online";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { games } from "../../lib/games";
import Grid from "./grid";
import ChessBoard, { BOARDS, boardTheme } from "./chess";
import Arena from "./arena";
import Drive from "./drive";
import Chase from "./chase";
import Duel from "./duel";
import { TRACKS } from "../../lib/drive";
import Quick from "./quick";
import { SoundToggle } from "../sound";
import { sfx } from "../../lib/sound";
import Tap from "./tap";
import { Ladder, Pig, Memory } from "./party";
import { Head } from "../pieces";
import { ROSTER, CAST, setLineup, facePaths } from "../../lib/cast";
import { LEVELS, getLevel, setLevel, effective, adapt } from "../../lib/level";
import { readStats, record } from "../../lib/stats";
import { newAchievements, today, dailyGame } from "../../lib/progress";
import { onlineGames } from "../../lib/games";
import { openNet, readSeat, clearSeat, roomState, hostSet, leaveRoom } from "../../lib/online";

const HOW = {
  chess: ["Ketuk bidak sendiri, titik hijau muncul.", "Ketuk titik untuk jalan.", "Skak mat raja lawan untuk menang."],
  board: ["Giliran kamu dan lawan bergantian.", "Ketuk kotak yang menyala untuk jalan.", "Cek aturan singkat di atas untuk cara menang."],
  sumo: ["Bidikan berputar sendiri. Tahan tombolmu untuk mengisi tenaga, bidikan melambat.", "Lepas tombol saat menghadap lawan: kamu meluncur. Makin penuh cincin, makin keras.", "Dorong lawan keluar ring. Yang terakhir tersisa dapat poin."],
  ular: ["Geser joystick ke arah yang kamu mau.", "Makan apel supaya ularmu memanjang.", "Jangan menabrak tembok atau badan ular lain."],
  tetris: ["Geser dan putar balok dengan tombol di bawah.", "Isi satu baris penuh supaya hilang.", "Hapus dua baris atau lebih untuk mengirim sampah ke lawan."],
  g2048: ["Geser jari ke satu arah untuk menggeser semua ubin.", "Ubin dengan angka sama bergabung.", "Duluan mencapai 256 menang."],
  koin: ["Geser joystick ke arah koin yang muncul.", "Koin acak, jadi cepat ganti arah.", "Duluan delapan koin dapat poin."],
  kejar: ["Lingkaran merah menandai yang jaga.", "Kalau kamu jaga, sentuh lawan untuk mengoper.", "Setelah 30 detik, yang paling sebentar jaga dapat poin."],
  hindar: ["Bola merah datang dari semua sisi.", "Geser joystick untuk menyingkir, jangan kena.", "Yang bertahan paling lama dapat poin."],
  drive: ["Mobil jalan sendiri. Geser joystick ke kiri atau kanan untuk membelok.", "Tarik joystick ke bawah untuk mengerem sebelum tikungan tajam. Keluar jalan bikin mobil lambat.", "Selesaikan dua putaran duluan untuk dapat poin."],
  race: ["Ketuk tombol kamu cepat supaya mobil melaju.", "Hindari rintangan, lewati garis finis duluan.", "Tiga ronde, poin terbanyak menang."],
  quick: ["Tunggu soal muncul di layar.", "Kalau jawabannya benar, ketuk tombol kamu secepatnya.", "Salah ketuk berarti kamu kena pusing. Yang tercepat dapat poin."],
  tap: ["Ketuk tombol kamu sebanyak dan secepat mungkin.", "Perhatikan tanda di layar: kadang harus menunggu dulu.", "Yang paling cepat dapat poin."],
  ladder: ["Ketuk Lempar dadu di giliran kamu.", "Bidak maju sesuai angka, tangga naik, ular turun.", "Sampai kotak terakhir duluan menang."],
  pig: ["Lempar dadu sebanyak yang kamu berani.", "Angka 1 menghapus poin giliran ini.", "Ketuk Simpan sebelum sial, capai target duluan."],
  memory: ["Ketuk dua kartu untuk membukanya.", "Kalau sama, kartu jadi milikmu dan jalan lagi.", "Kartu terbanyak menang."],
};

function Portrait({ id }) {
  const idx = ROSTER.findIndex((c) => c.id === id);
  return (
    <svg className="head" viewBox="0 0 100 100" aria-hidden="true">
      {facePaths(idx).map((p, i) => (
        <path key={i} className={p.eye ? "eye" : undefined} d={p.d} fill={p.fill || "none"} stroke={p.stroke || "none"} strokeWidth={p.width} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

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
  const [clock, setClock] = useState(0);
  const [hero, setHero] = useState(CAST[0].id);
  useEffect(() => {
    try { const saved = localStorage.getItem("karakter"); if (ROSTER.some((c) => c.id === saved)) { setLineup(saved); setHero(saved); } } catch {}
  }, []);
  function pick(id) {
    setLineup(id); setHero(id);
    try { localStorage.setItem("karakter", id); } catch {}
  }
  const [playing, setPlaying] = useState(false);
  const ticket = useRef(null);
  const [score, setScore] = useState([]);
  const [round, setRound] = useState(0);
  const [ended, setEnded] = useState(undefined);
  const router = useRouter();
  // Online: this device's seat, the other phone's name, and the live channel.
  const [seat, setSeat] = useState(null);
  const [roomNames, setRoomNames] = useState(null);
  const [net, setNet] = useState(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(location.search).get("online") !== "1") return;
    const mine = readSeat();
    if (!mine || !onlineGames.some((g) => g.id === id)) return;
    setSeat(mine);
    const link = openNet(mine);
    setNet(link);
    return () => link.close();
  }, [id]);

  useEffect(() => {
    if (!seat) return;
    let stop = false;
    const look = async () => {
      try {
        const state = await roomState(seat.code);
        if (stop) return;
        if (!state || state.players.length < 2) { setGone(true); return; }
        setRoomNames(state.players.map((p) => p.name));
        if (state.status === "lobby") router.push("/online");
      } catch {}
    };
    look();
    const timer = setInterval(look, 2500);
    return () => { stop = true; clearInterval(timer); };
  }, [seat]);

  useEffect(() => {
    try { setMe(localStorage.getItem("nama")?.trim() || "Pemain 1"); } catch {}
  }, []);

  const online = !!seat;
  const bot = mode === "bot" && !online;
  const names = online && roomNames ? roomNames.slice(0, 2) : Array.from({ length: count }, (_, i) =>
    i === 0 ? me : bot ? (count > 2 ? `Bot ${i}` : "Bot") : `Pemain ${i + 1}`);
  const [practice, setPractice] = useState(false);
  const [papan, setPapan] = useState("turnamen");
  const [trek, setTrek] = useState("taman");
  useEffect(() => { try { setTrek(localStorage.getItem("trek") || "taman"); } catch {} }, []);
  useEffect(() => setPapan(boardTheme()), []);
  // Practice is one short round against the bot that is never recorded.
  const target = practice ? 1 : game.target;
  useEffect(() => { if (playing && bot && !practice && !ticket.current) ticket.current = startPlay(id); }, [playing, round]);
  const champion = score.findIndex((s) => s >= target);

  const [stat, setStat] = useState(null);
  const [unlocked, setUnlocked] = useState([]);
  useEffect(() => setStat(readStats()[id] || null), [id, playing]);

  // The score is read through a ref so the effect never sees an older round's value.
  const champRef = useRef(-1);
  champRef.current = champion;
  useEffect(() => {
    if (ended === undefined) return;
    const won = champRef.current;
    // A match win gets the fanfare, a single point a short jingle, a draw a soft double note.
    sfx(won >= 0 ? "win" : ended === null ? "draw" : "point");
    const over = won >= 0 || (target === 1 && ended === null);
    if (over && bot && !practice) {
      const day = { game: dailyGame().id, today: today(), yesterday: today(new Date(Date.now() - 864e5)) };
      const outcome = won < 0 ? "seri" : won === 0 ? "menang" : "kalah";
      record(id, outcome, effective(), day);
      adapt(outcome);
      // The public board only takes a valid saved name; a failure here must never disturb the game.
      try {
        const who = localStorage.getItem("nama");
        if (who && validName(who)) submitResult(who, id, outcome, ticket.current).catch(() => {});
        ticket.current = null;
      } catch {}
      const fresh = newAchievements();
      if (fresh.length) { setUnlocked(fresh); sfx("ding"); }
    }
  }, [ended, round]);

  const [intro, setIntro] = useState(0);
  useEffect(() => {
    if (intro <= 0) return;
    const t = setTimeout(() => setIntro((n) => n - 1), 480);
    return () => clearTimeout(t);
  }, [intro]);

  function start(asPractice = false) {
    sfx("go");
    // Short 3-2-1 for local board and quick games; the arena games and online rooms have their own start.
    if (!online && ["board", "chess"].includes(game.kind) && !playing) setIntro(3);
    setPractice(asPractice === true);
    if (asPractice === true) { setMode("bot"); setCount(2); }
    setScore(Array(count).fill(0));
    setStreak(0);
    setUnlocked([]);
    setEnded(undefined);
    setRound((r) => r + 1);
    setPlaying(true);
  }

  // Consecutive points won by the first player (the one holding the phone) in a row.
  const [streak, setStreak] = useState(0);
  function finish(winner) {
    setEnded(winner);
    setStreak((n) => (winner === 0 ? n + 1 : 0));
    if (winner !== null) setScore((s) => s.map((v, i) => (i === winner ? v + 1 : v)));
  }

  function next() {
    setEnded(undefined);
    setRound((r) => r + 1);
  }

  const props = { names, bot, onEnd: finish, net, round };

  // Online matches start by themselves once both names are known and the channel is open.
  useEffect(() => {
    if (online && net && roomNames && !playing) { setCount(2); start(); }
  }, [online, net, roomNames]);

  // After a round that is not the last, both phones move on together.
  useEffect(() => {
    if (!online || ended === undefined || champion >= 0 || (target === 1 && ended === null)) return;
    const timer = setTimeout(next, 2200);
    return () => clearTimeout(timer);
  }, [online, ended]);

  async function backToLobby() { await hostSet(seat.token, "lobby"); router.push("/online"); }
  async function leave() { await leaveRoom(seat.token); clearSeat(); router.push("/online"); }

  return (
    <main className={`play ${game.id}`}>
      <div className="stagebg" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => <Head key={i} who={i} className={`f f${i}`} />)}
      </div>
      <header>
        <Link className="plain" href="/#game">Kembali</Link>
        <h1>{game.name}</h1>
        <SoundToggle short className="plain hush" />
      </header>
      {playing && (
        <details className="helpbox">
          <summary>Cara main</summary>
          <p>{game.rules}</p>
          <ol>{(HOW[game.id] || HOW[game.kind] || HOW.board).map((t, i) => <li key={i}>{t}</li>)}</ol>
        </details>
      )}

      {online && gone && (
        <div className="result" role="alertdialog" aria-label="Lawan keluar">
          <div>
            <h2>Lawanmu keluar</h2>
            <p>Room ditutup atau lawan terputus.</p>
            <button className="go" autoFocus onClick={leave}>Kembali ke lobby</button>
          </div>
        </div>
      )}
      {!playing ? (online ? <section className="setup" aria-busy="true"><p>Menyiapkan pertandingan online...</p></section> : (
        <section className="setup">
          <p>{game.rules}</p>
          {stat && (
            <p className="record" aria-label="Rekor kamu melawan bot">
              Rekormu: <b>{stat.menang}</b> menang, <b>{stat.kalah}</b> kalah, <b>{stat.seri}</b> seri
              {stat.terbaik > 1 && <> · menang beruntun terbaik <b>{stat.terbaik}</b></>}
            </p>
          )}
          <ol className="how" aria-label="Cara main">
            {(HOW[game.id] || HOW[game.kind] || HOW.board).map((t, i) => <li key={i} style={{ "--i": i }}>{t}</li>)}
          </ol>
          {!online && (
            <fieldset className="roster">
              <legend>Pilih karakter</legend>
              {ROSTER.map((c) => {
                // Heads are drawn by seat, so preview each character through a one-off lineup.
                return (
                  <label key={c.id} className={hero === c.id ? "on" : ""} aria-label={c.name}>
                    <input type="radio" name="karakter" checked={hero === c.id} onChange={() => pick(c.id)} />
                    <Portrait id={c.id} />
                    <span>{c.name}</span>
                  </label>
                );
              })}
            </fieldset>
          )}
          <ul className="cast" aria-label="Pemeran">
            {names.map((n, i) => <li key={i} className={`p${i}`}><Head who={i} />{n}</li>)}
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
          {game.kind === "drive" && (
            <fieldset>
              <legend>Trek</legend>
              {TRACKS.map((t) => (
                <label key={t.id}><input type="radio" name="trek" checked={trek === t.id} onChange={() => { setTrek(t.id); try { localStorage.setItem("trek", t.id); } catch {} }} />{t.name}</label>
              ))}
            </fieldset>
          )}
          {game.kind === "chess" && (
            <fieldset>
              <legend>Papan</legend>
              {BOARDS.map(([key, label]) => (
                <label key={key}><input type="radio" name="papan" checked={papan === key} onChange={() => { setPapan(key); try { localStorage.setItem("papan", key); } catch {} }} />{label}</label>
              ))}
            </fieldset>
          )}
          {game.kind === "chess" && !online && (
            <fieldset>
              <legend>Jam catur</legend>
              {[[0, "Tanpa jam"], [3, "3 menit"], [5, "5 menit"], [10, "10 menit"]].map(([n, label]) => (
                <label key={n}><input type="radio" name="clock" checked={clock === n} onChange={() => setClock(n)} />{label}</label>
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
          <button className="go" onClick={() => start()}>Mulai main</button>
          <button className="plain" onClick={() => start(true)}>Latihan dulu, tidak dicatat</button>
          <p className="note">Mau lawan temanmu di HP lain? <Link href="/online">Main online</Link></p>
        </section>
      )) : (
        <>
          {champion >= 0 && <Confetti />}
          {target > 1 && (
            <ul className="score" aria-label={`Skor, menang di ${target} poin`}>
              {names.map((n, i) => <li key={i}><Head who={i} />{n}<b key={score[i]} className={score[i] ? "bump" : ""}>{score[i]}</b>{i === 0 && streak >= 2 && <span className="streak" key={streak}>Beruntun x{streak}</span>}</li>)}
            </ul>
          )}
          {intro > 0 && <div className="intro" aria-live="assertive"><b key={intro}>{intro === 1 ? "Main!" : intro - 1}</b></div>}
          {intro === 0 && game.kind === "board" && <Grid key={round} id={game.id} {...props} />}
          {intro === 0 && game.kind === "chess" && <ChessBoard key={round} {...props} clock={clock} />}
          {intro === 0 && game.kind === "quick" && <Quick key={round} id={game.id} {...props} />}
          {intro === 0 && game.kind === "tap" && <Tap key={round} id={game.id} {...props} />}
          {game.kind === "ladder" && <Ladder key={round} {...props} />}
          {game.kind === "pig" && <Pig key={round} {...props} />}
          {game.kind === "memory" && <Memory key={round} {...props} />}
          {game.kind === "drive" && <Drive key={round} {...props} />}
          {game.kind === "duel" && <Duel key={round} id={game.id} {...props} />}
          {game.kind === "chase" && <Chase key={round} id={game.id} {...props} />}
          {(game.kind === "sumo" || game.kind === "race") && <Arena key={round} kind={game.kind} {...props} />}
          {online ? <button className="plain" onClick={leave}>Keluar dari room</button> : <button className="plain" onClick={() => setPlaying(false)}>Berhenti dan ganti mode</button>}

          {ended !== undefined && (
            <div className="result" role="alertdialog" aria-label="Hasil">
              <div>
                {(champion >= 0 || ended !== null) && <Head who={champion >= 0 ? champion : ended} mood="senang" className="winner" />}
                {unlocked.length > 0 && (
                  <p className="badge-new" role="status">Pencapaian baru: <b>{unlocked.map((a) => a.name).join(", ")}</b></p>
                )}
                <h2>{practice ? "Latihan selesai" : champion >= 0 ? `${names[champion]} menang!` : ended === null ? "Seri" : `Poin untuk ${names[ended]}`}</h2>
                {online ? (
                  champion >= 0 || (target === 1 && ended === null) ? (
                    seat.slot === 0
                      ? <button className="go" autoFocus onClick={backToLobby}>Pilih game lagi</button>
                      : <p>Menunggu host memilih game berikutnya.</p>
                  ) : <p>Ronde berikutnya sebentar lagi...</p>
                ) : champion >= 0 || (target === 1 && ended === null) ? (
                  <>
                    {practice && <button className="go" autoFocus onClick={() => start()}>Main sungguhan</button>}
                    {practice
                      ? <button className="plain" onClick={() => start(true)}>Latihan lagi</button>
                      : <button className="go" autoFocus onClick={() => start()}>Main lagi</button>}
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
