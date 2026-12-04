import { clientsClaim } from 'workbox-core';
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

declare let self: ServiceWorkerGlobalScope & {
  readonly __WB_MANIFEST: Array<
    import('workbox-precaching').PrecacheEntry | string
  >;
};

void self.skipWaiting();
clientsClaim();

precacheAndRoute(self.__WB_MANIFEST);

// Serve every navigation from the precached app shell without touching the
// network: an iOS home-screen app shows an "airplane mode" alert and a blank
// page when a launch navigation fails, even if a cached fallback follows.
// New builds still arrive through the service worker update.
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')));
cleanupOutdatedCaches();

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !key.startsWith('workbox-precache'))
            .map((key) => caches.delete(key)),
        ),
      ),
  );
});
