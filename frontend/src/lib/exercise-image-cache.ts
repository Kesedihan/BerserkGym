import { API_URL } from '@/lib/api';
import type { Exercise } from '@/types/api';
import { useEffect, useState, useSyncExternalStore } from 'react';

export const EXERCISE_IMAGE_CACHE = 'exercise-images-v1';
const MAX_CONCURRENT_DOWNLOADS = 5;

export interface ExerciseImageCacheProgress {
  status: 'idle' | 'downloading' | 'complete' | 'error';
  total: number;
  completed: number;
  downloaded: number;
  cached: number;
  failed: number;
}

export interface ExerciseImageCacheResult {
  total: number;
  downloaded: number;
  cached: number;
  failed: number;
}

const listeners = new Set<() => void>();
const inFlight = new Map<string, Promise<boolean>>();
const downloadWaiters: Array<() => void> = [];
let currentDownloads = 0;
let progressRun = 0;
let persistenceRequested = false;
let progress: ExerciseImageCacheProgress = {
  status: 'idle',
  total: 0,
  completed: 0,
  downloaded: 0,
  cached: 0,
  failed: 0,
};

export function resolveExerciseImageUrl(url: string): string {
  return url.startsWith('/exercises/') ? `${API_URL}${url}` : url;
}

export function subscribeExerciseImageCacheProgress(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getExerciseImageCacheProgress(): ExerciseImageCacheProgress {
  return progress;
}

function publishProgress(next: ExerciseImageCacheProgress): void {
  progress = next;
  listeners.forEach((listener) => listener());
}

async function requestPersistentStorage(): Promise<void> {
  if (persistenceRequested || typeof navigator === 'undefined') return;
  persistenceRequested = true;
  if (typeof navigator.storage?.persist !== 'function') return;
  try {
    if (!await navigator.storage.persist()) {
      console.info('El navegador no concedió almacenamiento persistente; las imágenes se conservarán en Cache Storage mientras el dispositivo las mantenga.');
    }
  } catch (error) {
    console.warn('No se pudo solicitar almacenamiento persistente para las imágenes offline.', error);
  }
}

function exerciseImageUrls(exercises: Exercise[]): string[] {
  return [...new Set(exercises.flatMap((exercise) => [
    exercise.imageUrl,
    ...(exercise.imageUrls ?? []),
  ]).filter((url): url is string => !!url && /^https?:\/\//i.test(resolveExerciseImageUrl(url)))
    .map(resolveExerciseImageUrl))];
}

async function withDownloadSlot<T>(task: () => Promise<T>): Promise<T> {
  if (currentDownloads >= MAX_CONCURRENT_DOWNLOADS) {
    await new Promise<void>((resolve) => downloadWaiters.push(resolve));
  } else {
    currentDownloads += 1;
  }
  try {
    return await task();
  } finally {
    const next = downloadWaiters.shift();
    if (next) next();
    else currentDownloads -= 1;
  }
}

function cacheImage(cache: Cache, url: string): Promise<boolean> {
  const active = inFlight.get(url);
  if (active) return active;

  const download = withDownloadSlot(async () => {
    if (await cache.match(url, { ignoreVary: true })) return false;

    let response: Response;
    try {
      response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    } catch {
      response = await fetch(url, { mode: 'no-cors', credentials: 'omit' });
    }
    if (response.type !== 'opaque' && !response.ok) {
      throw new Error(`No se pudo descargar la imagen (${response.status}).`);
    }
    await cache.put(url, response);
    return true;
  }).finally(() => inFlight.delete(url));

  inFlight.set(url, download);
  return download;
}

export async function cacheExerciseImages(exercises: Exercise[]): Promise<ExerciseImageCacheResult> {
  const urls = exerciseImageUrls(exercises);
  const run = ++progressRun;
  const result: ExerciseImageCacheResult = { total: urls.length, downloaded: 0, cached: 0, failed: 0 };
  publishProgress({ status: urls.length ? 'downloading' : 'complete', total: urls.length, completed: 0, downloaded: 0, cached: 0, failed: 0 });

  try {
    if (typeof caches === 'undefined') throw new Error('Cache Storage no está disponible en este dispositivo.');
    await requestPersistentStorage();
    const cache = await caches.open(EXERCISE_IMAGE_CACHE);
    await Promise.all(urls.map(async (url) => {
      try {
        if (await cacheImage(cache, url)) result.downloaded += 1;
        else result.cached += 1;
      } catch (error) {
        result.failed += 1;
        console.warn(`No se pudo guardar una imagen del catálogo para uso offline: ${url}`, error);
      } finally {
        if (run === progressRun) {
          publishProgress({
            status: 'downloading',
            total: result.total,
            completed: result.downloaded + result.cached + result.failed,
            downloaded: result.downloaded,
            cached: result.cached,
            failed: result.failed,
          });
        }
      }
    }));
    if (run === progressRun) {
      publishProgress({
        status: result.failed ? 'error' : 'complete',
        total: result.total,
        completed: result.total,
        downloaded: result.downloaded,
        cached: result.cached,
        failed: result.failed,
      });
    }
    return result;
  } catch (error) {
    if (run === progressRun) {
      publishProgress({ status: 'error', total: urls.length, completed: result.failed, downloaded: 0, cached: 0, failed: urls.length });
    }
    throw error;
  }
}

async function readableCachedImageUrl(url: string): Promise<string | null> {
  if (typeof caches === 'undefined') return null;
  const cache = await caches.open(EXERCISE_IMAGE_CACHE);
  const response = await cache.match(url, { ignoreVary: true });
  if (!response || response.type === 'opaque') return null;
  return URL.createObjectURL(await response.blob());
}

export function useCachedExerciseImageUrl(url: string): string | null {
  const [cachedUrl, setCachedUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setCachedUrl(null);
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      return () => {
        active = false;
      };
    }
    void readableCachedImageUrl(url)
      .then((result) => {
        if (active && result) {
          objectUrl = result;
          setCachedUrl(result);
        } else if (result) {
          URL.revokeObjectURL(result);
        }
      })
      .catch((error: unknown) => console.warn('No se pudo leer la imagen desde Cache Storage.', error));
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  return cachedUrl;
}

export function useExerciseImageCacheProgress(): ExerciseImageCacheProgress {
  return useSyncExternalStore(subscribeExerciseImageCacheProgress, getExerciseImageCacheProgress, getExerciseImageCacheProgress);
}
