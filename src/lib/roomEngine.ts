import crypto from 'node:crypto'
import { clampStrikeThreshold } from './gameLimits'
import type {
  CatalogPartyPack,
  CatalogPrompt,
  CatalogStem,
  CatalogMechanics,
  ForfeitPayload,
  GameCatalog,
  GhostFeedItem,
  LinkedGameMode,
  ProjectedModeState,
  ProjectedRoomState,
  RoomPlayer,
} from '@/types/olodo'

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const AVATAR_COLORS: RoomPlayer['color'][] = [
  'amber',
  'teal',
  'coral',
  'lemon',
  'violet',
  'blue',
]

const BLOCKED_TERMS = ['idiot', 'stupid', 'hate', 'kill', 'slur']

export function sanitizeSafeText(raw: string, maxLen = 48): string {
  let cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, maxLen)
  for (const word of BLOCKED_TERMS) {
    const regex = new RegExp(`\\b${word}\\b`, 'gi')
    cleaned = cleaned.replace(regex, 'olodo')
  }
  return cleaned
}

export function generateRoomCode(): string {
  let code = ''
  for (let i = 0; i < 4; i += 1) {
    code += ROOM_ALPHABET[crypto.randomInt(0, ROOM_ALPHABET.length)]
  }
  return code
}

export function createPlayerId(): string {
  return `p_${crypto.randomBytes(5).toString('hex')}`
}

export interface ServerFakeOlodoState {
  kind: 'fake_olodo'
  phase: 'clue_circle' | 'voting' | 'last_stand' | 'reveal'
  packCode: string
  categoryHint: string
  promptText: string
  secretWord: string
  impostorId: string
  speakerOrder: string[]
  speakerIndex: number
  clues: Record<string, string>
  votes: Record<string, string>
  accusedPlayerId: string | null
  decoyOptions: string[]
  lastStandGuess: string | null
  outcomeSummary: string | null
  pendingStrikeIds: string[]
  phaseEndsAt: number
}

export interface ServerBombLinkState {
  kind: 'bomb_link'
  categoryHint: string
  promptText: string
  holderId: string
  previousHolderId: string | null
  lastSpokenWord: string | null
  usedWords: string[]
  passCount: number
  capVoterIds: string[]
  startedAt: number
  fuseEndsAt: number
  botPassAt?: number | null
  explodedOnId: string | null
  bouncedMessage: string | null
}

export interface ServerHivemindState {
  kind: 'hivemind'
  phase: 'input' | 'reveal'
  categoryHint: string
  promptText: string
  quickSuggestions: string[]
  submissions: Record<string, string>
  clusters: Array<{
    normalized: string
    label: string
    playerIds: string[]
    isSafeMajority: boolean
  }>
  loneOlodoIds: string[]
  phaseEndsAt: number
}

export interface ServerFibFlameState {
  kind: 'fib_flame'
  phase: 'write_bluff' | 'vote_card' | 'reveal'
  isGroupRoast: boolean
  categoryHint: string
  promptText: string
  truthAnswer: string | null
  bluffs: Record<string, string>
  options: Array<{
    optionId: string
    text: string
    authorId: string | null
    isTruth: boolean
  }>
  votes: Record<string, string>
  failingIds: string[]
  phaseEndsAt: number
}

export interface ServerCrossfireState {
  kind: 'crossfire'
  phase: 'active' | 'cleared'
  categoryHint: string
  promptText: string
  directivesByPlayer: Record<string, { directive: string; tileLabel: string } | null>
  tilesByPlayer: Record<string, string[]>
  remainingQueue: Array<{ directive: string; tileLabel: string }>
  clearedCount: number
  totalDirectives: number
  lastEvent: string | null
  lastBotTapAt?: number
  phaseEndsAt: number
}

export interface ServerJuryModeState {
  kind: 'word_jury' | 'prompt_jury'
  activePlayerId: string
  stemOrCategory: string
  challengeTitle: string
  helperText: string
  spokenClaim: string | null
  validVoterIds: string[]
  strikeVoterIds: string[]
  hypeFeed: Array<{ playerName: string; label: string }>
  itemCursor: number
  phaseEndsAt: number
}

export type ServerModeState =
  | ServerFakeOlodoState
  | ServerBombLinkState
  | ServerHivemindState
  | ServerFibFlameState
  | ServerCrossfireState
  | ServerJuryModeState
  | { kind: 'idle' }

/** Per-match content order (D-017): shuffled content ids, the next draw, and the hot-seat offset. */
export interface RoomDeck {
  ids: string[]
  cursor: number
  seatOffset: number
}

export interface AuthoritativeRoomData {
  roomCode: string
  status: 'lobby' | 'playing' | 'forfeit' | 'victory'
  activeMode: LinkedGameMode
  hostPlayerId: string
  strikeThreshold: number
  round: number
  version: number
  players: RoomPlayer[]
  playerSecrets: Record<string, string>
  forfeit: ForfeitPayload | null
  ghostFeed: GhostFeedItem[]
  modeState: ServerModeState
  deck?: RoomDeck
  /** Last host, join or accepted action (not presence or timers); idle expiry counts from it. */
  lastActionAt?: number
  /** Per seat, the clientActionIds of its last 32 accepted actions, for replaying retries. */
  recentActions?: Record<string, string[]>
}

function survivingPlayers(players: RoomPlayer[]): RoomPlayer[] {
  const alive = players.filter((p) => !p.eliminated)
  return alive.length > 0 ? alive : players
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1)
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return copy
}

function matchDeck(room: AuthoritativeRoomData): RoomDeck {
  room.deck ??= {
    ids: [],
    cursor: 0,
    seatOffset: crypto.randomInt(0, Math.max(1, room.players.length)),
  }
  return room.deck
}

/** Draws the next item of `pool` from the room's deck, reshuffling when the deck runs out. */
function drawFromDeck<T extends { id: string }>(room: AuthoritativeRoomData, pool: T[]): T | undefined {
  if (pool.length === 0) return undefined
  const deck = matchDeck(room)
  const lastDealt = deck.ids[deck.cursor - 1]
  for (;;) {
    while (deck.cursor < deck.ids.length) {
      // Content removed or deactivated since the shuffle is skipped.
      const item = pool.find((p) => p.id === deck.ids[deck.cursor])
      deck.cursor += 1
      if (item) return item
    }
    deck.ids = shuffle(pool.map((p) => p.id))
    deck.cursor = 0
    if (deck.ids.length > 1 && deck.ids[0] === lastDealt) deck.ids.push(deck.ids.shift()!)
  }
}

function normalizeAnswer(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/s$/, '')
}

function pushGhostEvent(room: AuthoritativeRoomData, senderName: string, label: string, now: number) {
  const item: GhostFeedItem = {
    id: `gh_${now}_${crypto.randomInt(100, 999)}`,
    senderName,
    label,
    at: now,
  }
  room.ghostFeed = [item, ...(room.ghostFeed ?? [])].slice(0, 6)
}

