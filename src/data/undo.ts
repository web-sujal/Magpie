import type { MagpieDB } from './db'
import { applyEdits, type Edit } from './write'

type Entry = { label: string; inverse: Edit[] }

/**
 * Undo applies a command's inverse as a new change, so the undo itself syncs.
 * The stack lives in memory for the session.
 */
export class UndoStack {
  private entries: Entry[] = []
  private listeners = new Set<() => void>()

  constructor(private readonly limit = 100) {}

  push(label: string, inverse: Edit[]) {
    if (inverse.length === 0) return
    this.entries.push({ label, inverse })
    if (this.entries.length > this.limit) this.entries.shift()
    this.emit()
  }

  peek() {
    return this.entries.at(-1)?.label ?? null
  }

  async undo(db: MagpieDB): Promise<string | null> {
    const entry = this.entries.pop()
    if (!entry) return null
    await applyEdits(db, entry.inverse)
    this.emit()
    return entry.label
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private emit() {
    for (const l of this.listeners) l()
  }
}
