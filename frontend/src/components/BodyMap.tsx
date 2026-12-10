import Body, { type Slug } from '@mjcdev/react-body-highlighter';
import type { MuscleGroup, MuscleRank } from '@/types/api';
import { MUSCLE_STRENGTH_LEVEL_COLORS } from '@/features/ranks/muscle-strength-levels';

type BodySide = 'front' | 'back';

const BASE_COLOR = '#27272A';
const RANK_COLORS = [
  '#78716C', '#78716C', '#78716C',
  '#895635', '#a7653a', '#bd7950',
  '#7f8e98', '#9cabb4', '#b9c5cc',
  '#EAB308', '#EAB308', '#EAB308',
  '#ad3e45', '#d05058', '#e16c72',
  '#2e9868', '#3cba7c', '#65cb97',
  '#456cc4', '#6087e0', '#82a0e9',
  '#9257c4', '#b472e6', '#ca90ef',
  '#FAFAFA', '#FAFAFA', '#FAFAFA',
];
const COLORS = [BASE_COLOR, ...RANK_COLORS];
const VOLUME_COLORS = ['#155E75', '#0E7490', '#0891B2', '#0284C7', '#2563EB', '#4F46E5', '#7C3AED', '#A21CAF', '#DB2777', '#E11D48'];
const WORKOUT_COLOR = '#FAFAFA';
const RANK_NAMES = ['Hierro', 'Bronce', 'Plata', 'Oro', 'Rubí', 'Esmeralda', 'Diamante', 'Campeón', 'Simétrico'];
const SUBLEVELS = ['I', 'II', 'III'];
export const MUSCLE_RANK_LEGEND = RANK_NAMES.flatMap((name, rankIndex) =>
  name === 'Simétrico'
    ? [{ label: name, color: RANK_COLORS[rankIndex * 3] }]
    : SUBLEVELS.map((sublevel, sublevelIndex) => ({
        label: `${name} ${sublevel}`,
        color: RANK_COLORS[rankIndex * 3 + sublevelIndex],
      })),
);
const BODY_PARTS: Slug[] = [
  'abs', 'adductors', 'ankles', 'biceps', 'calves', 'chest', 'deltoids', 'feet',
  'forearm', 'gluteal', 'hamstring', 'hands', 'hair', 'head', 'knees',
  'lower-back', 'neck', 'obliques', 'quadriceps', 'tibialis', 'trapezius',
  'triceps', 'upper-back',
];

const MUSCLE_SLUGS: Record<BodySide, Partial<Record<MuscleGroup, readonly Slug[]>>> = {
  front: {
    ARMS: ['biceps', 'forearm'],
    LEGS: ['quadriceps', 'adductors', 'calves'],
    ABDUCTORS: ['quadriceps'],
    SHOULDERS: ['deltoids'],
    CHEST: ['chest'],
    BICEPS: ['biceps'],
    CORE: ['abs', 'obliques'],
    FOREARMS: ['forearm'],
    QUADRICEPS: ['quadriceps'],
    ADDUCTORS: ['adductors'],
    CALVES: ['calves'],
    NECK: ['neck'],
  },
  back: {
    ARMS: ['triceps', 'forearm'],
    LEGS: ['hamstring', 'gluteal', 'calves'],
    ABDUCTORS: ['gluteal'],
    SHOULDERS: ['deltoids'],
    BACK: ['trapezius', 'upper-back', 'lower-back'],
    CORE: ['lower-back'],
    TRICEPS: ['triceps'],
    FOREARMS: ['forearm'],
    GLUTES: ['gluteal'],
    HAMSTRINGS: ['hamstring'],
    CALVES: ['calves'],
    NECK: ['neck'],
  },
};

const MUSCLE_FOR_BODY_SLUG: Partial<Record<Slug, MuscleGroup>> = {
  abs: 'CORE',
  adductors: 'ADDUCTORS',
  biceps: 'BICEPS',
  calves: 'CALVES',
  chest: 'CHEST',
  deltoids: 'SHOULDERS',
  forearm: 'FOREARMS',
  gluteal: 'GLUTES',
  hamstring: 'HAMSTRINGS',
  'lower-back': 'BACK',
  neck: 'NECK',
  obliques: 'CORE',
  quadriceps: 'QUADRICEPS',
  trapezius: 'BACK',
  triceps: 'TRICEPS',
  'upper-back': 'BACK',
};

export function muscleVisibleOnSide(muscle: MuscleGroup, side: BodySide) {
  return !!MUSCLE_SLUGS[side][muscle]?.length;
}

function percentileIntensity(rank?: MuscleRank) {
  if (!rank?.rankName) return 1;
  const rankIndex = RANK_NAMES.indexOf(rank.rankName);
  if (rankIndex < 0) return 1;
  const sublevelIndex = rank.rankName === 'Simétrico'
    ? 0
    : Math.max(0, ['I', 'II', 'III'].indexOf(rank.rankSublevel ?? 'III'));
  return 2 + rankIndex * 3 + sublevelIndex;
}

