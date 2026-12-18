"use client";
import Link from "next/link";

// Shown when a game crashes, so one bug never blanks the whole site.
export default function GameError({ reset }) {
  return (
    <main className="play">
      <header><Link className="plain" href="/#game">Kembali</Link><h1>Game macet</h1></header>
      <section className="setup" role="alert">
        <p>Game ini error. Ronde ini hilang, tapi game lain aman.</p>
        <button className="go" onClick={reset}>Coba lagi</button>
        <Link className="plain" href="/#game">Pilih game lain</Link>
      </section>
    </main>
  );
}
