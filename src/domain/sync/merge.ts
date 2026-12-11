/** One row's change on its way to the server: only the fields that changed, each with its clock. */
export type Change = {
  table: string
  id: string
  fields: Record<string, unknown>
  clocks: Record<string, string>
}

type Clocked = { clocks: Record<string, string> } & Record<string, unknown>

/**
 * Per field, keep whichever value has the newer clock. This is the same rule
 * the server applies in magpie_merge_row.
 */
export const mergeFields = <T extends Clocked>(
  current: T,
  fields: Record<string, unknown>,
  clocks: Record<string, string>,
): { row: T; changed: boolean } => {
  const row = { ...current, clocks: { ...current.clocks } } as T
  let changed = false
  for (const [field, value] of Object.entries(fields)) {
    const incoming = clocks[field]
    if (!incoming) continue
    const existing = row.clocks[field]
    if (existing === undefined || incoming > existing) {
      ;(row as Record<string, unknown>)[field] = value
      row.clocks[field] = incoming
      changed = true
    }
  }
  return { row, changed }
}

/**
 * Apply a row pulled from the server on top of the device copy. The server's
 * row already contains everything it has merged; only local edits that have
 * not reached it yet (newer clocks) are kept.
 */
export const mergePulled = <T extends Clocked>(local: T | undefined, remote: T): T => {
  if (!local) return remote
  const keep: Record<string, unknown> = {}
  const keepClocks: Record<string, string> = {}
  for (const [field, clock] of Object.entries(local.clocks)) {
    const theirs = remote.clocks[field]
    if (theirs === undefined || clock > theirs) {
      keep[field] = local[field]
      keepClocks[field] = clock
    }
  }
  return { ...remote, ...keep, clocks: { ...remote.clocks, ...keepClocks } }
}
