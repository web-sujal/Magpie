/** The public half of our key pair. The browser ties its address to it, so only our server can use that address. */
const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY

export type PushDetails = { endpoint: string; p256dh: string; auth: string; timezone: string }

export const pushSupported = () => !!PUBLIC_KEY && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const registration = async () => (await navigator.serviceWorker.getRegistration()) ?? null

const base64Url = (buffer: ArrayBuffer | null) =>
  btoa(String.fromCharCode(...new Uint8Array(buffer ?? new ArrayBuffer(0))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

const toBytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

const details = (sub: PushSubscription): PushDetails => ({
  endpoint: sub.endpoint,
  p256dh: base64Url(sub.getKey('p256dh')),
  auth: base64Url(sub.getKey('auth')),
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
})

/**
 * Ask the browser's push service for this browser's private address, or get the
 * one it already has. Needs permission first. Null when it cannot be had.
 */
export const subscribe = async (): Promise<PushDetails | null> => {
  const worker = await registration()
  if (!worker || !PUBLIC_KEY || Notification.permission !== 'granted') return null
  const key = toBytes(PUBLIC_KEY)
  const existing = await worker.pushManager.getSubscription()
  // An address made for an older key pair no longer works.
  if (existing && base64Url(existing.options.applicationServerKey) === base64Url(key.buffer)) return details(existing)
  await existing?.unsubscribe()
  return details(await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }))
}

/** Give the address up. Returns it, so the server can forget it too. */
export const unsubscribe = async (): Promise<string | null> => {
  const sub = await (await registration())?.pushManager?.getSubscription()
  if (!sub) return null
  await sub.unsubscribe()
  return sub.endpoint
}
