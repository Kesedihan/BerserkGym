import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useCallback } from 'react';
import { api } from '@/lib/api';
import { cacheExerciseImages } from '@/lib/exercise-image-cache';
import { useAuth } from '@/lib/auth-store';
import { cacheRoutine, getCachedRoutine, getCachedRoutines } from '@/lib/offline-storage';
import type * as T from '@/types/api';

const get = <R>(url: string, params?: object) => api.get<R>(url, { params }).then((r) => r.data);

// ============================================================== atleta

export const useHome = () =>
  useQuery({ queryKey: ['home'], queryFn: () => get<T.HomeView>('/me/home'), refetchInterval: 60_000 });

export const useMe = (enabled = true) => {
  const hasAccessToken = useAuth((state) => Boolean(state.accessToken));
  return useQuery({
    queryKey: ['me'],
    queryFn: () => get<T.Me>('/me'),
    enabled: enabled && hasAccessToken,
  });
};

export const useProfile = () => {
  const userId = useAuth((state) => state.user?.id);
  return useQuery({ queryKey: ['profile', userId], queryFn: () => get<T.ProfileView>('/me/profile'), enabled: !!userId });
};

export const usePublicProfile = (profileId: number | undefined) =>
  useQuery({
    queryKey: ['public-profile', profileId],
    queryFn: () => get<T.PublicProfileView>(`/profiles/${profileId}`),
    enabled: profileId !== undefined,
  });

export const useWeight = (months: number, profileId?: number) =>
  useQuery({
    queryKey: profileId ? ['profile-weight', profileId, months] : ['weight', months],
    queryFn: () => get<T.WeightSeries>(profileId ? `/profiles/${profileId}/weight` : '/me/weight', { months }),
    placeholderData: keepPreviousData,
  });

export const useQrPass = (enabled = true) =>
  useQuery({
    queryKey: ['qr'],
    queryFn: () => get<T.QrPass>('/me/qr'),
    // El token del QR caduca en minutos: se renueva solo mientras la pantalla está abierta.
    refetchInterval: (q) => (q.state.data ? q.state.data.refreshInSeconds * 1000 : 60_000),
    gcTime: 0,
    enabled,
  });

export const useAccessMode = () =>
  useQuery({ queryKey: ['me', 'access-mode'], queryFn: () => get<T.AccessMode>('/me/access-mode') });

export const useAccessConfig = () =>
  useQuery({ queryKey: ['admin', 'access-config'], queryFn: () => get<T.AccessConfig>('/admin/access/config') });

export const useStoriesEnabled = () =>
  useQuery({ queryKey: ['stories-enabled'], queryFn: () => get<boolean>('/me/stories-enabled') });

export const useStaticVenueQr = (enabled = true) =>
  useQuery({
    queryKey: ['admin', 'static-qr'],
    queryFn: () => get<T.StaticVenueQr>('/admin/access/static-qr'),
    enabled,
  });

export const useRanks = () => {
  const userId = useAuth((state) => state.user?.id);
  return useQuery({ queryKey: ['ranks', userId], queryFn: () => get<T.RanksView>('/ranks/me'), enabled: !!userId });
};

export const useStreak = (month?: string) => {
  const userId = useAuth((state) => state.user?.id);
  return useQuery({
    queryKey: ['streak', userId, month],
    queryFn: () => get<T.StreakPage>('/streak/me', month ? { month } : undefined),
    placeholderData: keepPreviousData,
    enabled: !!userId,
  });
};

export const usePublicRanks = (profileId: number | undefined) =>
  useQuery({
    queryKey: ['public-ranks', profileId],
    queryFn: () => get<T.PublicRanksView>(`/profiles/${profileId}/ranks`),
    enabled: profileId !== undefined,
  });

export const usePublicAttendance = (profileId: number | undefined, months = 6) =>
  useQuery({
    queryKey: ['public-attendance', profileId, months],
    queryFn: () => get<string[]>(`/profiles/${profileId}/attendance`, { months }),
    enabled: profileId !== undefined,
  });

export const useNotifications = () =>
  useQuery({ queryKey: ['notifications'], queryFn: () => get<{ unread: number; items: T.NotificationDto[] }>('/notifications') });

function isNetworkFailure(error: unknown): boolean {
  return axios.isAxiosError(error) && !error.response;
}

