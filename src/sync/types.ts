import type { Change } from '@/domain/sync/merge'
import type { TableName } from '@/domain/tasks/types'

export type PulledRow = { table: TableName; row: Record<string, unknown> & { id: string; clocks: Record<string, string> } }
export type PushResult = { accepted: string[]; rejected: { id: string; table: string; error: string }[]; rev: number }
export type PullResult = { rows: PulledRow[]; rev: number; more: boolean }

/** How the engine reaches the server. The app uses `fetchTransport`; tests pass a fake. */
export type Transport = {
  push(changes: Change[]): Promise<PushResult>
  pull(since: number, limit: number): Promise<PullResult>
}

/** The session is gone: stop syncing until the user signs in again. Device data stays. */
export class SignedOutError extends Error {
  constructor() {
    super('signed-out')
  }
}
