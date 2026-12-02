import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Timer, Trash2, Users } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useChallenge } from '@/api/hooks';
import { BackBar, getReturnTo } from '@/components/layout/AppHeader';
import { Avatar, Badge, Button, cx, ErrorBox, ProgressBar, Spinner } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import { fmtDate, fmtNumber, pad2, timeLeft } from '@/lib/format';
import { GOAL_LABEL } from '@/lib/labels';

export default function ChallengeDetailPage() {
  const id = Number(useParams().id);
  const { data, isLoading, error } = useChallenge(id);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const me = useAuth((s) => s.user);
  const returnTo = getReturnTo(location.state, me?.role === 'ADMIN' ? '/admin/challenges' : '/community?tab=challenges');
  const toggle = useMutation({
    mutationFn: (join: boolean) => (join ? api.post(`/challenges/${id}/join`) : api.delete(`/challenges/${id}/join`)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['challenge', id] });
      qc.invalidateQueries({ queryKey: ['challenges'] });
    },
  });

  const remove = useMutation({
    mutationFn: () => api.delete(`/challenges/${id}`),
    onSuccess: () => {
      qc.removeQueries({ queryKey: ['challenge', id] });
      qc.invalidateQueries({ queryKey: ['challenges'] });
      navigate(returnTo, { replace: true });
    },
  });

  if (isLoading) return <Spinner />;
  if (error || !data) return <ErrorBox message={apiError(error).message} />;
  const c = data.challenge;
  const canDelete = !!me && (me.role === 'ADMIN' || me.id === c.creator.id);

  return (
    <div className="pb-8">
      <BackBar label={c.official ? 'Reto oficial' : 'Reto comunitario'} fallbackTo={returnTo} />
      <Badge tone={c.official ? 'gold' : 'neutral'}>{GOAL_LABEL[c.goalType].title}</Badge>
      <h1 className="display mt-3 text-[44px]">{c.name}</h1>
      {c.description && <p className="mt-2 text-muted">{c.description}</p>}

      <div className="card mt-6 p-5">
        {c.goalType === 'ONE_RM' ? (
          <div>
            <div className="text-xs text-muted">Mejor peso registrado · {c.exerciseName}</div>
            <div className="text-2xl font-bold">
              {c.progressValue > 0 ? fmtNumber(c.progressValue) : 'Sin marca'} {c.progressValue > 0 ? c.unit : ''}
            </div>
            {data.ranking[0] && (
              <p className="mt-2 text-sm text-muted">
                Líder: {data.ranking[0].user.nickname} · {fmtNumber(data.ranking[0].progress)} {c.unit}
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-xs text-muted">{c.collective ? 'Progreso compartido' : 'Tu progreso'}</div>
                <div className="text-2xl font-bold">
                  {fmtNumber(c.progressValue)} / {fmtNumber(c.targetValue ?? 0)} <span className="text-sm uppercase">{c.unit}</span>
                </div>
              </div>
              <span className="display text-4xl text-gold">{fmtNumber(c.progressPct, 1)}%</span>
            </div>
            <ProgressBar className="mt-3 h-2" value={c.progressPct} marker />
          </>
        )}
        <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
          <div>
            <div className="text-muted">Termina</div>
            <div className="font-semibold">{fmtDate(c.endDate, { day: 'numeric', month: 'short' })}</div>
          </div>
          <div>
            <div className="flex items-center gap-1 text-muted"><Timer className="size-3.5" /> Tiempo</div>
            <div className="font-semibold">
              {c.status === 'FINISHED' ? 'Finalizado' : c.status === 'UPCOMING' ? 'Próximo' : timeLeft(c.endsAt).replace('Quedan ', '')}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1 text-muted"><Users className="size-3.5" /> Atletas</div>
            <div className="font-semibold">{c.participants}</div>
          </div>
        </div>
        {c.collective && c.joined && (
          <p className="mt-4 text-xs text-muted">
            {c.status === 'FINISHED' ? 'Tu resultado final' : 'Tu aporte'}: {fmtNumber(c.myProgress ?? 0)} {c.unit} · Puesto {c.myRank} de {c.participants}
          </p>
        )}
        {c.status === 'FINISHED' && c.joined && !c.collective && (
          <p className="mt-4 text-xs text-muted">
            {c.goalType === 'ONE_RM'
              ? `Resultado final: ${fmtNumber(c.myProgress ?? 0)} ${c.unit} · Puesto ${c.myRank ?? '—'} de ${c.participants}`
              : `Resultado final: ${fmtNumber(c.myProgress ?? 0)} / ${fmtNumber(c.targetValue ?? 0)} ${c.unit} · ${c.myCompleted ? 'Conquistado' : 'No completado'}${c.myRank != null ? ` · Puesto ${c.myRank} de ${c.participants}` : ''}`}
          </p>
        )}
        {c.status !== 'FINISHED' && (
          <Button
            block
            className="mt-5"
            variant={c.joined ? 'secondary' : 'primary'}
            loading={toggle.isPending}
            onClick={() => toggle.mutate(!c.joined)}
            icon={c.joined ? <Check className="size-4" /> : undefined}
          >
            {c.joined ? 'Participando · Salir del reto' : c.goalType === 'ONE_RM' ? 'Unirme al reto' : `Unirme · +${c.xpReward} XP`}
          </Button>
        )}
      </div>

      <h2 className="display mb-3 mt-8 text-[26px]">Clasificación</h2>
      {!c.collective && (
        <p className="mb-3 text-xs text-muted">
          XP extra al finalizar: 1.º +100 · 2.º +75 · 3.º +50 · resto que complete +25.
        </p>
      )}
      <div className="space-y-2">
        {data.ranking.map((p) => (
          <div key={p.user.id} className="card flex items-center gap-4 px-4 py-3">
            <span className={cx('display w-8 text-2xl', p.rank === 1 ? 'text-gold' : 'text-muted')}>{pad2(p.rank)}</span>
            <Avatar initials={p.user.initials} size="sm" />
            <span className="flex-1 truncate font-semibold">{p.user.nickname}</span>
            {p.completed && <Check className="size-4 text-gold" />}
            <span className="font-bold">
              {fmtNumber(p.progress)} {c.unit}
            </span>
            {c.status === 'FINISHED' && p.placementXp > 0 && (
              <span className="rounded-md bg-gold/10 px-2 py-1 text-xs font-semibold text-gold">+{p.placementXp} XP</span>
            )}
          </div>
        ))}
        {!data.ranking.length && <p className="text-sm text-muted">Aún no hay participantes. ¡Sé el primero!</p>}
      </div>

      {canDelete && (
        <>
          <Button
            variant="danger"
            block
            className="mt-8"
            loading={remove.isPending}
            onClick={() => window.confirm('¿Eliminar este reto? Se perderá el progreso de todos los participantes.') && remove.mutate()}
            icon={<Trash2 className="size-4" />}
          >
            Eliminar reto
          </Button>
          <ErrorBox message={remove.error ? apiError(remove.error).message : null} />
        </>
      )}
    </div>
  );
}
