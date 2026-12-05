import type { Pool } from 'pg'
import { ENGINE_VERSION, type AuthoritativeRoomData } from '@/server/engine/roomEngine'

export interface StoredRoom {
  /** The room code: live_rooms is keyed by it. */
  id: string
  /** `players[].lastSeenAt` already includes presence from room_presence. */
  room: AuthoritativeRoomData
  /** Epoch ms after which the room is gone (D-018). */
  expiresAt: number
}

/** Written once when a match ends (P2.10). No tokens or secrets. */
export interface MatchSummary {
  mode: AuthoritativeRoomData['activeMode']
  playerCount: number
  rounds: number
  winnerName: string | null
  startedAt: string | null
  endedAt: string
  engineVersion: number
}

/** Where live rooms are kept: Postgres in the app, memory in tests. */
export interface RoomRepo {
  findByCode(code: string): Promise<StoredRoom | null>
  /** Returns false when the room code is already taken. */
  create(room: AuthoritativeRoomData, now: number): Promise<boolean>
  /** Compare-and-set: writes only if the stored `version` still equals `expectedVersion`. */
  updateIfVersion(
    id: string,
    expectedVersion: number,
    room: AuthoritativeRoomData,
    now: number,
  ): Promise<boolean>
  /** Records that a seat was seen; never touches the room row or its version. */
  touchPresence(id: string, seatId: string, now: number): Promise<void>
  /** Deletes up to `limit` rooms that expired before `before` (ms). Returns how many. */
  deleteExpired(before: number, limit: number): Promise<number>
  saveMatchSummary(summary: MatchSummary): Promise<void>
}

const MINUTE_MS = 60_000

/** D-018: a room expires this long after its last action. */
const IDLE_LIMIT_MS: Record<AuthoritativeRoomData['status'], number> = {
  lobby: 30 * MINUTE_MS,
  playing: 20 * MINUTE_MS,
  forfeit: 20 * MINUTE_MS,
  victory: 15 * MINUTE_MS,
}

/** A status the engine does not know counts as expired at once. */
export const roomExpiresAt = (room: AuthoritativeRoomData) =>
  (room.lastActionAt ?? 0) + (IDLE_LIMIT_MS[room.status] ?? 0)

/** Presence and the room's own record of a seat: the later one wins. */
function withPresence(room: AuthoritativeRoomData, seen: Record<string, number>): AuthoritativeRoomData {
  for (const player of room.players) {
    const at = seen[player.id]
    if (at !== undefined && at > player.lastSeenAt) player.lastSeenAt = at
  }
  return room
}

/** Same rule as the victory screen in LinkedPartyViews: best surviving score, else fewest strikes. */
export function summarizeMatch(room: AuthoritativeRoomData, now: number): MatchSummary {
  const survivors = room.players.filter((p) => !p.eliminated).sort((a, b) => b.score - a.score)
  const winner =
    survivors[0] ?? [...room.players].sort((a, b) => a.strikes - b.strikes || b.score - a.score)[0]
  return {
    mode: room.activeMode,
    playerCount: room.players.length,
    rounds: room.round,
    winnerName: winner?.name ?? null,
    startedAt: room.matchStartedAt ? new Date(room.matchStartedAt).toISOString() : null,
    endedAt: new Date(now).toISOString(),
    engineVersion: ENGINE_VERSION,
  }
}

/**
 * Rooms in the `live_rooms` and `room_presence` tables (D-009, P2.10). Every write is one SQL statement,
 * so the version compare-and-set is atomic. Match summaries go wherever `saveMatchSummary` sends them.
 */
