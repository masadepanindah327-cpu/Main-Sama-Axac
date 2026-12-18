// All sound is synthesised with Web Audio, so there are no audio files to ship.
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

export function createEngine(ctx, dest = ctx.destination) {
  const master = ctx.createGain();
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp); comp.connect(dest);
  const music = ctx.createGain(); music.gain.value = 0.22; music.connect(master);
  const fx = ctx.createGain(); fx.gain.value = 1; fx.connect(master);

  let hiss;
  const noiseBuffer = () => hiss || (hiss = (() => {
    const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0);
    let seed = 1;
    for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823 - 1; }
    return b;
  })());

  function tone(out, { f, t, d, type = "square", v = 0.2, to, a = 0.004 }) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + d + 0.02);
  }
  function noise(out, { t, d, v = 0.2, hp = 2000 }) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuffer(); f.type = "highpass"; f.frequency.value = hp;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(out);
    s.start(t, 0, d + 0.02);
  }

  const run = (notes, type, v, gap, len, t) => notes.forEach((n, i) => tone(fx, { f: hz(n), t: t + i * gap, d: len, type, v }));
  const effects = {
    tap: (t) => tone(fx, { f: 700, to: 980, t, d: 0.06, type: "sine", v: 0.3 }),
    place: (t) => { tone(fx, { f: 320, to: 170, t, d: 0.12, type: "triangle", v: 0.5 }); noise(fx, { t, d: 0.03, v: 0.1, hp: 3000 }); },
    tick: (t) => tone(fx, { f: 520, t, d: 0.09, type: "sine", v: 0.32 }),
    go: (t) => tone(fx, { f: 1040, t, d: 0.3, type: "square", v: 0.24 }),
    point: (t) => run([72, 76, 79], "square", 0.13, 0.07, 0.14, t),
    win: (t) => { run([72, 76, 79, 84], "square", 0.14, 0.11, 0.2, t); run([60, 64, 67, 72], "triangle", 0.2, 0.11, 0.5, t); tone(fx, { f: hz(84), t: t + 0.5, d: 0.7, type: "triangle", v: 0.25 }); },
    draw: (t) => run([67, 67], "triangle", 0.25, 0.16, 0.18, t),
    wrong: (t) => tone(fx, { f: 230, to: 110, t, d: 0.3, type: "sawtooth", v: 0.32 }),
    ding: (t) => { tone(fx, { f: 1046, t, d: 0.35, type: "sine", v: 0.22 }); tone(fx, { f: 1568, t: t + 0.05, d: 0.3, type: "sine", v: 0.1 }); },
    fall: (t) => tone(fx, { f: 620, to: 90, t, d: 0.5, type: "sine", v: 0.25 }),
    pop: (t) => { noise(fx, { t, d: 0.18, v: 0.5, hp: 600 }); tone(fx, { f: 220, to: 50, t, d: 0.2, type: "triangle", v: 0.35 }); },
    dice: (t) => { for (let i = 0; i < 6; i++) noise(fx, { t: t + i * 0.045, d: 0.03, v: 0.13, hp: 1500 + i * 400 }); tone(fx, { f: 400, t: t + 0.3, d: 0.1, type: "triangle", v: 0.18 }); },
    clash: (t) => { noise(fx, { t, d: 0.1, v: 0.3, hp: 1200 }); tone(fx, { f: 150, to: 70, t, d: 0.14, type: "square", v: 0.2 }); },
  };

  // A four-bar loop: C, Am, F, G. Each step is a sixteenth note.
  const ROOTS = [48, 45, 41, 43], MINOR = [false, true, false, false];
  const LEAD = [
    [76, -1, -1, 79, -1, 76, -1, -1, 74, -1, 72, -1, -1, -1, -1, -1],
    [72, -1, -1, 76, -1, 79, -1, -1, 81, -1, 79, -1, 76, -1, -1, -1],
    [77, -1, -1, 81, -1, 77, -1, -1, 76, -1, 72, -1, -1, -1, -1, -1],
    [74, -1, 79, -1, 83, -1, 79, -1, 74, -1, 71, -1, 67, -1, -1, -1],
  ];
  const ARP = [0, 1, 2, 3, 2, 1, 2, 3];
  function step(n, t, len) {
    const bar = Math.floor(n / 16) % 4, k = n % 16, root = ROOTS[bar];
    const chord = [0, MINOR[bar] ? 3 : 4, 7, 12];
    if (k % 4 === 0) tone(music, { f: hz(root), t, d: len * 3.6, type: "triangle", v: 0.5 });
    if (k % 2 === 0) tone(music, { f: hz(root + 24 + chord[ARP[k / 2]]), t, d: len * 1.8, type: "square", v: 0.05 });
    const lead = LEAD[bar][k];
    if (lead > 0) tone(music, { f: hz(lead), t, d: len * 3, type: "triangle", v: 0.2 });
    if (k % 8 === 0) { tone(music, { f: 110, to: 45, t, d: 0.16, type: "sine", v: 0.55 }); }
    if (k % 4 === 2) noise(music, { t, d: 0.04, v: 0.09, hp: 6000 });
  }

  const BPM = 108, LEN = 60 / BPM / 4;
  let timer = null, next = 0, at = 0;
  return {
    master, music, fx, step, LEN,
    sfx(name, t = ctx.currentTime) { effects[name]?.(t + 0.005); },
    startMusic() {
      if (timer) return;
      next = ctx.currentTime + 0.1;
      timer = setInterval(() => {
        while (next < ctx.currentTime + 0.25) { step(at++, next, LEN); next += LEN; }
      }, 60);
    },
    stopMusic() { clearInterval(timer); timer = null; },
    setLevels(musicOn, fxOn) {
      music.gain.setTargetAtTime(musicOn ? 0.22 : 0, ctx.currentTime, 0.05);
      fx.gain.setTargetAtTime(fxOn ? 1 : 0, ctx.currentTime, 0.05);
    },
    names: Object.keys(effects),
  };
}

// Browser side: one shared engine that survives page changes.
export const MODES = ["semua", "efek", "senyap"];
let ctx = null, engine = null, mode = "semua";
const listeners = new Set();
try { const saved = localStorage.getItem("suara"); if (MODES.includes(saved)) mode = saved; } catch {}

function apply() {
  if (!engine) return;
  engine.setLevels(mode === "semua", mode !== "senyap");
}

export function unlock() {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
    engine = createEngine(ctx);
    apply();
  }
  if (ctx.state === "suspended") ctx.resume();
  engine.startMusic();
}

export function sfx(name) {
  if (engine && mode !== "senyap" && ctx.state === "running") engine.sfx(name);
}

export const getMode = () => mode;
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export function nextMode() {
  mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
  try { localStorage.setItem("suara", mode); } catch {}
  apply();
  listeners.forEach((fn) => fn());
  if (mode !== "senyap") sfx("tap");
}

export function setHidden(hidden) {
  if (!ctx) return;
  if (hidden) ctx.suspend(); else ctx.resume();
}
