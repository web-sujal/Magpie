import { z } from 'zod'
import { TABLES } from '@/domain/tasks/types'

export const changeSchema = z.object({
  table: z.enum(TABLES),
  id: z.uuid(),
  fields: z.record(z.string().max(64), z.unknown()),
  clocks: z.record(z.string().max(64), z.string().max(64)),
})

export const pushSchema = z.object({ changes: z.array(changeSchema).max(500) })

export const pullSchema = z.object({
  since: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(1000).default(500),
})
