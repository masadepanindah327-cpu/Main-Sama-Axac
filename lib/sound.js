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

  // Five tracks, each its own tempo, key, chords and drum feel. Melodies are
  // generated from a fixed seed so they repeat the same phrase (A A B A) and stay catchy.
  const TRACKS = {
    menu:   { bpm: 104, key: 60, scale: [0, 2, 4, 7, 9], chords: [0, 9, 5, 7, 0, 9, 5, 7], minor: [0, 1, 0, 0, 0, 1, 0, 0], lead: "triangle", drums: "pop", seed: 11 },
    aksi:   { bpm: 140, key: 57, scale: [0, 3, 5, 7, 10], chords: [0, 0, 8, 7, 0, 0, 10, 7], minor: [1, 1, 0, 0, 1, 1, 0, 0], lead: "sawtooth", drums: "drive", seed: 23 },
    refleks:{ bpm: 128, key: 62, scale: [0, 2, 4, 5, 7, 9], chords: [0, 5, 7, 5, 0, 5, 9, 7], minor: [0, 0, 0, 0, 0, 0, 1, 0], lead: "square", drums: "drive", seed: 37 },
    santai: { bpm: 88, key: 65, scale: [0, 2, 4, 7, 9], chords: [0, 7, 9, 4, 5, 0, 5, 7], minor: [0, 0, 1, 1, 0, 0, 0, 0], lead: "sine", drums: "soft", seed: 41 },
    papan:  { bpm: 96, key: 55, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 8, 3, 10, 0, 8, 5, 7], minor: [1, 0, 0, 0, 1, 0, 0, 0], lead: "triangle", drums: "soft", seed: 53 },
  };
  for (const t of Object.values(TRACKS)) {
    let x = t.seed;
    const rand = () => (x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const phrase = () => Array.from({ length: 16 }, (_, k) => (k % 4 === 0 || rand() < 0.35 ? t.key + 12 + t.scale[Math.floor(rand() * t.scale.length)] + (rand() < 0.2 ? 12 : 0) : -1));
    const A = phrase(), B = phrase();
    t.phrases = [A, A, B, A];
  }
  let track = TRACKS.menu, trackName = "menu";

  function step(n, t, len) {
    const bar = Math.floor(n / 16) % 8, k = n % 16, root = track.key - 12 + track.chords[bar];
    const chord = [0, track.minor[bar] ? 3 : 4, 7, 12];
    const drive = track.drums === "drive", soft = track.drums === "soft";
    // Bass: steady quarters on drive, long notes elsewhere.
    if (drive ? k % 2 === 0 : k % 8 === 0) tone(music, { f: hz(root), t, d: len * (drive ? 1.6 : 7), type: drive ? "sawtooth" : "triangle", v: drive ? 0.28 : 0.5 });
    if (k % 2 === 0) tone(music, { f: hz(root + 24 + chord[[0, 1, 2, 3, 2, 1, 2, 3][k / 2]]), t, d: len * 1.8, type: soft ? "sine" : "square", v: soft ? 0.08 : 0.05 });
    const lead = track.phrases[Math.floor(bar / 2) % 4][k];
    if (lead > 0 && !(bar % 2 && k > 8 && !drive)) tone(music, { f: hz(lead), t, d: len * 3, type: track.lead, v: track.lead === "sawtooth" ? 0.1 : 0.2 });
    if (!soft ? k % 4 === 0 : k % 8 === 0) tone(music, { f: 110, to: 45, t, d: 0.16, type: "sine", v: 0.55 });
    if (k % 4 === 2 || (drive && k % 2 === 1)) noise(music, { t, d: 0.04, v: drive ? 0.07 : 0.09, hp: 6000 });
    if (!soft && k === 12) noise(music, { t, d: 0.1, v: 0.12, hp: 2500 });
  }

  let LEN = 60 / track.bpm / 4;
  let timer = null, next = 0, at = 0;
  return {
    master, music, fx, step, get LEN() { return LEN; },
    setTrack(name) {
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
