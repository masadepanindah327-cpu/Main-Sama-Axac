"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { onlineGames } from "../lib/games";
import {
  createRoom, joinRoom, roomState, castVote, hostSet, leaveRoom, saveSeat, readSeat, clearSeat,
  validName, validCode, cleanCode, pickGame,
} from "../lib/online";
import { Head } from "./pieces";

export default function Lobby() {
  const router = useRouter();
  const [seat, setSeat] = useState(null);
  const [room, setRoom] = useState(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const starting = useRef(false);

  useEffect(() => {
    try { setName(localStorage.getItem("nama") || ""); } catch {}
    const link = new URLSearchParams(location.search).get("kode");
    if (link) setCode(cleanCode(link));
    setSeat(readSeat());
  }, []);

  // Poll the room while sitting in it. Realtime carries moves; the lobby only needs a slow heartbeat.
  useEffect(() => {
    if (!seat) return;
    let stop = false;
    const look = async () => {
      try {
        const state = await roomState(seat.code);
        if (stop) return;
        if (!state) { clearSeat(); setSeat(null); setRoom(null); setError("Room sudah ditutup."); return; }
        setRoom(state);
        if (state.status === "playing" && state.game) router.push(`/main/${state.game}?online=1`);
      } catch (e) { if (!stop) setError(e.message); }
    };
    look();
    const timer = setInterval(look, 1500);
    return () => { stop = true; clearInterval(timer); };
  }, [seat]);

  async function enter(action) {
    setError("");
    if (!validName(name)) return setError("Nama 1 sampai 14 karakter: huruf, angka, spasi, titik atau garis.");
    if (action === "join" && !validCode(code)) return setError("Kode room 5 karakter, contoh K7M2P.");
    setBusy(true);
    try {
      const got = action === "create" ? await createRoom(name) : await joinRoom(code, name);
      try { localStorage.setItem("nama", name.trim()); } catch {}
      saveSeat(got); setSeat(got);
    } catch (e) { setError(e.message); }
    setBusy(false);
  }

  async function leave() {
    await leaveRoom(seat.token);
    clearSeat(); setSeat(null); setRoom(null);
  }

  async function vote(id) {
    try { await castVote(seat.token, id); setRoom(await roomState(seat.code)); } catch (e) { setError(e.message); }
  }

  async function start() {
    if (starting.current) return;
    starting.current = true;
    try {
      const winner = pickGame(room.players, onlineGames.map((g) => g.id));
      await hostSet(seat.token, "playing", winner);
    } catch (e) { setError(e.message); }
    starting.current = false;
  }

  async function copy() {
    const link = `${location.origin}/online?kode=${seat.code}`;
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setError(`Salin manual: ${link}`); }
  }

  const players = room?.players || [];
  const host = seat?.slot === 0;
  const votes = (id) => players.filter((p) => p.vote === id).length;

  return (
    <main className="play lobby">
      <header>
        <Link className="plain" href="/">Kembali</Link>
        <h1>Main online</h1>
      </header>

      {!seat ? (
        <section className="setup">
          <p>Buat room, kirim kodenya ke temanmu, lalu pilih game bareng. Sementara baru game papan dan catur untuk 2 pemain.</p>
          <label className="player">
            <span>Namamu</span>
            <input value={name} maxLength={14} placeholder="Tulis namamu" onChange={(e) => setName(e.target.value)} />
          </label>
          <button className="go" disabled={busy} onClick={() => enter("create")}>Buat room baru</button>
          <div className="join">
            <label className="player">
              <span>Atau masuk pakai kode</span>
              <input value={code} maxLength={5} placeholder="K7M2P" autoCapitalize="characters" spellCheck="false"
                onChange={(e) => setCode(cleanCode(e.target.value))} />
            </label>
            <button className="plain" disabled={busy} onClick={() => enter("join")}>Masuk room</button>
          </div>
          {error && <p className="oops" role="alert">{error}</p>}
        </section>
      ) : !room ? (
        <section className="setup" aria-busy="true">
          <p>Membuka room {seat.code}...</p>
          {error && <p className="oops" role="alert">{error}</p>}
          <button className="plain" onClick={leave}>Batal</button>
        </section>
      ) : (
        <section className="setup">
          <div className="code">
            <span>Kode room</span>
            <strong aria-label={`Kode room ${seat.code.split("").join(" ")}`}>{seat.code}</strong>
            <button className="plain" onClick={copy}>{copied ? "Link tersalin" : "Salin link ajakan"}</button>
          </div>
          <ul className="cast" aria-label="Pemain di room">
            {players.map((p) => (
              <li key={p.slot}><Head who={p.slot} />{p.name}{p.slot === seat.slot ? " (kamu)" : ""}{p.slot === 0 ? " · host" : ""}</li>
            ))}
            {players.length < 2 && <li className="wait">Menunggu teman masuk...</li>}
          </ul>
          <fieldset>
            <legend>Pilih game ({players.length < 2 ? "butuh 2 pemain" : "suara terbanyak menang, seri diundi"})</legend>
            <div className="votes">
              {onlineGames.map((g) => (
                <button key={g.id} className={`vote ${players.find((p) => p.slot === seat.slot)?.vote === g.id ? "mine" : ""}`}
                  aria-pressed={players.find((p) => p.slot === seat.slot)?.vote === g.id} onClick={() => vote(g.id)}>
                  {g.name}{votes(g.id) > 0 && <b>{votes(g.id)}</b>}
                </button>
              ))}
            </div>
          </fieldset>
          {players.length > 2 && <p className="oops" role="alert">Room ini lebih dari 2 orang. Game online baru untuk 2 pemain.</p>}
          {host
            ? <button className="go" disabled={players.length !== 2} onClick={start}>Mulai main</button>
            : <p className="note">Menunggu host memulai.</p>}
          {error && <p className="oops" role="alert">{error}</p>}
          <button className="plain" onClick={leave}>Keluar room</button>
        </section>
      )}
    </main>
  );
}
