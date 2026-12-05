import { getPublicCatalog } from '@/lib/catalog'
import { TvStageView } from '@/client/TvStageView'

// One static shell for every /tv/<code> (rewritten in next.config.ts); the view reads the code (P2.17).
export default async function TvPage() {
  const catalog = await getPublicCatalog()
  return (
    <div className="showcase-canvas">
      <TvStageView initialRoomCode={null} codeFromUrl audioEnabled={catalog.mechanics.enableAudioHaptics} />
    </div>
  )
}
