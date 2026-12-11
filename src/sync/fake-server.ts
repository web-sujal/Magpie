import { mergeFields } from '@/domain/sync/merge'
import type { PulledRow, Transport } from './types'

type Row = PulledRow['row'] & { rev: number }

/**
 * An in-memory server with the same rules as `magpie_apply` and `magpie_pull`:
 * per-field newest clock wins, every row write takes the next `rev`.
 * For engine tests only; the real rules are tested against Postgres.
 */
export const fakeServer = () => {
  const rows = new Map<string, { table: PulledRow['table']; row: Row }>()
  let rev = 0
  const calls = { push: 0, pull: 0 }
  let failPullAfter = Infinity

  const transport: Transport = {
    push: async (changes) => {
      calls.push++
      for (const ch of changes) {
        const key = `${ch.table}:${ch.id}`
        const current = rows.get(key)?.row ?? ({ id: ch.id, clocks: {}, rev: 0 } as Row)
        const { row, changed } = mergeFields(current, ch.fields, ch.clocks)
        if (changed || !rows.has(key)) rows.set(key, { table: ch.table as PulledRow['table'], row: { ...row, rev: ++rev } })
      }
      return { accepted: changes.map((c) => c.id), rejected: [], rev }
    },
    pull: async (since, limit) => {
      if (calls.pull++ >= failPullAfter) throw new Error('network')
      const changed = [...rows.values()].filter((r) => r.row.rev > since).sort((a, b) => a.row.rev - b.row.rev)
      const page = changed.slice(0, limit)
      return {
        rows: page.map(({ table, row }) => ({ table, row: { ...row, user_id: 'u1' } })),
        rev: page.at(-1)?.row.rev ?? since,
        more: changed.length > limit,
      }
    },
  }

  return {
    transport,
    calls,
    rows,
    failPullAfter: (n: number) => (failPullAfter = n),
  }
}
