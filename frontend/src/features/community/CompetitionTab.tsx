import { ChevronLeft, ChevronRight, Flame, MapPin, ShieldCheck, Snowflake, Swords, Trophy } from 'lucide-react';
import { useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useChallenges, useLeaderboard, useStreak } from '@/api/hooks';
import { Avatar, Badge, cx, Input, ProgressBar, Segmented, Select, Spinner } from '@/components/ui';
import { fmtDate, fmtMonthYear, fmtNumber, LOCALE, pad2, parseDate } from '@/lib/format';
import type { Leaderboard, LeaderboardEntry, LeaderboardType } from '@/types/api';

type Board = 'STRENGTH' | 'VOLUME' | 'STREAK';

const BOARD_META: Record<Board, { title: string; subtitle: string }> = {
  STRENGTH: { title: 'El muro de fuerza', subtitle: 'Suma de tus mejores marcas: banca + sentadilla + peso muerto.' },
  VOLUME: { title: 'Toneladas movidas', subtitle: 'Volumen total levantado. Los meses anteriores quedan guardados en el historial.' },
  STREAK: { title: 'En llamas', subtitle: 'Días seguidos entrenando.' },
};

const LIFT_LABELS = {
  TOTAL: 'Total de los 3 levantamientos',
  BENCH: 'Press de banca',
  SQUAT: 'Sentadilla',
  DEADLIFT: 'Peso muerto',
} as const;

function isMonthValue(value: string | null): value is string {
  return value !== null && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function CompetitionTab() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { data: currentStreak } = useStreak();
  const boardValue = params.get('board');
  const board: Board = boardValue === 'VOLUME' || boardValue === 'STREAK' ? boardValue : 'STRENGTH';
  const period = params.get('period') === 'ALL' ? 'ALL' : 'MONTH';
  const liftValue = params.get('lift');
  const lift = liftValue === 'BENCH' || liftValue === 'SQUAT' || liftValue === 'DEADLIFT' ? liftValue : '';
  const month = isMonthValue(params.get('month')) ? params.get('month')! : currentStreak?.month;
  const selectedMonth = month ? new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1) : null;
  const monthName = (board === 'VOLUME' && period === 'MONTH' ? selectedMonth : currentStreak?.month
    ? new Date(Number(currentStreak.month.slice(0, 4)), Number(currentStreak.month.slice(5, 7)) - 1, 1)
    : null)
    ?.toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' }).toUpperCase() ?? '';
  const scrollKey = `competition-scroll:${location.search}`;

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(updates)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { replace: true });
  };

  useEffect(() => {
    let saveTimer: number | undefined;
    let restoreFrame: number | undefined;
    const saveScroll = () => {
      if (saveTimer !== undefined) return;
      saveTimer = window.setTimeout(() => {
        sessionStorage.setItem(scrollKey, String(window.scrollY));
        saveTimer = undefined;
      }, 120);
    };
    const savedScroll = sessionStorage.getItem(scrollKey);
    if (savedScroll !== null) {
      const scrollY = Number(savedScroll);
      if (Number.isFinite(scrollY)) {
        restoreFrame = requestAnimationFrame(() => {
          restoreFrame = requestAnimationFrame(() => window.scrollTo(0, scrollY));
        });
      }
    }
    window.addEventListener('scroll', saveScroll, { passive: true });
    return () => {
      if (saveTimer !== undefined) window.clearTimeout(saveTimer);
      if (restoreFrame !== undefined) window.cancelAnimationFrame(restoreFrame);
      sessionStorage.setItem(scrollKey, String(window.scrollY));
      window.removeEventListener('scroll', saveScroll);
    };
  }, [scrollKey]);

  const returnTo = `${location.pathname}${location.search}${location.hash}`;

  return (
    <div>
      <div className="flex items-center justify-between">
        <Badge className="py-1.5">
          <MapPin className="size-3" /> {monthName ? `BerserkGym · ${monthName}` : 'BerserkGym'}
        </Badge>
        <Select
          className="h-9 border-transparent bg-transparent"
          value={period}
          onChange={(v) => updateParams({ period: v })}
          options={[
            { value: 'MONTH', label: 'Por mes' },
            { value: 'ALL', label: 'Histórico total' },
          ]}
        />
      </div>
      <Segmented
        className="mt-4"
        value={board}
        onChange={(v) => updateParams({ tab: 'competition', board: v })}
        options={[
          { value: 'STRENGTH', label: 'Fuerza' },
          { value: 'VOLUME', label: 'Volumen' },
          { value: 'STREAK', label: 'Racha' },
        ]}
      />
      {board === 'STRENGTH' && (
        <label className="mt-4 block">
          <span className="mb-1.5 block text-xs font-semibold text-muted">Mejores marcas</span>
          <Select
            className="w-full"
            value={lift}
            onChange={(value) => updateParams({ lift: value || null })}
            options={[
              { value: '', label: LIFT_LABELS.TOTAL },
              { value: 'BENCH', label: LIFT_LABELS.BENCH },
              { value: 'SQUAT', label: LIFT_LABELS.SQUAT },
              { value: 'DEADLIFT', label: LIFT_LABELS.DEADLIFT },
            ]}
          />
        </label>
      )}
      {board === 'VOLUME' && period === 'MONTH' && (
        <label className="mt-4 block">
          <span className="mb-1.5 block text-xs font-semibold text-muted">Volumen del mes</span>
          <Input type="month" max={currentStreak?.month} value={month ?? ''} onChange={(event) => {
            if (event.target.value) updateParams({ month: event.target.value });
          }} />
        </label>
      )}
      {board === 'STREAK'
        ? <StreakBoard month={month} onMonthChange={(value) => updateParams({ month: value })} />
        : <RankingBoard type={board} period={period} month={month} lift={lift || undefined} onOpenChallenge={(id) => navigate(`/community/challenges/${id}`, { state: { returnTo } })} />}
    </div>
  );
}

