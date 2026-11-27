import crypto from 'node:crypto'
import type {
  GameCatalog,
  LinkedGameMode,
  ProjectedRoomState,
  RoomPlayer,
  RoomSessionCredentials,
} from '@/types/olodo'
import {
  applyRoomAction,
  createPlayerId,
  evaluateRoomTimeouts,
  generateRoomCode,
  projectRoomForPlayer,
  projectRoomForStage,
  sanitizeSafeText,
  stepAiBots,
  type AuthoritativeRoomData,
} from './roomEngine'
import type { RoomRepo } from './roomStore'

/** A failure with an HTTP status and a stable code from the API contract (ARCHITECTURE "API v1"). */
export class RoomError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly room?: ProjectedRoomState,
    readonly retryable = false,
  ) {
    super(message)
  }
}

export class RoomBusyError extends RoomError {
  constructor() {
    super(503, 'BUSY', 'The room is busy right now. Try again.', undefined, true)
  }
}

const invalid = (message: string) => new RoomError(400, 'INVALID_REQUEST', message)

const MAX_RETRIES = 3
const PRESENCE_WRITE_MS = 5000
const MINUTE_MS = 60_000
const DAY_MS = 24 * 60 * MINUTE_MS

/** D-018: a room expires this long after its last action. */
const IDLE_LIMIT_MS: Record<AuthoritativeRoomData['status'], number> = {
  lobby: 30 * MINUTE_MS,
  playing: 20 * MINUTE_MS,
  forfeit: 20 * MINUTE_MS,
  victory: 15 * MINUTE_MS,
}

/**
 * - `none`: nothing to save.
 * - `presence`: only `lastSeenAt` changed; `version` is not bumped, and a conflict drops the write
 *   (heartbeats repeat every 5 s and failover waits 20 s, so losing one is harmless).
 * - `game`: anything else; a conflict reloads and re-runs.
 */
export type RoomWrite = 'none' | 'presence' | 'game'

/**
 * Loads the room, runs `fn` and saves the result with a compare-and-set on `version`.
 * On a version conflict the room is reloaded and `fn` re-run, up to 3 more times,
 * then RoomBusyError (503).
 */
export async function mutateRoom<T>(
  repo: RoomRepo,
  roomCode: string,
  now: number,
  fn: (room: AuthoritativeRoomData) => { write: RoomWrite; result: T },
): Promise<T> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const stored = await repo.findByCode(roomCode)
    if (!stored) {
      throw new RoomError(
        404,
        'ROOM_NOT_FOUND',
        `Room ${roomCode} was not found. Check the code on the host's screen.`,
      )
    }
    // A status the engine does not know (the schema's 'closed') counts as expired.
    if (now - (stored.room.lastActionAt ?? 0) > (IDLE_LIMIT_MS[stored.room.status] ?? 0)) {
      throw new RoomError(410, 'ROOM_EXPIRED', 'This room has ended.')
    }
    const expectedVersion = stored.room.version
    const { write, result } = fn(stored.room)
    if (write === 'none') return result
    const saved = await repo.updateIfVersion(stored.id, expectedVersion, stored.room, now)
    if (saved || write === 'presence') return result
  }
  throw new RoomBusyError()
}

const LINKED_MODES: LinkedGameMode[] = [
  'fake_olodo',
  'bomb_link',
  'hivemind',
  'fib_flame',
  'crossfire',
  'word_jury',
  'prompt_jury',
]

const AVATAR_COLORS: RoomPlayer['color'][] = ['amber', 'teal', 'coral', 'lemon', 'violet', 'blue']

function parsePlayerName(raw: unknown): string {
  const name = typeof raw === 'string' ? sanitizeSafeText(raw, 18) : ''
  if (!name) throw invalid('Enter a player nickname (1–18 characters).')
  return name
}

function newSeat(id: string, name: string, index: number, now: number): RoomPlayer {
  return {
    id,
    name,
    color: AVATAR_COLORS[index % AVATAR_COLORS.length],
    strikes: 0,
    score: 0,
    eliminated: false,
    eliminatedOrder: null,
    isHost: index === 0,
    isReady: true,
    lastSeenAt: now,
  }
}

/** 256 random bits, base64url (43 characters). Sent to the phone once; only its hash is stored. */
export function createSeatToken(): string {
  return crypto.randomBytes(32).toString('base64url')
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export function tokenMatches(hash: string, token: string): boolean {
  const expected = Buffer.from(hash, 'hex')
  const actual = crypto.createHash('sha256').update(token).digest()
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual)
}

/** Tokens travel only in this header, never in a URL or body (D-011). */
export function bearerToken(headers: Headers): string | null {
  const match = /^Bearer ([A-Za-z0-9_-]{1,128})$/i.exec(headers.get('authorization') ?? '')
  return match ? match[1] : null
}

const tokenInvalid = () =>
  new RoomError(401, 'TOKEN_INVALID', 'This seat is no longer valid. Join the room again.')

