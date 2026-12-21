"use client";
import { useEffect, useRef, useState } from "react";

// Vanta.js NET behind the hero. The CSS background stays if WebGL is unavailable.
export function HeroNet({ theme, moving }) {
  const box = useRef(null);
  const net = useRef(null);
  const movingRef = useRef(moving);
  movingRef.current = moving;

  useEffect(() => {
    let gone = false, timer = 0;
    if (document.documentElement.dataset.perf === "lite") return;
    (async () => {
      try {
        const THREE = await import("three");
        const NET = (await import("vanta/dist/vanta.net.min")).default;
        if (gone) return;
        const dark = theme === "gelap";
        net.current = NET({
          el: box.current, THREE, mouseControls: true, touchControls: true, gyroControls: false,
          color: dark ? 0x38bdf8 : 0x1d4ed8, backgroundColor: dark ? 0x0a1630 : 0xdbe8ff,
          points: 9, maxDistance: 22, spacing: 18,
        });
        timer = setTimeout(() => { if (!movingRef.current) cancelAnimationFrame(net.current?.req); }, 200);
      } catch {}
    })();
    return () => { gone = true; clearTimeout(timer); net.current?.destroy(); net.current = null; };
  }, [theme]);

  useEffect(() => {
    const effect = net.current;
    if (!effect) return;
    cancelAnimationFrame(effect.req);
    if (moving) effect.animationLoop();
  }, [moving]);

  return <div ref={box} className="net" aria-hidden="true" />;
}

// Rough Notation highlight that draws itself once the fonts are ready.
export function Highlight({ children, theme }) {
  const ref = useRef(null);
  useEffect(() => {
    let mark, gone = false;
    (async () => {
      const { annotate } = await import("rough-notation");
      await document.fonts.ready;
      if (gone) return;
      mark = annotate(ref.current, {
        type: "highlight", color: theme === "gelap" ? "#a8480a" : "#ffc08a",
        animate: document.documentElement.dataset.motion !== "off",
        animationDuration: 900, iterations: 2,
      });
      mark.show();
    })();
    return () => { gone = true; mark?.remove(); };
  }, [theme]);
  return <span ref={ref}>{children}</span>;
}

// Lottie loop with a skeleton while it loads and a message if it fails.
export function MatchAnimation({ moving }) {
  const box = useRef(null);
  const anim = useRef(null);
  const [state, setState] = useState("loading");
  const movingRef = useRef(moving);
  movingRef.current = moving;

  useEffect(() => {
    let gone = false;
    (async () => {
      try {
        const lottie = (await import("lottie-web/build/player/lottie_light")).default;
        const data = (await import("./pertandingan")).default;
        if (gone) return;
        anim.current = lottie.loadAnimation({
          container: box.current, renderer: "svg", loop: true, autoplay: movingRef.current,
          animationData: JSON.parse(JSON.stringify(data)),
        });
        anim.current.setSpeed(0.7);
        setState("ready");
      } catch { setState("error"); }
    })();
    return () => { gone = true; anim.current?.destroy(); };
  }, []);

  useEffect(() => {
    if (moving) anim.current?.play(); else anim.current?.pause();
  }, [moving]);

  return (
    <div className="match">
      {state === "loading" && <span className="skeleton" role="status" aria-label="Memuat animasi" />}
      {state === "error" && <p>Animasi gagal dimuat. Muat ulang halaman.</p>}
      <div ref={box} aria-hidden="true" />
    </div>
  );
}
