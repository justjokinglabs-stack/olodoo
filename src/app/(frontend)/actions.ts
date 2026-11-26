'use server'

import { headers } from 'next/headers'
import { getPayloadClient } from '@/lib/payload'
import { evaluateStemDensity } from '@/lib/stemDictionary'
import type {
  CatalogMechanics,
  PartyPackMode,
  PromptCategory,
} from '@/types/olodo'

export interface OpsActionResult {
  ok: boolean
  persistedToDb: boolean
  message: string
}

const ALLOWED_CATEGORIES: PromptCategory[] = [
  'Quick Fire',
  'Brainstorms',
  'Under Pressure',
  'No Mercy',
  'Social Skills',
]

const ALLOWED_DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Brutal'] as const
const ALLOWED_PLAY_STYLES = [
  'INDIVIDUAL · 3 ANSWERS',
  'INDIVIDUAL · 1 ANSWER',
  'ALL PLAYERS · TURN-TAKING',
  'ALL PLAYERS',
] as const
type AllowedPlayStyle = (typeof ALLOWED_PLAY_STYLES)[number]

const ALLOWED_PACK_MODES: PartyPackMode[] = [
  'fake_olodo',
  'bomb_link',
  'hivemind',
  'fib_flame',
  'crossfire',
]

/**
 * Save or create a Prompt card. Enforces server-side allowlisting and
 * runs with `overrideAccess: false` + authenticated Payload admin user.
 * Note: Does NOT call `revalidatePath` directly so Client Components can safely
 * invoke this inside `useTransition` and call `router.refresh()` on success;
 * Payload collection `afterChange` hooks invalidate cache tags automatically.
 */
export async function savePromptOpsAction(input: {
  id?: string
  code: string
  prompt: string
  helper: string
  category: PromptCategory
  playStyle: string
  answersRequired: number
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Brutal'
  active: boolean
}): Promise<OpsActionResult> {
  const code = String(input.code ?? '').trim().toUpperCase().slice(0, 20)
  const prompt = String(input.prompt ?? '').trim().slice(0, 160)
  const helper = String(input.helper ?? '').trim().slice(0, 180)
  const category = ALLOWED_CATEGORIES.includes(input.category) ? input.category : 'Quick Fire'
  const difficulty = ALLOWED_DIFFICULTIES.includes(input.difficulty) ? input.difficulty : 'Medium'
  const answersRequired = Math.min(10, Math.max(1, Number(input.answersRequired || 1)))

  if (!code || prompt.length < 5) {
    return {
      ok: false,
      persistedToDb: false,
      message: 'Prompt code and at least 5 characters of prompt copy are required.',
    }
  }

  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })

  if (!user) {
    return {
      ok: true,
      persistedToDb: false,
      message: `Staged ${code} in Ops Preview. Sign in at /admin to commit changes to Payload DB.`,
    }
  }

  try {
    const playStyle: AllowedPlayStyle = ALLOWED_PLAY_STYLES.includes(
      input.playStyle as AllowedPlayStyle,
    )
      ? (input.playStyle as AllowedPlayStyle)
      : 'INDIVIDUAL · 3 ANSWERS'

    const data = {
      code,
      slug: code.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      prompt,
      helper: helper || 'Judge quickly as a circle!',
      category,
      playStyle,
      answersRequired,
      difficulty,
      active: Boolean(input.active),
    }

    if (input.id && !input.id.startsWith('staged-')) {
      await payload.update({
        collection: 'prompts',
        id: input.id,
        overrideAccess: false,
        user,
        data,
      })
    } else {
      await payload.create({
        collection: 'prompts',
        overrideAccess: false,
        user,
        data,
      })
    }

    return {
      ok: true,
      persistedToDb: true,
      message: `Saved ${code} to Payload CMS and revalidated live catalog cache.`,
    }
  } catch (err) {
    return {
      ok: false,
      persistedToDb: false,
      message: err instanceof Error ? err.message : 'Unable to save prompt.',
    }
  }
}

