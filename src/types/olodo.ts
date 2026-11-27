export type PromptCategory =
  | 'Quick Fire'
  | 'Brainstorms'
  | 'Under Pressure'
  | 'No Mercy'
  | 'Social Skills'

export type LinkedGameMode =
  | 'fake_olodo'
  | 'bomb_link'
  | 'hivemind'
  | 'fib_flame'
  | 'crossfire'
  | 'word_jury'
  | 'prompt_jury'

export type PartyPackMode =
  | 'fake_olodo'
  | 'bomb_link'
  | 'hivemind'
  | 'fib_flame'
  | 'crossfire'

export interface CatalogPrompt {
  id: string
  code: string
  slug: string
  prompt: string
  helper: string
  category: PromptCategory
  playStyle: string
  answersRequired: number
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Brutal'
  active: boolean
}

export interface CatalogStem {
  id: string
  letters: string
  slug: string
  tier: 'tier1' | 'tier2' | 'tier3'
  difficulty: 'easy' | 'medium' | 'hard'
  timerSeconds: number
  validWordCount: number
  sampleWords: string[]
  chokeRate: number
  attemptsCount: number
  active: boolean
}

export interface CrossfirePair {
  directive: string
  tileLabel: string
}

export interface CatalogPartyPack {
  id: string
  code: string
  slug: string
  title: string
  gameMode: PartyPackMode
  categoryHint: string
  promptText: string
  secretWord: string | null
  truthAnswer: string | null
  decoyOptions: string[]
  crossfirePairs: CrossfirePair[]
  timerSeconds: number
  difficulty: 'Easy' | 'Medium' | 'Hard'
  active: boolean
}

export interface CatalogMechanics {
  quickFireSeconds: number
  socialSkillsSeconds: number
  multiAnswerSeconds: number
  bluffInputSeconds: number
  hivemindSeconds: number
  bombMinFuseSeconds: number
  bombMaxFuseSeconds: number
  defaultStrikeThreshold: number
  maxPartyDevices: number
  juryConsensusMode: 'majority' | 'two_votes' | 'host_override'
  enableOnScreenTimer: boolean
  enableForfeitRandomizer: boolean
  enableAudioHaptics: boolean
  strictSafePlayMode: boolean
  safeForfeits: string[]
}

export interface CatalogAuditEntry {
  id: string
  createdAt: string
  actorName: string
  actionCode: string
  resourceKey: string
  summary: string
  diffSnapshot?: Record<string, unknown> | null
}

/** Server-only: party packs hold secret words and true answers (D-016). */
export interface GameCatalog {
  prompts: CatalogPrompt[]
  stems: CatalogStem[]
  partyPacks: CatalogPartyPack[]
  mechanics: CatalogMechanics
  generatedAt: string
}

/** Safe to send to browsers: active prompts and stems plus settings, no party packs. */
export interface PublicCatalog {
  prompts: CatalogPrompt[]
  stems: CatalogStem[]
  mechanics: CatalogMechanics
  generatedAt: string
}

export interface RoomPlayer {
  id: string
  name: string
  color: 'amber' | 'teal' | 'coral' | 'lemon' | 'violet' | 'blue'
  strikes: number
  score: number
  eliminated: boolean
  eliminatedOrder: number | null
  isHost: boolean
  isReady: boolean
  lastSeenAt: number
  isBot?: boolean
}

export interface GhostFeedItem {
  id: string
  senderName: string
  label: string
  at: number
}

export interface ForfeitPayload {
  failingPlayerIds: string[]
  failingNames: string[]
  challenge: string
  forfeitPrompt: string
  rerollIndex: number
}

export interface ProjectedFakeOlodoState {
  kind: 'fake_olodo'
  phase: 'clue_circle' | 'voting' | 'last_stand' | 'reveal'
  categoryHint: string
  promptText: string
  myRole: 'innocent' | 'fake_olodo'
  secretWord: string | null
  speakerOrder: string[]
  speakerIndex: number
  clues: Record<string, string>
  votedPlayerIds: string[]
  voteCounts?: Record<string, number>
  myVoteTargetId: string | null
  accusedPlayerId: string | null
  decoyOptions: string[]
  revealedImpostorId: string | null
  lastStandGuess: string | null
  outcomeSummary: string | null
  phaseEndsAt: number
}

export interface ProjectedBombLinkState {
  kind: 'bomb_link'
  categoryHint: string
  promptText: string
  holderId: string
  previousHolderId: string | null
  lastSpokenWord: string | null
  usedWords: string[]
  passCount: number
  capVoterIds: string[]
  urgency: 'steady' | 'hot' | 'critical'
  explodedOnId: string | null
  bouncedMessage: string | null
}

export interface ProjectedHivemindState {
  kind: 'hivemind'
  phase: 'input' | 'reveal'
  categoryHint: string
  promptText: string
  quickSuggestions: string[]
  lockedPlayerIds: string[]
  myAnswer: string | null
  clusters: Array<{
    normalized: string
    label: string
    playerIds: string[]
    isSafeMajority: boolean
  }>
  loneOlodoIds: string[]
  phaseEndsAt: number
}

export interface ProjectedFibFlameState {
  kind: 'fib_flame'
  phase: 'write_bluff' | 'vote_card' | 'reveal'
  isGroupRoast: boolean
  categoryHint: string
  promptText: string
  submittedPlayerIds: string[]
  myBluff: string | null
  options: Array<{
    optionId: string
    text: string
    isMine: boolean
    authorId?: string | null
    isTruth?: boolean
    voterIds?: string[]
  }>
  votedPlayerIds: string[]
  myVoteOptionId: string | null
  failingIds: string[]
  phaseEndsAt: number
}

export interface ProjectedCrossfireState {
  kind: 'crossfire'
  phase: 'active' | 'cleared'
  categoryHint: string
  promptText: string
  myDirective: string | null
  myTiles: string[]
  clearedCount: number
  totalDirectives: number
  lastEvent: string | null
  phaseEndsAt: number
}

export interface ProjectedJuryModeState {
  kind: 'word_jury' | 'prompt_jury'
  activePlayerId: string
  stemOrCategory: string
  challengeTitle: string
  helperText: string
  spokenClaim: string | null
  validVoterIds: string[]
  strikeVoterIds: string[]
  hypeFeed: Array<{ playerName: string; label: string }>
  phaseEndsAt: number
}

export type ProjectedModeState =
  | ProjectedFakeOlodoState
  | ProjectedBombLinkState
  | ProjectedHivemindState
  | ProjectedFibFlameState
  | ProjectedCrossfireState
  | ProjectedJuryModeState
  | { kind: 'idle' }

export interface ProjectedRoomState {
  roomCode: string
  status: 'lobby' | 'playing' | 'forfeit' | 'victory'
  activeMode: LinkedGameMode
  hostPlayerId: string
  myPlayerId: string
  strikeThreshold: number
  round: number
  version: number
  serverNow: number
  players: RoomPlayer[]
  forfeit: ForfeitPayload | null
  ghostFeed: GhostFeedItem[]
  modeState: ProjectedModeState
  /** The host closed the lobby to new joins. */
  locked: boolean
  /** TV screens attached (ids only, for the host's Remove buttons); empty for everyone else. */
  viewers: Array<{ id: string; addedAt: number }>
}

export interface RoomSessionCredentials {
  roomCode: string
  playerId: string
  playerName: string
  /** Sent as `Authorization: Bearer`; never put it in a URL. */
  seatToken: string
}

export interface ActiveRoomSummary {
  roomCode: string
  activeMode: LinkedGameMode
  status: string
  playerCount: number
  round: number
  updatedAt: string
}
