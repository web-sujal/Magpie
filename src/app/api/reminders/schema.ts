import { z } from 'zod'

/** Only real push services: our server calls this address, so it must never be pointed anywhere else. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /^web\.push\.apple\.com$/]

const endpoint = z
  .url({ protocol: /^https$/ })
  .max(1000)
  .refine((value) => {
    const url = URL.parse(value)
    return !!url && !url.port && PUSH_HOSTS.some((host) => host.test(url.hostname))
  })

const timezone = z
  .string()
  .max(64)
  .refine((zone) => {
    try {
      return !!new Intl.DateTimeFormat('en', { timeZone: zone })
    } catch {
      return false
    }
  })

const key = (max: number) =>
  z
    .string()
    .regex(/^[\w-]+={0,2}$/)
    .max(max)

export const deviceSchema = z.object({ endpoint, p256dh: key(200), auth: key(100), timezone, hello: z.boolean().default(false) })
export const removeSchema = z.object({ endpoint })
export const actSchema = z.object({
  action: z.enum(['done', 'later']),
  timezone,
  task: z.object({ id: z.uuid(), series_id: z.uuid().nullable(), occurrence_on: z.iso.date().nullable() }),
})
