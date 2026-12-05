import { describe, expect, it } from 'vitest'
import type { GameCatalog, LinkedGameMode, RoomPlayer } from '@/shared/contract/types'
import {
  applyRoomAction,
  dealModeRound,
  evaluateRoomTimeouts,
  projectRoomForPlayer,
  projectRoomForStage,
  stepAiBots,
  type AuthoritativeRoomData,
} from './roomEngine'

const NOW = 1_000_000

const pack = (gameMode: GameCatalog['partyPacks'][number]['gameMode'], extra = {}) => ({
  id: `pk-${gameMode}`,
  code: `PK-${gameMode}`,
  slug: `pk-${gameMode}`,
  title: gameMode,
  gameMode,
  categoryHint: 'TEST',
  promptText: 'Test prompt',
  secretWord: null,
  truthAnswer: null,
  decoyOptions: [],
  crossfirePairs: [],
  timerSeconds: 30,
  difficulty: 'Easy' as const,
  active: true,
  ...extra,
})

const catalog: GameCatalog = {
  prompts: [
    {
      id: 'pr1',
      code: 'PR1',
      slug: 'pr1',
      prompt: 'Name three animals that live in water.',
      helper: '',
      category: 'Quick Fire',
      playStyle: 'solo',
      answersRequired: 3,
      difficulty: 'Easy',
      active: true,
    },
  ],
  stems: [
    {
      id: 'st1',
      letters: 'STR',
      slug: 'str',
      tier: 'tier2',
      difficulty: 'easy',
      timerSeconds: 5,
      validWordCount: 100,
      sampleWords: ['street'],
      chokeRate: 0,
      attemptsCount: 0,
      active: true,
    },
  ],
  partyPacks: [
    pack('fake_olodo', { secretWord: 'JOLLOF', decoyOptions: ['JOLLOF', 'SUYA', 'PLANTAIN', 'AMALA'] }),
    pack('bomb_link'),
    pack('hivemind', { decoyOptions: ['Apple', 'Banana'] }),
    pack('fib_flame', { truthAnswer: 'Lagos' }),
    pack('crossfire', {
      crossfirePairs: [
        { directive: 'TAP 8 x 7', tileLabel: '56' },
        { directive: 'TAP CAPITAL OF GHANA', tileLabel: 'ACCRA' },
        { directive: 'TAP RINGED PLANET', tileLabel: 'SATURN' },
        { directive: 'TAP GOLD', tileLabel: 'AU' },
      ],
    }),
  ],
  mechanics: {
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
    safeForfeits: ['Do a dramatic gasp.', 'Narrate your walk.'],
  },
  generatedAt: new Date(NOW).toISOString(),
}

