import type { SupabaseClient } from '@supabase/supabase-js'
import type { Series, Task } from '@/domain/tasks/types'
import type { DevicePort, DueDevice, ReminderPort } from '../ports'

const call = async <T>(client: SupabaseClient, name: string, args: Record<string, unknown>): Promise<T> => {
  const { data, error } = await client.rpc(name, args)
  if (error) throw error
  return data as T
}

/** As the signed-in user: row-level security limits every read to their own rows. */
export const supabaseDevices = (client: SupabaseClient): DevicePort => ({
  save: (_userId, { endpoint, p256dh, auth }, timezone) =>
    call<boolean>(client, 'magpie_save_my_device', { p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth, p_timezone: timezone }),
  remove: (_userId, endpoint) => call<void>(client, 'magpie_remove_my_device', { p_endpoint: endpoint }),
  find: async (_userId, taskId, seriesId) => {
    const [task, series] = await Promise.all([
      client.from('tasks').select('*').eq('id', taskId).maybeSingle(),
      seriesId ? client.from('series').select('*').eq('id', seriesId).maybeSingle() : null,
    ])
    if (task.error) throw task.error
    if (series?.error) throw series.error
    return { task: task.data as Task | null, series: (series?.data ?? null) as Series | null }
  },
  dayOf: async (_userId, day) => {
    const { data, error } = await client.from('tasks').select('*').eq('scheduled_on', day).is('deleted_at', null)
    if (error) throw error
    return data as Task[]
  },
})

/** As our own server. Every call carries the secret, and the database checks it. */
export const supabaseReminders = (client: SupabaseClient, secret: string): ReminderPort => ({
  due: () => call<DueDevice[]>(client, 'magpie_server_due', { p_secret: secret }),
  claim: (deviceId, keys) => call<string[]>(client, 'magpie_server_claim', { p_secret: secret, p_device: deviceId, p_keys: keys }),
  finish: (deviceId, keys, sent) =>
    call<void>(client, 'magpie_server_finish', { p_secret: secret, p_device: deviceId, p_keys: keys, p_sent: sent }),
  forget: (deviceId) => call<void>(client, 'magpie_server_forget', { p_secret: secret, p_device: deviceId }),
})
