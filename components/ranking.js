"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { topPlayers, topGames, validName } from "../lib/online";
import { games } from "../lib/games";

export default function Ranking() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [me, setMe] = useState("");
  const [hot, setHot] = useState([]);

  function load() {
    setError("");
    topGames().then((g) => setHot(Array.isArray(g) ? g : [])).catch(() => setHot([]));
    topPlayers().then(setRows).catch((e) => { setRows([]); setError(e.message); });
  }
  useEffect(() => {
    load();
    try { setMe(localStorage.getItem("nama") || ""); } catch {}
  }, []);

  return (
    <main className="play profile">
      <header><Link className="plain" href="/">Kembali</Link><h1>Peringkat</h1></header>
      <p className="lead">Menang 3 poin, seri 1 poin. Hanya hasil lawan bot dengan nama yang kamu isi di beranda.</p>
      {!validName(me) && <p className="note">Belum ada nama valid tersimpan, jadi hasilmu belum masuk papan. Isi nama di beranda (huruf, angka, spasi, titik, strip, maksimal 14).</p>}
      {rows === null && <p aria-busy="true">Memuat peringkat...</p>}
      {error && <p role="alert">Gagal memuat: {error} <button className="plain" onClick={load}>Coba lagi</button></p>}
      {rows && !error && rows.length === 0 && <p>Belum ada pemain. Menangkan satu game lawan bot untuk jadi yang pertama.</p>}
      {hot.length > 0 && (
        <section aria-labelledby="hot">
          <h2 id="hot">Paling sering dimainkan</h2>
          <ol className="hotgames">
            {hot.filter((g) => games.some((x) => x.id === g.game)).slice(0, 5).map((g) => (
              <li key={g.game}><Link href={`/main/${g.game}`}>{games.find((x) => x.id === g.game).name}</Link><em>{g.plays}x</em></li>
            ))}
          </ol>
        </section>
      )}
      {rows && rows.length > 0 && (
        <ol className="ranks">
          {rows.map((r, i) => (
            <li key={r.name} className={r.name === me ? "me" : undefined}>
              <b>{i + 1}</b><span>{r.name}</span><em>{r.wins} menang dari {r.plays}</em><strong>{r.points}</strong>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
