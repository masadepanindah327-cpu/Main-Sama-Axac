"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { games } from "../lib/games";
import { readStats, totals } from "../lib/stats";
import { ACHIEVEMENTS, earned, dailyStatus } from "../lib/progress";
import { Head } from "./pieces";
import Settings from "./settings";

export default function Profile() {
  const [data, setData] = useState(null);

  useEffect(() => {
    const all = readStats();
    setData({ all, sum: totals(all), got: earned(all), daily: dailyStatus(all) });
  }, []);

  if (!data) return <main className="play profile"><header><Link className="plain" href="/">Kembali</Link><h1>Profil</h1></header><p aria-busy="true">Memuat rekor...</p></main>;
  const { all, sum, got, daily } = data;
  const played = games.filter((g) => all[g.id]).map((g) => ({ g, s: all[g.id] }));
  const main = sum.menang + sum.kalah + sum.seri;

  return (
    <main className="play profile">
      <header><Link className="plain" href="/">Kembali</Link><h1>Profil</h1></header>

      <Settings />

      <section aria-labelledby="harian">
        <h2 id="harian">Tantangan hari ini</h2>
        <div className={`daily ${daily.done ? "done" : ""}`}>
          <div>
            <strong>{daily.game.name}</strong>
            <p>{daily.done ? "Selesai. Sampai besok." : "Menang melawan bot di game ini."}</p>
            <p className="note">Beruntun {daily.runtun} hari, total {daily.total} kali selesai.</p>
          </div>
          {!daily.done && <Link className="go" href={`/main/${daily.game.id}`}>Mainkan</Link>}
        </div>
      </section>

      <section aria-labelledby="angka">
        <h2 id="angka">Rekor melawan bot</h2>
        {main === 0 ? (
          <p>Belum ada pertandingan tercatat. Menangkan satu ronde penuh melawan bot, rekornya muncul di sini.</p>
        ) : (
          <>
            <p className="totals"><b>{sum.menang}</b> menang <b>{sum.kalah}</b> kalah <b>{sum.seri}</b> seri</p>
            <ul className="records">
              {played.map(({ g, s }) => (
                <li key={g.id}><Link href={`/main/${g.id}`}>{g.name}</Link><span>{s.menang} menang, {s.kalah} kalah, {s.seri} seri{s.terbaik > 1 ? `, beruntun ${s.terbaik}` : ""}</span></li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section aria-labelledby="capai">
        <h2 id="capai">Pencapaian ({got.length} dari {ACHIEVEMENTS.length})</h2>
        <ul className="medals">
          {ACHIEVEMENTS.map((a) => (
            <li key={a.id} className={got.includes(a.id) ? "got" : ""}>
              <Head who={0} mood={got.includes(a.id) ? "senang" : "biasa"} />
              <div><strong>{a.name}</strong><p>{a.desc}</p></div>
              <span>{got.includes(a.id) ? "Didapat" : "Terkunci"}</span>
            </li>
          ))}
        </ul>
      </section>
      <p className="note">Semua rekor tersimpan di HP ini saja. Menghapus data browser menghapusnya.</p>
    </main>
  );
}