export async function bulkImportPromptsOpsAction(
  rows: Array<{
    code: string
    prompt: string
    helper: string
    category: PromptCategory
    difficulty: 'Easy' | 'Medium' | 'Hard' | 'Brutal'
    answersRequired: number
  }>,
): Promise<OpsActionResult> {
  const sanitizedRows = rows
    .slice(0, 50)
    .map((r) => {
      const code = String(r.code ?? '').trim().toUpperCase().slice(0, 20)
      const prompt = String(r.prompt ?? '').trim().slice(0, 160)
      const helper = String(r.helper ?? '').trim().slice(0, 180) || 'Judge quickly as a circle!'
      const category = ALLOWED_CATEGORIES.includes(r.category) ? r.category : 'Quick Fire'
      const difficulty = ALLOWED_DIFFICULTIES.includes(r.difficulty) ? r.difficulty : 'Medium'
      const answersRequired = Math.min(10, Math.max(1, Number(r.answersRequired || 1)))
      return { code, prompt, helper, category, difficulty, answersRequired }
    })
    .filter((r) => r.code.length >= 2 && r.prompt.length >= 5)

  if (sanitizedRows.length === 0) {
    return {
      ok: false,
      persistedToDb: false,
      message: 'No valid CSV rows found (each row needs a code and prompt >= 5 chars).',
    }
  }

  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })

  if (!user) {
    return {
      ok: true,
      persistedToDb: false,
      message: `Bulk-imported ${sanitizedRows.length} CSV prompts into Ops Preview. Sign in at /admin to persist to DB.`,
    }
  }

  let created = 0
  for (const row of sanitizedRows) {
    try {
      await payload.create({
        collection: 'prompts',
        overrideAccess: false,
        user,
        data: {
          code: row.code,
          slug: row.code.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          prompt: row.prompt,
          helper: row.helper,
          category: row.category,
          playStyle:
            row.answersRequired >= 3 ? 'INDIVIDUAL · 3 ANSWERS' : 'INDIVIDUAL · 1 ANSWER',
          answersRequired: row.answersRequired,
          difficulty: row.difficulty,
          active: true,
        },
      })
      created += 1
    } catch {
      // Skip duplicate codes gracefully
    }
  }

  return {
    ok: true,
    persistedToDb: true,
    message: `Imported ${created}/${sanitizedRows.length} CSV prompts into Payload CMS.`,
  }
}

export async function addStemOpsAction(input: {
  letters: string
  tier: 'tier1' | 'tier2' | 'tier3'
  difficulty: 'easy' | 'medium' | 'hard'
  timerSeconds: number
}): Promise<OpsActionResult> {
  const density = evaluateStemDensity(input.letters)
  if (!density.valid) {
    return {
      ok: false,
      persistedToDb: false,
      message: `Blocked: "${density.stem || input.letters}" only matches ${density.count} common English words (minimum 30 required).`,
    }
  }

  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })

  if (!user) {
    return {
      ok: true,
      persistedToDb: false,
      message: `Validated "${density.stem}" (${density.count} words) and staged in Stem Lab. Sign in at /admin to persist.`,
    }
  }

  try {
    await payload.create({
      collection: 'stems',
      overrideAccess: false,
      user,
      data: {
        letters: density.stem,
        slug: density.stem.toLowerCase(),
        tier: input.tier,
        difficulty: input.difficulty,
        timerSeconds: Math.min(15, Math.max(3, Number(input.timerSeconds || 5))),
        validWordCount: density.count,
        sampleWords: density.samples.slice(0, 6).map((word) => ({ word })),
        chokeRate: 42,
        attemptsCount: 100,
        active: true,
      },
    })
    return {
      ok: true,
      persistedToDb: true,
      message: `Published stem "${density.stem}" (${density.count} valid words) to live game catalog.`,
    }
  } catch (err) {
    return {
      ok: false,
      persistedToDb: false,
      message: err instanceof Error ? err.message : 'Unable to publish stem.',
    }
  }
}

