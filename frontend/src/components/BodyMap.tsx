import Body, { type Slug } from '@mjcdev/react-body-highlighter';
import type { MuscleGroup, MuscleRank } from '@/types/api';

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
const WORKOUT_COLOR = '#60A5FA';
const BODY_PARTS: Slug[] = [
  'abs', 'adductors', 'ankles', 'biceps', 'calves', 'chest', 'deltoids', 'feet',
  'forearm', 'gluteal', 'hamstring', 'hands', 'hair', 'head', 'knees',
  'lower-back', 'neck', 'obliques', 'quadriceps', 'tibialis', 'trapezius',
  'triceps', 'upper-back',
];

const MUSCLE_SLUGS: Record<BodySide, Partial<Record<MuscleGroup, readonly Slug[]>>> = {
  front: {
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
    SHOULDERS: ['deltoids'],
    BACK: ['trapezius', 'upper-back', 'lower-back'],
    TRICEPS: ['triceps'],
    FOREARMS: ['forearm'],
    GLUTES: ['gluteal'],
    HAMSTRINGS: ['hamstring'],
    ADDUCTORS: ['adductors'],
    CALVES: ['calves'],
    NECK: ['neck'],
  },
};

const RANK_NAMES = ['Hierro', 'Bronce', 'Plata', 'Oro', 'Rubí', 'Esmeralda', 'Diamante', 'Campeón', 'Simétrico'];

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
  highlightedMuscles = [],
}: {
  ranks: MuscleRank[];
  side: BodySide;
  sex?: 'M' | 'F';
  activeMuscle: MuscleGroup | null;
  onActiveMuscleChange: (muscle: MuscleGroup | null) => void;
  onMuscleClick: (muscle: MuscleGroup) => void;
  highlightedMuscles?: MuscleGroup[];
}) {
  const byMuscle = Object.fromEntries(ranks.map((rank) => [rank.muscle, rank])) as Record<MuscleGroup, MuscleRank | undefined>;
  const slugToMuscle = Object.fromEntries(
    Object.entries(MUSCLE_SLUGS[side]).flatMap(([muscle, slugs]) =>
      (slugs ?? []).map((slug) => [slug, muscle]),
    ),
  ) as Partial<Record<Slug, MuscleGroup>>;
  const data = BODY_PARTS.map((slug) => {
    const muscle = slugToMuscle[slug];
    const intensity = muscle && highlightedMuscles.includes(muscle)
      ? COLORS.length + 1
      : percentileIntensity(muscle ? byMuscle[muscle] : undefined);
    return { slug, leftSideIntensity: intensity, rightSideIntensity: intensity };
  });
  const activeSlugs = activeMuscle ? MUSCLE_SLUGS[side][activeMuscle] ?? [] : [];
  const activeStyles = activeSlugs.length
    ? `${activeSlugs.map((slug) => `[data-body-map] svg path[id="${slug}"]`).join(', ')} {
        filter: brightness(1.3) drop-shadow(0 0 8px rgba(234, 179, 8, 0.7));
      }`
    : '';

  return (
    <div
      data-body-map
      className="flex h-full min-h-[410px] w-full items-center justify-center overflow-hidden rounded-2xl bg-[#121212] p-2"
      role="group"
      aria-label={`Mapa anatómico ${side === 'front' ? 'frontal' : 'posterior'}`}
      onMouseOver={(event) => {
        if (!(event.target instanceof Element)) return;
        const slug = event.target.id as Slug;
        if (slug) onActiveMuscleChange(slugToMuscle[slug] ?? null);
      }}
      onMouseLeave={() => onActiveMuscleChange(null)}
    >
      <style>{`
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
        colors={[...COLORS, WORKOUT_COLOR]}
        side={side}
        gender={sex === 'F' ? 'female' : 'male'}
        scale={1.12}
        border="#3F3F46"
        onBodyPartClick={(part) => {
          if (!part.slug) return;
          const muscle = slugToMuscle[part.slug];
          if (muscle) {
            onActiveMuscleChange(muscle);
            onMuscleClick(muscle);
          }
        }}
      />
    </div>
  );
}
