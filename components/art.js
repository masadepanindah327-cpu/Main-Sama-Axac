import { face } from "../lib/cast";

function Face({ who, x, y, size, mood }) {
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 100})`} strokeLinecap="round" strokeLinejoin="round">
      {face(who, mood).map((p, i) => <path key={i} d={p.d} fill={p.fill || "none"} stroke={p.stroke || "none"} strokeWidth={p.width} />)}
    </g>
  );
}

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
      <g className="push-l"><circle cx="88" cy="100" r="30" fill="#38bdf8" stroke="#0b1730" strokeWidth="3" /><path d="M61 112h54" stroke="#7f1d1d" strokeWidth="10" /><Face who={0} x={88} y={82} size={66} /></g>
      <g className="push-r"><circle cx="154" cy="100" r="30" fill="#ff7a1a" stroke="#0b1730" strokeWidth="3" /><path d="M127 112h54" stroke="#7f1d1d" strokeWidth="10" /><Face who={1} x={154} y={82} size={66} /></g>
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
      <path d={TRACK} fill="none" stroke="#38bdf8" strokeWidth="11" strokeLinecap="round" pathLength="100" strokeDasharray="7 93" className="car" />
      <path d={TRACK} fill="none" stroke="#ff7a1a" strokeWidth="11" strokeLinecap="round" pathLength="100" strokeDasharray="7 93" className="car rival" />
      <g className="float"><Face who={2} x={74} y={84} size={42} /><Face who={3} x={140} y={84} size={42} /></g>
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
function Big({ text, color = "#fff", x = 120, y = 118, size = 80 }) {
  return <text x={x} y={y} fill={color} fontSize={size} textAnchor="middle" fontFamily="Russo One, sans-serif">{text}</text>;
}
const scene = (children) => function SceneArt() { return <svg viewBox="0 0 240 180" aria-hidden="true">{children}</svg>; };
const arrow = (x) => <path key={x} transform={`translate(${x} 68)`} d="M20 0L40 24H28V44H12V24H0Z" fill="#fff" />;

function boardArt(rows, { square = false, shift = 0, heads = false } = {}) {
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
          if (heads && (ch === "a" || ch === "b")) return <Face key={`${r}-${c}`} who={ch === "a" ? 0 : 1} x={x} y={y} size={size * 1.02} />;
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
  gomoku: boardArt(["oooooa", "ooooao", "ooband", "obaboo", "oabooo", "aooboo"].map((r) => r.replace(/[nd]/g, "o")), { heads: true }),
  terbalik: boardArt(["aob", "oao", "boo"], { heads: true }),
  lima: boardArt(["ooooo", "obbbo", "aaaao", "ooboo", "ooooo"], { square: true }),
  hex: boardArt(["ooboo", "oboao", "aaaao", "oboob"], { heads: true, shift: 0.5 }),
  kotak: boardArt(["y y y y", " a o b ", "y y y y", " o a o ", "y y y y"]),
  korek: boardArt(["   y", "  y y", " y y y", "y y y y"], { square: true }),
  cokelat: boardArt(["byyyy", "yyyyy", "yyyoo", "yyyoo"], { square: true }),
  domino: boardArt(["aaobo", "oooba", "boaao", "boooo"], { square: true }),
  dam: boardArt(["obobob", "bobobo", "oooooo", "oooooo", "oaoaoa", "aoaoao"], { heads: true, square: true }),
  infeksi: boardArt(["aaooo", "aabbo", "obbbo", "ooobb", "ooobb"], { heads: true, square: true }),
  terobos: boardArt(["bbobb", "oooao", "obooo", "ooooo", "aaoaa"], { heads: true }),
  tigabatu: boardArt(["b o o", "     ", "o b o", "     ", "a a a"], { heads: true }),
  congklak: boardArt([" yyyyyyy ", "a       b", " yyyyyyy "]),
});

Object.assign(art, {
  lampu: scene(<><circle cx="120" cy="90" r="62" fill="#22c55e" stroke="#fff" strokeWidth="8" className="float" /><circle cx="100" cy="70" r="14" fill="#fff" fillOpacity=".5" /></>),
  kembar: scene(<><Face who={2} x={74} y={90} size={92} /><Face who={2} x={166} y={90} size={92} /></>),
  hitung: scene(<Big text="3+4=7" size={56} y={108} />),
  warna: scene(<><Big text="biru" color="#f87171" y={84} size={58} /><Big text="merah" color="#60a5fa" y={144} size={46} /></>),
  sepuluh: scene(<><Big text="6" x={68} /><Big text="+" x={120} y={112} size={50} /><Big text="4" x={172} /></>),
  genap: scene(<Big text="48" y={122} size={96} />),
  bebek: scene(<><g className="float"><Face who={3} x={60} y={104} size={74} /><Face who={3} x={120} y={70} size={74} /><Face who={3} x={180} y={104} size={74} /></g></>),
  panah: scene(<g className="float">{[40, 100, 160].map(arrow)}</g>),
  urut: scene(<><Big text="2" x={60} y={142} size={46} /><Big text="5" x={118} y={112} size={62} /><Big text="9" x={182} y={82} size={78} /></>),
  vokal: scene(<Big text="A" y={132} size={120} />),
  besar: scene(<><Big text="72" x={74} y={116} size={70} /><Big text="18" x={176} y={108} size={44} color="#fde047" /></>),
  ulartangga: scene(<><path d="M62 160L112 22M96 164L146 26M71 135h34M83 103h34M94 72h34M105 44h32" stroke="#fcd34d" strokeWidth="7" strokeLinecap="round" /><path d="M188 30C140 56 216 96 172 120C146 136 172 156 196 152" fill="none" stroke="#fb7185" strokeWidth="13" strokeLinecap="round" /><Face who={0} x={52} y={140} size={48} /></>),
  serakah: scene(<g className="float">{[[52, 46, [[0, 0], [40, 40], [20, 20]]], [122, 66, [[0, 0], [40, 0], [0, 40], [40, 40], [20, 20]]]].map(([x, y, pips]) => <g key={x} transform={`translate(${x} ${y})`}><rect width="68" height="68" rx="14" fill="#fff" />{pips.map(([a, b]) => <circle key={`${a}${b}`} cx={a + 14} cy={b + 14} r="6" fill="#0b1730" />)}</g>)}</g>),
  memori: scene(<>{[0, 1, 2].map((i) => <rect key={i} x={28 + i * 66} y="44" width="54" height="86" rx="10" fill="#fff" fillOpacity={i === 1 ? ".3" : "1"} />)}<Face who={1} x={55} y={87} size={46} /><Face who={1} x={187} y={87} size={46} /></>),
  rebut: boardArt(["xxxoo", "xaxoo", "xxxxx", "ooxbx", "ooxxx"].map((r) => r.replace(/x/g, "o")), { heads: true, square: true }),
  tabrak: boardArt(["ababa", "babab", "aboab", "babab"], { heads: true, square: true }),
  kurung: boardArt(["oobo ", "o  oo", "oo o ", " oaoo"], { heads: true, square: true }),
  jepit: boardArt(["ooooo", "abbao", "ooooo", "aaaaa", "ooooo"], { heads: true }),
  konane: boardArt(["ababab", "bababa", "abooab", "bababa"], { heads: true }),
  silang: scene(<g stroke="#fff" strokeWidth="11" strokeLinecap="round" className="float">{[0, 1, 2].map((i) => <path key={i} d={`M${46 + i * 56} ${40 + i * 30}l36 36m0 -36l-36 36`} />)}</g>),
});

Object.assign(art, {
  ketuk: scene(<g className="float"><circle cx="120" cy="96" r="52" fill="#fff" fillOpacity=".25" /><circle cx="120" cy="96" r="34" fill="#fff" /><path d="M120 22v18M72 40l12 12M168 40l-12 12" stroke="#fff" strokeWidth="7" strokeLinecap="round" /></g>),
  tarik: scene(<><path d="M40 96H200" stroke="#f4cf8b" strokeWidth="9" strokeLinecap="round" /><circle cx="120" cy="96" r="10" fill="#ef4444" /><Face who={0} x={44} y={96} size={60} /><Face who={1} x={196} y={96} size={60} /></>),
  balon: scene(<g className="float"><path d="M120 24C84 24 70 56 80 84C88 106 108 116 120 122C132 116 152 106 160 84C170 56 156 24 120 24Z" fill="#ef4444" stroke="#fff" strokeWidth="5" /><path d="M120 122q-10 16 0 40" stroke="#fff" strokeWidth="4" fill="none" /></g>),
  garis: scene(<><rect x="30" y="80" width="180" height="22" rx="11" fill="#fff" fillOpacity=".25" /><rect x="116" y="68" width="8" height="46" rx="4" fill="#fde047" /><circle cx="86" cy="91" r="14" fill="#fff" className="float" /></>),
  kilat: scene(<><circle cx="120" cy="90" r="58" fill="#22c55e" stroke="#fff" strokeWidth="8" /><path d="M128 44L96 98h22l-8 38 34-56h-24Z" fill="#fff" className="float" /></>),
});

Object.assign(art, {
  kecil: scene(<><Big text="18" x={74} y={116} size={44} color="#fde047" /><Big text="72" x={176} y={116} size={70} /></>),
  tigasama: scene(<g className="float"><Face who={1} x={54} y={92} size={64} /><Face who={1} x={120} y={92} size={64} /><Face who={1} x={186} y={92} size={64} /></g>),
  kurang: scene(<Big text="9-4=5" size={56} y={108} />),
  kali: scene(<Big text="3×4=12" size={52} y={108} />),
  ganjil: scene(<Big text="37" y={122} size={96} />),
  lima5: scene(<Big text="45" y={122} size={96} />),
  hurufsama: scene(<><Big text="K" x={70} y={120} size={90} /><Big text="K" x={170} y={120} size={90} color="#fde047" /></>),
  kodok: scene(<><Face who={0} x={56} y={56} size={46} /><Face who={1} x={120} y={56} size={46} /><Face who={3} x={184} y={56} size={46} /><Face who={3} x={56} y={124} size={46} /><g className="float"><Face who={2} x={120} y={124} size={54} /></g><Face who={0} x={184} y={124} size={46} /></>),
  konsonan: scene(<Big text="K" y={132} size={120} />),
  panahatas: scene(<g className="float"><path d="M120 24L164 84H138V140H102V84H76Z" fill="#fff" /></g>),
  tengah: scene(<><Big text="12" x={50} y={130} size={40} /><Big text="87" x={120} y={104} size={74} color="#fde047" /><Big text="31" x={192} y={130} size={40} /></>),
  angkakembar: scene(<><Big text="7" x={74} y={128} size={100} /><Big text="7" x={168} y={128} size={100} color="#fde047" /></>),
  tumpuk: boardArt(["yyy  ", "yyyy ", "yyyyy"], { square: true }),
  enam: boardArt(["ooooao", "oobaoo", "ooabao", "oobbao", "ooaooo", "ooooob"], { heads: true, square: true }),
  terbalik5: boardArt(["aobob", "obaoo", "oaoao", "ooboo", "booao"], { heads: true, square: true }),
  gomoku7: boardArt(["ooooooo", "ooaoooo", "oobaooo", "ooobaoo", "oooobao", "ooooooo"], { heads: true }),
});

function WheelArt() {
  return (
    <svg viewBox="0 0 210 180" aria-hidden="true">
      <path d="M20 150C70 150 60 60 105 60S150 20 195 30" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="30" strokeLinecap="round" />
      <path d="M20 150C70 150 60 60 105 60S150 20 195 30" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.5" strokeDasharray="6 8" />
      <g className="float">
        <circle cx="105" cy="92" r="46" fill="none" stroke="#0b1730" strokeWidth="14" />
        <circle cx="105" cy="92" r="46" fill="none" stroke="#fff" strokeWidth="9" />
        <path d="M105 92V138M105 92L66 78M105 92L144 78" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
        <circle cx="105" cy="92" r="12" fill="#ff7a1a" stroke="#0b1730" strokeWidth="4" />
      </g>
      <Face who={0} x={30} y={30} size={40} />
    </svg>
  );
}
art.setir = WheelArt;

const chaseArt = (inner) => function ChaseArt() {
  return <svg viewBox="0 0 210 180" aria-hidden="true">{inner}<g className="float"><Face who={0} x={50} y={96} size={46} /><Face who={1} x={138} y={60} size={46} /></g></svg>;
};
art.koin = chaseArt(<g fill="#fbbf24" stroke="#92400e" strokeWidth="3"><ellipse cx="150" cy="130" rx="14" ry="18" /><ellipse cx="82" cy="40" rx="12" ry="16" /><ellipse cx="30" cy="150" rx="10" ry="14" /></g>);
art.kejar = chaseArt(<g fill="none" stroke="#ef4444" strokeWidth="6"><circle cx="73" cy="119" r="38" strokeDasharray="10 8" /></g>);
art.hindar = chaseArt(<g fill="#ef4444" stroke="#7f1d1d" strokeWidth="3"><circle cx="30" cy="40" r="13" /><circle cx="170" cy="140" r="13" /><circle cx="115" cy="150" r="13" /></g>);

art.ular = chaseArt(<g fill="none" stroke="#4ade80" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round"><path d="M30 150H110V100H60V60H150" /><circle cx="170" cy="150" r="9" fill="#ef4444" stroke="#7f1d1d" strokeWidth="3" /></g>);
art.tetris = chaseArt(<g stroke="#0b1730" strokeWidth="3"><rect x="30" y="120" width="26" height="26" fill="#22d3ee" /><rect x="56" y="120" width="26" height="26" fill="#22d3ee" /><rect x="82" y="120" width="26" height="26" fill="#facc15" /><rect x="108" y="94" width="26" height="26" fill="#c084fc" /><rect x="108" y="120" width="26" height="26" fill="#c084fc" /><rect x="134" y="120" width="26" height="26" fill="#f87171" /></g>);
art.g2048 = chaseArt(<g stroke="#0b1730" strokeWidth="3"><rect x="120" y="100" width="44" height="44" rx="8" fill="#fdba74" /><rect x="168" y="100" width="30" height="44" rx="8" fill="#a3e635" /><text x="142" y="131" fontSize="22" fontWeight="700" textAnchor="middle" fill="#78350f" stroke="none">8</text></g>);

Object.assign(art, {
  kuadrat: scene(<Big text="7²" x={120} y={118} size={72} />),
  setengah: scene(<Big text="½" x={120} y={118} size={100} />),
  kelipatan3: scene(<Big text="×3" x={120} y={118} size={84} />),
  cermin: scene(<Big text="121" x={120} y={118} size={64} />),
  lebih50: scene(<Big text="&gt;50" x={120} y={118} size={84} />),
  dobel: scene(<Big text="×2" x={120} y={118} size={96} />),
  jumlahkembar: scene(<Big text="=" x={120} y={118} size={110} />),
  abjad: scene(<Big text="ABC" x={120} y={118} size={64} />),
  selisih1: scene(<Big text="±1" x={120} y={118} size={96} />),
  prima: scene(<Big text="P" x={120} y={118} size={100} />),
  titik: scene(<><Big text="5" x={64} y={124} size={90} /><g fill="#fde047" stroke="#0b1730" strokeWidth="3">{[[150, 60], [186, 80], [160, 104], [190, 124], [150, 140]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="13" />)}</g></>),
  bentuk: scene(<g stroke="#0b1730" strokeWidth="4" strokeLinejoin="round" className="float"><path d="M66 40l-34 66h68Z" fill="#f87171" /><path d="M170 40l-34 66h68Z" fill="#60a5fa" /></g>),
  banyak: scene(<g stroke="#0b1730" strokeWidth="3">{[[50, 60], [82, 50], [62, 92], [96, 100], [40, 122]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="13" fill="#fb923c" />)}{[[158, 80], [190, 100], [166, 126]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="13" fill="#60a5fa" />)}</g>),
});
