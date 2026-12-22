import { describe, expect, it } from 'vitest'
import { deviceSchema } from './schema'

const device = (endpoint: string, timezone = 'Asia/Calcutta') =>
  deviceSchema.safeParse({ endpoint, p256dh: 'BNc-_1', auth: 'k7f3a9', timezone }).success

describe('the address our server will call', () => {
  it('is a real push service', () => {
    expect(device('https://fcm.googleapis.com/fcm/send/abc:def')).toBe(true)
    expect(device('https://updates.push.services.mozilla.com/wpush/v2/abc')).toBe(true)
  })

  it.each([
    'http://fcm.googleapis.com/fcm/send/abc',
    'https://fcm.googleapis.com.evil.test/x',
    'https://fcm.googleapis.com:8443/x',
    'https://evil.test/?fcm.googleapis.com',
    'https://user@evil.test/fcm.googleapis.com',
    'https://127.0.0.1/x',
    'https://localhost/x',
  ])('never %s', (endpoint) => expect(device(endpoint)).toBe(false))

  it('comes with a real time zone', () => {
    expect(device('https://fcm.googleapis.com/fcm/send/abc', 'Mars/Base')).toBe(false)
  })
})
