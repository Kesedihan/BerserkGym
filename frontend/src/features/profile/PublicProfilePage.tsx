import { useState } from 'react';
import { ArrowLeft, UserPlus, UserRoundCheck } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useFollowProfile, usePublicAttendance, usePublicProfile, usePublicRanks } from '@/api/hooks';
import { AppHeader, getReturnTo } from '@/components/layout/AppHeader';
import { Avatar, Button, cx, ErrorBox, IconButton, PageTitle, Spinner } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtDate, fmtNumber, pad2 } from '@/lib/format';
import { useAuth } from '@/lib/auth-store';
import type { ProfileConnectionType } from '@/types/api';
import { ProfileConnectionsSheet, ProfileStories } from './ProfileSocial';
import { StrengthCard, WeightCard } from './ProfilePage';
import { MuscleStrengthLevelsCard } from '@/features/ranks/MuscleStrengthLevelsCard';
import { WorkoutHistoryTab } from './WorkoutHistoryTab';

export default function PublicProfilePage() {
  const { id } = useParams();
  const profileId = Number(id);
  const validId = Number.isSafeInteger(profileId) && profileId > 0 ? profileId : undefined;
  const { data: profile, isLoading, error } = usePublicProfile(validId);
  const ranks = usePublicRanks(validId);
  const attendance = usePublicAttendance(validId);
  const userId = useAuth((state) => state.user?.id);
  const follow = useFollowProfile(validId ?? 0);
  const navigate = useNavigate();
  const location = useLocation();
  const [view, setView] = useState<'workouts' | 'stats'>('workouts');
  const [connections, setConnections] = useState<ProfileConnectionType | null>(null);
  const ownProfile = userId === validId;

  if (!validId) return <ErrorBox message="El perfil solicitado no es válido." />;
  if (isLoading) return <Spinner />;
  if (error || !profile) return <ErrorBox message={apiError(error).message} />;

  return (
    <div>
      <AppHeader action={<IconButton aria-label="Volver" onClick={() => navigate(getReturnTo(location.state, '/community?tab=friends'))}><ArrowLeft className="size-5" /></IconButton>} />
      <PageTitle title={ownProfile ? 'Tu perfil.' : 'Perfil de atleta.'} subtitle="Entrenamiento y progreso compartido." />

      <div className="card mt-6 p-5">
        <div className="flex items-center gap-4">
          <Avatar initials={profile.user.initials} url={profile.user.avatarUrl} size="xl" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-2xl font-bold">{profile.user.nickname}</h2>
            <p className="truncate text-sm text-muted">{profile.user.fullName}</p>
            <p className="mt-1 text-sm font-bold uppercase text-gold">{profile.level.title} · Nivel {pad2(profile.level.level)}</p>
          </div>
          {!ownProfile && (
            <Button
              size="sm"
              variant={profile.followedByMe ? 'secondary' : 'primary'}
              loading={follow.isPending}
              icon={profile.followedByMe ? <UserRoundCheck className="size-4" /> : <UserPlus className="size-4" />}
              onClick={() => follow.mutate(!profile.followedByMe)}
            >
              {profile.followedByMe ? 'Siguiendo' : 'Seguir'}
            </Button>
          )}
        </div>
        <div className="mt-5 grid grid-cols-4 gap-2 border-t border-divider pt-4">
          {([
            ['FRIENDS', profile.friends, 'Amigos'],
            ['FOLLOWERS', profile.followers, 'Seguidores'],
            ['FOLLOWING', profile.following, 'Siguiendo'],
            [null, profile.totalWorkouts, 'Entrenos'],
          ] as const).map(([type, count, label]) => (
            <button
              key={label}
              type="button"
              disabled={type === null}
              onClick={() => type && setConnections(type)}
              className={cx('min-w-0 text-left', type && 'hover:text-gold')}
            >
              <span className="display block truncate text-2xl">{fmtNumber(count)}</span>
              <span className="text-[11px] text-muted">{label}</span>
            </button>
          ))}
        </div>
        {follow.error && <div className="mt-3"><ErrorBox message={apiError(follow.error).message} /></div>}
      </div>

      <ProfileStories
        profileId={profile.user.id}
        owner={ownProfile}
        canView={ownProfile || profile.followedByMe || profile.friendsWithMe}
      />

      <div className="mt-5 grid grid-cols-2 rounded-2xl border border-line bg-surface p-1">
        <button
          type="button"
          aria-pressed={view === 'workouts'}
          onClick={() => setView('workouts')}
          className={cx('rounded-xl py-3 text-sm font-semibold', view === 'workouts' ? 'bg-surface-3 text-ink' : 'text-muted')}
        >
          Entrenos
        </button>
        <button
          type="button"
          aria-pressed={view === 'stats'}
          onClick={() => setView('stats')}
          className={cx('rounded-xl py-3 text-sm font-semibold', view === 'stats' ? 'bg-surface-3 text-ink' : 'text-muted')}
        >
          Estadísticas
        </button>
      </div>

      {view === 'workouts' ? (
        <section className="mt-5">
          <h2 className="display mb-3 text-[26px]">Entrenamientos</h2>
          <WorkoutHistoryTab key={profile.user.id} profileId={profile.user.id} sex={profile.strengthReferenceSex} />
        </section>
      ) : (
        <section className="mt-5 space-y-4">
          <MuscleStrengthLevelsCard
            muscleRanks={ranks.data?.muscles}
            bodyWeightKg={profile.weightKg}
            isLoading={ranks.isLoading}
            error={ranks.error}
          />

          <WeightCard months={3} profileId={profile.user.id} />
          <StrengthCard key={profile.user.id} months={3} profileId={profile.user.id} />

          <div className="card p-4">
            <h2 className="font-semibold">Días que fue al gimnasio</h2>
            <p className="mt-1 text-xs text-muted">Accesos registrados y días de entrenamiento en los últimos 6 meses.</p>
            {attendance.isLoading ? <Spinner className="py-4" /> : null}
            {attendance.error && <ErrorBox message={apiError(attendance.error).message} />}
            {attendance.data?.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {attendance.data.slice().reverse().map((day) => (
                  <span key={day} className="rounded-full bg-surface-2 px-3 py-1.5 text-xs text-muted">{fmtDate(day)}</span>
                ))}
              </div>
            ) : !attendance.isLoading && <p className="mt-3 text-sm text-muted">No hay visitas registradas en este periodo.</p>}
          </div>
        </section>
      )}

      <ProfileConnectionsSheet
        profileId={profile.user.id}
        open={connections !== null}
        onClose={() => setConnections(null)}
        initialType={connections ?? 'FRIENDS'}
      />
    </div>
  );
}
