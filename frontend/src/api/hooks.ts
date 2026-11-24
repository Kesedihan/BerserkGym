import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type * as T from '@/types/api';

const get = <R>(url: string, params?: object) => api.get<R>(url, { params }).then((r) => r.data);

// ============================================================== atleta

export const useHome = () =>
  useQuery({ queryKey: ['home'], queryFn: () => get<T.HomeView>('/me/home'), refetchInterval: 60_000 });

export const useMe = (enabled = true) => useQuery({ queryKey: ['me'], queryFn: () => get<T.Me>('/me'), enabled });

export const useProfile = () => useQuery({ queryKey: ['profile'], queryFn: () => get<T.ProfileView>('/me/profile') });

export const useWeight = (months: number) =>
  useQuery({ queryKey: ['weight', months], queryFn: () => get<T.WeightSeries>('/me/weight', { months }), placeholderData: keepPreviousData });

export const useQrPass = () =>
  useQuery({
    queryKey: ['qr'],
    queryFn: () => get<T.QrPass>('/me/qr'),
    // El token del QR caduca en minutos: se renueva solo mientras la pantalla está abierta.
    refetchInterval: (q) => (q.state.data ? q.state.data.refreshInSeconds * 1000 : 60_000),
    gcTime: 0,
  });

export const useRanks = () => useQuery({ queryKey: ['ranks'], queryFn: () => get<T.RanksView>('/ranks/me') });

export const useFriendRankComparison = (friendId: number | null) =>
  useQuery({
    queryKey: ['rank-comparison', friendId],
    queryFn: () => get<T.RankComparison>(`/ranks/friends/${friendId}`),
    enabled: friendId !== null,
  });

export const useStreak = (month?: string) =>
  useQuery({ queryKey: ['streak', month], queryFn: () => get<T.StreakPage>('/streak/me', month ? { month } : undefined), placeholderData: keepPreviousData });

export const useNotifications = () =>
  useQuery({ queryKey: ['notifications'], queryFn: () => get<{ unread: number; items: T.NotificationDto[] }>('/notifications') });

// Rutinas y ejercicios
export const useMyRoutines = () => useQuery({ queryKey: ['routines', 'mine'], queryFn: () => get<T.RoutineSummary[]>('/routines/mine') });

export const useTemplates = (source: 'ALL' | 'ADMIN' | 'COMMUNITY') =>
  useQuery({ queryKey: ['routines', 'templates', source], queryFn: () => get<T.RoutineSummary[]>('/routines/templates', { source }) });

export const useRoutine = (id: number | undefined) =>
  useQuery({ queryKey: ['routine', id], queryFn: () => get<T.RoutineDetail>(`/routines/${id}`), enabled: !!id });

export const useCoach = () => useQuery({ queryKey: ['coach'], queryFn: () => get<T.CoachView>('/coach') });

export interface ExerciseFilter {
  muscle?: T.MuscleGroup | '';
  equipmentType?: string;
  status?: 'ALL' | 'AVAILABLE' | 'UNAVAILABLE';
  q?: string;
}

export const useExercises = (f: ExerciseFilter = {}) =>
  useQuery({
    queryKey: ['exercises', f],
    queryFn: () => get<T.Exercise[]>('/exercises', { muscle: f.muscle || undefined, equipmentType: f.equipmentType || undefined, status: f.status ?? 'ALL', q: f.q || undefined }),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000, // refleja cambios de mantenimiento casi en tiempo real
  });

export const useExercise = (id: number | undefined) =>
  useQuery({ queryKey: ['exercise', id], queryFn: () => get<T.Exercise>(`/exercises/${id}`), enabled: !!id });

export const useSavedExerciseIds = () =>
  useQuery({ queryKey: ['exercise-favorites'], queryFn: () => get<number[]>('/exercises/favorites') });

export const useExerciseFilters = () =>
  useQuery({ queryKey: ['exercise-filters'], queryFn: () => get<{ muscleGroups: T.MuscleGroup[]; equipmentTypes: string[] }>('/exercises/filters'), staleTime: Infinity });

export const useTrainedExercises = () =>
  useQuery({ queryKey: ['trained-exercises'], queryFn: () => get<{ id: number; name: string }[]>('/workouts/exercises') });

export const useStrength = (exerciseId: number | undefined, months: number) =>
  useQuery({
    queryKey: ['strength', exerciseId, months],
    queryFn: () => get<T.StrengthSeries>('/workouts/strength', { exerciseId, months }),
    enabled: !!exerciseId,
    placeholderData: keepPreviousData,
  });

export const useWorkoutProgression = (exerciseIds: number[]) =>
  useQuery({
    queryKey: ['workout-progression', exerciseIds],
    queryFn: () => get<T.ProgressionAdvice[]>('/workouts/progression', { exerciseIds: exerciseIds.join(',') }),
    enabled: exerciseIds.length > 0,
  });

export const useWorkoutHistory = () => useQuery({ queryKey: ['workouts', 'mine'], queryFn: () => get<T.WorkoutSummary[]>('/workouts/mine', { size: 10 }) });

// Comunidad
export const useFeed = () => useQuery({ queryKey: ['feed'], queryFn: () => get<T.FeedItem[]>('/feed'), refetchInterval: 60_000 });

