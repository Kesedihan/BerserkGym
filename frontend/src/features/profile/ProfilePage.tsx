import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Download, Dumbbell, LogOut, Plus, QrCode, SlidersHorizontal, TrendingUp } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMe, useProfile, usePublicProfile, useRanks, useStrength, useStreak, useTrainedExercises, useWeight } from '@/api/hooks';
import { AppHeader } from '@/components/layout/AppHeader';
import { ImageUploadField } from '@/components/ImageUpload';
import { RankBadge } from '@/components/RankBadge';
import { TrendChart } from '@/components/TrendChart';
import { Avatar, Button, cx, ErrorBox, Field, IconButton, Input, PageTitle, ProgressBar, Select, Sheet, SkeletonBlock } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { cacheExerciseImages, useExerciseImageCacheProgress } from '@/lib/exercise-image-cache';
import { useAuth } from '@/lib/auth-store';
import { fmtMonthYear, fmtNumber, pad2, parseDate } from '@/lib/format';
import { useLogout } from '@/lib/use-logout';
import type { Exercise, Me } from '@/types/api';
import { calculateAverageMuscleStrengthLevel, MUSCLE_STRENGTH_LEVELS } from '@/features/ranks/muscle-strength-levels';
import { ProfileConnectionsSheet, ProfileStories } from './ProfileSocial';
import { MuscleStrengthLevelsCard } from '@/features/ranks/MuscleStrengthLevelsCard';
import { WorkoutHistoryTab } from './WorkoutHistoryTab';

