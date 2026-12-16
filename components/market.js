"use client";
import { useEffect, useRef, useState } from "react";
import { art } from "./art";
import Backdrop from "./backdrop";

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

function save(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}

export default function Market() {
  const [theme, setTheme] = useState("gelap");
  const [moving, setMoving] = useState(true);
  const [name, setName] = useState("");
  const [open, setOpen] = useState(null);
  const dialog = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    setTheme(root.dataset.theme);
    setMoving(root.dataset.motion !== "off");
    try { setName(localStorage.getItem("nama") || ""); } catch {}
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

  return (
    <>
      <Backdrop moving={moving} theme={theme} />
      <header className="top">
        <strong>MSA</strong>
        <button onClick={toggleTheme}>{theme === "gelap" ? "Mode terang" : "Mode gelap"}</button>
        <button onClick={toggleMotion}>{moving ? "Jeda efek" : "Jalankan efek"}</button>
      </header>
      <main>
        <section className="hero">
          <h1>Main Sama Axac</h1>
          <p>Satu link, ajak temanmu, adu siapa paling jago.</p>
          <label className="player">
            <span>Nama pemain</span>
            <input value={name} maxLength={14} placeholder="Tulis namamu"
              onChange={(e) => { setName(e.target.value); save("nama", e.target.value); }} />
          </label>
        </section>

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
      </main>
      <footer>Game dan room online sedang dibangun.</footer>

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