export function dealModeRound(
  room: AuthoritativeRoomData,
  catalog: GameCatalog,
  now = Date.now(),
): ServerModeState {
  const alive = survivingPlayers(room.players)
  const mode = room.activeMode
  const mechanics = catalog.mechanics

  if (mode === 'fake_olodo') {
    const packs = catalog.partyPacks.filter((p) => p.gameMode === 'fake_olodo' && p.active)
    const pack: CatalogPartyPack =
      drawFromDeck(room, packs) ?? {
        id: 'fallback-fo',
        code: 'FO-001',
        slug: 'fo-001',
        title: 'Party Feast',
        gameMode: 'fake_olodo',
        categoryHint: 'STREET FOOD',
        promptText: 'Say a 1-sentence clue without giving away the secret word.',
        secretWord: 'SMOKEY JOLLOF RICE',
        truthAnswer: null,
        decoyOptions: ['SMOKEY JOLLOF RICE', 'FRIED PLANTAIN', 'SUYA PLATTER', 'POUNDED YAM'],
        crossfirePairs: [],
        timerSeconds: 45,
        difficulty: 'Easy',
        active: true,
      }

    const impostor = alive[crypto.randomInt(0, alive.length)] ?? alive[0]
    const speakerOrder = shuffle(alive.map((p) => p.id))
    const secret = pack.secretWord || 'SMOKEY JOLLOF RICE'
    const decoys = Array.from(new Set([secret, ...pack.decoyOptions])).slice(0, 4)

    return {
      kind: 'fake_olodo',
      phase: 'clue_circle',
      packCode: pack.code,
      categoryHint: pack.categoryHint,
      promptText: pack.promptText,
      secretWord: secret,
      impostorId: impostor.id,
      speakerOrder,
      speakerIndex: 0,
      clues: {},
      votes: {},
      accusedPlayerId: null,
      decoyOptions: shuffle(decoys),
      lastStandGuess: null,
      outcomeSummary: null,
      pendingStrikeIds: [],
      phaseEndsAt: now + pack.timerSeconds * 1000,
    }
  }

  if (mode === 'bomb_link') {
    const packs = catalog.partyPacks.filter((p) => p.gameMode === 'bomb_link' && p.active)
    const pack = drawFromDeck(room, packs)
    const holder = alive[crypto.randomInt(0, alive.length)] ?? alive[0]
    const minMs = Math.max(12, mechanics.bombMinFuseSeconds) * 1000
    const maxMs = Math.max(minMs + 5000, mechanics.bombMaxFuseSeconds * 1000)
    const fuseDuration = crypto.randomInt(minMs, maxMs + 1)

    return {
      kind: 'bomb_link',
      categoryHint: pack?.categoryHint ?? 'RAPID RELAY',
      promptText:
        pack?.promptText ??
        'Shout a valid answer out loud, then tap ANY player to fling the ticking bomb!',
      holderId: holder.id,
      previousHolderId: null,
      lastSpokenWord: null,
      usedWords: [],
      passCount: 0,
      capVoterIds: [],
      startedAt: now,
      fuseEndsAt: now + fuseDuration,
      botPassAt: holder.isBot ? now + 2200 : null,
      explodedOnId: null,
      bouncedMessage: null,
    }
  }

  if (mode === 'hivemind') {
    const packs = catalog.partyPacks.filter((p) => p.gameMode === 'hivemind' && p.active)
    const pack = drawFromDeck(room, packs)
    const seconds = Math.max(6, pack?.timerSeconds ?? mechanics.hivemindSeconds)

    return {
      kind: 'hivemind',
      phase: 'input',
      categoryHint: pack?.categoryHint ?? 'SYNC OR SINK',
      promptText:
        pack?.promptText ??
        'Lock in the exact same answer as the majority before the clock hits zero!',
      quickSuggestions: pack?.decoyOptions ?? ['Watermelon', 'Apple', 'Orange'],
      submissions: {},
      clusters: [],
      loneOlodoIds: [],
      phaseEndsAt: now + (seconds + 4) * 1000,
    }
  }

  if (mode === 'fib_flame') {
    const packs = catalog.partyPacks.filter((p) => p.gameMode === 'fib_flame' && p.active)
    const pack = drawFromDeck(room, packs)
    const isGroupRoast = pack?.truthAnswer === 'GROUP_ROAST' || !pack?.truthAnswer

    return {
      kind: 'fib_flame',
      phase: 'write_bluff',
      isGroupRoast,
      categoryHint: pack?.categoryHint ?? 'BLUFF & VOTE',
      promptText:
        pack?.promptText ??
        'Write a convincing fake answer to trap your friends!',
      truthAnswer: isGroupRoast ? null : (pack?.truthAnswer ?? null),
      bluffs: {},
      options: [],
      votes: {},
      failingIds: [],
      phaseEndsAt: now + Math.max(15, mechanics.bluffInputSeconds) * 1000,
    }
  }

  if (mode === 'crossfire') {
    const packs = catalog.partyPacks.filter((p) => p.gameMode === 'crossfire' && p.active)
    const pack = drawFromDeck(room, packs)
    const rawPairs =
      pack && pack.crossfirePairs.length >= 4
        ? pack.crossfirePairs
        : [
            { directive: 'TAP RESULT OF 8 × 7', tileLabel: '56' },
            { directive: 'TAP CAPITAL OF GHANA', tileLabel: 'ACCRA' },
            { directive: 'TAP PLANET WITH RINGS', tileLabel: 'SATURN' },
            { directive: 'TAP BINARY FOR TWO', tileLabel: '10' },
            { directive: 'TAP SYMBOL FOR GOLD', tileLabel: 'AU' },
            { directive: 'TAP OPPOSITE OF ANCIENT', tileLabel: 'MODERN' },
          ]

    const pairs = shuffle(rawPairs)
    const directivesByPlayer: Record<string, { directive: string; tileLabel: string } | null> = {}
    const tilesByPlayer: Record<string, string[]> = {}
    for (const p of alive) {
      tilesByPlayer[p.id] = []
    }

    const activePairs = pairs.slice(0, Math.min(pairs.length, Math.max(alive.length, 4)))
    // Assign initial directives & route matching tiles to a DIFFERENT player whenever >= 2 players
    alive.forEach((player, idx) => {
      const pair = activePairs[idx % activePairs.length]
      directivesByPlayer[player.id] = pair
    })

    activePairs.forEach((pair, idx) => {
      const recipientIndex = alive.length > 1 ? (idx + 1) % alive.length : 0
      const recipientId = alive[recipientIndex].id
      tilesByPlayer[recipientId].push(pair.tileLabel)
    })

    // Pad each console to 4 arcade buttons using other labels
    const allLabels = pairs.map((p) => p.tileLabel)
    for (const p of alive) {
      const existing = new Set(tilesByPlayer[p.id])
      for (const candidate of shuffle(allLabels)) {
        if (existing.size >= 4) break
        // Keep player's own directive off their own console when possible
        const ownLabel = directivesByPlayer[p.id]?.tileLabel
        if (alive.length > 1 && candidate === ownLabel) continue
        existing.add(candidate)
      }
      tilesByPlayer[p.id] = shuffle(Array.from(existing))
    }

    const assignedInitial = new Set(
      Object.values(directivesByPlayer)
        .filter(Boolean)
        .map((item) => item!.tileLabel),
    )
    const remainingQueue = activePairs.filter((p) => !assignedInitial.has(p.tileLabel))

    return {
      kind: 'crossfire',
      phase: 'active',
      categoryHint: pack?.categoryHint ?? 'SPLIT CONSOLE CO-OP',
      promptText:
        pack?.promptText ??
        'Shout your top directive — another player holds your matching button!',
      directivesByPlayer,
      tilesByPlayer,
      remainingQueue,
      clearedCount: 0,
      totalDirectives: alive.length + remainingQueue.length,
      lastEvent: 'CONSOLES LINKED — CALL YOUR DIRECTIVES!',
      lastBotTapAt: now,
      phaseEndsAt: now + Math.max(18, (pack?.timerSeconds ?? 20)) * 1000,
    }
  }

  if (mode === 'word_jury') {
    const stems: CatalogStem[] = catalog.stems.filter((s) => s.active)
    const cursor = room.round - 1
    const stem = drawFromDeck(room, stems)
    const activePlayer = alive[(cursor + matchDeck(room).seatOffset) % alive.length] ?? alive[0]
    const letters = stem ? `${stem.letters}-` : 'STR-'

    return {
      kind: 'word_jury',
      activePlayerId: activePlayer.id,
      stemOrCategory: `TIER ${letters.length > 3 ? '3' : '2'} STEM`,
      challengeTitle: letters,
      helperText: 'Active player shouts a valid word! Linked phones judge VALID or OLODO!',
      spokenClaim: null,
      validVoterIds: [],
      strikeVoterIds: [],
      hypeFeed: [],
      itemCursor: cursor,
      phaseEndsAt: now + Math.max(6, (stem?.timerSeconds ?? 5) + 3) * 1000,
    }
  }

  // prompt_jury
  const prompts: CatalogPrompt[] = catalog.prompts.filter((p) => p.active)
  const cursor = room.round - 1
  const card = drawFromDeck(room, prompts)
  const activePlayer = alive[(cursor + matchDeck(room).seatOffset) % alive.length] ?? alive[0]

  return {
    kind: 'prompt_jury',
    activePlayerId: activePlayer.id,
    stemOrCategory: card?.category ?? 'Quick Fire',
    challengeTitle: card?.prompt ?? 'Name three animals that live in water.',
    helperText: card?.helper ?? 'Everyone else judges on their linked Jury Remote!',
    spokenClaim: null,
    validVoterIds: [],
    strikeVoterIds: [],
    hypeFeed: [],
    itemCursor: cursor,
    phaseEndsAt: now + Math.max(8, mechanics.quickFireSeconds + 5) * 1000,
  }
}

export function triggerStrikeForfeit(
  room: AuthoritativeRoomData,
  failingIds: string[],
  challenge: string,
  mechanics: CatalogMechanics,
) {
  // One strike per outcome: a repeat trigger during the forfeit (or after the match) is a no-op.
  if (room.status !== 'playing') return
  const validIds = failingIds.filter((id) => room.players.some((p) => p.id === id))
  if (validIds.length === 0) {
    room.round += 1
    return
  }

  let nextElimOrder =
    Math.max(
      0,
      ...room.players.map((p) => (typeof p.eliminatedOrder === 'number' ? p.eliminatedOrder : 0)),
    ) + 1

  room.players = room.players.map((player) => {
    if (!validIds.includes(player.id)) return player
    const strikes = Math.min(room.strikeThreshold, player.strikes + 1)
    const newlyElim = strikes >= room.strikeThreshold && !player.eliminated
    return {
      ...player,
      strikes,
      eliminated: player.eliminated || newlyElim,
      eliminatedOrder: newlyElim ? nextElimOrder++ : player.eliminatedOrder,
    }
  })

  const failingNames = room.players
    .filter((p) => validIds.includes(p.id))
    .map((p) => p.name)

  const pool = mechanics.safeForfeits
  const forfeitPrompt =
    pool[crypto.randomInt(0, Math.max(1, pool.length))] ??
    'Do your most dramatic soap-opera gasp for 5 seconds.'

  room.status = 'forfeit'
  room.forfeit = {
    failingPlayerIds: validIds,
    failingNames,
    challenge,
    forfeitPrompt,
    rerollIndex: 0,
  }
}

