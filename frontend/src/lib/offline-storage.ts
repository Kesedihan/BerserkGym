import Dexie, { type Table } from 'dexie';
import type { CompleteWorkoutInput, Exercise, RoutineDetail } from '@/types/api';

export interface WorkoutDraftSet {
  reps: number | null;
  weightKg: number | null;
  done: boolean;
}

export interface WorkoutDraftBlock {
  key: string;
  exercise: Exercise;
  sets: WorkoutDraftSet[];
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

class BerserkGymOfflineDatabase extends Dexie {
  cachedRoutines!: Table<CachedRoutineRecord, [number, number]>;
  activeWorkoutDrafts!: Table<ActiveWorkoutDraftRecord, string>;
  pendingWorkoutsQueue!: Table<PendingWorkoutRecord, string>;

  constructor() {
    super('berserkgym-offline');
    this.version(1).stores({
      cached_routines: '&[userId+routineId], userId, kind, cachedAt',
      active_workout_draft: 'key, userId, routineId, updatedAt',
      pending_workouts_queue: 'clientMutationId, userId, status, createdAt',
    });
    this.cachedRoutines = this.table('cached_routines');
    this.activeWorkoutDrafts = this.table('active_workout_draft');
    this.pendingWorkoutsQueue = this.table('pending_workouts_queue');
  }
}

export const offlineDb = new BerserkGymOfflineDatabase();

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
