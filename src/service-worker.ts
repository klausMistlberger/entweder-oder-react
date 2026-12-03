import { clientsClaim } from 'workbox-core';
import {
  cleanupOutdatedCaches,
  matchPrecache,
  precacheAndRoute,
} from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { NetworkOnly } from 'workbox-strategies';

declare let self: ServiceWorkerGlobalScope & {
  readonly __WB_MANIFEST: Array<
    import('workbox-precaching').PrecacheEntry | string
  >;
};

void self.skipWaiting();
clientsClaim();

registerRoute(
  new NavigationRoute(
    new NetworkOnly({
      plugins: [
        {
          handlerDidError: async () =>
            (await matchPrecache('/index.html')) ?? Response.error(),
        },
      ],
    }),
  ),
);

precacheAndRoute(self.__WB_MANIFEST);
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