/** RF-13 / HU-06: estadísticas personales y evolución. */
export default function ProfilePage() {
  const { data: profile, isLoading, error } = useProfile();
  const publicProfile = usePublicProfile(profile?.user.id);
  const ranks = useRanks();
  const muscleAverage = useMemo(
    () => calculateAverageMuscleStrengthLevel(ranks.data?.muscles ?? [], profile?.weightKg),
    [ranks.data?.muscles, profile?.weightKg],
  );
  const [months, setMonths] = useState(3);
  const [settings, setSettings] = useState(false);
  const [view, setView] = useState<'workouts' | 'stats'>('workouts');
  const [connections, setConnections] = useState<'FRIENDS' | 'FOLLOWERS' | 'FOLLOWING' | null>(null);
  const navigate = useNavigate();
  const logout = useLogout();

  if (isLoading && !profile) return <ProfileLoadingSkeleton />;
  if (!profile) return <ErrorBox message={apiError(error).message} />;

  const lvl = profile.level;
  return (
    <div>
      <AppHeader
        action={
          <IconButton aria-label="Ajustes" onClick={() => setSettings(true)}>
            <SlidersHorizontal className="size-5" />
          </IconButton>
        }
      />
      <PageTitle title="Mi perfil" />

      <div className="card mt-5 p-4">
        <div className="flex items-center gap-4">
          <Avatar initials={profile.user.initials} url={profile.user.avatarUrl} size="xl" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-2xl font-bold">{profile.user.nickname}</div>
            <div className="truncate text-sm text-muted">{profile.user.fullName}</div>
            <div className="mt-1 text-sm font-bold uppercase text-gold">
              {lvl.title} · Nivel {pad2(lvl.level)}
            </div>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
          <span>{fmtNumber(lvl.xpToNext)} XP al siguiente nivel</span>
          <span>{fmtNumber(lvl.xpInLevel)} / {fmtNumber(lvl.xpPerLevel)}</span>
        </div>
        <ProgressBar className="mt-1.5" value={(lvl.xpInLevel / lvl.xpPerLevel) * 100} tone="gold" />
        {ranks.data ? (
          <div className="mt-3 flex items-center gap-2 border-t border-divider pt-3">
            {muscleAverage ? (
              <>
                <RankBadge rank={muscleAverage.badge} size={38} />
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">Rango muscular promedio</div>
                  <div className="break-words text-sm font-bold" style={{ color: muscleAverage.color }}>
                    {muscleAverage.levelTitle}
                  </div>
                  <div className="text-[10px] text-subtle">
                    Promedio {fmtNumber(muscleAverage.averageLevel, 1)} / {MUSCLE_STRENGTH_LEVELS.length} · {muscleAverage.groupCount} {muscleAverage.groupCount === 1 ? 'grupo' : 'grupos'} con registros
                  </div>
                </div>
              </>
            ) : (
              <div className="text-xs text-muted">Registra ejercicios para calcular tu rango muscular promedio.</div>
            )}
          </div>
        ) : ranks.isError ? (
          <div className="mt-3"><ErrorBox message={apiError(ranks.error).message} /></div>
        ) : null}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            [fmtNumber(profile.totalWorkouts), 'Entrenos totales'],
            [`${profile.streak.current} días`, 'Racha actual'],
            [profile.weightKg ? `${fmtNumber(profile.weightKg, 1)} kg` : '—', 'Peso actual'],
          ].map(([v, l]) => (
            <div key={l}>
              <div className="display text-3xl">{v}</div>
              <div className="text-xs text-muted">{l}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-divider pt-3">
          {([
            ['FRIENDS', profile.friends, 'Amigos'],
            ['FOLLOWERS', publicProfile.data?.followers ?? 0, 'Seguidores'],
            ['FOLLOWING', publicProfile.data?.following ?? 0, 'Siguiendo'],
          ] as const).map(([type, count, label]) => (
            <button key={type} type="button" onClick={() => setConnections(type)} className="text-left">
              <span className="display block text-2xl">{fmtNumber(count)}</span>
              <span className="text-xs text-muted">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <Button variant="secondary" size="md" block className="mt-3" icon={<QrCode className="size-4" />} onClick={() => navigate('/pass')}>
        Pase de ingreso
      </Button>

      <div className="mt-5 grid grid-cols-2 rounded-2xl border border-line bg-surface p-1">
        <button
          type="button"
          aria-pressed={view === 'workouts'}
          onClick={() => setView('workouts')}
          className={cx('flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition', view === 'workouts' ? 'bg-surface-3 text-ink' : 'text-muted')}
        >
          <Dumbbell className="size-5" /> Entrenos
        </button>
        <button
          type="button"
          aria-pressed={view === 'stats'}
          onClick={() => setView('stats')}
          className={cx('flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition', view === 'stats' ? 'bg-surface-3 text-ink' : 'text-muted')}
        >
          <TrendingUp className="size-5" /> Estadísticas
        </button>
      </div>

      <ProfileStories profileId={profile.user.id} owner canView />

      {view === 'workouts' ? (
        <section className="mt-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="display text-[26px]">Historial de entrenos</h2>
          </div>
          <WorkoutHistoryTab />
        </section>
      ) : (
        <>
          <div className="mb-3 mt-6 flex items-end justify-between">
            <h2 className="display text-[26px]">Mi evolución</h2>
            <div className="flex gap-1">
              {[1, 3, 6].map((m) => (
                <button key={m} onClick={() => setMonths(m)} className={cx('rounded-lg px-2.5 py-1 text-xs font-semibold', months === m ? 'bg-brand-soft text-[#ff8a80]' : 'text-subtle')}>
                  {m}M
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <MuscleStrengthLevelsCard
              muscleRanks={ranks.data?.muscles}
              bodyWeightKg={profile.weightKg}
              isLoading={ranks.isLoading}
              error={ranks.error}
            />
            <WeightCard months={months} />
            <StrengthCard months={months} />
          </div>

          <div className="mb-3 mt-8 flex items-end justify-between">
            <h2 className="display text-[26px]">Días en el gimnasio</h2>
            <span className="pb-1 text-xs text-muted">Calendario de visitas</span>
          </div>
          <ActivityCalendar />
        </>
      )}

      <ProfileConnectionsSheet
        profileId={profile.user.id}
        open={connections !== null}
        onClose={() => setConnections(null)}
        initialType={connections ?? 'FRIENDS'}
      />

      <SettingsSheet open={settings} onClose={() => setSettings(false)} onLogout={logout} />
    </div>
  );
}

export function WeightCard({ months, profileId }: { months: number; profileId?: number }) {
  const { data } = useWeight(months, profileId);
  const [adding, setAdding] = useState(false);
  const [value, setValue] = useState('');
  const qc = useQueryClient();
  const log = useMutation({
    mutationFn: () => api.post('/me/weight', { weightKg: Number(value) }),
    onSuccess: () => {
      setAdding(false);
      setValue('');
      ['weight', 'profile', 'me', 'ranks'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    },
  });

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <span className="font-semibold">Peso corporal</span>
        {!profileId && (
          <button onClick={() => setAdding(true)} className="text-brand" aria-label="Registrar peso">
            <Plus className="size-5" />
          </button>
        )}
      </div>
      <div className="mt-2 flex items-end justify-between">
        <span className="display text-4xl">{data?.currentKg ? `${fmtNumber(data.currentKg, 1)} kg` : '—'}</span>
        {data?.changeKg != null && (
          <span className="pb-1 text-sm text-[#ff6f61]">
            {data.changeKg > 0 ? '+' : data.changeKg < 0 ? '−' : ''}
            {fmtNumber(Math.abs(data.changeKg), 1)} kg desde el inicio
          </span>
        )}
      </div>
      <div className="mt-3">
        <TrendChart points={(data?.points ?? []).map((p) => ({ date: p.date, value: p.weightKg }))} color="#ff6f61" unit="kg" />
      </div>
      <div className="mt-1 text-xs text-subtle">
        Inicio: {data?.initialKg ?? '—'} kg{!profileId && ` · Altura: ${data?.heightCm ?? '—'} cm`}
      </div>
      <Sheet open={adding} onClose={() => setAdding(false)} title="Registrar peso" eyebrow="Hoy">
        <Field label="Peso actual (kg)">
          <div className="grid grid-cols-[44px_minmax(0,1fr)_44px] gap-2">
            <button
              type="button"
              className="grid h-14 place-items-center rounded-xl bg-surface-2 text-xl"
              aria-label="Restar 0,5 kg"
              onClick={() => {
                const base = value === '' ? data?.currentKg ?? 30 : Number(value);
                setValue(String(Math.max(30, Math.round((base - 0.5) * 10) / 10)));
              }}
            >
              −
            </button>
            <Input
              type="number"
              inputMode="decimal"
              min={30}
              max={300}
              step="0.1"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onBlur={(e) => {
                if (e.target.value !== '') setValue(String(Math.min(300, Math.max(30, Number(e.target.value)))));
              }}
              placeholder={data?.currentKg ? String(data.currentKg) : '77.2'}
              autoFocus
            />
            <button
              type="button"
              className="grid h-14 place-items-center rounded-xl bg-surface-2 text-xl"
              aria-label="Sumar 0,5 kg"
              onClick={() => {
                const base = value === '' ? data?.currentKg ?? 30 : Number(value);
                setValue(String(Math.min(300, Math.round((base + 0.5) * 10) / 10)));
              }}
            >
              +
            </button>
          </div>
        </Field>
        <ErrorBox message={log.error ? apiError(log.error).message : null} />
        <Button block className="mt-4" loading={log.isPending} disabled={!(Number(value) >= 30 && Number(value) <= 300)} onClick={() => log.mutate()}>
          Guardar
        </Button>
      </Sheet>
    </div>
  );
}

export function StrengthCard({ months, profileId }: { months: number; profileId?: number }) {
  const { data: exercises } = useTrainedExercises(profileId);
  const [exerciseId, setExerciseId] = useState<number>();
  useEffect(() => {
    if (!exerciseId && exercises?.length) {
      setExerciseId((exercises.find((e) => e.name === 'Press de banca') ?? exercises[0]).id);
    }
  }, [exercises, exerciseId]);
  const { data } = useStrength(exerciseId, months, profileId);
  const diff = data?.first != null && data?.last != null ? data.last - data.first : null;

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="shrink-0 font-semibold">Fuerza por ejercicio</span>
        {exercises?.length ? (
          <Select className="h-9 max-w-[55%] border-transparent bg-transparent" value={String(exerciseId ?? '')} onChange={(v) => setExerciseId(Number(v))} options={exercises.map((e) => ({ value: String(e.id), label: e.name }))} />
        ) : null}
      </div>
      <div className="mt-2 flex items-end justify-between">
        <span className="display text-4xl">{data?.last != null ? `${fmtNumber(data.last, 1)} kg` : '—'}</span>
        {diff != null && data?.first ? (
          <span className="pb-1 text-sm text-gold">
            {diff >= 0 ? '+' : '−'}
            {fmtNumber(Math.abs(diff), 1)} kg · {diff >= 0 ? '+' : '−'}
            {fmtNumber(Math.abs((diff / data.first) * 100))} %
          </span>
        ) : null}
      </div>
      <div className="mt-3">
        <TrendChart points={(data?.points ?? []).map((p) => ({ date: p.date, value: p.weightKg }))} color="#ffd700" unit="kg" />
      </div>
      <div className="mt-1 text-xs text-subtle">Mejor serie registrada · Peso de la barra incluido</div>
    </div>
  );
}

function ProfileLoadingSkeleton() {
  return (
    <div role="status" aria-label="Cargando perfil" aria-busy="true">
      <AppHeader action={<SkeletonBlock className="size-11 rounded-2xl" />} />
      <PageTitle title="Mi perfil" />
      <div className="card mt-6 p-5">
        <div className="flex items-start gap-4">
          <SkeletonBlock className="size-20 shrink-0 rounded-2xl" />
          <div className="min-w-0 flex-1 space-y-3">
            <SkeletonBlock className="h-6 w-2/3" />
            <SkeletonBlock className="h-4 w-1/2" />
            <SkeletonBlock className="h-4 w-2/5" />
          </div>
        </div>
        <div className="mt-5 flex justify-between">
          <SkeletonBlock className="h-3 w-1/3" />
          <SkeletonBlock className="h-3 w-1/4" />
        </div>
        <SkeletonBlock className="mt-2 h-2 w-full" />
        <div className="mt-5 grid grid-cols-3 gap-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="space-y-2">
              <SkeletonBlock className="h-8 w-3/4" />
              <SkeletonBlock className="h-3 w-full" />
            </div>
          ))}
        </div>
        <SkeletonBlock className="mt-5 h-11 w-full rounded-xl" />
      </div>
      <SkeletonBlock className="mt-4 h-14 w-full rounded-2xl" />
      <SkeletonBlock className="mt-5 h-14 w-full rounded-2xl" />
      <div className="card mt-5 space-y-4 p-4">
        <SkeletonBlock className="h-6 w-1/2" />
        <div className="grid grid-cols-3 gap-3">
          {Array.from({ length: 3 }, (_, index) => <SkeletonBlock key={index} className="aspect-square rounded-2xl" />)}
        </div>
      </div>
      <div className="card mt-5 space-y-4 p-4">
        <SkeletonBlock className="h-6 w-2/5" />
        <SkeletonBlock className="h-20 w-full" />
        <SkeletonBlock className="h-20 w-full" />
      </div>
    </div>
  );
}

function ActivityCalendar() {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  });
  const { data } = useStreak(month);
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const days = new Date(y, m, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const active = new Set(data?.activeDays ?? []);
  const shift = (n: number) => {
    const d = new Date(y, m - 1 + n, 1);
    setMonth(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}`);
  };

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <span className="font-semibold">{fmtMonthYear(first)}</span>
        <div className="flex gap-1 text-muted">
          <button onClick={() => shift(-1)} className="p-1" aria-label="Mes anterior"><ChevronLeft className="size-5" /></button>
          <button onClick={() => shift(1)} className="p-1" aria-label="Mes siguiente"><ChevronRight className="size-5" /></button>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-xs text-muted">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <span key={d}>{d}</span>)}
        {Array.from({ length: offset }, (_, i) => <span key={`o${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const iso = `${y}-${pad2(m)}-${pad2(i + 1)}`;
          const isToday = iso === data?.today;
          const future = data ? parseDate(iso) > parseDate(data.today) : false;
          return (
            <span
              key={iso}
              className={cx(
                'grid aspect-square place-items-center rounded-lg text-sm',
                active.has(iso) ? 'bg-brand font-semibold text-white' : isToday ? 'border border-ink bg-surface-2 font-semibold text-ink' : 'bg-surface-2 text-subtle',
                future && 'opacity-40',
              )}
            >
              {i + 1}
            </span>
          );
        })}
      </div>
      <div className="mt-3 flex justify-between text-xs text-muted">
        <span>{data?.activeDays.length ?? 0} días con visita o entreno</span>
      </div>
      {data && (
        <div className="mt-2 text-xs text-[#ff6f61]">
          Racha actual: {data.streak.current} días{data.streak.activeToday ? ' · ¡Hoy ya sumaste!' : ' · Hoy aún por conquistar'}
        </div>
      )}
    </div>
  );
}

