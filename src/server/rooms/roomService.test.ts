import { describe, expect, it, vi } from 'vitest'
import type { GameCatalog } from '@/shared/contract/types'
import { evaluateRoomTimeouts, type AuthoritativeRoomData } from '@/server/engine/roomEngine'
import { memoryRoomRepo, type MatchSummary, type RoomRepo } from './roomStore'
import {
  addViewer,
  applyAction,
  bearerToken,
  createSeatToken,
  getRoomState,
  getStage,
  hashToken,
  hostRoom,
  joinRoom,
  mutateRoom,
  RoomBusyError,
  RoomError,
  tokenMatches,
  type SeatResult,
} from './roomService'

const T0 = 1_000_000

const catalog: GameCatalog = {
  prompts: [],
  stems: [],
  partyPacks: [],
  mechanics: {
    quickFireSeconds: 5,
    socialSkillsSeconds: 10,
    multiAnswerSeconds: 5,
    bluffInputSeconds: 20,
    hivemindSeconds: 7,
    bombMinFuseSeconds: 16,
    bombMaxFuseSeconds: 28,
    defaultStrikeThreshold: 3,
    maxPartyDevices: 10,
    juryConsensusMode: 'majority',
    enableOnScreenTimer: true,
    enableForfeitRandomizer: true,
    enableAudioHaptics: true,
    strictSafePlayMode: true,
    safeForfeits: ['Do a dramatic gasp.'],
  },
  generatedAt: new Date(T0).toISOString(),
}

/** Wraps a repo to count compare-and-set conflicts. */
function countingConflicts(repo: RoomRepo) {
  const counts = { conflicts: 0, writes: 0 }
  const wrapped: RoomRepo = {
    ...repo,
    async updateIfVersion(...args) {
      const ok = await repo.updateIfVersion(...args)
      counts.writes += 1
      if (!ok) counts.conflicts += 1
      return ok
    },
  }
  return { repo: wrapped, counts }
}

const host = (repo: RoomRepo, now = T0, playerName = 'Host') =>
  hostRoom(repo, now, { body: { intent: 'host', playerName }, strikeThreshold: 3 })

const join = (repo: RoomRepo, roomCode: string, playerName: string, now = T0, token: string | null = null) =>
  joinRoom(repo, catalog, now, { body: { intent: 'join', roomCode, playerName }, token })

const creds = (seat: SeatResult) => seat.session.seatToken

const act = (repo: RoomRepo, seat: SeatResult, type: string, now = T0, payload = {}) =>
  applyAction(repo, catalog, now, {
    roomCode: seat.session.roomCode,
    token: seat.session.seatToken,
    body: { type, payload, clientActionId: crypto.randomUUID() },
  })

const stored = async (repo: RoomRepo, code: string) => (await repo.findByCode(code))!.room

