import { useId, type CSSProperties } from 'react';

export type RankId =
  | 'iron'
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'ruby'
  | 'emerald'
  | 'diamond'
  | 'champion'
  | 'symmetric';

const RANKS: Record<RankId, { name: string; color: string; metal: string; gem: string; dark: string }> = {
  iron: { name: 'Hierro', color: '#A8B0B8', metal: '#69737D', gem: '#DDE3E8', dark: '#29313A' },
  bronze: { name: 'Bronce', color: '#C77C45', metal: '#8D4F2C', gem: '#E4A36B', dark: '#472A20' },
  silver: { name: 'Plata', color: '#C9D3DC', metal: '#7D8B98', gem: '#F3F7FA', dark: '#35424C' },
  gold: { name: 'Oro', color: '#F4C84A', metal: '#A87618', gem: '#FFF0A1', dark: '#583C12' },
  ruby: { name: 'Rubí', color: '#FA456B', metal: '#923244', gem: '#FF5472', dark: '#4D1D2E' },
  emerald: { name: 'Esmeralda', color: '#43D69A', metal: '#33765E', gem: '#5DF0A9', dark: '#163D34' },
  diamond: { name: 'Diamante', color: '#87E7FF', metal: '#718FA5', gem: '#E7FCFF', dark: '#28516B' },
  champion: { name: 'Campeón', color: '#B27BFF', metal: '#7052A5', gem: '#D6A5FF', dark: '#352258' },
  symmetric: { name: 'Simétrico', color: '#FFF6D6', metal: '#B7A878', gem: '#FFFFFF', dark: '#5E5C5A' },
};

const RANK_IDS_BY_NAME = Object.fromEntries(
  Object.entries(RANKS).map(([id, rank]) => [rank.name, id as RankId]),
) as Record<string, RankId>;

export function rankIdFromName(name: string | null | undefined): RankId | null {
  if (!name) return null;
  return name in RANKS ? name as RankId : RANK_IDS_BY_NAME[name] ?? null;
}

export function rankBadgeColor(rank: RankId): string {
  return RANKS[rank].color;
}

