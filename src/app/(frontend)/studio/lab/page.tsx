import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { PartyLab } from '../_components/PartyLab'
import './lab.css'
import { getPublicCatalog } from '@/lib/catalog'
import { getPayloadClient } from '@/lib/payload'

// The multi-phone simulator, moved off the home page (P2.17). Signed-in admins only, like /studio.
export default async function StudioLabPage() {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (user?.collection !== 'admins') redirect('/admin/login?redirect=%2Fstudio%2Flab')
  const catalog = await getPublicCatalog()
  return <PartyLab catalog={catalog} />
}