export const useFriends = () => useQuery({ queryKey: ['friends'], queryFn: () => get<T.FriendsOverview>('/friends') });

export const useAthleteSearch = (q: string) =>
  useQuery({ queryKey: ['athletes', q], queryFn: () => get<T.AthleteResult[]>('/athletes/search', { q }), enabled: q.trim().length >= 2 });

export const useLeaderboard = (
  type: T.LeaderboardType,
  period: 'MONTH' | 'ALL' = 'MONTH',
  limit = 10,
  month?: string,
  lift?: T.LeaderboardLift,
) =>
  useQuery({
    queryKey: ['leaderboard', type, period, limit, month, lift],
    queryFn: () => get<T.Leaderboard>(`/leaderboards/${type}`, { period, limit, month, lift }),
  });

export const useChallenges = (scope: 'ALL' | 'OFFICIAL' | 'COMMUNITY' | 'MINE' = 'ALL') =>
  useQuery({ queryKey: ['challenges', scope], queryFn: () => get<T.ChallengeDto[]>('/challenges', { scope }) });

export const useChallenge = (id: number | undefined) =>
  useQuery({ queryKey: ['challenge', id], queryFn: () => get<T.ChallengeDetail>(`/challenges/${id}`), enabled: !!id });

/** Invalida las vistas afectadas por un entrenamiento (CU-02 actualiza rangos, racha, retos y feed). */
export function useInvalidateAfterWorkout() {
  const qc = useQueryClient();
  return () =>
    ['home', 'profile', 'ranks', 'streak', 'challenges', 'feed', 'leaderboard', 'workouts', 'workout-progression', 'strength', 'trained-exercises', 'coach', 'routines', 'notifications'].forEach(
      (k) => qc.invalidateQueries({ queryKey: [k] }),
    );
}

export function useCompleteWorkout() {
  const invalidate = useInvalidateAfterWorkout();
  return useMutation({
    mutationFn: (body: object) => api.post<T.WorkoutCompleted>('/workouts', body).then((r) => r.data),
    onSuccess: invalidate,
  });
}

// ============================================================== administración

export const useDashboard = (weekStart?: string) =>
  useQuery({ queryKey: ['admin', 'dashboard', weekStart], queryFn: () => get<T.Dashboard>('/admin/dashboard', { weekStart }), placeholderData: keepPreviousData, refetchInterval: 120_000 });

export const useAdminUsers = (status: string, q: string, page: number) =>
  useQuery({
    queryKey: ['admin', 'users', status, q, page],
    queryFn: () => get<T.Page<T.AdminUserRow>>('/admin/users', { status, q: q || undefined, page, size: 20 }),
    placeholderData: keepPreviousData,
  });

export const useUserCounts = () => useQuery({ queryKey: ['admin', 'user-counts'], queryFn: () => get<T.StatusCounts>('/admin/users/counts') });

export const useAdminUser = (id: number | undefined) =>
  useQuery({ queryKey: ['admin', 'user', id], queryFn: () => get<T.AdminUserDetail>(`/admin/users/${id}`), enabled: !!id });

export const useRecentAccesses = () =>
  useQuery({ queryKey: ['admin', 'recent-access'], queryFn: () => get<T.RecentAccesses>('/admin/access/recent', { limit: 8 }), refetchInterval: 15_000 });

export const useEquipment = () => useQuery({ queryKey: ['admin', 'equipment'], queryFn: () => get<T.EquipmentOverview>('/admin/equipment') });

export const useImpact = () => useQuery({ queryKey: ['admin', 'impact'], queryFn: () => get<T.ImpactView>('/admin/equipment/impact') });

export const useNotes = () => useQuery({ queryKey: ['admin', 'notes'], queryFn: () => get<T.QuickNoteDto[]>('/admin/notes') });

export const useMembershipPricing = (enabled = true) =>
  useQuery({ queryKey: ['admin', 'pricing'], queryFn: () => get<T.MembershipPricing>('/admin/pricing'), enabled });

export const useMotivationalMessages = (page: number, q: string, active?: boolean) =>
  useQuery({
    queryKey: ['admin', 'motivations', page, q, active],
    queryFn: () =>
      get<T.Page<T.MotivationalMessage>>('/admin/motivations', {
        page,
        size: 10,
        q: q.trim() || undefined,
        active,
      }),
    placeholderData: keepPreviousData,
  });

export const useAdminMedals = () =>
  useQuery({ queryKey: ['admin', 'medals'], queryFn: () => get<T.MedalDefinition[]>('/admin/medals') });

export const useAdminMedalMetrics = () =>
  useQuery({ queryKey: ['admin', 'medal-metrics'], queryFn: () => get<T.MedalMetricDefinition[]>('/admin/medal-metrics') });

export const useAdminRoutines = (kind: T.RoutineKind) =>
  useQuery({ queryKey: ['admin', 'routines', kind], queryFn: () => get<T.RoutineSummary[]>('/admin/routines', { kind }) });

export const usePlans = (athleteId: number | undefined) =>
  useQuery({ queryKey: ['admin', 'plans', athleteId], queryFn: () => get<T.PlanDto[]>('/admin/plans', { athleteId }), enabled: !!athleteId });
