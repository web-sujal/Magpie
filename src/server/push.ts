import 'server-only'
import { createHash } from 'node:crypto'
import { sendNotification, WebPushError } from 'web-push'
import { SITE } from '@/lib/site'
import type { PushPort } from './ports'

/**
 * Hand one message to the browser's push service (Google's FCM for Chrome).
 *
 * `web-push` does two things here:
 *  1. locks the message with the browser's own keys, so Google carries it but cannot read it;
 *  2. signs the request with our VAPID key, so nobody else can send to this address.
 *
 * The service keeps the message for an offline phone for `ttlMinutes`, then drops it.
 */
export const sendPush: PushPort = async (to, message, { tag, ttlMinutes }) => {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  if (!publicKey || !privateKey) throw new Error('Push keys are not set')
  try {
    await sendNotification({ endpoint: to.endpoint, keys: { p256dh: to.p256dh, auth: to.auth } }, JSON.stringify(message), {
      vapidDetails: { subject: SITE, publicKey, privateKey },
      TTL: ttlMinutes * 60,
      // Wakes a sleeping phone. Without it Android may hold the message until the screen is on.
      urgency: 'high',
      // While the phone is offline, a newer message with the same topic replaces the waiting one.
      topic: createHash('sha256').update(tag).digest('base64url').slice(0, 32),
      timeout: 10_000,
    })
    return 'sent'
  } catch (error) {
    // 404 and 410: the browser was reset, or notifications were turned off there.
    if (error instanceof WebPushError && (error.statusCode === 404 || error.statusCode === 410)) return 'gone'
    // Never the address or the message: only what went wrong.
    console.error('push failed', error instanceof WebPushError ? error.statusCode : (error as Error).message)
    return 'failed'
  }
}
