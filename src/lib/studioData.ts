import 'server-only'
import { getPayloadClient } from './payload'
import type { ActiveRoomSummary, LinkedGameMode } from '@/types/olodo'

export async function listRecentActiveRooms(): Promise<ActiveRoomSummary[]> {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'party-rooms',
    overrideAccess: true,
    limit: 12,
    sort: '-updatedAt',
    depth: 0,
  })

  return (res.docs ?? []).map((doc) => {
    const players = Array.isArray(doc.players) ? doc.players : []
    return {
      roomCode: String(doc.roomCode ?? ''),
      activeMode: (doc.activeMode as LinkedGameMode) ?? 'fake_olodo',
      status: String(doc.status ?? 'lobby'),
      playerCount: players.length,
      round: Number(doc.round ?? 1),
      updatedAt: String(doc.updatedAt ?? ''),
    }
  })
}
