import 'server-only'
import { getPayloadClient } from './payload'
import type { Admin } from '@/payload-types'
import type { ActiveRoomSummary, CatalogAuditEntry, LinkedGameMode } from '@/types/olodo'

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

export async function listRecentActiveRooms(): Promise<ActiveRoomSummary[]> {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'party-rooms',
    overrideAccess: true,
    limit: 12,
    sort: '-updatedAt',
    depth: 0,
  })

  return (res.docs ?? []).map((doc) => {
    const players = Array.isArray(doc.players) ? doc.players : []
    return {
      roomCode: String(doc.roomCode ?? ''),
      activeMode: (doc.activeMode as LinkedGameMode) ?? 'fake_olodo',
      status: String(doc.status ?? 'lobby'),
      playerCount: players.length,
      round: Number(doc.round ?? 1),
      updatedAt: String(doc.updatedAt ?? ''),
    }
  })
}
