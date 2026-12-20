// "Press when it is true" reflex games. One engine, a different question per game.
import { byLevel } from "./level.js";
const int = (random, n) => Math.floor(random() * n);
const other = (random, n, not) => (not + 1 + int(random, n - 1)) % n;

export const COLOR_NAMES = ["merah", "biru", "hijau", "kuning"];
const VOWELS = "AIUEO", CONSONANTS = "BCDFGHJKLMNPRSTVWY";

// Each maker returns card content; `yes` is what it must contain.
export const makers = {
  lampu: (yes, r) => ({ light: yes ? "hijau" : ["merah", "kuning"][int(r, 2)] }),
  kembar: (yes, r) => { const a = int(r, 4); return { heads: [a, yes ? a : other(r, 4, a)] }; },
  hitung(yes, r) {
    const a = 2 + int(r, 8), b = 2 + int(r, 8);
    return { text: `${a} + ${b} = ${a + b + (yes ? 0 : [-2, -1, 1, 2][int(r, 4)])}` };
  },
  warna: (yes, r) => { const word = int(r, 4); return { word, ink: yes ? word : other(r, 4, word) }; },
  sepuluh(yes, r) {
    const a = 1 + int(r, 9), b = yes ? 10 - a : 1 + other(r, 9, 9 - a);
    return { numbers: [a, b] };
  },
  genap: (yes, r) => ({ text: String(2 * (1 + int(r, 48)) + (yes ? 0 : 1)) }),
  bebek(yes, r) {
    const ducks = yes ? 3 : [1, 2, 4, 5][int(r, 4)];
    const heads = Array.from({ length: 9 }, (_, i) => (i < ducks ? 3 : int(r, 3)));
    for (let i = heads.length - 1; i > 0; i--) { const j = int(r, i + 1); [heads[i], heads[j]] = [heads[j], heads[i]]; }
    return { heads };
  },
  panah(yes, r) {
    const a = int(r, 4), arrows = [a, a, a];
    if (!yes) arrows[int(r, 3)] = other(r, 4, a);
    return { arrows };
  },
  urut(yes, r) {
    const set = new Set();
    while (set.size < 3) set.add(1 + int(r, 30));
    const numbers = [...set].sort((a, b) => a - b);
    if (!yes) { const i = int(r, 2); [numbers[i], numbers[i + 1]] = [numbers[i + 1], numbers[i]]; }
    return { numbers };
  },
  vokal: (yes, r) => { const pool = yes ? VOWELS : CONSONANTS; return { text: pool[int(r, pool.length)] }; },
  besar(yes, r) {
    const low = 10 + int(r, 40), high = low + 1 + int(r, 40);
    return { numbers: yes ? [high, low] : [low, high] };
  },
};

const LETTERS = "ABCDEFGHJKLMNPRSTUVWY";
const spread = (r, n, pick) => Array.from({ length: n }, () => pick(r));
Object.assign(makers, {
  kecil(yes, r) { const low = 10 + int(r, 40), high = low + 1 + int(r, 40); return { numbers: yes ? [low, high] : [high, low] }; },
  tigasama(yes, r) { const a = int(r, 4), heads = [a, a, a]; if (!yes) heads[int(r, 3)] = other(r, 4, a); return { heads }; },
  kurang(yes, r) { const a = 5 + int(r, 14), b = 1 + int(r, a - 1); return { text: `${a} - ${b} = ${a - b + (yes ? 0 : [1, 2, 3][int(r, 3)])}` }; },
  kali(yes, r) { const a = 2 + int(r, 5), b = 2 + int(r, 5); return { text: `${a} × ${b} = ${a * b + (yes ? 0 : [-3, -2, -1, 1, 2, 3][int(r, 6)])}` }; },
  ganjil: (yes, r) => ({ text: String(2 * int(r, 49) + (yes ? 1 : 2)) }),
  lima5(yes, r) { if (yes) return { text: String(5 * (1 + int(r, 19))) }; let n = 1 + int(r, 99); if (n % 5 === 0) n++; return { text: String(n) }; },
  hurufsama(yes, r) { const a = int(r, LETTERS.length), b = yes ? a : other(r, LETTERS.length, a); return { text: `${LETTERS[a]} ${LETTERS[b]}` }; },
  kodok(yes, r) {
    const heads = spread(r, 9, () => [0, 1, 3][int(r, 3)]);
    if (yes) heads[int(r, 9)] = 2;
    return { heads };
  },
  konsonan: (yes, r) => { const pool = yes ? CONSONANTS : VOWELS; return { text: pool[int(r, pool.length)] }; },
  panahatas(yes, r) { const arrows = spread(r, 3, () => 1 + int(r, 3)); if (yes) arrows[int(r, 3)] = 0; return { arrows }; },
  tengah(yes, r) {
    const set = new Set();
    while (set.size < 3) set.add(1 + int(r, 60));
    const [lo, mid, hi] = [...set].sort((a, b) => a - b);
    return { numbers: yes ? [lo, hi, mid] : r() < 0.5 ? [hi, lo, mid] : [mid, lo, hi] };
  },
  angkakembar(yes, r) { const n = int(r, 50), m = yes ? n : other(r, 50, n); return { numbers: [n + 1, m + 1] }; },
});

