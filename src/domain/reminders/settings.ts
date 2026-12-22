import type { Time } from '../dates/time'

/** A daily note: whether it comes, and when. */
export type Daily = { on: boolean; at: Time }
export type ReminderSettings = { remindTasks: boolean; remindMorning: Daily; remindNight: Daily }
export type ReminderKey = keyof ReminderSettings

/** What a person starts with when they first turn reminders on. The server reads only what was saved. */
export const REMINDER_DEFAULTS: ReminderSettings = {
  remindTasks: true,
  remindMorning: { on: true, at: '08:30' },
  remindNight: { on: true, at: '21:30' },
}
