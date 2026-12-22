import type { Change } from '@/domain/sync/merge'
import type { TableName } from '@/domain/tasks/types'

export type Account = { id: string; email: string }

/** A row as the server stores it: the device fields plus `user_id` and `rev`. */
export type PulledRow = { table: TableName; row: Record<string, unknown> & { id: string; clocks: Record<string, string> } }

export type PushResult = { accepted: string[]; rejected: { id: string; table: string; error: string }[]; rev: number }
export type PullResult = { rows: PulledRow[]; rev: number; more: boolean }
export type ExportFile = Record<string, unknown> & { version: number; exported_at: string }

export interface AuthPort {
  /** null only when there is no valid session; throws when that cannot be checked. */
  currentUser(): Promise<Account | null>
  sendCode(email: string): Promise<void>
  verifyCode(email: string, code: string): Promise<Account>
  signOut(): Promise<void>
}

/** Rows are always read and written as the signed-in user; `userId` lets other adapters do the same without row-level security. */
export interface StorePort {
  push(userId: string, changes: Change[]): Promise<PushResult>
  pull(userId: string, since: number, limit: number): Promise<PullResult>
  exportAll(userId: string): Promise<ExportFile>
}
