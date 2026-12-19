/**
 * La constellation d'Orion, emblème du laboratoire.
 * Coordonnées simplifiées : Bételgeuse en haut à gauche, Rigel en bas à droite, la ceinture au centre.
 */
const STARS = [
  { id: "betelgeuse", x: 62, y: 58, r: 5.5 },
  { id: "bellatrix", x: 168, y: 72, r: 4 },
  { id: "meissa", x: 112, y: 22, r: 2.6 },
  { id: "alnitak", x: 98, y: 168, r: 3.4 },
  { id: "alnilam", x: 118, y: 160, r: 3.6 },
  { id: "mintaka", x: 138, y: 152, r: 3.2 },
  { id: "saiph", x: 72, y: 262, r: 3.6 },
  { id: "rigel", x: 186, y: 252, r: 5.2 },
];

const LINES: [string, string][] = [
  ["meissa", "betelgeuse"],
  ["meissa", "bellatrix"],
  ["betelgeuse", "alnitak"],
  ["bellatrix", "mintaka"],
  ["alnitak", "alnilam"],
  ["alnilam", "mintaka"],
  ["alnitak", "saiph"],
  ["mintaka", "rigel"],
];

const byId = Object.fromEntries(STARS.map((s) => [s.id, s]));

export function OrionMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <g fill="currentColor">
        <circle cx="9" cy="7" r="2" />
        <circle cx="23" cy="8.5" r="1.5" />
        <circle cx="13" cy="16.5" r="1.2" />
        <circle cx="16" cy="15.6" r="1.25" />
        <circle cx="19" cy="14.8" r="1.2" />
        <circle cx="10" cy="26" r="1.5" />
        <circle cx="24.5" cy="25" r="2" />
      </g>
      <g stroke="currentColor" strokeWidth="0.6" opacity="0.45" fill="none">
        <path d="M9 7 13 16.5 10 26M23 8.5 19 14.8 24.5 25M13 16.5 19 14.8" />
      </g>
    </svg>
  );
}

/** Grande constellation animée une seule fois pour la page de connexion. */
export function OrionConstellation({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 290" className={className} role="img" aria-label="Constellation d'Orion">
      <g stroke="#7FD1BE" strokeWidth="0.8" strokeLinecap="round" opacity="0.55">
        {LINES.map(([a, b], i) => (
          <line
            key={`${a}-${b}`}
            x1={byId[a].x}
            y1={byId[a].y}
            x2={byId[b].x}
            y2={byId[b].y}
            className="orion-line"
            style={{ animationDelay: `${300 + i * 140}ms` }}
          />
        ))}
      </g>
      {STARS.map((s, i) => (
        <g key={s.id} className="orion-star" style={{ animationDelay: `${i * 90}ms` }}>
          <circle cx={s.x} cy={s.y} r={s.r * 2.6} fill="#F5F6F4" opacity="0.08" />
          <circle cx={s.x} cy={s.y} r={s.r} fill={s.id === "betelgeuse" ? "#F2C27B" : s.id === "rigel" ? "#CFE4FF" : "#F5F6F4"} />
        </g>
      ))}
      <style>{`
        .orion-line { stroke-dasharray: 160; stroke-dashoffset: 160; animation: orion-draw 900ms ease-out forwards; }
        .orion-star { opacity: 0; animation: orion-in 500ms ease-out forwards; }
        @keyframes orion-draw { to { stroke-dashoffset: 0; } }
        @keyframes orion-in { to { opacity: 1; } }
        @media (prefers-reduced-motion: reduce) {
          .orion-line { stroke-dashoffset: 0; animation: none; }
          .orion-star { opacity: 1; animation: none; }
        }
      `}</style>
    </svg>
  );
}
