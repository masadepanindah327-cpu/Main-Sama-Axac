// Drawn characters and game objects.
import { CAST, INK, face } from "../lib/cast";

export function Head({ who, mood = "biasa", className = "" }) {
  return (
    <svg className={`head ${className}`} viewBox="0 0 100 100" aria-hidden="true">
      {face(who, mood).map((p, i) => (
        <path key={i} className={p.eye ? "eye" : undefined} d={p.d} fill={p.fill || "none"} stroke={p.stroke || "none"} strokeWidth={p.width}
          strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

export function Mark({ who }) {
  return (
    <svg className="mark" viewBox="0 0 100 100" aria-hidden="true" fill="none" strokeLinecap="round" stroke={CAST[who].color} strokeWidth="16">
      {who === 0
        ? <><path className="draw" d="M22 22Q52 48 78 78" pathLength="100" /><path className="draw late" d="M78 22Q48 50 22 78" pathLength="100" /></>
        : <path className="draw" d="M50 18C72 17 83 33 82 51C81 71 67 83 49 82C29 81 17 67 18 48C19 30 33 17 56 19" pathLength="100" />}
    </svg>
  );
}

export function Crown() {
  return (
    <svg className="crown" viewBox="0 0 60 40" aria-hidden="true">
      <path d="M6 34L3 8L18 19L30 3L42 19L57 8L54 34Z" fill="#fde047" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

export function Match() {
  return (
    <svg className="stick" viewBox="0 0 24 100" aria-hidden="true">
      <rect x="8" y="22" width="9" height="76" rx="2" fill="#f4cf8b" stroke="#7c4a12" strokeWidth="2" />
      <path d="M11 30v62" stroke="#c99a55" strokeWidth="1.5" />
      <ellipse cx="12.5" cy="16" rx="9" ry="14" fill="#dc2626" stroke="#5f0f0f" strokeWidth="2" />
      <ellipse cx="9.5" cy="10" rx="2.5" ry="4" fill="#fff" fillOpacity=".55" />
    </svg>
  );
}

export function Chocolate({ poison }) {
  return (
    <svg className="choco" viewBox="0 0 100 100" aria-hidden="true">
      <rect x="3" y="3" width="94" height="94" rx="12" fill={poison ? "#166534" : "#7b3f17"} />
      <path d="M3 15Q3 3 15 3H85Q97 3 97 15L82 18H18V82L3 85Z" fill="#fff" fillOpacity=".18" />
      <rect x="18" y="18" width="64" height="64" rx="6" fill={poison ? "#15803d" : "#955022"} />
      {poison
        ? <><path d="M41 26h18v12l9 10v24q0 6-6 6H38q-6 0-6-6V48l9-10Z" fill="#d9f99d" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <path d="M43 54l14 14M57 54L43 68" stroke={INK} strokeWidth="5" strokeLinecap="round" /></>
        : <path d="M30 34q20-9 40 0" stroke="#fff" strokeOpacity=".25" strokeWidth="6" fill="none" strokeLinecap="round" />}
    </svg>
  );
}

// Up to 14 seeds are drawn; the number beside them stays exact.
export function Seeds({ count }) {
  return (
    <svg className="seeds" viewBox="0 0 92 30" aria-hidden="true">
      {Array.from({ length: Math.min(count, 14) }, (_, i) => {
        const x = 8 + Math.floor(i / 2) * 12.5 + (i % 2) * 3, y = 9 + (i % 2) * 12;
        return <ellipse key={i} cx={x} cy={y} rx="6.5" ry="5" transform={`rotate(${(i * 47) % 180} ${x} ${y})`} fill="#f8ecd2" stroke="#8a6a3c" strokeWidth="1.5" />;
      })}
    </svg>
  );
}

// Eight memory pictures: the four characters and four shapes.
const SHAPES = [
  ["M50 8L62 37L94 40L70 61L77 92L50 76L23 92L30 61L6 40L38 37Z", "#fde047"],
  ["M50 90C10 62 4 42 12 28C22 10 44 14 50 30C56 14 78 10 88 28C96 42 90 62 50 90Z", "#f43f5e"],
  ["M14 86C8 34 40 8 90 12C92 58 66 88 30 82L16 92Z", "#22c55e"],
  ["M62 8C30 14 16 36 18 56C22 84 56 98 84 76C54 76 40 62 40 42C40 26 48 15 62 8Z", "#a5b4fc"],
];
export function Symbol({ n }) {
  if (n < 4) return <Head who={n} />;
  const [d, color] = SHAPES[n - 4];
  return (
    <svg className="head" viewBox="0 0 100 100" aria-hidden="true">
      <path d={d} fill={color} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}