function buildHivemindReveal(state: ServerHivemindState, alive: RoomPlayer[]) {
  const bucketMap = new Map<string, { label: string; playerIds: string[] }>()
  const missingIds: string[] = []

  for (const player of alive) {
    const raw = (state.submissions[player.id] ?? '').trim()
    if (!raw) {
      missingIds.push(player.id)
      continue
    }
    const key = normalizeAnswer(raw) || raw.toLowerCase()
    const existing = bucketMap.get(key)
    if (existing) {
      existing.playerIds.push(player.id)
    } else {
      bucketMap.set(key, { label: raw.toUpperCase(), playerIds: [player.id] })
    }
  }

  const buckets = Array.from(bucketMap.entries())
    .map(([normalized, value]) => ({
      normalized,
      label: value.label,
      playerIds: value.playerIds,
    }))
    .sort((a, b) => b.playerIds.length - a.playerIds.length)

  const maxClusterSize = buckets[0]?.playerIds.length ?? 0
  const allMatched =
    missingIds.length === 0 && buckets.length === 1 && maxClusterSize === alive.length

  const clusters = buckets.map((b) => ({
    ...b,
    isSafeMajority: allMatched || (b.playerIds.length > 1 && b.playerIds.length === maxClusterSize),
  }))

  let loneOlodoIds = [...missingIds]
  if (!allMatched) {
    if (maxClusterSize <= 1) {
      // Nobody matched anyone! Everyone hesitated/diverged — pick last submitter or all if 2 players
      loneOlodoIds = Array.from(new Set([...missingIds, ...alive.map((p) => p.id)]))
    } else {
      for (const c of clusters) {
        if (!c.isSafeMajority) {
          loneOlodoIds.push(...c.playerIds)
        }
      }
    }
  }

  state.phase = 'reveal'
  state.clusters = clusters
  state.loneOlodoIds = Array.from(new Set(loneOlodoIds))
}

function buildFibVoteCards(state: ServerFibFlameState, alive: RoomPlayer[], now: number) {
  // Shuffled so a filler line does not hint at its author's seat order.
  const fallbackPool = shuffle(['A suspicious pigeon', 'Pure vibes & panic', 'Three raccoons in a coat', 'Nobody knows'])
  // Opaque ids: phones see them before reveal, so they must not encode the truth or the author.
  const randomOptionId = () => `opt_${crypto.randomBytes(8).toString('hex')}`
  const cards: ServerFibFlameState['options'] = []

  alive.forEach((player, idx) => {
    const text =
      (state.bluffs[player.id] ?? '').trim() || fallbackPool[idx % fallbackPool.length]
    cards.push({
      optionId: randomOptionId(),
      text,
      authorId: player.id,
      isTruth: false,
    })
  })

  if (!state.isGroupRoast && state.truthAnswer) {
    cards.push({
      optionId: randomOptionId(),
      text: state.truthAnswer,
      authorId: null,
      isTruth: true,
    })
  }

  state.options = shuffle(cards)
  state.phase = 'vote_card'
  state.phaseEndsAt = now + 16000
}

function finalizeFibReveal(room: AuthoritativeRoomData, state: ServerFibFlameState) {
  const alive = survivingPlayers(room.players)
  const roundPoints: Record<string, number> = {}
  for (const p of alive) roundPoints[p.id] = 0

  for (const [voterId, optionId] of Object.entries(state.votes)) {
    const chosen = state.options.find((o) => o.optionId === optionId)
    if (!chosen) continue
    if (chosen.isTruth) {
      roundPoints[voterId] = (roundPoints[voterId] ?? 0) + 150
    } else if (chosen.authorId && chosen.authorId !== voterId) {
      roundPoints[chosen.authorId] = (roundPoints[chosen.authorId] ?? 0) + 100
    }
  }

  room.players = room.players.map((p) => ({
    ...p,
    score: p.score + (roundPoints[p.id] ?? 0),
  }))

  const minScore = Math.min(...alive.map((p) => roundPoints[p.id] ?? 0))
  const maxScore = Math.max(...alive.map((p) => roundPoints[p.id] ?? 0))
  state.failingIds =
    minScore === maxScore && maxScore > 0
      ? []
      : alive.filter((p) => (roundPoints[p.id] ?? 0) === minScore).map((p) => p.id)
  state.phase = 'reveal'
}

function resolveFakeOlodoVotes(room: AuthoritativeRoomData, state: ServerFakeOlodoState, now: number) {
  const alive = survivingPlayers(room.players)
  const tally: Record<string, number> = {}
  for (const targetId of Object.values(state.votes)) {
    tally[targetId] = (tally[targetId] ?? 0) + 1
  }
  const sorted = Object.entries(tally).sort((a, b) => b[1] - a[1])
  const topAccusedId = sorted[0]?.[0] ?? alive[0]?.id ?? null
  state.accusedPlayerId = topAccusedId

  if (topAccusedId === state.impostorId) {
    state.phase = 'last_stand'
    state.phaseEndsAt = now + 12000
  } else {
    // Group framed an innocent player! Fake Olodo wins the round!
    const wrongVoters = Object.entries(state.votes)
      .filter(([, target]) => target === topAccusedId)
      .map(([voterId]) => voterId)
    state.phase = 'reveal'
    state.pendingStrikeIds =
      wrongVoters.length > 0
        ? wrongVoters
        : alive.filter((p) => p.id !== state.impostorId).map((p) => p.id)
    const impName = room.players.find((p) => p.id === state.impostorId)?.name ?? 'Impostor'
    state.outcomeSummary = `${impName.toUpperCase()} FOOLED THE CIRCLE! Innocent player framed!`
    room.players = room.players.map((p) =>
      p.id === state.impostorId ? { ...p, score: p.score + 200 } : p,
    )
  }
}

const BOT_CLUE_BANK = [
  'Everyone knows the vibe immediately',
  'Guaranteed to start an argument',
  'Top-tier weekend classic',
  'You spot it right away',
  'Happens every single Friday',
  'Dead giveaway if I say more',
]

const BOT_BOMB_WORDS = [
  'Streetlight',
  'Stronghold',
  'Strawberry',
  'Strategy',
  'Cold Water',
  'Plantain',
  'Traffic Jam',
  'Lagos',
  'Nairobi',
  'Tokyo',
  'Accra',
  'Leftovers',
]

const BOT_BLUFF_BANK = [
  'A retired circus penguin named Captain',
  'Exactly 3 minutes and a prayer',
  'Arguing over the playlist for 2 hours',
  'Antique boot-polishing wax',
  'Two goats in a reflective vest',
]

/**
 * Autonomous AI bot controller so rooms with `+ ADD AI/SEAT` play briskly across every mode.
 */
