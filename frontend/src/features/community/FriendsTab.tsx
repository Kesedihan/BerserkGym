import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Clock, Heart, MessageCircle, Search, Send, UserPlus, Users, X } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAthleteSearch, useFeed, useFriendRankComparison, useFriends } from '@/api/hooks';
import { BodyMap, muscleVisibleOnSide } from '@/components/BodyMap';
import { Avatar, Button, cx, EmptyState, ErrorBox, Input, Segmented, Spinner } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import { fmtKg, fmtNumber, timeAgo } from '@/lib/format';
import { MUSCLE_LABEL } from '@/lib/labels';
import type { AthleteResult, CommentDto, FeedItem, MuscleGroup, OverallRank, RankComparison } from '@/types/api';

const noop = () => {};

export function FriendsTab() {
  const [athleteQuery, setAthleteQuery] = useState('');
  const [activityQuery, setActivityQuery] = useState('');
  const [section, setSection] = useState<'ACTIVITY' | 'FRIENDS'>('ACTIVITY');
  const [actionError, setActionError] = useState<string | null>(null);
  const deferredAthleteQuery = useDeferredValue(athleteQuery);
  const deferredActivityQuery = useDeferredValue(activityQuery);
  const search = useAthleteSearch(deferredAthleteQuery);
  const { data: friends } = useFriends();
  const { data: feed, isLoading } = useFeed();
  const feedQuery = deferredActivityQuery.trim().toLocaleLowerCase('es-CO');
  const visibleFeed = feed?.filter((item) =>
    !feedQuery || `${item.author.nickname} ${item.author.fullName}`.toLocaleLowerCase('es-CO').includes(feedQuery),
  ) ?? [];
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}${location.hash}`;
  const [compareFriendId, setCompareFriendId] = useState<number | null>(null);
  const comparison = useFriendRankComparison(compareFriendId);
  const compareFriend = friends?.friends.find((f) => f.user.id === compareFriendId)?.user;
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['friends'] });
    qc.invalidateQueries({ queryKey: ['athletes'] });
    qc.invalidateQueries({ queryKey: ['feed'] });
  };
  const request = useMutation({
    mutationFn: (id: number) => api.post(`/friends/requests/${id}`),
    onMutate: () => setActionError(null),
    onSuccess: refresh,
    onError: (error) => setActionError(apiError(error).message),
  });
  const accept = useMutation({
    mutationFn: (id: number) => api.post(`/friends/${id}/accept`),
    onMutate: () => setActionError(null),
    onSuccess: refresh,
    onError: (error) => setActionError(apiError(error).message),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/friends/${id}`),
    onMutate: () => setActionError(null),
    onSuccess: refresh,
    onError: (error) => setActionError(apiError(error).message),
  });

  const invite = async () => {
    const data = { title: 'BerserkGym', text: 'Entrena conmigo en BerserkGym y compitamos en los retos 💪', url: window.location.origin };
    if (navigator.share) await navigator.share(data).catch(() => undefined);
    else await navigator.clipboard?.writeText(`${data.text} ${data.url}`);
  };

  const RelationButton = ({ r }: { r: AthleteResult }) => {
    if (r.relation === 'FRIEND') return <span className="flex items-center gap-1 text-xs text-ok"><Check className="size-4" /> Amigos</span>;
    if (r.relation === 'PENDING_OUTGOING') return <span className="flex items-center gap-1 text-xs text-muted"><Clock className="size-4" /> Enviada</span>;
    if (r.relation === 'PENDING_INCOMING')
      return <Button size="sm" onClick={() => accept.mutate(r.friendshipId!)}>Aceptar</Button>;
    return (
      <Button size="sm" variant="outline" onClick={() => request.mutate(r.user.id)} icon={<UserPlus className="size-3.5" />}>
        Agregar
      </Button>
    );
  };

  return (
    <div>
      <Segmented
        className="mb-4"
        value={section}
        onChange={setSection}
        options={[
          { value: 'ACTIVITY', label: 'Actividad' },
          { value: 'FRIENDS', label: 'Amigos' },
        ]}
      />
      {section === 'FRIENDS' && (
        <>
      <label className="block">
        <span className="mb-1.5 block text-xs font-semibold text-muted">Buscar atletas</span>
        <Input icon={<Search className="size-5" />} placeholder="Nombre o apodo" value={athleteQuery} onChange={(e) => setAthleteQuery(e.target.value)} />
      </label>
      {search.error && <ErrorBox message={apiError(search.error).message} />}
      {actionError && <ErrorBox message={actionError} />}

      {athleteQuery.trim().length >= 2 ? (
        <div className="card mt-3 divide-y divide-divider">
          {search.isLoading ? (
            <Spinner className="py-6" />
          ) : !search.data?.length ? (
            <div className="p-4 text-sm text-muted">Nadie con ese nombre o apodo.</div>
          ) : (
            search.data.map((r) => (
              <div key={r.user.id} className="flex items-center gap-3 p-3">
                <Link to={`/users/${r.user.id}`} state={{ returnTo }} aria-label={`Ver perfil de ${r.user.nickname}`} className="grid size-11 shrink-0 place-items-center">
                  <Avatar initials={r.user.initials} url={r.user.avatarUrl} size="sm" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/users/${r.user.id}`} state={{ returnTo }} className="block truncate font-semibold">{r.user.nickname}</Link>
                  <Link to={`/users/${r.user.id}`} state={{ returnTo }} className="block truncate text-xs text-muted">{r.user.fullName}</Link>
                </div>
                <RelationButton r={r} />
              </div>
            ))
          )}
        </div>
      ) : (
        <>
          <div className="no-scrollbar mt-5 flex gap-4 overflow-x-auto pb-1">
            {friends?.friends.map((f) => (
              <button
                key={f.friendshipId}
                onClick={() => setCompareFriendId(f.user.id)}
                className="flex w-20 shrink-0 flex-col items-center gap-1.5"
              >
                <Avatar initials={f.user.initials} url={f.user.avatarUrl} />
                <span className="w-full truncate text-center text-xs text-muted">{f.user.nickname.split(' ')[0]}</span>
                <span className="text-[10px] text-brand">Comparar</span>
              </button>
            ))}
            <button onClick={invite} className="flex w-14 shrink-0 flex-col items-center gap-1.5 ml-auto">
              <span className="grid size-11 place-items-center rounded-xl border border-line bg-surface text-[#ff6f61]">
                <UserPlus className="size-5" />
              </span>
              <span className="text-xs text-muted">Invitar</span>
            </button>
          </div>

          {compareFriendId !== null && (
            <section className="card mt-4 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">Comparar rangos{compareFriend ? ` con ${compareFriend.nickname}` : ''}</h2>
                  <p className="mt-0.5 text-xs text-subtle">Comparación privada entre amistades aceptadas.</p>
                </div>
                <button type="button" onClick={() => setCompareFriendId(null)} className="min-h-11 px-2 text-xs text-muted">Cerrar</button>
              </div>
              {comparison.isLoading ? <Spinner className="py-4" /> : null}
              {comparison.error && <ErrorBox message={apiError(comparison.error).message} />}
              {comparison.data && <RankComparisonPanel comparison={comparison.data} friendName={compareFriend?.nickname ?? 'Amigo'} />}
            </section>
          )}

          {!!friends?.incoming.length && (
            <div className="card mt-4 divide-y divide-divider border-brand/30">
              {friends.incoming.map((r) => (
                <div key={r.id} className="flex items-center gap-3 p-3">
                  <Avatar initials={r.user.initials} size="sm" />
                  <div className="min-w-0 flex-1 text-sm">
                    <span className="font-semibold">{r.user.nickname}</span> <span className="text-muted">quiere ser tu amigo</span>
                  </div>
                  <button type="button" onClick={() => remove.mutate(r.id)} className="grid size-11 shrink-0 place-items-center rounded-lg bg-surface-2 text-muted" aria-label="Rechazar">
                    <X className="size-4" />
                  </button>
                  <button type="button" onClick={() => accept.mutate(r.id)} className="grid size-11 shrink-0 place-items-center rounded-lg bg-brand text-white" aria-label="Aceptar">
                    <Check className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
        </>
      )}

      {section === 'ACTIVITY' && (
        <>
      <div className="mb-3 mt-4 flex items-end justify-between">
        <h2 className="display text-2xl">Actividad</h2>
      </div>
      <label className="mb-4 block">
        <span className="mb-1.5 block text-xs font-semibold text-muted">Filtrar actividad</span>
        <Input icon={<Search className="size-5" />} placeholder="Nombre o apodo" value={activityQuery} onChange={(e) => setActivityQuery(e.target.value)} />
      </label>
      {isLoading ? (
        <Spinner />
      ) : !visibleFeed.length ? (
        <EmptyState
          icon={<Users className="size-6" />}
          title={feedQuery ? 'Sin publicaciones coincidentes' : 'Tu muro está vacío'}
          text={feedQuery ? 'No hay actividad reciente de ese usuario en tu muro.' : 'Agrega amigos o sigue atletas para ver su actividad aquí.'}
        />
      ) : (
        <div className="space-y-4">
          {visibleFeed.map((item, i) => (
            <FeedCard key={item.id} item={item} expanded={i === 0} returnTo={returnTo} />
          ))}
        </div>
      )}
        </>
      )}
    </div>
  );
}

function RankComparisonPanel({ comparison, friendName }: { comparison: RankComparison; friendName: string }) {
  const rankLabel = (rank: OverallRank) => rank.name
    ? `${rank.name}${rank.sublevel ? ` ${rank.sublevel}` : ''}`
    : 'Sin rango';
  const friendMuscles = new Map(comparison.friendMuscles.map((rank) => [rank.muscle, rank]));

  return (
    <div className="mt-3">
      <div className="grid grid-cols-2 gap-2">
        {[{ name: 'Tú', rank: comparison.mine }, { name: friendName, rank: comparison.friend }].map(({ name, rank }) => (
          <div key={name} className="rounded-xl bg-surface-2 p-3">
            <div className="truncate text-xs text-muted">{name}</div>
            <div className="display mt-1 text-xl text-gold">{rankLabel(rank)}</div>
            <div className="mt-0.5 text-[11px] text-subtle">
              {rank.status === 'AVAILABLE' && rank.topPercent != null
                ? `Top ${fmtNumber(rank.topPercent, 1)}% · ${rank.cohortSize} en cohorte`
                : 'Completa sexo y peso para comparar'}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 divide-y divide-divider">
        {comparison.myMuscles.map((mine) => {
          const theirs = friendMuscles.get(mine.muscle);
          return (
            <div key={mine.muscle} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-2 text-sm">
              <span className="text-left">{mine.rankName ? `${mine.rankName} ${mine.rankSublevel ?? ''}` : '—'}</span>
              <span className="text-center text-xs text-muted">{MUSCLE_LABEL[mine.muscle]}</span>
              <span className="text-right">{theirs?.rankName ? `${theirs.rankName} ${theirs.rankSublevel ?? ''}` : '—'}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function FeedCard({ item, expanded, returnTo }: { item: FeedItem; expanded: boolean; returnTo: string }) {
  const qc = useQueryClient();
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState<CommentDto[] | null>(null);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [bodySide, setBodySide] = useState<'front' | 'back'>('front');
  const [showAllExercises, setShowAllExercises] = useState(false);
  const meId = useAuth((s) => s.user?.id);
  const like = useMutation({
    mutationFn: () => api.post<{ liked: boolean; likes: number }>(`/feed/${item.id}/like`).then((r) => r.data),
    onMutate: () => {
      qc.setQueryData<FeedItem[]>(['feed'], (old) =>
        old?.map((f) => (f.id === item.id ? { ...f, likedByMe: !f.likedByMe, likes: f.likes + (f.likedByMe ? -1 : 1) } : f)),
      );
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['feed'] }),
  });
  const send = useMutation({
    mutationFn: () => api.post<CommentDto>(`/feed/${item.id}/comments`, { body: comment }).then((r) => r.data),
    onSuccess: (c) => {
      setComment('');
      setComments((cs) => (cs ? [...cs, c] : null));
      qc.invalidateQueries({ queryKey: ['feed'] });
    },
  });
  const removeComment = useMutation({
    mutationFn: (commentId: number) => api.delete(`/comments/${commentId}`),
    onSuccess: (_, commentId) => {
      setComments((cs) => cs?.filter((c) => c.id !== commentId) ?? null);
      qc.invalidateQueries({ queryKey: ['feed'] });
    },
  });
  const loadComments = async () => {
    if (comments) {
      setComments(null);
      setCommentsError(null);
      return;
    }
    setCommentsLoading(true);
    setCommentsError(null);
    try {
      const { data } = await api.get<CommentDto[]>(`/feed/${item.id}/comments`);
      setComments(data);
    } catch (error) {
      setCommentsError(apiError(error).message);
    } finally {
      setCommentsLoading(false);
    }
  };
  const shownComments = comments ?? item.latestComments;
  const exercises = item.exercises ?? item.routine?.exercises ?? [];
  const exerciseMuscles = [...new Set(exercises.map((exercise) => exercise.muscleGroup)
    .filter((muscle): muscle is MuscleGroup => !!muscle && muscle !== 'CARDIO'))];
  const totalSets = exercises.reduce((sum, exercise) => sum + exercise.sets, 0);
  const visibleExercises = showAllExercises ? exercises : exercises.slice(0, 4);
  const hasOppositeOnlyMuscles = exerciseMuscles.some((muscle) =>
    muscleVisibleOnSide(muscle, bodySide === 'front' ? 'back' : 'front')
    && !muscleVisibleOnSide(muscle, bodySide),
  );

  return (
    <article className="card overflow-hidden p-3.5 animate-fade-up sm:p-4">
      <header className="flex items-center gap-3">
        <Link to={`/users/${item.author.id}`} state={{ returnTo }} aria-label={`Ver perfil de ${item.author.nickname}`}>
          <Avatar initials={item.author.initials} url={item.author.avatarUrl} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
            <Link to={`/users/${item.author.id}`} state={{ returnTo }} className="max-w-full truncate font-semibold">{item.mine ? 'Tú' : item.author.nickname}</Link>
            <span className="inline-flex shrink-0 rounded-full border border-gold/20 bg-gold-soft/20 px-2 py-0.5 text-[10px] font-semibold text-gold">
              {item.authorLevel}
            </span>
          </div>
          <div className="mt-0.5 text-xs text-muted">{timeAgo(item.finishedAt)}</div>
        </div>
      </header>
      <h3 className={cx('display mt-3', expanded ? 'text-[27px]' : 'text-xl')}>{item.title}</h3>
      {item.note && <p className="mt-1 text-sm leading-relaxed text-muted">{item.note}</p>}

      <div className="mt-3 grid grid-cols-3 divide-x divide-divider rounded-xl bg-surface-2 py-2.5">
        <div className="min-w-0 px-2.5">
          <div className="truncate text-base font-bold tabular-nums sm:text-lg">{item.durationMin} min</div>
          <div className="text-[10px] leading-tight text-muted sm:text-xs">Duración</div>
        </div>
        <div className="min-w-0 px-2.5">
          <div className="truncate text-base font-bold tabular-nums sm:text-lg">{fmtKg(item.totalVolumeKg)}</div>
          <div className="text-[10px] leading-tight text-muted sm:text-xs">Volumen total</div>
        </div>
        <div className="min-w-0 px-2.5">
          <div className="truncate text-base font-bold tabular-nums sm:text-lg">{item.exerciseCount} / {totalSets}</div>
          <div className="text-[10px] leading-tight text-muted sm:text-xs">Ejercicios / series</div>
        </div>
      </div>

      {!!item.photoUrls.length && (
        <div className="no-scrollbar mt-3 flex snap-x gap-2 overflow-x-auto rounded-xl bg-[#121212] p-1.5" aria-label="Fotos del entrenamiento">
          {item.photoUrls.map((url, index) => (
            <img
              key={url}
              src={url}
              alt={`Foto ${index + 1} del entrenamiento ${item.title}`}
              loading="lazy"
              className="aspect-[4/3] max-h-[340px] w-[82%] shrink-0 snap-center rounded-lg object-cover sm:w-[min(82%,440px)]"
            />
          ))}
        </div>
      )}

      {!!exercises.length && (
        <section className="mt-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <h4 className="text-xs font-semibold text-muted">Ejercicios realizados</h4>
            {item.routine && <span className="truncate text-[10px] text-subtle">{item.routine.name}</span>}
          </div>
          <ul className="divide-y divide-divider rounded-xl border border-line px-3">
            {visibleExercises.map((exercise, index) => (
              <li key={`${exercise.name}-${index}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5 text-sm">
                <span className="min-w-0 truncate font-medium">{exercise.name}</span>
                <span className="text-right text-[11px] tabular-nums text-muted sm:text-xs">
                  {exercise.sets} × {exercise.reps} · {exercise.weightKg ? `máx. ${fmtKg(exercise.weightKg)}` : 'sin peso'}
                </span>
              </li>
            ))}
          </ul>
          {exercises.length > 4 && (
            <button
              type="button"
              onClick={() => setShowAllExercises((value) => !value)}
              aria-expanded={showAllExercises}
              className="mt-1 min-h-11 px-2 text-xs font-semibold text-brand hover:text-ink"
            >
              {showAllExercises ? 'Mostrar menos' : `Ver los ${exercises.length} ejercicios`}
            </button>
          )}
        </section>
      )}

      {!!exerciseMuscles.length && (
        <section className="mt-3 rounded-xl border border-line bg-surface-2 p-2.5">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted">Músculos entrenados</span>
            <div className="flex items-center gap-1 rounded-lg bg-surface p-0.5">
              {(['front', 'back'] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => setBodySide(side)}
                  aria-pressed={bodySide === side}
                  className={cx('relative min-h-9 rounded-md px-2.5 text-[10px] font-semibold', bodySide === side ? 'bg-surface-3 text-ink' : 'text-muted')}
                >
                  {side === 'front' ? 'Frente' : 'Espalda'}
                  {hasOppositeOnlyMuscles && side !== bodySide && (
                    <span className="absolute right-0.5 top-0.5 size-1 rounded-full bg-brand" aria-label="Hay músculos en esta vista" />
                  )}
                </button>
              ))}
            </div>
          </div>
          <div className="flex max-h-[190px] items-center gap-2">
            <div className="w-[36%] max-w-[145px] shrink-0">
              <BodyMap
                ranks={[]}
                side={bodySide}
                activeMuscle={null}
                onActiveMuscleChange={noop}
                onMuscleClick={noop}
                highlightedMuscles={exerciseMuscles}
                compact
              />
            </div>
            <div className="flex min-w-0 flex-wrap gap-1.5">
              {exerciseMuscles.map((muscle) => (
                <span key={muscle} className="rounded-full bg-surface px-2 py-1 text-[10px] leading-tight text-muted">{MUSCLE_LABEL[muscle]}</span>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="mt-3 flex items-center gap-2 border-t border-divider pt-2 text-sm">
        <button type="button" onClick={() => like.mutate()} className={cx('flex min-h-11 items-center gap-1.5 rounded-lg px-2', item.likedByMe ? 'text-[#ff6f61]' : 'text-muted')}>
          <Heart className={cx('size-5', item.likedByMe && 'fill-current')} /> {item.likes}
        </button>
        <button type="button" onClick={loadComments} disabled={commentsLoading} aria-expanded={!!comments} aria-busy={commentsLoading} className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-muted disabled:opacity-50">
          <MessageCircle className="size-5" /> {commentsLoading ? 'Cargando...' : `${item.commentsCount} comentarios`}
        </button>
      </div>

      {commentsError && <ErrorBox message={commentsError} />}
      {shownComments.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-sm">
          {shownComments.map((c) => (
            <li key={c.id} className="group flex items-start gap-2">
              <span className="min-w-0 flex-1">
                <span className="font-semibold">{c.author.nickname}</span> <span className="text-muted">{c.body}</span>
              </span>
              {(item.mine || c.author.id === meId) && (
                <button
                  type="button"
                  onClick={() => window.confirm('¿Borrar este comentario?') && removeComment.mutate(c.id)}
                  disabled={removeComment.isPending}
                  className="grid size-11 shrink-0 place-items-center text-subtle hover:text-danger"
                  aria-label="Borrar comentario"
                >
                  <X className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {expanded || comments ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (comment.trim()) send.mutate();
          }}
          className="mt-3 flex items-center gap-2 rounded-xl bg-surface-2 px-3"
        >
          <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Escribe un comentario..." maxLength={500} className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-subtle" />
          <button type="submit" disabled={!comment.trim() || send.isPending} className="grid size-11 shrink-0 place-items-center text-[#ff6f61] disabled:opacity-40" aria-label="Enviar">
            <Send className="size-4" />
          </button>
        </form>
      ) : null}
    </article>
  );
}
