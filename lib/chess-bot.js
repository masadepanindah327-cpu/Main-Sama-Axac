import { Chess } from "chess.js";
import { byLevel } from "./level.js";

const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

function score(game) {
  let total = 0;
  game.board().forEach((row, r) => row.forEach((piece, c) => {
    if (!piece) return;
    const center = 6 - (Math.abs(r - 3.5) + Math.abs(c - 3.5));
    const value = VALUE[piece.type] + (piece.type === "k" ? 0 : center * 3);
    total += piece.color === game.turn() ? value : -value;
  }));
  return total;
}

function search(game, depth, alpha, beta) {
  if (game.isCheckmate()) return -100000 - depth;
  if (game.isDraw()) return 0;
  if (depth === 0) return score(game);
  const moves = game.moves({ verbose: true }).sort((a, b) => (VALUE[b.captured] || 0) - (VALUE[a.captured] || 0));
  for (const move of moves) {
    game.move(move);
    const value = -search(game, depth - 1, -beta, -alpha);
    game.undo();
    if (value >= beta) return beta;
    if (value > alpha) alpha = value;
  }
  return alpha;
}

export function chessBotMove(fen, random = Math.random) {
  const game = new Chess(fen);
  // On easy the bot often just plays any legal move.
  if (random() < byLevel(0.5, 0.12, 0)) { const all = game.moves({ verbose: true }); return all[Math.floor(random() * all.length)]; }
  let best = -Infinity, pick = null;
  for (const move of game.moves({ verbose: true })) {
    game.move(move);
    const value = -search(game, 1, -Infinity, Infinity) + random() * 12;
    game.undo();
    if (value > best) { best = value; pick = move; }
  }
  return pick;
}