// Rutinas y ejercicios
export const useMyRoutines = () => {
  const userId = useAuth((state) => state.user?.id);
  return useQuery({
    queryKey: ['routines', 'mine', userId],
    queryFn: async () => {
      try {
        return await get<T.RoutineSummary[]>('/routines/mine');
      } catch (error) {
        if (!userId || !isNetworkFailure(error)) throw error;
        const cached = await getCachedRoutines(userId);
        const routines = cached
          .filter((entry) => entry.kind === 'PERSONAL' && entry.detail.routine.owner.id === userId)
          .map((entry) => entry.detail.routine);
        if (!routines.length) throw error;
        return routines;
      }
    },
  });
};

export const useTemplates = (source: 'ALL' | 'ADMIN' | 'COMMUNITY') =>
  useQuery({ queryKey: ['routines', 'templates', source], queryFn: () => get<T.RoutineSummary[]>('/routines/templates', { source }) });

export const useRoutine = (id: number | undefined) => {
  const userId = useAuth((state) => state.user?.id);
  return useQuery({
    queryKey: ['routine', id, userId],
    queryFn: async () => {
      try {
        const detail = await get<T.RoutineDetail>(`/routines/${id}`);
        if (userId) await cacheRoutine(userId, detail);
        return detail;
      } catch (error) {
        if (!userId || !id || !isNetworkFailure(error)) throw error;
        const cached = await getCachedRoutine(userId, id);
        if (!cached) throw error;
        return cached.detail;
      }
    },
    enabled: !!id,
  });
};

export const useCoach = () => {
  const userId = useAuth((state) => state.user?.id);
  return useQuery({
    queryKey: ['coach', userId],
    queryFn: async () => {
      try {
        const data = await get<T.CoachView>('/coach');
        if (userId) await Promise.all(data.routineDetails.map((detail) => cacheRoutine(userId, detail)));
        return data;
      } catch (error) {
        if (!userId || !isNetworkFailure(error)) throw error;
        const cached = (await getCachedRoutines(userId))
          .filter((entry) => entry.kind === 'ASSIGNED')
          .map((entry) => entry.detail);
        if (!cached.length) throw error;
        const todayDay = (['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'] as const)[new Date().getDay()];
        const today = cached.find((detail) => detail.routine.scheduleDays.includes(todayDay)) ?? cached[0];
        const latestNote = cached.find((detail) => detail.coachNote)?.coachNote ?? null;
        return {
          plan: null,
          routines: cached.map((detail) => detail.routine),
          routineDetails: cached,
          today,
          todayDay,
          latestNote,
          coach: today.routine.owner,
        };
      }
    },
  });
};

export interface ExerciseFilter {
  muscle?: T.MuscleGroup | '';
  equipmentType?: string;
  status?: 'ALL' | 'AVAILABLE' | 'UNAVAILABLE';
  q?: string;
}

export const useExercises = (
  f: ExerciseFilter = {},
  options: { preservePreviousData?: boolean } = {},
) =>
  useQuery({
    queryKey: ['exercises', f],
    queryFn: async () => {
      const exercises = await get<T.Exercise[]>('/exercises', { muscle: f.muscle || undefined, equipmentType: f.equipmentType || undefined, status: f.status ?? 'ALL', q: f.q || undefined });
      if (!f.muscle && !f.equipmentType && (!f.status || f.status === 'ALL') && !f.q) {
        void cacheExerciseImages(exercises).catch((error: unknown) => {
          console.warn('No se pudieron preparar las imágenes del catálogo para uso offline.', error);
        });
      }
      return exercises;
    },
    placeholderData: options.preservePreviousData === false ? undefined : keepPreviousData,
    refetchInterval: 60_000, // refleja cambios de mantenimiento casi en tiempo real
  });

export const useExercise = (id: number | undefined) =>
  useQuery({ queryKey: ['exercise', id], queryFn: () => get<T.Exercise>(`/exercises/${id}`), enabled: !!id });

export const useSavedExerciseIds = () =>
  useQuery({ queryKey: ['exercise-favorites'], queryFn: () => get<number[]>('/exercises/favorites') });

export const useExerciseFilters = () =>
  useQuery({ queryKey: ['exercise-filters'], queryFn: () => get<{ muscleGroups: T.MuscleGroup[]; equipmentTypes: string[] }>('/exercises/filters'), staleTime: Infinity });