export function stepAiBots(
  room: AuthoritativeRoomData,
  catalog: GameCatalog,
  now = Date.now(),
): boolean {
  if (room.status !== 'playing') return false
  const alive = survivingPlayers(room.players)
  const aliveBots = alive.filter((p) => p.isBot)
  if (aliveBots.length === 0) return false

  let mutated = false
  for (const bot of aliveBots) {
    bot.lastSeenAt = now
  }

  const ms = room.modeState

  if (ms.kind === 'fake_olodo') {
    if (ms.phase === 'clue_circle') {
      for (const bot of aliveBots) {
        const currentSpeakerId = ms.speakerOrder[ms.speakerIndex]
        const humanHasSpoken = Object.keys(ms.clues).some(
          (id) => !room.players.find((p) => p.id === id)?.isBot,
        )
        if (!ms.clues[bot.id] && (currentSpeakerId === bot.id || humanHasSpoken)) {
          ms.clues[bot.id] = BOT_CLUE_BANK[crypto.randomInt(0, BOT_CLUE_BANK.length)]
          if (ms.speakerOrder[ms.speakerIndex] === bot.id) {
            ms.speakerIndex += 1
          }
          mutated = true
        }
      }
      if (
        mutated &&
        (ms.speakerIndex >= ms.speakerOrder.length || Object.keys(ms.clues).length >= alive.length)
      ) {
        ms.phase = 'voting'
        ms.phaseEndsAt = now + 16000
      }
    } else if (ms.phase === 'voting') {
      const humansAlive = alive.filter((p) => !p.isBot)
      const allHumansVoted = humansAlive.every((h) => Boolean(ms.votes[h.id]))
      if (allHumansVoted) {
        for (const bot of aliveBots) {
          if (!ms.votes[bot.id]) {
            const candidates = alive.filter((p) => p.id !== bot.id)
            if (candidates.length > 0) {
              const pickImpostor =
                bot.id !== ms.impostorId &&
                crypto.randomInt(0, 100) < 65 &&
                candidates.some((c) => c.id === ms.impostorId)
              const chosen = pickImpostor
                ? ms.impostorId
                : candidates[crypto.randomInt(0, candidates.length)].id
              ms.votes[bot.id] = chosen
              mutated = true
            }
          }
        }
        if (Object.keys(ms.votes).length >= alive.length) {
          resolveFakeOlodoVotes(room, ms, now)
          mutated = true
        }
      }
    } else if (ms.phase === 'last_stand') {
      const impBot = aliveBots.find((b) => b.id === ms.impostorId)
      if (impBot && ms.decoyOptions.length > 0) {
        const guess = ms.decoyOptions[crypto.randomInt(0, ms.decoyOptions.length)]
        applyRoomAction(room, impBot.id, { type: 'GUESS_SECRET', payload: { guess } }, catalog, now)
        return true
      }
    }
  } else if (ms.kind === 'bomb_link') {
    const holderBot = aliveBots.find((b) => b.id === ms.holderId)
    if (holderBot && now < ms.fuseEndsAt) {
      if (!ms.botPassAt) {
        ms.botPassAt = now + 2100
        mutated = true
      } else if (now >= ms.botPassAt) {
        const targets = alive.filter((p) => p.id !== holderBot.id)
        const humanTargets = targets.filter((p) => !p.isBot)
        const pool = humanTargets.length > 0 ? humanTargets : targets
        if (pool.length > 0) {
          const target = pool[crypto.randomInt(0, pool.length)]
          const unusedWord =
            BOT_BOMB_WORDS.find(
              (w) => !ms.usedWords.some((u) => u.toLowerCase() === w.toLowerCase()),
            ) ?? `Pass-${ms.passCount + 1}`
          ms.botPassAt = null
          applyRoomAction(
            room,
            holderBot.id,
            {
              type: 'FLING_BOMB',
              payload: { targetPlayerId: target.id, spokenWord: unusedWord },
            },
            catalog,
            now,
          )
          return true
        }
      }
    }
  } else if (ms.kind === 'hivemind' && ms.phase === 'input') {
    for (const bot of aliveBots) {
      if (!ms.submissions[bot.id]) {
        const opts = ms.quickSuggestions.length > 0 ? ms.quickSuggestions : ['Watermelon', 'Apple']
        const idx = crypto.randomInt(0, 100) < 72 ? 0 : Math.min(1, opts.length - 1)
        ms.submissions[bot.id] = opts[idx]
        mutated = true
      }
    }
    if (mutated && Object.keys(ms.submissions).length >= alive.length) {
      buildHivemindReveal(ms, alive)
    }
  } else if (ms.kind === 'fib_flame') {
    if (ms.phase === 'write_bluff') {
      for (const bot of aliveBots) {
        if (!ms.bluffs[bot.id]) {
          ms.bluffs[bot.id] = BOT_BLUFF_BANK[crypto.randomInt(0, BOT_BLUFF_BANK.length)]
          mutated = true
        }
      }
      if (mutated && Object.keys(ms.bluffs).length >= alive.length) {
        buildFibVoteCards(ms, alive, now)
      }
    } else if (ms.phase === 'vote_card') {
      const humansAlive = alive.filter((p) => !p.isBot)
      const allHumansVoted = humansAlive.every((h) => Boolean(ms.votes[h.id]))
      if (allHumansVoted) {
        for (const bot of aliveBots) {
          if (!ms.votes[bot.id]) {
            const validOpts = ms.options.filter((o) => o.authorId !== bot.id)
            if (validOpts.length > 0) {
              ms.votes[bot.id] = validOpts[crypto.randomInt(0, validOpts.length)].optionId
              mutated = true
            }
          }
        }
        if (Object.keys(ms.votes).length >= alive.length) {
          finalizeFibReveal(room, ms)
          mutated = true
        }
      }
    }
  } else if (ms.kind === 'crossfire' && ms.phase === 'active') {
    if (now - (ms.lastBotTapAt ?? 0) >= 2600) {
      for (const bot of aliveBots) {
        const botTiles = ms.tilesByPlayer[bot.id] ?? []
        const match = botTiles.find((tile) =>
          Object.values(ms.directivesByPlayer).some((dir) => dir && dir.tileLabel === tile),
        )
        if (match) {
          ms.lastBotTapAt = now
          applyRoomAction(
            room,
            bot.id,
            { type: 'TAP_CROSSFIRE_TILE', payload: { tileLabel: match } },
            catalog,
            now,
          )
          return true
        }
      }
    }
  } else if (ms.kind === 'word_jury' || ms.kind === 'prompt_jury') {
    const hotBot = aliveBots.find((b) => b.id === ms.activePlayerId)
    if (hotBot && !ms.spokenClaim) {
      ms.spokenClaim =
        ms.kind === 'word_jury'
          ? `${ms.challengeTitle.replace('-', '')}ategy!`
          : 'Gave my answers out loud!'
      mutated = true
    }
    if (ms.spokenClaim) {
      for (const bot of aliveBots) {
        if (
          bot.id !== ms.activePlayerId &&
          !ms.validVoterIds.includes(bot.id) &&
          !ms.strikeVoterIds.includes(bot.id)
        ) {
          applyRoomAction(
            room,
            bot.id,
            { type: 'JURY_VERDICT', payload: { verdict: 'valid', hype: 'AI APPROVED' } },
            catalog,
            now,
          )
          return true
        }
      }
    }
  }

  if (mutated) {
    room.version += 1
  }
  return mutated
}

export function evaluateRoomTimeouts(
  room: AuthoritativeRoomData,
  catalog: GameCatalog,
  now = Date.now(),
): boolean {
  let changed = false

  // Host failover (D-018): after 20s without a host heartbeat, promote the human seen most
  // recently, if seen within 10s.
  const currentHost = room.players.find((p) => p.id === room.hostPlayerId)
  if (currentHost && !currentHost.isBot && now - currentHost.lastSeenAt > 20000) {
    const replacement = room.players
      .filter((p) => p.id !== currentHost.id && !p.isBot && now - p.lastSeenAt <= 10000)
      .sort((a, b) => b.lastSeenAt - a.lastSeenAt)[0]
    if (replacement) {
      room.players = room.players.map((p) => ({
        ...p,
        isHost: p.id === replacement.id,
      }))
      room.hostPlayerId = replacement.id
      pushGhostEvent(room, 'SYSTEM', `${replacement.name.toUpperCase()} PROMOTED TO HOST`, now)
      room.version += 1
      changed = true
    }
  }

  if (stepAiBots(room, catalog, now)) {
    changed = true
  }

  // Lazy timers (D-018): apply every deadline that has passed, capped so a state that keeps
  // timing out cannot spin.
  for (let step = 0; step < 10 && stepDueTimeout(room, catalog, now); step += 1) {
    changed = true
  }
  return changed
}

/** Applies one due timeout. The next phase's deadline counts from the missed one, not `now`. */
function stepDueTimeout(room: AuthoritativeRoomData, catalog: GameCatalog, now: number): boolean {
  if (room.status !== 'playing') return false
  const ms = room.modeState
  const alive = survivingPlayers(room.players)
  const mechanics = catalog.mechanics

  if (ms.kind === 'bomb_link' && !ms.explodedOnId && now >= ms.fuseEndsAt) {
    ms.explodedOnId = ms.holderId
    triggerStrikeForfeit(
      room,
      [ms.holderId],
      `BOMB BLEW UP ON “${ms.categoryHint}”!`,
      mechanics,
    )
    room.version += 1
    return true
  }

  if (ms.kind === 'hivemind' && ms.phase === 'input' && now >= ms.phaseEndsAt) {
    buildHivemindReveal(ms, alive)
    room.version += 1
    return true
  }

  if (ms.kind === 'fib_flame') {
    if (ms.phase === 'write_bluff' && now >= ms.phaseEndsAt) {
      buildFibVoteCards(ms, alive, ms.phaseEndsAt)
      room.version += 1
      return true
    }
    if (ms.phase === 'vote_card' && now >= ms.phaseEndsAt) {
      finalizeFibReveal(room, ms)
      room.version += 1
      return true
    }
  }

  if (ms.kind === 'fake_olodo') {
    if (ms.phase === 'clue_circle' && now >= ms.phaseEndsAt) {
      ms.phase = 'voting'
      ms.phaseEndsAt += 15000
      room.version += 1
      return true
    }
    if (ms.phase === 'voting' && now >= ms.phaseEndsAt) {
      resolveFakeOlodoVotes(room, ms, ms.phaseEndsAt)
      room.version += 1
      return true
    }
    if (ms.phase === 'last_stand' && now >= ms.phaseEndsAt) {
      ms.phase = 'reveal'
      ms.pendingStrikeIds = [ms.impostorId]
      ms.outcomeSummary = 'FAKE OLODO FROZE ON LAST STAND!'
      room.version += 1
      return true
    }
  }

  if (ms.kind === 'crossfire' && ms.phase === 'active' && now >= ms.phaseEndsAt) {
    const unresolvedHolders = Object.entries(ms.directivesByPlayer)
      .filter(([, dir]) => Boolean(dir))
      .map(([pid]) => pid)
    triggerStrikeForfeit(
      room,
      unresolvedHolders.length > 0 ? [unresolvedHolders[0]] : [alive[0].id],
      'CROSSFIRE CONSOLE OVERLOAD!',
      mechanics,
    )
    room.version += 1
    return true
  }

  if ((ms.kind === 'word_jury' || ms.kind === 'prompt_jury') && now >= ms.phaseEndsAt) {
    triggerStrikeForfeit(
      room,
      [ms.activePlayerId],
      `RAN OUT OF TIME ON “${ms.challengeTitle}”!`,
      mechanics,
    )
    room.version += 1
    return true
  }

  return false
}

/** Stable rejection codes (ARCHITECTURE "API v1"); the message is for display only. */
export type EngineErrorCode =
  | 'NOT_ALLOWED'
  | 'NOT_YOUR_TURN'
  | 'PHASE_MISMATCH'
  | 'ELIMINATED'
  | 'INVALID_TARGET'
  | 'INVALID_REQUEST'
  | 'ROOM_FULL'

export interface EngineResult {
  error?: string
  code?: EngineErrorCode
}

const reject = (code: EngineErrorCode, error: string): EngineResult => ({ error, code })

const wrongPhase = () => reject('PHASE_MISMATCH', 'That move is not available right now.')

interface ActionRule {
  /** Room statuses the action is valid in; omitted means any. */
  status?: AuthoritativeRoomData['status'][]
  /** Who may send it; omitted means any seat. */
  who?: 'host' | 'host_or_failing'
  /** Eliminated seats are rejected while a match runs. */
  alive?: true
}

const GAMEPLAY: ActionRule = { status: ['playing'], alive: true }

/**
 * Every action a seat may send (ARCHITECTURE "API v1"), checked before any action runs;
 * an action without a row is rejected. Host room management, forfeit resolution and
 * heckles stay open to eliminated seats, so a room whose host or last failing seat is out
 * never gets stuck. Checks that need the mode's own state (its phase, the current speaker,
 * the bomb holder, the hot seat, vote and tile targets) run in each action's case.
 */
