import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, Check, Plus, Timer, Users, Zap } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useChallenges } from '@/api/hooks';
import { useAuth } from '@/lib/auth-store';
import { Avatar, Button, cx, EmptyState, ErrorBox, PhotoBackdrop, ProgressBar, Segmented, Spinner } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { fmtDate, fmtNumber, timeLeft } from '@/lib/format';
import type { ChallengeDto } from '@/types/api';
import { CreateChallengeSheet } from './CreateChallengeSheet';

export function ChallengesTab() {
  const { user } = useAuth();
  const canCreateOfficial = user?.role === 'ADMIN' || user?.role === 'TRAINER';
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}${location.hash}`;
  const [scope, setScope] = useState<'ALL' | 'OFFICIAL' | 'COMMUNITY'>('ALL');
  const [view, setView] = useState<'ACTIVE' | 'HISTORY'>('ACTIVE');
  const { data, isLoading, error } = useChallenges(
    scope,
    view === 'HISTORY' ? 'FINISHED' : 'ACTIVE',
  );
  const visibleChallenges = data ?? [];
  const [creating, setCreating] = useState(false);

  return (
    <div className="relative">
      <Segmented
        value={view}
        onChange={setView}
        options={[
          { value: 'ACTIVE', label: 'Activos' },
          { value: 'HISTORY', label: 'Mi historial' },
        ]}
      />
      <div className="mt-4">
      <Segmented
        value={scope}
        onChange={setScope}
        options={[
          { value: 'ALL', label: 'Todos' },
          { value: 'OFFICIAL', label: 'Oficiales' },
          { value: 'COMMUNITY', label: 'Comunitarios' },
        ]}
      />
      </div>
      <div className="mb-1 mt-7 flex items-end justify-between">
        <h2 className="display text-[26px]">{view === 'HISTORY' ? 'Historial de retos' : 'Retos activos'}</h2>
        <span className="rounded-lg bg-surface-2 px-2 py-1 text-[10px] font-bold uppercase text-muted">
          {visibleChallenges.length} {view === 'HISTORY' ? 'finalizados' : 'retos'}
        </span>
      </div>
      <p className="mb-4 text-xs text-muted">
        {view === 'HISTORY' ? 'Consulta los resultados y la clasificación de los retos finalizados que tienes permiso para ver.' : 'Supera tus límites y compite con tu equipo.'}
      </p>

      {isLoading ? (
        <Spinner />
      ) : error ? (
        <ErrorBox message={apiError(error).message} />
      ) : !visibleChallenges.length ? (
        <EmptyState
          title={view === 'HISTORY'
            ? scope === 'ALL' ? 'Sin retos finalizados' : `Sin retos ${scope === 'OFFICIAL' ? 'oficiales' : 'comunitarios'} finalizados`
            : scope === 'OFFICIAL' ? 'Sin retos oficiales ahora' : 'Nadie ha lanzado un reto aún'}
          text={view === 'HISTORY'
            ? 'Los retos finalizados aparecerán aquí según su visibilidad.'
            : scope === 'COMMUNITY' ? 'Sé el primero: crea un reto y despierta a tu comunidad.' : 'Tu gimnasio publicará aquí sus próximos retos.'}
          action={view === 'HISTORY'
            ? <Button variant="secondary" onClick={() => setView('ACTIVE')}>Ver retos activos</Button>
            : undefined}
        />
      ) : (
        <div className="space-y-4">
          {visibleChallenges.map((c) => (
            <ChallengeCard key={c.id} c={c} returnTo={returnTo} />
          ))}
        </div>
      )}

      {view === 'ACTIVE' && <div className="pointer-events-none sticky bottom-24 z-10 mt-6 flex justify-end lg:bottom-6">
        <button
          onClick={() => setCreating(true)}
          className="pointer-events-auto flex h-14 items-center gap-2 rounded-full bg-brand px-6 font-semibold shadow-[var(--shadow-glow)] ring-1 ring-gold/70 transition active:scale-95"
        >
          <Plus className="size-5 text-gold" /> {canCreateOfficial ? 'Crear Reto Oficial' : 'Crear Reto'}
        </button>
      </div>}
      <CreateChallengeSheet
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={() => setScope(canCreateOfficial ? 'OFFICIAL' : 'COMMUNITY')}
      />
    </div>
  );
}

export function ChallengeCard({ c, returnTo }: { c: ChallengeDto; returnTo: string }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const join = useMutation({
    mutationFn: () => api.post(`/challenges/${c.id}/join`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['challenges'] }),
  });
  const finalResult = c.goalType === 'ONE_RM'
    ? c.myRank != null ? `Puesto ${c.myRank}` : 'Participación finalizada'
    : `${c.myCompleted ? 'Conquistado' : 'No completado'}${c.myRank != null ? ` · Puesto ${c.myRank}` : ''}`;

  return (
    <article className="card overflow-hidden">
      <button onClick={() => navigate(`/community/challenges/${c.id}`, { state: { returnTo } })} className="relative block h-44 w-full text-left sm:h-52">
        <PhotoBackdrop url={c.imageUrl} seed={c.id + 1} fit="contain" />
        <div className="relative flex h-full flex-col justify-between p-4">
          <div className="flex justify-between">
            <span className={cx('flex items-center gap-1.5 rounded-lg bg-black/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur', c.official ? 'text-gold' : 'text-ink')}>
              <BadgeCheck className="size-3.5" /> {c.official ? 'Reto oficial' : c.visibility === 'FRIENDS' ? 'Solo amigos' : 'Reto comunitario'}
            </span>
            {c.goalType !== 'ONE_RM' && (
              <span className="flex items-center gap-1 text-sm font-bold text-gold">
                <Zap className="size-4 fill-gold" /> +{c.xpReward} XP
              </span>
            )}
          </div>
          <div>
            <h3 className="text-[26px] font-bold leading-tight">{c.name}</h3>
            {c.description && <p className="text-sm text-muted">{c.description}</p>}
          </div>
        </div>
      </button>
      <div className="p-4">
        {c.goalType === 'ONE_RM' ? (
          <div className="text-lg">
            <span className="block text-xs text-muted">Tu mejor peso registrado · {c.exerciseName}</span>
            <span className="font-bold">{c.progressValue > 0 ? fmtNumber(c.progressValue) : 'Sin marca'} {c.progressValue > 0 ? c.unit : ''}</span>
          </div>
        ) : (
          <>
            <div className="flex items-end justify-between">
              <span className="text-lg">
                {fmtNumber(c.progressValue)} / {fmtNumber(c.targetValue ?? 0)} <span className="text-sm uppercase">{c.unit}</span>
              </span>
              <span className="display text-3xl text-gold">{fmtNumber(c.progressPct, 1)}%</span>
            </div>
            <ProgressBar className="mt-2 h-2" value={c.progressPct} marker />
          </>
        )}
        <div className="mt-3 flex justify-between text-sm text-muted">
          <span className="flex items-center gap-1.5">
            <Timer className="size-4" /> {c.status === 'FINISHED' ? `Finalizó ${fmtDate(c.endDate)}` : c.status === 'UPCOMING' ? 'Próximamente' : timeLeft(c.endsAt)}
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="size-4" /> {c.participants} participantes
          </span>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-divider pt-4">
          <span className="flex items-center gap-2 text-sm text-muted">
            <Avatar initials={c.creator.initials} size="sm" /> Creado por @{c.creator.nickname}
          </span>
          {c.joined ? (
            <span className="flex items-center gap-1.5 rounded-lg bg-brand-soft px-3 py-1.5 text-sm font-semibold">
              <Check className="size-4" /> {c.status === 'FINISHED' ? finalResult : c.myCompleted ? 'Conquistado' : 'Participando'}
            </span>
          ) : c.status === 'FINISHED' ? (
            <button
              onClick={() => navigate(`/community/challenges/${c.id}`, { state: { returnTo } })}
              className="rounded-lg border border-line px-4 py-1.5 text-sm font-semibold text-muted"
            >
              Ver clasificación
            </button>
          ) : (
            <button
              onClick={() => join.mutate()}
              disabled={join.isPending}
              className="rounded-lg border border-gold/70 bg-brand px-4 py-1.5 text-sm font-semibold disabled:opacity-50"
            >
              Unirme
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