export const useTrainedExercises = (profileId?: number) =>
  useQuery({
    queryKey: profileId ? ['public-trained-exercises', profileId] : ['trained-exercises'],
    queryFn: () => get<{ id: number; name: string; muscleGroup: T.MuscleGroup }[]>(profileId ? `/profiles/${profileId}/exercises` : '/workouts/exercises'),
  });

export const useMuscleExercises = (muscle: T.MuscleGroup | null) =>
  useQuery({
    queryKey: ['muscle-exercises', muscle],
    queryFn: () => get<T.MuscleExercise[]>(`/workouts/muscles/${muscle}/exercises`),
    enabled: muscle !== null,
  });

export const useStrength = (exerciseId: number | undefined, months: number, profileId?: number) =>
  useQuery({
    queryKey: profileId ? ['profile-strength', profileId, exerciseId, months] : ['strength', exerciseId, months],
    queryFn: () => get<T.StrengthSeries>(profileId ? `/profiles/${profileId}/strength` : '/workouts/strength', { exerciseId, months }),
    enabled: !!exerciseId,
    placeholderData: keepPreviousData,
  });

export const useWorkoutProgression = (exerciseIds: number[]) =>
  useQuery({
    queryKey: ['workout-progression', exerciseIds],
    queryFn: () => get<T.ProgressionAdvice[]>('/workouts/progression', { exerciseIds: exerciseIds.join(',') }),
    enabled: exerciseIds.length > 0,
  });

export const useWorkoutHistory = (page = 0, size = 20, enabled = true) =>
  useQuery({ queryKey: ['workouts', 'mine', page, size], queryFn: () => get<T.WorkoutSummary[]>('/workouts/mine', { page, size }), enabled });

export const usePublicWorkoutHistory = (profileId: number | undefined, page = 0, size = 20) =>
  useQuery({
    queryKey: ['public-workouts', profileId, page, size],
    queryFn: () => get<T.WorkoutSummary[]>(`/profiles/${profileId}/workouts`, { page, size }),
    enabled: profileId !== undefined,
  });

export const useWorkoutDetail = (workoutId: number | undefined, profileId?: number) =>
  useQuery({
    queryKey: profileId ? ['public-workout-detail', profileId, workoutId] : ['workout-detail', workoutId],
    queryFn: () => get<T.WorkoutDetail>(profileId ? `/profiles/${profileId}/workouts/${workoutId}` : `/workouts/${workoutId}`),
    enabled: workoutId !== undefined,
  });

export const usePublicConnections = (profileId: number | undefined, type: T.ProfileConnectionType, page = 0) =>
  useQuery({
    queryKey: ['public-connections', profileId, type, page],
    queryFn: () => get<T.UserSummary[]>(`/profiles/${profileId}/connections`, { type, page }),
    enabled: profileId !== undefined,
  });

export const useStories = (profileId: number | undefined) =>
  useQuery({
    queryKey: ['stories', profileId],
    queryFn: () => get<T.Story[]>(`/profiles/${profileId}/stories`),
    enabled: profileId !== undefined,
  });

export const useStoryCollections = (profileId: number | undefined) =>
  useQuery({
    queryKey: ['story-collections', profileId],
    queryFn: () => get<T.StoryCollection[]>(`/profiles/${profileId}/story-collections`),
    enabled: profileId !== undefined,
  });

export function useFollowProfile(profileId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (follow: boolean) => follow
      ? api.post(`/follows/${profileId}`)
      : api.delete(`/follows/${profileId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['public-profile', profileId] });
      qc.invalidateQueries({ queryKey: ['feed'] });
      qc.invalidateQueries({ queryKey: ['stories', profileId] });
      qc.invalidateQueries({ queryKey: ['story-collections', profileId] });
    },
  });
}

export function useUploadStory(profileId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, caption }: { file: File; caption?: string }) => {
      const body = new FormData();
      body.append('media', file);
      if (caption) body.append('caption', caption);
      return api.post<T.Story>('/stories', body).then((response) => response.data);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stories', profileId] }),
  });
}

export function useDeleteStory(profileId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (storyId: number) => api.delete(`/stories/${storyId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stories', profileId] });
      qc.invalidateQueries({ queryKey: ['story-collections', profileId] });
    },
  });
}

