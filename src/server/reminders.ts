import { addMinutes, momentIn, splitMoment } from '@/domain/dates/time'
import { keyAfterLastOpen } from '@/domain/order/order'
import { dueNotices, type TaskTarget } from '@/domain/reminders/due'
import { occurrenceId } from '@/domain/repeat/occurrences'
import { formatClock } from '@/domain/sync/clock'
import type { DevicePort, PushPort, ReminderPort, StorePort } from './ports'

/**
 * One run of the timer: find what is due, claim it, send it, and note how it went.
 * Claiming first means two runs at once never both send. Letting go after a
 * failure means the next minute tries again, until it is two hours late.
 */
export const runReminders = async (reminders: ReminderPort, push: PushPort, now = new Date()) => {
  const result = { sent: 0, failed: 0 }
  const devices = await reminders.due()
  await Promise.all(
    devices.map(async ({ device, ...input }) => {
      for (const { keys, ttl, ...message } of dueNotices(input, now)) {
        const mine = await reminders.claim(device.id, keys)
        // Someone else has part of a group: leave it to them, the rest comes next minute.
        if (mine.length < keys.length) {
          if (mine.length) await reminders.finish(device.id, mine, false)
          continue
        }
        const outcome = await push(device, message, { tag: message.tag, ttlMinutes: ttl })
        if (outcome === 'gone') return reminders.forget(device.id)
        await reminders.finish(device.id, keys, outcome === 'sent')
        result[outcome]++
      }
    }),
  )
  return result
}

export type NotificationAction = 'done' | 'later'

/**
 * A button on a notification. It becomes an ordinary change, the same as if it
 * was made in the app, so every device gets it by syncing. A repeat nobody has
 * opened is stored first, with the id every device would give it.
 */
export const actOnTask = async (
  { store, devices }: { store: StorePort; devices: DevicePort },
  userId: string,
  target: TaskTarget,
  action: NotificationAction,
  timezone: string,
  now = new Date(),
): Promise<boolean> => {
  const { task, series } = await devices.find(userId, target.id, target.series_id)
  if (task?.deleted_at || task?.done_at) return true
  const fields: Record<string, unknown> = {}

  if (!task) {
    const day = target.occurrence_on
    if (!series || series.deleted_at || !day || occurrenceId(series.id, day) !== target.id) return false
    Object.assign(fields, {
      kind: 'task',
      text: series.text,
      highlight: series.highlight,
      notes: series.notes,
      at_time: series.at_time ?? null,
      scheduled_on: day,
      list_id: null,
      position: keyAfterLastOpen(await devices.dayOf(userId, day)),
      series_id: series.id,
      occurrence_on: day,
    })
  }

  if (action === 'done') fields.done_at = now.toISOString()
  else {
    const { day, time } = splitMoment(addMinutes(momentIn(timezone, now), 60))
    Object.assign(fields, { at_time: time, scheduled_on: day, list_id: null })
  }

  const clock = formatClock({ wall: now.getTime(), counter: 0, device: 'notice' })
  const clocks = Object.fromEntries(Object.keys(fields).map((field) => [field, clock]))
  const { accepted } = await store.push(userId, [{ table: 'tasks', id: target.id, fields, clocks }])
  return accepted.includes(target.id)
}
