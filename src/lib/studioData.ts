import 'server-only'
import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { getPayloadClient } from './payload'
import type { Admin } from '@/payload-types'
import type { ActiveRoomSummary, CatalogAuditEntry, LinkedGameMode } from '@/shared/contract/types'

/** Read as the signed-in admin: audit logs are admin-only (D-016) and never part of the catalog. */
export async function getRecentAuditLogs(user: Admin): Promise<CatalogAuditEntry[]> {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'audit-logs',
    overrideAccess: false,
    user,
    limit: 15,
    sort: '-createdAt',
    depth: 0,
  })

  return (res.docs ?? []).map((doc) => ({
    id: String(doc.id),
    createdAt: String(doc.createdAt ?? ''),
    actorName: String(doc.actorName ?? 'System'),
    actionCode: String(doc.actionCode ?? 'EVENT'),
    resourceKey: String(doc.resourceKey ?? ''),
    summary: String(doc.summary ?? ''),
    diffSnapshot:
      doc.diffSnapshot && typeof doc.diffSnapshot === 'object'
        ? (doc.diffSnapshot as Record<string, unknown>)
        : null,
  }))
}

/** Unexpired rooms from live_rooms (P2.10). Only summary fields leave the database, never seat secrets. */
export async function listRecentActiveRooms(): Promise<ActiveRoomSummary[]> {
  const payload = await getPayloadClient()
  const { rows } = await (payload.db as unknown as PostgresAdapter).pool.query<{
    code: string
    status: string
    mode: LinkedGameMode | null
    players: number | null
    round: number | null
    updated_at: Date
  }>(
    `SELECT code, status, state->>'activeMode' AS mode, jsonb_array_length(state->'players') AS players,
       (state->>'round')::int AS round, updated_at
     FROM live_rooms WHERE expires_at > now() ORDER BY updated_at DESC LIMIT 12`,
  )

  return rows.map((row) => ({
    roomCode: row.code,
    activeMode: row.mode ?? 'fake_olodo',
    status: row.status,
    playerCount: row.players ?? 0,
    round: row.round ?? 1,
    updatedAt: row.updated_at.toISOString(),
  }))
}