function Emblem({ rank }: { rank: RankId }) {
  switch (rank) {
    case 'iron':
      return (
        <g>
          <path d="M32 7 52 15v20L32 57 12 35V15L32 7Z" fill="var(--metal)" stroke="var(--metal-light)" strokeWidth="2" />
          <path d="M32 11 48 18v15L32 51 16 33V18l16-7Z" fill="var(--dark)" stroke="var(--metal-light)" strokeWidth="1" />
          <path d="m32 19 5 10-5 12-5-12 5-10Z" fill="var(--metal-light)" />
          <path d="M23 31h18M27 37h10" stroke="var(--metal-light)" strokeWidth="2" strokeLinecap="round" />
          {[['17', '19'], ['47', '19'], ['17', '34'], ['47', '34']].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2" fill="var(--metal-light)" stroke="var(--dark)" strokeWidth="1" />
          ))}
        </g>
      );
    case 'bronze':
      return (
        <g>
          <path d="M32 7 53 15v18c0 12-8 20-21 26C19 53 11 45 11 33V15L32 7Z" fill="var(--metal)" stroke="var(--metal-light)" strokeWidth="2" />
          <path d="M32 12 48 18v15c0 9-6 15-16 20-10-5-16-11-16-20V18l16-6Z" fill="var(--dark)" stroke="var(--metal-light)" strokeWidth="1" />
          <path d="m20 23 12 12 12-12-4-3-8 8-8-8-4 3Z" fill="var(--gem)" stroke="var(--metal-light)" strokeWidth="1" />
          <path d="m24 37 8 8 8-8" fill="none" stroke="var(--metal)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case 'silver':
      return (
        <g>
          <path d="m12 19-8-6 4 14 7 5-3-13Zm40 0 8-6-4 14-7 5 3-13Z" fill="var(--metal)" stroke="var(--metal-light)" strokeWidth="1" />
          <path d="m13 29-8 2 10 8 5-1-7-9Zm38 0 8 2-10 8-5-1 7-9Z" fill="var(--metal-light)" />
          <path d="M32 7 51 15v18c0 10-7 17-19 24-12-7-19-14-19-24V15L32 7Z" fill="var(--metal)" stroke="var(--metal-light)" strokeWidth="2" />
          <path d="M32 12 46 18v14c0 8-5 13-14 19-9-6-14-11-14-19V18l14-6Z" fill="var(--dark)" stroke="var(--metal-light)" />
          <path d="m22 22 10 10 10-10M24 32l8 8 8-8" fill="none" stroke="var(--gem)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case 'gold':
      return (
        <g>
          <path d="m17 24-13-8 5 17 10 4-2-13Zm30 0 13-8-5 17-10 4 2-13ZM17 32 5 34l14 11 7-1-9-12Zm30 0 12 2-14 11-7-1 9-12Z" fill="var(--metal)" stroke="var(--metal-light)" strokeWidth="1" />
          <path d="m21 14 3-8 8 6 8-6 3 8-11 5-11-5Z" fill="var(--gem)" stroke="var(--metal)" strokeWidth="1.5" />
          <path d="M32 16 49 23v12c0 8-6 14-17 21-11-7-17-13-17-21V23l17-7Z" fill="var(--metal)" stroke="var(--gem)" strokeWidth="2" />
          <path d="m32 22 9 10-9 13-9-13 9-10Z" fill="var(--gem)" stroke="var(--metal-light)" strokeWidth="1.5" />
          <path d="m32 22 1 11 8-1m-9 1-9-1 9 13" fill="none" stroke="var(--metal)" strokeWidth="1.3" />
          <circle cx="32" cy="31" r="2" fill="#FFFFFF" />
        </g>
      );
    case 'ruby':
      return (
        <g>
          <path d="M32 5 43 12 55 10 52 24 59 32 50 40 49 53 36 50 32 59 24 50 11 53 12 40 3 32 10 24 7 10 21 12 32 5Z" fill="var(--metal)" stroke="var(--gem)" strokeWidth="1.6" />
          <path d="m32 11 15 7-2 15c-1 7-6 12-13 17-7-5-12-10-13-17l-2-15 15-7Z" fill="var(--dark)" stroke="var(--metal-light)" />
          <path d="m23 24 5-8h8l5 8-9 20-9-20Z" fill="var(--gem)" stroke="var(--metal-light)" strokeWidth="1.5" />
          <path d="m23 24 9 5 9-5m-9 5v15m-4-20 4 5 4-5" fill="none" stroke="#FFE4B8" strokeOpacity=".8" strokeWidth="1.2" />
          <path d="M14 31h7m22 0h7" stroke="var(--metal-light)" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'emerald':
      return (
        <g>
          <path d="M15 50C4 40 7 24 18 15M13 44l-7-1m10-7-8-3m11-6-7-5m5 21-7 3M49 50c11-10 8-26-3-35m5 29 7-1m-10-6 8-3m-11-6 7-5m-5 21 7 3" fill="none" stroke="var(--metal)" strokeWidth="3" strokeLinecap="round" />
          <path d="m11 40 7 1-3 6m-2-16 7 3-5 5m2-18 6 5-7 3m38 11-7 1 3 6m2-16-7 3 5 5m-2-18-6 5 7 3" fill="var(--gem)" stroke="var(--metal-light)" strokeWidth=".8" />
          <path d="M32 7 51 16v17c0 10-7 17-19 24-12-7-19-14-19-24V16L32 7Z" fill="var(--metal)" stroke="var(--gem)" strokeWidth="1.7" />
          <path d="M32 12 46 19v13c0 8-5 13-14 19-9-6-14-11-14-19V19l14-7Z" fill="var(--dark)" stroke="var(--metal-light)" />
          <path d="m32 17 10 11-10 17-10-17 10-11Z" fill="var(--gem)" stroke="var(--metal-light)" strokeWidth="1.5" />
          <path d="m22 28 10 4 10-4m-10 4v13m-5-24 5 11 5-11" fill="none" stroke="#D8FFE9" strokeOpacity=".8" strokeWidth="1.2" />
        </g>
      );
    case 'diamond':
      return (
        <g>
          <path d="m15 25-13-9 5 17 11 5-3-13Zm34 0 13-9-5 17-11 5 3-13ZM16 36 5 37l14 11 8-1-11-11Zm32 0 11 1-14 11-8-1 11-11Z" fill="var(--metal)" stroke="var(--metal-light)" />
          <path d="m32 4 5 6 8-2 1 8 7 5-5 7 2 8-9 2-9 12-9-12-9-2 2-8-5-7 7-5 1-8 8 2 5-6Z" fill="var(--metal)" stroke="var(--gem)" strokeWidth="1.5" />
          <path d="m32 10 14 10-2 15-12 11-12-11-2-15 14-10Z" fill="var(--gem)" stroke="var(--metal-light)" strokeWidth="1.4" />
          <path d="m32 10v36m-14-26 14 8 14-8M18 20l14 26 14-26M24 15l8 13 8-13" fill="none" stroke="#FFFFFF" strokeOpacity=".72" strokeWidth="1.1" />
          <path d="m8 12 1-4 1 4 4 1-4 1-1 4-1-4-4-1 4-1Zm47 24 1-4 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" fill="var(--gem)" />
        </g>
      );
    case 'champion':
      return (
        <g>
          <circle cx="32" cy="31" r="27" fill="var(--aura)" />
          <path d="m18 28-16-13 5 19 13 4-2-10Zm28 0 16-13-5 19-13 4 2-10ZM17 38 4 39l15 12 8-2-10-11Zm30 0 13 1-15 12-8-2 10-11Z" fill="var(--metal)" stroke="var(--gem)" strokeWidth="1.2" />
          <path d="m18 13 4-8 10 8 10-8 4 8-14 7-14-7Z" fill="var(--gem)" stroke="var(--metal-light)" strokeWidth="1.5" />
          <circle cx="22" cy="12" r="2" fill="var(--metal-light)" /><circle cx="32" cy="13" r="2" fill="var(--gem)" /><circle cx="42" cy="12" r="2" fill="var(--metal-light)" />
          <path d="m32 15 19 9-3 14c-2 7-8 13-16 19-8-6-14-12-16-19l-3-14 19-9Z" fill="var(--metal)" stroke="var(--gem)" strokeWidth="1.7" />
          <path d="m32 21 12 7-3 11-9 9-9-9-3-11 12-7Z" fill="var(--gem)" stroke="var(--metal-light)" strokeWidth="1.4" />
          <path d="m32 21 1 14 8 4m-9-4-9 1m9-1 9-7m-9 7-9-8" fill="none" stroke="#FFFFFF" strokeOpacity=".8" strokeWidth="1.2" />
        </g>
      );
    case 'symmetric':
      return (
        <g>
          <circle cx="32" cy="32" r="30" fill="var(--aura)" />
          <path d="m19 26-18-14 6 22 15 6-3-14Zm26 0 18-14-6 22-15 6 3-14ZM18 38 3 39l17 15 9-2-11-14Zm28 0 15 1-17 15-9-2 11-14Z" fill="var(--metal)" stroke="var(--gem)" strokeWidth="1.3" />
          <path d="m17 15 4-10 11 9 11-9 4 10-15 7-15-7Z" fill="var(--gem)" stroke="var(--metal-light)" strokeWidth="1.7" />
          <path d="m22 14 10-8 10 8m-10 1v6" fill="none" stroke="#FFFFFF" strokeOpacity=".9" strokeWidth="1.2" />
          <path d="m32 17 20 9-3 14c-2 8-8 14-17 20-9-6-15-12-17-20l-3-14 20-9Z" fill="var(--metal)" stroke="var(--gem)" strokeWidth="2" />
          <path d="m32 22 14 7-3 11-11 14-11-14-3-11 14-7Z" fill="var(--gem)" stroke="#FFFFFF" strokeOpacity=".9" strokeWidth="1.4" />
          <path d="m32 22 1 16 10 2m-11-2-11 2m11-2 11-11m-11 11L18 29m14 9v16" fill="none" stroke="#FFFFFF" strokeOpacity=".9" strokeWidth="1.2" />
          <path d="m8 20 1-4 1 4 4 1-4 1-1 4-1-4-4-1 4-1Zm47 12 1-4 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" fill="#FFFFFF" />
        </g>
      );
  }
}

export function RankBadge({ rank, size = 44 }: { rank: RankId | string | null; size?: number }) {
  const instanceId = useId().replace(/:/g, '');
  const rankId = rankIdFromName(rank);
  if (!rankId) {
    return <div aria-hidden="true" style={{ width: size, height: size }} className="shrink-0 rounded-full border border-line bg-surface-2" />;
  }

  const badge = RANKS[rankId];
  const metalId = `${instanceId}-metal`;
  const metalLightId = `${instanceId}-metal-light`;
  const gemId = `${instanceId}-gem`;
  const darkId = `${instanceId}-dark`;
  const auraId = `${instanceId}-aura`;
  const shadowId = `${instanceId}-shadow`;

  return (
    <svg
      aria-label={`Insignia de rango ${badge.name}`}
      role="img"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0"
      style={{ filter: `drop-shadow(0 1px 4px ${badge.color}55)` }}
    >
      <defs>
        <linearGradient id={metalId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={badge.dark} />
          <stop offset=".34" stopColor={badge.metal} />
          <stop offset=".58" stopColor={badge.color} />
          <stop offset=".78" stopColor={badge.metal} />
          <stop offset="1" stopColor={badge.dark} />
        </linearGradient>
        <linearGradient id={metalLightId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity=".95" />
          <stop offset=".42" stopColor={badge.color} />
          <stop offset="1" stopColor={badge.dark} />
        </linearGradient>
        <linearGradient id={gemId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".22" stopColor={badge.gem} />
          <stop offset=".58" stopColor={badge.color} />
          <stop offset="1" stopColor={badge.dark} />
        </linearGradient>
        <linearGradient id={darkId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={badge.dark} />
          <stop offset=".55" stopColor="#18181B" />
          <stop offset="1" stopColor={badge.dark} />
        </linearGradient>
        <radialGradient id={auraId}>
          <stop offset="0" stopColor={badge.gem} stopOpacity=".62" />
          <stop offset=".48" stopColor={badge.color} stopOpacity=".2" />
          <stop offset="1" stopColor={badge.color} stopOpacity="0" />
        </radialGradient>
        <filter id={shadowId} x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="1" stdDeviation="1.2" floodColor={badge.color} floodOpacity=".42" />
        </filter>
      </defs>
      <g
        fillRule="evenodd"
        filter={`url(#${shadowId})`}
        style={{
          '--metal': `url(#${metalId})`,
          '--metal-light': `url(#${metalLightId})`,
          '--gem': `url(#${gemId})`,
          '--dark': `url(#${darkId})`,
          '--aura': `url(#${auraId})`,
        } as CSSProperties}
      >
        <Emblem rank={rankId} />
      </g>
    </svg>
  );
}
