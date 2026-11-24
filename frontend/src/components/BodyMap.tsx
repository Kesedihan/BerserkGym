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
const VOLUME_COLORS = [
  '#50505a', '#716252', '#8c6b4d', '#a88728', '#8e3439',
  '#267655', '#3556a1', '#7443a2', '#9d83c4', '#d2c8f0',
];

export function BodyMap({ ranks, side, sex = 'M' }: { ranks: MuscleRank[]; side: 'front' | 'back'; sex?: 'M' | 'F' }) {
  const byMuscle = Object.fromEntries(ranks.map((rank) => [rank.muscle, rank])) as Record<MuscleGroup, MuscleRank | undefined>;
  const rankFor = (group: MuscleGroup) => byMuscle[group];
  const fill = (group: MuscleGroup) => {
    const rank = rankFor(group);
    if (!rank) return '#3b3b41';
    const rankIndex = rank.rankName ? RANK_NAMES.indexOf(rank.rankName) : -1;
    if (rankIndex >= 0) {
      const sublevelIndex = ['I', 'II', 'III'].indexOf(rank.rankSublevel ?? 'III');
      return RANK_COLORS[rankIndex]?.[Math.max(0, sublevelIndex)] ?? '#3b3b41';
    }
    return VOLUME_COLORS[Math.max(0, Math.min(VOLUME_COLORS.length - 1, rank.level - 1))];
  };
  const glow = (group: MuscleGroup) => (rankFor(group)?.rankName === 'Simétrico' ? 'url(#glow)' : undefined);
  const muscle = (group: MuscleGroup) => ({
    fill: fill(group),
    filter: glow(group),
    stroke: 'rgba(255,255,255,0.2)',
    strokeWidth: 0.8,
    'data-muscle': group,
    className: 'transition-colors duration-700',
  });
  const skin = 'url(#skin)';
  const torso = sex === 'F'
    ? 'M78 75 C87 69 95 70 100 74 C105 70 113 69 122 75 C131 81 134 91 131 105 C129 121 123 135 121 151 C119 165 130 178 136 194 C127 205 114 211 100 211 C86 211 73 205 64 194 C70 178 81 165 79 151 C77 135 71 121 69 105 C66 91 69 81 78 75 Z'
    : 'M73 75 C84 68 94 69 100 73 C106 69 116 68 127 75 C137 81 140 92 135 106 C131 121 125 135 123 151 C121 165 130 178 133 194 C124 205 113 210 100 210 C87 210 76 205 67 194 C70 178 79 165 77 151 C75 135 69 121 65 106 C60 92 63 81 73 75 Z';

  return (
    <svg viewBox="0 0 200 400" className="h-full w-full" role="img" aria-label={`Mapa muscular ${side === 'front' ? 'frontal' : 'posterior'}`}>
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="floor" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.11" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="skin" x1="0.1" x2="0.9" y1="0" y2="1">
          <stop offset="0" stopColor="#77727d" />
          <stop offset="0.46" stopColor="#514f59" />
          <stop offset="1" stopColor="#36363d" />
        </linearGradient>
        <linearGradient id="hair" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#77717c" />
          <stop offset="1" stopColor="#39383f" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="388" rx="60" ry="8" fill="url(#floor)" />

      {sex === 'F' ? (
        <path d="M84 34 C79 48 78 65 82 81 C84 91 80 101 74 108 C79 112 87 108 91 101 L91 71 L109 71 L109 101 C114 109 122 112 127 108 C120 99 117 91 119 80 C123 63 121 45 115 33 Z" fill="url(#hair)" />
      ) : (
        <path d="M81 34 C78 21 86 13 99 12 C112 11 121 20 119 34 C112 29 106 28 100 30 C94 28 87 30 81 34 Z" fill="url(#hair)" />
      )}

      <path d="M100 15 C88 15 81 24 82 36 C83 48 90 55 100 56 C110 55 117 48 118 36 C119 24 112 15 100 15 Z" fill={skin} stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
      {side === 'front' && (
        <>
          <path d="M90 36 Q94 34 97 36 M103 36 Q106 34 110 36" fill="none" stroke="#27272d" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M100 37 L98 43 L101 44 M96 49 Q100 51 104 49" fill="none" stroke="#99939c" strokeWidth="1" strokeLinecap="round" />
        </>
      )}
      <path d="M91 53 C93 60 92 67 87 72 L113 72 C108 67 107 60 109 53 Z" fill={skin} />
      <path d={torso} fill={skin} stroke="rgba(255,255,255,0.13)" strokeWidth="1" />
      <path d="M91 55 C95 59 105 59 109 55 L112 69 C106 74 94 74 88 69 Z" {...muscle('NECK')} />
      <path
        d={sex === 'F'
          ? 'M65 190 C78 198 88 202 100 202 C112 202 122 198 135 190 L139 215 C128 226 115 231 100 231 C85 231 72 226 61 215 Z'
          : 'M68 190 C80 197 90 200 100 200 C110 200 120 197 132 190 L135 214 C125 225 113 229 100 229 C87 229 75 225 65 214 Z'}
        fill={skin}
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="0.8"
      />

      <path d="M74 78 C66 77 60 82 57 91 C53 101 51 115 48 130 L42 168 C40 179 41 190 45 198 C48 204 54 203 57 196 L64 177 L71 145 L82 111 Z" fill={skin} stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
      <path d="M126 78 C134 77 140 82 143 91 C147 101 149 115 152 130 L158 168 C160 179 159 190 155 198 C152 204 146 203 143 196 L136 177 L129 145 L118 111 Z" fill={skin} stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
      <path d="M45 194 C40 200 39 207 42 212 C45 216 51 214 54 209 L58 198 Z M155 194 C160 200 161 207 158 212 C155 216 149 214 146 209 L142 198 Z" fill={skin} />

      <path d="M69 213 C78 220 89 224 98 226 L97 287 C97 305 94 326 91 349 C90 359 86 368 80 373 C75 376 70 371 71 364 L73 344 L69 299 C67 276 65 240 69 213 Z" fill={skin} stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
      <path d="M131 213 C122 220 111 224 102 226 L103 287 C103 305 106 326 109 349 C110 359 114 368 120 373 C125 376 130 371 129 364 L127 344 L131 299 C133 276 135 240 131 213 Z" fill={skin} stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
      <path d="M80 370 C73 370 69 375 69 380 C76 384 87 384 94 380 C93 375 88 371 80 370 Z M120 370 C127 370 131 375 131 380 C124 384 113 384 106 380 C107 375 112 371 120 370 Z" fill={skin} />

      <path d="M68 81 C76 76 84 78 89 84 C87 94 82 101 73 104 C68 98 66 90 68 81 Z" {...muscle('SHOULDERS')} />
      <path d="M132 81 C124 76 116 78 111 84 C113 94 118 101 127 104 C132 98 134 90 132 81 Z" {...muscle('SHOULDERS')} />

      {side === 'front' ? (
        <>
          <path d="M76 86 C83 81 92 81 99 85 L99 116 C91 121 82 120 75 114 C71 105 72 94 76 86 Z" {...muscle('CHEST')} />
          <path d="M124 86 C117 81 108 81 101 85 L101 116 C109 121 118 120 125 114 C129 105 128 94 124 86 Z" {...muscle('CHEST')} />
          <path d="M82 124 C87 126 93 127 99 126 L99 180 C94 184 88 185 82 182 C78 164 78 143 82 124 Z" {...muscle('CORE')} />
          <path d="M118 124 C113 126 107 127 101 126 L101 180 C106 184 112 185 118 182 C122 164 122 143 118 124 Z" {...muscle('CORE')} />
          <path d="M51 111 C56 108 62 110 65 116 C63 128 60 142 56 153 C52 157 47 155 46 150 C47 136 48 122 51 111 Z" {...muscle('BICEPS')} />
          <path d="M149 111 C144 108 138 110 135 116 C137 128 140 142 144 153 C148 157 153 155 154 150 C153 136 152 122 149 111 Z" {...muscle('BICEPS')} />
          <path d="M45 156 C49 153 54 155 57 160 L52 191 C50 198 46 200 42 196 C40 185 41 169 45 156 Z" {...muscle('FOREARMS')} />
          <path d="M155 156 C151 153 146 155 143 160 L148 191 C150 198 154 200 158 196 C160 185 159 169 155 156 Z" {...muscle('FOREARMS')} />
          <path d="M72 225 C79 220 89 220 98 226 L96 291 C90 297 81 298 74 293 C69 272 69 245 72 225 Z" {...muscle('QUADRICEPS')} />
          <path d="M128 225 C121 220 111 220 102 226 L104 291 C110 297 119 298 126 293 C131 272 131 245 128 225 Z" {...muscle('QUADRICEPS')} />
          <path d="M73 229 C78 224 83 224 88 230 C84 247 82 268 78 288 L73 291 C70 271 70 247 73 229 Z" {...muscle('ABDUCTORS')} />
          <path d="M127 229 C122 224 117 224 112 230 C116 247 118 268 122 288 L127 291 C130 271 130 247 127 229 Z" {...muscle('ABDUCTORS')} />
          <path d="M88 232 C92 228 96 229 99 232 L98 287 C95 292 90 292 85 287 C86 267 86 249 88 232 Z" {...muscle('ADDUCTORS')} />
          <path d="M112 232 C108 228 104 229 101 232 L102 287 C105 292 110 292 115 287 C114 267 114 249 112 232 Z" {...muscle('ADDUCTORS')} />
        </>
      ) : (
        <>
          <path d="M79 72 C86 69 94 70 100 74 C106 70 114 69 121 72 L115 95 C109 100 91 100 85 95 Z" {...muscle('BACK')} />
          <path d="M73 98 C81 94 90 96 99 100 L99 158 C92 167 84 168 77 158 C72 141 70 117 73 98 Z" {...muscle('BACK')} />
          <path d="M127 98 C119 94 110 96 101 100 L101 158 C108 167 116 168 123 158 C128 141 130 117 127 98 Z" {...muscle('BACK')} />
          <path d="M87 159 C92 162 96 163 100 163 C104 163 108 162 113 159 L117 190 C111 196 106 198 100 198 C94 198 89 196 83 190 Z" {...muscle('CORE')} />
          <path d="M51 111 C56 108 62 110 65 116 C63 128 60 142 56 153 C52 157 47 155 46 150 C47 136 48 122 51 111 Z" {...muscle('TRICEPS')} />
          <path d="M149 111 C144 108 138 110 135 116 C137 128 140 142 144 153 C148 157 153 155 154 150 C153 136 152 122 149 111 Z" {...muscle('TRICEPS')} />
          <path d="M45 156 C49 153 54 155 57 160 L52 191 C50 198 46 200 42 196 C40 185 41 169 45 156 Z" {...muscle('FOREARMS')} />
          <path d="M155 156 C151 153 146 155 143 160 L148 191 C150 198 154 200 158 196 C160 185 159 169 155 156 Z" {...muscle('FOREARMS')} />
          <path d="M72 197 C80 192 91 193 99 199 C98 213 91 222 80 224 C72 220 68 209 72 197 Z" {...muscle('GLUTES')} />
          <path d="M128 197 C120 192 109 193 101 199 C102 213 109 222 120 224 C128 220 132 209 128 197 Z" {...muscle('GLUTES')} />
          <path d="M73 228 C81 223 90 224 98 230 L96 291 C90 297 82 298 75 293 C70 272 70 246 73 228 Z" {...muscle('HAMSTRINGS')} />
          <path d="M127 228 C119 223 110 224 102 230 L104 291 C110 297 118 298 125 293 C130 272 130 246 127 228 Z" {...muscle('HAMSTRINGS')} />
          <path d="M74 202 C80 196 85 196 91 200 C89 211 84 219 78 222 C73 218 71 210 74 202 Z" {...muscle('ABDUCTORS')} />
          <path d="M126 202 C120 196 115 196 109 200 C111 211 116 219 122 222 C127 218 129 210 126 202 Z" {...muscle('ABDUCTORS')} />
          <path d="M88 231 C92 228 96 229 99 232 L98 287 C95 292 90 292 85 287 C86 267 86 249 88 231 Z" {...muscle('ADDUCTORS')} />
          <path d="M112 231 C108 228 104 229 101 232 L102 287 C105 292 110 292 115 287 C114 267 114 249 112 231 Z" {...muscle('ADDUCTORS')} />
        </>
      )}

      <path d="M76 298 C82 294 90 295 96 300 L94 351 C91 362 85 369 79 366 C74 354 72 329 76 298 Z" {...muscle('CALVES')} />
      <path d="M124 298 C118 294 110 295 104 300 L106 351 C109 362 115 369 121 366 C126 354 128 329 124 298 Z" {...muscle('CALVES')} />
    </svg>
  );
}
