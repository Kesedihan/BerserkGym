import Dexie, { type Table } from 'dexie';
import type { CompleteWorkoutInput, Exercise, RoutineDetail, SetType } from '@/types/api';

export interface WorkoutDraftSet {
  reps: number | null;
  weightKg: number | null;
  done: boolean;
  setType: SetType;
}

export interface WorkoutDraftBlock {
  key: string;
  exercise: Exercise;
  sets: WorkoutDraftSet[];
  restSec?: number | null;
  sessionOnly?: boolean;
  replacesExerciseName?: string;
}

export interface WorkoutDraft {
  routineId: number | null;
  title: string;
  startedAt: string;
  clientMutationId: string;
  blocks: WorkoutDraftBlock[];
}

export interface ActiveWorkoutDraftRecord {
  key: string;
  userId: number;
  routineId: number | null;
  draft: WorkoutDraft;
  note: string;
  photos: string[];
  updatedAt: string;
}

export interface CachedRoutineRecord {
  userId: number;
  routineId: number;
  kind: string;
  detail: RoutineDetail;
  cachedAt: string;
}

export type PendingWorkoutStatus = 'PENDING' | 'SYNCING' | 'FAILED' | 'REVIEW_REQUIRED';

export interface PendingWorkoutRecord {
  clientMutationId: string;
  userId: number;
  body: CompleteWorkoutInput;
  status: PendingWorkoutStatus;
  retries: number;
  createdAt: string;
  lastError: string | null;
}

export interface PersistedQueryRecord {
  namespace: string;
  key: string;
  queryKey: readonly unknown[];
  data: unknown;
  updatedAt: number;
}

class BerserkGymOfflineDatabase extends Dexie {
  cachedRoutines!: Table<CachedRoutineRecord, [number, number]>;
  activeWorkoutDrafts!: Table<ActiveWorkoutDraftRecord, string>;
  pendingWorkoutsQueue!: Table<PendingWorkoutRecord, string>;
  persistedQueries!: Table<PersistedQueryRecord, [string, string]>;

  constructor() {
    super('berserkgym-offline');
    this.version(1).stores({
      cached_routines: '&[userId+routineId], userId, kind, cachedAt',
      active_workout_draft: 'key, userId, routineId, updatedAt',
      pending_workouts_queue: 'clientMutationId, userId, status, createdAt',
    });
    this.version(2).stores({
      cached_routines: '&[userId+routineId], userId, kind, cachedAt',
      active_workout_draft: 'key, userId, routineId, updatedAt',
      pending_workouts_queue: 'clientMutationId, userId, status, createdAt',
      persisted_queries: '&[namespace+key], namespace, updatedAt',
    });
    this.version(3).stores({
      cached_routines: '&[userId+routineId], userId, kind, cachedAt',
      active_workout_draft: 'key, userId, routineId, updatedAt',
      pending_workouts_queue: 'clientMutationId, userId, status, createdAt',
      persisted_queries: '&[namespace+key], namespace, updatedAt',
    }).upgrade(async (transaction) => {
      await transaction.table('active_workout_draft').toCollection().modify((record: ActiveWorkoutDraftRecord) => {
        record.draft.blocks.forEach((block) => {
          block.sets.forEach((set) => {
            if (!set.setType) set.setType = 'NORMAL';
          });
        });
      });
    });
    this.cachedRoutines = this.table('cached_routines');
    this.activeWorkoutDrafts = this.table('active_workout_draft');
    this.pendingWorkoutsQueue = this.table('pending_workouts_queue');
    this.persistedQueries = this.table('persisted_queries');
  }
}

export const offlineDb = new BerserkGymOfflineDatabase();

export function queryCacheNamespace(queryKey: readonly unknown[], userId: number | null): string | null {
  const [root, section] = queryKey;
  if (root === 'exercises' || (root === 'routines' && section === 'templates')) return 'public';
  if (userId === null) return null;
  if (
    (root === 'routines' && section === 'mine' && queryKey[2] === userId)
    || (root === 'profile' && queryKey[1] === userId)
    || (root === 'ranks' && queryKey[1] === userId)
    || (root === 'streak' && queryKey[1] === userId)
  ) {
    return `user:${userId}`;
  }
  return null;
}