describe('compare-and-set room writes (P1.07)', () => {
  it('two interleaved joins both end up seated', async () => {
    const base = memoryRoomRepo()
    const h = await host(base)
    const { repo, counts } = countingConflicts(base)

    // Both joins load version 1 before either writes; the loser must reload and retry.
    const [a, b] = await Promise.all([
      join(repo, h.session.roomCode, 'Ada'),
      join(repo, h.session.roomCode, 'Bayo'),
    ])

    expect(counts.conflicts).toBeGreaterThanOrEqual(1)
    const room = await stored(base, h.session.roomCode)
    expect(room.players.map((p) => p.name).sort()).toEqual(['Ada', 'Bayo', 'Host'])
    expect(Object.keys(room.playerSecrets).sort()).toEqual(
      [h.session.playerId, a.session.playerId, b.session.playerId].sort(),
    )
    expect(room.version).toBe(3)
  })

  it('an action racing a join keeps both', async () => {
    const base = memoryRoomRepo()
    const h = await host(base)
    const { repo, counts } = countingConflicts(base)

    await Promise.all([act(repo, h, 'TOGGLE_READY'), join(repo, h.session.roomCode, 'Ada')])

    expect(counts.conflicts).toBeGreaterThanOrEqual(1)
    const room = await stored(base, h.session.roomCode)
    expect(room.players.map((p) => p.name)).toEqual(['Host', 'Ada'])
    expect(room.players[0].isReady).toBe(false)
  })

  it('four straight conflicts give RoomBusyError (503, retryable)', async () => {
    const base = memoryRoomRepo()
    const h = await host(base)
    let attempts = 0
    const alwaysConflicts: RoomRepo = {
      ...base,
      async updateIfVersion() {
        attempts += 1
        return false
      },
    }

    const failure = await join(alwaysConflicts, h.session.roomCode, 'Ada').catch((e: unknown) => e)
    expect(failure).toBeInstanceOf(RoomBusyError)
    expect(failure).toMatchObject({ status: 503, code: 'BUSY', retryable: true })
    expect(attempts).toBe(4)
  })

  it('hosting retries with a new code when the code is taken', async () => {
    const base = memoryRoomRepo()
    let creates = 0
    const clashOnce: RoomRepo = {
      ...base,
      async create(room, now) {
        creates += 1
        return creates === 1 ? false : base.create(room, now)
      },
    }

    const h = await host(clashOnce)
    expect(creates).toBe(2)
    expect((await stored(base, h.session.roomCode)).players[0].name).toBe('Host')
  })

  it('reads that change nothing do not write', async () => {
    const base = memoryRoomRepo()
    const h = await host(base)
    const { repo, counts } = countingConflicts(base)

    await getRoomState(repo, catalog, T0 + 1000, { roomCode: h.session.roomCode, token: creds(h) })
    expect(counts.writes).toBe(0)
  })

  it('rejects unknown rooms, bad seats and bad bodies with stable codes', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const code = h.session.roomCode

    await expect(join(repo, 'ZZZZ', 'Ada')).rejects.toMatchObject({ status: 404, code: 'ROOM_NOT_FOUND' })
    await expect(join(repo, code, '   ')).rejects.toMatchObject({ status: 400, code: 'INVALID_REQUEST' })
    await expect(
      getRoomState(repo, catalog, T0, { roomCode: code, token: 'nope' }),
    ).rejects.toMatchObject({ status: 401, code: 'TOKEN_INVALID' })
    await expect(act(repo, h, 'not an action')).rejects.toMatchObject({ status: 400 })

    const rejected = await act(repo, h, 'START_MATCH').catch((e: unknown) => e)
    expect(rejected).toBeInstanceOf(RoomError)
    expect(rejected).toMatchObject({ status: 422, room: { roomCode: code } })
  })
})

describe('retry-safe actions (P1.14)', () => {
  const send = (repo: RoomRepo, seat: SeatResult, body: Record<string, unknown>) =>
    applyAction(repo, catalog, T0, { roomCode: seat.session.roomCode, token: seat.session.seatToken, body })

  it('the same clientActionId sent twice applies once and returns the same result', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const tap = { type: 'TOGGLE_READY', clientActionId: 'tap-1' }

    const first = await send(repo, h, tap)
    const retry = await send(repo, h, tap)

    expect(retry).toEqual(first)
    const room = await stored(repo, h.session.roomCode)
    expect(room.players[0].isReady).toBe(false)
    expect(room.version).toBe(2)
  })

  it('ids are kept per seat', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const p2 = await join(repo, h.session.roomCode, 'Ada')

    await send(repo, h, { type: 'TOGGLE_READY', clientActionId: 'same' })
    await send(repo, p2, { type: 'TOGGLE_READY', clientActionId: 'same' })
    expect((await stored(repo, h.session.roomCode)).players.map((p) => p.isReady)).toEqual([false, false])
  })

  it('a stale expectedVersion gets 409 VERSION_CONFLICT with the room', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    await join(repo, h.session.roomCode, 'Ada')

    const failure = await send(repo, h, { type: 'START_MATCH', clientActionId: 's1', expectedVersion: 1 }).catch(
      (e: unknown) => e,
    )
    expect(failure).toMatchObject({ status: 409, code: 'VERSION_CONFLICT', room: { version: 2, status: 'lobby' } })
    expect((await stored(repo, h.session.roomCode)).status).toBe('lobby')

    const started = await send(repo, h, { type: 'START_MATCH', clientActionId: 's2', expectedVersion: 2 })
    expect(started.room.status).toBe('playing')
  })

  it('the 33rd id evicts the oldest', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    for (let i = 0; i <= 32; i += 1) await send(repo, h, { type: 'TOGGLE_READY', clientActionId: `t${i}` })
    const versionOf = async () => (await stored(repo, h.session.roomCode)).version
    const before = await versionOf()

    await send(repo, h, { type: 'TOGGLE_READY', clientActionId: 't1' })
    expect(await versionOf()).toBe(before)
    await send(repo, h, { type: 'TOGGLE_READY', clientActionId: 't0' })
    expect(await versionOf()).toBe(before + 1)
  })

  it('rejects a missing or oversized clientActionId and a bad expectedVersion', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const bad = { status: 400, code: 'INVALID_REQUEST' }

    await expect(send(repo, h, { type: 'TOGGLE_READY' })).rejects.toMatchObject(bad)
    await expect(send(repo, h, { type: 'TOGGLE_READY', clientActionId: 'x'.repeat(65) })).rejects.toMatchObject(bad)
    await expect(
      send(repo, h, { type: 'TOGGLE_READY', clientActionId: 'ok', expectedVersion: '2' }),
    ).rejects.toMatchObject(bad)
  })
})

