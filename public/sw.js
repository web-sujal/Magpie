// Magpie service worker: keeps the app opening with no network.
// Data lives in IndexedDB, so this only caches the app itself.
const VERSION = 'magpie-v1'
const PAGES = ['/', '/someday', '/settings']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(PAGES))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

const put = async (request, response) => {
  if (response.ok && response.type === 'basic') {
    const cache = await caches.open(VERSION)
    await cache.put(request, response.clone())
  }
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  // Pages: fresh when online, the saved copy when not.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => put(request, response))
        .catch(async () => (await caches.match(request, { ignoreSearch: true })) ?? (await caches.match('/'))),
    )
    return
  }

  // Built files never change under the same name.
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request).then((response) => put(request, response))))
    return
  }

  // Everything else (prefetches, icons, fonts): saved copy first, refreshed in the background.
  event.respondWith(
    caches.match(request).then((hit) => {
      const fresh = fetch(request)
        .then((response) => put(request, response))
        .catch(() => hit)
      return hit ?? fresh
    }),
  )
})
