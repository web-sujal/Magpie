'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback } from 'react'
import { db } from '@/data'
import { setSetting, settingId, type SettingKey } from '@/data/commands/settings'

/** A synced setting, live, with a setter. */
export const useSetting = <T>(key: SettingKey, fallback: T): [T, (value: T) => void] => {
  const value = useLiveQuery(async () => {
    const row = await db.settings.get(settingId(key))
    return row && !row.deleted_at && row.value !== null ? (row.value as T) : fallback
  }, [key])
  const set = useCallback((next: T) => void setSetting(db, key, next), [key])
  return [value ?? fallback, set]
}