describe('seat tokens (P1.12)', () => {
  it('a token is 43 characters, its hash differs from it, and a wrong token is rejected', () => {
    const token = createSeatToken()
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/)
    const hash = hashToken(token)
    expect(hash).toMatch(/^[0-9a-f]{64}$/)
    expect(hash).not.toBe(token)
    expect(tokenMatches(hash, token)).toBe(true)
    expect(tokenMatches(hash, createSeatToken())).toBe(false)
    expect(tokenMatches(hash, '')).toBe(false)
    // An old plaintext secret left in a live room never matches.
    expect(tokenMatches('a1b2c3d4e5f6a1b2c3d4e5f6', 'a1b2c3d4e5f6a1b2c3d4e5f6')).toBe(false)
  })

  it('reads the token only from an Authorization: Bearer header', () => {
    expect(bearerToken(new Headers({ authorization: 'Bearer abc_DEF-1' }))).toBe('abc_DEF-1')
    expect(bearerToken(new Headers({ authorization: 'Basic abc' }))).toBeNull()
    expect(bearerToken(new Headers())).toBeNull()
  })

  it('stores only hashes; the token goes out once; bots get none', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const p2 = await join(repo, h.session.roomCode, 'Ada')
    await act(repo, h, 'ADD_DEMO_BOT')

    const room = await stored(repo, h.session.roomCode)
    expect(room.players).toHaveLength(3)
    expect(room.playerSecrets).toEqual({
      [h.session.playerId]: hashToken(h.session.seatToken),
      [p2.session.playerId]: hashToken(p2.session.seatToken),
    })
    expect(JSON.stringify(room)).not.toContain(h.session.seatToken)
    expect(h.session).not.toHaveProperty('playerSecret')
  })

  it('finds the seat from the token alone, and rejects a missing or wrong one', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const p2 = await join(repo, h.session.roomCode, 'Ada')
    const read = (token: string | null) =>
      getRoomState(repo, catalog, T0, { roomCode: h.session.roomCode, token })

    expect((await read(p2.session.seatToken)).room.myPlayerId).toBe(p2.session.playerId)
    await expect(read(null)).rejects.toMatchObject({ status: 401, code: 'TOKEN_INVALID' })
    await expect(read(createSeatToken())).rejects.toMatchObject({ status: 401, code: 'TOKEN_INVALID' })
  })

  it('a join with a valid token gets the same seat back', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const p2 = await join(repo, h.session.roomCode, 'Ada')

    const again = await join(repo, h.session.roomCode, 'Ada', T0, p2.session.seatToken)
    expect(again.session.playerId).toBe(p2.session.playerId)
    expect((await stored(repo, h.session.roomCode)).players).toHaveLength(2)
  })
})

