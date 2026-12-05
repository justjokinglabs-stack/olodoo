import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayloadClient } from './payload'
import type {
  CatalogMechanics,
  CatalogPartyPack,
  CatalogPrompt,
  CatalogStem,
  CrossfirePair,
  GameCatalog,
  PartyPackMode,
  PromptCategory,
} from '@/shared/contract/types'

const DEFAULT_MECHANICS: CatalogMechanics = {
  quickFireSeconds: 5,
  socialSkillsSeconds: 10,
  multiAnswerSeconds: 5,
  bluffInputSeconds: 20,
  hivemindSeconds: 6,
  bombMinFuseSeconds: 15,
  bombMaxFuseSeconds: 28,
  defaultStrikeThreshold: 3,
  maxPartyDevices: 10,
  juryConsensusMode: 'majority',
  enableOnScreenTimer: true,
  enableForfeitRandomizer: true,
  enableAudioHaptics: true,
  strictSafePlayMode: true,
  safeForfeits: [
    'Do your most dramatic soap-opera gasp and freeze-frame for 5 seconds.',
    'Narrate your own walk across the room like a wildlife documentary.',
    'Deliver an Oscar acceptance speech thanking everyone in the circle.',
    'Speak exclusively in movie-trailer voiceover until your next turn.',
  ],
}

