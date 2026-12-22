import type { DueInput } from '@/domain/reminders/due'
import type { Change } from '@/domain/sync/merge'
import type { Series, TableName, Task } from '@/domain/tasks/types'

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

/** The address a browser's push service gave it, and the keys that lock messages for it. */
export type PushAddress = { endpoint: string; p256dh: string; auth: string }

/** A signed-in user's own browsers and reminders. */
export interface DevicePort {
  /** True when this browser is new. */
  save(userId: string, address: PushAddress, timezone: string): Promise<boolean>
  remove(userId: string, endpoint: string): Promise<void>
  /** What a notification was about. */
  find(userId: string, taskId: string, seriesId: string | null): Promise<{ task: Task | null; series: Series | null }>
  /** The live tasks of a day. */
  dayOf(userId: string, day: string): Promise<Task[]>
}

export type DueDevice = DueInput & { device: PushAddress & { id: string } }

/** The waiting line of reminders. Used by the timer's call, with no user signed in. */
export interface ReminderPort {
  due(): Promise<DueDevice[]>
  /** Take keys before sending; returns the ones that are ours. */
  claim(deviceId: string, keys: string[]): Promise<string[]>
  /** Sent, or let go so the next run tries again. */
  finish(deviceId: string, keys: string[], sent: boolean): Promise<void>
  forget(deviceId: string): Promise<void>
}

/** `gone`: this address will never work again. `failed`: worth another try. */
export type PushOutcome = 'sent' | 'gone' | 'failed'
export type PushPort = (to: PushAddress, message: unknown, options: { tag: string; ttlMinutes: number }) => Promise<PushOutcome>
