// The four original characters, as path data used by both SVG (React) and canvas.
// Each has its own silhouette so players can be told apart without colour.
export const INK = "#0b1730";
const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const fill = (d, color, edge = true) => ({ d, fill: color, stroke: edge ? INK : null, width: 4 });
const line = (d, color = INK, width = 4) => ({ d, fill: null, stroke: color, width });

export const CAST = [
  { id: "kucing", name: "Kucing", color: "#38bdf8", eyes: [[36, 54], [64, 54]] },
  { id: "ayam", name: "Ayam", color: "#ff7a1a", eyes: [[36, 52], [64, 52]] },
  { id: "kodok", name: "Kodok", color: "#4ade80", eyes: [[30, 28], [70, 28]] },
  { id: "bebek", name: "Bebek", color: "#fde047", eyes: [[36, 50], [64, 50]] },
];

function eyes(spots, mood) {
  return spots.flatMap(([x, y]) => {
    if (mood === "senang") return [line(`M${x - 7} ${y + 3}Q${x} ${y - 8} ${x + 7} ${y + 3}`, INK, 5)];
    if (mood === "pusing") return [line(`M${x - 5} ${y - 5}l10 10M${x + 5} ${y - 5}l-10 10`, INK, 5)];
    return [fill(dot(x, y, 6), INK, false), fill(dot(x + 2, y - 2, 2), "#fff", false)];
  });
}

export function face(who, mood = "biasa") {
  const { color, eyes: spots } = CAST[who];
  if (who === 0) return [
    fill("M14 48L12 6L44 24Z", color), fill("M86 48L88 6L56 24Z", color),
    fill(dot(50, 58, 38), color),
    ...eyes(spots, mood),
    fill("M44 66h12l-6 7Z", "#fb7185", false),
    line("M50 73q-5 8-12 3M50 73q5 8 12 3", INK, 3),
    line("M6 62l18 4M7 75l17-3M94 62l-18 4M93 75l-17-3", INK, 3),
  ];
  if (who === 1) return [
    fill("M30 30C22 8 42 4 45 18C46 0 68 2 63 19C76 8 86 22 72 32Z", "#ef4444"),
    fill(dot(50, 58, 38), color),
    ...eyes(spots, mood),
    fill("M50 74c-9 8-6 20 0 20s9-12 0-20Z", "#ef4444"),
    fill("M36 62L50 58L64 62L50 78Z", "#fde047"),
  ];
  if (who === 2) return [
    fill(dot(30, 28, 18), color), fill(dot(70, 28, 18), color),
    fill("M50 24C78 24 94 42 94 62C94 82 74 94 50 94S6 82 6 62C6 42 22 24 50 24Z", color),
    fill(dot(30, 28, 11), "#fff", false), fill(dot(70, 28, 11), "#fff", false),
    ...eyes(spots, mood),
    line("M24 64Q50 88 76 64", INK, 5),
    fill(dot(18, 62, 6), "#fb7185", false), fill(dot(82, 62, 6), "#fb7185", false),
  ];
  return [
    line("M50 20q-4-14 8-16M50 20q8-10 18-6", INK, 4),
    fill(dot(50, 56, 38), color),
    ...eyes(spots, mood),
    fill("M24 68C30 58 70 58 76 68C78 84 62 90 50 90S22 84 24 68Z", "#fb923c"),
    line("M27 72q23 8 46 0", INK, 3),
  ];
}
