import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/payload'
import { getCachedGameCatalog } from '@/lib/catalog'
import {
  evaluateRoomTimeouts,
  hydrateRoomDoc,
  projectRoomForPlayer,
  serializeRoomForDb,
} from '@/lib/roomEngine'

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params
  const roomCode = code.toUpperCase()
  const url = new URL(request.url)
  const playerId = url.searchParams.get('playerId') ?? ''
  const playerSecret = url.searchParams.get('secret') ?? ''

  if (!playerId || !playerSecret) {
    return NextResponse.json({ error: 'Missing player session credentials.' }, { status: 401 })
  }

  const payload = await getPayloadClient()
  const found = await payload.find({
    collection: 'party-rooms',
    overrideAccess: true,
    where: { roomCode: { equals: roomCode } },
    limit: 1,
    depth: 0,
  })

  const doc = found.docs[0]
  if (!doc) {
    return NextResponse.json({ error: 'Room not found.' }, { status: 404 })
  }

  const room = hydrateRoomDoc(doc as unknown as Record<string, unknown>)
  if (room.playerSecrets[playerId] !== playerSecret) {
    return NextResponse.json({ error: 'Invalid room token.' }, { status: 403 })
  }

  const now = Date.now()
  const actor = room.players.find((p) => p.id === playerId)
  if (actor) {
    actor.lastSeenAt = now
  }
  const catalog = await getCachedGameCatalog()
  const mutated = evaluateRoomTimeouts(room, catalog, now)
  if (mutated) {
    await payload.update({
      collection: 'party-rooms',
      id: doc.id,
      overrideAccess: true,
      data: serializeRoomForDb(room),
    })
  }

  return NextResponse.json({
    room: projectRoomForPlayer(room, playerId, now),
  })
}