function RankRow({ e, unit }: { e: LeaderboardEntry; unit: string }) {
  return (
    <div className={cx('card flex items-center gap-4 px-4 py-3', e.me && 'border-brand/60 bg-brand-soft')}>
      <span className={cx('display w-8 text-2xl', e.rank === 1 ? 'text-gold' : 'text-muted')}>{pad2(e.rank)}</span>
      <Avatar initials={e.user.initials} url={e.user.avatarUrl} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold">{e.user.nickname}</div>
        <div className="text-xs text-muted">{e.me ? 'Tú' : 'BerserkGym'}</div>
      </div>
      <span className="text-lg font-bold">
        {fmtNumber(e.value)} {unit}
      </span>
    </div>
  );
}

function RankingList({ data }: { data: Leaderboard }) {
  const showMe = data.me && !data.top.slice(0, 3).some((e) => e.me);
  return (
    <div className="space-y-2">
      {data.top.slice(0, 3).map((e) => (
        <RankRow key={e.user.id} e={e} unit={data.unit} />
      ))}
      {showMe && (
        <>
          <div className="py-1 text-center tracking-[0.4em] text-subtle">•••</div>
          <RankRow e={data.me!} unit={data.unit} />
        </>
      )}
      {!data.me && (
        <p className="pt-2 text-center text-xs text-muted">
          {data.period === 'MONTH'
            ? 'Aún no tienes registros en el mes seleccionado.'
            : 'Aún no tienes registros para aparecer en el histórico.'}
        </p>
      )}
    </div>
  );
}

