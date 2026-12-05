import { getPublicCatalog } from '@/lib/catalog'
import { OlodoExperience } from '@/client/OlodoExperience'

export default async function HomePage() {
  const catalog = await getPublicCatalog()
  return <OlodoExperience catalog={catalog} />
}
