import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronLeft, ChevronRight, Clock, Heart, MessageCircle, Search, Send, UserPlus, Users, X } from 'lucide-react';
import { useDeferredValue, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAthleteSearch, useFeed, useFriends, useProfile, usePublicProfile, usePublicRanks, useRanks } from '@/api/hooks';
import { BodyMap, muscleVisibleOnSide } from '@/components/BodyMap';
import { Avatar, Button, cx, EmptyState, ErrorBox, Input, ProgressBar, Segmented, Spinner } from '@/components/ui';
import { RankBadge } from '@/components/RankBadge';
import { api, apiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import { fmtKg, timeAgo } from '@/lib/format';
import { MUSCLE_LABEL } from '@/lib/labels';
import { calculateMuscleStrengthLevels, MUSCLE_STRENGTH_LEVELS } from '@/features/ranks/muscle-strength-levels';
import type { AthleteResult, CommentDto, FeedItem, FriendsOverview, MuscleGroup } from '@/types/api';

const noop = () => {};

export function FriendsTab() {
  const [athleteQuery, setAthleteQuery] = useState('');
  const [activityQuery, setActivityQuery] = useState('');
  const [section, setSection] = useState<'ACTIVITY' | 'FRIENDS'>('ACTIVITY');
  const [actionError, setActionError] = useState<string | null>(null);
  const deferredAthleteQuery = useDeferredValue(athleteQuery);
  const deferredActivityQuery = useDeferredValue(activityQuery);
  const search = useAthleteSearch(deferredAthleteQuery);
  const friendsQuery = useFriends();
  const friends = friendsQuery.data;
  const { data: feed, isLoading } = useFeed();
  const feedQuery = deferredActivityQuery.trim().toLocaleLowerCase('es-CO');
  const visibleFeed = feed?.filter((item) =>
    !feedQuery || `${item.author.nickname} ${item.author.fullName}`.toLocaleLowerCase('es-CO').includes(feedQuery),
  ) ?? [];
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}${location.hash}`;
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
          <div className="mt-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="display text-2xl">Mis amigos</h2>
                <p className="text-xs text-muted">
                  {friends ? `${friends.friends.length} conectados` : 'Tus conexiones'}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={invite} icon={<UserPlus className="size-4" />}>
                Invitar
              </Button>
            </div>

            {friendsQuery.isLoading ? (
              <Spinner className="py-6" />
            ) : friendsQuery.error ? (
              <div className="mt-3"><ErrorBox message={apiError(friendsQuery.error).message} /></div>
            ) : !friends?.friends.length ? (
              <div className="mt-3">
                <EmptyState
                  icon={<Users className="size-6" />}
                  title="Aún no tienes amigos"
                  text="Busca atletas por nombre o apodo arriba, envíales una solicitud y comparte tu progreso."
                />
              </div>
            ) : (
              <>
                <FriendRankComparison friends={friends.friends} />
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {friends.friends.map((f) => (
                    <Link
                      key={f.friendshipId}
                      to={`/users/${f.user.id}`}
                      state={{ returnTo }}
                      className="card flex min-h-24 items-center gap-3 p-3 transition hover:border-brand/40"
                    >
                      <Avatar initials={f.user.initials} url={f.user.avatarUrl} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">{f.user.nickname}</div>
                        <div className="mt-1 text-xs text-muted">
                          {f.currentStreak > 0
                            ? `${f.currentStreak} ${f.currentStreak === 1 ? 'día' : 'días'} de racha`
                            : 'Aún sin racha activa'}
                        </div>
                      </div>
                      <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>

          {!!friends?.incoming.length && (
            <div className="mt-5">
              <h3 className="mb-2 text-sm font-semibold">Solicitudes recibidas</h3>
              <div className="card divide-y divide-divider border-brand/30">
                {friends.incoming.map((r) => (
                  <div key={r.id} className="flex items-center gap-3 p-3">
                    <Avatar initials={r.user.initials} url={r.user.avatarUrl} size="sm" />
                    <div className="min-w-0 flex-1 text-sm">
                      <span className="font-semibold">{r.user.nickname}</span>
                      <span className="text-muted"> quiere ser tu amigo</span>
                    </div>
                    <button type="button" onClick={() => remove.mutate(r.id)} className="grid size-11 shrink-0 place-items-center rounded-lg bg-surface-2 text-muted" aria-label={`Rechazar solicitud de ${r.user.nickname}`}>
                      <X className="size-4" />
                    </button>
                    <button type="button" onClick={() => accept.mutate(r.id)} className="grid size-11 shrink-0 place-items-center rounded-lg bg-brand text-white" aria-label={`Aceptar solicitud de ${r.user.nickname}`}>
                      <Check className="size-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!!friends?.outgoing.length && (
            <div className="mt-5">
              <h3 className="mb-2 text-sm font-semibold">Solicitudes enviadas</h3>
              <div className="card divide-y divide-divider">
                {friends.outgoing.map((r) => (
                  <div key={r.id} className="flex items-center gap-3 p-3">
                    <Avatar initials={r.user.initials} url={r.user.avatarUrl} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{r.user.nickname}</div>
                      <div className="text-xs text-muted">Pendiente de respuesta</div>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => remove.mutate(r.id)}>Cancelar</Button>
                  </div>
                ))}
              </div>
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

function FriendRankComparison({ friends }: { friends: FriendsOverview['friends'] }) {
  const [selectedFriendId, setSelectedFriendId] = useState<number | null>(null);
  const friendId = friends.find((friend) => friend.user.id === selectedFriendId)?.user.id;
  const meProfile = useProfile();
  const myRanks = useRanks();
  const friendProfile = usePublicProfile(friendId);
  const friendRanks = usePublicRanks(friendId);
  const mine = myRanks.data
    ? calculateMuscleStrengthLevels(myRanks.data.muscles, meProfile.data?.weightKg)
    : [];
  const theirs = friendRanks.data
    ? calculateMuscleStrengthLevels(friendRanks.data.muscles, friendProfile.data?.weightKg)
    : [];
  const otherByMuscle = new Map(theirs.map((item) => [item.muscle, item]));
  const comparedMuscles = mine.filter((item) =>
    item.oneRmKg !== null || (otherByMuscle.get(item.muscle)?.oneRmKg ?? null) !== null,
  );
  const friendName = friendProfile.data?.user.nickname
    ?? friends.find((friend) => friend.user.id === friendId)?.user.nickname
    ?? 'Amigo';

  return (
    <details className="card group mt-5 p-4">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block font-semibold">Comparar rangos con amigos</span>
          <span className="mt-0.5 block text-xs text-muted">Elige con quién quieres comparar tu progreso.</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted transition-transform group-open:rotate-90" aria-hidden="true" />
      </summary>
      <div className="mt-3 border-t border-divider pt-3">
        <p className="text-xs text-muted">Compara los niveles musculares usando el 1RM estimado relativo al peso corporal.</p>
        <label className="mt-3 block">
          <span className="mb-1.5 block text-xs font-semibold text-muted">Amigo</span>
          <select
            className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
            value={friendId ?? ''}
            onChange={(event) => setSelectedFriendId(event.target.value ? Number(event.target.value) : null)}
          >
            <option value="">Elige un amigo para comparar</option>
            {friends.map((friend) => (
              <option key={friend.user.id} value={friend.user.id}>{friend.user.nickname}</option>
            ))}
          </select>
        </label>

        {!friendId && <p className="mt-3 text-sm text-muted">Selecciona un amigo para ver la comparación.</p>}
        {friendId && (myRanks.isLoading || friendRanks.isLoading || friendProfile.isLoading) && <Spinner className="py-4" />}
        {friendId && myRanks.error && <div className="mt-3"><ErrorBox message={apiError(myRanks.error).message} /></div>}
        {friendId && friendRanks.error && <div className="mt-3"><ErrorBox message={apiError(friendRanks.error).message} /></div>}
        {friendId && friendProfile.error && <div className="mt-3"><ErrorBox message={apiError(friendProfile.error).message} /></div>}
        {friendId && myRanks.data && friendRanks.data && (
          <>
            <div className="mt-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 text-center text-xs font-semibold">
              <span className="truncate">Tú</span>
              <span className="truncate">{friendName}</span>
            </div>
            {comparedMuscles.length ? (
              <div className="mt-2 max-h-80 space-y-2 overflow-y-auto pr-1">
                {comparedMuscles.map((mineItem) => {
                  const friendItem = otherByMuscle.get(mineItem.muscle);
                  const mineTier = MUSCLE_STRENGTH_LEVELS[mineItem.level - 1];
                  const friendTier = friendItem ? MUSCLE_STRENGTH_LEVELS[friendItem.level - 1] : null;
                  return (
                    <div key={mineItem.muscle} className="rounded-xl border border-divider bg-surface-2 p-2.5">
                      <div className="mb-2 text-xs font-semibold">{MUSCLE_LABEL[mineItem.muscle]}</div>
                      <div className="grid grid-cols-2 gap-2">
                        {[mineItem, friendItem].map((item, index) => {
                          const tier = index === 0 ? mineTier : friendTier;
                          const who = index === 0 ? 'Tú' : friendName;
                          return (
                            <div key={who} className="min-w-0 rounded-lg bg-surface p-2">
                              {item?.oneRmKg != null && tier ? (
                                <>
                                  <div className="flex min-w-0 items-center gap-1.5">
                                    <RankBadge rank={tier.badge} size={24} />
                                    <span className="min-w-0 truncate text-[11px] font-semibold" style={{ color: tier.color }}>
                                      {tier.title.split(' · ')[1]}
                                    </span>
                                  </div>
                                  <div className="mt-1 text-[10px] text-muted">{fmtKg(item.oneRmKg)} · {item.progressPct}% al siguiente</div>
                                  <ProgressBar className="mt-1" value={item.progressPct} tone={item.level === MUSCLE_STRENGTH_LEVELS.length ? 'gold' : 'brand'} />
                                </>
                              ) : (
                                <span className="text-[11px] text-muted">Sin registros</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-3 rounded-xl bg-surface-2 p-3 text-sm text-muted">
                Aún no hay registros de fuerza para comparar. Completa entrenamientos con peso y repeticiones.
              </p>
            )}
            <p className="mt-3 text-[10px] text-subtle">Es una comparación amistosa de progreso personal, no un ranking global. Los rangos son orientativos.</p>
          </>
        )}
      </div>
    </details>
  );
}

function FeedCard({ item, expanded, returnTo }: { item: FeedItem; expanded: boolean; returnTo: string }) {
  const qc = useQueryClient();
  const workoutSlidesRef = useRef<HTMLDivElement>(null);
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState<CommentDto[] | null>(null);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [bodySide, setBodySide] = useState<'front' | 'back'>('front');
  const [workoutSlide, setWorkoutSlide] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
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
  const workoutSlides = [
    ...(item.photoUrls.length ? ['photos' as const] : []),
    'exercises' as const,
    'muscles' as const,
  ];
  const hasOppositeOnlyMuscles = exerciseMuscles.some((muscle) =>
    muscleVisibleOnSide(muscle, bodySide === 'front' ? 'back' : 'front')
    && !muscleVisibleOnSide(muscle, bodySide),
  );
  const goToWorkoutSlide = (index: number) => {
    const slider = workoutSlidesRef.current;
    if (!slider) return;
    slider.scrollTo({ left: slider.clientWidth * index, behavior: 'smooth' });
    setWorkoutSlide(index);
  };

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

      <section className="mt-3 overflow-hidden rounded-xl border border-line bg-surface-2" aria-label="Detalles del entrenamiento">
        <div className="flex min-h-10 items-center justify-between gap-2 px-3">
          <span className={cx('truncate text-xs font-semibold text-muted', workoutSlides[workoutSlide] === 'muscles' && 'sr-only')}>
            {workoutSlides[workoutSlide] === 'photos'
              ? 'Fotos'
              : workoutSlides[workoutSlide] === 'exercises'
                ? `Ejercicios realizados${item.routine ? ` · ${item.routine.name}` : ''}`
                : 'Músculos entrenados'}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => goToWorkoutSlide(Math.max(0, workoutSlide - 1))}
              disabled={workoutSlide === 0}
              className="hidden size-8 place-items-center rounded-lg text-muted hover:bg-surface disabled:opacity-40 sm:grid"
              aria-label="Detalle anterior"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span
              aria-hidden={workoutSlides[workoutSlide] === 'muscles'}
              className={cx('min-w-8 text-center text-[10px] tabular-nums text-subtle', workoutSlides[workoutSlide] === 'muscles' && 'invisible')}
            >
              {workoutSlide + 1}/{workoutSlides.length}
            </span>
            <button
              type="button"
              onClick={() => goToWorkoutSlide(Math.min(workoutSlides.length - 1, workoutSlide + 1))}
              disabled={workoutSlide === workoutSlides.length - 1}
              className="hidden size-8 place-items-center rounded-lg text-muted hover:bg-surface disabled:opacity-40 sm:grid"
              aria-label="Siguiente detalle"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>

        <div
          ref={workoutSlidesRef}
          className="no-scrollbar flex h-[320px] w-full snap-x snap-mandatory touch-pan-x overflow-x-auto overscroll-x-contain scroll-smooth"
          onScroll={(event) => {
            const { scrollLeft, clientWidth } = event.currentTarget;
            if (clientWidth) setWorkoutSlide(Math.min(workoutSlides.length - 1, Math.round(scrollLeft / clientWidth)));
          }}
        >
          {workoutSlides.map((slide) => (
            <div key={slide} className="h-full w-full shrink-0 snap-center">
              {slide === 'photos' ? (
                <div className="relative h-full w-full bg-[#111]">
                  <img
                    src={item.photoUrls[photoIndex]}
                    alt={`Foto ${photoIndex + 1} del entrenamiento ${item.title}`}
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                  {item.photoUrls.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setPhotoIndex((index) => (index - 1 + item.photoUrls.length) % item.photoUrls.length)}
                        className="absolute left-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white"
                        aria-label="Foto anterior"
                      >
                        <ChevronLeft className="size-4" />
                      </button>
                      <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-1 text-[10px] tabular-nums text-white">
                        {photoIndex + 1}/{item.photoUrls.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPhotoIndex((index) => (index + 1) % item.photoUrls.length)}
                        className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white"
                        aria-label="Siguiente foto"
                      >
                        <ChevronRight className="size-4" />
                      </button>
                    </>
                  )}
                </div>
              ) : slide === 'exercises' ? (
                <div className="h-full overflow-y-auto p-3">
                  {exercises.length ? (
                    <ul className="divide-y divide-divider rounded-xl border border-line px-3">
                      {exercises.map((exercise, index) => (
                        <li key={`${exercise.name}-${index}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5 text-sm">
                          <span className="min-w-0 truncate font-medium">{exercise.name}</span>
                          <span className="text-right text-[11px] tabular-nums text-muted sm:text-xs">
                            {exercise.sets} × {exercise.reps} · {exercise.weightKg ? `máx. ${fmtKg(exercise.weightKg)}` : 'sin peso'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="grid h-full place-items-center text-sm text-muted">No hay ejercicios registrados.</p>
                  )}
                </div>
              ) : (
                <div className="flex h-full flex-col p-3.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">Músculos entrenados</span>
                    <div className="flex shrink-0 items-center gap-2">
                      <div className="inline-flex w-fit items-center rounded-lg border border-line bg-surface p-0.5">
                        {(['front', 'back'] as const).map((side) => (
                          <button
                            key={side}
                            type="button"
                            onClick={() => setBodySide(side)}
                            aria-pressed={bodySide === side}
                            className={cx('relative min-h-9 rounded-md px-2.5 text-center text-[10px] font-semibold', bodySide === side ? 'bg-surface-3 text-ink' : 'text-muted')}
                          >
                            {side === 'front' ? 'Frente' : 'Espalda'}
                            {hasOppositeOnlyMuscles && side !== bodySide && (
                              <span className="absolute right-0.5 top-0.5 size-1 rounded-full bg-brand" aria-label="Hay músculos en esta vista" />
                            )}
                          </button>
                        ))}
                      </div>
                      <span className="min-w-8 text-center text-[10px] tabular-nums text-subtle" aria-label={`Diapositiva ${workoutSlide + 1} de ${workoutSlides.length}`}>
                        {workoutSlide + 1}/{workoutSlides.length}
                      </span>
                    </div>
                  </div>
                  <div className="flex min-h-0 w-full flex-1 items-center justify-center py-1">
                    <BodyMap
                      ranks={[]}
                      side={bodySide}
                      activeMuscle={null}
                      onActiveMuscleChange={noop}
                      onMuscleClick={noop}
                      highlightedMuscles={exerciseMuscles}
                      compact
                      fillHeight
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-center gap-1.5">
          {workoutSlides.map((slide, index) => (
            <button
              key={slide}
              type="button"
              onClick={() => goToWorkoutSlide(index)}
              className="grid size-8 place-items-center"
              aria-label={`Ir a ${slide === 'photos' ? 'fotos' : slide === 'exercises' ? 'ejercicios' : 'músculos entrenados'}`}
              aria-current={index === workoutSlide ? 'step' : undefined}
            >
              <span className={cx('h-1.5 rounded-full transition-all', index === workoutSlide ? 'w-4 bg-brand' : 'w-1.5 bg-surface-3')} />
            </button>
          ))}
        </div>
      </section>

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