function RankingBoard({
  type, period, month, lift, onOpenChallenge,
}: {
  type: LeaderboardType;
  period: 'MONTH' | 'ALL';
  month?: string;
  lift?: 'BENCH' | 'SQUAT' | 'DEADLIFT';
  onOpenChallenge: (id: number) => void;
}) {
  const { data, isLoading } = useLeaderboard(type, period, 10, month, lift);
  const streak = useLeaderboard('STREAK', 'MONTH');
  const { data: challenges } = useChallenges('MINE');
  const navigate = useNavigate();
  const meta = BOARD_META[type as Board];
  const active = challenges?.find((c) => c.status === 'ACTIVE' && c.joined);

  return (
    <>
      <div className="mb-1 mt-7 flex items-end justify-between">
        <h2 className="display text-[26px]">{meta.title}</h2>
        <span className="pb-1 text-xs text-muted">{data?.totalAthletes ?? '—'} atletas</span>
      </div>
      <p className="mb-4 text-xs text-muted">
        {type === 'STRENGTH' && lift ? `${LIFT_LABELS[lift]} · ${period === 'MONTH' ? 'mejor marca del mes' : 'mejor marca histórica'}` : meta.subtitle}
      </p>
      {isLoading || !data ? <Spinner /> : <RankingList data={data} />}

      {streak.data && (
        <button onClick={() => navigate('/community?tab=competition&board=STREAK')} className="card mt-5 flex w-full items-center gap-4 p-4 text-left">
          <Flame className="size-6 text-brand" />
          <div className="flex-1">
            <div className="font-semibold">Racha · {streak.data.me?.value ?? 0} días seguidos</div>
            <div className="text-xs text-muted">
              {streak.data.me ? `Puesto ${pad2(streak.data.me.rank)}` : 'Sin racha activa'}
              {streak.data.leader ? ` · Líder: ${streak.data.leader.user.nickname}, ${streak.data.leader.value} días` : ''}
            </div>
          </div>
          <ChevronRight className="size-5 text-subtle" />
        </button>
      )}

      {active && (
        <button onClick={() => onOpenChallenge(active.id)} className="card mt-4 block w-full p-5 text-left">
          <div className="flex items-center justify-between">
            <Badge tone="brand">
              <Swords className="size-3" /> Reto activo
            </Badge>
            <span className="text-xs text-muted">Hasta {fmtDate(active.endDate, { day: 'numeric', month: 'short' })}</span>
          </div>
          <h3 className="display mt-3 text-[28px]">{active.name}</h3>
          <div className="mt-2 flex justify-between text-xs">
            <span className="text-muted">
              {active.goalType === 'ONE_RM'
                ? `Mejor peso · ${active.exerciseName}: ${active.progressValue > 0 ? `${fmtNumber(active.progressValue)} ${active.unit}` : 'sin marca'}`
                : `${active.collective ? 'Progreso del grupo' : 'Tu progreso'}: ${fmtNumber(active.progressValue)} / ${fmtNumber(active.targetValue ?? 0)} ${active.unit}`}
            </span>
            <span className="font-bold text-gold">+{active.xpReward} XP</span>
          </div>
          {active.goalType !== 'ONE_RM' && <ProgressBar className="mt-2" value={active.progressPct} />}
          <div className="mt-3 text-xs text-muted">
            {active.myRank ? `Puesto ${active.myRank} de ${active.participants}` : ''} · Ya estás participando
          </div>
        </button>
      )}
    </>
  );
}

