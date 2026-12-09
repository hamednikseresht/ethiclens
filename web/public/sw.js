// Retires the old service worker.
//
// Before the move to Next, installed copies registered a worker here that
// cached the previous bundle's assets and an offline page. Left alone it would
// keep serving that bundle in front of the new app. A worker file cannot be
// deleted from a browser, only replaced, so this one drops its caches, removes
// the registration and reloads any open tab onto the live site.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) await caches.delete(key);
    await self.registration.unregister();
    for (const client of await self.clients.matchAll({ type: 'window' })) {
      client.navigate(client.url).catch(() => {});
    }
  })());
});
