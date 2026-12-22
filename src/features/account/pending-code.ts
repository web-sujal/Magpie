/**
 * The address a code was just sent to. Kept for as long as the code works, so
 * leaving to read the email (phones often reload the page) returns to the code step.
 */
const KEY = 'magpie-pending-code'
const LIFETIME = 10 * 60_000

export type PendingCode = { email: string; sentAt: number }

export const readPendingCode = (now = Date.now()): PendingCode | null => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as PendingCode | null
    return saved && now - saved.sentAt < LIFETIME ? saved : null
  } catch {
    return null
  }
}

export const savePendingCode = (pending: PendingCode | null) => {
  try {
    if (pending) sessionStorage.setItem(KEY, JSON.stringify(pending))
    else sessionStorage.removeItem(KEY)
  } catch {
    // Storage is blocked: the form still works, it only forgets on reload.
  }
}
