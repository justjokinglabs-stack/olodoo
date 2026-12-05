import type { Payload } from 'payload'
import { hydrateRoomDoc, serializeRoomForDb, type AuthoritativeRoomData } from './roomEngine'

export interface StoredRoom {
  id: string
  room: AuthoritativeRoomData
}

/** Where live rooms are kept. P2.10 swaps the Payload repo for a Postgres `live_rooms` one. */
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
  /** Deletes up to `limit` rooms with no write since `before` (ms). Returns how many. */
  deleteStale(before: number, limit: number): Promise<number>
}

const COLLECTION = 'party-rooms'

function isRoomCodeClash(err: unknown): boolean {
  // Payload's Postgres adapter reports a unique violation as a ValidationError with the field path.
  const errors = (err as { data?: { errors?: Array<{ path?: string }> } } | null)?.data?.errors
  return Array.isArray(errors) && errors.some((e) => e.path === 'roomCode')
}

export function payloadRoomRepo(payload: Payload): RoomRepo {
  return {
    async findByCode(code) {
      const found = await payload.find({
        collection: COLLECTION,
        overrideAccess: true,
        where: { roomCode: { equals: code } },
        limit: 1,
        depth: 0,
      })
      const doc = found.docs[0]
      return doc ? { id: String(doc.id), room: hydrateRoomDoc(doc as unknown as Record<string, unknown>) } : null
    },

    async create(room, now) {
      try {
        await payload.create({
          collection: COLLECTION,
          overrideAccess: true,
          data: serializeRoomForDb(room, now),
        })
        return true
      } catch (err) {
        if (isRoomCodeClash(err)) return false
        throw err
      }
    },

    async updateIfVersion(id, expectedVersion, room, now) {
      // db.updateOne sends one conditional `documents:update` and returns null when nothing matched.
      // It skips hooks and validation; party-rooms has neither. On Postgres it is one conditional UPDATE.
      const updated = await payload.db.updateOne({
        collection: COLLECTION,
        where: { and: [{ id: { equals: id } }, { version: { equals: expectedVersion } }] },
        data: serializeRoomForDb(room, now),
      })
      return updated != null
    },

    async deleteStale(before, limit) {
      const stale = await payload.find({
        collection: COLLECTION,
        overrideAccess: true,
        where: { lastActivityAt: { less_than: new Date(before).toISOString() } },
        limit,
        depth: 0,
      })
      const ids = stale.docs.map((doc) => doc.id)
      if (ids.length > 0) {
        await payload.db.deleteMany({ collection: COLLECTION, where: { id: { in: ids } } })
      }
      return ids.length
    },
  }
}

/** In-memory repo for tests. Each method body runs without awaiting, so its compare is atomic. */
export function memoryRoomRepo(): RoomRepo {
  const docs = new Map<string, ReturnType<typeof serializeRoomForDb>>()
  let nextId = 1
  // A JSON round trip, like a real database: no shared references, undefined keys dropped.
  const store = (room: AuthoritativeRoomData, now: number) =>
    JSON.parse(JSON.stringify(serializeRoomForDb(room, now))) as ReturnType<typeof serializeRoomForDb>

  return {
    async findByCode(code) {
      for (const [id, doc] of docs) {
        if (doc.roomCode === code) {
          return { id, room: hydrateRoomDoc(JSON.parse(JSON.stringify(doc)) as Record<string, unknown>) }
        }
      }
      return null
    },

    async create(room, now) {
      for (const doc of docs.values()) if (doc.roomCode === room.roomCode) return false
      docs.set(String(nextId++), store(room, now))
      return true
    },

    async updateIfVersion(id, expectedVersion, room, now) {
      const doc = docs.get(id)
      if (!doc || doc.version !== expectedVersion) return false
      docs.set(id, store(room, now))
      return true
    },

    async deleteStale(before, limit) {
      let deleted = 0
      for (const [id, doc] of docs) {
        if (deleted >= limit) break
        if (Date.parse(doc.lastActivityAt) < before) {
          docs.delete(id)
          deleted += 1
        }
      }
      return deleted
    },
  }
}
