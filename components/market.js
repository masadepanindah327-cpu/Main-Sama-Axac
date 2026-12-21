"use client";
import { useEffect, useState } from "react";
import { art } from "./art";
import { HeroNet, Highlight, MatchAnimation } from "./effects";
import Palette from "./palette";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SoundToggle } from "./sound";
import { games, CATEGORIES, category } from "../lib/games";

// Tilts a card toward the finger or cursor and moves its highlight there.
function tilt(e) {
  if (document.documentElement.dataset.motion === "off") return;
  const el = e.currentTarget, r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  el.style.setProperty("--x", `${x * 100}%`);
  el.style.setProperty("--y", `${y * 100}%`);
  el.style.setProperty("--rx", `${(0.5 - y) * 7}deg`);
  el.style.setProperty("--ry", `${(x - 0.5) * 7}deg`);
}

function level(e) {
  e.currentTarget.style.setProperty("--rx", "0deg");
  e.currentTarget.style.setProperty("--ry", "0deg");
}

const tabs = [
  { id: "beranda", label: "Beranda", icon: "M4 11l8-7 8 7v9h-5v-6H9v6H4z" },
  { id: "game", label: "Game", icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  { id: "cara", label: "Cara main", icon: "M7 5l12 7-12 7z" },
];

function go(id) {
  const still = document.documentElement.dataset.motion === "off";
  document.getElementById(id)?.scrollIntoView({ behavior: still ? "auto" : "smooth" });
}

function save(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}

const BLURB = {
  Aksi: "Dorong, ngebut, adu nyali. Ramai kalau berdua.",
  Refleks: "Siapa paling cepat ketuk, dia dapat poin.",
  Santai: "Dadu, ular tangga, kartu. Rileks sambil ngobrol.",
  Papan: "Pakai otak. Satu langkah salah bisa kalah.",
};

function Card({ s, i }) {
  const Art = art[s.id];
  return (
    <li className={s.id} style={{ "--i": i }}>
      <Link href={`/main/${s.id}`} onPointerMove={tilt} onPointerLeave={level}>
        <Art />
        <span className="name">{s.name}</span>
        <span className="line">{s.line}</span>
        <span className="players">{s.players}</span>
      </Link>
    </li>
  );
}

export default function Market() {
  const [filter, setFilter] = useState("Semua");
  const [theme, setTheme] = useState("gelap");
  const [moving, setMoving] = useState(true);
  const [name, setName] = useState("");
  const router = useRouter();
  const [search, setSearch] = useState(false);
  const [section, setSection] = useState("beranda");

  useEffect(() => {
    const root = document.documentElement;
    setTheme(root.dataset.theme);
    setMoving(root.dataset.motion !== "off");
    try { setName(localStorage.getItem("nama") || ""); } catch {}
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(true); }
    };
    // The current tab is the last section whose top has passed mid screen.
    const onScroll = () => {
      let now = tabs[0].id;
      for (const t of tabs) {
        if (document.getElementById(t.id).getBoundingClientRect().top < innerHeight * 0.5) now = t.id;
      }
      if (innerHeight + scrollY >= document.body.scrollHeight - 4) now = tabs[tabs.length - 1].id;
      setSection(now);
    };
    addEventListener("keydown", onKey);
    addEventListener("scroll", onScroll, { passive: true });
    return () => { removeEventListener("keydown", onKey); removeEventListener("scroll", onScroll); };
  }, []);

  function toggleTheme() {
    const next = theme === "gelap" ? "terang" : "gelap";
    document.documentElement.dataset.theme = next;
    save("tema", next);
    setTheme(next);
  }

  const [gaya, setGaya] = useState("kaca");
  useEffect(() => { setGaya(document.documentElement.dataset.gaya || "kaca"); }, []);
  const STYLES = [["kaca", "Kaca cair"], ["neon", "Neon"], ["kertas", "Kertas"], ["retro", "Retro"]];
  function nextStyle(to) {
    const id = to || STYLES[(STYLES.findIndex(([k]) => k === gaya) + 1) % STYLES.length][0];
    document.documentElement.dataset.gaya = id; save("gaya", id); setGaya(id);
  }

  const [lite, setLite] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    setLite(root.dataset.perf === "lite");
    if (root.dataset.perf === "lite") return;
    // Measure real frame rate for 2.5 s, starting 3.5 s after load so WebGL startup does not count. A phone under 28 fps flips to lite mode on its own.
    let n = 0, t0 = 0, id = 0;
    const tick = (t) => {
      if (!t0) t0 = t;
      n++;
      if (t - t0 < 2500) { id = requestAnimationFrame(tick); return; }
      if (document.hidden) return;
      if ((n * 1000) / (t - t0) < 28) {
        try { if (localStorage.getItem("hemat") !== "off") { root.dataset.perf = "lite"; localStorage.setItem("hemat", "on"); setLite(true); } } catch {}
      }
    };
    const start = setTimeout(() => { id = requestAnimationFrame(tick); }, 3500);
    return () => { clearTimeout(start); cancelAnimationFrame(id); };
  }, []);
  function toggleLite() {
    const next = !lite;
    document.documentElement.dataset.perf = next ? "lite" : "";
    if (!next) delete document.documentElement.dataset.perf;
    save("hemat", next ? "on" : "off");
    setLite(next);
  }

  function toggleMotion() {
    document.documentElement.dataset.motion = moving ? "off" : "on";
    save("gerak", moving ? "off" : "on");
    setMoving(!moving);
  }

  const commands = [
    ...games.map((g) => ({ label: `Main ${g.name}`, run: () => router.push(`/main/${g.id}`) })),
    ...tabs.map((t) => ({ label: `Ke ${t.label}`, run: () => go(t.id) })),
    { label: theme === "gelap" ? "Mode terang" : "Mode gelap", run: toggleTheme },
    { label: lite ? "Matikan mode hemat" : "Nyalakan mode hemat (HP lag)", run: toggleLite },
    { label: moving ? "Jeda efek" : "Jalankan efek", run: toggleMotion },
    ...STYLES.map(([k, n]) => ({ label: `Gaya ${n}`, run: () => nextStyle(k) })),
  ];

  return (
    <>
      <header className="pill">
        <strong>MSA</strong>
        <nav aria-label="Menu atas">
          <a href="#game">Game</a>
          <a href="#cara">Cara main</a>
          <Link href="/online">Online</Link>
          <Link href="/peringkat">Peringkat</Link>
          <Link href="/profil">Profil</Link>
          <button onClick={() => setSearch(true)}>Cari <kbd>Ctrl K</kbd></button>
        </nav>
        <button onClick={() => nextStyle()} className="gayabtn" aria-label={`Ganti gaya tampilan, sekarang ${gaya}`}><i aria-hidden="true" /><span className="lbl">{STYLES.find(([k]) => k === gaya)?.[1]}</span></button>
        <button onClick={toggleTheme}>{theme === "gelap" ? "Terang" : "Gelap"}</button>
        <button onClick={toggleMotion}>{moving ? "Jeda efek" : "Jalankan efek"}</button>
        <SoundToggle short />
      </header>
      <main>
        <section className="hero" id="beranda">
          <HeroNet theme={theme} moving={moving} />
          <div className="intro">
            <h1>Main Sama <Highlight theme={theme}>Axac</Highlight></h1>
            <p>Satu link, ajak temanmu, adu siapa paling jago.</p>
            <div className="cta">
              <button className="go" onClick={() => router.push(`/main/${games[Math.floor(Math.random() * games.length)].id}`)}>Main acak</button>
              <Link className="plain" href="/online">Main online</Link>
              <Link className="plain" href="/profil">Tantangan harian</Link>
              <a className="plain" href="#game">Pilih sendiri</a>
            </div>
            <label className="player">
              <span>Nama pemain</span>
              <input value={name} maxLength={14} placeholder="Tulis namamu"
                onChange={(e) => { setName(e.target.value); save("nama", e.target.value); }} />
            </label>
          </div>
        </section>

        <section id="game" aria-label="Game">
          <div className="filters" role="group" aria-label="Kategori">
            {CATEGORIES.map((c) => (
              <button key={c} className={filter === c ? "on" : ""} aria-pressed={filter === c} onClick={() => setFilter(c)}>
                {c} <span>{c === "Semua" ? games.length : games.filter((g) => category(g) === c).length}</span>
              </button>
            ))}
          </div>
          {filter === "Semua" ? (
            CATEGORIES.slice(1).map((c) => (
              <div key={c} className={`rail ${c.toLowerCase()}`}>
                <h2>{c}</h2>
                <p>{BLURB[c]}</p>
                <ul className="games">
                  {games.filter((g) => category(g) === c).map((s, i) => <Card key={s.id} s={s} i={i} />)}
                </ul>
              </div>
            ))
          ) : (
            <ul className="games">
              {games.filter((g) => category(g) === filter).map((s, i) => <Card key={s.id} s={s} i={i} />)}
            </ul>
          )}
        </section>

        <section id="cara" className="how">
          <div>
            <h2>Tiga cara adu</h2>
            <dl>
              <dt>Satu HP</dt><dd>Main bergantian atau berdua di satu layar.</dd>
              <dt>Online</dt><dd>Buat room, bagikan kode, lalu voting game. Baru game papan dan catur untuk 2 pemain.</dd>
              <dt>Lawan bot</dt><dd>Buat latihan atau saat lagi sendirian.</dd>
            </dl>
            <p className="note">Satu HP, lawan bot, dan online (game papan) sudah bisa dimainkan.</p>
          </div>
          <MatchAnimation moving={moving} />
        </section>
      </main>
      <footer>Main Sama Axac<a className="plain hemat" href="/profil#atur">Pengaturan: grafis, tingkat, gaya</a><button className="plain hemat" onClick={toggleLite} aria-pressed={lite}>{lite ? "Mode hemat: nyala" : "Mode hemat: mati"}</button></footer>

      <nav className="tabbar" aria-label="Menu bawah">
        {tabs.map((t) => (
          <a key={t.id} href={`#${t.id}`} aria-current={section === t.id ? "true" : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={t.icon} /></svg>{t.label}
          </a>
        ))}
        <button onClick={() => setSearch(true)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3a7 7 0 105 12l5 6 2-2-6-5a7 7 0 00-6-11zm0 3a4 4 0 110 8 4 4 0 010-8z" /></svg>Cari
        </button>
      </nav>
      <Palette open={search} onClose={() => setSearch(false)} commands={commands} />

    </>
  );
}