function makeRoom(mode: LinkedGameMode, count = 3, strikeThreshold = 3): AuthoritativeRoomData {
  const players: RoomPlayer[] = Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Player ${i + 1}`,
    color: 'amber',
    strikes: 0,
    score: 0,
    eliminated: false,
    eliminatedOrder: null,
    isHost: i === 0,
    isReady: true,
    lastSeenAt: NOW,
  }))
  return {
    roomCode: 'TEST',
    status: 'lobby',
    activeMode: mode,
    hostPlayerId: 'p1',
    strikeThreshold,
    round: 1,
    version: 1,
    players,
    playerSecrets: Object.fromEntries(players.map((p) => [p.id, `secret-${p.id}`])),
    forfeit: null,
    ghostFeed: [],
    modeState: { kind: 'idle' },
  }
}

function act(room: AuthoritativeRoomData, playerId: string, type: string, payload = {}) {
  return applyRoomAction(room, playerId, { type, payload }, catalog, NOW)
}

function startedRoom(mode: LinkedGameMode, count = 3, strikeThreshold = 3) {
  const room = makeRoom(mode, count, strikeThreshold)
  expect(act(room, 'p1', 'START_MATCH')).toEqual({})
  expect(room.status).toBe('playing')
  return room
}

const strikesOf = (room: AuthoritativeRoomData, id: string) =>
  room.players.find((p) => p.id === id)!.strikes

/** A Hivemind round at its reveal, with p3 as the lone answer. */
function hivemindReveal() {
  const room = startedRoom('hivemind')
  act(room, 'p1', 'SUBMIT_HIVEMIND', { answer: 'apple' })
  act(room, 'p2', 'SUBMIT_HIVEMIND', { answer: 'apple' })
  act(room, 'p3', 'SUBMIT_HIVEMIND', { answer: 'banana' })
  return room
}

type ModeState = AuthoritativeRoomData['modeState']
// Jury modes share one state type whose `kind` is a union, so plain Extract<> would give never.
type ModeOf<K> = ModeState extends infer M ? (M extends { kind: infer MK } ? (K extends MK ? M : never) : never) : never

function modeState<K extends ModeState['kind']>(room: AuthoritativeRoomData, kind: K) {
  const ms = room.modeState
  if (ms.kind !== kind) throw new Error(`expected ${kind}, got ${ms.kind}`)
  return ms as ModeOf<K>
}

describe('lobby', () => {
  it('only the host can start, and needs 2+ players', () => {
    const room = makeRoom('hivemind', 1)
    expect(act(room, 'p1', 'START_MATCH').error).toBeTruthy()
    const room2 = makeRoom('hivemind', 2)
    expect(act(room2, 'p2', 'START_MATCH').error).toBeTruthy()
    expect(act(room2, 'p1', 'START_MATCH')).toEqual({})
  })
})

describe('fake_olodo', () => {
  it('clues, vote out the impostor, wrong last-stand guess strikes the impostor', () => {
    const room = startedRoom('fake_olodo')
    const ms = modeState(room, 'fake_olodo')
    const impostor = ms.impostorId
    const innocents = room.players.map((p) => p.id).filter((id) => id !== impostor)

    for (const id of [...ms.speakerOrder]) act(room, id, 'SUBMIT_CLUE', { clue: 'tasty' })
    expect(ms.phase).toBe('voting')

    for (const id of innocents) act(room, id, 'CAST_VOTE', { targetPlayerId: impostor })
    act(room, impostor, 'CAST_VOTE', { targetPlayerId: innocents[0] })
    expect(ms.phase).toBe('last_stand')

    expect(act(room, innocents[0], 'GUESS_SECRET', { guess: 'X' }).error).toBeTruthy()
    act(room, impostor, 'GUESS_SECRET', { guess: 'SUYA' })
    expect(ms.phase).toBe('reveal')
    expect(ms.pendingStrikeIds).toEqual([impostor])

    act(room, 'p1', 'CONFIRM_ROUND_OUTCOME')
    expect(room.status).toBe('forfeit')
    expect(strikesOf(room, impostor)).toBe(1)

    act(room, 'p1', 'RESOLVE_FORFEIT')
    expect(room.status).toBe('playing')
    expect(room.round).toBe(2)
  })

  it('hides the secret word from the impostor and the TV stage until reveal', () => {
    const room = startedRoom('fake_olodo')
    const ms = modeState(room, 'fake_olodo')
    const innocent = room.players.find((p) => p.id !== ms.impostorId)!.id

    const forImpostor = projectRoomForPlayer(room, ms.impostorId, NOW).modeState
    const forInnocent = projectRoomForPlayer(room, innocent, NOW).modeState
    const forStage = projectRoomForStage(room, NOW).modeState
    expect(forImpostor.kind === 'fake_olodo' && forImpostor.secretWord).toBe(null)
    expect(forInnocent.kind === 'fake_olodo' && forInnocent.secretWord).toBe('JOLLOF')
    expect(forStage.kind === 'fake_olodo' && forStage.secretWord).toBe(null)
    expect(forInnocent.kind === 'fake_olodo' && forInnocent.revealedImpostorId).toBe(null)
  })
})

describe('bomb_link', () => {
  it('passes the bomb, rejects repeated words, explodes on the holder at fuse end', () => {
    const room = startedRoom('bomb_link')
    const ms = modeState(room, 'bomb_link')
    const first = ms.holderId
    const target = room.players.find((p) => p.id !== first)!.id

    expect(act(room, target, 'FLING_BOMB', { targetPlayerId: first }).error).toBeTruthy()
    expect(act(room, first, 'FLING_BOMB', { targetPlayerId: target, spokenWord: 'Street' })).toEqual({})
    expect(ms.holderId).toBe(target)
    expect(act(room, target, 'FLING_BOMB', { targetPlayerId: first, spokenWord: 'street' }).error).toMatch(
      /ALREADY USED/,
    )

    expect(evaluateRoomTimeouts(room, catalog, ms.fuseEndsAt)).toBe(true)
    expect(room.status).toBe('forfeit')
    expect(strikesOf(room, target)).toBe(1)
  })
})

describe('hivemind', () => {
  it('the lone answer outside the majority takes the strike', () => {
    const room = startedRoom('hivemind')
    const ms = modeState(room, 'hivemind')
    act(room, 'p1', 'SUBMIT_HIVEMIND', { answer: 'Apples' })
    act(room, 'p2', 'SUBMIT_HIVEMIND', { answer: 'apple' })
    act(room, 'p3', 'SUBMIT_HIVEMIND', { answer: 'Banana' })
    expect(ms.phase).toBe('reveal')
    expect(ms.loneOlodoIds).toEqual(['p3'])

    act(room, 'p1', 'CONFIRM_ROUND_OUTCOME')
    expect(room.status).toBe('forfeit')
    expect(strikesOf(room, 'p3')).toBe(1)
  })
})

describe('fib_flame', () => {
  it('scores bluffs and truth picks; lowest scorer takes the strike', () => {
    const room = startedRoom('fib_flame')
    const ms = modeState(room, 'fib_flame')

    expect(act(room, 'p1', 'SUBMIT_BLUFF', { text: 'lagos' }).error).toMatch(/actual truth/)
    act(room, 'p1', 'SUBMIT_BLUFF', { text: 'Abuja' })
    act(room, 'p2', 'SUBMIT_BLUFF', { text: 'Kano' })
    act(room, 'p3', 'SUBMIT_BLUFF', { text: 'Ibadan' })
    expect(ms.phase).toBe('vote_card')
    expect(ms.options).toHaveLength(4)

    const truth = ms.options.find((o) => o.isTruth)!.optionId
    const p1Bluff = ms.options.find((o) => o.authorId === 'p1')!.optionId
    expect(act(room, 'p1', 'VOTE_BLUFF', { optionId: p1Bluff }).error).toBeTruthy()
    act(room, 'p1', 'VOTE_BLUFF', { optionId: truth })
    act(room, 'p2', 'VOTE_BLUFF', { optionId: p1Bluff })
    act(room, 'p3', 'VOTE_BLUFF', { optionId: truth })
    expect(ms.phase).toBe('reveal')
    expect(room.players.map((p) => p.score)).toEqual([250, 0, 150])
    expect(ms.failingIds).toEqual(['p2'])

    act(room, 'p1', 'CONFIRM_ROUND_OUTCOME')
    expect(strikesOf(room, 'p2')).toBe(1)
  })

  it('does not mark the truth card before reveal', () => {
    const room = startedRoom('fib_flame')
    for (const id of ['p1', 'p2', 'p3']) act(room, id, 'SUBMIT_BLUFF', { text: `bluff ${id}` })
    const view = projectRoomForPlayer(room, 'p2', NOW).modeState
    if (view.kind !== 'fib_flame') throw new Error('wrong mode')
    expect(view.options.every((o) => o.isTruth === undefined && o.authorId === undefined)).toBe(true)
  })

  it('blocker 3: Fib & Flame option ids do not reveal the truth or the author', () => {
    const room = startedRoom('fib_flame')
    for (const id of ['p1', 'p2', 'p3']) act(room, id, 'SUBMIT_BLUFF', { text: `bluff ${id}` })
    const view = projectRoomForPlayer(room, 'p2', NOW).modeState
    if (view.kind !== 'fib_flame') throw new Error('wrong mode')
    for (const o of view.options) {
      expect(o.optionId).not.toMatch(/truth|p1|p2|p3/)
    }
  })

  it('a skipped bluff gets filler text that does not name its author', () => {
    const room = startedRoom('fib_flame')
    act(room, 'p1', 'SUBMIT_BLUFF', { text: 'Abuja' })
    act(room, 'p1', 'SKIP_AFK_PHASE')
    const view = projectRoomForPlayer(room, 'p1', NOW).modeState
    if (view.kind !== 'fib_flame') throw new Error('wrong mode')
    expect(view.phase).toBe('vote_card')
    for (const o of view.options) {
      expect(o.text).not.toMatch(/Player 2|Player 3/)
    }
  })
})

describe('crossfire', () => {
  it('clearing every directive ends the round with no strikes', () => {
    const room = startedRoom('crossfire')
    const ms = modeState(room, 'crossfire')

    for (let guard = 0; ms.phase === 'active' && guard < 20; guard += 1) {
      const label = Object.values(ms.directivesByPlayer).find(Boolean)!.tileLabel
      const holder = Object.entries(ms.tilesByPlayer).find(([, tiles]) => tiles.includes(label))![0]
      expect(act(room, holder, 'TAP_CROSSFIRE_TILE', { tileLabel: label })).toEqual({})
    }
    expect(ms.phase).toBe('cleared')
    expect(ms.clearedCount).toBe(ms.totalDirectives)
    expect(room.players.every((p) => p.strikes === 0)).toBe(true)

    act(room, 'p1', 'CONFIRM_ROUND_OUTCOME')
    expect(room.round).toBe(2)
  })

  it('a misfired tile strikes the tapper', () => {
    const room = startedRoom('crossfire')
    // A tile on p2's own console that matches no active directive: the queued pair's label.
    const queued = modeState(room, 'crossfire').remainingQueue[0].tileLabel
    expect(act(room, 'p2', 'TAP_CROSSFIRE_TILE', { tileLabel: queued })).toEqual({})
    expect(room.status).toBe('forfeit')
    expect(strikesOf(room, 'p2')).toBe(1)
  })

  it('crossfire: a player cannot tap a tile that is not on their console', () => {
    const room = startedRoom('crossfire')
    const ms = modeState(room, 'crossfire')
    const label = Object.values(ms.directivesByPlayer).find(Boolean)!.tileLabel
    const outsider = Object.entries(ms.tilesByPlayer).find(([, tiles]) => !tiles.includes(label))![0]
    expect(act(room, outsider, 'TAP_CROSSFIRE_TILE', { tileLabel: label }).code).toBe('INVALID_TARGET')
    expect(act(room, outsider, 'TAP_CROSSFIRE_TILE', { tileLabel: 'NOT A TILE' }).code).toBe('INVALID_TARGET')
    expect(ms.clearedCount).toBe(0)
    expect(room.status).toBe('playing')
    expect(strikesOf(room, outsider)).toBe(0)
  })
})

describe('jury modes', () => {
  it('word_jury: a valid verdict scores the hot seat and deals the next round', () => {
    const room = startedRoom('word_jury')
    const ms = modeState(room, 'word_jury')
    expect(ms.challengeTitle).toBe('STR-')
    const hot = ms.activePlayerId
    const juror = room.players.find((p) => p.id !== hot)!.id

    act(room, hot, 'CLAIM_SPOKEN', { claim: 'Strawberry' })
    act(room, juror, 'JURY_VERDICT', { verdict: 'valid', round: room.round })
    expect(room.round).toBe(2)
    expect(room.players.find((p) => p.id === hot)!.score).toBe(75)
  })

  it('prompt_jury: a strike verdict forfeits the hot seat', () => {
    const room = startedRoom('prompt_jury')
    const hot = modeState(room, 'prompt_jury').activePlayerId
    const juror = room.players.find((p) => p.id !== hot)!.id
    act(room, juror, 'JURY_VERDICT', { verdict: 'strike', round: room.round })
    expect(room.status).toBe('forfeit')
    expect(strikesOf(room, hot)).toBe(1)
  })
})

describe('elimination and victory', () => {
  it('reaching the strike limit eliminates; last player standing wins', () => {
    const room = startedRoom('prompt_jury', 2, 1)
    const hot = modeState(room, 'prompt_jury').activePlayerId
    const juror = room.players.find((p) => p.id !== hot)!.id
    act(room, juror, 'JURY_VERDICT', { verdict: 'strike', round: room.round })
    expect(room.players.find((p) => p.id === hot)!.eliminated).toBe(true)
    expect(act(room, 'p1', 'RESOLVE_FORFEIT')).toEqual({})
    expect(room.status).toBe('victory')
  })
})

describe('strikes apply once per outcome', () => {
  it('blocker 6: confirming a reveal twice adds only one strike', () => {
    const room = hivemindReveal()
    act(room, 'p1', 'CONFIRM_ROUND_OUTCOME')
    act(room, 'p2', 'CONFIRM_ROUND_OUTCOME')
    expect(strikesOf(room, 'p3')).toBe(1)
    expect(act(room, 'p1', 'CONFIRM_ROUND_OUTCOME').code).toBe('PHASE_MISMATCH')
    expect(strikesOf(room, 'p3')).toBe(1)
  })

  it('blocker 6: a late jury vote after the verdict adds no extra strike', () => {
    const room = startedRoom('prompt_jury', 4)
    const hot = modeState(room, 'prompt_jury').activePlayerId
    const jurors = room.players.filter((p) => p.id !== hot).map((p) => p.id)
    act(room, jurors[0], 'JURY_VERDICT', { verdict: 'strike', round: room.round })
    act(room, jurors[1], 'JURY_VERDICT', { verdict: 'strike', round: room.round })
    expect(act(room, jurors[2], 'JURY_VERDICT', { verdict: 'strike', round: room.round }).code).toBe('PHASE_MISMATCH')
    expect(strikesOf(room, hot)).toBe(1)
  })

  it('only the host confirms a round outcome, and only at a reveal', () => {
    const early = startedRoom('hivemind')
    expect(act(early, 'p1', 'CONFIRM_ROUND_OUTCOME').code).toBe('PHASE_MISMATCH')
    expect(early.round).toBe(1)

    const room = hivemindReveal()
    expect(act(room, 'p2', 'CONFIRM_ROUND_OUTCOME').code).toBe('NOT_ALLOWED')
    expect(room.status).toBe('playing')
    expect(strikesOf(room, 'p3')).toBe(0)
  })

  it('a second Crossfire misfire during the forfeit leaves strikes at 1', () => {
    const room = startedRoom('crossfire')
    const ms = modeState(room, 'crossfire')
    // The queued pair's tile is always dealt to p2 and matches no active directive.
    const queued = ms.remainingQueue[0].tileLabel
    expect(ms.tilesByPlayer.p2).toContain(queued)
    act(room, 'p2', 'TAP_CROSSFIRE_TILE', { tileLabel: queued })
    expect(room.status).toBe('forfeit')
    act(room, 'p2', 'TAP_CROSSFIRE_TILE', { tileLabel: queued })
    expect(strikesOf(room, 'p2')).toBe(1)
  })

  it('a bomb fling or AFK skip after the explosion adds no strike', () => {
    const room = startedRoom('bomb_link')
    const ms = modeState(room, 'bomb_link')
    const holder = ms.holderId
    const other = room.players.find((p) => p.id !== holder)!.id
    evaluateRoomTimeouts(room, catalog, ms.fuseEndsAt)
    expect(room.status).toBe('forfeit')

    const later = ms.fuseEndsAt + 1
    applyRoomAction(room, holder, { type: 'FLING_BOMB', payload: { targetPlayerId: other } }, catalog, later)
    applyRoomAction(room, 'p1', { type: 'SKIP_AFK_PHASE' }, catalog, later)
    evaluateRoomTimeouts(room, catalog, later)
    expect(strikesOf(room, holder)).toBe(1)
    expect(strikesOf(room, other)).toBe(0)
  })
})

describe('eliminated players', () => {
  const eliminate = (room: AuthoritativeRoomData, id: string) => {
    room.players.find((p) => p.id === id)!.eliminated = true
  }

  it('blocker 9: an eliminated player cannot submit a Hivemind answer', () => {
    const room = startedRoom('hivemind')
    room.players[2].eliminated = true
    expect(act(room, 'p3', 'SUBMIT_HIVEMIND', { answer: 'apple' }).code).toBe('ELIMINATED')
    act(room, 'p1', 'SUBMIT_HIVEMIND', { answer: 'apple' })
    expect(modeState(room, 'hivemind').phase).toBe('input')
  })

  it('an eliminated seat cannot vote, bluff or judge, but can heckle', () => {
    const fake = startedRoom('fake_olodo')
    act(fake, 'p1', 'SKIP_AFK_PHASE')
    expect(modeState(fake, 'fake_olodo').phase).toBe('voting')
    eliminate(fake, 'p3')
    expect(act(fake, 'p3', 'CAST_VOTE', { targetPlayerId: 'p2' }).code).toBe('ELIMINATED')

    const fib = startedRoom('fib_flame')
    eliminate(fib, 'p3')
    expect(act(fib, 'p3', 'SUBMIT_BLUFF', { text: 'Kano' }).code).toBe('ELIMINATED')

    const jury = startedRoom('prompt_jury')
    const juror = jury.players.find((p) => p.id !== modeState(jury, 'prompt_jury').activePlayerId)!.id
    eliminate(jury, juror)
    expect(act(jury, juror, 'JURY_VERDICT', { verdict: 'strike', round: jury.round }).code).toBe('ELIMINATED')
    expect(jury.status).toBe('playing')

    expect(act(jury, juror, 'GHOST_HECKLE', { label: 'boo' })).toEqual({})
    expect(jury.ghostFeed[0].senderName).toMatch(/^GHOST /)
  })

  it('an eliminated host still confirms outcomes and resolves forfeits', () => {
    const room = startedRoom('hivemind', 4)
    eliminate(room, 'p1')
    act(room, 'p2', 'SUBMIT_HIVEMIND', { answer: 'apple' })
    act(room, 'p3', 'SUBMIT_HIVEMIND', { answer: 'apple' })
    act(room, 'p4', 'SUBMIT_HIVEMIND', { answer: 'banana' })
    expect(act(room, 'p1', 'CONFIRM_ROUND_OUTCOME')).toEqual({})
    expect(room.status).toBe('forfeit')
    expect(act(room, 'p1', 'RESOLVE_FORFEIT')).toEqual({})
    expect(room.status).toBe('playing')
  })

  it('a removed seat\'s answer does not count toward "everyone answered"', () => {
    const room = startedRoom('hivemind')
    act(room, 'p3', 'SUBMIT_HIVEMIND', { answer: 'apple' })
    act(room, 'p1', 'REMOVE_PLAYER', { targetPlayerId: 'p3' })
    act(room, 'p1', 'SUBMIT_HIVEMIND', { answer: 'apple' })
    expect(modeState(room, 'hivemind').phase).toBe('input')
  })
})

describe('content deck', () => {
  const words = ['JOLLOF', 'SUYA', 'PLANTAIN', 'AMALA', 'MOI MOI']
  const fivePacks = words.map((word, i) =>
    pack('fake_olodo', { id: `fo-${i}`, code: `FO-${i}`, secretWord: word, decoyOptions: [word] }),
  )
  const deckCatalog: GameCatalog = { ...catalog, partyPacks: fivePacks }

  const startWith = (cat: GameCatalog) => {
    const room = makeRoom('fake_olodo')
    expect(applyRoomAction(room, 'p1', { type: 'START_MATCH' }, cat, NOW)).toEqual({})
    return room
  }
  const nextWord = (room: AuthoritativeRoomData, cat: GameCatalog) => {
    room.round += 1
    room.modeState = dealModeRound(room, cat, NOW)
    return modeState(room, 'fake_olodo').secretWord
  }

  it('50 started rooms give at least 3 different round-1 secret words', () => {
    const firsts = new Set(
      Array.from({ length: 50 }, () => modeState(startWith(deckCatalog), 'fake_olodo').secretWord),
    )
    expect(firsts.size).toBeGreaterThanOrEqual(3)
  })

  it('one room draws all 5 packs once before any repeat, and never twice in a row', () => {
    const room = startWith(deckCatalog)
    const dealt = [modeState(room, 'fake_olodo').secretWord]
    // 40 reshuffles: without the no-repeat rule a back-to-back repeat is near certain.
    for (let i = 1; i < 200; i += 1) dealt.push(nextWord(room, deckCatalog))
    for (let start = 0; start < 200; start += 5) {
      expect(new Set(dealt.slice(start, start + 5)).size).toBe(5)
    }
    for (let i = 1; i < 200; i += 1) expect(dealt[i]).not.toBe(dealt[i - 1])
  })

  it('a deck whose packs were removed or deactivated still deals what is left', () => {
    const room = startWith(deckCatalog)
    const left: GameCatalog = {
      ...catalog,
      partyPacks: [{ ...fivePacks[3], active: false }, fivePacks[4]],
    }
    for (let i = 0; i < 6; i += 1) expect(nextWord(room, left)).toBe('MOI MOI')
  })

  it('with no published packs, the built-in rounds still say what to answer (P2.26)', () => {
    const empty: GameCatalog = { ...catalog, partyPacks: [] }
    const deal = (mode: LinkedGameMode) => {
      const room = makeRoom(mode)
      expect(applyRoomAction(room, 'p1', { type: 'START_MATCH' }, empty, NOW)).toEqual({})
      return room
    }
    expect(modeState(deal('bomb_link'), 'bomb_link').categoryHint).toBe('NAME A FOOD')
    const hive = modeState(deal('hivemind'), 'hivemind')
    expect(hive.promptText).toMatch(/fruit/i)
    expect(hive.quickSuggestions).toContain('Apple')
    // No true answer to find, so the vote is for the funniest line and the prompt asks for one.
    const fib = modeState(deal('fib_flame'), 'fib_flame')
    expect(fib.isGroupRoast).toBe(true)
    expect(fib.categoryHint).toBe('GROUP ROAST')
    expect(fib.promptText).toMatch(/^Finish the sentence/)
  })

  it('the first hot seat in a jury mode is random', () => {
    const firsts = new Set(
      Array.from({ length: 50 }, () => modeState(startedRoom('word_jury'), 'word_jury').activePlayerId),
    )
    expect(firsts.size).toBeGreaterThan(1)
  })
})

describe('persistence', () => {
  // live_rooms stores the room as JSON (P2.10), so a started room must survive a JSON round trip.
  it('a JSON round trip keeps a started room intact', () => {
    const room = startedRoom('fake_olodo')
    expect(JSON.parse(JSON.stringify(room))).toEqual(room)
    expect(room.matchStartedAt).toBe(NOW)
  })
})

describe('who may act, and when', () => {
  const codeOf = (room: AuthoritativeRoomData, id: string, type: string, payload = {}) =>
    act(room, id, type, payload).code

  it('blocker 10: a non-host cannot rewind a last stand by opening voting', () => {
    const room = startedRoom('fake_olodo')
    const ms = modeState(room, 'fake_olodo')
    ms.phase = 'last_stand'
    expect(codeOf(room, 'p2', 'OPEN_VOTING')).toBe('NOT_ALLOWED')
    expect(codeOf(room, 'p1', 'OPEN_VOTING')).toBe('PHASE_MISMATCH')
    expect(ms.phase).toBe('last_stand')
  })

  it('blocker 10: the hot-seat player cannot pass their own jury vote', () => {
    const room = startedRoom('prompt_jury')
    const hot = modeState(room, 'prompt_jury').activePlayerId
    expect(codeOf(room, hot, 'JURY_VERDICT', { verdict: 'valid', round: room.round })).toBe('NOT_ALLOWED')
    expect(room.round).toBe(1)
  })

  it('room management: host only, in the right status', () => {
    const lobby = makeRoom('hivemind')
    expect(codeOf(lobby, 'p2', 'CONFIGURE_ROOM', { activeMode: 'crossfire' })).toBe('NOT_ALLOWED')
    expect(lobby.activeMode).toBe('hivemind')
    expect(codeOf(lobby, 'p2', 'ADD_DEMO_BOT')).toBe('NOT_ALLOWED')
    expect(codeOf(lobby, 'p2', 'REMOVE_PLAYER', { targetPlayerId: 'p3' })).toBe('NOT_ALLOWED')
    expect(codeOf(lobby, 'p1', 'REMOVE_PLAYER', { targetPlayerId: 'p9' })).toBe('INVALID_TARGET')
    expect(codeOf(lobby, 'p1', 'SKIP_AFK_PHASE')).toBe('PHASE_MISMATCH')
    expect(codeOf(lobby, 'p1', 'RETURN_TO_LOBBY')).toBe('PHASE_MISMATCH')
    expect(lobby.players).toHaveLength(3)

    const room = startedRoom('hivemind')
    expect(codeOf(room, 'p1', 'CONFIGURE_ROOM', { activeMode: 'crossfire' })).toBe('PHASE_MISMATCH')
    expect(room.activeMode).toBe('hivemind')
    expect(codeOf(room, 'p1', 'ADD_DEMO_BOT')).toBe('PHASE_MISMATCH')
    expect(codeOf(room, 'p1', 'START_MATCH')).toBe('PHASE_MISMATCH')
    expect(codeOf(room, 'p2', 'TOGGLE_READY')).toBe('PHASE_MISMATCH')
    expect(codeOf(room, 'p2', 'SKIP_AFK_PHASE')).toBe('NOT_ALLOWED')
    expect(codeOf(room, 'p2', 'RETURN_TO_LOBBY')).toBe('NOT_ALLOWED')
    expect(room.players).toHaveLength(3)
    expect(room.status).toBe('playing')
  })

  it('the host can rematch or return to the lobby from victory', () => {
    const room = startedRoom('hivemind')
    room.status = 'victory'
    expect(act(room, 'p1', 'START_MATCH')).toEqual({})
    expect(room.status).toBe('playing')
    room.status = 'victory'
    expect(act(room, 'p1', 'RETURN_TO_LOBBY')).toEqual({})
    expect(room.status).toBe('lobby')
  })

  it('only the host or a struck seat rerolls or resolves a forfeit', () => {
    const room = hivemindReveal()
    expect(codeOf(room, 'p1', 'RESOLVE_FORFEIT')).toBe('PHASE_MISMATCH')
    act(room, 'p1', 'CONFIRM_ROUND_OUTCOME')
    expect(room.forfeit?.failingPlayerIds).toEqual(['p3'])
    expect(codeOf(room, 'p2', 'REROLL_FORFEIT')).toBe('NOT_ALLOWED')
    expect(codeOf(room, 'p2', 'RESOLVE_FORFEIT')).toBe('NOT_ALLOWED')
    expect(act(room, 'p3', 'REROLL_FORFEIT')).toEqual({})
    expect(act(room, 'p3', 'RESOLVE_FORFEIT')).toEqual({})
    expect(room.status).toBe('playing')
  })

  it('fake olodo: clues in speaking order, votes for another live player', () => {
    const room = startedRoom('fake_olodo')
    const ms = modeState(room, 'fake_olodo')
    const [first, second] = ms.speakerOrder
    expect(codeOf(room, second, 'SUBMIT_CLUE', { clue: 'hot' })).toBe('NOT_YOUR_TURN')
    expect(act(room, first, 'SUBMIT_CLUE', { clue: 'hot' })).toEqual({})
    expect(codeOf(room, first, 'SUBMIT_CLUE', { clue: 'again' })).toBe('NOT_YOUR_TURN')
    expect(ms.clues).toEqual({ [first]: 'hot' })
    expect(codeOf(room, first, 'CAST_VOTE', { targetPlayerId: second })).toBe('PHASE_MISMATCH')

    expect(act(room, 'p1', 'OPEN_VOTING')).toEqual({})
    expect(ms.phase).toBe('voting')
    expect(codeOf(room, 'p1', 'OPEN_VOTING')).toBe('PHASE_MISMATCH')
    expect(codeOf(room, 'p2', 'CAST_VOTE', { targetPlayerId: 'p2' })).toBe('INVALID_TARGET')
    room.players[2].eliminated = true
    expect(codeOf(room, 'p2', 'CAST_VOTE', { targetPlayerId: 'p3' })).toBe('INVALID_TARGET')
    expect(ms.votes).toEqual({})
  })

  it('bomb link: no cap call before a pass, and never on your own pass', () => {
    const room = startedRoom('bomb_link')
    const ms = modeState(room, 'bomb_link')
    const first = ms.holderId
    const target = room.players.find((p) => p.id !== first)!.id
    expect(codeOf(room, target, 'CALL_CAP')).toBe('PHASE_MISMATCH')
    expect(act(room, first, 'FLING_BOMB', { targetPlayerId: target })).toEqual({})
    expect(codeOf(room, first, 'CALL_CAP')).toBe('NOT_ALLOWED')
    expect(ms.capVoterIds).toEqual([])
  })

  it('jury: only the hot seat claims an answer', () => {
    const room = startedRoom('word_jury')
    const ms = modeState(room, 'word_jury')
    const juror = room.players.find((p) => p.id !== ms.activePlayerId)!.id
    expect(codeOf(room, juror, 'CLAIM_SPOKEN', { claim: 'Strong' })).toBe('NOT_YOUR_TURN')
    expect(ms.spokenClaim).toBe(null)
  })

  it('bots, which act through applyRoomAction too, still play within the rules', () => {
    const room = makeRoom('prompt_jury')
    room.players[1].isBot = true
    room.players[2].isBot = true
    act(room, 'p1', 'START_MATCH')
    // Bot jurors wait for a human hot seat to claim an answer first.
    if (modeState(room, 'prompt_jury').activePlayerId === 'p1') act(room, 'p1', 'CLAIM_SPOKEN')
    for (let i = 0; i < 3 && room.round === 1; i += 1) stepAiBots(room, catalog, NOW)
    expect(room.round).toBe(2)
  })

  it('unknown or inherited action types are rejected', () => {
    const room = makeRoom('hivemind')
    for (const type of ['DANCE', 'constructor', '__proto__', 'toString']) {
      expect(codeOf(room, 'p1', type)).toBe('INVALID_REQUEST')
    }
  })
})

describe('P1.16 bots play fair', () => {
  it('a demo bot seat gets no token hash', () => {
    const room = makeRoom('hivemind', 2)
    const before = { ...room.playerSecrets }
    expect(act(room, 'p1', 'ADD_DEMO_BOT')).toEqual({})
    expect(room.players).toHaveLength(3)
    expect(room.players[2].isBot).toBe(true)
    expect(room.playerSecrets).toEqual(before)
  })

  it('fake_olodo bots vote at chance, not at the impostor, over 300 rounds', () => {
    let innocentBotVotes = 0
    let onImpostor = 0
    for (let i = 0; i < 300; i += 1) {
      const room = makeRoom('fake_olodo', 4)
      room.players.slice(1).forEach((p) => (p.isBot = true))
      act(room, 'p1', 'START_MATCH')
      const ms = modeState(room, 'fake_olodo')
      ms.phase = 'voting'
      ms.votes.p1 = 'p2'
      stepAiBots(room, catalog, NOW)
      for (const bot of room.players.slice(1)) {
        if (bot.id === ms.impostorId) continue
        innocentBotVotes += 1
        if (ms.votes[bot.id] === ms.impostorId) onImpostor += 1
      }
    }
    // An innocent bot picks one of the 3 other seats, so chance is 1/3.
    expect(Math.abs(onImpostor / innocentBotVotes - 1 / 3)).toBeLessThan(0.1)
  })

  it('fake_olodo bots wait for their turn to give a clue', () => {
    const room = makeRoom('fake_olodo', 3)
    room.players[1].isBot = true
    room.players[2].isBot = true
    act(room, 'p1', 'START_MATCH')
    const ms = modeState(room, 'fake_olodo')
    ms.speakerOrder = ['p1', 'p2', 'p3']
    ms.speakerIndex = 0
    act(room, 'p1', 'SUBMIT_CLUE', { clue: 'tasty' })
    stepAiBots(room, catalog, NOW)
    expect(Object.keys(ms.clues).sort()).toEqual(['p1', 'p2', 'p3'])
    expect(ms.phase).toBe('voting')
  })

  it('fake_olodo bots do not speak before it is their turn, nor when eliminated', () => {
    const room = makeRoom('fake_olodo', 3)
    room.players[1].isBot = true
    room.players[2].isBot = true
    act(room, 'p1', 'START_MATCH')
    const ms = modeState(room, 'fake_olodo')
    ms.speakerOrder = ['p1', 'p2', 'p3']
    ms.speakerIndex = 0
    stepAiBots(room, catalog, NOW)
    expect(ms.clues).toEqual({})
    room.players[1].eliminated = true
    ms.speakerOrder = ['p2', 'p3', 'p1']
    stepAiBots(room, catalog, NOW)
    expect(ms.clues.p2).toBeUndefined()
  })
})

describe('P1.22 / P1.24 stuck rooms and late votes', () => {
  it('P1.22: every failing seat gone, the timer deals one new round and bumps version once', () => {
    const room = startedRoom('prompt_jury', 4)
    const ms = modeState(room, 'prompt_jury')
    ms.activePlayerId = 'p2'
    // REMOVE_PLAYER now moves the hot seat (P1.23), so make the seat vanish directly.
    room.players = room.players.filter((p) => p.id !== 'p2')
    expect(room.players.some((p) => p.id === ms.activePlayerId)).toBe(false)
    const roundBefore = room.round
    const versionBefore = room.version
    expect(evaluateRoomTimeouts(room, catalog, ms.phaseEndsAt + 1)).toBe(true)
    expect(room.round).toBe(roundBefore + 1)
    expect(room.version).toBe(versionBefore + 1)
    expect(room.status).toBe('playing')
    expect(room.modeState).not.toBe(ms)
    expect(room.players.every((p) => p.strikes === 0)).toBe(true)
  })

  it('P1.24: a late jury vote from the old round is rejected and leaves the new round alone', () => {
    const room = startedRoom('prompt_jury', 4)
    const hot = modeState(room, 'prompt_jury').activePlayerId
    const jurors = room.players.filter((p) => p.id !== hot).map((p) => p.id)
    const oldRound = room.round
    act(room, jurors[0], 'JURY_VERDICT', { verdict: 'valid', round: oldRound })
    act(room, jurors[1], 'JURY_VERDICT', { verdict: 'valid', round: oldRound })
    expect(room.round).toBe(oldRound + 1)
    const fresh = modeState(room, 'prompt_jury')
    const version = room.version
    expect(act(room, jurors[2], 'JURY_VERDICT', { verdict: 'strike', round: oldRound }).code).toBe('PHASE_MISMATCH')
    expect(act(room, jurors[2], 'JURY_VERDICT', { verdict: 'strike' }).code).toBe('PHASE_MISMATCH')
    expect(room.version).toBe(version)
    expect(fresh.strikeVoterIds).toEqual([])
    expect(fresh.validVoterIds).toEqual([])
  })
})

describe('removing a key seat mid-round (P1.23)', () => {
  /** Host p1 removes `id`; the room must stay playable and bump the version exactly once. */
  const remove = (room: AuthoritativeRoomData, id: string) => {
    const before = room.version
    expect(act(room, 'p1', 'REMOVE_PLAYER', { targetPlayerId: id })).toEqual({})
    expect(room.version).toBe(before + 1)
    expect(room.players.some((p) => p.id === id)).toBe(false)
    expect(room.players.every((p) => p.strikes === 0)).toBe(true)
  }

  it('fake_olodo: removing the impostor redeals with no strike', () => {
    const room = startedRoom('fake_olodo', 4)
    modeState(room, 'fake_olodo').impostorId = 'p4'
    remove(room, 'p4')
    expect(room.status).toBe('playing')
    expect(room.round).toBe(2)
    const next = modeState(room, 'fake_olodo')
    expect(next.phase).toBe('clue_circle')
    expect(next.speakerOrder).toHaveLength(3)
  })

  it('fake_olodo: removing the current speaker hands the turn to the next seat', () => {
    const room = startedRoom('fake_olodo', 4)
    const ms = modeState(room, 'fake_olodo')
    ms.impostorId = 'p1'
    ms.speakerOrder = ['p1', 'p2', 'p3', 'p4']
    ms.speakerIndex = 1
    remove(room, 'p2')
    expect(ms.speakerOrder).toEqual(['p1', 'p3', 'p4'])
    expect(ms.speakerOrder[ms.speakerIndex]).toBe('p3')
    expect(act(room, 'p3', 'SUBMIT_CLUE', { clue: 'tasty' })).toEqual({})
  })

  it('bomb_link: removing the holder passes the bomb to a survivor with fuse left', () => {
    const room = startedRoom('bomb_link')
    const ms = modeState(room, 'bomb_link')
    ms.holderId = 'p2'
    remove(room, 'p2')
    expect(['p1', 'p3']).toContain(ms.holderId)
    expect(ms.fuseEndsAt).toBeGreaterThanOrEqual(NOW + 3500)
    const other = room.players.find((p) => p.id !== ms.holderId)!.id
    expect(act(room, ms.holderId, 'FLING_BOMB', { targetPlayerId: other, spokenWord: 'Zebra' })).toEqual({})
  })

  it('hivemind: removing the last unanswered seat reveals the round', () => {
    const room = startedRoom('hivemind')
    act(room, 'p1', 'SUBMIT_HIVEMIND', { answer: 'apple' })
    act(room, 'p2', 'SUBMIT_HIVEMIND', { answer: 'apple' })
    remove(room, 'p3')
    const ms = modeState(room, 'hivemind')
    expect(ms.phase).toBe('reveal')
    expect(ms.loneOlodoIds).toEqual([])
    expect(act(room, 'p1', 'CONFIRM_ROUND_OUTCOME')).toEqual({})
    expect(room.round).toBe(2)
    expect(room.status).toBe('playing')
  })

  it('fib_flame: removing a bluff author drops their card and the vote can finish', () => {
    const room = startedRoom('fib_flame')
    act(room, 'p1', 'SUBMIT_BLUFF', { text: 'Kano' })
    act(room, 'p2', 'SUBMIT_BLUFF', { text: 'Abuja' })
    act(room, 'p3', 'SUBMIT_BLUFF', { text: 'Enugu' })
    const ms = modeState(room, 'fib_flame')
    expect(ms.phase).toBe('vote_card')
    act(room, 'p1', 'VOTE_BLUFF', { optionId: ms.options.find((o) => o.authorId === 'p3')!.optionId })
    remove(room, 'p3')
    expect(ms.options.some((o) => o.authorId === 'p3')).toBe(false)
    expect(ms.votes.p1).toBeUndefined()
    act(room, 'p1', 'VOTE_BLUFF', { optionId: ms.options.find((o) => o.authorId === 'p2')!.optionId })
    act(room, 'p2', 'VOTE_BLUFF', { optionId: ms.options.find((o) => o.authorId === 'p1')!.optionId })
    expect(ms.phase).toBe('reveal')
  })

  it('crossfire: removing a console redeals the board with no strike', () => {
    const room = startedRoom('crossfire')
    remove(room, 'p3')
    expect(room.status).toBe('playing')
    expect(room.round).toBe(2)
    const ms = modeState(room, 'crossfire')
    expect(ms.phase).toBe('active')
    expect(Object.keys(ms.tilesByPlayer)).not.toContain('p3')
  })

  it.each(['word_jury', 'prompt_jury'] as const)('%s: removing the hot seat moves it to a survivor', (mode) => {
    const room = startedRoom(mode)
    const ms = modeState(room, mode)
    ms.activePlayerId = 'p2'
    remove(room, 'p2')
    expect(ms.activePlayerId).toBe('p3')
    expect(ms.phaseEndsAt).toBeGreaterThanOrEqual(NOW + 8000)
    expect(act(room, 'p1', 'JURY_VERDICT', { verdict: 'valid', round: room.round })).toEqual({})
    expect(room.round).toBe(2)
    expect(room.players.find((p) => p.id === 'p3')!.score).toBe(75)
  })

  it('fewer than 2 seats left ends the match as a victory', () => {
    const room = startedRoom('bomb_link', 2)
    remove(room, 'p2')
    expect(room.status).toBe('victory')
  })
})