export async function savePartyPackOpsAction(input: {
  code: string
  title: string
  gameMode: PartyPackMode
  categoryHint: string
  promptText: string
  secretWord?: string
  truthAnswer?: string
  timerSeconds: number
  difficulty: 'Easy' | 'Medium' | 'Hard'
}): Promise<OpsActionResult> {
  const code = String(input.code ?? '').trim().toUpperCase().slice(0, 20)
  const title = String(input.title ?? '').trim().slice(0, 90)
  const promptText = String(input.promptText ?? '').trim().slice(0, 220)
  const categoryHint = String(input.categoryHint ?? '').trim().slice(0, 80)
  const gameMode = ALLOWED_PACK_MODES.includes(input.gameMode) ? input.gameMode : 'fake_olodo'

  if (!code || !title || !promptText) {
    return {
      ok: false,
      persistedToDb: false,
      message: 'Pack code, title, and prompt text are required.',
    }
  }

  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })

  if (!user) {
    return {
      ok: true,
      persistedToDb: false,
      message: `Staged linked party pack ${code} (${gameMode}) in Ops Preview. Sign in at /admin to commit.`,
    }
  }

  try {
    await payload.create({
      collection: 'party-packs',
      overrideAccess: false,
      user,
      data: {
        code,
        slug: code.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        title,
        gameMode,
        categoryHint: categoryHint || 'LINKED PARTY PACK',
        promptText,
        secretWord: input.secretWord?.trim() || null,
        truthAnswer: input.truthAnswer?.trim() || null,
        timerSeconds: Math.min(90, Math.max(5, Number(input.timerSeconds || 20))),
        difficulty: input.difficulty || 'Medium',
        active: true,
      },
    })
    return {
      ok: true,
      persistedToDb: true,
      message: `Published multiplayer pack ${code} to Payload CMS.`,
    }
  } catch (err) {
    return {
      ok: false,
      persistedToDb: false,
      message: err instanceof Error ? err.message : 'Unable to save party pack.',
    }
  }
}

export async function saveMechanicsOpsAction(
  input: Partial<CatalogMechanics>,
): Promise<OpsActionResult> {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })

  const sanitized = {
    quickFireSeconds: Math.min(15, Math.max(3, Number(input.quickFireSeconds ?? 5))),
    socialSkillsSeconds: Math.min(30, Math.max(5, Number(input.socialSkillsSeconds ?? 10))),
    multiAnswerSeconds: Math.min(20, Math.max(3, Number(input.multiAnswerSeconds ?? 5))),
    bluffInputSeconds: Math.min(45, Math.max(10, Number(input.bluffInputSeconds ?? 20))),
    hivemindSeconds: Math.min(15, Math.max(4, Number(input.hivemindSeconds ?? 7))),
    defaultStrikeThreshold: Math.min(99, Math.max(1, Number(input.defaultStrikeThreshold ?? 3))),
    maxPartyDevices: Math.min(12, Math.max(2, Number(input.maxPartyDevices ?? 10))),
    juryConsensusMode:
      input.juryConsensusMode === 'two_votes' || input.juryConsensusMode === 'host_override'
        ? input.juryConsensusMode
        : ('majority' as const),
    enableOnScreenTimer: input.enableOnScreenTimer !== false,
    enableForfeitRandomizer: input.enableForfeitRandomizer !== false,
    enableAudioHaptics: input.enableAudioHaptics !== false,
    strictSafePlayMode: true,
  }

  if (!user) {
    return {
      ok: true,
      persistedToDb: false,
      message: 'Mechanics staged in live simulator. Sign in at /admin to update global production defaults.',
    }
  }

  try {
    await payload.updateGlobal({
      slug: 'game-mechanics',
      overrideAccess: false,
      user,
      data: sanitized,
    })
    return {
      ok: true,
      persistedToDb: true,
      message: 'Global Game Mechanics saved to Payload and revalidated.',
    }
  } catch (err) {
    return {
      ok: false,
      persistedToDb: false,
      message: err instanceof Error ? err.message : 'Unable to update global mechanics.',
    }
  }
}
