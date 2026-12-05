import { describe, expect, it, vi } from 'vitest'
import type { GameCatalog } from '@/shared/contract/types'

const prompt = (id: string, active: boolean) => ({
  id,
  code: id.toUpperCase(),
  slug: id,
  prompt: `Prompt ${id}`,
  helper: '',
  category: 'Quick Fire' as const,
  playStyle: 'INDIVIDUAL · 1 ANSWER',
  answersRequired: 1,
  difficulty: 'Easy' as const,
  active,
})

const fixture: GameCatalog = {
  prompts: [prompt('pr1', true), prompt('pr2', false)],
  stems: [
    {
      id: 'st1',
      letters: 'STR',
      slug: 'str',
      tier: 'tier2',
      difficulty: 'easy',
      timerSeconds: 5,
      validWordCount: 40,
      sampleWords: ['street'],
      chokeRate: 0,
      attemptsCount: 0,
      active: true,
    },
  ],
  partyPacks: [
    {
      id: 'pk1',
      code: 'FO-001',
      slug: 'fo-001',
      title: 'Party Feast',
      gameMode: 'fake_olodo',
      categoryHint: 'FOOD',
      promptText: 'Describe it without saying it.',
      secretWord: 'SMOKEY JOLLOF',
      truthAnswer: 'LAGOS LAGOON',
      decoyOptions: ['SMOKEY JOLLOF', 'SUYA'],
      crossfirePairs: [],
      timerSeconds: 20,
      difficulty: 'Easy',
      active: true,
    },
  ],
  mechanics: {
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
    safeForfeits: ['Do a dramatic gasp.'],
  },
  generatedAt: '2026-11-27T00:00:00.000Z',
}

// The real loader is server-only and needs Payload; the projection is what is under test.
vi.mock('./serverCatalog', () => ({ getServerCatalog: async () => fixture }))

const { getPublicCatalog, toPublicCatalog } = await import('./catalog')

describe('public catalog (D-016)', () => {
  it('carries no party packs, secret answers or audit logs', async () => {
    for (const result of [toPublicCatalog(fixture), await getPublicCatalog()]) {
      const json = JSON.stringify(result)
      for (const key of ['secretWord', 'truthAnswer', 'partyPacks', 'auditLogs', 'decoyOptions']) {
        expect(json).not.toContain(`"${key}"`)
      }
      expect(json).not.toContain('SMOKEY JOLLOF')
      expect(json).not.toContain('LAGOS LAGOON')
    }
  })

  it('keeps only active prompts and stems', () => {
    const result = toPublicCatalog(fixture)
    expect(result.prompts.map((p) => p.id)).toEqual(['pr1'])
    expect(result.stems.map((s) => s.id)).toEqual(['st1'])
    expect(result.mechanics).toEqual(fixture.mechanics)
  })
})
