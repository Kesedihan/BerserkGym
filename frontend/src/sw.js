import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';

const EXERCISE_IMAGE_CACHE = 'exercise-images-v1';
clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
registerRoute(
  ({ request, url }) => request.destination === 'image' && /\/exercises\/[^/]+\/[01]\.jpg$/i.test(url.pathname),
  new CacheFirst({
    cacheName: EXERCISE_IMAGE_CACHE,
    matchOptions: { ignoreVary: true },
    plugins: [{
      cacheWillUpdate: async ({ response }) =>
        response.status === 200 || response.type === 'opaque' ? response : null,
    }],
  }),
);
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), {
  denylist: [/^\/api\//],
}));

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data?.text() ?? '' };
  }

  const title = payload.title || 'BerserkGym';
  event.waitUntil(self.registration.showNotification(title, {
    body: payload.body || '',
    icon: payload.icon || '/icons/pwa-icon-192.png',
    badge: '/icons/pwa-icon-192.png',
    data: { url: payload.url || '/' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL(event.notification.data?.url || '/', self.location.origin);
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (new URL(client.url).origin === target.origin && 'focus' in client) {
        await client.navigate(target.href);
        return client.focus();
      }
    }
    return self.clients.openWindow(target.href);
  })());
});

self.addEventListener('sync', (event) => {
  if (event.tag !== 'pending-workouts') return;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) client.postMessage({ type: 'SYNC_PENDING_WORKOUTS' });
  })());
});
