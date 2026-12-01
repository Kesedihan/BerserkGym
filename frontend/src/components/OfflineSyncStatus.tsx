import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useInvalidateAfterWorkout } from '@/api/hooks';
import { Button, cx } from '@/components/ui';
import { getPendingWorkouts, resetStaleWorkoutSyncs } from '@/lib/offline-storage';
import { syncPendingWorkouts } from '@/lib/offline-sync';
import { useAuth } from '@/lib/auth-store';

export function OfflineSyncStatus() {
  const user = useAuth((state) => state.user);
  const queryClient = useQueryClient();
  const invalidateAfterWorkout = useInvalidateAfterWorkout();
  const [online, setOnline] = useState(navigator.onLine);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const userId = user?.id;
  const enabled = !!userId && (user?.role === 'USER' || user?.athleteAccess);
  const queueQuery = useQuery({
    queryKey: ['offline-workout-queue', userId],
    queryFn: () => getPendingWorkouts(userId!),
    enabled,
    refetchInterval: 5_000,
  });

  const sync = useCallback(async () => {
    if (!userId || !navigator.onLine) return;
    setSyncing(true);
    setSyncError(null);
    try {
      const completed = await syncPendingWorkouts(userId);
      if (completed > 0) invalidateAfterWorkout();
      await queryClient.invalidateQueries({ queryKey: ['offline-workout-queue', userId] });
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : 'No se pudo sincronizar el entrenamiento.');
    } finally {
      setSyncing(false);
    }
  }, [invalidateAfterWorkout, queryClient, userId]);

  useEffect(() => {
    if (!enabled || !userId) return;
    void resetStaleWorkoutSyncs(userId)
      .then(() => sync())
      .catch((error: unknown) => setSyncError(error instanceof Error ? error.message : 'No se pudo preparar la cola local.'));
    const updateOnline = () => {
      setOnline(navigator.onLine);
      if (navigator.onLine) void sync();
    };
    const handleWorkerMessage = (event: MessageEvent<{ type?: string }>) => {
      if (event.data?.type === 'SYNC_PENDING_WORKOUTS') void sync();
    };
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    navigator.serviceWorker?.addEventListener('message', handleWorkerMessage);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
      navigator.serviceWorker?.removeEventListener('message', handleWorkerMessage);
    };
  }, [enabled, sync, userId]);

  const pending = queueQuery.data ?? [];
  const reviewRequired = pending.filter((workout) => workout.status === 'REVIEW_REQUIRED');
  const hasRetryableWorkouts = pending.some((workout) => workout.status !== 'REVIEW_REQUIRED');
  if (!enabled || (online && pending.length === 0 && !syncError)) return null;

  return (
    <aside
      className="fixed right-3 top-20 z-40 flex max-w-[calc(100vw-1.5rem)] items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2 shadow-lg"
      role="status"
      aria-live="polite"
    >
      {online ? <Wifi className="size-4 shrink-0 text-brand" /> : <WifiOff className="size-4 shrink-0 text-warn" />}
      <div className="min-w-0 text-xs">
        <div className="font-semibold">
          {!online ? 'Sin conexión' : `${pending.length} entrenamiento${pending.length === 1 ? '' : 's'} pendiente${pending.length === 1 ? '' : 's'}`}
        </div>
        {syncError && <div className="text-danger">{syncError}</div>}
        {reviewRequired.length > 0 && (
          <div className="text-danger">
            {reviewRequired.length} entrenamiento{reviewRequired.length === 1 ? '' : 's'} requiere{reviewRequired.length === 1 ? '' : 'n'} revisión.
            {reviewRequired[0].lastError ? ` ${reviewRequired[0].lastError}` : ''}
          </div>
        )}
        {pending.some((workout) => workout.status === 'FAILED') && (
          <div className="text-muted">El último intento falló; puedes volver a intentarlo.</div>
        )}
      </div>
      {online && hasRetryableWorkouts && (
        <Button
          size="sm"
          variant="secondary"
          disabled={syncing}
          loading={syncing}
          onClick={() => void sync()}
          icon={<RefreshCw className={cx('size-3.5', syncing && 'animate-spin')} />}
        >
          Sincronizar ahora
        </Button>
      )}
    </aside>
  );
}
