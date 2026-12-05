import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { userHasRole } from '@/access/hasRole'
import { OpsStudio } from './_components/OpsStudio'
import { getPayloadClient } from '@/lib/payload'
import { getServerCatalog } from '@/lib/serverCatalog'
import { getRecentAuditLogs, listRecentActiveRooms } from '@/lib/studioData'

// Dynamic by design: it reads the admin session (PLAN P1.05).
export default async function StudioPage() {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (user?.collection !== 'admins') redirect('/admin/login?redirect=%2Fstudio')

  // Rooms and the audit log are for admins and operators only (P2.09); editors get empty panels.
  const seesOps = userHasRole(user, 'admin', 'operator')
  const [catalog, liveRooms, auditLogs] = await Promise.all([
    getServerCatalog(),
    seesOps ? listRecentActiveRooms() : [],
    seesOps ? getRecentAuditLogs(user) : [],
  ])
  return (
    <OpsStudio
      catalog={catalog}
      liveRooms={liveRooms}
      auditLogs={auditLogs}
      adminEmail={user.email ?? null}
    />
  )
}
