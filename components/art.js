// All artwork is drawn here in SVG, so there are no stock assets.
function ChessArt() {
  return (
    <svg viewBox="0 0 240 180" aria-hidden="true">
      <g transform="translate(120 140) scale(1 .42) rotate(45)">
        {Array.from({ length: 16 }, (_, i) => (
          <rect key={i} x={-76 + (i % 4) * 38} y={-76 + Math.floor(i / 4) * 38} width="36" height="36" rx="3"
            fill="#fff" className={(i + Math.floor(i / 4)) % 2 ? "tile dim" : "tile"} style={{ animationDelay: `${i * 0.14}s` }} />
        ))}
      </g>
      <g className="float">
        <path d="M93 128c0-20 14-27 15-42-12 4-24 13-33 5-7-9 10-24 23-38l3-24 15 16c29 3 41 31 29 83z" fill="#fff" />
        <path d="M113 29c29 3 41 31 29 83l-12 16h15c12-52 0-80-29-83z" fill="#bfdbfe" />
        <circle cx="109" cy="60" r="4.5" fill="#1d4ed8" />
        <rect x="84" y="126" width="72" height="13" rx="4" fill="#fff" />
      </g>
    </svg>
  );
}

function SumoArt() {
  return (
    <svg viewBox="0 0 240 180" aria-hidden="true">
      <circle cx="120" cy="90" r="78" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="10" />
      <circle cx="120" cy="90" r="78" fill="none" stroke="#fff" strokeWidth="10" strokeDasharray="60 430" className="orbit" pathLength="490" />
      <g className="push-l">
        <circle cx="90" cy="90" r="34" fill="#fff" />
        <path d="M97 78l10 5M97 93h9" stroke="#7c2d12" strokeWidth="5" strokeLinecap="round" />
      </g>
      <g className="push-r">
        <circle cx="152" cy="90" r="30" fill="#2a0f05" />
        <path d="M144 80l-9 5M144 95h-9" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      </g>
      <path className="clash" d="M121 48v-14M121 132v14M108 52l-7-12M134 52l7-12M108 128l-7 12M134 128l7 12" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

const TRACK = "M45 40H165C215 40 215 140 165 140C135 140 140 100 110 100S85 140 55 140C15 140 5 40 45 40Z";

function RaceArt() {
  return (
    <svg viewBox="0 0 210 180" aria-hidden="true">
      <path d={TRACK} fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="24" />
      <path d={TRACK} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.5" strokeDasharray="6 8" />
      <path d={TRACK} fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" pathLength="100" strokeDasharray="7 93" className="car" />
      <path d={TRACK} fill="none" stroke="#052e2b" strokeWidth="10" strokeLinecap="round" pathLength="100" strokeDasharray="7 93" className="car rival" />
    </svg>
  );
}

export const art = { catur: ChessArt, sumo: SumoArt, balap: RaceArt };

function TicArt() {
  return (
    <svg viewBox="0 0 240 180" aria-hidden="true" fill="none" stroke="#fff" strokeLinecap="round">
      <path d="M95 25v130M145 25v130M50 67h140M50 113h140" strokeOpacity=".35" strokeWidth="6" />
      <g strokeWidth="9" className="float"><path d="M58 32l22 22M80 32L58 54M109 79l22 22M131 79l-22 22M160 126l22 22M182 126l-22 22" /><circle cx="171" cy="43" r="13" /><circle cx="69" cy="137" r="13" /></g>
    </svg>
  );
}

function FourArt() {
  return (
    <svg viewBox="0 0 240 180" aria-hidden="true">
      {Array.from({ length: 20 }, (_, i) => (
        <circle key={i} cx={60 + (i % 5) * 30} cy={45 + Math.floor(i / 5) * 30} r="12" fill="#fff" fillOpacity=".18" />
      ))}
      <g fill="#fde047" className="float">{[0, 1, 2, 3].map((n) => <circle key={n} cx={60 + n * 30} cy={135 - n * 30} r="12" />)}</g>
    </svg>
  );
}

function OthelloArt() {
  return (
    <svg viewBox="0 0 240 180" aria-hidden="true">
      {[[90, 60, "#fff"], [150, 60, "#04150c"], [90, 120, "#04150c"], [150, 120, "#fff"]].map(([x, y, c]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="27" fill={c} className="flip" />
      ))}
    </svg>
  );
}

Object.assign(art, { tictactoe: TicArt, empat: FourArt, othello: OthelloArt });

// Small board pictures for the grid games. a and b are the two players, o is an empty spot.
function boardArt(rows, { square = false, shift = 0 } = {}) {
  return function BoardArt() {
    const cols = Math.max(...rows.map((r) => r.length));
    const size = Math.min(150 / rows.length, 200 / (cols + shift * (rows.length - 1)));
    const width = size * (cols + shift * (rows.length - 1));
    const left = (240 - width) / 2, top = (180 - size * rows.length) / 2;
    return (
      <svg viewBox="0 0 240 180" aria-hidden="true">
        {rows.flatMap((row, r) => [...row].map((ch, c) => {
          if (ch === " ") return null;
          const x = left + (c + shift * r + 0.5) * size, y = top + (r + 0.5) * size;
          const fill = ch === "a" ? "#38bdf8" : ch === "b" ? "#ff7a1a" : ch === "y" ? "#fde047" : "#fff";
          const opacity = ch === "o" ? 0.18 : 1;
          return square
            ? <rect key={`${r}-${c}`} x={x - size * 0.43} y={y - size * 0.43} width={size * 0.86} height={size * 0.86} rx={size * 0.14} fill={fill} fillOpacity={opacity} />
            : <circle key={`${r}-${c}`} cx={x} cy={y} r={size * 0.4} fill={fill} fillOpacity={opacity} />;
        }))}
      </svg>
    );
  };
}

Object.assign(art, {
  gomoku: boardArt(["oooooa", "ooooao", "ooband", "obaboo", "oabooo", "aooboo"].map((r) => r.replace(/[nd]/g, "o"))),
  terbalik: boardArt(["aob", "oao", "boo"]),
  lima: boardArt(["ooooo", "obbbo", "aaaao", "ooboo", "ooooo"], { square: true }),
  hex: boardArt(["ooboo", "oboao", "aaaao", "oboob"], { shift: 0.5 }),
  kotak: boardArt(["y y y y", " a o b ", "y y y y", " o a o ", "y y y y"]),
  korek: boardArt(["   y", "  y y", " y y y", "y y y y"], { square: true }),
  cokelat: boardArt(["byyyy", "yyyyy", "yyyoo", "yyyoo"], { square: true }),
  domino: boardArt(["aaobo", "oooba", "boaao", "boooo"], { square: true }),
  dam: boardArt(["obobob", "bobobo", "oooooo", "oooooo", "oaoaoa", "aoaoao"], { square: true }),
  infeksi: boardArt(["aaooo", "aabbo", "obbbo", "ooobb", "ooobb"], { square: true }),
  terobos: boardArt(["bbobb", "oooao", "obooo", "ooooo", "aaoaa"]),
  tigabatu: boardArt(["b o o", "     ", "o b o", "     ", "a a a"]),
  congklak: boardArt([" yyyyyyy ", "a       b", " yyyyyyy "]),
});
