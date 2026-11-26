import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/payload'
import { getCachedGameCatalog } from '@/lib/catalog'
import {
  evaluateRoomTimeouts,
  hydrateRoomDoc,
  projectRoomForStage,
  serializeRoomForDb,
} from '@/lib/roomEngine'

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params
  const roomCode = code.toUpperCase()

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
  const now = Date.now()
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
    room: projectRoomForStage(room, now),
  })
}