const ACTION_RULES: Record<string, ActionRule> = {
  CONFIGURE_ROOM: { who: 'host', status: ['lobby'] },
  ADD_DEMO_BOT: { who: 'host', status: ['lobby'] },
  // victory: the rematch button.
  START_MATCH: { who: 'host', status: ['lobby', 'victory'] },
  TOGGLE_READY: { status: ['lobby'] },
  REMOVE_PLAYER: { who: 'host' },
  SKIP_AFK_PHASE: { who: 'host', status: ['playing'] },
  RETURN_TO_LOBBY: { who: 'host', status: ['playing', 'forfeit', 'victory'] },
  CONFIRM_ROUND_OUTCOME: { who: 'host', status: ['playing'] },
  REROLL_FORFEIT: { who: 'host_or_failing', status: ['forfeit'] },
  RESOLVE_FORFEIT: { who: 'host_or_failing', status: ['forfeit'] },
  GHOST_HECKLE: {},
  SUBMIT_CLUE: GAMEPLAY,
  OPEN_VOTING: { who: 'host', status: ['playing'] },
  CAST_VOTE: GAMEPLAY,
  GUESS_SECRET: GAMEPLAY,
  FLING_BOMB: GAMEPLAY,
  CALL_CAP: GAMEPLAY,
  SUBMIT_HIVEMIND: GAMEPLAY,
  SUBMIT_BLUFF: GAMEPLAY,
  VOTE_BLUFF: GAMEPLAY,
  TAP_CROSSFIRE_TILE: GAMEPLAY,
  CLAIM_SPOKEN: GAMEPLAY,
  JURY_VERDICT: GAMEPLAY,
}

function checkActionAllowed(room: AuthoritativeRoomData, actor: RoomPlayer, type: string): EngineResult | null {
  // hasOwn: the type comes from the client, so never read inherited keys like "constructor".
  if (!Object.hasOwn(ACTION_RULES, type)) return reject('INVALID_REQUEST', `Unsupported room action: ${type}`)
  const rule = ACTION_RULES[type]
  const matchRunning = room.status === 'playing' || room.status === 'forfeit'
  if (rule.alive && actor.eliminated && matchRunning) {
    return reject('ELIMINATED', 'You are out of this match. Ghosts can only heckle!')
  }
  if (rule.who === 'host' && !actor.isHost) return reject('NOT_ALLOWED', 'Only the host can do that.')
  if (
    rule.who === 'host_or_failing' &&
    !actor.isHost &&
    !room.forfeit?.failingPlayerIds.includes(actor.id)
  ) {
    return reject('NOT_ALLOWED', 'Only the host or a struck player can do that.')
  }
  if (rule.status && !rule.status.includes(room.status)) return wrongPhase()
  return null
}

/** "Everyone has answered" means every alive seat, so removed or eliminated seats never count. */
const allAliveAnswered = (alive: RoomPlayer[], answers: Record<string, string>) =>
  alive.every((p) => answers[p.id] !== undefined)

function requiredJuryVotes(nonActiveCount: number, mode: CatalogMechanics['juryConsensusMode']): number {
  if (nonActiveCount <= 1) return 1
  if (mode === 'two_votes') return Math.min(2, nonActiveCount)
  return Math.max(1, Math.ceil(nonActiveCount / 2))
}

/**
 * P1.23: a seat was removed mid-round (`seats` is the roster before the removal, for seat order).
 * Keeps the round playable: drops the seat from per-round state, hands its role to the next
 * seat or redeals with no strike, and ends the match as a victory when under 2 seats are left.
 * Never bumps the version; the caller does.
 */
function repairRoundAfterRemoval(
  room: AuthoritativeRoomData,
  removedId: string,
  seats: RoomPlayer[],
  catalog: GameCatalog,
  now: number,
) {
  if (room.status !== 'playing' && room.status !== 'forfeit') return
  if (room.players.filter((p) => !p.eliminated).length <= 1) {
    room.status = 'victory'
    room.forfeit = null
    return
  }
  if (room.status === 'forfeit') {
    if (room.forfeit) {
      const removedName = seats.find((p) => p.id === removedId)?.name
      room.forfeit = {
        ...room.forfeit,
        failingPlayerIds: room.forfeit.failingPlayerIds.filter((id) => id !== removedId),
        failingNames: room.forfeit.failingNames.filter((n) => n !== removedName),
      }
    }
    return
  }

  const ms = room.modeState
  const alive = survivingPlayers(room.players)
  const redeal = () => {
    room.round += 1
    room.modeState = dealModeRound(room, catalog, now)
  }
  // The next seat still in the match after the removed one, in original seat order.
  const removedAt = seats.findIndex((p) => p.id === removedId)
  const nextSeat = () =>
    [...seats.slice(removedAt + 1), ...seats.slice(0, removedAt)].find((p) =>
      alive.some((a) => a.id === p.id),
    ) ?? alive[0]

  if (ms.kind === 'fake_olodo') {
    if (ms.impostorId === removedId) return redeal()
    ms.pendingStrikeIds = ms.pendingStrikeIds.filter((id) => id !== removedId)
    delete ms.clues[removedId]
    delete ms.votes[removedId]
    if (ms.phase === 'voting') {
      for (const [voter, target] of Object.entries(ms.votes)) {
        if (target === removedId) delete ms.votes[voter]
      }
    }
    const at = ms.speakerOrder.indexOf(removedId)
    if (at >= 0) {
      ms.speakerOrder.splice(at, 1)
      if (at < ms.speakerIndex) ms.speakerIndex -= 1
    }
    if (
      ms.phase === 'clue_circle' &&
      (ms.speakerIndex >= ms.speakerOrder.length || allAliveAnswered(alive, ms.clues))
    ) {
      ms.phase = 'voting'
      ms.phaseEndsAt = now + 16000
    } else if (ms.phase === 'voting' && allAliveAnswered(alive, ms.votes)) {
      resolveFakeOlodoVotes(room, ms, now)
    }
  } else if (ms.kind === 'bomb_link') {
    if (ms.previousHolderId === removedId) ms.previousHolderId = null
    ms.capVoterIds = ms.capVoterIds.filter((id) => id !== removedId)
    if (ms.holderId === removedId && !ms.explodedOnId) {
      const back = ms.previousHolderId ? alive.find((p) => p.id === ms.previousHolderId) : undefined
      const holder = back ?? nextSeat()
      ms.holderId = holder.id
      ms.previousHolderId = null
      ms.capVoterIds = []
      ms.botPassAt = holder.isBot ? now + 2100 : null
      ms.fuseEndsAt = Math.max(ms.fuseEndsAt, now + 3500)
      ms.bouncedMessage = 'BOMB HOLDER LEFT — BOMB PASSED ON!'
    }
  } else if (ms.kind === 'hivemind') {
    delete ms.submissions[removedId]
    if (ms.phase === 'input') {
      if (allAliveAnswered(alive, ms.submissions)) buildHivemindReveal(ms, alive)
    } else {
      ms.loneOlodoIds = ms.loneOlodoIds.filter((id) => id !== removedId)
      ms.clusters = ms.clusters
        .map((c) => ({ ...c, playerIds: c.playerIds.filter((id) => id !== removedId) }))
        .filter((c) => c.playerIds.length > 0)
    }
  } else if (ms.kind === 'fib_flame') {
    delete ms.bluffs[removedId]
    delete ms.votes[removedId]
    ms.failingIds = ms.failingIds.filter((id) => id !== removedId)
    if (ms.phase === 'write_bluff') {
      if (allAliveAnswered(alive, ms.bluffs)) buildFibVoteCards(ms, alive, now)
    } else if (ms.phase === 'vote_card') {
      // Drop the leaver's card; anyone who voted for it votes again.
      const gone = new Set(ms.options.filter((o) => o.authorId === removedId).map((o) => o.optionId))
      ms.options = ms.options.filter((o) => !gone.has(o.optionId))
      for (const [voter, optionId] of Object.entries(ms.votes)) {
        if (gone.has(optionId)) delete ms.votes[voter]
      }
      if (allAliveAnswered(alive, ms.votes)) finalizeFibReveal(room, ms)
    }
  } else if (ms.kind === 'crossfire') {
    // The leaver's console held tiles and a directive, so the board cannot be cleared: redeal, no strike.
    if (ms.phase === 'active') redeal()
  } else if (ms.kind === 'word_jury' || ms.kind === 'prompt_jury') {
    ms.validVoterIds = ms.validVoterIds.filter((id) => id !== removedId)
    ms.strikeVoterIds = ms.strikeVoterIds.filter((id) => id !== removedId)
    if (ms.activePlayerId === removedId) {
      // Hot seat moves to the next seat: same challenge, fresh votes, at least 8s on the clock.
      ms.activePlayerId = nextSeat().id
      ms.spokenClaim = null
      ms.validVoterIds = []
      ms.strikeVoterIds = []
      ms.phaseEndsAt = Math.max(ms.phaseEndsAt, now + 8000)
    }
  }
}

