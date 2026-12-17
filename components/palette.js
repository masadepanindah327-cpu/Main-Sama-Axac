"use client";
import { useEffect, useRef, useState } from "react";

export default function Palette({ open, onClose, commands }) {
  const dialog = useRef(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const found = commands.filter((c) => c.label.toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    if (open) { setQuery(""); setActive(0); dialog.current.showModal(); }
    else if (dialog.current.open) dialog.current.close();
  }, [open]);

  function run(command) {
    dialog.current.close();
    command.run();
  }

  function onKeyDown(e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((a) => (found.length ? (a + step + found.length) % found.length : 0));
    }
    if (e.key === "Enter" && found[active]) { e.preventDefault(); run(found[active]); }
  }

  return (
    <dialog ref={dialog} className="palette" aria-label="Cari game atau perintah" onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}>
      <div className="inner">
        <input value={query} autoFocus aria-label="Cari game atau perintah" placeholder="Cari game atau perintah"
          onChange={(e) => { setQuery(e.target.value); setActive(0); }} onKeyDown={onKeyDown} />
        <ul>
          {found.map((c, i) => (
            <li key={c.label}>
              <button className={i === active ? "on" : ""} onClick={() => run(c)} onPointerEnter={() => setActive(i)}>
                {c.label}
              </button>
            </li>
          ))}
        </ul>
        {!found.length && <p>Tidak ada yang cocok. Coba "catur" atau "mode".</p>}
        <button className="close" onClick={() => dialog.current.close()}>Tutup</button>
      </div>
    </dialog>
  );
}
