// The four original characters, as path data used by both SVG (React) and canvas.
// Each has its own silhouette so players can be told apart without colour.
export const INK = "#0b1730";
const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const fill = (d, color, edge = true) => ({ d, fill: color, stroke: edge ? INK : null, width: 4 });
const line = (d, color = INK, width = 4) => ({ d, fill: null, stroke: color, width });

function eyes(spots, mood, look = [0, 0]) {
  const mark = (items) => items.map((it) => ({ ...it, eye: true }));
  return spots.flatMap(([x, y]) => {
    if (mood === "senang") return mark([line(`M${x - 7} ${y + 3}Q${x} ${y - 8} ${x + 7} ${y + 3}`, INK, 5)]);
    if (mood === "pusing") return mark([line(`M${x - 5} ${y - 5}l10 10M${x + 5} ${y - 5}l-10 10`, INK, 5)]);
    // Surprised: wide white eyes with tiny pupils.
    if (mood === "kaget") return mark([fill(dot(x, y, 9), "#fff"), fill(dot(x, y, 2.6), INK, false)]);
    // Focused: narrowed eyes under a flat brow.
    if (mood === "fokus") return mark([fill(`M${x - 7} ${y - 1}h14v7h-14Z`, INK, false), line(`M${x - 9} ${y - 8}L${x + 9} ${y - 3}`, INK, 4)]);
    // Blink: a short flat lid.
    if (mood === "kedip") return mark([line(`M${x - 6} ${y + 1}h12`, INK, 5)]);
    // Normal: pupils drift toward where the character is looking.
    return mark([fill(dot(x + look[0] * 2.5, y + look[1] * 2.5, 6), INK, false), fill(dot(x + 2 + look[0] * 2.5, y - 2 + look[1] * 2.5, 2), "#fff", false)]);
  });
}


// Twelve characters. Every one has its own silhouette so players can be told apart without colour.
const DRAW = {
  kucing: (color, e, m, look) => [
    fill("M14 48L12 6L44 24Z", color), fill("M86 48L88 6L56 24Z", color),
    fill(dot(50, 58, 38), color), ...eyes(e, m, look),
    fill("M44 66h12l-6 7Z", "#fb7185", false),
    line("M50 73q-5 8-12 3M50 73q5 8 12 3", INK, 3),
    line("M6 62l18 4M7 75l17-3M94 62l-18 4M93 75l-17-3", INK, 3),
  ],
  ayam: (color, e, m, look) => [
    fill("M30 30C22 8 42 4 45 18C46 0 68 2 63 19C76 8 86 22 72 32Z", "#ef4444"),
    fill(dot(50, 58, 38), color), ...eyes(e, m, look),
    fill("M50 74c-9 8-6 20 0 20s9-12 0-20Z", "#ef4444"),
    fill("M36 62L50 58L64 62L50 78Z", "#fde047"),
  ],
  kodok: (color, e, m, look) => [
    fill(dot(30, 28, 18), color), fill(dot(70, 28, 18), color),
    fill("M50 24C78 24 94 42 94 62C94 82 74 94 50 94S6 82 6 62C6 42 22 24 50 24Z", color),
    fill(dot(30, 28, 11), "#fff", false), fill(dot(70, 28, 11), "#fff", false),
    ...eyes(e, m, look),
    line("M24 64Q50 88 76 64", INK, 5),
    fill(dot(18, 62, 6), "#fb7185", false), fill(dot(82, 62, 6), "#fb7185", false),
  ],
  bebek: (color, e, m, look) => [
    line("M50 20q-4-14 8-16M50 20q8-10 18-6", INK, 4),
    fill(dot(50, 56, 38), color), ...eyes(e, m, look),
    fill("M24 68C30 58 70 58 76 68C78 84 62 90 50 90S22 84 24 68Z", "#fb923c"),
    line("M27 72q23 8 46 0", INK, 3),
  ],
  kelinci: (color, e, m, look) => [
    fill("M30 50C18 24 24 2 36 4C48 8 44 34 42 50Z", color), fill("M70 50C82 24 76 2 64 4C52 8 56 34 58 50Z", color),
    fill("M33 44C28 26 31 12 35 12C40 14 40 30 39 44Z", "#fbcfe8", false), fill("M67 44C72 26 69 12 65 12C60 14 60 30 61 44Z", "#fbcfe8", false),
    fill(dot(50, 62, 34), color), ...eyes(e, m, look),
    fill("M45 68h10l-5 6Z", "#fb7185", false), line("M50 74v6M42 82q8 4 16 0", INK, 3),
  ],
  panda: (color, e, m, look) => [
    fill(dot(20, 26, 14), "#111827"), fill(dot(80, 26, 14), "#111827"),
    fill(dot(50, 58, 38), color),
    fill("M22 52C22 40 38 40 40 54C40 66 24 68 22 52Z", "#111827", false), fill("M78 52C78 40 62 40 60 54C60 66 76 68 78 52Z", "#111827", false),
    ...eyes([[32, 54], [68, 54]], m, look).map((x) => ({ ...x, stroke: x.stroke === INK ? "#fff" : x.stroke, fill: x.fill === INK ? "#fff" : x.fill })),
    fill(dot(50, 70, 7), "#111827", false), line("M50 76v5M43 83q7 4 14 0", INK, 3),
  ],
  babi: (color, e, m, look) => [
    fill("M18 38L12 12L40 26Z", color), fill("M82 38L88 12L60 26Z", color),
    fill(dot(50, 56, 38), color), ...eyes(e, m, look),
    fill("M32 64C32 56 68 56 68 64C68 78 32 78 32 64Z", "#fda4af"),
    fill(dot(43, 66, 3.5), INK, false), fill(dot(57, 66, 3.5), INK, false),
  ],
  rubah: (color, e, m, look) => [
    fill("M10 50L14 4L46 26Z", color), fill("M90 50L86 4L54 26Z", color),
    fill("M16 40L19 14L34 26Z", INK, false), fill("M84 40L81 14L66 26Z", INK, false),
    fill("M50 22C78 22 92 44 90 58C80 80 62 92 50 92C38 92 20 80 10 58C8 44 22 22 50 22Z", color),
    fill("M10 58C22 66 36 66 50 74C64 66 78 66 90 58C80 80 62 92 50 92C38 92 20 80 10 58Z", "#fff", false),
    ...eyes(e, m, look), fill(dot(50, 74, 5), INK, false),
  ],
  pinguin: (color, e, m, look) => [
    fill("M50 14C78 14 90 36 90 58C90 80 72 94 50 94C28 94 10 80 10 58C10 36 22 14 50 14Z", color),
    fill("M50 38C70 34 82 48 80 64C78 82 64 90 50 90C36 90 22 82 20 64C18 48 30 34 50 38Z", "#f8fafc", false),
    ...eyes([[36, 50], [64, 50]], m, look).map((x) => ({ ...x, stroke: x.stroke === INK ? INK : x.stroke })),
    fill("M40 62L60 62L50 76Z", "#f59e0b"),
  ],
  singa: (color, e, m, look) => [
    fill(dot(50, 54, 46), "#a16207"), fill(dot(50, 58, 33), color),
    fill(dot(24, 30, 8), color), fill(dot(76, 30, 8), color),
    ...eyes(e, m, look), fill("M44 64h12l-6 7Z", "#78350f", false), line("M50 71q-6 9-13 4M50 71q6 9 13 4", INK, 3),
  ],
  tikus: (color, e, m, look) => [
    fill(dot(20, 24, 17), color), fill(dot(80, 24, 17), color),
    fill(dot(20, 24, 9), "#fbcfe8", false), fill(dot(80, 24, 9), "#fbcfe8", false),
    fill("M50 26C76 26 86 50 80 66C74 84 62 92 50 92C38 92 26 84 20 66C14 50 24 26 50 26Z", color),
    ...eyes(e, m, look), fill(dot(50, 74, 5), "#fb7185", false),
    line("M6 66l22 4M8 78l20-4M94 66l-22 4M92 78l-20-4", INK, 3),
  ],
  koala: (color, e, m, look) => [
    fill(dot(16, 36, 20), color), fill(dot(84, 36, 20), color),
    fill(dot(16, 36, 11), "#e2e8f0", false), fill(dot(84, 36, 11), "#e2e8f0", false),
    fill(dot(50, 58, 36), color), ...eyes(e, m, look),
    fill("M40 56C40 50 60 50 60 56C62 72 38 72 40 56Z", "#1f2937"),
  ],
};