export function applyRoomAction(
  room: AuthoritativeRoomData,
  playerId: string,
  action: { type: string; payload?: Record<string, unknown> },
  catalog: GameCatalog,
  now = Date.now(),
): EngineResult {
  const actor = room.players.find((p) => p.id === playerId)
  if (!actor) return reject('NOT_ALLOWED', 'Player seat not found in this room.')
  actor.lastSeenAt = now

  const rejection = checkActionAllowed(room, actor, action.type)
  if (rejection) return rejection

  const payload = action.payload ?? {}
  const mechanics = catalog.mechanics
  const alive = survivingPlayers(room.players)

  switch (action.type) {
    case 'TOGGLE_READY': {
      actor.isReady = !actor.isReady
      room.version += 1
      return {}
    }

    case 'CONFIGURE_ROOM': {
      const nextMode = payload.activeMode as LinkedGameMode | undefined
      const allowedModes: LinkedGameMode[] = [
        'fake_olodo',
        'bomb_link',
        'hivemind',
        'fib_flame',
        'crossfire',
        'word_jury',
        'prompt_jury',
      ]
      if (nextMode && allowedModes.includes(nextMode)) {
        room.activeMode = nextMode
      }
      if (typeof payload.strikeThreshold === 'number') {
        room.strikeThreshold = clampStrikeThreshold(payload.strikeThreshold)
      }
      room.version += 1
      return {}
    }

    case 'ADD_DEMO_BOT': {
      if (room.players.length >= mechanics.maxPartyDevices) {
        return reject('ROOM_FULL', `Room is full (${mechanics.maxPartyDevices} max).`)
      }
      const botNames = ['Tobi', 'Sarah', 'Kwame', 'Maya', 'Zainab', 'Chidi', 'Amina', 'Kofi']
      const used = new Set(room.players.map((p) => p.name.toLowerCase()))
      const nextName =
        botNames.find((n) => !used.has(n.toLowerCase())) ?? `Friend ${room.players.length + 1}`
      const newId = createPlayerId()
      room.players.push({
        id: newId,
        name: nextName,
        color: AVATAR_COLORS[room.players.length % AVATAR_COLORS.length],
        strikes: 0,
        score: 0,
        eliminated: false,
        eliminatedOrder: null,
        isHost: false,
        isReady: true,
        lastSeenAt: now,
        isBot: true,
      })
      room.version += 1
      return {}
    }

    case 'REMOVE_PLAYER': {
      const targetId = String(payload.targetPlayerId ?? '')
      if (!targetId || targetId === actor.id) {
        return reject('INVALID_TARGET', 'Cannot remove the active host.')
      }
      const removed = room.players.find((p) => p.id === targetId)
      if (!removed) return reject('INVALID_TARGET', 'That seat already left the room.')
      const seatsBefore = room.players
      room.players = room.players.filter((p) => p.id !== targetId)
      delete room.playerSecrets[targetId]
      repairRoundAfterRemoval(room, targetId, seatsBefore, catalog, now)
      pushGhostEvent(room, actor.name, `REMOVED AFK SEAT: ${removed.name.toUpperCase()}`, now)
      room.version += 1
      return {}
    }

    case 'SKIP_AFK_PHASE': {
      const ms = room.modeState
      if (ms.kind === 'fake_olodo') {
        if (ms.phase === 'clue_circle') {
          ms.phase = 'voting'
          ms.phaseEndsAt = now + 15000
        } else if (ms.phase === 'voting') {
          resolveFakeOlodoVotes(room, ms, now)
        } else if (ms.phase === 'last_stand') {
          ms.phase = 'reveal'
          ms.pendingStrikeIds = [ms.impostorId]
          ms.outcomeSummary = 'HOST SKIPPED AFK LAST STAND!'
        }
      } else if (ms.kind === 'hivemind' && ms.phase === 'input') {
        buildHivemindReveal(ms, alive)
      } else if (ms.kind === 'fib_flame') {
        if (ms.phase === 'write_bluff') buildFibVoteCards(ms, alive, now)
        else if (ms.phase === 'vote_card') finalizeFibReveal(room, ms)
      } else if (ms.kind === 'bomb_link') {
        triggerStrikeForfeit(room, [ms.holderId], 'AFK WHILE HOLDING THE BOMB!', mechanics)
      } else if (ms.kind === 'word_jury' || ms.kind === 'prompt_jury') {
        triggerStrikeForfeit(room, [ms.activePlayerId], 'AFK IN HOT SEAT!', mechanics)
      }
      pushGhostEvent(room, actor.name, 'SKIPPED AFK TIMER', now)
      room.version += 1
      return {}
    }

    case 'GHOST_HECKLE': {
      const label = sanitizeSafeText(String(payload.label ?? 'OLODO VIBES!'), 26).toUpperCase()
      pushGhostEvent(
        room,
        `${actor.eliminated ? 'GHOST ' : ''}${actor.name}`,
        label || 'PURE CAP!',
        now,
      )
      room.version += 1
      return {}
    }

    case 'START_MATCH': {
      if (room.players.length < 2) {
        return reject('PHASE_MISMATCH', 'Link at least 2 phones (or tap + Add Seat) to start multiplayer!')
      }
      room.round = 1
      room.status = 'playing'
      room.forfeit = null
      room.players = room.players.map((p) => ({
        ...p,
        strikes: 0,
        score: 0,
        eliminated: false,
        eliminatedOrder: null,
      }))
      room.deck = undefined
      room.modeState = dealModeRound(room, catalog, now)
      room.version += 1
      return {}
    }

    case 'RETURN_TO_LOBBY': {
      room.status = 'lobby'
      room.forfeit = null
      room.modeState = { kind: 'idle' }
      room.version += 1
      return {}
    }

    case 'REROLL_FORFEIT': {
      if (!room.forfeit) return wrongPhase()
      const pool = mechanics.safeForfeits
      const nextIdx = (room.forfeit.rerollIndex + 1) % Math.max(1, pool.length)
      room.forfeit = {
        ...room.forfeit,
        rerollIndex: nextIdx,
        forfeitPrompt: pool[nextIdx] ?? room.forfeit.forfeitPrompt,
      }
      room.version += 1
      return {}
    }

    case 'RESOLVE_FORFEIT': {
      const remainingAlive = room.players.filter((p) => !p.eliminated)
      room.forfeit = null
      if (remainingAlive.length <= 1) {
        room.status = 'victory'
      } else {
        room.round += 1
        room.status = 'playing'
        room.modeState = dealModeRound(room, catalog, now)
      }
      room.version += 1
      return {}
    }

    // === FAKE OLODO ===
    case 'SUBMIT_CLUE': {
      if (room.modeState.kind !== 'fake_olodo' || room.modeState.phase !== 'clue_circle') return wrongPhase()
      const ms = room.modeState
      if (ms.speakerOrder[ms.speakerIndex] !== playerId) {
        return reject('NOT_YOUR_TURN', 'Wait for your turn to give a clue.')
      }
      const clue = sanitizeSafeText(String(payload.clue ?? 'Spoke aloud'), 42)
      ms.clues[playerId] = clue || 'Spoke aloud'
      ms.speakerIndex += 1
      if (
        ms.speakerIndex >= ms.speakerOrder.length ||
        allAliveAnswered(alive, ms.clues)
      ) {
        ms.phase = 'voting'
        ms.phaseEndsAt = now + 16000
      }
      room.version += 1
      return {}
    }

    case 'OPEN_VOTING': {
      if (room.modeState.kind !== 'fake_olodo' || room.modeState.phase !== 'clue_circle') return wrongPhase()
      room.modeState.phase = 'voting'
      room.modeState.phaseEndsAt = now + 16000
      room.version += 1
      return {}
    }

    case 'CAST_VOTE': {
      if (room.modeState.kind !== 'fake_olodo' || room.modeState.phase !== 'voting') return wrongPhase()
      const targetId = String(payload.targetPlayerId ?? '')
      if (targetId === playerId || !alive.some((p) => p.id === targetId)) {
        return reject('INVALID_TARGET', 'Vote for another player who is still in.')
      }
      room.modeState.votes[playerId] = targetId
      if (allAliveAnswered(alive, room.modeState.votes)) {
        resolveFakeOlodoVotes(room, room.modeState, now)
      }
      room.version += 1
      return {}
    }

    case 'GUESS_SECRET': {
      if (room.modeState.kind !== 'fake_olodo' || room.modeState.phase !== 'last_stand') return wrongPhase()
      const ms = room.modeState
      if (playerId !== ms.impostorId) return reject('NOT_ALLOWED', 'Only the Fake Olodo can make the Last Stand guess!')
      const guess = String(payload.guess ?? '').trim()
      ms.lastStandGuess = guess
      ms.phase = 'reveal'
      if (guess.toUpperCase() === ms.secretWord.toUpperCase()) {
        ms.outcomeSummary = `CLUTCH STEAL! ${actor.name.toUpperCase()} GUESSED “${ms.secretWord}”!`
        const accusers = Object.entries(ms.votes)
          .filter(([, target]) => target === ms.impostorId)
          .map(([voter]) => voter)
        ms.pendingStrikeIds = accusers.slice(0, 1)
        actor.score += 250
      } else {
        ms.outcomeSummary = `BUSTED! ${actor.name.toUpperCase()} GUESSED “${guess}” — SECRET WAS “${ms.secretWord}”!`
        ms.pendingStrikeIds = [ms.impostorId]
      }
      room.version += 1
      return {}
    }

    // === BOMB LINK ===
    case 'FLING_BOMB': {
      if (room.modeState.kind !== 'bomb_link') return wrongPhase()
      const ms = room.modeState
      if (ms.holderId !== playerId) return reject('NOT_YOUR_TURN', 'You do not have the bomb!')
      if (now >= ms.fuseEndsAt) {
        evaluateRoomTimeouts(room, catalog, now)
        return {}
      }
      const targetId = String(payload.targetPlayerId ?? '')
      const target = alive.find((p) => p.id === targetId && p.id !== playerId)
      if (!target) return reject('INVALID_TARGET', 'Pick another surviving player to fling the bomb to!')
      const spoken = sanitizeSafeText(String(payload.spokenWord ?? ''), 32)
      if (spoken) {
        const norm = spoken.toLowerCase()
        if (ms.usedWords.some((w) => w.toLowerCase() === norm)) {
          return reject('INVALID_REQUEST', `“${spoken}” was ALREADY USED! Shout a fresh answer!`)
        }
        ms.usedWords.push(spoken)
        ms.lastSpokenWord = spoken
      } else {
        ms.lastSpokenWord = `${actor.name} shouted aloud`
      }
      ms.previousHolderId = playerId
      ms.holderId = target.id
      ms.botPassAt = target.isBot ? now + 2100 : null
      ms.passCount += 1
      ms.capVoterIds = []
      ms.bouncedMessage = null
      actor.score += 40
      room.version += 1
      return {}
    }

    case 'CALL_CAP': {
      if (room.modeState.kind !== 'bomb_link') return wrongPhase()
      const ms = room.modeState
      if (!ms.previousHolderId) return reject('PHASE_MISMATCH', 'No pass to challenge yet!')
      if (ms.previousHolderId === playerId) return reject('NOT_ALLOWED', 'You cannot call cap on your own pass!')
      if (!ms.capVoterIds.includes(playerId)) {
        ms.capVoterIds.push(playerId)
      }
      const threshold = requiredJuryVotes(Math.max(1, alive.length - 1), mechanics.juryConsensusMode)
      if (ms.capVoterIds.length >= threshold) {
        const prev = room.players.find((p) => p.id === ms.previousHolderId)
        ms.holderId = ms.previousHolderId
        ms.botPassAt = prev?.isBot ? now + 2100 : null
        ms.previousHolderId = null
        ms.capVoterIds = []
        ms.fuseEndsAt = Math.max(now + 3500, ms.fuseEndsAt - 3000)
        ms.bouncedMessage = `CAP CALLED! BOMB BOUNCED BACK TO ${(prev?.name ?? 'SENDER').toUpperCase()}!`
      }
      room.version += 1
      return {}
    }

    // === HIVEMIND ===
    case 'SUBMIT_HIVEMIND': {
      if (room.modeState.kind !== 'hivemind' || room.modeState.phase !== 'input') return wrongPhase()
      const answer = sanitizeSafeText(String(payload.answer ?? ''), 32)
      if (!answer) return reject('INVALID_REQUEST', 'Type or tap an answer first!')
      room.modeState.submissions[playerId] = answer
      if (allAliveAnswered(alive, room.modeState.submissions)) {
        buildHivemindReveal(room.modeState, alive)
      }
      room.version += 1
      return {}
    }

    // === FIB & FLAME ===
    case 'SUBMIT_BLUFF': {
      if (room.modeState.kind !== 'fib_flame' || room.modeState.phase !== 'write_bluff') return wrongPhase()
      const ms = room.modeState
      const text = sanitizeSafeText(String(payload.text ?? ''), 60)
      if (!text) return reject('INVALID_REQUEST', 'Write a bluff before locking in!')
      if (
        !ms.isGroupRoast &&
        ms.truthAnswer &&
        normalizeAnswer(text) === normalizeAnswer(ms.truthAnswer)
      ) {
        return reject('INVALID_REQUEST', 'Whoa — that is the actual truth! Write a fake bluff to trap your friends!')
      }
      ms.bluffs[playerId] = text
      if (allAliveAnswered(alive, ms.bluffs)) {
        buildFibVoteCards(ms, alive, now)
      }
      room.version += 1
      return {}
    }

    case 'VOTE_BLUFF': {
      if (room.modeState.kind !== 'fib_flame' || room.modeState.phase !== 'vote_card') return wrongPhase()
      const ms = room.modeState
      const optionId = String(payload.optionId ?? '')
      const card = ms.options.find((o) => o.optionId === optionId)
      if (!card) return reject('INVALID_TARGET', 'Option not found.')
      if (card.authorId === playerId) {
        return reject('INVALID_TARGET', 'Nice try — you cannot vote for your own bluff!')
      }
      ms.votes[playerId] = optionId
      if (allAliveAnswered(alive, ms.votes)) {
        finalizeFibReveal(room, ms)
      }
      room.version += 1
      return {}
    }

    // === CROSSFIRE ===
    case 'TAP_CROSSFIRE_TILE': {
      if (room.modeState.kind !== 'crossfire' || room.modeState.phase !== 'active') return wrongPhase()
      const ms = room.modeState
      const tileLabel = String(payload.tileLabel ?? '')
      // A tap off your own console is a bad request, not a misfire, so it never strikes.
      if (!(ms.tilesByPlayer[playerId] ?? []).includes(tileLabel)) {
        return reject('INVALID_TARGET', 'That tile is not on your console.')
      }
      const matchedEntry = Object.entries(ms.directivesByPlayer).find(
        ([, dir]) => dir && dir.tileLabel === tileLabel,
      )

      if (!matchedEntry) {
        triggerStrikeForfeit(
          room,
          [playerId],
          `MISFIRED TILE “${tileLabel}” IN CROSSFIRE!`,
          mechanics,
        )
        room.version += 1
        return {}
      }

      const [holderId] = matchedEntry
      ms.clearedCount += 1
      actor.score += 60
      const nextDirective = ms.remainingQueue.shift() ?? null
      ms.directivesByPlayer[holderId] = nextDirective
      ms.lastEvent = `${actor.name.toUpperCase()} CLEARED “${tileLabel}”!`

      const anyRemaining = Object.values(ms.directivesByPlayer).some(Boolean)
      if (!anyRemaining) {
        ms.phase = 'cleared'
        ms.lastEvent = 'ALL CONSOLES CLEARED — ZERO STRIKES!'
        room.players = room.players.map((p) => (!p.eliminated ? { ...p, score: p.score + 100 } : p))
      }
      room.version += 1
      return {}
    }

    // === JURY MODES (WORD CHAIN + PROMPT DECK) ===
    case 'CLAIM_SPOKEN': {
      if (room.modeState.kind !== 'word_jury' && room.modeState.kind !== 'prompt_jury') return wrongPhase()
      if (room.modeState.activePlayerId !== playerId) {
        return reject('NOT_YOUR_TURN', 'Only the hot-seat player can claim an answer.')
      }
      const claim = sanitizeSafeText(String(payload.claim ?? 'Answered out loud!'), 48)
      room.modeState.spokenClaim = claim
      room.version += 1
      return {}
    }

    case 'JURY_VERDICT': {
      if (room.modeState.kind !== 'word_jury' && room.modeState.kind !== 'prompt_jury') return wrongPhase()
      const ms = room.modeState
      if (ms.activePlayerId === playerId) return reject('NOT_ALLOWED', 'You cannot judge your own turn!')
      const verdict = payload.verdict === 'valid' ? 'valid' : 'strike'
      const hype = sanitizeSafeText(String(payload.hype ?? ''), 24)
      if (hype) {
        ms.hypeFeed = [{ playerName: actor.name, label: hype }, ...ms.hypeFeed].slice(0, 4)
      }

      ms.validVoterIds = ms.validVoterIds.filter((id) => id !== playerId)
      ms.strikeVoterIds = ms.strikeVoterIds.filter((id) => id !== playerId)
      if (verdict === 'valid') ms.validVoterIds.push(playerId)
      else ms.strikeVoterIds.push(playerId)

      const juryPool = Math.max(1, alive.length - 1)
      const needed =
        mechanics.juryConsensusMode === 'host_override' && actor.isHost
          ? 1
          : requiredJuryVotes(juryPool, mechanics.juryConsensusMode)

      if (ms.validVoterIds.length >= needed) {
        room.players = room.players.map((p) =>
          p.id === ms.activePlayerId ? { ...p, score: p.score + 75 } : p,
        )
        room.round += 1
        room.modeState = dealModeRound(room, catalog, now)
      } else if (ms.strikeVoterIds.length >= needed) {
        triggerStrikeForfeit(
          room,
          [ms.activePlayerId],
          `JURY CALLED OLODO ON “${ms.challengeTitle}”!`,
          mechanics,
        )
      }
      room.version += 1
      return {}
    }

    // === ADVANCE / CONFIRM REVEAL STRIKES ===
    case 'CONFIRM_ROUND_OUTCOME': {
      const ms = room.modeState
      if (!('phase' in ms) || (ms.phase !== 'reveal' && ms.phase !== 'cleared')) {
        return reject('PHASE_MISMATCH', 'There is no round outcome to confirm right now.')
      }
      if (ms.kind === 'fake_olodo' && ms.phase === 'reveal') {
        if (ms.pendingStrikeIds.length > 0) {
          triggerStrikeForfeit(
            room,
            ms.pendingStrikeIds,
            ms.outcomeSummary || 'CAUGHT IN FAKE OLODO!',
            mechanics,
          )
        } else {
          room.round += 1
          room.modeState = dealModeRound(room, catalog, now)
        }
      } else if (ms.kind === 'hivemind' && ms.phase === 'reveal') {
        if (ms.loneOlodoIds.length > 0) {
          triggerStrikeForfeit(
            room,
            ms.loneOlodoIds,
            'STRANDED AS A LONE OLODO IN HIVEMIND!',
            mechanics,
          )
        } else {
          room.round += 1
          room.modeState = dealModeRound(room, catalog, now)
        }
      } else if (ms.kind === 'fib_flame' && ms.phase === 'reveal') {
        if (ms.failingIds.length > 0) {
          triggerStrikeForfeit(
            room,
            ms.failingIds,
            'ZERO BLUFF VOTES IN FIB & FLAME!',
            mechanics,
          )
        } else {
          room.round += 1
          room.modeState = dealModeRound(room, catalog, now)
        }
      } else if (ms.kind === 'crossfire' && ms.phase === 'cleared') {
        room.round += 1
        room.modeState = dealModeRound(room, catalog, now)
      }
      room.version += 1
      return {}
    }

    default:
      return reject('INVALID_REQUEST', `Unsupported room action: ${action.type}`)
  }
}