function seatFor(room: AuthoritativeRoomData, token: string | null): string | null {
  if (!token) return null
  // `playerSecrets` holds SHA-256 hashes of seat tokens (the DB field name is kept).
  return Object.keys(room.playerSecrets).find((id) => tokenMatches(room.playerSecrets[id], token)) ?? null
}

function requireSeat(room: AuthoritativeRoomData, token: string | null): string {
  const playerId = seatFor(room, token)
  if (!playerId) throw tokenInvalid()
  return playerId
}

export interface SeatResult {
  session: RoomSessionCredentials
  room: ProjectedRoomState
}

export async function hostRoom(
  repo: RoomRepo,
  now: number,
  input: { body: Record<string, unknown>; strikeThreshold: number },
): Promise<SeatResult> {
  const playerName = parsePlayerName(input.body.playerName)
  const activeMode = LINKED_MODES.find((m) => m === input.body.activeMode) ?? 'fake_olodo'
  const hostId = createPlayerId()
  const seatToken = createSeatToken()
  const room: AuthoritativeRoomData = {
    roomCode: '',
    status: 'lobby',
    activeMode,
    hostPlayerId: hostId,
    strikeThreshold: input.strikeThreshold,
    round: 1,
    version: 1,
    players: [newSeat(hostId, playerName, 0, now)],
    playerSecrets: { [hostId]: hashToken(seatToken) },
    forfeit: null,
    ghostFeed: [],
    modeState: { kind: 'idle' },
    lastActionAt: now,
  }

  // Insert and retry on a code clash: a find-then-create check races other hosts.
  for (let attempt = 0; attempt < 5; attempt += 1) {
    room.roomCode = generateRoomCode()
    if (await repo.create(room, now)) {
      // shortcut: Figma has no scheduler, so each new room deletes a few long-dead ones;
      // move this to an hourly Vercel Schedule after the hosting move (D-018).
      await repo.deleteStale(now - DAY_MS, 5).catch((err: unknown) => {
        console.error('Room sweep failed', err)
      })
      return {
        session: { roomCode: room.roomCode, playerId: hostId, playerName, seatToken },
        room: projectRoomForPlayer(room, hostId, now),
      }
    }
  }
  throw new RoomBusyError()
}

