import { getPublicCatalog } from '@/lib/catalog'
import { PlayerDeviceFrame } from '@/client/PlayerDeviceFrame'

// Pass & Play and hosting a room (P2.17).
export default async function PlayPage() {
  const catalog = await getPublicCatalog()
  return (
    <div className="showcase-canvas">
      <PlayerDeviceFrame catalog={catalog} route="play" />
    </div>
  )
}