/**
 * Projects authoritative server room state for a single player's device,
 * redacting secret impostor roles, unrevealed answers, and exact bomb fuse times.
 */
export function projectRoomForPlayer(
  room: AuthoritativeRoomData,
  playerId: string,
  now = Date.now(),
): ProjectedRoomState {
  const ms = room.modeState
  let projectedMode: ProjectedModeState = { kind: 'idle' }

  if (ms.kind === 'fake_olodo') {
    const isImpostor = ms.impostorId === playerId
    const isRevealed = ms.phase === 'reveal'
    const voteCounts: Record<string, number> = {}
    for (const target of Object.values(ms.votes)) {
      voteCounts[target] = (voteCounts[target] ?? 0) + 1
    }
    projectedMode = {
      kind: 'fake_olodo',
      phase: ms.phase,
      categoryHint: ms.categoryHint,
      promptText: ms.promptText,
      myRole: isImpostor ? 'fake_olodo' : 'innocent',
      secretWord: isImpostor && !isRevealed ? null : ms.secretWord,
      speakerOrder: ms.speakerOrder,
      speakerIndex: ms.speakerIndex,
      clues: ms.clues,
      votedPlayerIds: Object.keys(ms.votes),
      voteCounts,
      myVoteTargetId: ms.votes[playerId] ?? null,
      accusedPlayerId: ms.accusedPlayerId,
      decoyOptions: isImpostor || isRevealed ? ms.decoyOptions : [],
      revealedImpostorId: isRevealed || ms.phase === 'last_stand' ? ms.impostorId : null,
      lastStandGuess: ms.lastStandGuess,
      outcomeSummary: ms.outcomeSummary,
      phaseEndsAt: ms.phaseEndsAt,
    }
  } else if (ms.kind === 'bomb_link') {
    const remaining = ms.fuseEndsAt - now
    const urgency = remaining < 5500 ? 'critical' : remaining < 11000 ? 'hot' : 'steady'
    projectedMode = {
      kind: 'bomb_link',
      categoryHint: ms.categoryHint,
      promptText: ms.promptText,
      holderId: ms.holderId,
      previousHolderId: ms.previousHolderId,
      lastSpokenWord: ms.lastSpokenWord,
      usedWords: ms.usedWords,
      passCount: ms.passCount,
      capVoterIds: ms.capVoterIds,
      urgency,
      explodedOnId: ms.explodedOnId,
      bouncedMessage: ms.bouncedMessage,
    }
  } else if (ms.kind === 'hivemind') {
    projectedMode = {
      kind: 'hivemind',
      phase: ms.phase,
      categoryHint: ms.categoryHint,
      promptText: ms.promptText,
      quickSuggestions: ms.quickSuggestions,
      lockedPlayerIds: Object.keys(ms.submissions),
      myAnswer: ms.submissions[playerId] ?? null,
      clusters: ms.phase === 'reveal' ? ms.clusters : [],
      loneOlodoIds: ms.phase === 'reveal' ? ms.loneOlodoIds : [],
      phaseEndsAt: ms.phaseEndsAt,
    }
  } else if (ms.kind === 'fib_flame') {
    const isReveal = ms.phase === 'reveal'
    projectedMode = {
      kind: 'fib_flame',
      phase: ms.phase,
      isGroupRoast: ms.isGroupRoast,
      categoryHint: ms.categoryHint,
      promptText: ms.promptText,
      submittedPlayerIds: Object.keys(ms.bluffs),
      myBluff: ms.bluffs[playerId] ?? null,
      options: ms.options.map((opt) => ({
        optionId: opt.optionId,
        text: opt.text,
        isMine: opt.authorId === playerId,
        authorId: isReveal ? opt.authorId : undefined,
        isTruth: isReveal ? opt.isTruth : undefined,
        voterIds: isReveal
          ? Object.entries(ms.votes)
              .filter(([, chosen]) => chosen === opt.optionId)
              .map(([vId]) => vId)
          : undefined,
      })),
      votedPlayerIds: Object.keys(ms.votes),
      myVoteOptionId: ms.votes[playerId] ?? null,
      failingIds: isReveal ? ms.failingIds : [],
      phaseEndsAt: ms.phaseEndsAt,
    }
  } else if (ms.kind === 'crossfire') {
    projectedMode = {
      kind: 'crossfire',
      phase: ms.phase,
      categoryHint: ms.categoryHint,
      promptText: ms.promptText,
      myDirective: ms.directivesByPlayer[playerId]?.directive ?? null,
      myTiles: ms.tilesByPlayer[playerId] ?? [],
      clearedCount: ms.clearedCount,
      totalDirectives: ms.totalDirectives,
      lastEvent: ms.lastEvent,
      phaseEndsAt: ms.phaseEndsAt,
    }
  } else if (ms.kind === 'word_jury' || ms.kind === 'prompt_jury') {
    projectedMode = {
      kind: ms.kind,
      activePlayerId: ms.activePlayerId,
      stemOrCategory: ms.stemOrCategory,
      challengeTitle: ms.challengeTitle,
      helperText: ms.helperText,
      spokenClaim: ms.spokenClaim,
      validVoterIds: ms.validVoterIds,
      strikeVoterIds: ms.strikeVoterIds,
      hypeFeed: ms.hypeFeed,
      phaseEndsAt: ms.phaseEndsAt,
    }
  }

  return {
    roomCode: room.roomCode,
    status: room.status,
    activeMode: room.activeMode,
    hostPlayerId: room.hostPlayerId,
    myPlayerId: playerId,
    strikeThreshold: room.strikeThreshold,
    round: room.round,
    version: room.version,
    serverNow: now,
    players: room.players,
    forfeit: room.forfeit,
    ghostFeed: room.ghostFeed ?? [],
    modeState: projectedMode,
  }
}