/** RF-10 / HU-08: racha actual, récord, congelador, calendario y ranking de consistencia. */
function StreakBoard({ month, onMonthChange }: { month?: string; onMonthChange: (month: string) => void }) {
  const { data, isLoading } = useStreak(month);
  const consistency = useLeaderboard('CONSISTENCY', 'MONTH', 3);
  if (isLoading || !data) return <Spinner />;

  const s = data.streak;
  const [y, m] = data.month.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const daysInMonth = new Date(y, m, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const active = new Set(data.activeDays);
  const todayIso = data.today;
  const shift = (n: number) => {
    const d = new Date(y, m - 1 + n, 1);
    onMonthChange(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}`);
  };

  return (
    <div className="mt-5 space-y-4">
      <div className="card relative overflow-hidden p-5">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider">
          <span className="text-muted">Racha actual</span>
          <span className={cx('flex items-center gap-1.5', s.current > 0 ? 'text-gold' : 'text-subtle')}>
            <span className="size-1.5 rounded-full bg-current" /> {s.current > 0 ? (s.activeToday ? 'En llamas' : 'Entrena hoy') : 'Apagada'}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <div>
            <div className="display text-[88px] leading-none">{s.current}</div>
            <div className="text-xl font-bold">Días seguidos</div>
          </div>
          <div className={cx('relative', s.current > 0 && 'animate-flicker')}>
            <Flame className={cx('size-28', s.current > 0 ? 'fill-brand text-brand drop-shadow-[0_0_24px_rgba(211,47,47,0.6)]' : 'text-surface-3')} strokeWidth={1} />
            {s.current > 0 && <Flame className="absolute bottom-1 left-1/2 size-14 -translate-x-1/2 fill-gold text-gold" strokeWidth={1} />}
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between rounded-xl bg-surface-2 px-4 py-3">
          <span className="flex items-center gap-2 font-semibold text-gold">
            <Trophy className="size-4" /> Récord: {s.best} días
          </span>
          <span className="text-xs uppercase text-subtle">Personal</span>
        </div>
      </div>

      <div className="card flex items-center gap-4 p-4">
        <ShieldCheck className={cx('size-6', s.restDaysAvailable > 0 ? 'text-[#8fd3ff]' : 'text-subtle')} />
        <div className="flex-1">
          <div className="font-semibold">
            {s.restDaysAvailable} {s.restDaysAvailable === 1 ? 'día de descanso disponible' : 'días de descanso disponibles'} esta semana
          </div>
          <div className="text-xs text-muted">
            {s.restDaysAvailable > 0
              ? `Puedes descansar hasta ${s.restDaysAvailable} ${s.restDaysAvailable === 1 ? 'día' : 'días'} más sin perder tu racha.`
              : 'Ya usaste tus 2 días de descanso; se renuevan cada lunes.'}
            {s.restDaysUsedThisWeek > 0 && ` Has usado ${s.restDaysUsedThisWeek} de 2.`}
          </div>
        </div>
        <Snowflake className={cx('size-5', s.restDaysAvailable > 0 ? 'text-[#8fd3ff]' : 'text-subtle')} />
      </div>

      <div className="card p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-2xl font-bold">Cada día cuenta</h3>
          <div className="flex items-center gap-1 text-sm text-muted">
            <button type="button" onClick={() => shift(-1)} className="grid size-11 place-items-center rounded-lg hover:bg-surface-2" aria-label="Mes anterior"><ChevronLeft className="size-4" /></button>
            <span>{fmtMonthYear(first)}</span>
            <button type="button" onClick={() => shift(1)} className="grid size-11 place-items-center rounded-lg hover:bg-surface-2" aria-label="Mes siguiente"><ChevronRight className="size-4" /></button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-xs text-muted">
          {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
            <span key={d}>{d}</span>
          ))}
          {Array.from({ length: offset }, (_, i) => (
            <span key={`e${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const iso = `${y}-${pad2(m)}-${pad2(i + 1)}`;
            const isToday = iso === todayIso;
            const future = parseDate(iso) > parseDate(todayIso);
            return (
              <span
                key={iso}
                className={cx(
                  'grid aspect-square place-items-center rounded-full text-sm',
                  active.has(iso) ? 'bg-brand font-semibold text-white' : isToday ? 'bg-gold font-semibold text-black' : future ? 'bg-surface-2/40 text-transparent' : 'bg-surface-2 text-subtle',
                )}
              >
                {i + 1}
              </span>
            );
          })}
        </div>
        <div className="mt-3 flex justify-between text-xs text-muted">
          <span>
            {data.activeDays.length} de {daysInMonth} días entrenados
          </span>
          <span className="flex gap-3">
            <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-brand" /> Entrenado</span>
            <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-gold" /> Hoy</span>
          </span>
        </div>
      </div>

      <div className="flex items-end justify-between pt-2">
        <h3 className="text-2xl font-bold">Ranking de consistencia</h3>
        <span className="pb-1 text-xs uppercase text-muted">Este mes</span>
      </div>
      {consistency.data && (
        <div className="space-y-3">
          {consistency.data.top.map((e) => (
            <div key={e.user.id} className="flex items-center gap-4">
              <span className={cx('display w-8 text-2xl', e.rank === 1 ? 'text-gold' : 'text-muted')}>{pad2(e.rank)}</span>
              <Avatar initials={e.user.initials} size="sm" ring={e.rank === 1 ? 'gold' : undefined} />
              <div className="flex-1 font-semibold">@{e.user.nickname}</div>
              <span className={cx('display text-3xl', e.rank === 1 && 'text-gold')}>{e.value}</span>
              <span className="text-xs text-muted">días</span>
            </div>
          ))}
          <div className="flex items-center justify-between rounded-xl bg-surface px-4 py-3 text-sm text-muted">
            <span>{consistency.data.me ? `Estás en el puesto #${consistency.data.me.rank}` : 'Aún no entras en el ranking'}</span>
            <span>Sigue escalando ↗</span>
          </div>
        </div>
      )}
    </div>
  );
}
