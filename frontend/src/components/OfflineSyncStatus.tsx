import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useInvalidateAfterWorkout } from '@/api/hooks';
import { Button, cx, ErrorBox, Sheet } from '@/components/ui';
import { deletePendingWorkout, getPendingWorkouts, resetStaleWorkoutSyncs } from '@/lib/offline-storage';
import { syncPendingWorkouts } from '@/lib/offline-sync';
import { useAuth } from '@/lib/auth-store';

export function OfflineSyncStatus() {
  const user = useAuth((state) => state.user);
  const queryClient = useQueryClient();
  const invalidateAfterWorkout = useInvalidateAfterWorkout();
  const [online, setOnline] = useState(navigator.onLine);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [refreshOffline, setRefreshOffline] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const userId = user?.id;
  const enabled = !!userId && (user?.role === 'USER' || user?.athleteAccess);
  const queueQuery = useQuery({
    queryKey: ['offline-workout-queue', userId],
    queryFn: () => getPendingWorkouts(userId!),
    enabled,
    refetchInterval: 5_000,
  });
  const discardReview = useMutation({
    mutationFn: deletePendingWorkout,
    onSuccess: () => {
      setSyncError(null);
      setReviewOpen(false);
      return queryClient.invalidateQueries({ queryKey: ['offline-workout-queue', userId] });
    },
    onError: (error: unknown) => setSyncError(error instanceof Error ? error.message : 'No se pudo eliminar el registro local.'),
  });

  const sync = useCallback(async () => {
    if (!enabled || !userId || !navigator.onLine) return;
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
  }, [enabled, invalidateAfterWorkout, queryClient, userId]);

  useEffect(() => {
    if (!userId) return;
    if (enabled) {
      void resetStaleWorkoutSyncs(userId)
        .then(() => sync())
        .catch((error: unknown) => setSyncError(error instanceof Error ? error.message : 'No se pudo preparar la cola local.'));
    }
    const updateOnline = () => {
      setOnline(navigator.onLine);
      if (navigator.onLine) {
        setRefreshOffline(false);
        void sync();
        void queryClient.refetchQueries({ type: 'active' });
      }
    };
    const handleRefreshOffline = () => setRefreshOffline(true);
    const handleRefreshRestored = () => setRefreshOffline(false);
    const handleWorkerMessage = (event: MessageEvent<{ type?: string }>) => {
      if (event.data?.type === 'SYNC_PENDING_WORKOUTS') void sync();
    };
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    window.addEventListener('auth-refresh-offline', handleRefreshOffline);
    window.addEventListener('auth-refresh-restored', handleRefreshRestored);
    navigator.serviceWorker?.addEventListener('message', handleWorkerMessage);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
      window.removeEventListener('auth-refresh-offline', handleRefreshOffline);
      window.removeEventListener('auth-refresh-restored', handleRefreshRestored);
      navigator.serviceWorker?.removeEventListener('message', handleWorkerMessage);
    };
  }, [enabled, queryClient, sync, userId]);

  const pending = queueQuery.data ?? [];
  const reviewRequired = pending.filter((workout) => workout.status === 'REVIEW_REQUIRED');
  const hasRetryableWorkouts = pending.some((workout) => workout.status !== 'REVIEW_REQUIRED');
  if (!userId || (online && pending.length === 0 && !syncError && !refreshOffline)) return null;

  return (
    <aside
      className="fixed right-3 top-20 z-40 flex max-w-[calc(100vw-1.5rem)] items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2 shadow-lg"
      role="status"
      aria-live="polite"
    >
      {online ? <Wifi className="size-4 shrink-0 text-brand" /> : <WifiOff className="size-4 shrink-0 text-warn" />}
      <div className="min-w-0 text-xs">
        <div className="font-semibold">{!online ? 'Sin conexión' : refreshOffline ? 'Conexión inestable' : `${pending.length} entrenamiento${pending.length === 1 ? '' : 's'} pendiente${pending.length === 1 ? '' : 's'}`}</div>
        {refreshOffline && (
          <div className="text-muted">
            No se pudo renovar la sesión por un problema temporal. Conservamos tus datos y volveremos a intentar al recuperar conexión.
          </div>
        )}
        {syncError && <div className="text-danger">{syncError}</div>}
        {reviewRequired.length > 0 && (
          <div className="flex items-center gap-2 text-danger">
            <AlertCircle className="size-3.5 shrink-0" />
            <span>
              {reviewRequired.length} entrenamiento{reviewRequired.length === 1 ? '' : 's'} requiere{reviewRequired.length === 1 ? '' : 'n'} revisión.
            </span>
          </div>
        )}
        {!online && pending.some((workout) => workout.status !== 'REVIEW_REQUIRED') && (
          <div className="text-muted">Se intentará sincronizar cuando vuelvas a abrir la app con conexión.</div>
        )}
        {pending.some((workout) => workout.status === 'FAILED') && (
          <div className="text-muted">El último intento falló; puedes volver a intentarlo.</div>
        )}
      </div>
      {reviewRequired.length > 0 && (
        <Button size="sm" variant="secondary" onClick={() => setReviewOpen(true)}>
          Revisar
        </Button>
      )}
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
      <Sheet
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="Revisar entrenamientos"
        subtitle="Estos datos fueron rechazados y no se volverán a enviar automáticamente."
      >
        <div className="space-y-3">
          {reviewRequired.map((workout) => (
            <div key={workout.clientMutationId} className="card p-4">
              <div className="font-semibold">{workout.body.title}</div>
              <p className="mt-1 text-sm text-danger">{workout.lastError ?? 'El servidor no aceptó este entrenamiento.'}</p>
              <p className="mt-2 text-xs text-muted">
                Si eliminas el registro, perderás sus series y notas guardadas en este dispositivo. Podrás volver a registrar el entrenamiento después de corregir los datos.
              </p>
              <Button
                size="sm"
                variant="danger"
                className="mt-3"
                loading={discardReview.isPending && discardReview.variables === workout.clientMutationId}
                onClick={() => {
                  if (window.confirm('¿Eliminar este entrenamiento guardado en el dispositivo?')) {
                    discardReview.mutate(workout.clientMutationId);
                  }
                }}
              >
                Eliminar registro local
              </Button>
            </div>
          ))}
          <ErrorBox message={syncError} />
        </div>
      </Sheet>
    </aside>
  );
}
