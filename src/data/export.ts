import { SYNCED_STORES, type MagpieDB } from './db'

export type DeviceExport = { version: 1; exported_at: string; source: 'device' } & Record<(typeof SYNCED_STORES)[number], unknown[]>

/** Every synced table on this device, deleted rows included, in the same shape as `/api/export`. */
export const exportDevice = async (db: MagpieDB, now = Date.now()): Promise<DeviceExport> => {
  const tables = await Promise.all(SYNCED_STORES.map(async (name) => [name, await db.table(name).toArray()] as const))
  return { version: 1, exported_at: new Date(now).toISOString(), source: 'device', ...Object.fromEntries(tables) } as DeviceExport
}
