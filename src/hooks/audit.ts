import type { PayloadRequest } from 'payload'

export type AuditEntry = {
  actionCode: string
  resourceKey: string
  summary: string
  diffSnapshot?: Record<string, unknown>
}

/**
 * The only writer of audit entries: API create is off and a database trigger blocks UPDATE and DELETE (P2.09).
 * It runs in the caller's transaction, so a change whose entry fails is rolled back with it.
 */
export async function writeAudit(req: PayloadRequest, entry: AuditEntry) {
  if (req.context.skipAudit || req.context.disableAudit) return
  const user = req.user?.collection === 'admins' ? req.user : null
  await req.payload.create({
    collection: 'audit-logs',
    overrideAccess: true,
    req,
    data: {
      ...entry,
      actor: user?.id ?? null,
      actorEmail: user?.email ?? 'system',
      actorName: user?.email?.split('@')[0] || 'System',
    },
  })
}