export function useCreateStoryCollection(profileId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ name, storyIds }: { name: string; storyIds: number[] }) =>
      api.post<T.StoryCollection>('/story-collections', { name, storyIds }).then((response) => response.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['story-collections', profileId] }),
  });
}

export function useReplaceStoryCollectionStories(profileId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ collectionId, name, storyIds }: { collectionId: number; name: string; storyIds: number[] }) =>
      api.put<T.StoryCollection>(`/story-collections/${collectionId}`, { name, storyIds }).then((response) => response.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['story-collections', profileId] }),
  });
}

export function useReplaceStoryCollections(profileId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ storyId, collectionIds }: { storyId: number; collectionIds: number[] }) =>
      api.put(`/stories/${storyId}/collections`, { collectionIds }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stories', profileId] });
      qc.invalidateQueries({ queryKey: ['story-collections', profileId] });
    },
  });
}

export function useDeleteStoryCollection(profileId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (collectionId: number) => api.delete(`/story-collections/${collectionId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['story-collections', profileId] }),
  });
}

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

export const useChallenges = (
  scope: 'ALL' | 'OFFICIAL' | 'COMMUNITY' | 'MINE' | 'PARTICIPATED' = 'ALL',
  status: 'ACTIVE' | 'FINISHED' = 'ACTIVE',
  enabled = true,
) =>
  useQuery({
    queryKey: ['challenges', scope, status],
    queryFn: () => get<T.ChallengeDto[]>('/challenges', { scope, status }),
    enabled,
  });

export const useChallenge = (id: number | undefined) =>
  useQuery({ queryKey: ['challenge', id], queryFn: () => get<T.ChallengeDetail>(`/challenges/${id}`), enabled: !!id });

/** Invalida las vistas afectadas por un entrenamiento (CU-02 actualiza rangos, racha, retos y feed). */
export function useInvalidateAfterWorkout() {
  const qc = useQueryClient();
  return useCallback(
    () =>
      ['home', 'profile', 'ranks', 'streak', 'challenges', 'feed', 'leaderboard', 'workouts', 'workout-progression', 'strength', 'trained-exercises', 'muscle-exercises', 'coach', 'routines', 'notifications'].forEach(
        (k) => qc.invalidateQueries({ queryKey: [k] }),
      ),
    [qc],
  );
}

export function useCompleteWorkout() {
  const invalidate = useInvalidateAfterWorkout();
  return useMutation({
    mutationFn: (body: T.CompleteWorkoutInput) => api.post<T.WorkoutCompleted>('/workouts', body).then((r) => r.data),
    onSuccess: invalidate,
  });
}

// ============================================================== administración

export const useDashboard = (weekStart?: string) =>
  useQuery({ queryKey: ['admin', 'dashboard', weekStart], queryFn: () => get<T.Dashboard>('/admin/dashboard', { weekStart }), placeholderData: keepPreviousData, refetchInterval: 120_000 });

export const useAdminUsers = (status: string, q: string, page: number, scope: 'MEMBERS' | 'PERSONAL' = 'MEMBERS') =>
  useQuery({
    queryKey: ['admin', 'users', scope, status, q, page],
    queryFn: () => get<T.Page<T.AdminUserRow>>('/admin/users', { status, scope, q: q || undefined, page, size: 20 }),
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

export const useManualMembers = (q: string, page: number) =>
  useQuery({
    queryKey: ['admin', 'manual-members', q, page],
    queryFn: () => get<T.Page<T.ManualMemberView>>('/admin/manual-members', { q: q || undefined, page, size: 20 }),
    placeholderData: keepPreviousData,
  });

export const useManualMemberPayments = (id: number | undefined) =>
  useQuery({
    queryKey: ['admin', 'manual-member-payments', id],
    queryFn: () => get<T.ManualPaymentView[]>(`/admin/manual-members/${id}/payments`),
    enabled: id !== undefined,
  });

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

export const useAdminRoutines = (kind: T.RoutineKind) =>
  useQuery({ queryKey: ['admin', 'routines', kind], queryFn: () => get<T.RoutineSummary[]>('/admin/routines', { kind }) });

export const usePlans = (athleteId: number | undefined) =>
  useQuery({ queryKey: ['admin', 'plans', athleteId], queryFn: () => get<T.PlanDto[]>('/admin/plans', { athleteId }), enabled: !!athleteId });