function persistedQueryKey(queryKey: readonly unknown[]): string {
  return JSON.stringify(queryKey);
}

export async function persistQuerySnapshot(
  namespace: string,
  queryKey: readonly unknown[],
  data: unknown,
  updatedAt: number,
): Promise<void> {
  await offlineDb.persistedQueries.put({
    namespace,
    key: persistedQueryKey(queryKey),
    queryKey,
    data,
    updatedAt,
  });
}

export function getPersistedQuerySnapshots(namespace: string): Promise<PersistedQueryRecord[]> {
  return offlineDb.persistedQueries.where('namespace').equals(namespace).toArray();
}

export async function deletePersistedQueryNamespace(namespace: string): Promise<void> {
  await offlineDb.persistedQueries.where('namespace').equals(namespace).delete();
}

export async function deleteUserReadCache(userId: number): Promise<void> {
  await Promise.all([
    deletePersistedQueryNamespace(`user:${userId}`),
    offlineDb.cachedRoutines.where('userId').equals(userId).delete(),
  ]);
}

export async function deletePersistedQuerySnapshot(
  namespace: string,
  queryKey: readonly unknown[],
): Promise<void> {
  await offlineDb.persistedQueries.delete([namespace, persistedQueryKey(queryKey)]);
}

export function cacheRoutine(userId: number, detail: RoutineDetail): Promise<[number, number]> {
  return offlineDb.cachedRoutines.put({
    userId,
    routineId: detail.routine.id,
    kind: detail.routine.kind,
    detail,
    cachedAt: new Date().toISOString(),
  });
}

export function getCachedRoutine(userId: number, routineId: number): Promise<CachedRoutineRecord | undefined> {
  return offlineDb.cachedRoutines.get([userId, routineId]);
}

export function getCachedRoutines(userId: number): Promise<CachedRoutineRecord[]> {
  return offlineDb.cachedRoutines.where('userId').equals(userId).toArray();
}

export function workoutDraftKey(userId: number, routineId: number | null): string {
  return `${userId}:${routineId ?? 'free'}`;
}

export function saveActiveWorkoutDraft(record: ActiveWorkoutDraftRecord): Promise<string> {
  return offlineDb.activeWorkoutDrafts.put(record);
}

export function getActiveWorkoutDraft(userId: number, routineId: number | null): Promise<ActiveWorkoutDraftRecord | undefined> {
  return offlineDb.activeWorkoutDrafts.get(workoutDraftKey(userId, routineId));
}

export function getActiveWorkoutDrafts(userId: number): Promise<ActiveWorkoutDraftRecord[]> {
  return offlineDb.activeWorkoutDrafts.where('userId').equals(userId).sortBy('updatedAt');
}

export function deleteActiveWorkoutDraft(userId: number, routineId: number | null): Promise<void> {
  return offlineDb.activeWorkoutDrafts.delete(workoutDraftKey(userId, routineId));
}

export async function enqueueWorkout(userId: number, body: CompleteWorkoutInput): Promise<void> {
  await offlineDb.pendingWorkoutsQueue.put({
    clientMutationId: body.clientMutationId,
    userId,
    body,
    status: 'PENDING',
    retries: 0,
    createdAt: new Date().toISOString(),
    lastError: null,
  });
}

export function getPendingWorkouts(userId: number): Promise<PendingWorkoutRecord[]> {
  return offlineDb.pendingWorkoutsQueue.where('userId').equals(userId).sortBy('createdAt');
}

export function resetStaleWorkoutSyncs(userId: number): Promise<number> {
  return offlineDb.pendingWorkoutsQueue.where({ userId, status: 'SYNCING' }).modify({ status: 'PENDING' });
}

export function updatePendingWorkout(
  clientMutationId: string,
  update: Partial<Pick<PendingWorkoutRecord, 'status' | 'retries' | 'lastError'>>,
): Promise<number> {
  return offlineDb.pendingWorkoutsQueue.update(clientMutationId, update);
}

export function deletePendingWorkout(clientMutationId: string): Promise<void> {
  return offlineDb.pendingWorkoutsQueue.delete(clientMutationId);
}
