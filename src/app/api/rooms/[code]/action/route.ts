import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/payload'
import { getCachedGameCatalog } from '@/lib/catalog'
import {
  applyRoomAction,
  evaluateRoomTimeouts,
  hydrateRoomDoc,
  projectRoomForPlayer,
  serializeRoomForDb,
  stepAiBots,
} from '@/lib/roomEngine'

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params
  const roomCode = code.toUpperCase()

  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const playerId = String(body.playerId ?? '')
  const playerSecret = String(body.playerSecret ?? '')
  const actionType = String(body.type ?? '')
  const actionPayload =
    body.payload && typeof body.payload === 'object'
      ? (body.payload as Record<string, unknown>)
      : {}

  if (!playerId || !playerSecret || !actionType) {
    return NextResponse.json({ error: 'Missing required action parameters.' }, { status: 400 })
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
    return NextResponse.json({ error: 'Room no longer exists.' }, { status: 404 })
  }

  const room = hydrateRoomDoc(doc as unknown as Record<string, unknown>)
  if (room.playerSecrets[playerId] !== playerSecret) {
    return NextResponse.json({ error: 'Invalid player token for this room.' }, { status: 403 })
  }

  const now = Date.now()
  const catalog = await getCachedGameCatalog()
  evaluateRoomTimeouts(room, catalog, now)

  const result = applyRoomAction(
    room,
    playerId,
    { type: actionType, payload: actionPayload },
    catalog,
    now,
  )

  if (result.error) {
    return NextResponse.json(
      { error: result.error, room: projectRoomForPlayer(room, playerId, now) },
      { status: 422 },
    )
  }

  // Let AI bots react immediately to human actions (clues, votes, consensus)
  stepAiBots(room, catalog, now)

  await payload.update({
    collection: 'party-rooms',
    id: doc.id,
    overrideAccess: true,
    data: serializeRoomForDb(room),
  })

  return NextResponse.json({
    room: projectRoomForPlayer(room, playerId, now),
  })
}
