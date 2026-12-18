"use client";

export default function SiteError({ reset }) {
  return (
    <main className="play">
      <section className="setup" role="alert">
        <h1>Ada yang rusak</h1>
        <p>Halaman gagal dimuat. Muat ulang untuk mencoba lagi.</p>
        <button className="go" onClick={reset}>Muat ulang</button>
      </section>
    </main>
  );
}
