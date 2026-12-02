import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/lib/api';
import { deletePendingWorkout, getPendingWorkouts, updatePendingWorkout, type PendingWorkoutRecord } from '@/lib/offline-storage';
import { syncPendingWorkouts } from './offline-sync';

vi.mock('@/lib/api', () => ({
  api: { post: vi.fn() },
  apiError: (error: unknown) => {
    const status = typeof error === 'object' && error !== null && 'status' in error
      ? Number(error.status)
      : 0;
    return { status, code: 'TEST', message: `Error ${status}` };
  },
}));

vi.mock('@/lib/offline-storage', () => ({
  deletePendingWorkout: vi.fn().mockResolvedValue(undefined),
  getPendingWorkouts: vi.fn(),
  updatePendingWorkout: vi.fn().mockResolvedValue(1),
}));

function workout(status: PendingWorkoutRecord['status'] = 'PENDING'): PendingWorkoutRecord {
  const clientMutationId = `offline-${status}`;
  return {
    clientMutationId,
    userId: 42,
    body: {
      routineId: null,
      title: 'Entrenamiento',
      note: null,
      startedAt: '2026-03-10T10:00:00Z',
      finishedAt: '2026-03-10T11:00:00Z',
      sets: [],
      images: [],
      clientMutationId,
    },
    status,
    retries: 0,
    createdAt: '2026-03-10T11:00:00Z',
    lastError: null,
  };
}

describe('offline workout synchronization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('marks validation errors for review rather than retrying them', async () => {
    vi.mocked(getPendingWorkouts).mockResolvedValue([workout()]);
    vi.mocked(api.post).mockRejectedValue({ status: 422 });

    await syncPendingWorkouts(4201);

    expect(updatePendingWorkout).toHaveBeenLastCalledWith(
      'offline-PENDING',
      expect.objectContaining({ status: 'REVIEW_REQUIRED' }),
    );
    expect(deletePendingWorkout).not.toHaveBeenCalled();
  });

  it('keeps network and server failures retryable', async () => {
    vi.mocked(getPendingWorkouts).mockResolvedValue([workout()]);
    vi.mocked(api.post).mockRejectedValue({ status: 503 });

    await syncPendingWorkouts(4202);

    expect(updatePendingWorkout).toHaveBeenLastCalledWith(
      'offline-PENDING',
      expect.objectContaining({ status: 'FAILED' }),
    );
  });

  it('retries rate-limited requests', async () => {
    vi.mocked(getPendingWorkouts).mockResolvedValue([workout()]);
    vi.mocked(api.post).mockRejectedValue({ status: 429 });

    await syncPendingWorkouts(4204);

    expect(updatePendingWorkout).toHaveBeenLastCalledWith(
      'offline-PENDING',
      expect.objectContaining({ status: 'FAILED' }),
    );
  });

  it('retries network errors without an HTTP response', async () => {
    vi.mocked(getPendingWorkouts).mockResolvedValue([workout()]);
    vi.mocked(api.post).mockRejectedValue(new Error('Network Error'));

    await syncPendingWorkouts(4205);

    expect(updatePendingWorkout).toHaveBeenLastCalledWith(
      'offline-PENDING',
      expect.objectContaining({ status: 'FAILED' }),
    );
  });

  it('does not send workouts that already require review', async () => {
    vi.mocked(getPendingWorkouts).mockResolvedValue([workout('REVIEW_REQUIRED')]);

    await syncPendingWorkouts(4203);

    expect(api.post).not.toHaveBeenCalled();
    expect(updatePendingWorkout).not.toHaveBeenCalled();
  });
});