/**
 * Public tabletop / TV Spectator projection.
 * Never exposes unrevealed secret words, impostor identities, or unrevealed bluffs.
 */
export function projectRoomForStage(
  room: AuthoritativeRoomData,
  now = Date.now(),
): ProjectedRoomState {
  const base = projectRoomForPlayer(room, '__stage__', now)
  if (base.modeState.kind === 'fake_olodo' && base.modeState.phase !== 'reveal') {
    base.modeState = {
      ...base.modeState,
      myRole: 'innocent',
      secretWord: null,
      decoyOptions: [],
    }
  }
  return base
}

export function hydrateRoomDoc(doc: Record<string, unknown>): AuthoritativeRoomData {
  const modeObj =
    doc.modeState && typeof doc.modeState === 'object'
      ? (doc.modeState as Record<string, unknown>)
      : {}
  const forfeit =
    modeObj.__forfeit && typeof modeObj.__forfeit === 'object'
      ? (modeObj.__forfeit as ForfeitPayload)
      : null
  const ghostFeed = Array.isArray(modeObj.__ghostFeed)
    ? (modeObj.__ghostFeed as GhostFeedItem[])
    : []
  const innerMode =
    modeObj.inner && typeof modeObj.inner === 'object'
      ? (modeObj.inner as ServerModeState)
      : ({ kind: 'idle' } as const)

  return {
    roomCode: String(doc.roomCode ?? ''),
    status: (doc.status as AuthoritativeRoomData['status']) ?? 'lobby',
    activeMode: (doc.activeMode as LinkedGameMode) ?? 'fake_olodo',
    hostPlayerId: String(doc.hostPlayerId ?? ''),
    strikeThreshold: Number(doc.strikeThreshold ?? 3),
    round: Number(doc.round ?? 1),
    version: Number(doc.version ?? 1),
    players: Array.isArray(doc.players) ? (doc.players as RoomPlayer[]) : [],
    playerSecrets:
      doc.playerSecrets && typeof doc.playerSecrets === 'object'
        ? (doc.playerSecrets as Record<string, string>)
        : {},
    forfeit,
    ghostFeed,
    modeState: innerMode,
    deck: modeObj.__deck && typeof modeObj.__deck === 'object' ? (modeObj.__deck as RoomDeck) : undefined,
    lastActionAt: typeof modeObj.__lastActionAt === 'number' ? modeObj.__lastActionAt : undefined,
    recentActions:
      modeObj.__recentActions && typeof modeObj.__recentActions === 'object'
        ? (modeObj.__recentActions as Record<string, string[]>)
        : undefined,
  }
}

export function serializeRoomForDb(room: AuthoritativeRoomData, now = Date.now()) {
  return {
    roomCode: room.roomCode,
    status: room.status,
    activeMode: room.activeMode,
    hostPlayerId: room.hostPlayerId,
    strikeThreshold: room.strikeThreshold,
    round: room.round,
    version: room.version,
    players: room.players,
    playerSecrets: room.playerSecrets,
    modeState: {
      inner: room.modeState,
      __forfeit: room.forfeit,
      __ghostFeed: room.ghostFeed ?? [],
      __deck: room.deck,
      __lastActionAt: room.lastActionAt,
      __recentActions: room.recentActions,
    },
    lastActivityAt: new Date(now).toISOString(),
  }
}
