import { describe, expect, it } from 'vitest'
import type { GameCatalog } from '@/types/olodo'
import { evaluateRoomTimeouts } from './roomEngine'
import { memoryRoomRepo, type RoomRepo } from './roomStore'
import {
  applyAction,
  getRoomState,
  getStage,
  hostRoom,
  joinRoom,
  RoomBusyError,
  RoomError,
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
  auditLogs: [],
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

const join = (repo: RoomRepo, roomCode: string, playerName: string, now = T0) =>
  joinRoom(repo, catalog, now, { intent: 'join', roomCode, playerName })

const creds = (seat: SeatResult) => ({
  playerId: seat.session.playerId,
  secret: seat.session.playerSecret,
})

const act = (repo: RoomRepo, seat: SeatResult, type: string, now = T0, payload = {}) =>
  applyAction(repo, catalog, now, {
    roomCode: seat.session.roomCode,
    body: { type, payload, playerId: seat.session.playerId, playerSecret: seat.session.playerSecret },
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

    await getRoomState(repo, catalog, T0 + 1000, { roomCode: h.session.roomCode, credentials: creds(h) })
    expect(counts.writes).toBe(0)
  })

  it('rejects unknown rooms, bad seats and bad bodies with stable codes', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const code = h.session.roomCode

    await expect(join(repo, 'ZZZZ', 'Ada')).rejects.toMatchObject({ status: 404, code: 'ROOM_NOT_FOUND' })
    await expect(join(repo, code, '   ')).rejects.toMatchObject({ status: 400, code: 'INVALID_REQUEST' })
    await expect(
      getRoomState(repo, catalog, T0, { roomCode: code, credentials: { playerId: h.session.playerId, secret: 'nope' } }),
    ).rejects.toMatchObject({ status: 401, code: 'TOKEN_INVALID' })
    await expect(act(repo, h, 'not an action')).rejects.toMatchObject({ status: 400 })

    const rejected = await act(repo, h, 'START_MATCH').catch((e: unknown) => e)
    expect(rejected).toBeInstanceOf(RoomError)
    expect(rejected).toMatchObject({ status: 422, room: { roomCode: code } })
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

  it('stops after 10 steps when a timeout keeps firing', async () => {
    const { room } = await startedRoom('prompt_jury')
    if (room.modeState.kind !== 'prompt_jury') throw new Error('wrong mode')
    // A hot-seat player who left the room: every jury timeout fires again at once.
    room.modeState.activePlayerId = 'p_gone'
    room.modeState.phaseEndsAt = T0
    const before = room.version

    expect(evaluateRoomTimeouts(room, catalog, T0 + 1000)).toBe(true)
    expect(room.version - before).toBe(10)
  })

  it('a lobby idle for 31 min is gone (410); polling does not keep it alive', async () => {
    const repo = memoryRoomRepo()
    const h = await host(repo)
    const p2 = await join(repo, h.session.roomCode, 'Ada')
    const read = (seat: SeatResult, now: number) =>
      getRoomState(repo, catalog, now, { roomCode: seat.session.roomCode, credentials: creds(seat) })

    await read(h, T0 + 20 * MIN)
    await read(p2, T0 + 29 * MIN)
    const expired = { status: 410, code: 'ROOM_EXPIRED' }
    await expect(read(h, T0 + 31 * MIN)).rejects.toMatchObject(expired)
    await expect(act(repo, h, 'TOGGLE_READY', T0 + 31 * MIN)).rejects.toMatchObject(expired)
    await expect(join(repo, h.session.roomCode, 'Late', T0 + 31 * MIN)).rejects.toMatchObject(expired)
    await expect(getStage(repo, catalog, T0 + 31 * MIN, h.session.roomCode)).rejects.toMatchObject(expired)
  })

  it('a game idle for 19 min is still live; at 21 min it is gone', async () => {
    const { repo, h } = await startedRoom('fib_flame')
    const read = (now: number) =>
      getRoomState(repo, catalog, now, { roomCode: h.session.roomCode, credentials: creds(h) })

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
    getRoomState(repo, catalog, now, { roomCode: seat.session.roomCode, credentials: creds(seat) })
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
    await getStage(repo, catalog, T0 + 21_000, h.session.roomCode)
    expect(await hostOf(repo, h.session.roomCode)).toBe(p3.session.playerId)
  })

  it('a presence write saves lastSeenAt without bumping version, at most every 5 s', async () => {
    const base = memoryRoomRepo()
    const h = await host(base)
    const { repo, counts } = countingConflicts(base)

    await poll(repo, h, T0 + 4000)
    expect(counts.writes).toBe(0)
    await poll(repo, h, T0 + 6000)
    expect(counts.writes).toBe(1)
    const room = await stored(base, h.session.roomCode)
    expect(room.version).toBe(1)
    expect(room.players[0].lastSeenAt).toBe(T0 + 6000)
  })

  it('a presence write that loses a race is dropped, not retried', async () => {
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
      credentials: creds(h),
    })
    expect(attempts).toBe(1)
    expect(room.roomCode).toBe(h.session.roomCode)
  })
})
