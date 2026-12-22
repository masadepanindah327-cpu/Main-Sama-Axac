"use client";
import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { unlock, sfx, setHidden, getMode, subscribe, nextMode, setTrack } from "../lib/sound";
import { games, category } from "../lib/games";

// Mounted once in the layout: unlocks audio on the first touch and gives every button a click sound.
export function SoundHost() {
  const path = usePathname();
  // Home gets the menu song; each game gets the song of its category.
  useEffect(() => {
    const game = games.find((g) => path === `/main/${g.id}` || path.startsWith(`/main/${g.id}/`));
    setTrack(game ? category(game).toLowerCase() : "menu");
    document.documentElement.dataset.screen = game ? "play" : "menu";
  }, [path]);
  useEffect(() => {
    const first = () => unlock();
    const tap = (e) => { if (e.target.closest?.("button:not(:disabled),a")) sfx("tap"); };
    const hide = () => setHidden(document.hidden);
    addEventListener("pointerdown", first, { once: true });
    addEventListener("keydown", first, { once: true });
    addEventListener("pointerdown", tap, true);
    document.addEventListener("visibilitychange", hide);
    return () => {
      removeEventListener("pointerdown", first); removeEventListener("keydown", first);
      removeEventListener("pointerdown", tap, true); document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  return null;
}

const LABEL = { semua: "Suara: semua", efek: "Suara: efek saja", senyap: "Suara: senyap" };
const SHORT = { semua: "Suara", efek: "Efek", senyap: "Senyap" };

export function SoundToggle({ short = false, className = "" }) {
  const mode = useSyncExternalStore(subscribe, getMode, () => "semua");
  return (
    <button className={className} onClick={() => { unlock(); nextMode(); }} aria-label={`${LABEL[mode]}. Ketuk untuk ganti.`}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6, verticalAlign: "-3px" }}>
        <path d="M4 9v6h4l5 4V5L8 9Z" fill="currentColor" />
        {mode !== "senyap" && <path d="M16.5 8.5a5 5 0 010 7" />}
        {mode === "semua" && <path d="M19 6a9 9 0 010 12" />}
        {mode === "senyap" && <path d="M17 9l5 6M22 9l-5 6" />}
      </svg>
      {short ? SHORT[mode] : LABEL[mode]}
    </button>
  );
}