describe('timeouts catch up and idle rooms expire (P1.15)', () => {
  const MIN = 60_000

  async function startedRoom(mode: 'fib_flame' | 'prompt_jury') {
    const repo = memoryRoomRepo()
    const h = await hostRoom(repo, T0, {
      body: { intent: 'host', playerName: 'Host', activeMode: mode },
      strikeThreshold: 3,
    })
    await join(repo, h.session.roomCode, 'Ada')
    await join(repo, h.session.roomCode, 'Bayo')
    await act(repo, h, 'START_MATCH')
    return { repo, h, room: await stored(repo, h.session.roomCode) }
  }

  it('one evaluation that jumps past two deadlines applies both', async () => {
    const { room } = await startedRoom('fib_flame')
    if (room.modeState.kind !== 'fib_flame') throw new Error('wrong mode')
    const bluffEnds = room.modeState.phaseEndsAt
    const copy = structuredClone(room)

    evaluateRoomTimeouts(copy, catalog, bluffEnds + 15_999)
    // The vote deadline counts from the missed bluff deadline, not from the late request.
    expect(copy.modeState).toMatchObject({ phase: 'vote_card', phaseEndsAt: bluffEnds + 16_000 })

    expect(evaluateRoomTimeouts(room, catalog, bluffEnds + 16_001)).toBe(true)
    expect(room.modeState).toMatchObject({ phase: 'reveal' })
  })

  it('a hot seat who left no longer makes a timeout fire again and again', async () => {
    const { room } = await startedRoom('prompt_jury')
    if (room.modeState.kind !== 'prompt_jury') throw new Error('wrong mode')
    // A hot-seat player who left the room: every jury timeout fires again at once.
    room.modeState.activePlayerId = 'p_gone'
    room.modeState.phaseEndsAt = T0
    const before = room.version

    expect(evaluateRoomTimeouts(room, catalog, T0 + 1000)).toBe(true)
    // P1.22: the gone hot seat no longer loops; one step deals a fresh round. The 10-step cap stays as a guard.
    expect(room.version - before).toBe(1)
    expect(room.round).toBe(2)
  })

  it('a lobby idle for 31 min is gone (410); polling does not keep it alive', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const p2 = await join(repo, h.session.roomCode, 'Ada')
    const read = (seat: SeatResult, now: number) =>
      getRoomState(repo, catalog, now, { roomCode: seat.session.roomCode, token: creds(seat) })
    const { viewerToken } = await addViewer(repo, T0, h.session.roomCode)

    await read(h, T0 + 20 * MIN)
    await read(p2, T0 + 29 * MIN)
    const expired = { status: 410, code: 'ROOM_EXPIRED' }
    await expect(read(h, T0 + 31 * MIN)).rejects.toMatchObject(expired)
    await expect(act(repo, h, 'TOGGLE_READY', T0 + 31 * MIN)).rejects.toMatchObject(expired)
    await expect(join(repo, h.session.roomCode, 'Late', T0 + 31 * MIN)).rejects.toMatchObject(expired)
    await expect(
      getStage(repo, catalog, T0 + 31 * MIN, { roomCode: h.session.roomCode, token: viewerToken }),
    ).rejects.toMatchObject(expired)
  })

  it('a game idle for 19 min is still live; at 21 min it is gone', async () => {
    const { repo, h } = await startedRoom('fib_flame')
    const read = (now: number) =>
      getRoomState(repo, catalog, now, { roomCode: h.session.roomCode, token: creds(h) })

    expect((await read(T0 + 19 * MIN)).room.roomCode).toBe(h.session.roomCode)
    await expect(read(T0 + 21 * MIN)).rejects.toMatchObject({ status: 410, code: 'ROOM_EXPIRED' })
  })

  it('hosting a room deletes at most 5 rooms idle for over a day', async () => {
    const repo = memoryRoomRepo()
    const DAY = 24 * 60 * MIN
    // Every host call sweeps relative to its own clock, so create the recent room first.
    const recent = await host(repo, T0 - 60 * MIN)
    const old = await Promise.all(Array.from({ length: 7 }, () => host(repo, T0 - 2 * DAY)))

    const fresh = await host(repo, T0)

    const remaining = await Promise.all(old.map(async (r) => (await repo.findByCode(r.session.roomCode)) !== null))
    expect(remaining.filter(Boolean)).toHaveLength(2)
    expect(await repo.findByCode(recent.session.roomCode)).not.toBeNull()
    expect(await repo.findByCode(fresh.session.roomCode)).not.toBeNull()
  })
})

