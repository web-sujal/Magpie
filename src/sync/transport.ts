import { SignedOutError, type PullResult, type PushResult, type Transport } from './types'

const call = async <T>(input: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(input, { ...init, credentials: 'same-origin', cache: 'no-store' })
  if (response.status === 401) throw new SignedOutError()
  if (!response.ok) throw new Error(`sync ${response.status}`)
  return (await response.json()) as T
}

/** Talks only to our own `/api/sync/*`, never to the database directly. */
export const fetchTransport: Transport = {
  push: (changes) =>
    call<PushResult>('/api/sync/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ changes }),
    }),
  pull: (since, limit) => call<PullResult>(`/api/sync/pull?since=${since}&limit=${limit}`),
}
