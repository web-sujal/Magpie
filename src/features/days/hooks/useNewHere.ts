'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/data'

/** Nothing was ever written here. A deleted task still counts, so this never comes back. */
export const useNewHere = () => useLiveQuery(async () => (await db.tasks.count()) === 0) ?? false
