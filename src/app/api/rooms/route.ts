import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/payload'
import { clampStrikeThreshold } from '@/lib/gameLimits'
import { getServerCatalog } from '@/lib/serverCatalog'
import { listRecentActiveRooms } from '@/lib/studioData'
import {
  createPlayerId,
  createPlayerSecret,
  generateRoomCode,
  hydrateRoomDoc,
  projectRoomForPlayer,
  sanitizeSafeText,
  serializeRoomForDb,
  type AuthoritativeRoomData,
} from '@/lib/roomEngine'
import type { LinkedGameMode, RoomPlayer } from '@/types/olodo'

const AVATAR_COLORS: RoomPlayer['color'][] = [
  'amber',
  'teal',
  'coral',
  'lemon',
  'violet',
  'blue',
]

export async function GET() {
  const rooms = await listRecentActiveRooms()
  return NextResponse.json({ rooms })
}

export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const intent = body.intent === 'join' ? 'join' : 'host'
  const playerName = sanitizeSafeText(String(body.playerName ?? ''), 18)
  if (!playerName) {
    return NextResponse.json({ error: 'Enter a player nickname (1–18 characters).' }, { status: 400 })
  }

  const payload = await getPayloadClient()
  const catalog = await getServerCatalog()
  const now = Date.now()

  if (intent === 'host') {
    const allowedModes: LinkedGameMode[] = [
      'fake_olodo',
      'bomb_link',
      'hivemind',
      'fib_flame',
      'crossfire',
      'word_jury',
      'prompt_jury',
    ]
    const requestedMode = String(body.activeMode ?? 'fake_olodo') as LinkedGameMode
    const activeMode = allowedModes.includes(requestedMode) ? requestedMode : 'fake_olodo'

    let roomCode = generateRoomCode()
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const existing = await payload.find({
        collection: 'party-rooms',
        overrideAccess: true,
        where: { roomCode: { equals: roomCode } },
        limit: 1,
        depth: 0,
      })
      if (existing.docs.length === 0) break
      roomCode = generateRoomCode()
    }

    const hostId = createPlayerId()
    const hostSecret = createPlayerSecret()
    const roomData: AuthoritativeRoomData = {
      roomCode,
      status: 'lobby',
      activeMode,
      hostPlayerId: hostId,
      strikeThreshold: clampStrikeThreshold(catalog.mechanics.defaultStrikeThreshold),
      round: 1,
      version: 1,
      players: [
        {
          id: hostId,
          name: playerName,
          color: 'amber',
          strikes: 0,
          score: 0,
          eliminated: false,
          eliminatedOrder: null,
          isHost: true,
          isReady: true,
          lastSeenAt: now,
        },
      ],
      playerSecrets: { [hostId]: hostSecret },
      forfeit: null,
      ghostFeed: [],
      modeState: { kind: 'idle' },
    }

    await payload.create({
      collection: 'party-rooms',
      overrideAccess: true,
      data: serializeRoomForDb(roomData),
    })

    return NextResponse.json({
      session: {
        roomCode,
        playerId: hostId,
        playerSecret: hostSecret,
        playerName,
      },
      room: projectRoomForPlayer(roomData, hostId, now),
    })
  }

  // JOIN EXISTING ROOM
  const rawCode = String(body.roomCode ?? '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 6)
  if (rawCode.length < 4) {
    return NextResponse.json({ error: 'Enter a valid 4-character Room Code.' }, { status: 400 })
  }

  const found = await payload.find({
    collection: 'party-rooms',
    overrideAccess: true,
    where: { roomCode: { equals: rawCode } },
    limit: 1,
    depth: 0,
  })

  const doc = found.docs[0]
  if (!doc) {
    return NextResponse.json(
      { error: `Room "${rawCode}" was not found. Check the 4-letter code on the host's screen.` },
      { status: 404 },
    )
  }

  const room = hydrateRoomDoc(doc as unknown as Record<string, unknown>)

  // Reconnect existing seat if credentials match
  const existingPlayerId = String(body.playerId ?? '')
  const existingSecret = String(body.playerSecret ?? '')
  if (
    existingPlayerId &&
    existingSecret &&
    room.playerSecrets[existingPlayerId] === existingSecret
  ) {
    return NextResponse.json({
      session: {
        roomCode: room.roomCode,
        playerId: existingPlayerId,
        playerSecret: existingSecret,
        playerName:
          room.players.find((p) => p.id === existingPlayerId)?.name ?? playerName,
      },
      room: projectRoomForPlayer(room, existingPlayerId, now),
    })
  }

  if (room.players.length >= catalog.mechanics.maxPartyDevices) {
    return NextResponse.json(
      { error: `Room ${rawCode} is full (${catalog.mechanics.maxPartyDevices} devices max).` },
      { status: 409 },
    )
  }

  let uniqueName = playerName
  const lowerExisting = new Set(room.players.map((p) => p.name.toLowerCase()))
  if (lowerExisting.has(uniqueName.toLowerCase())) {
    uniqueName = `${playerName} ${room.players.length + 1}`
  }

  const playerId = createPlayerId()
  const playerSecret = createPlayerSecret()
  room.playerSecrets[playerId] = playerSecret
  room.players.push({
    id: playerId,
    name: uniqueName,
    color: AVATAR_COLORS[room.players.length % AVATAR_COLORS.length],
    strikes: 0,
    score: 0,
    eliminated: false,
    eliminatedOrder: null,
    isHost: false,
    isReady: true,
    lastSeenAt: now,
  })
  room.version += 1

  await payload.update({
    collection: 'party-rooms',
    id: doc.id,
    overrideAccess: true,
    data: serializeRoomForDb(room),
  })

  return NextResponse.json({
    session: {
      roomCode: room.roomCode,
      playerId,
      playerSecret,
      playerName: uniqueName,
    },
    room: projectRoomForPlayer(room, playerId, now),
  })
}
