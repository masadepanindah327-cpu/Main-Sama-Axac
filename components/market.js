"use client";
import { useEffect, useRef, useState } from "react";
import { art } from "./art";
import { HeroNet, Highlight, MatchAnimation } from "./effects";
import Palette from "./palette";

const stalls = [
  { id: "catur", name: "Catur", line: "Sekali skakmat, selesai.", players: "2 pemain",
    rules: "Satu kemenangan menentukan. Skakmat raja lawan." },
  { id: "sumo", name: "Sumo", line: "Dorong sampai keluar ring.", players: "2 sampai 4 pemain",
    rules: "Dorong lawan keluar arena. Duluan 3 poin menang." },
  { id: "balap", name: "Balapan", line: "Duluan tiga poin, juara.", players: "2 sampai 4 pemain",
    rules: "Satu ronde bernilai 1 poin. Duluan 3 poin menang." },
];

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

export default function Market() {
  const [theme, setTheme] = useState("gelap");
  const [moving, setMoving] = useState(true);
  const [name, setName] = useState("");
  const [open, setOpen] = useState(null);
  const [search, setSearch] = useState(false);
  const [section, setSection] = useState("beranda");
  const dialog = useRef(null);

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

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  function toggleTheme() {
    const next = theme === "gelap" ? "terang" : "gelap";
    document.documentElement.dataset.theme = next;
    save("tema", next);
    setTheme(next);
  }

  function toggleMotion() {
    document.documentElement.dataset.motion = moving ? "off" : "on";
    save("gerak", moving ? "off" : "on");
    setMoving(!moving);
  }

  const commands = [
    ...stalls.map((g) => ({ label: `Buka ${g.name}`, run: () => setOpen(g) })),
    ...tabs.map((t) => ({ label: `Ke ${t.label}`, run: () => go(t.id) })),
    { label: theme === "gelap" ? "Mode terang" : "Mode gelap", run: toggleTheme },
    { label: moving ? "Jeda efek" : "Jalankan efek", run: toggleMotion },
  ];

  return (
    <>
      <header className="pill">
        <strong>MSA</strong>
        <nav aria-label="Menu atas">
          <a href="#game">Game</a>
          <a href="#cara">Cara main</a>
          <button onClick={() => setSearch(true)}>Cari <kbd>Ctrl K</kbd></button>
        </nav>
        <button onClick={toggleTheme}>{theme === "gelap" ? "Terang" : "Gelap"}</button>
        <button onClick={toggleMotion}>{moving ? "Jeda efek" : "Jalankan efek"}</button>
      </header>
      <main>
        <section className="hero" id="beranda">
          <HeroNet theme={theme} moving={moving} />
          <div className="intro">
            <h1>Main Sama <Highlight theme={theme}>Axac</Highlight></h1>
            <p>Satu link, ajak temanmu, adu siapa paling jago.</p>
            <label className="player">
              <span>Nama pemain</span>
              <input value={name} maxLength={14} placeholder="Tulis namamu"
                onChange={(e) => { setName(e.target.value); save("nama", e.target.value); }} />
            </label>
          </div>
        </section>

        <section id="game" aria-label="Game">
          <ul className="games">
            {stalls.map((s) => {
              const Art = art[s.id];
              return (
                <li key={s.id} className={s.id}>
                  <button onClick={() => setOpen(s)} onPointerMove={tilt} onPointerLeave={level}>
                    <Art />
                    <span className="name">{s.name}</span>
                    <span className="line">{s.line}</span>
                    <span className="players">{s.players}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section id="cara" className="how">
          <div>
            <h2>Tiga cara adu</h2>
            <dl>
              <dt>Satu HP</dt><dd>Main bergantian atau berdua di satu layar.</dd>
              <dt>Online</dt><dd>Bikin room, bagikan kode, lalu voting game.</dd>
              <dt>Lawan bot</dt><dd>Buat latihan atau saat lagi sendirian.</dd>
            </dl>
            <p className="note">Ketiganya sedang dibangun.</p>
          </div>
          <MatchAnimation moving={moving} />
        </section>
      </main>
      <footer>Main Sama Axac</footer>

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

      <dialog ref={dialog} onClose={() => setOpen(null)}>
        {open && (
          <>
            <h2>{open.name}</h2>
            <p>{open.rules}</p>
            <p>{name ? `${name}, game` : "Game"} ini belum bisa dimainkan. Nanti bisa main di 1 HP, online, atau lawan bot.</p>
            <button onClick={() => dialog.current.close()}>Tutup</button>
          </>
        )}
      </dialog>
    </>
  );
}
