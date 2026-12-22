import { AuthApiError, AuthRetryableFetchError, AuthSessionMissingError, type SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
const { supabaseAuth } = await import('./auth')

const answering = (error: unknown) =>
  supabaseAuth({ auth: { getUser: async () => ({ data: { user: null }, error }) } } as unknown as SupabaseClient)

describe('currentUser', () => {
  it('is null when there is no session, or the server refuses it', async () => {
    expect(await answering(new AuthSessionMissingError()).currentUser()).toBeNull()
    expect(await answering(new AuthApiError('gone', 400, 'refresh_token_not_found')).currentUser()).toBeNull()
  })

  it('throws when the session could not be checked, so nobody is signed out by an outage', async () => {
    await expect(answering(new AuthRetryableFetchError('down', 503)).currentUser()).rejects.toThrow()
    await expect(answering(new AuthApiError('slow down', 429, 'over_request_rate_limit')).currentUser()).rejects.toThrow()
  })
})
