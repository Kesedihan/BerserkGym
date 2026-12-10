import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Exercise } from '@/types/api';
import { cacheExerciseImages, getExerciseImageCacheProgress } from './exercise-image-cache';

function exercise(id: number): Exercise {
  const image = `https://images.example/exercises/move-${id}/0.jpg`;
  return {
    id,
    name: `Exercise ${id}`,
    muscleGroup: 'CHEST',
    mechanic: 'COMPOUND',
    equipmentType: 'Barra',
    equipmentId: null,
    equipmentCode: null,
    equipmentStatus: null,
    available: true,
    alternativeId: null,
    alternativeName: null,
    liftKey: null,
    description: null,
    imageUrl: image,
    imageUrls: [image, `https://images.example/exercises/move-${id}/1.jpg`],
    videoUrl: null,
    sourceId: null,
    bodyPart: null,
    target: null,
    secondaryMuscles: [],
    instructionsEs: null,
    rankable: true,
  };
}

describe('offline exercise image cache', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('deduplicates image URLs, limits downloads to five, and reuses cached entries', async () => {
    const stored = new Map<string, Response>();
    const cache = {
      match: vi.fn(async (request: string | Request) => stored.get(typeof request === 'string' ? request : request.url)),
      put: vi.fn(async (request: string | Request, response: Response) => {
        stored.set(typeof request === 'string' ? request : request.url, response);
      }),
    };
    let active = 0;
    let maximumActive = 0;
    const fetchMock = vi.fn(async () => {
      active += 1;
      maximumActive = Math.max(maximumActive, active);
      await new Promise((resolve) => setTimeout(resolve, 2));
      active -= 1;
      return new Response('image');
    });
    vi.stubGlobal('caches', { open: vi.fn().mockResolvedValue(cache) });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('navigator', { storage: { persist: vi.fn().mockResolvedValue(true) } });

    const catalog = Array.from({ length: 8 }, (_, index) => exercise(index + 1));
    const first = await cacheExerciseImages(catalog);

    expect(first).toEqual({ total: 16, downloaded: 16, cached: 0, failed: 0 });
    expect(maximumActive).toBe(5);
    expect(getExerciseImageCacheProgress().status).toBe('complete');

    const second = await cacheExerciseImages(catalog);
    expect(second).toEqual({ total: 16, downloaded: 0, cached: 16, failed: 0 });
    expect(fetchMock).toHaveBeenCalledTimes(16);
  });
});
