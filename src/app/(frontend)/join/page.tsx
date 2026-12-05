import { getPublicCatalog } from '@/lib/catalog'
import { PlayerDeviceFrame } from '@/client/PlayerDeviceFrame'

// One static shell for every /join/<code> (rewritten in next.config.ts); the screen reads the code (P2.17).
export default async function JoinPage() {
  const catalog = await getPublicCatalog()
  return (
    <div className="showcase-canvas">
      <PlayerDeviceFrame catalog={catalog} route="join" />
    </div>
  )
}