describe('heartbeat keeps the host (P1.02)', () => {
  const poll = (repo: RoomRepo, seat: SeatResult, now: number) =>
    getRoomState(repo, catalog, now, { roomCode: seat.session.roomCode, token: creds(seat) })
  const hostOf = async (repo: RoomRepo, code: string) => (await stored(repo, code)).hostPlayerId

  it('a host polling every 3 s for 120 s stays host while another player is active', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const p2 = await join(repo, h.session.roomCode, 'Ada')

    for (let t = 3000; t <= 120_000; t += 3000) {
      await poll(repo, h, T0 + t)
      if (t % 9000 === 0) await act(repo, p2, 'TOGGLE_READY', T0 + t)
    }
    expect(await hostOf(repo, h.session.roomCode)).toBe(h.session.playerId)
  })

  it('a host silent for 21 s is replaced by the next player who polls', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const p2 = await join(repo, h.session.roomCode, 'Ada')

    await poll(repo, p2, T0 + 19_000)
    expect(await hostOf(repo, h.session.roomCode)).toBe(h.session.playerId)
    const { room } = await poll(repo, p2, T0 + 21_000)
    expect(room.hostPlayerId).toBe(p2.session.playerId)
    expect(await hostOf(repo, h.session.roomCode)).toBe(p2.session.playerId)
  })

  it('promotes the most recently seen player, and a TV read is not presence', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const p2 = await join(repo, h.session.roomCode, 'Ada')
    const p3 = await join(repo, h.session.roomCode, 'Bayo')

    await poll(repo, p2, T0 + 12_000)
    await poll(repo, p3, T0 + 18_000)
    const { viewerToken } = await addViewer(repo, T0, h.session.roomCode)
    await getStage(repo, catalog, T0 + 21_000, { roomCode: h.session.roomCode, token: viewerToken })
    expect(await hostOf(repo, h.session.roomCode)).toBe(p3.session.playerId)
  })

  // P2.10: presence lives in room_presence, so a heartbeat is not a room write at all.
  it('a heartbeat records presence at most every 5 s, without a room write or a version bump', async () => {
    const base = memoryRoomRepo()
    const h = await host(base)
    const { repo, counts } = countingConflicts(base)
    let touches = 0
    const watched: RoomRepo = {
      ...repo,
      async touchPresence(...args) {
        touches += 1
        return repo.touchPresence(...args)
      },
    }

    await poll(watched, h, T0 + 4000)
    expect(touches).toBe(0)
    await poll(watched, h, T0 + 6000)
    await poll(watched, h, T0 + 8000)
    expect(touches).toBe(1)
    expect(counts.writes).toBe(0)
    const room = await stored(base, h.session.roomCode)
    expect(room.version).toBe(1)
    expect(room.players[0].lastSeenAt).toBe(T0 + 6000)
  })

  it('a heartbeat still counts when every room write conflicts', async () => {
    const base = memoryRoomRepo()
    const h = await host(base)
    let attempts = 0
    const alwaysConflicts: RoomRepo = {
      ...base,
      async updateIfVersion() {
        attempts += 1
        return false
      },
    }

    const { room } = await getRoomState(alwaysConflicts, catalog, T0 + 6000, {
      roomCode: h.session.roomCode,
      token: creds(h),
    })
    expect(attempts).toBe(0)
    expect(room.roomCode).toBe(h.session.roomCode)
    expect((await stored(base, h.session.roomCode)).players[0].lastSeenAt).toBe(T0 + 6000)
  })
})

describe('match summaries (P2.10)', () => {
  const end = (room: AuthoritativeRoomData) => {
    room.status = 'victory'
    room.version += 1
    room.lastActionAt = T0 + 1000
    return { write: 'game' as const, result: null }
  }

  it('the save that ends a match writes one summary; later saves in victory do not', async () => {
    const summaries: MatchSummary[] = []
    const repo = memoryRoomRepo(summaries)
    const h = await host(repo)
    await join(repo, h.session.roomCode, 'Ada')

    await mutateRoom(repo, h.session.roomCode, T0 + 1000, end)
    await mutateRoom(repo, h.session.roomCode, T0 + 2000, (room) => {
      room.version += 1
      return { write: 'game', result: null }
    })
    expect(summaries).toHaveLength(1)
    expect(summaries[0]).toMatchObject({ mode: 'fake_olodo', playerCount: 2, endedAt: new Date(T0 + 1000).toISOString() })
  })

  it('a failed summary does not fail the save', async () => {
    const base = memoryRoomRepo()
    const h = await host(base)
    const failing: RoomRepo = { ...base, saveMatchSummary: async () => Promise.reject(new Error('down')) }
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})

    await mutateRoom(failing, h.session.roomCode, T0 + 1000, end)
    expect((await stored(base, h.session.roomCode)).status).toBe('victory')
    expect(errors).toHaveBeenCalledWith('Match summary failed', expect.any(Error))
    errors.mockRestore()
  })
})

