import type { UndoStack } from '../undo'

/** What every user command may receive: the undo stack and a fixed "now" for tests. */
export type Ctx = { undo?: Pick<UndoStack, 'push'>; now?: number }

export const isoAt = (ctx: Ctx) => new Date(ctx.now ?? Date.now()).toISOString()
