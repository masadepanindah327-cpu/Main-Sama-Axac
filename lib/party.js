// Turn-based games for two to four players. All functions return a new state.
import { byLevel } from "./level.js";
const die = (random) => 1 + Math.floor(random() * 6);

// Snakes and ladders on 36 squares, numbered 0 to 35.
export const GOAL = 35;
export const JUMPS = { 2: 13, 7: 16, 11: 22, 20: 31, 18: 5, 26: 14, 33: 23 };
export const createLadder = (count) => ({ at: Array(count).fill(0), turn: 0, roll: null, winner: undefined });
export function rollLadder(s, random = Math.random) {
  if (s.winner !== undefined) return s;
  const roll = die(random), at = s.at.slice();
  let to = Math.min(GOAL, at[s.turn] + roll);
  to = JUMPS[to] ?? to;
  at[s.turn] = to;
  const won = to === GOAL;
  // A six earns another roll.
  return { at, roll, turn: won || roll === 6 ? s.turn : (s.turn + 1) % at.length, winner: won ? s.turn : undefined, last: s.turn };
}

// Greedy dice: keep rolling to grow the pot, but a one empties it.
export const PIG_GOAL = 50;
export const createPig = (count) => ({ score: Array(count).fill(0), pot: 0, turn: 0, roll: null, winner: undefined });
export function rollPig(s, random = Math.random) {
  if (s.winner !== undefined) return s;
  const roll = die(random);
  if (roll === 1) return { ...s, roll, pot: 0, turn: (s.turn + 1) % s.score.length };
  return { ...s, roll, pot: s.pot + roll };
}
export function bankPig(s) {
  if (s.winner !== undefined || !s.pot) return s;
  const score = s.score.slice();
  score[s.turn] += s.pot;
  const won = score[s.turn] >= PIG_GOAL;
  return { score, pot: 0, roll: null, turn: won ? s.turn : (s.turn + 1) % score.length, winner: won ? s.turn : undefined };
}
export const pigBotRolls = (s) => s.pot < 15 && s.score[s.turn] + s.pot < PIG_GOAL;

// Memory pairs: 16 cards, 8 pictures.
export function createMemory(count, random = Math.random) {
  const cards = Array.from({ length: 16 }, (_, i) => i >> 1);
  for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  return { cards, owner: Array(16).fill(null), open: [], seen: {}, score: Array(count).fill(0), turn: 0, winner: undefined };
}
export function flip(s, i) {
  if (s.winner !== undefined || s.open.length === 2 || s.open.includes(i) || s.owner[i] !== null) return s;
  return { ...s, open: [...s.open, i], seen: { ...s.seen, [i]: s.cards[i] } };
}
export function settle(s) {
  if (s.open.length !== 2) return s;
  const [a, b] = s.open;
  if (s.cards[a] !== s.cards[b]) return { ...s, open: [], turn: (s.turn + 1) % s.score.length };
  const owner = s.owner.slice(), score = s.score.slice();
  owner[a] = owner[b] = s.turn;
  score[s.turn]++;
  let winner;
  if (owner.every((v) => v !== null)) {
    const best = Math.max(...score);
    winner = score.filter((v) => v === best).length > 1 ? null : score.indexOf(best);
  }
  return { ...s, owner, score, open: [], winner };
}
// The bot only uses cards that have been shown, and sometimes forgets.
export function memoryBot(s, random = Math.random) {
  const hidden = s.cards.map((_, i) => i).filter((i) => s.owner[i] === null && !s.open.includes(i));
  const known = hidden.filter((i) => i in s.seen);
  const pick = (list) => list[Math.floor(random() * list.length)];
  if (random() < byLevel(0.25, 0.7, 0.95)) {
    if (s.open.length === 1) {
      const match = known.find((i) => s.seen[i] === s.cards[s.open[0]]);
      if (match !== undefined) return match;
    } else {
      const pair = known.find((i) => known.some((j) => j !== i && s.seen[j] === s.seen[i]));
      if (pair !== undefined) return pair;
    }
  }
  const fresh = hidden.filter((i) => !(i in s.seen));
  return pick(fresh.length ? fresh : hidden);
}