describe('TV viewers, room lock and lobby-only joins (P1.08)', () => {
  const stage = (repo: RoomRepo, roomCode: string, token: string | null) =>
    getStage(repo, catalog, T0, { roomCode, token })

  it('a stage read needs a viewer token; a seat token is not one', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    await expect(stage(repo, h.session.roomCode, null)).rejects.toMatchObject({ status: 401, code: 'TOKEN_INVALID' })
    await expect(stage(repo, h.session.roomCode, creds(h))).rejects.toMatchObject({ status: 401, code: 'TOKEN_INVALID' })
    const { viewerToken } = await addViewer(repo, T0, h.session.roomCode)
    expect((await stage(repo, h.session.roomCode, viewerToken)).room.roomCode).toBe(h.session.roomCode)
    // Only the hash is stored.
    const room = await stored(repo, h.session.roomCode)
    expect(JSON.stringify(room.viewers)).not.toContain(viewerToken)
  })

  it('a third viewer is 409', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    await addViewer(repo, T0, h.session.roomCode)
    await addViewer(repo, T0, h.session.roomCode)
    await expect(addViewer(repo, T0, h.session.roomCode)).rejects.toMatchObject({ status: 409 })
    await expect(addViewer(repo, T0, 'ZZZZ')).rejects.toMatchObject({ status: 404 })
  })

  it('the host removes a viewer, whose token then stops working; a non-host cannot', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const p2 = await join(repo, h.session.roomCode, 'Ada')
    const { viewerToken } = await addViewer(repo, T0, h.session.roomCode)
    const viewerId = (await stored(repo, h.session.roomCode)).viewers![0].id

    await expect(act(repo, p2, 'REMOVE_VIEWER', T0, { viewerId })).rejects.toMatchObject({ code: 'NOT_ALLOWED' })
    const { room } = await act(repo, h, 'REMOVE_VIEWER', T0, { viewerId })
    expect(room.viewers).toEqual([])
    await expect(stage(repo, h.session.roomCode, viewerToken)).rejects.toMatchObject({ status: 401 })
  })

  it('only the host sees the viewer list', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const p2 = await join(repo, h.session.roomCode, 'Ada')
    await addViewer(repo, T0, h.session.roomCode)
    const read = (seat: SeatResult) =>
      getRoomState(repo, catalog, T0, { roomCode: h.session.roomCode, token: creds(seat) })
    expect((await read(h)).room.viewers).toHaveLength(1)
    expect((await read(p2)).room.viewers).toEqual([])
  })

  it('a locked lobby refuses a new join; unlocking reopens it; a non-host cannot lock', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const p2 = await join(repo, h.session.roomCode, 'Ada')
    await expect(act(repo, p2, 'TOGGLE_ROOM_LOCK')).rejects.toMatchObject({ code: 'NOT_ALLOWED' })
    expect((await act(repo, h, 'TOGGLE_ROOM_LOCK')).room.locked).toBe(true)
    await expect(join(repo, h.session.roomCode, 'Late')).rejects.toMatchObject({ status: 409, code: 'ROOM_LOCKED' })
    // A seat holder still gets back in.
    expect((await join(repo, h.session.roomCode, 'Ada', T0, creds(p2))).session.playerId).toBe(p2.session.playerId)
    await act(repo, h, 'TOGGLE_ROOM_LOCK')
    await expect(join(repo, h.session.roomCode, 'Late')).resolves.toBeDefined()
  })

  it('a join while playing is 409 ROOM_LOCKED, a reconnect with a valid token is fine', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const p2 = await join(repo, h.session.roomCode, 'Ada')
    await act(repo, h, 'START_MATCH')
    await expect(join(repo, h.session.roomCode, 'Late')).rejects.toMatchObject({ status: 409, code: 'ROOM_LOCKED' })
    expect((await join(repo, h.session.roomCode, 'Ada', T0, creds(p2))).session.playerId).toBe(p2.session.playerId)
  })
})