export async function joinRoom(
  repo: RoomRepo,
  catalog: GameCatalog,
  now: number,
  input: { body: Record<string, unknown>; token: string | null },
): Promise<SeatResult> {
  const { body, token } = input
  const playerName = parsePlayerName(body.playerName)
  const roomCode = (typeof body.roomCode === 'string' ? body.roomCode : '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 6)
  if (roomCode.length < 4) throw invalid('Enter a valid 4-character Room Code.')

  return mutateRoom(repo, roomCode, now, (room) => {
    // A phone that still holds a valid seat token gets its seat back.
    const existingId = seatFor(room, token)
    if (existingId && token) {
      return {
        write: 'none',
        result: {
          session: {
            roomCode: room.roomCode,
            playerId: existingId,
            playerName: room.players.find((p) => p.id === existingId)?.name ?? playerName,
            seatToken: token,
          },
          room: projectRoomForPlayer(room, existingId, now),
        },
      }
    }

    if (room.status !== 'lobby' || room.locked) {
      throw new RoomError(409, 'ROOM_LOCKED', `Room ${roomCode} is not taking new players right now.`)
    }
    const max = catalog.mechanics.maxPartyDevices
    if (room.players.length >= max) {
      throw new RoomError(409, 'ROOM_FULL', `Room ${roomCode} is full (${max} devices max).`)
    }
    const taken = room.players.some((p) => p.name.toLowerCase() === playerName.toLowerCase())
    const name = taken ? `${playerName} ${room.players.length + 1}` : playerName
    const playerId = createPlayerId()
    const seatToken = createSeatToken()
    room.playerSecrets[playerId] = hashToken(seatToken)
    room.players.push(newSeat(playerId, name, room.players.length, now))
    room.version += 1
    room.lastActionAt = now
    return {
      write: 'game',
      result: {
        session: { roomCode: room.roomCode, playerId, playerName: name, seatToken },
        room: projectRoomForPlayer(room, playerId, now),
      },
    }
  })
}

export async function getRoomState(
  repo: RoomRepo,
  catalog: GameCatalog,
  now: number,
  input: { roomCode: string; token: string | null },
): Promise<{ room: ProjectedRoomState }> {
  if (!input.token) throw tokenInvalid()
  return mutateRoom(repo, input.roomCode, now, (room) => {
    const playerId = requireSeat(room, input.token)
    const seat = room.players.find((p) => p.id === playerId)
    const heartbeat = seat !== undefined && now - seat.lastSeenAt >= PRESENCE_WRITE_MS
    if (heartbeat) seat.lastSeenAt = now
    const changed = evaluateRoomTimeouts(room, catalog, now)
    const write: RoomWrite = changed ? 'game' : heartbeat ? 'presence' : 'none'
    return { write, result: { room: projectRoomForPlayer(room, playerId, now) } }
  })
}

function parseAction(body: Record<string, unknown>) {
  const type = typeof body.type === 'string' && /^[A-Z_]{1,40}$/.test(body.type) ? body.type : ''
  if (!type) throw invalid('Missing or invalid action type.')
  const raw = body.payload ?? {}
  if (typeof raw !== 'object' || Array.isArray(raw)) throw invalid('Action payload must be an object.')
  const { clientActionId, expectedVersion } = body
  if (typeof clientActionId !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(clientActionId)) {
    throw invalid('clientActionId must be 1–64 letters, digits, "-" or "_".')
  }
  if (expectedVersion !== undefined && !(Number.isInteger(expectedVersion) && Number(expectedVersion) >= 1)) {
    throw invalid('expectedVersion must be a positive whole number.')
  }
  return {
    type,
    payload: raw as Record<string, unknown>,
    clientActionId,
    expectedVersion: expectedVersion as number | undefined,
  }
}

const RECENT_ACTIONS_KEPT = 32

export async function applyAction(
  repo: RoomRepo,
  catalog: GameCatalog,
  now: number,
  input: { roomCode: string; token: string | null; body: Record<string, unknown> },
): Promise<{ room: ProjectedRoomState }> {
  if (!input.token) throw tokenInvalid()
  const action = parseAction(input.body)
  return mutateRoom(repo, input.roomCode, now, (room) => {
    const playerId = requireSeat(room, input.token)
    const recent = room.recentActions?.[playerId] ?? []
    // A retried tap whose first try already landed: answer with the room instead of re-applying.
    if (recent.includes(action.clientActionId)) {
      return { write: 'none', result: { room: projectRoomForPlayer(room, playerId, now) } }
    }
    // Acting counts as being seen, before failover runs.
    const seat = room.players.find((p) => p.id === playerId)
    if (seat) seat.lastSeenAt = now
    evaluateRoomTimeouts(room, catalog, now)
    if (action.expectedVersion !== undefined && action.expectedVersion !== room.version) {
      throw new RoomError(
        409,
        'VERSION_CONFLICT',
        'The room changed before your tap landed. Check it and tap again.',
        projectRoomForPlayer(room, playerId, now),
      )
    }
    const outcome = applyRoomAction(room, playerId, { type: action.type, payload: action.payload }, catalog, now)
    if (outcome.error) {
      // P1.09 adds a stable `code` to engine rejections; until then they share one.
      const code = 'code' in outcome && typeof outcome.code === 'string' ? outcome.code : 'ACTION_REJECTED'
      throw new RoomError(422, code, outcome.error, projectRoomForPlayer(room, playerId, now))
    }
    // Let bots react straight away to human actions (clues, votes, consensus).
    stepAiBots(room, catalog, now)
    room.lastActionAt = now
    // Only accepted actions are remembered: a rejection is never saved, so its retry is re-checked.
    room.recentActions = {
      ...room.recentActions,
      [playerId]: [...recent, action.clientActionId].slice(-RECENT_ACTIONS_KEPT),
    }
    return { write: 'game', result: { room: projectRoomForPlayer(room, playerId, now) } }
  })
}

const MAX_VIEWERS = 2

/** Attaches a TV screen: returns its token once; only the hash is kept (D-011). */
export async function addViewer(
  repo: RoomRepo,
  now: number,
  roomCode: string,
): Promise<{ viewerToken: string }> {
  return mutateRoom(repo, roomCode, now, (room) => {
    const viewers = room.viewers ?? []
    if (viewers.length >= MAX_VIEWERS) {
      throw new RoomError(409, 'VIEWER_LIMIT', `This room already has ${MAX_VIEWERS} TV screens.`)
    }
    const viewerToken = createSeatToken()
    room.viewers = [...viewers, { id: createPlayerId(), tokenHash: hashToken(viewerToken), addedAt: now }]
    room.version += 1
    room.lastActionAt = now
    return { write: 'game', result: { viewerToken } }
  })
}

export async function getStage(
  repo: RoomRepo,
  catalog: GameCatalog,
  now: number,
  input: { roomCode: string; token: string | null },
): Promise<{ room: ProjectedRoomState }> {
  if (!input.token) throw tokenInvalid()
  return mutateRoom(repo, input.roomCode, now, (room) => {
    const token = input.token as string
    if (!room.viewers?.some((v) => tokenMatches(v.tokenHash, token))) throw tokenInvalid()
    const changed = evaluateRoomTimeouts(room, catalog, now)
    return { write: changed ? 'game' : 'none', result: { room: projectRoomForStage(room, now) } }
  })
}

export async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  let body: unknown = null
  try {
    body = await request.json()
  } catch {
    // fall through to the 400 below
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw invalid('Invalid JSON body.')
  return body as Record<string, unknown>
}

/** Runs a route body and turns a RoomError into `{ error: { code, message, retryable }, room? }`. */
export async function respond(run: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json(await run())
  } catch (err) {
    if (!(err instanceof RoomError)) throw err
    const { status, code, message, retryable, room } = err
    return Response.json({ error: { code, message, retryable }, ...(room && { room }) }, { status })
  }
}
