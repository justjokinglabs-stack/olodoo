import { getServerCatalog } from '@/lib/serverCatalog'
import { getPayloadClient } from '@/lib/payload'
import { payloadRoomRepo } from '@/lib/roomStore'

/** Platform wiring for the room routes. Tests mock this module to run the routes on a memory repo. */
export async function roomContext() {
  const [payload, catalog] = await Promise.all([getPayloadClient(), getServerCatalog()])
  return { repo: payloadRoomRepo(payload), catalog, now: Date.now() }
}
