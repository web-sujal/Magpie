import { v5 as uuidv5 } from 'uuid'
import type { ReminderKey } from '@/domain/reminders/settings'
import type { MagpieDB } from '../db'
import { run } from '../write'
import type { Ctx } from './context'

/** Settings that follow the user across devices. One row per key, so devices never clash. */
export type SettingKey =
  | 'theme'
  | 'navOff'
  | 'detailsPosition'
  | 'somedaySize'
  | 'daysShown'
  | 'lastTab'
  | 'name'
  | 'avatar'
  | 'newsTold'
  | 'newsSeen'
  | ReminderKey

const SETTINGS_NAMESPACE = '0b8f6c3a-2d41-4e9b-a7c5-1f2e3d4c5b6a'
export const settingId = (key: SettingKey) => uuidv5(key, SETTINGS_NAMESPACE)

export const setSetting = (db: MagpieDB, key: SettingKey, value: unknown, ctx: Ctx = {}) =>
  run(db, async () => [{ table: 'settings', id: settingId(key), fields: { key, value } }], { now: ctx.now })

export const getSetting = async <T>(db: MagpieDB, key: SettingKey, fallback: T): Promise<T> => {
  const row = await db.settings.get(settingId(key))
  return row && !row.deleted_at && row.value !== null ? (row.value as T) : fallback
}
