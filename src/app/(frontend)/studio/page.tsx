import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { OpsStudio } from '@/components/OpsStudio'
import { getPayloadClient } from '@/lib/payload'
import { getServerCatalog } from '@/lib/serverCatalog'
import { getRecentAuditLogs, listRecentActiveRooms } from '@/lib/studioData'

// Dynamic by design: it reads the admin session (PLAN P1.05).
export default async function StudioPage() {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (user?.collection !== 'admins') redirect('/admin/login?redirect=%2Fstudio')

  const [catalog, liveRooms, auditLogs] = await Promise.all([
    getServerCatalog(),
    listRecentActiveRooms(),
    getRecentAuditLogs(user),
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