export function postgresRoomRepo(pool: Pool, saveMatchSummary: RoomRepo['saveMatchSummary']): RoomRepo {
  return {
    async findByCode(code) {
      const { rows } = await pool.query<{
        version: number
        state: AuthoritativeRoomData
        expires_at: Date
        seen: Record<string, number> | null
      }>(
        `SELECT r.version, r.state, r.expires_at,
           (SELECT json_object_agg(p.seat_id, round(extract(epoch FROM p.last_seen_at) * 1000))
              FROM room_presence p WHERE p.code = r.code) AS seen
         FROM live_rooms r WHERE r.code = $1`,
        [code],
      )
      const row = rows[0]
      if (!row) return null
      const room = withPresence({ ...row.state, version: row.version }, row.seen ?? {})
      return { id: code, room, expiresAt: row.expires_at.getTime() }
    },

    async create(room, now) {
      const { rowCount } = await pool.query(
        `INSERT INTO live_rooms (code, version, status, state, expires_at, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $6)
         ON CONFLICT (code) DO NOTHING`,
        [room.roomCode, room.version, room.status, JSON.stringify(room), new Date(roomExpiresAt(room)), new Date(now)],
      )
      return rowCount === 1
    },

    async updateIfVersion(id, expectedVersion, room, now) {
      const { rowCount } = await pool.query(
        `UPDATE live_rooms SET version = $3, status = $4, state = $5, expires_at = $6, updated_at = $7
         WHERE code = $1 AND version = $2`,
        [id, expectedVersion, room.version, room.status, JSON.stringify(room), new Date(roomExpiresAt(room)), new Date(now)],
      )
      return rowCount === 1
    },

    async touchPresence(id, seatId, now) {
      await pool.query(
        `INSERT INTO room_presence (code, seat_id, last_seen_at) VALUES ($1, $2, $3)
         ON CONFLICT (code, seat_id)
         DO UPDATE SET last_seen_at = GREATEST(room_presence.last_seen_at, EXCLUDED.last_seen_at)`,
        [id, seatId, new Date(now)],
      )
    },

    async deleteExpired(before, limit) {
      // room_presence rows go with their room (ON DELETE CASCADE).
      const { rowCount } = await pool.query(
        `DELETE FROM live_rooms WHERE code IN (
           SELECT code FROM live_rooms WHERE expires_at < $1 ORDER BY expires_at LIMIT $2)`,
        [new Date(before), limit],
      )
      return rowCount ?? 0
    },

    saveMatchSummary,
  }
}

/** In-memory repo for tests. Each method body runs without awaiting, so its compare is atomic. */
export function memoryRoomRepo(summaries: MatchSummary[] = []): RoomRepo {
  // JSON text, like the jsonb column: no shared references, undefined keys dropped.
  const rooms = new Map<string, { version: number; state: string; expiresAt: number }>()
  const presence = new Map<string, Record<string, number>>()

  const put = (room: AuthoritativeRoomData) =>
    rooms.set(room.roomCode, { version: room.version, state: JSON.stringify(room), expiresAt: roomExpiresAt(room) })

  return {
    async findByCode(code) {
      const row = rooms.get(code)
      if (!row) return null
      const room = withPresence({ ...JSON.parse(row.state), version: row.version }, presence.get(code) ?? {})
      return { id: code, room, expiresAt: row.expiresAt }
    },

    async create(room) {
      if (rooms.has(room.roomCode)) return false
      put(room)
      return true
    },

    async updateIfVersion(id, expectedVersion, room) {
      if (rooms.get(id)?.version !== expectedVersion) return false
      put({ ...room, roomCode: id })
      return true
    },

    async touchPresence(id, seatId, now) {
      if (!rooms.has(id)) throw new Error(`No room ${id}`)
      const seen = presence.get(id) ?? {}
      seen[seatId] = Math.max(seen[seatId] ?? 0, now)
      presence.set(id, seen)
    },

    async deleteExpired(before, limit) {
      const expired = [...rooms].filter(([, row]) => row.expiresAt < before).sort(([, a], [, b]) => a.expiresAt - b.expiresAt)
      for (const [code] of expired.slice(0, limit)) {
        rooms.delete(code)
        presence.delete(code)
      }
      return Math.min(expired.length, limit)
    },

    async saveMatchSummary(summary) {
      summaries.push(summary)
    },
  }
}