export const ROSTER = [
  { id: "kucing", name: "Kucing", color: "#38bdf8", eyes: [[36, 54], [64, 54]] },
  { id: "ayam", name: "Ayam", color: "#ff7a1a", eyes: [[36, 52], [64, 52]] },
  { id: "kodok", name: "Kodok", color: "#4ade80", eyes: [[30, 28], [70, 28]] },
  { id: "bebek", name: "Bebek", color: "#fde047", eyes: [[36, 50], [64, 50]] },
  { id: "kelinci", name: "Kelinci", color: "#f9a8d4", eyes: [[38, 60], [62, 60]] },
  { id: "panda", name: "Panda", color: "#e5e7eb", eyes: [[32, 54], [68, 54]] },
  { id: "babi", name: "Babi", color: "#fb7185", eyes: [[36, 50], [64, 50]] },
  { id: "rubah", name: "Rubah", color: "#f87171", eyes: [[34, 54], [66, 54]] },
  { id: "pinguin", name: "Pinguin", color: "#64748b", eyes: [[36, 50], [64, 50]] },
  { id: "singa", name: "Singa", color: "#fbbf24", eyes: [[38, 54], [62, 54]] },
  { id: "tikus", name: "Tikus", color: "#a8a29e", eyes: [[36, 56], [64, 56]] },
  { id: "koala", name: "Koala", color: "#94a3b8", eyes: [[38, 54], [62, 54]] },
];

// Who sits in each seat. Seat 0 is the player holding the phone and can be changed; the
// array is edited in place so every component and canvas reads the current lineup.
export const CAST = ROSTER.slice(0, 4);
export function setLineup(id) {
  const first = ROSTER.find((c) => c.id === id) || ROSTER[0];
  const rest = ROSTER.slice(0, 4).filter((c) => c.id !== first.id).slice(0, 3);
  CAST.splice(0, CAST.length, first, ...rest);
}

// Any roster character by roster index, for pickers.
export const facePaths = (rosterIndex, mood = "biasa") => {
  const c = ROSTER[rosterIndex];
  return DRAW[c.id](c.color, c.eyes, mood);
};

export function face(who, mood = "biasa", look) {
  const c = CAST[who];
  return DRAW[c.id](c.color, c.eyes, mood, look);
}
