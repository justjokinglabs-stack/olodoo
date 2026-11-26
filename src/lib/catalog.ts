import { unstable_cache } from 'next/cache'
import { getPayloadClient } from './payload'
import type {
  ActiveRoomSummary,
  CatalogAuditEntry,
  CatalogMechanics,
  CatalogPartyPack,
  CatalogPrompt,
  CatalogStem,
  CrossfirePair,
  GameCatalog,
  LinkedGameMode,
  PartyPackMode,
  PromptCategory,
} from '@/types/olodo'

const DEFAULT_MECHANICS: CatalogMechanics = {
  quickFireSeconds: 5,
  socialSkillsSeconds: 10,
  multiAnswerSeconds: 5,
  bluffInputSeconds: 20,
  hivemindSeconds: 7,
  bombMinFuseSeconds: 16,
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

  const [promptsRes, stemsRes, packsRes, mechanicsDoc, auditRes] = await Promise.all([
    payload.find({
      collection: 'prompts',
      overrideAccess: false,
      limit: 100,
      sort: 'code',
      depth: 0,
    }),
    payload.find({
      collection: 'stems',
      overrideAccess: false,
      limit: 100,
      sort: '-chokeRate',
      depth: 0,
    }),
    payload.find({
      collection: 'party-packs',
      overrideAccess: false,
      limit: 100,
      sort: 'code',
      depth: 0,
    }),
    payload.findGlobal({
      slug: 'game-mechanics',
      overrideAccess: false,
      depth: 0,
    }),
    payload.find({
      collection: 'audit-logs',
      overrideAccess: false,
      limit: 15,
      sort: '-createdAt',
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
      chokeRate: Number(doc.chokeRate ?? 40),
      attemptsCount: Number(doc.attemptsCount ?? 1000),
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

  const auditLogs: CatalogAuditEntry[] = (auditRes.docs ?? []).map((doc) => ({
    id: String(doc.id),
    createdAt: String(doc.createdAt ?? ''),
    actorName: String(doc.actorName ?? 'System'),
    actionCode: String(doc.actionCode ?? 'EVENT'),
    resourceKey: String(doc.resourceKey ?? ''),
    summary: String(doc.summary ?? ''),
    diffSnapshot:
      doc.diffSnapshot && typeof doc.diffSnapshot === 'object'
        ? (doc.diffSnapshot as Record<string, unknown>)
        : null,
  }))

  return {
    prompts,
    stems,
    partyPacks,
    mechanics,
    auditLogs,
    generatedAt: new Date().toISOString(),
  }
}

export const getCachedGameCatalog = unstable_cache(
  fetchCatalogUncached,
  ['olodo-uprising-game-catalog-v1'],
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

export async function listRecentActiveRooms(): Promise<ActiveRoomSummary[]> {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'party-rooms',
    overrideAccess: true,
    limit: 12,
    sort: '-updatedAt',
    depth: 0,
  })

  return (res.docs ?? []).map((doc) => {
    const players = Array.isArray(doc.players) ? doc.players : []
    return {
      roomCode: String(doc.roomCode ?? ''),
      activeMode: (doc.activeMode as LinkedGameMode) ?? 'fake_olodo',
      status: String(doc.status ?? 'lobby'),
      playerCount: players.length,
      round: Number(doc.round ?? 1),
      updatedAt: String(doc.updatedAt ?? ''),
    }
  })
}
