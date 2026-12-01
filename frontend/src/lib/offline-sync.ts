import { api, apiError } from '@/lib/api';
import {
  deletePendingWorkout,
  getPendingWorkouts,
  updatePendingWorkout,
} from '@/lib/offline-storage';

const activeSyncs = new Map<number, Promise<number>>();

export function requestWorkoutBackgroundSync(): void {
  if (!('serviceWorker' in navigator)) return;
  void navigator.serviceWorker.ready
    .then((registration) => {
      const syncRegistration = registration as ServiceWorkerRegistration & {
        sync?: { register(tag: string): Promise<void> };
      };
      return syncRegistration.sync?.register('pending-workouts');
    })
    .catch((error: unknown) => console.warn('No se pudo programar la sincronización en segundo plano.', error));
}

export function syncPendingWorkouts(userId: number): Promise<number> {
  const active = activeSyncs.get(userId);
  if (active) return active;

  const sync = (async () => {
    const pending = await getPendingWorkouts(userId);
    let completed = 0;
    for (const workout of pending) {
      if (workout.status === 'SYNCING' || workout.status === 'REVIEW_REQUIRED') continue;
      const retries = workout.retries + 1;
      await updatePendingWorkout(workout.clientMutationId, { status: 'SYNCING', retries, lastError: null });
      try {
        await api.post('/workouts', workout.body);
        await deletePendingWorkout(workout.clientMutationId);
        completed += 1;
      } catch (error) {
        const apiFailure = apiError(error);
        const retryable = apiFailure.status === 0
          || apiFailure.status === 408
          || apiFailure.status === 429
          || apiFailure.status >= 500;
        const fieldErrors = Object.values(apiFailure.fields ?? {}).join(' ');
        await updatePendingWorkout(workout.clientMutationId, {
          status: retryable ? 'FAILED' : 'REVIEW_REQUIRED',
          lastError: fieldErrors ? `${apiFailure.message}: ${fieldErrors}` : apiFailure.message,
        });
      }
    }
    return completed;
  })();

  activeSyncs.set(userId, sync);
  void sync.then(
    () => activeSyncs.delete(userId),
    () => activeSyncs.delete(userId),
  );
  return sync;
}
