'use server'

import { headers } from 'next/headers'
import { clampStrikeThreshold, clampToLimit, MECHANIC_LIMITS } from '@/shared/game/gameLimits'
import { getPayloadClient } from '@/lib/payload'
import { evaluateStemDensity } from '@/lib/stemDictionary'
import type {
  CatalogMechanics,
  PartyPackMode,
  PromptCategory,
} from '@/shared/contract/types'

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

const NOT_SIGNED_IN: OpsActionResult = {
  ok: false,
  persistedToDb: false,
  message: 'Sign in at /admin first.',
}

/** Server actions are public POST endpoints, so each one checks the admin session itself. */
async function requireAdmin() {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  return user?.collection === 'admins' ? { payload, user } : null
}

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
  const admin = await requireAdmin()
  if (!admin) return NOT_SIGNED_IN
  const { payload, user } = admin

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
      // Studio saves go live at once; drafts are an admin-panel feature (P2.05).
      _status: 'published' as const,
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
  const admin = await requireAdmin()
  if (!admin) return NOT_SIGNED_IN
  const { payload, user } = admin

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
          _status: 'published',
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
  const admin = await requireAdmin()
  if (!admin) return NOT_SIGNED_IN
  const { payload, user } = admin

  const density = evaluateStemDensity(input.letters)
  if (!density.valid) {
    return {
      ok: false,
      persistedToDb: false,
      message: `Blocked: "${density.stem || input.letters}" only matches ${density.count} common English words (minimum 30 required).`,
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
        timerSeconds: clampToLimit(MECHANIC_LIMITS.stemTimerSeconds, input.timerSeconds || undefined),
        validWordCount: density.count,
        sampleWords: density.samples.slice(0, 6).map((word) => ({ word })),
        // A new stem has no play history; invented stats would show on the studio board.
        chokeRate: 0,
        attemptsCount: 0,
        active: true,
        _status: 'published',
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
  const admin = await requireAdmin()
  if (!admin) return NOT_SIGNED_IN
  const { payload, user } = admin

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
        timerSeconds: clampToLimit(MECHANIC_LIMITS.bluffPromptTimerSeconds, input.timerSeconds || undefined),
        difficulty: input.difficulty || 'Medium',
        active: true,
        _status: 'published',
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
  const admin = await requireAdmin()
  if (!admin) return NOT_SIGNED_IN
  const { payload, user } = admin

  const sanitized = {
    quickFireSeconds: clampToLimit(MECHANIC_LIMITS.quickFireSeconds, input.quickFireSeconds),
    socialSkillsSeconds: clampToLimit(MECHANIC_LIMITS.socialSkillsSeconds, input.socialSkillsSeconds),
    multiAnswerSeconds: clampToLimit(MECHANIC_LIMITS.multiAnswerSeconds, input.multiAnswerSeconds),
    bluffInputSeconds: clampToLimit(MECHANIC_LIMITS.bluffInputSeconds, input.bluffInputSeconds),
    hivemindSeconds: clampToLimit(MECHANIC_LIMITS.hivemindSeconds, input.hivemindSeconds),
    defaultStrikeThreshold: clampStrikeThreshold(Number(input.defaultStrikeThreshold)),
    maxPartyDevices: clampToLimit(MECHANIC_LIMITS.maxPartyDevices, input.maxPartyDevices),
    juryConsensusMode:
      input.juryConsensusMode === 'two_votes' || input.juryConsensusMode === 'host_override'
        ? input.juryConsensusMode
        : ('majority' as const),
    enableOnScreenTimer: input.enableOnScreenTimer !== false,
    enableForfeitRandomizer: input.enableForfeitRandomizer !== false,
    enableAudioHaptics: input.enableAudioHaptics !== false,
    strictSafePlayMode: true,
    _status: 'published' as const,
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
