import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { OpsStudio } from '@/components/OpsStudio'
import { getCachedGameCatalog } from '@/lib/catalog'
import { getPayloadClient } from '@/lib/payload'
import { listRecentActiveRooms } from '@/lib/studioData'

// Dynamic by design: it reads the admin session (PLAN P1.05).
export default async function StudioPage() {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (user?.collection !== 'admins') redirect('/admin/login?redirect=%2Fstudio')

  const [catalog, liveRooms] = await Promise.all([getCachedGameCatalog(), listRecentActiveRooms()])
  return <OpsStudio catalog={catalog} liveRooms={liveRooms} />
}
