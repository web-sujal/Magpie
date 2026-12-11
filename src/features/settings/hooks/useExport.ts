'use client'

import { useCallback } from 'react'
import { dayOf } from '@/domain/dates/dates'
import { db } from '@/data'
import { exportDevice } from '@/data/export'

const save = (name: string, body: string) => {
  const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Saves everything on this device as one JSON file. Works offline and signed out. */
export const useExport = () =>
  useCallback(async () => {
    const file = await exportDevice(db)
    save(`magpie-${dayOf(new Date())}.json`, JSON.stringify(file, null, 2))
  }, [])
