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
