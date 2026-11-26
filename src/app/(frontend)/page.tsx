import { getCachedGameCatalog } from '@/lib/catalog'
import { OlodoExperience } from '@/components/OlodoExperience'

export default async function HomePage() {
  const catalog = await getCachedGameCatalog()
  return <OlodoExperience catalog={catalog} />
}