Object.assign(makers, {
  // A number and a cluster of dots: true when they agree.
  titik(yes, r) { const n = 2 + int(r, 8); return { dots: Math.max(1, n + (yes ? 0 : [-2, -1, 1, 2][int(r, 4)])), text: String(n) }; },
  // Two shapes: true when they are the same shape (colour does not count).
  bentuk(yes, r) { const a = int(r, 4), b = yes ? a : other(r, 4, a); return { shapes: [a, b], hues: [int(r, 4), int(r, 4)] }; },
  // Two piles of dots: true when the left pile is bigger.
  banyak(yes, r) { const a = 2 + int(r, 9), b = Math.max(1, a + (yes ? -(1 + int(r, 3)) : 1 + int(r, 3))); return { groups: yes ? [a, Math.min(b, a - 1)] : [Math.min(a, b), Math.max(a, b)] }; },
});

// Number and letter puzzles. Each card is plain text or two numbers, so the existing card renderer draws them.
const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
Object.assign(makers, {
  kuadrat(yes, r) { const a = 2 + int(r, 11); return { text: `${a}² = ${a * a + (yes ? 0 : [-4, -2, -1, 1, 2, 4][int(r, 6)])}` }; },
  setengah(yes, r) { const n = 2 * (2 + int(r, 29)); return { text: `Setengah ${n} = ${n / 2 + (yes ? 0 : [-2, -1, 1, 2][int(r, 4)])}` }; },
  kelipatan3(yes, r) { if (yes) return { text: String(3 * (1 + int(r, 33))) }; let n = 1 + int(r, 99); if (n % 3 === 0) n++; return { text: String(n) }; },
  cermin(yes, r) { const a = 1 + int(r, 9), b = int(r, 10); return { text: yes ? `${a}${b}${a}` : `${a}${b}${(a + 1 + int(r, 8)) % 10}` }; },
  lebih50(yes, r) { return { text: String(yes ? 51 + int(r, 49) : 1 + int(r, 49)) }; },
  dobel(yes, r) { const a = 2 + int(r, 39); return { numbers: [a, 2 * a + (yes ? 0 : [-3, -2, -1, 1, 2, 3][int(r, 6)])] }; },
  jumlahkembar(yes, r) {
    const a = 1 + int(r, 9), b = 1 + int(r, 9), s = a + b, c = 1 + int(r, s - 1);
    let d = s - c;
    if (!yes) { d = Math.max(1, d + [-2, -1, 1, 2][int(r, 4)]); if (c + d === s) d++; }
    return { text: `${a} + ${b}  |  ${c} + ${d}` };
  },
  abjad(yes, r) {
    const set = new Set();
    while (set.size < 3) set.add(int(r, LETTERS.length));
    const l = [...set].sort((a, b) => a - b).map((i) => LETTERS[i]);
    if (!yes) { const i = int(r, 2); [l[i], l[i + 1]] = [l[i + 1], l[i]]; }
    return { text: l.join(" ") };
  },
  selisih1(yes, r) { const a = 6 + int(r, 60), step = yes ? 1 : 2 + int(r, 4); return { numbers: [a, a + (r() < 0.5 ? step : -step)] }; },
  prima(yes, r) {
    for (;;) { const n = 2 + int(r, 48); if (isPrime(n) === yes && (yes || n > 3)) return { text: String(n) }; }
  },
});

export function createQuick(id, count, random = Math.random) {
  const s = {
    id, random, winner: undefined, cards: 0, sinceYes: 0, left: 0, card: null,
    out: Array(count).fill(false), bots: Array(count).fill(null),
  };
  return deal(s);
}

function deal(s) {
  // A true card is never more than five cards away.
  const yes = s.sinceYes >= 4 || s.random() < 0.3;
  s.sinceYes = yes ? 0 : s.sinceYes + 1;
  s.cards++;
  s.card = { ...makers[s.id](yes, s.random), yes, n: s.cards };
  s.left = s.id === "lampu" ? (yes ? 1.4 : 0.6 + s.random()) : s.id === "bebek" ? 2.2 : 1.5;
  s.life = s.left;
  s.shown = 0;
  s.bots = s.bots.map(() => {
    const press = s.random() < (yes ? byLevel(0.4, 0.85, 0.97) : byLevel(0.12, 0.03, 0.01));
    return press ? (s.id === "bebek" ? 0.35 : 0) + byLevel(2.4, 1.3, 0.7) + s.random() * byLevel(1.6, 1.0, 0.5) : null;
  });
  return s;
}

export function pressQuick(s, player) {
  if (s.winner !== undefined || s.out[player]) return s;
  if (s.card.yes) s.winner = player;
  else {
    s.out[player] = true;
    if (s.out.every(Boolean)) s.winner = null;
  }
  return s;
}

export function stepQuick(s, dt, isBot = () => false) {
  if (s.winner !== undefined) return s;
  s.shown += dt;
  s.left -= dt;
  s.bots.forEach((at, i) => {
    if (isBot(i) && at !== null && s.shown >= at) { s.bots[i] = null; pressQuick(s, i); }
  });
  if (s.winner === undefined && s.left <= 0) {
    if (s.cards >= 60) s.winner = null;
    else deal(s);
  }
  return s;
}