function SettingsSheet({ open, onClose, onLogout }: { open: boolean; onClose: () => void; onLogout: () => void }) {
  const { data: me } = useMe();
  const { setUser } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    fullName: '', nickname: '', email: '', heightCm: '', birthYear: '', strengthReferenceSex: '', avatarUrl: '',
  });
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });
  const [imageDownloadError, setImageDownloadError] = useState<string | null>(null);
  const [catalogRequestPending, setCatalogRequestPending] = useState(false);
  const imageCacheProgress = useExerciseImageCacheProgress();

  useEffect(() => {
    if (me) setForm({
      fullName: me.user.fullName,
      nickname: me.user.nickname,
      email: me.email ?? '',
      heightCm: String(me.heightCm ?? ''),
      birthYear: String(me.birthYear ?? ''),
      strengthReferenceSex: me.strengthReferenceSex ?? '',
      avatarUrl: me.user.avatarUrl ?? '',
    });
  }, [me]);

  const save = useMutation({
    mutationFn: () => api.put<Me>('/me', {
      fullName: form.fullName,
      nickname: form.nickname,
      email: form.email,
      heightCm: form.heightCm ? Number(form.heightCm) : null,
      avatarUrl: form.avatarUrl,
      strengthReference: form.birthYear || form.strengthReferenceSex
        ? {
            birthYear: form.birthYear ? Number(form.birthYear) : null,
            sex: form.strengthReferenceSex || null,
          }
        : null,
    }).then((r) => r.data),
    onSuccess: (m) => {
      setUser(m.user);
      qc.invalidateQueries();
      onClose();
    },
  });
  const saveWhatsappConsent = useMutation({
    mutationFn: (enabled: boolean) => api.put<Me>('/me/whatsapp-consent', { enabled }).then((r) => r.data),
    onSuccess: (updated) => {
      qc.setQueryData(['me'], updated);
      qc.invalidateQueries({ queryKey: ['me'] });
    },
  });
  const changePwd = useMutation({ mutationFn: () => api.post('/me/password', pwd), onSuccess: () => setPwd({ currentPassword: '', newPassword: '' }) });
  const downloadExerciseCatalog = async () => {
    setImageDownloadError(null);
    setCatalogRequestPending(true);
    try {
      const { data: exercises } = await api.get<Exercise[]>('/exercises');
      const result = await cacheExerciseImages(exercises);
      if (result.failed) {
        setImageDownloadError(`No se pudieron guardar ${result.failed} de ${result.total} imágenes. Revisa la conexión y vuelve a intentarlo.`);
      }
    } catch (downloadError) {
      setImageDownloadError(apiError(downloadError).message);
    } finally {
      setCatalogRequestPending(false);
    }
  };
  const heightIsValid = !form.heightCm || (Number(form.heightCm) >= 100 && Number(form.heightCm) <= 250);
  const adjustHeight = (delta: number) => {
    const base = form.heightCm ? Number(form.heightCm) : me?.heightCm ?? 175;
    setForm({ ...form, heightCm: String(Math.min(250, Math.max(100, base + delta))) });
  };

  return (
    <Sheet open={open} onClose={onClose} title="Tu cuenta" eyebrow="Ajustes">
      <div className="space-y-4">
        <ImageUploadField
          label="Foto de perfil"
          value={form.avatarUrl || null}
          onChange={(avatarUrl) => setForm({ ...form, avatarUrl: avatarUrl ?? '' })}
          maxBytes={100_000}
          maxDimension={512}
        />
        <section className="rounded-xl border border-line bg-surface-2 p-3">
          <div className="font-semibold">Catálogo de ejercicios</div>
          <p className="mt-1 text-xs text-muted">Guarda las imágenes en este dispositivo para consultarlas sin conexión.</p>
          <Button
            type="button"
            variant="secondary"
            size="md"
            block
            className="mt-3"
            loading={catalogRequestPending || imageCacheProgress.status === 'downloading'}
            disabled={catalogRequestPending || imageCacheProgress.status === 'downloading'}
            icon={<Download className="size-4" />}
            onClick={() => void downloadExerciseCatalog()}
          >
            {catalogRequestPending ? 'Preparando catálogo…' : imageCacheProgress.status === 'downloading' ? 'Descargando imágenes…' : 'Descargar catálogo offline'}
          </Button>
          {imageCacheProgress.status !== 'idle' && (
            <div className="mt-3" role="status" aria-live="polite">
              <p className="mb-2 text-xs text-muted">
                {imageCacheProgress.status === 'downloading'
                  ? `Progreso: ${imageCacheProgress.completed} de ${imageCacheProgress.total} imágenes`
                  : imageCacheProgress.failed
                    ? `${imageCacheProgress.downloaded} descargadas · ${imageCacheProgress.cached} ya guardadas · ${imageCacheProgress.failed} con error`
                    : `Catálogo disponible offline · ${imageCacheProgress.total} imágenes`}
              </p>
              <ProgressBar value={imageCacheProgress.total ? imageCacheProgress.completed / imageCacheProgress.total * 100 : 100} />
            </div>
          )}
          <ErrorBox message={imageDownloadError} />
        </section>
        <Field label="Nombre"><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></Field>
        <Field label="Apodo público"><Input value={form.nickname} onChange={(e) => setForm({ ...form, nickname: e.target.value })} /></Field>
        <Field label="Correo (opcional)"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="Altura (cm)" hint="Ajusta en pasos de 1 cm; debe estar entre 100 y 250 cm.">
          <div className="grid grid-cols-[44px_minmax(0,1fr)_44px] gap-2">
            <button type="button" className="grid h-14 place-items-center rounded-xl bg-surface-2 text-xl" aria-label="Restar un centímetro" onClick={() => adjustHeight(-1)}>−</button>
            <Input
              type="number"
              inputMode="numeric"
              min={100}
              max={250}
              step={1}
              value={form.heightCm}
              onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
              onBlur={(e) => {
                if (e.target.value !== '') setForm((current) => ({ ...current, heightCm: String(Math.min(250, Math.max(100, Number(e.target.value)))) }));
              }}
              placeholder="175"
            />
            <button type="button" className="grid h-14 place-items-center rounded-xl bg-surface-2 text-xl" aria-label="Sumar un centímetro" onClick={() => adjustHeight(1)}>+</button>
          </div>
          {!heightIsValid && <p className="mt-1 text-xs text-danger">Ingresa una altura entre 100 y 250 cm.</p>}
        </Field>
        <div className="border-t border-divider pt-4">
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-1 size-4 accent-[#d32f2f]"
              checked={me?.whatsappOptIn ?? false}
              disabled={saveWhatsappConsent.isPending}
              onChange={(e) => saveWhatsappConsent.mutate(e.target.checked)}
            />
            <span>
              Recibir por WhatsApp recordatorios de mi plan y confirmaciones de renovación.
              Puedes retirar tu consentimiento cuando quieras.
            </span>
          </label>
          <ErrorBox message={saveWhatsappConsent.error ? apiError(saveWhatsappConsent.error).message : null} />
        </div>
        <div className="border-t border-divider pt-4">
          <div className="mb-1 font-semibold">Referencia de fuerza (opcional)</div>
          <p className="mb-3 text-xs text-muted">
            Se usa solo para comparar tus levantamientos con competidores de edad, peso y categoría similares. No se publica.
            La estatura no forma parte de este cálculo.
          </p>
          <div className="space-y-3">
            <Field label="Año de nacimiento">
              <Input type="number" min="1900" max={new Date().getFullYear()} value={form.birthYear} onChange={(e) => setForm({ ...form, birthYear: e.target.value })} placeholder="1995" />
            </Field>
            <Field label="Categoría de referencia">
              <Select
                value={form.strengthReferenceSex}
                onChange={(value) => setForm({ ...form, strengthReferenceSex: value })}
                options={[
                  { value: 'M', label: 'Masculina (M)' },
                  { value: 'F', label: 'Femenina (F)' },
                ]}
              />
            </Field>
          </div>
        </div>
        <ErrorBox message={save.error ? apiError(save.error).message : null} />
        <Button block loading={save.isPending} disabled={!heightIsValid} onClick={() => save.mutate()}>Guardar cambios</Button>

        <div className="border-t border-divider pt-4">
          <div className="mb-3 font-semibold">Cambiar contraseña</div>
          <div className="space-y-3">
            <Input type="password" placeholder="Contraseña actual" value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} />
            <Input type="password" placeholder="Nueva contraseña" value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} />
            <ErrorBox message={changePwd.error ? apiError(changePwd.error).fields?.newPassword ?? apiError(changePwd.error).message : null} />
            {changePwd.isSuccess && <p className="text-sm text-ok">Contraseña actualizada.</p>}
            <Button variant="secondary" size="md" block loading={changePwd.isPending} disabled={!pwd.currentPassword || !pwd.newPassword} onClick={() => changePwd.mutate()}>
              Actualizar contraseña
            </Button>
          </div>
        </div>
        <Button
          variant="danger"
          size="md"
          block
          icon={<LogOut className="size-4" />}
          onClick={onLogout}
        >
          Cerrar sesión
        </Button>
      </div>
    </Sheet>
  );
}
