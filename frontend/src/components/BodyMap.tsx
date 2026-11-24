import type { MuscleGroup, MuscleRank } from '@/types/api';

const RANK_NAMES = ['Hierro', 'Bronce', 'Plata', 'Oro', 'Rubí', 'Esmeralda', 'Diamante', 'Campeón', 'Simétrico'];
const RANK_COLORS = [
  ['#5b5148', '#716252', '#88745c'],
  ['#70482f', '#895635', '#a7653a'],
  ['#66727a', '#7f8e98', '#9cabb4'],
  ['#a88728', '#c19c2e', '#e0b83b'],
  ['#8e3439', '#ad3e45', '#d05058'],
  ['#267655', '#2e9868', '#3cba7c'],
  ['#3556a1', '#456cc4', '#6087e0'],
  ['#7443a2', '#9257c4', '#b472e6'],
  ['#b2a7d5', '#d2c8f0', '#f0e9ff'],
];

export function BodyMap({ ranks, side, sex = 'M' }: { ranks: MuscleRank[]; side: 'front' | 'back'; sex?: 'M' | 'F' }) {
  const byMuscle = Object.fromEntries(ranks.map((r) => [r.muscle, r])) as Record<MuscleGroup, MuscleRank | undefined>;
  const rankFor = (group: MuscleGroup) => byMuscle[group];
  const fill = (m: MuscleGroup) => {
    const rank = rankFor(m);
    if (!rank?.rankName) return '#3b3b41';
    const rankIndex = RANK_NAMES.indexOf(rank.rankName);
    const sublevelIndex = ['I', 'II', 'III'].indexOf(rank.rankSublevel ?? 'III');
    return RANK_COLORS[rankIndex]?.[Math.max(0, sublevelIndex)] ?? '#3b3b41';
  };
  const glow = (m: MuscleGroup) => (rankFor(m)?.rankName === 'Simétrico' ? 'url(#glow)' : undefined);
  const muscle = (m: MuscleGroup) => ({
    fill: fill(m),
    filter: glow(m),
    stroke: 'rgba(255,255,255,0.12)',
    strokeWidth: 0.8,
    'data-muscle': m,
    className: 'transition-colors duration-700',
  });
  const skin = 'url(#skin)';

  return (
    <svg viewBox="0 0 200 400" className="h-full w-full" role="img" aria-label={`Mapa muscular ${side === 'front' ? 'frontal' : 'posterior'}`}>
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="floor" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="skin" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#3a3a41" />
          <stop offset="0.5" stopColor="#2a2a2f" />
          <stop offset="1" stopColor="#202024" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="388" rx="60" ry="8" fill="url(#floor)" />

      {/* Silueta base */}
      <circle cx="100" cy="34" r="19" fill={skin} />
      <rect x="91" y="50" width="18" height="16" rx="6" fill={skin} />
      <path
        d={sex === 'F'
          ? 'M73 74 Q100 66 127 74 L121 120 Q118 145 108 158 L137 198 Q100 218 63 198 L92 158 Q82 145 79 120 Z'
          : 'M66 74 Q100 64 134 74 L132 196 Q100 212 68 196 Z'}
        fill={skin}
      />
      <path
        d={sex === 'F' ? 'M63 193 Q100 208 137 193 L139 223 Q100 241 61 223 Z' : 'M70 196 Q100 214 130 196 L128 222 Q100 232 72 222 Z'}
        fill={skin}
      />
      <path d="M65 76 C57 78 52 85 50 96 L42 157 C40 168 42 184 47 200 L51 210 Q55 211 59 204 L63 190 L59 177 L73 116 Z" fill={skin} />
      <path d="M135 76 C143 78 148 85 150 96 L158 157 C160 168 158 184 153 200 L149 210 Q145 211 141 204 L137 190 L141 177 L127 116 Z" fill={skin} />
      <path d="M72 216 Q84 222 99 226 L97 344 Q97 356 88 366 L80 372 Q75 372 74 365 L76 342 L68 286 Z" fill={skin} />
      <path d="M128 216 Q116 222 101 226 L103 344 Q103 356 112 366 L120 372 Q125 372 126 365 L124 342 L132 286 Z" fill={skin} />
      <ellipse cx="45" cy="207" rx="7" ry="9" fill={skin} />
      <ellipse cx="155" cy="207" rx="7" ry="9" fill={skin} />
      <ellipse cx="85" cy="378" rx="11" ry="6" fill={skin} />
      <ellipse cx="115" cy="378" rx="11" ry="6" fill={skin} />

      {/* Hombros */}
      <ellipse cx="62" cy="88" rx="16" ry="13" {...muscle('SHOULDERS')} />
      <ellipse cx="138" cy="88" rx="16" ry="13" {...muscle('SHOULDERS')} />

      {/* Brazos */}
      <ellipse cx="51" cy="128" rx="10" ry="24" {...muscle(side === 'front' ? 'BICEPS' : 'TRICEPS')} />
      <ellipse cx="149" cy="128" rx="10" ry="24" {...muscle(side === 'front' ? 'BICEPS' : 'TRICEPS')} />
      <ellipse cx="46" cy="176" rx="8" ry="22" {...muscle('FOREARMS')} />
      <ellipse cx="154" cy="176" rx="8" ry="22" {...muscle('FOREARMS')} />

      {side === 'front' ? (
        <>
          {/* Pecho */}
          <path d="M72 82 Q86 76 99 80 L99 116 Q86 122 74 114 Q68 98 72 82 Z" {...muscle('CHEST')} />
          <path d="M128 82 Q114 76 101 80 L101 116 Q114 122 126 114 Q132 98 128 82 Z" {...muscle('CHEST')} />
          {/* Core */}
          {[124, 144, 164].map((y) => (
            <g key={y}>
              <rect x="84" y={y} width="15" height="17" rx="5" {...muscle('CORE')} />
              <rect x="101" y={y} width="15" height="17" rx="5" {...muscle('CORE')} />
            </g>
          ))}
          <path d="M76 124 L82 124 L82 190 L78 188 Q74 160 76 124 Z" {...muscle('CORE')} />
          <path d="M124 124 L118 124 L118 190 L122 188 Q126 160 124 124 Z" {...muscle('CORE')} />
          {/* Cuádriceps */}
          <path d="M72 226 Q86 222 98 230 L96 300 Q86 308 76 300 Q68 262 72 226 Z" {...muscle('QUADRICEPS')} />
          <path d="M128 226 Q114 222 102 230 L104 300 Q114 308 124 300 Q132 262 128 226 Z" {...muscle('QUADRICEPS')} />
        </>
      ) : (
        <>
          {/* Espalda: trapecio + dorsales */}
          <path d="M80 70 Q100 62 120 70 L114 92 Q100 98 86 92 Z" {...muscle('BACK')} />
          <path d="M72 96 Q86 92 99 98 L99 160 Q88 170 78 150 Q70 124 72 96 Z" {...muscle('BACK')} />
          <path d="M128 96 Q114 92 101 98 L101 160 Q112 170 122 150 Q130 124 128 96 Z" {...muscle('BACK')} />
          <rect x="86" y="160" width="28" height="32" rx="8" {...muscle('CORE')} />
          {/* Glúteos */}
          <ellipse cx="88" cy="214" rx="15" ry="15" {...muscle('GLUTES')} />
          <ellipse cx="112" cy="214" rx="15" ry="15" {...muscle('GLUTES')} />
          {/* Isquiotibiales */}
          <path d="M74 232 Q86 228 97 234 L95 300 Q86 306 77 300 Q70 266 74 232 Z" {...muscle('HAMSTRINGS')} />
          <path d="M126 232 Q114 228 103 234 L105 300 Q114 306 123 300 Q130 266 126 232 Z" {...muscle('HAMSTRINGS')} />
        </>
      )}

      {/* Gemelos */}
      <path d="M77 308 Q86 304 94 310 L92 364 Q85 370 79 364 Q73 334 77 308 Z" {...muscle('CALVES')} />
      <path d="M123 308 Q114 304 106 310 L108 364 Q115 370 121 364 Q127 334 123 308 Z" {...muscle('CALVES')} />
    </svg>
  );
}
