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

  // Repeated effects get a small random pitch shift so they never sound machine-gunned.
  let jitter = 1;
  const VARY = new Set(["tap", "place", "tick", "pop", "clash", "dice", "ding"]);
  function tone(out, { f, t, d, type = "square", v = 0.2, to, a = 0.004 }) {
    if (out === fx) { f *= jitter; if (to) to *= jitter; }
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
    take: (t) => { tone(fx, { f: 210, to: 110, t, d: 0.13, type: "triangle", v: 0.6 }); noise(fx, { t, d: 0.05, v: 0.16, hp: 2500 }); },
    castle: (t) => { tone(fx, { f: 320, to: 170, t, d: 0.1, type: "triangle", v: 0.5 }); tone(fx, { f: 360, to: 190, t: t + 0.12, d: 0.1, type: "triangle", v: 0.5 }); },
    dash: (t) => { noise(fx, { t, d: 0.16, v: 0.22, hp: 1800 }); tone(fx, { f: 200, to: 520, t, d: 0.14, type: "sawtooth", v: 0.1 }); },
    clash: (t) => { noise(fx, { t, d: 0.1, v: 0.3, hp: 1200 }); tone(fx, { f: 150, to: 70, t, d: 0.14, type: "square", v: 0.2 }); },
  };

  // Fifteen tracks, three per category. Each has its own tempo, key, scale, two chord progressions (a verse and a lift),
  // lead voice and drum feel, so a long session does not loop one eight-bar phrase. Melodies come from a fixed seed
  // (sections A A B A / A C B C) so they stay catchy and repeat the same way every time.
  const T = (bpm, key, scale, chords, chordsB, minor, lead, drums, seed) => ({ bpm, key, scale, chords, chordsB, minor, lead, drums, seed });
  const PENTA = [0, 2, 4, 7, 9], MINP = [0, 3, 5, 7, 10], MAJ = [0, 2, 4, 5, 7, 9, 11], NMIN = [0, 2, 3, 5, 7, 8, 10];
  const SETS = {
    menu: [
      T(104, 60, PENTA, [0, 9, 5, 7, 0, 9, 5, 7], [5, 7, 9, 4, 5, 7, 0, 0], [0, 1, 0, 0, 0, 1, 0, 0], "triangle", "pop", 11),
      T(112, 62, MAJ, [0, 7, 9, 5, 0, 7, 5, 7], [9, 5, 0, 7, 9, 5, 7, 7], [0, 0, 1, 0, 0, 0, 0, 0], "sine", "pop", 12),
      T(98, 57, PENTA, [0, 5, 7, 0, 9, 5, 7, 7], [0, 9, 5, 7, 4, 9, 5, 7], [0, 0, 0, 0, 1, 0, 0, 0], "triangle", "pop", 13),
    ],
    aksi: [
      T(140, 57, MINP, [0, 0, 8, 7, 0, 0, 10, 7], [8, 8, 7, 7, 5, 5, 7, 7], [1, 1, 0, 0, 1, 1, 0, 0], "sawtooth", "drive", 23),
      T(152, 59, MINP, [0, 3, 8, 7, 0, 3, 10, 7], [5, 5, 3, 3, 8, 8, 7, 7], [1, 0, 0, 0, 1, 0, 0, 0], "square", "drive", 24),
      T(132, 55, NMIN, [0, 8, 10, 7, 0, 8, 5, 7], [3, 3, 8, 8, 10, 10, 7, 7], [1, 0, 0, 0, 1, 0, 1, 0], "sawtooth", "drive", 25),
    ],
    refleks: [
      T(128, 62, MAJ, [0, 5, 7, 5, 0, 5, 9, 7], [9, 5, 0, 7, 9, 5, 7, 7], [0, 0, 0, 0, 0, 0, 1, 0], "square", "drive", 37),
      T(136, 64, PENTA, [0, 7, 9, 5, 0, 7, 5, 7], [5, 0, 7, 9, 5, 0, 7, 7], [0, 0, 1, 0, 0, 0, 0, 0], "square", "drive", 38),
      T(144, 60, MAJ, [0, 9, 5, 7, 0, 9, 7, 7], [5, 7, 0, 9, 5, 7, 9, 7], [0, 1, 0, 0, 0, 1, 0, 0], "triangle", "drive", 39),
    ],
    santai: [
      T(88, 65, PENTA, [0, 7, 9, 4, 5, 0, 5, 7], [9, 4, 5, 0, 9, 4, 7, 7], [0, 0, 1, 1, 0, 0, 0, 0], "sine", "soft", 41),
      T(82, 60, MAJ, [0, 5, 9, 7, 0, 5, 7, 0], [4, 9, 5, 0, 4, 9, 7, 7], [0, 0, 1, 0, 0, 0, 0, 0], "sine", "soft", 42),
      T(92, 67, PENTA, [0, 9, 5, 7, 0, 9, 7, 0], [5, 7, 0, 9, 5, 7, 4, 7], [0, 1, 0, 0, 0, 1, 0, 0], "triangle", "soft", 43),
    ],
    papan: [
      T(96, 55, NMIN, [0, 8, 3, 10, 0, 8, 5, 7], [5, 8, 3, 10, 5, 8, 7, 7], [1, 0, 0, 0, 1, 0, 0, 0], "triangle", "soft", 53),
      T(90, 53, MINP, [0, 3, 8, 7, 0, 3, 10, 7], [8, 7, 3, 3, 8, 7, 10, 7], [1, 0, 0, 0, 1, 0, 0, 0], "sine", "soft", 54),
      T(102, 57, NMIN, [0, 10, 8, 7, 0, 10, 5, 7], [3, 8, 10, 7, 3, 8, 7, 7], [1, 0, 0, 0, 1, 0, 0, 0], "triangle", "soft", 55),
    ],
  };
  const TRACKS = {};
  for (const [cat, list] of Object.entries(SETS)) list.forEach((t, i) => { TRACKS[i ? `${cat}${i + 1}` : cat] = t; });
  for (const t of Object.values(TRACKS)) {
    let x = t.seed;
    const rand = () => (x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const phrase = () => Array.from({ length: 16 }, (_, k) => (k % 4 === 0 || rand() < 0.35 ? t.key + 12 + t.scale[Math.floor(rand() * t.scale.length)] + (rand() < 0.2 ? 12 : 0) : -1));
    const A = phrase(), B = phrase(), C = phrase();
    t.phrases = [A, A, B, A, A, C, B, C];
  }
  let track = TRACKS.menu, trackName = "menu";
  const lite = () => { try { return document.documentElement.dataset.perf === "lite"; } catch { return false; } };

  function step(n, t, len) {
    const bar = Math.floor(n / 16) % 16, k = n % 16, part = bar % 8, lift = bar >= 8;
    const root = track.key - 12 + (lift ? track.chordsB : track.chords)[part];
    const chord = [0, track.minor[part] ? 3 : 4, 7, 12];
    const drive = track.drums === "drive", soft = track.drums === "soft", thin = lite();
    // Bass: steady quarters on drive, long notes elsewhere.
    if (drive ? k % 2 === 0 : k % 8 === 0) tone(music, { f: hz(root), t, d: len * (drive ? 1.6 : 7), type: drive ? "sawtooth" : "triangle", v: drive ? 0.28 : 0.5 });
    // Arpeggio: eighths in the verse, sixteenths in the lift. Skipped on weak phones to save voices.
    if (!thin && (lift || k % 2 === 0)) tone(music, { f: hz(root + 24 + chord[[0, 1, 2, 3, 2, 1, 2, 3][(k >> (lift ? 0 : 1)) % 8]]), t, d: len * 1.8, type: soft ? "sine" : "square", v: soft ? 0.08 : 0.05 });
    else if (thin && k % 4 === 0) tone(music, { f: hz(root + 24 + chord[(k >> 2) % 4]), t, d: len * 3, type: "sine", v: 0.07 });
    const lead = track.phrases[Math.floor(part / 2) + (lift ? 4 : 0)][k];
    if (lead > 0 && !(part % 2 && k > 8 && !drive)) tone(music, { f: hz(lead), t, d: len * 3, type: track.lead, v: track.lead === "sawtooth" ? 0.1 : 0.2 });
    if (!soft ? k % 4 === 0 : k % 8 === 0) tone(music, { f: 110, to: 45, t, d: 0.16, type: "sine", v: 0.55 });
    if (!thin && (k % 4 === 2 || (drive && k % 2 === 1))) noise(music, { t, d: 0.04, v: drive ? 0.07 : 0.09, hp: 6000 });
    if (!soft && k === 12) noise(music, { t, d: 0.1, v: 0.12, hp: 2500 });
    // A short roll into the next section keeps the loop from feeling flat.
    if (part === 7 && k >= 12 && !soft) noise(music, { t, d: 0.05, v: 0.1 + (k - 12) * 0.03, hp: 3000 });
  }

  let LEN = 60 / track.bpm / 4;
  let timer = null, next = 0, at = 0;
  return {
    master, music, fx, step, get LEN() { return LEN; },
    setTrack(name, exact = false) {
      const pool = Object.keys(TRACKS).filter((k) => k === name || (k.startsWith(name) && /^\d$/.test(k.slice(name.length))));
      if (!exact && pool.length) name = pool[Math.floor(Math.random() * pool.length)];
      if (!TRACKS[name] || name === trackName) return;
      trackName = name; track = TRACKS[name]; LEN = 60 / track.bpm / 4; at = 0;
      music.gain.cancelScheduledValues(ctx.currentTime);
    },
    sfx(name, t = ctx.currentTime) { jitter = VARY.has(name) ? 1 + (Math.random() - 0.5) * 0.12 : 1; effects[name]?.(t + 0.005); jitter = 1; },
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
    names: Object.keys(effects), tracks: Object.keys(TRACKS),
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
    engine.setTrack(wanted);
    apply();
  }
  if (ctx.state === "suspended") ctx.resume();
  engine.startMusic();
}

let wanted = "menu";
export function setTrack(name) {
  wanted = name;
  if (engine) engine.setTrack(name);
}

const BUZZ = { win: [60, 40, 60], wrong: [80], clash: [25], take: [15], point: [30] };
export function sfx(name) {
  // Haptics follow the same mute switch as sound.
  try { if (mode !== "senyap" && BUZZ[name] && navigator.vibrate) navigator.vibrate(BUZZ[name]); } catch {}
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