async function fetchCatalogUncached(): Promise<GameCatalog> {
  const payload = await getPayloadClient()

  const [promptsRes, stemsRes, packsRes, mechanicsDoc] = await Promise.all([
    payload.find({
      collection: 'prompts',
      overrideAccess: false,
      pagination: false,
      sort: 'code',
      depth: 0,
    }),
    payload.find({
      collection: 'stems',
      overrideAccess: false,
      pagination: false,
      sort: '-chokeRate',
      depth: 0,
    }),
    // Trusted server read: public read on party-packs is closed (D-016).
    payload.find({
      collection: 'party-packs',
      overrideAccess: true,
      // overrideAccess skips the access filter, so keep drafts out here (P2.05).
      where: { _status: { equals: 'published' } },
      pagination: false,
      sort: 'code',
      depth: 0,
    }),
    payload.findGlobal({
      slug: 'game-mechanics',
      overrideAccess: false,
      depth: 0,
    }),
  ])

  const prompts: CatalogPrompt[] = (promptsRes.docs ?? []).map((doc) => ({
    id: String(doc.id),
    code: String(doc.code ?? ''),
    slug: String(doc.slug ?? ''),
    prompt: String(doc.prompt ?? ''),
    helper: String(doc.helper ?? ''),
    category: (doc.category as PromptCategory) ?? 'Quick Fire',
    playStyle: String(doc.playStyle ?? 'INDIVIDUAL · 3 ANSWERS'),
    answersRequired: Number(doc.answersRequired ?? 3),
    difficulty: (doc.difficulty as CatalogPrompt['difficulty']) ?? 'Medium',
    active: doc.active !== false,
  }))

  const stems: CatalogStem[] = (stemsRes.docs ?? []).map((doc) => {
    const rawSamples = Array.isArray(doc.sampleWords) ? doc.sampleWords : []
    return {
      id: String(doc.id),
      letters: String(doc.letters ?? ''),
      slug: String(doc.slug ?? ''),
      tier: (doc.tier as CatalogStem['tier']) ?? 'tier2',
      difficulty: (doc.difficulty as CatalogStem['difficulty']) ?? 'medium',
      timerSeconds: Number(doc.timerSeconds ?? 5),
      validWordCount: Number(doc.validWordCount ?? 30),
      sampleWords: rawSamples
        .map((item) => (item && typeof item === 'object' && 'word' in item ? String(item.word) : ''))
        .filter(Boolean),
      chokeRate: Number(doc.chokeRate ?? 0),
      attemptsCount: Number(doc.attemptsCount ?? 0),
      active: doc.active !== false,
    }
  })

  const partyPacks: CatalogPartyPack[] = (packsRes.docs ?? []).map((doc) => {
    const rawDecoys = Array.isArray(doc.decoyOptions) ? doc.decoyOptions : []
    const rawPairs = Array.isArray(doc.crossfirePairs) ? doc.crossfirePairs : []
    const crossfirePairs: CrossfirePair[] = rawPairs
      .map((pair) => {
        if (pair && typeof pair === 'object' && 'directive' in pair && 'tileLabel' in pair) {
          return {
            directive: String(pair.directive ?? ''),
            tileLabel: String(pair.tileLabel ?? ''),
          }
        }
        return null
      })
      .filter((item): item is CrossfirePair => Boolean(item?.directive && item?.tileLabel))

    return {
      id: String(doc.id),
      code: String(doc.code ?? ''),
      slug: String(doc.slug ?? ''),
      title: String(doc.title ?? ''),
      gameMode: (doc.gameMode as PartyPackMode) ?? 'fake_olodo',
      categoryHint: String(doc.categoryHint ?? ''),
      promptText: String(doc.promptText ?? ''),
      secretWord: doc.secretWord ? String(doc.secretWord) : null,
      truthAnswer: doc.truthAnswer ? String(doc.truthAnswer) : null,
      decoyOptions: rawDecoys
        .map((d) => (d && typeof d === 'object' && 'option' in d ? String(d.option) : ''))
        .filter(Boolean),
      crossfirePairs,
      timerSeconds: Number(doc.timerSeconds ?? 20),
      difficulty: (doc.difficulty as CatalogPartyPack['difficulty']) ?? 'Medium',
      active: doc.active !== false,
    }
  })

  const rawForfeits = Array.isArray(mechanicsDoc?.safeForfeits) ? mechanicsDoc.safeForfeits : []
  const parsedForfeits = rawForfeits
    .map((f) => (f && typeof f === 'object' && 'text' in f ? String(f.text) : ''))
    .filter(Boolean)

  const mechanics: CatalogMechanics = {
    quickFireSeconds: Number(mechanicsDoc?.quickFireSeconds ?? DEFAULT_MECHANICS.quickFireSeconds),
    socialSkillsSeconds: Number(
      mechanicsDoc?.socialSkillsSeconds ?? DEFAULT_MECHANICS.socialSkillsSeconds,
    ),
    multiAnswerSeconds: Number(
      mechanicsDoc?.multiAnswerSeconds ?? DEFAULT_MECHANICS.multiAnswerSeconds,
    ),
    bluffInputSeconds: Number(
      mechanicsDoc?.bluffInputSeconds ?? DEFAULT_MECHANICS.bluffInputSeconds,
    ),
    hivemindSeconds: Number(mechanicsDoc?.hivemindSeconds ?? DEFAULT_MECHANICS.hivemindSeconds),
    bombMinFuseSeconds: Number(
      mechanicsDoc?.bombMinFuseSeconds ?? DEFAULT_MECHANICS.bombMinFuseSeconds,
    ),
    bombMaxFuseSeconds: Number(
      mechanicsDoc?.bombMaxFuseSeconds ?? DEFAULT_MECHANICS.bombMaxFuseSeconds,
    ),
    defaultStrikeThreshold: Number(
      mechanicsDoc?.defaultStrikeThreshold ?? DEFAULT_MECHANICS.defaultStrikeThreshold,
    ),
    maxPartyDevices: Number(mechanicsDoc?.maxPartyDevices ?? DEFAULT_MECHANICS.maxPartyDevices),
    juryConsensusMode:
      (mechanicsDoc?.juryConsensusMode as CatalogMechanics['juryConsensusMode']) ?? 'majority',
    enableOnScreenTimer: mechanicsDoc?.enableOnScreenTimer !== false,
    enableForfeitRandomizer: mechanicsDoc?.enableForfeitRandomizer !== false,
    enableAudioHaptics: mechanicsDoc?.enableAudioHaptics !== false,
    strictSafePlayMode: mechanicsDoc?.strictSafePlayMode !== false,
    safeForfeits: parsedForfeits.length > 0 ? parsedForfeits : DEFAULT_MECHANICS.safeForfeits,
  }

  return {
    prompts,
    stems,
    partyPacks,
    mechanics,
    generatedAt: new Date().toISOString(),
  }
}

/**
 * The full catalog, secrets included, for the room engine and /studio only (D-016).
 * Browsers get `getPublicCatalog()` from `./catalog` instead.
 */
export const getServerCatalog = unstable_cache(
  fetchCatalogUncached,
  // v2: the cached shape changed (no audit logs) and packs are read with overrideAccess.
  ['olodo-uprising-game-catalog-v2'],
  {
    tags: [
      'olodo-catalog',
      'olodo-prompts',
      'olodo-stems',
      'olodo-party-packs',
      'olodo-mechanics',
    ],
  },
)
