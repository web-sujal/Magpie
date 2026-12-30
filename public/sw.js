// Magpie service worker: keeps the app opening with no network.
// Data lives in IndexedDB, so this only caches the app itself.
const VERSION = 'magpie-v4'
const PAGES = ['/', '/someday', '/check-in', '/settings', '/whats-new']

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

/**
 * Another app's Share button. What was shared goes to the app after a #, a part
 * of the address that never leaves the phone. `useShared` saves it.
 */
const receive = async (request) => {
  const form = await request.formData()
  const shared = Object.fromEntries(['title', 'text', 'url'].map((name) => [name, String(form.get(name) ?? '').slice(0, 20000)]))
  return Response.redirect(`/someday#shared=${encodeURIComponent(JSON.stringify(shared))}`, 303)
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method === 'POST' && url.origin === self.location.origin && url.pathname === '/share') {
    event.respondWith(receive(request))
    return
  }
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

// ---------------------------------------------------------------- reminders
//
// The browser starts this file for a push even when Magpie is closed. The
// message was unlocked by the browser already; its shape is `Notice` in
// src/domain/reminders/due.ts.

const BUTTONS = [
  { action: 'done', title: 'Done' },
  { action: 'later', title: 'In an hour' },
]

const show = ({ title, body, tag, day, task }) =>
  self.registration.showNotification(title, {
    body,
    tag,
    icon: '/icons/icon-192.png',
    badge: '/icons/badge.png',
    data: { title, body, tag, day, task },
    actions: task ? BUTTONS : [],
  })

self.addEventListener('push', (event) => {
  if (event.data) event.waitUntil(show(event.data.json()))
})

const windows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true })

/** Bring Magpie to the front on the right day, or open it. */
const open = async (day) => {
  const [client] = await windows()
  if (!client) return self.clients.openWindow(day ? `/?day=${day}` : '/')
  client.postMessage({ type: 'open', day })
  return client.focus()
}

/** Tell our server, since the app may be closed. If that fails, the notification comes back instead of losing the tap. */
const act = async (action, data) => {
  let problem = 'No connection just now. Try again in a bit.'
  try {
    const response = await fetch('/api/reminders/act', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, task: data.task, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    })
    if (response.ok) {
      for (const client of await windows()) client.postMessage({ type: 'changed' })
      return
    }
    problem =
      response.status === 401 ? 'You’re signed out here. Tap to open Magpie and sign in.' : 'That didn’t go through. Try again in a bit.'
  } catch {
    // Offline.
  }
  await show({ ...data, body: problem })
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const data = event.notification.data ?? {}
  event.waitUntil(event.action && data.task ? act(event.action, data) : open(data.day))
})
