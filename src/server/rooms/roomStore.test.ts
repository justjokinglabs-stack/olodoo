import { randomBytes } from 'node:crypto'
import { Pool } from 'pg'
import { afterAll, describe, expect, it } from 'vitest'
import type { AuthoritativeRoomData } from '@/server/engine/roomEngine'
import { memoryRoomRepo, postgresRoomRepo, roomExpiresAt, summarizeMatch, type RoomRepo } from './roomStore'

const T0 = 1_000_000_000_000
const MIN = 60_000

// The Postgres run needs a migrated database: CI's service container, or a Neon dev branch locally (never main).
const pool = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL }) : null
const codes: string[] = []
afterAll(async () => {
  if (!pool) return
  await pool.query('DELETE FROM live_rooms WHERE code = ANY($1)', [codes])
  await pool.end()
})

/** Codes no real room uses (real ones are 4 characters), so a shared dev database is safe. */
function makeRoom(extra: Partial<AuthoritativeRoomData> = {}): AuthoritativeRoomData {
  const roomCode = `T${randomBytes(6).toString('hex').toUpperCase()}`
  codes.push(roomCode)
  const seat = (id: string, name: string) => ({
    id,
    name,
    color: 'amber' as const,
    strikes: 0,
    score: 0,
    eliminated: false,
    eliminatedOrder: null,
    isHost: id === 'p1',
    isReady: true,
    lastSeenAt: T0,
  })
  return {
    roomCode,
    status: 'lobby',
    activeMode: 'fake_olodo',
    hostPlayerId: 'p1',
    strikeThreshold: 3,
    round: 1,
    version: 1,
    players: [seat('p1', 'Host'), seat('p2', 'Ada')],
    playerSecrets: { p1: 'a'.repeat(64), p2: 'b'.repeat(64) },
    forfeit: null,
    ghostFeed: [],
    modeState: { kind: 'idle' },
    lastActionAt: T0,
    recentActions: { p1: ['tap-1'] },
    viewers: [{ id: 'v1', tokenHash: 'c'.repeat(64), addedAt: T0 }],
    ...extra,
  }
}

const repos: Array<[string, () => RoomRepo]> = [['memory', () => memoryRoomRepo()]]
if (pool) repos.push(['postgres', () => postgresRoomRepo(pool, async () => {})])

describe.each(repos)('RoomRepo contract: %s', (_name, makeRepo) => {
  it('stores a room and reads it back intact, with its expiry', async () => {
    const repo = makeRepo()
    const room = makeRoom()
    expect(await repo.create(room, T0)).toBe(true)
    const stored = await repo.findByCode(room.roomCode)
    expect(stored).toEqual({ id: room.roomCode, room, expiresAt: T0 + 30 * MIN })
    expect(await repo.findByCode(`${room.roomCode}X`)).toBeNull()
  })

  it('refuses a second room with the same code', async () => {
    const repo = makeRepo()
    const room = makeRoom()
    expect(await repo.create(room, T0)).toBe(true)
    expect(await repo.create({ ...room, hostPlayerId: 'p2' }, T0)).toBe(false)
    expect((await repo.findByCode(room.roomCode))!.room.hostPlayerId).toBe('p1')
  })

  it('writes only when the version still matches, and moves the expiry', async () => {
    const repo = makeRepo()
    const room = makeRoom()
    await repo.create(room, T0)
    const next = { ...room, version: 2, status: 'playing' as const, lastActionAt: T0 + MIN }
    expect(await repo.updateIfVersion(room.roomCode, 1, next, T0 + MIN)).toBe(true)
    expect(await repo.updateIfVersion(room.roomCode, 1, { ...next, version: 3, round: 9 }, T0 + MIN)).toBe(false)
    const stored = (await repo.findByCode(room.roomCode))!
    expect(stored.room).toEqual(next)
    expect(stored.expiresAt).toBe(roomExpiresAt(next))
    expect(stored.expiresAt).toBe(T0 + 21 * MIN)
  })

  it('20 parallel writes from the same version: exactly one wins', async () => {
    const repo = makeRepo()
    const room = makeRoom()
    await repo.create(room, T0)
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        repo.updateIfVersion(room.roomCode, 1, { ...room, version: 2, round: i + 2 }, T0),
      ),
    )
    expect(results.filter(Boolean)).toHaveLength(1)
    const winner = results.indexOf(true) + 2
    expect((await repo.findByCode(room.roomCode))!.room).toMatchObject({ version: 2, round: winner })
  })

  it('presence moves lastSeenAt forward only and never touches the version', async () => {
    const repo = makeRepo()
    const room = makeRoom()
    await repo.create(room, T0)
    await repo.touchPresence(room.roomCode, 'p2', T0 + 6000)
    await repo.touchPresence(room.roomCode, 'p2', T0 + 2000)
    const stored = (await repo.findByCode(room.roomCode))!
    expect(stored.room.version).toBe(1)
    expect(stored.room.players.map((p) => p.lastSeenAt)).toEqual([T0, T0 + 6000])
    // A game write from version 1 still lands: presence is not a write to the room.
    expect(await repo.updateIfVersion(room.roomCode, 1, { ...room, version: 2 }, T0)).toBe(true)
  })

  it('deletes at most `limit` expired rooms, oldest first, with their presence', async () => {
    const repo = makeRepo()
    // Expired long before any real room, so they sort first even in a shared database.
    const old = [3, 1, 2].map((t) => makeRoom({ lastActionAt: t * MIN }))
    const live = makeRoom()
    for (const r of [...old, live]) await repo.create(r, T0)
    await repo.touchPresence(old[1].roomCode, 'p1', T0)

    expect(await repo.deleteExpired(T0, 2)).toBe(2)
    expect(await repo.findByCode(old[1].roomCode)).toBeNull()
    expect(await repo.findByCode(old[2].roomCode)).toBeNull()
    expect(await repo.findByCode(old[0].roomCode)).not.toBeNull()
    expect(await repo.findByCode(live.roomCode)).not.toBeNull()
  })
})

describe('summarizeMatch', () => {
  it('names the best surviving score and carries no secrets', () => {
    const room = makeRoom({ status: 'victory', round: 4, matchStartedAt: T0 })
    room.players[0].eliminated = true
    room.players[1].score = 7
    const summary = summarizeMatch(room, T0 + 5 * MIN)
    expect(summary).toEqual({
      mode: 'fake_olodo',
      playerCount: 2,
      rounds: 4,
      winnerName: 'Ada',
      startedAt: new Date(T0).toISOString(),
      endedAt: new Date(T0 + 5 * MIN).toISOString(),
      engineVersion: 1,
    })
  })
})
