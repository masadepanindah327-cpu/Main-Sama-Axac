"use client";
import { useEffect, useState } from "react";
import { LEVELS, getLevel, setLevel } from "../lib/level";
import { SoundToggle } from "./sound";

const store = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const read = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };

// One place for every switch that changes how heavy or how hard the site is.
export default function Settings() {
  const [grafis, setGrafis] = useState("auto");
  const [gerak, setGerak] = useState("on");
  const [gaya, setGaya] = useState("kaca");
  const [tema, setTema] = useState("gelap");
  const [lvl, setLvl] = useState(0);
  const [view, setView] = useState("auto");

  useEffect(() => {
    const h = read("hemat", "auto");
    setGrafis(h === "on" ? "hemat" : h === "off" ? "penuh" : "auto");
    setGerak(read("gerak", "on"));
    setGaya(document.documentElement.dataset.gaya || "kaca");
    setTema(document.documentElement.dataset.theme || "gelap");
    setLvl(getLevel());
    setView(read("tampilan", "auto"));
  }, []);

  function pickGrafis(v) {
    const root = document.documentElement;
    setGrafis(v);
    if (v === "hemat") { store("hemat", "on"); root.dataset.perf = "lite"; }
    else if (v === "penuh") { store("hemat", "off"); delete root.dataset.perf; }
    else {
      try { localStorage.removeItem("hemat"); } catch {}
      const n = navigator;
      const weak = (n.deviceMemory && n.deviceMemory <= 4) || (n.hardwareConcurrency && n.hardwareConcurrency <= 4);
      if (weak) root.dataset.perf = "lite"; else delete root.dataset.perf;
    }
  }
  function pickGerak(v) {
    setGerak(v); store("gerak", v);
    const root = document.documentElement;
    root.dataset.motion = v === "off" ? "off" : "on";
  }
  function pickView(v) {
    setView(v);
    const root = document.documentElement;
    if (v === "auto") { try { localStorage.removeItem("tampilan"); } catch {} root.dataset.view = root.dataset.perf === "lite" ? "2d" : "3d"; }
    else { store("tampilan", v); root.dataset.view = v; }
  }
  function pickGaya(v) { setGaya(v); store("gaya", v); document.documentElement.dataset.gaya = v; }
  function pickTema(v) { setTema(v); store("tema", v); document.documentElement.dataset.theme = v; }

  const Group = ({ legend, hint, value, onPick, options }) => (
    <fieldset className="setgroup">
      <legend>{legend}</legend>
      {hint && <p>{hint}</p>}
      <div role="radiogroup" aria-label={legend}>
        {options.map(([v, label]) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? "on" : ""} onClick={() => onPick(v)}>{label}</button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <section aria-labelledby="atur" className="settings">
      <h2 id="atur">Pengaturan</h2>
      <Group legend="Kualitas grafis" hint="HP kamu lag? Pilih Hemat: tanpa blur kaca, tanpa latar bergerak, gambar lebih ringan. Tampilan tetap sama."
        value={grafis} onPick={pickGrafis} options={[["auto", "Otomatis"], ["penuh", "Penuh"], ["hemat", "Hemat"]]} />
      <Group legend="Tampilan papan dan arena" hint="3D memiringkan papan dengan perspektif, bidak berdiri. 2D datar dan paling ringan. Otomatis memilih 2D di HP lemah."
        value={view} onPick={pickView} options={[["auto", "Otomatis"], ["3d", "3D"], ["2d", "2D"]]} />
      <Group legend="Efek gerak" hint="Matikan kalau animasi mengganggu atau bikin berat." value={gerak} onPick={pickGerak} options={[["on", "Nyala"], ["off", "Mati"]]} />
      <Group legend="Tingkat bot" hint="Berlaku untuk semua game lawan bot. Mudah itu santai, bot sering salah."
        value={String(lvl)} onPick={(v) => { setLevel(Number(v)); setLvl(Number(v)); }} options={LEVELS.map((l, i) => [String(i), l])} />
      <Group legend="Gaya tampilan" value={gaya} onPick={pickGaya} options={[["kaca", "Kaca cair"], ["neon", "Neon"], ["kertas", "Kertas"], ["retro", "Retro"]]} />
      <Group legend="Tema" value={tema} onPick={pickTema} options={[["gelap", "Gelap"], ["terang", "Terang"]]} />
      <div className="setgroup"><span>Suara</span> <SoundToggle /></div>
    </section>
  );
}
