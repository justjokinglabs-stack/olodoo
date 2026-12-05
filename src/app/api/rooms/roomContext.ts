import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { getServerCatalog } from '@/lib/serverCatalog'
import { getPayloadClient } from '@/lib/payload'
import { postgresRoomRepo } from '@/server/rooms/roomStore'

/** Platform wiring for the room routes. Tests mock this module to run the routes on a memory repo. */
export async function roomContext() {
  const [payload, catalog] = await Promise.all([getPayloadClient(), getServerCatalog()])
  const repo = postgresRoomRepo((payload.db as unknown as PostgresAdapter).pool, async (data) => {
    await payload.create({ collection: 'match-summaries', overrideAccess: true, data })
  })
  return { repo, catalog, now: Date.now() }
}
