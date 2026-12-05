import { getServerCatalog } from './serverCatalog'
import type { GameCatalog, PublicCatalog } from '@/shared/contract/types'

/**
 * Builds a new object field by field (no spread), so party packs and anything
 * added to `GameCatalog` later never reach a browser by accident (D-016).
 */
export function toPublicCatalog(full: GameCatalog): PublicCatalog {
  return {
    prompts: full.prompts.filter((p) => p.active),
    stems: full.stems.filter((s) => s.active),
    mechanics: full.mechanics,
    generatedAt: full.generatedAt,
  }
}

export async function getPublicCatalog(): Promise<PublicCatalog> {
  return toPublicCatalog(await getServerCatalog())
}
