/**
 * Profile badges. Original art, drawn on a 24×24 grid. No hooks, so this
 * renders in server components (public profile) and client ones (leaderboard).
 *
 * Gradient ids are fixed per badge; repeating the same <defs> on a page is
 * harmless because every copy is identical.
 */

const Grad = ({ id, from, to }) => (
  <defs>
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={from} />
      <stop offset="1" stopColor={to} />
    </linearGradient>
  </defs>
);

function MaintainerArt() {
  // The Pomopal tomato: whoever keeps the lights on.
  return (
    <>
      <Grad id="pp-badge-maintainer" from="#ff6b5b" to="#d92d22" />
      <circle cx="12" cy="13.5" r="8" fill="url(#pp-badge-maintainer)" />
      <ellipse cx="9" cy="11" rx="2" ry="1.3" fill="#fff" opacity=".35" />
      <path
        d="M12 7.2c-.9-1.7-2.7-2.4-4.3-2 .9.9 2 1.5 3 1.9-1.3.3-2.5 1-3.1 2.1 1.7.1 3.2-.4 4.4-1.3 1.2.9 2.7 1.4 4.4 1.3-.6-1.1-1.8-1.8-3.1-2.1 1-.4 2.1-1 3-1.9-1.6-.4-3.4.3-4.3 2z"
        fill="#2fae5b"
      />
      <path d="M12 7.2V3.6" stroke="#2fae5b" strokeWidth="1.6" strokeLinecap="round" />
    </>
  );
}

function MaxArt() {
  return (
    <>
      <Grad id="pp-badge-max" from="#ffe27a" to="#f0a400" />
      <path
        d="M3.2 8.4 7.6 12 12 5.2 16.4 12l4.4-3.6-1.9 9.1H5.1z"
        fill="url(#pp-badge-max)"
        stroke="#c98500"
        strokeWidth=".8"
        strokeLinejoin="round"
      />
      <rect x="5" y="18.6" width="14" height="2.3" rx="1.1" fill="#e19500" />
      <circle cx="12" cy="13.6" r="1.4" fill="#fff6d1" />
    </>
  );
}

function GeekedArt() {
  return (
    <>
      <Grad id="pp-badge-geeked" from="#c58bff" to="#7c3aed" />
      <path
        d="M13.6 2.2 4.8 13.4h6.1l-1.4 8.4 9.7-12.2h-6.3z"
        fill="url(#pp-badge-geeked)"
        stroke="#5b21b6"
        strokeWidth=".7"
        strokeLinejoin="round"
      />
    </>
  );
}

function BugHunterArt() {
  const leg = { stroke: "#1f8a4c", strokeWidth: 1.6, strokeLinecap: "round" };
  return (
    <>
      <Grad id="pp-badge-bug" from="#5ee08f" to="#1f9d55" />
      <path d="M7.4 11.2 3.8 9.6M7 14.6H3.2M7.6 17.9l-3.4 2" {...leg} />
      <path d="m16.6 11.2 3.6-1.6M17 14.6h3.8m-4.4 3.3 3.4 2" {...leg} />
      <path d="M10.6 4.9 9.2 2.6m4.2 2.3 1.4-2.3" {...leg} />
      <circle cx="12" cy="7.3" r="2.8" fill="#1f8a4c" />
      <ellipse cx="12" cy="14.6" rx="5.2" ry="6.4" fill="url(#pp-badge-bug)" />
      <path d="M12 9.4v11.4" stroke="#17733f" strokeWidth="1.1" />
    </>
  );
}

function DayOneArt() {
  const ray = { stroke: "#f59e0b", strokeWidth: 1.7, strokeLinecap: "round" };
  return (
    <>
      <Grad id="pp-badge-dayone" from="#ffd36e" to="#ff8a3d" />
      <path d="M12 4.2v2.4M5.6 7.6l1.6 1.6M18.4 7.6l-1.6 1.6M2.8 14.6h2.3M21.2 14.6h-2.3" {...ray} />
      <path d="M6 16.2a6 6 0 0 1 12 0z" fill="url(#pp-badge-dayone)" />
      <path d="M3.4 18.6h17.2" stroke="#ea7a2b" strokeWidth="1.8" strokeLinecap="round" />
    </>
  );
}

export const BADGES = {
  maintainer: {
    name: "Maintainer",
    description: "Builds and runs Pomopal",
    Art: MaintainerArt,
  },
  max: {
    name: "Max",
    description: "Finished #1 on the weekly leaderboard",
    countLabel: (n) => `${n} weeks at #1`,
    Art: MaxArt,
  },
  geeked: {
    name: "Geeked",
    description: "Focused 8+ hours in a single day",
    countLabel: (n) => `${n} days`,
    Art: GeekedArt,
  },
  bug_hunter: {
    name: "Bug Hunter",
    description: "Found a bug that got fixed",
    Art: BugHunterArt,
  },
  day_one: {
    name: "Day One",
    description: "Here before 2026",
    Art: DayOneArt,
  },
};

export function badgeLabel(badge) {
  const def = BADGES[badge?.key];
  if (!def) return "";
  const extra = badge.count > 1 && def.countLabel ? ` · ${def.countLabel(badge.count)}` : "";
  return `${def.name}: ${def.description}${extra}`;
}

export function BadgeIcon({ badgeKey, size = 20, className = "" }) {
  const def = BADGES[badgeKey];
  if (!def) return null;
  const { Art } = def;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      aria-hidden
      focusable="false"
    >
      <Art />
    </svg>
  );
}

/**
 * A row of badges.
 * - size="md": profile strip with a hover/focus tooltip (name + description).
 * - size="sm": inline next to a name (leaderboard); native title tooltip,
 *   since lists often clip overflow.
 */
export default function Badges({ badges, size = "md", limit, className = "" }) {
  const known = (badges || []).filter((b) => BADGES[b?.key]);
  if (!known.length) return null;
  const shown = limit ? known.slice(0, limit) : known;

  if (size === "sm") {
    return (
      <span className={`inline-flex shrink-0 items-center gap-0.5 ${className}`}>
        {shown.map((b) => (
          <span key={b.key} title={badgeLabel(b)} aria-label={badgeLabel(b)} role="img">
            <BadgeIcon badgeKey={b.key} size={14} />
          </span>
        ))}
      </span>
    );
  }

  return (
    <ul
      className={`inline-flex items-center gap-1 rounded-lg bg-white/[0.06] px-1.5 py-1 ${className}`}
      aria-label="Badges"
    >
      {shown.map((b) => {
        const def = BADGES[b.key];
        return (
          <li key={b.key} className="group relative">
            <span
              tabIndex={0}
              role="img"
              aria-label={badgeLabel(b)}
              className="flex h-6 w-6 items-center justify-center rounded outline-none transition hover:scale-110 focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <BadgeIcon badgeKey={b.key} size={20} />
            </span>
            <span
              role="tooltip"
              className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-max max-w-[14rem] -translate-x-1/2 rounded-md bg-black/90 px-2.5 py-1.5 text-center text-xs text-white opacity-0 shadow-lg transition group-hover:opacity-100 group-focus-within:opacity-100"
            >
              <span className="block font-semibold">{def.name}</span>
              <span className="block text-white/70">
                {def.description}
                {b.count > 1 && def.countLabel ? ` · ${def.countLabel(b.count)}` : ""}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