export function BodyMap({
  ranks,
  side,
  sex = 'M',
  activeMuscle,
  onActiveMuscleChange,
  onMuscleClick,
  compact = false,
  compactTall = false,
  fillHeight = false,
  highlightedMuscles = [],
  personalLevels,
}: {
  ranks: MuscleRank[];
  side: BodySide;
  sex?: 'M' | 'F';
  activeMuscle: MuscleGroup | null;
  onActiveMuscleChange: (muscle: MuscleGroup | null) => void;
  onMuscleClick: (muscle: MuscleGroup) => void;
  compact?: boolean;
  compactTall?: boolean;
  fillHeight?: boolean;
  highlightedMuscles?: MuscleGroup[];
  personalLevels?: Partial<Record<MuscleGroup, number>>;
}) {
  const byMuscle = Object.fromEntries(ranks.map((rank) => [rank.muscle, rank])) as Record<MuscleGroup, MuscleRank | undefined>;
  const colors = [...COLORS, ...VOLUME_COLORS, ...MUSCLE_STRENGTH_LEVEL_COLORS, WORKOUT_COLOR];
  const slugToMuscles = Object.entries(MUSCLE_SLUGS[side]).reduce<Partial<Record<Slug, MuscleGroup[]>>>((map, [muscle, slugs]) => {
    for (const slug of slugs ?? []) {
      map[slug] = [...(map[slug] ?? []), muscle as MuscleGroup];
    }
    return map;
  }, {});
  const muscleForSlug = (slug: Slug) => {
    const bodyMuscle = MUSCLE_FOR_BODY_SLUG[slug];
    if (bodyMuscle && (personalLevels?.[bodyMuscle] != null || byMuscle[bodyMuscle])) return bodyMuscle;
    return slugToMuscles[slug]?.find((muscle) => personalLevels?.[muscle] != null)
    ?? slugToMuscles[slug]?.find((muscle) => byMuscle[muscle])
    ?? slugToMuscles[slug]?.[0];
  };
  const data = BODY_PARTS.map((slug) => {
    const muscles = slugToMuscles[slug] ?? [];
    const muscle = muscles.find((candidate) => byMuscle[candidate]);
    const isWorkoutMuscle = muscles.some((candidate) => highlightedMuscles.includes(candidate));
    const mappedMuscle = MUSCLE_FOR_BODY_SLUG[slug];
    const personalLevel = mappedMuscle ? personalLevels?.[mappedMuscle] : undefined;
    const intensity = isWorkoutMuscle
      ? colors.length
      : personalLevel != null
        ? COLORS.length + VOLUME_COLORS.length + 1 + Math.max(0, Math.min(MUSCLE_STRENGTH_LEVEL_COLORS.length - 1, personalLevel - 1))
        : percentileIntensity(muscle ? byMuscle[muscle] : undefined);
    return { slug, leftSideIntensity: intensity, rightSideIntensity: intensity };
  });
  const activeSlugs = activeMuscle ? MUSCLE_SLUGS[side][activeMuscle] ?? [] : [];
  const activeStyles = activeSlugs.length
    ? `${activeSlugs.map((slug) => `[data-body-map] svg path[id="${slug}"]`).join(', ')} {
        filter: brightness(1.3) drop-shadow(0 0 8px rgba(234, 179, 8, 0.7));
      }`
    : '';
  const mapSize = compact
    ? fillHeight
      ? 'h-full w-auto min-h-0 min-w-0'
      : compactTall ? 'h-[220px] w-full min-h-0 min-w-0' : 'h-full w-full min-h-0 min-w-0'
    : 'h-[410px] w-full min-h-[410px]';

  return (
    <div
      data-body-map
      className={`flex shrink-0 items-center justify-center rounded-2xl bg-[#121212] px-1 py-2 ${mapSize}`}
      role="group"
      aria-label={`Mapa anatómico ${side === 'front' ? 'frontal' : 'posterior'}`}
      onMouseOver={(event) => {
        if (!(event.target instanceof Element)) return;
        const slug = event.target.id as Slug;
        if (slug) onActiveMuscleChange(muscleForSlug(slug) ?? null);
      }}
      onMouseLeave={() => onActiveMuscleChange(null)}
    >
      <style>{`
        [data-body-map] svg {
          display: block;
          height: 100%;
          width: auto;
          max-width: 100%;
          max-height: 100%;
          margin-inline: auto;
          object-fit: contain;
          overflow: visible;
        }
        [data-body-map] svg path[id] {
          cursor: pointer;
          stroke: #3F3F46;
          stroke-width: 2;
          vector-effect: non-scaling-stroke;
          transition: filter 180ms ease, opacity 180ms ease;
        }
        [data-body-map] svg path[id]:hover {
          filter: brightness(1.3) drop-shadow(0 0 5px rgba(250, 250, 250, 0.45));
        }
        ${activeStyles}
      `}</style>
      <Body
        data={data}
        colors={colors}
        side={side}
        gender={sex === 'F' ? 'female' : 'male'}
        scale={compact ? fillHeight ? 1 : 0.68 : 1.12}
        border="#3F3F46"
        onBodyPartClick={(part) => {
          if (!part.slug) return;
          const muscle = muscleForSlug(part.slug);
          if (muscle) {
            onActiveMuscleChange(muscle);
            onMuscleClick(muscle);
          }
        }}
      />
    </div>
  );
}
