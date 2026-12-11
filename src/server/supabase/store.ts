import type { SupabaseClient } from '@supabase/supabase-js'
import type { ExportFile, PullResult, PushResult, StorePort } from '../ports'

/**
 * Calls the Postgres functions in `supabase/migrations` as the signed-in user.
 * The `*_mine` wrappers fill in the user from the session, so `userId` is not sent.
 */
export const supabaseStore = (client: SupabaseClient): StorePort => ({
  push: async (_userId, changes) => {
    const { data, error } = await client.rpc('magpie_push', { p_changes: changes })
    if (error) throw error
    return data as PushResult
  },
  pull: async (_userId, since, limit) => {
    const { data, error } = await client.rpc('magpie_pull_mine', { p_since: since, p_limit: limit })
    if (error) throw error
    return data as PullResult
  },
  exportAll: async () => {
    const { data, error } = await client.rpc('magpie_export_mine')
    if (error) throw error
    return data as ExportFile
  },
})
