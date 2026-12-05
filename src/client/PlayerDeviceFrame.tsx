'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArcadeButton,
  Icon,
  LINKED_MODE_CATALOG,
  Sticker,
  strikeCount,
  type IconName,
} from './ArcadePrimitives'
import { LinkedRoomScreen, PartyHubScreen } from './LinkedPartyViews'
import { playArcadeSfx } from './arcadeAudio'
import { roomCodeFromPath } from './routes'
import { fetchWithTimeout, newerRoom } from './roomSync'
import {
  clampStrikeThreshold,
  STRIKE_THRESHOLD,
  STRIKE_THRESHOLD_OPTIONS,
} from '@/shared/game/gameLimits'
import type {
  CatalogPrompt,
  LinkedGameMode,
  ProjectedRoomState,
  PromptCategory,
  PublicCatalog,
  RoomSessionCredentials,
} from '@/shared/contract/types'

type LocalScreen =
  | 'landing'
  | 'modes'
  | 'partyHub'
  | 'partyRoom'
  | 'wordSetup'
  | 'promptSetup'
  | 'wordPlay'
  | 'promptPlay'
  | 'failure'
  | 'victory'

interface WordGameState {
  players: string[]
  turn: number
  round: number
  stemIndex: number
  strikes: number[]
  eliminated: boolean[]
  eliminatedOrder: number[]
  threshold: number
  difficulty: 'easy' | 'medium' | 'hard'
}

interface PromptGameState {
  categories: PromptCategory[]
  timed: boolean
  promptIndex: number
  scores: number[]
}

interface FailureInfo {
  mode: 'word' | 'prompt'
  playerIndex: number
  challenge: string
}

const CATEGORY_META: Array<{
  icon: IconName
  name: PromptCategory
  tone: 'amber' | 'teal' | 'purple' | 'coral' | 'blue'
}> = [
  { icon: 'bolt', name: 'Quick Fire', tone: 'amber' },
  { icon: 'radar', name: 'Brainstorms', tone: 'teal' },
  { icon: 'clock', name: 'Under Pressure', tone: 'purple' },
  { icon: 'diamond', name: 'No Mercy', tone: 'coral' },
  { icon: 'heart', name: 'Social Skills', tone: 'blue' },
]

const nextActivePlayer = (game: WordGameState, from = game.turn) => {
  for (let step = 1; step <= game.players.length; step += 1) {
    const candidate = (from + step) % game.players.length
    if (!game.eliminated[candidate]) return candidate
  }
  return from
}

function GameHeader({
  title,
  back,
  onRules,
}: {
  title?: string
  back?: () => void
  onRules?: () => void
}) {
  const [shared, setShared] = useState(false)
  const shareGame = async () => {
    const shareData = {
      title: 'OLODO UPRISING',
      text: 'Easy questions. Staring friends. Total brain meltdown!',
      url: window.location.href,
    }
    if (navigator.share) {
      await navigator.share(shareData).catch(() => undefined)
    } else {
      await navigator.clipboard?.writeText(window.location.href).catch(() => undefined)
      setShared(true)
      window.setTimeout(() => setShared(false), 1500)
    }
  }

  return (
    <header className="game-header">
      {back ? (
        <button type="button" className="icon-tile" onClick={back} aria-label="Go back">
          <Icon name="back" size={16} />
        </button>
      ) : (
        <button type="button" className="mini-action" onClick={onRules}>
          <Icon name="menu" size={14} /> Rules
        </button>
      )}
      <div className="mini-logo">
        {title || (
          <>
            OLODO<span>!</span>
          </>
        )}
      </div>
      {!back ? (
        <button type="button" className="mini-action" onClick={shareGame}>
          <Icon name="share" size={14} /> {shared ? 'Copied' : 'Share'}
        </button>
      ) : (
        <span className="header-spacer" />
      )}
    </header>
  )
}

// Host moves that advance a phase carry the room version the phone saw (D-012).
const PHASE_ADVANCING_ACTIONS = new Set([
  'START_MATCH',
  'CONFIRM_ROUND_OUTCOME',
  'SKIP_AFK_PHASE',
  'RESOLVE_FORFEIT',
  'RETURN_TO_LOBBY',
])
const ACTION_ATTEMPTS = 3
const pause = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

export interface ExternalJoinCommand {
  nonce: number
  roomCode: string
  playerName: string
  precreatedSession?: RoomSessionCredentials
  precreatedRoom?: ProjectedRoomState
}

/** The web page a phone is on (P2.17). Without one the frame keeps its own screens, as in the studio lab. */
export type PlayerRoute = 'play' | 'join' | 'room'

const INITIAL_SCREEN: Record<PlayerRoute, LocalScreen> = {
  play: 'modes',
  join: 'partyHub',
  room: 'partyRoom',
}

export function PlayerDeviceFrame({
  catalog,
  route,
  slotIndex = 0,
  slotLabel,
  defaultPlayerName = 'Tobi',
  compactStage = false,
  externalJoin,
  onOpenTvStage,
}: {
  catalog: PublicCatalog
  route?: PlayerRoute
  slotIndex?: number
  slotLabel?: string
  defaultPlayerName?: string
  compactStage?: boolean
  externalJoin?: ExternalJoinCommand | null
  onOpenTvStage?: (roomCode: string) => void
}) {
  // A real phone keeps one seat per room in localStorage, so it survives closing the tab.
  // The lab's phones share one tab, so each keeps its seat per slot for that tab only.
  const seatKey = useCallback(
    (code: string) => (route ? `olodo-seat-${code}` : `olodo-party-session-slot-${slotIndex}`),
    [route, slotIndex],
  )
  const seatStorage = useCallback(
    () => (route ? window.localStorage : window.sessionStorage),
    [route],
  )
  const saveSeat = useCallback(
    (seat: RoomSessionCredentials) => {
      try {
        seatStorage().setItem(seatKey(seat.roomCode), JSON.stringify(seat))
      } catch {
        // storage blocked: the seat lasts until the page reloads
      }
    },
    [seatKey, seatStorage],
  )
  const forgetSeat = useCallback(
    (code: string) => {
      try {
        seatStorage().removeItem(seatKey(code))
      } catch {
        // nothing saved
      }
    },
    [seatKey, seatStorage],
  )
  // The code in the address, read after mount (the route pages are static shells); null until then.
  const [routeCode, setRouteCode] = useState<string | null>(null)
  const [screen, setScreen] = useState<LocalScreen>(route ? INITIAL_SCREEN[route] : 'landing')
  const [rulesOpen, setRulesOpen] = useState(false)
  const [session, setSession] = useState<RoomSessionCredentials | null>(null)
  const [roomState, setRoomState] = useState<ProjectedRoomState | null>(null)
  const [partyBusy, setPartyBusy] = useState(false)
  const [partyError, setPartyError] = useState<string | null>(null)
  const channelRef = useRef<BroadcastChannel | null>(null)

  // Pass & Play state
  const activeStems = catalog.stems.filter((s) => s.active)
  const activePrompts = catalog.prompts.filter((p) => p.active)
  const [wordGame, setWordGame] = useState<WordGameState>({
    players: ['Tobi', 'Sarah', 'Kwame', 'Maya'],
    turn: 0,
    round: 1,
    stemIndex: 0,
    strikes: [0, 0, 0, 0],
    eliminated: [false, false, false, false],
    eliminatedOrder: [],
    threshold: clampStrikeThreshold(catalog.mechanics.defaultStrikeThreshold),
    difficulty: 'medium',
  })
  const [promptGame, setPromptGame] = useState<PromptGameState>({
    categories: CATEGORY_META.map((c) => c.name),
    timed: catalog.mechanics.enableOnScreenTimer,
    promptIndex: 0,
    scores: [0, 0, 0, 0],
  })
  const [failureInfo, setFailureInfo] = useState<FailureInfo | null>(null)

  const notifyChannel = useCallback((roomCode: string) => {
    try {
      channelRef.current?.postMessage({ type: 'ROOM_UPDATED', roomCode })
    } catch {
      // BroadcastChannel unavailable in restricted browser mode
    }
  }, [])

  // One poll at a time: on a slow network, overlapping polls pile up on the server and answer out of order.
  const pollInFlight = useRef(false)
  const sessionRef = useRef<RoomSessionCredentials | null>(null)
  sessionRef.current = session

  const fetchLatestRoom = useCallback(async (creds: RoomSessionCredentials) => {
    if (pollInFlight.current) return
    pollInFlight.current = true
    try {
      const res = await fetchWithTimeout(`/api/rooms/${encodeURIComponent(creds.roomCode)}`, {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${creds.seatToken}` },
      })
      // The player left or switched rooms while this poll was out.
      if (sessionRef.current?.seatToken !== creds.seatToken) return
      if (res.status === 401 || res.status === 404 || res.status === 410) {
        // The seat or the room is gone for good (410: idle room ended), so drop the saved session.
        const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } }
        forgetSeat(creds.roomCode)
        setSession(null)
        setRoomState(null)
        setPartyError(data.error?.message ?? 'This room has ended.')
        setScreen('partyHub')
        return
      }
      if (!res.ok) return
      const data = (await res.json()) as { room?: ProjectedRoomState }
      const room = data.room
      if (room) setRoomState((prev) => newerRoom(prev, room))
    } catch {
      // Transient network hiccup; next poll recovers
    } finally {
      pollInFlight.current = false
    }
  }, [forgetSeat])

  // Restore saved party session or URL room deep-link on mount
  useEffect(() => {
    if (typeof window === 'undefined') return
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel('olodo-party-sync')
      channelRef.current = ch
      ch.onmessage = (event) => {
        const msg = event.data as { type?: string; roomCode?: string }
        if (msg?.type === 'ROOM_UPDATED' && session && msg.roomCode === session.roomCode) {
          void fetchLatestRoom(session)
        }
      }
      return () => ch.close()
    }
    return undefined
  }, [session, fetchLatestRoom])

  // Restore the saved seat: the lab slot's, or on /join and /room the seat for the room in the address.
  useEffect(() => {
    const code = route ? roomCodeFromPath(window.location.pathname) : ''
    setRouteCode(code)
    if (route === 'play') return
    try {
      const saved = seatStorage().getItem(seatKey(code))
      if (saved) {
        const parsed = JSON.parse(saved) as RoomSessionCredentials
        // Sessions saved before seat tokens have no seatToken; they no longer work.
        if (parsed.roomCode && parsed.playerId && parsed.seatToken && (!route || parsed.roomCode === code)) {
          setSession(parsed)
          setScreen('partyRoom')
          void fetchLatestRoom(parsed)
          return
        }
      }
    } catch {
      // Ignore storage error
    }
    // No seat in this room yet: join it first.
    if (route === 'room') setScreen('partyHub')
  }, [route, seatKey, seatStorage, fetchLatestRoom])

  // Keep the address on the screen's page, so a refresh or a shared link lands in the same place.
  useEffect(() => {
    if (!route || routeCode === null) return
    const path =
      screen === 'partyRoom'
        ? session && `/room/${session.roomCode}`
        : screen === 'partyHub'
          ? routeCode ? `/join/${routeCode}` : '/join'
          : '/play'
    if (path && path !== window.location.pathname) window.history.replaceState(null, '', path)
  }, [route, routeCode, screen, session])

  // Poll active room so physical phones over Wi-Fi/cellular stay synchronized
  useEffect(() => {
    if (!session || screen !== 'partyRoom') return
    const interval = window.setInterval(() => {
      void fetchLatestRoom(session)
    }, 1100)
    return () => window.clearInterval(interval)
  }, [session, screen, fetchLatestRoom])

  const hostPartyRoom = useCallback(
    async (playerName: string, activeMode: LinkedGameMode) => {
      setPartyBusy(true)
      setPartyError(null)
      try {
        const res = await fetch('/api/rooms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ intent: 'host', playerName, activeMode }),
        })
        const data = (await res.json()) as {
          error?: { message?: string }
          session?: RoomSessionCredentials
          room?: ProjectedRoomState
        }
        if (!res.ok || !data.session || !data.room) {
          setPartyError(data.error?.message ?? 'Could not create room.')
          return
        }
        saveSeat(data.session)
        setSession(data.session)
        setRoomState(data.room)
        setScreen('partyRoom')
        notifyChannel(data.session.roomCode)
      } catch {
        setPartyError('Network error while creating party room.')
      } finally {
        setPartyBusy(false)
      }
    },
    [saveSeat, notifyChannel],
  )

  const joinPartyRoom = useCallback(
    async (playerName: string, roomCode: string) => {
      setPartyBusy(true)
      setPartyError(null)
      try {
        const res = await fetch('/api/rooms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ intent: 'join', playerName, roomCode }),
        })
        const data = (await res.json()) as {
          error?: { message?: string }
          session?: RoomSessionCredentials
          room?: ProjectedRoomState
        }
        if (!res.ok || !data.session || !data.room) {
          setPartyError(data.error?.message ?? 'Could not join room.')
          return
        }
        saveSeat(data.session)
        setSession(data.session)
        setRoomState(data.room)
        setScreen('partyRoom')
        notifyChannel(data.session.roomCode)
      } catch {
        setPartyError('Network error while joining room.')
      } finally {
        setPartyBusy(false)
      }
    },
    [saveSeat, notifyChannel],
  )

  // Handle 1-click Multi-Phone Stage auto-link command
  const lastExternalNonce = useRef<number>(0)
  useEffect(() => {
    if (!externalJoin || externalJoin.nonce === lastExternalNonce.current) return
    lastExternalNonce.current = externalJoin.nonce
    if (externalJoin.precreatedSession && externalJoin.precreatedRoom) {
      saveSeat(externalJoin.precreatedSession)
      setSession(externalJoin.precreatedSession)
      setRoomState(externalJoin.precreatedRoom)
      setScreen('partyRoom')
      notifyChannel(externalJoin.precreatedSession.roomCode)
    } else if (externalJoin.roomCode) {
      void joinPartyRoom(externalJoin.playerName, externalJoin.roomCode)
    }
  }, [externalJoin, saveSeat, joinPartyRoom, notifyChannel])

  const roomVersion = roomState?.version
  const dispatchPartyAction = useCallback(
    async (type: string, payload?: Record<string, unknown>) => {
      if (!session) return
      setPartyBusy(true)
      setPartyError(null)
      // One id per tap, reused on every retry, so the server applies the tap at most once.
      const body = JSON.stringify({
        type,
        payload,
        clientActionId: crypto.randomUUID(),
        expectedVersion: PHASE_ADVANCING_ACTIONS.has(type) ? roomVersion : undefined,
      })
      try {
        for (let attempt = 1; ; attempt += 1) {
          let res: Response
          try {
            res = await fetch(`/api/rooms/${encodeURIComponent(session.roomCode)}/action`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${session.seatToken}`,
              },
              body,
            })
          } catch {
            if (attempt < ACTION_ATTEMPTS) {
              await pause(attempt * 400)
              continue
            }
            setPartyError('Connection interrupted. Check your signal and tap again.')
            return
          }
          if (res.status === 503 && attempt < ACTION_ATTEMPTS) {
            await pause(attempt * 400)
            continue
          }
          const data = (await res.json().catch(() => ({}))) as {
            error?: { message?: string }
            room?: ProjectedRoomState
          }
          const room = data.room
          if (room) setRoomState((prev) => newerRoom(prev, room))
          if (!res.ok) {
            setPartyError(data.error?.message ?? 'That tap did not go through. Try again.')
          } else {
            notifyChannel(session.roomCode)
          }
          return
        }
      } finally {
        setPartyBusy(false)
      }
    },
    [session, notifyChannel, roomVersion],
  )

  const leavePartyRoom = () => {
    if (session) forgetSeat(session.roomCode)
    setSession(null)
    setRoomState(null)
    setPartyError(null)
    setScreen('modes')
  }

  // Pass & Play handlers
  const filteredStems = activeStems.filter((s) =>
    wordGame.difficulty === 'easy'
      ? s.difficulty === 'easy'
      : wordGame.difficulty === 'hard'
        ? s.difficulty === 'hard'
        : s.difficulty !== 'easy',
  )
  const effectiveStems = filteredStems.length > 0 ? filteredStems : activeStems

  const startWordGame = (
    players: string[],
    threshold: number,
    difficulty: 'easy' | 'medium' | 'hard',
  ) => {
    setWordGame({
      players,
      turn: 0,
      round: 1,
      stemIndex: 0,
      strikes: players.map(() => 0),
      eliminated: players.map(() => false),
      eliminatedOrder: [],
      threshold,
      difficulty,
    })
    setScreen('wordPlay')
  }

  const advanceWordTurn = useCallback(() => {
    setWordGame((game) => {
      const nextTurn = nextActivePlayer(game)
      return {
        ...game,
        turn: nextTurn,
        round: nextTurn <= game.turn ? game.round + 1 : game.round,
        stemIndex: game.stemIndex + 1,
      }
    })
  }, [])

  const failWordTurn = useCallback(() => {
    setWordGame((prev) => {
      const playerIndex = prev.turn
      const newScore = Math.min(prev.threshold, prev.strikes[playerIndex] + 1)
      const newlyEliminated = newScore >= prev.threshold && !prev.eliminated[playerIndex]
      const currentStem =
        effectiveStems[prev.stemIndex % Math.max(1, effectiveStems.length)]?.letters ?? 'STR'
      setFailureInfo({
        mode: 'word',
        playerIndex,
        challenge: `ON “${currentStem}-”!`,
      })
      setScreen('failure')
      return {
        ...prev,
        strikes: prev.strikes.map((s, idx) => (idx === playerIndex ? newScore : s)),
        eliminated: prev.eliminated.map((v, idx) =>
          idx === playerIndex ? newlyEliminated || v : v,
        ),
        eliminatedOrder: newlyEliminated
          ? [...prev.eliminatedOrder, playerIndex]
          : prev.eliminatedOrder,
      }
    })
  }, [effectiveStems])

  const continueAfterFailure = () => {
    if (failureInfo?.mode === 'word') {
      const survivors = wordGame.eliminated.filter((v) => !v).length
      if (survivors <= 1) {
        setScreen('victory')
      } else {
        advanceWordTurn()
        setScreen('wordPlay')
      }
    } else {
      setPromptGame((game) => ({ ...game, promptIndex: game.promptIndex + 1 }))
      setScreen('promptPlay')
    }
  }

  const startPromptGame = (selectedCategories: PromptCategory[], timed: boolean) => {
    setPromptGame({
      categories: selectedCategories,
      timed,
      promptIndex: 0,
      scores: wordGame.players.map(() => 0),
    })
    setScreen('promptPlay')
  }

  const navigatePrompt = (direction: number) => {
    setPromptGame((game) => {
      const count = Math.max(
        1,
        activePrompts.filter((c) => game.categories.includes(c.category)).length,
      )
      return {
        ...game,
        promptIndex: (game.promptIndex + direction + count) % count,
      }
    })
  }

  const failPromptPlayer = (playerIndex: number, challenge: string) => {
    setPromptGame((game) => ({
      ...game,
      scores: game.scores.map((s, idx) => (idx === playerIndex ? s + 1 : s)),
    }))
    setFailureInfo({
      mode: 'prompt',
      playerIndex,
      challenge: `ON “${challenge}”`,
    })
    setScreen('failure')
  }

  const rematchWordGame = () => {
    setWordGame((game) => ({
      ...game,
      turn: 0,
      round: 1,
      stemIndex: 0,
      strikes: game.players.map(() => 0),
      eliminated: game.players.map(() => false),
      eliminatedOrder: [],
    }))
    setScreen('wordPlay')
  }

  const failedPlayerIndex = failureInfo?.playerIndex ?? wordGame.turn
  const failedInWordMode = failureInfo?.mode !== 'prompt'

  return (
    <div className="device-column">
      {slotLabel && (
        <div className="device-slot-badge">
          <span>{slotLabel}</span>
          {roomState && <strong>RM {roomState.roomCode}</strong>}
        </div>
      )}
      <div className={`phone-frame ${compactStage ? 'stage-phone' : ''}`}>
        {screen === 'landing' && (
          <LandingScreen
            onRules={() => setRulesOpen(true)}
            onPlay={() => setScreen('modes')}
            onJoin={() => setScreen('partyHub')}
          />
        )}

        {screen === 'modes' && (
          <div className="game-screen scroll-screen">
            <GameHeader title="CHOOSE YOUR CHAOS" back={() => (route ? window.location.assign('/') : setScreen('landing'))} />
            <div className="screen-copy">
              <Sticker tone="pink">GAME HUB</Sticker>
              <h2>
                What are we
                <br />
                playing?
              </h2>
              <p>Link separate phones OR pass one phone around the circle.</p>
            </div>
            <div className="mode-stack">
              <article className="mode-card party-link-mode">
                <div className="mode-top">
                  <Sticker tone="yellow">NEW · 2–10 PHONES</Sticker>
                  <div className="mode-icon link-badge">
                    <Icon name="users" size={24} />
                  </div>
                </div>
                <h3>
                  Linked Party
                  <br />
                  <span>Rooms</span>
                </h3>
                <p>
                  Fake Olodo, Bomb Link, Hivemind, Fib &amp; Flame, Crossfire + Live Jury Remotes!
                </p>
                <ArcadeButton tone="amber" onClick={() => setScreen('partyHub')}>
                  HOST OR JOIN ROOM <Icon name="link" size={16} />
                </ArcadeButton>
              </article>

              <article className="mode-card word-mode">
                <div className="mode-top">
                  <Sticker tone="pink">1 PHONE · PASS &amp; PLAY</Sticker>
                  <div className="mode-icon bomb">
                    <Icon name="bomb" size={26} />
                  </div>
                </div>
                <h3>
                  Word Chain
                  <br />
                  <span>/ Trap</span>
                </h3>
                <p>
                  Name a word starting with the stem before time runs out. Pass fast, don’t repeat.
                </p>
                <div className="mode-rule">
                  <strong>
                    {STRIKE_THRESHOLD.min}–{STRIKE_THRESHOLD.max}
                  </strong>
                  <span>
                    STRIKES &amp;
                    <br />
                    YOU’RE AN OLODO
                  </span>
                </div>
                <ArcadeButton tone="coral" onClick={() => setScreen('wordSetup')}>
                  SELECT WORD CHAIN <Icon name="arrow" size={16} />
                </ArcadeButton>
              </article>

              <article className="mode-card prompt-mode">
                <div className="mode-top">
                  <Sticker tone="teal">{activePrompts.length} LIVE CARDS</Sticker>
                  <div className="mode-icon cards">A♠</div>
                </div>
                <h3>
                  Classic Prompt
                  <br />
                  <span>Deck</span>
                </h3>
                <p>Quick Fire, Brainstorms, Under Pressure, No Mercy &amp; Social Skills.</p>
                <ArcadeButton tone="teal" onClick={() => setScreen('promptSetup')}>
                  SELECT PROMPT DECK <Icon name="arrow" size={16} />
                </ArcadeButton>
              </article>
            </div>
          </div>
        )}

        {screen === 'partyHub' && (
          <PartyHubScreen
            // Real players type their own name; the lab's phones come named.
            defaultName={route ? '' : defaultPlayerName}
            prefilledCode={routeCode ?? ''}
            busy={partyBusy}
            error={partyError}
            onBack={() => setScreen('modes')}
            onHost={hostPartyRoom}
            onJoin={joinPartyRoom}
          />
        )}

        {screen === 'partyRoom' && roomState && (
          <LinkedRoomScreen
            room={roomState}
            busy={partyBusy}
            error={partyError}
            audioEnabled={catalog.mechanics.enableAudioHaptics}
            onAction={dispatchPartyAction}
            onLeaveRoom={leavePartyRoom}
            onOpenTvStage={
              // A real phone opens the TV view in a new tab, to cast or to copy its address.
              onOpenTvStage ?? (route ? (code) => window.open(`/tv/${code}`, '_blank', 'noopener') : undefined)
            }
          />
        )}

        {screen === 'partyRoom' && !roomState && (
          <div className="game-screen landing-screen">
            <main className="landing-main">
              <Sticker tone="teal">CONNECTING TO ROOM…</Sticker>
            </main>
          </div>
        )}

        {screen === 'wordSetup' && (
          <WordSetupScreen
            defaultThreshold={catalog.mechanics.defaultStrikeThreshold}
            onBack={() => setScreen('modes')}
            onStart={startWordGame}
          />
        )}

        {screen === 'promptSetup' && (
          <PromptSetupScreen
            prompts={activePrompts}
            defaultTimed={catalog.mechanics.enableOnScreenTimer}
            onBack={() => setScreen('modes')}
            onStart={startPromptGame}
          />
        )}

        {screen === 'wordPlay' && (
          <LocalWordPlay
            game={wordGame}
            stemLetters={
              effectiveStems[wordGame.stemIndex % Math.max(1, effectiveStems.length)]?.letters ??
              'STR'
            }
            timerDuration={
              effectiveStems[wordGame.stemIndex % Math.max(1, effectiveStems.length)]
                ?.timerSeconds ?? 5
            }
            audioEnabled={catalog.mechanics.enableAudioHaptics}
            onPass={advanceWordTurn}
            onFail={failWordTurn}
          />
        )}

        {screen === 'promptPlay' && (
          <LocalPromptPlay
            game={promptGame}
            prompts={activePrompts}
            players={wordGame.players}
            quickFireSeconds={catalog.mechanics.quickFireSeconds || 5}
            onBack={() => setScreen('promptSetup')}
            onNavigate={navigatePrompt}
            onFail={failPromptPlayer}
          />
        )}

        {screen === 'failure' && (
          <LocalFailureScreen
            player={wordGame.players[failedPlayerIndex] || 'Player'}
            strikes={
              failedInWordMode
                ? wordGame.strikes[failedPlayerIndex]
                : promptGame.scores[failedPlayerIndex]
            }
            threshold={failedInWordMode ? wordGame.threshold : 3}
            challenge={failureInfo?.challenge || 'ON THIS CHALLENGE!'}
            forfeits={catalog.mechanics.safeForfeits}
            onContinue={continueAfterFailure}
          />
        )}

        {screen === 'victory' && (
          <LocalVictoryScreen
            game={wordGame}
            onRematch={rematchWordGame}
            onChangeMode={() => setScreen('modes')}
          />
        )}

        {compactStage && <div className="device-home" />}
      </div>

      {rulesOpen && <RulesDrawer close={() => setRulesOpen(false)} />}
    </div>
  )
}

function LandingScreen({
  onRules,
  onPlay,
  onJoin,
}: {
  onRules: () => void
  onPlay: () => void
  onJoin: () => void
}) {
  return (
    <div className="game-screen landing-screen">
      <GameHeader onRules={onRules} />
      <main className="landing-main">
        <Sticker tone="yellow">PASS &amp; PLAY + LINKED PARTY</Sticker>
        <div className="burst-wrap">
          <span className="spark spark-a">✦</span>
          <span className="spark spark-b">✦</span>
          <h1 className="hero-title">
            OLODO
            <br />
            <em>UPRISING!</em>
          </h1>
        </div>
        <p className="hero-copy">
          Easy questions. Staring friends.
          <br />
          <strong>Total brain meltdown.</strong>
        </p>
        <div className="pitch-card">
          <div className="pitch-number">1</div>
          <div>
            <strong>One Phone or Linked Circle.</strong>
            <span>Pass clockwise OR link 2–10 phones via Room Code.</span>
          </div>
        </div>
        <ArcadeButton onClick={onPlay} className="hero-cta">
          PLAY NOW <span>(SOLO OR LINKED)</span> <Icon name="arrow" size={16} />
        </ArcadeButton>
        <button
          type="button"
          className="quick-link-cta"
          onClick={onJoin}
        >
          <Icon name="link" size={13} /> HAVE A 4-LETTER ROOM CODE? JOIN PARTY
        </button>
      </main>
      <footer className="game-footer-pills">
        <span>✓ Zero Install</span>
        <span>{LINKED_MODE_CATALOG.length} Linked Games</span>
        <span>Skippable Forfeits</span>
      </footer>
    </div>
  )
}

/** The home page (P2.17): the landing screen alone, with no catalog. */
export function HomeScreen() {
  const [rulesOpen, setRulesOpen] = useState(false)
  return (
    <div className="device-column">
      <div className="phone-frame">
        <LandingScreen
          onRules={() => setRulesOpen(true)}
          onPlay={() => window.location.assign('/play')}
          onJoin={() => window.location.assign('/join')}
        />
      </div>
      {rulesOpen && <RulesDrawer close={() => setRulesOpen(false)} />}
    </div>
  )
}

function WordSetupScreen({
  defaultThreshold,
  onBack,
  onStart,
}: {
  defaultThreshold: number
  onBack: () => void
  onStart: (
    players: string[],
    threshold: number,
    difficulty: 'easy' | 'medium' | 'hard',
  ) => void
}) {
  const [players, setPlayers] = useState(['Tobi', 'Sarah', 'Kwame', 'Maya'])
  const [name, setName] = useState('')
  const [strikes, setStrikes] = useState(clampStrikeThreshold(defaultThreshold))
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium')

  const add = () => {
    if (name.trim()) {
      setPlayers([...players, name.trim()])
      setName('')
    }
  }

  return (
    <div className="game-screen scroll-screen setup-screen">
      <GameHeader title="WORD CHAIN SETUP" back={onBack} />
      <section className="setup-body">
        <div className="section-heading">
          <span>01</span>
          <div>
            <h3>Who’s playing?</h3>
            <p>Pass the phone clockwise.</p>
          </div>
        </div>
        <div className="add-player">
          <input
            aria-label="Player name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
            placeholder="Enter a name..."
          />
          <button type="button" onClick={add}>
            <Icon name="plus" size={14} /> Add
          </button>
        </div>
        <div className="player-chips">
          {players.map((p) => (
            <button
              type="button"
              key={p}
              onClick={() => setPlayers(players.filter((x) => x !== p))}
              aria-label={`Remove ${p}`}
            >
              {p}
              <span>×</span>
            </button>
          ))}
        </div>
        <div className="section-heading">
          <span>02</span>
          <div>
            <h3>Strike threshold</h3>
            <p>How forgiving are we feeling?</p>
          </div>
        </div>
        <div className="strike-select">
          {STRIKE_THRESHOLD_OPTIONS.map((x) => (
            <button
              type="button"
              className={strikes === x ? 'selected' : ''}
              onClick={() => setStrikes(x)}
              key={x}
            >
              <strong>{x}</strong>
              <small>{x === 3 ? 'BEST' : x === 1 ? 'BRUTAL' : 'LIVES'}</small>
            </button>
          ))}
        </div>
        <div className="section-heading">
          <span>03</span>
          <div>
            <h3>Stem difficulty</h3>
            <p>Choose your pain level.</p>
          </div>
        </div>
        <div className="difficulty-grid">
          {(
            [
              ['easy', 'EASY', '2-letter', 'CH · BR'],
              ['medium', 'MEDIUM', '3-letter', 'STR · PRO'],
              ['hard', 'NO MERCY', 'Hard clusters', 'DW · SCR'],
            ] as const
          ).map((d) => (
            <button
              type="button"
              key={d[0]}
              className={difficulty === d[0] ? 'selected' : ''}
              onClick={() => setDifficulty(d[0])}
            >
              <span>{difficulty === d[0] ? '✓' : ''}</span>
              <strong>{d[1]}</strong>
              <small>{d[2]}</small>
              <em>{d[3]}</em>
            </button>
          ))}
        </div>
        <ArcadeButton
          disabled={players.length < 2}
          onClick={() => players.length >= 2 && onStart(players, strikes, difficulty)}
          className="sticky-cta"
        >
          START WORD CHAIN <Icon name="arrow" size={16} />
        </ArcadeButton>
      </section>
    </div>
  )
}

function PromptSetupScreen({
  prompts,
  defaultTimed,
  onBack,
  onStart,
}: {
  prompts: CatalogPrompt[]
  defaultTimed: boolean
  onBack: () => void
  onStart: (categories: PromptCategory[], timed: boolean) => void
}) {
  const [selected, setSelected] = useState<PromptCategory[]>(
    CATEGORY_META.map((c) => c.name),
  )
  const [panic, setPanic] = useState(defaultTimed)
  const deckSize = prompts.filter((p) => selected.includes(p.category)).length

  const toggle = (name: PromptCategory) => {
    setSelected(
      selected.includes(name) ? selected.filter((x) => x !== name) : [...selected, name],
    )
  }

  return (
    <div className="game-screen scroll-screen setup-screen">
      <GameHeader title="PROMPT DECK SETUP" back={onBack} />
      <section className="setup-body prompt-setup">
        <div className="section-heading">
          <span>01</span>
          <div>
            <h3>Build your deck</h3>
            <p>Pick one or mix it up.</p>
          </div>
        </div>
        <button
          type="button"
          className="select-all"
          onClick={() =>
            setSelected(
              selected.length === CATEGORY_META.length
                ? []
                : CATEGORY_META.map((c) => c.name),
            )
          }
        >
          <span className={selected.length === CATEGORY_META.length ? 'checked' : ''}>
            <Icon name="check" size={14} />
          </span>
          <strong>Select All / Mixed Deck</strong>
          <small>
            {selected.length === CATEGORY_META.length
              ? `ALL ${prompts.length} CARDS`
              : `${selected.length} CATEGORIES`}
          </small>
        </button>
        <div className="category-list">
          {CATEGORY_META.map((cat) => {
            const count = prompts.filter((p) => p.category === cat.name).length
            return (
              <button
                type="button"
                onClick={() => toggle(cat.name)}
                key={cat.name}
                className={selected.includes(cat.name) ? 'active' : ''}
              >
                <span className={`cat-icon ${cat.tone}`}>
                  <Icon name={cat.icon} size={15} />
                </span>
                <span>
                  <strong>{cat.name}</strong>
                  <small>{count} live prompts</small>
                </span>
                <i>
                  <Icon name="check" size={13} />
                </i>
              </button>
            )
          })}
        </div>
        <div className="section-heading">
          <span>02</span>
          <div>
            <h3>Countdown</h3>
            <p>Keep the pressure on?</p>
          </div>
        </div>
        <div className="timer-switch">
          <button
            type="button"
            className={panic ? 'active' : ''}
            onClick={() => setPanic(true)}
          >
            <strong>5s Panic</strong>
            <small>COUNTDOWN ON</small>
          </button>
          <button
            type="button"
            className={!panic ? 'active' : ''}
            onClick={() => setPanic(false)}
          >
            <strong>Casual Play</strong>
            <small>NO TIMER</small>
          </button>
        </div>
        {deckSize === 0 && (
          <div className="party-error-pill" role="status">
            {prompts.length === 0
              ? 'NO PROMPT CARDS ARE LIVE YET — PLAY WORD CHAIN FOR NOW!'
              : 'NO CARDS IN THESE CATEGORIES — PICK ANOTHER ONE.'}
          </div>
        )}
        <ArcadeButton
          tone="teal"
          disabled={deckSize === 0}
          onClick={() => deckSize > 0 && onStart(selected, panic)}
          className="sticky-cta"
        >
          START PROMPT DECK <Icon name="cards" size={16} />
        </ArcadeButton>
      </section>
    </div>
  )
}

function LocalWordPlay({
  game,
  stemLetters,
  timerDuration,
  audioEnabled,
  onPass,
  onFail,
}: {
  game: WordGameState
  stemLetters: string
  timerDuration: number
  audioEnabled: boolean
  onPass: () => void
  onFail: () => void
}) {
  const [passed, setPassed] = useState(false)
  const [paused, setPaused] = useState(false)
  const [muted, setMuted] = useState(false)
  const [timeLeft, setTimeLeft] = useState(timerDuration)
  const lastWholeSecRef = useRef<number>(timerDuration)

  const currentPlayer = game.players[game.turn]
  const nextPlayerIndex = nextActivePlayer(game)
  const afterNextPlayerIndex = nextActivePlayer(game, nextPlayerIndex)
  const nextPlayer = game.players[nextPlayerIndex]
  const afterNextPlayer = game.players[afterNextPlayerIndex]
  const currentStrikes = game.strikes[game.turn]

  useEffect(() => {
    setTimeLeft(timerDuration)
  }, [game.turn, game.stemIndex, timerDuration])

  useEffect(() => {
    if (paused || passed) return
    const timer = window.setInterval(
      () => setTimeLeft((value) => Math.max(0, value - 0.1)),
      100,
    )
    return () => window.clearInterval(timer)
  }, [paused, passed, game.turn])

  useEffect(() => {
    const whole = Math.ceil(timeLeft)
    if (whole <= 3 && whole > 0 && whole !== lastWholeSecRef.current && !paused && !passed) {
      lastWholeSecRef.current = whole
      playArcadeSfx('tick', { muted, enabled: audioEnabled })
    }
    if (timeLeft === 0 && !passed) {
      playArcadeSfx('strike', { muted, enabled: audioEnabled })
      onFail()
    }
  }, [timeLeft, paused, passed, muted, audioEnabled, onFail])

  const passTurn = () => {
    if (passed) return
    playArcadeSfx('pass', { muted, enabled: audioEnabled })
    setPassed(true)
    window.setTimeout(() => {
      onPass()
      setPassed(false)
    }, 500)
  }

  return (
    <div className="game-screen play-screen word-play">
      <header className="play-top">
        <Sticker>ROUND {game.round}</Sticker>
        <div>
          <button
            type="button"
            className={paused ? 'control-active' : ''}
            onClick={() => setPaused(!paused)}
            aria-label={paused ? 'Resume timer' : 'Pause timer'}
          >
            <Icon name={paused ? 'play' : 'pause'} size={15} />
          </button>
          <button
            type="button"
            className={muted ? 'control-active' : ''}
            onClick={() => setMuted(!muted)}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          >
            <Icon name="volume" size={15} />
          </button>
        </div>
      </header>
      <div className={`turn-banner ${passed ? 'turn-passed' : ''}`}>
        <span>{passed ? '✓ VALID WORD!' : `${currentPlayer.toUpperCase()}’S TURN`}</span>
        <strong>
          STRIKES:{' '}
          {Array.from({ length: game.threshold }, (_, idx) =>
            idx < currentStrikes ? <i key={idx}>×</i> : <span key={idx}>○</span>,
          )}{' '}
          <small>
            ({currentStrikes}/{game.threshold})
          </small>
        </strong>
      </div>
      <main className="play-main">
        <div className="instruction">SAY A WORD STARTING WITH...</div>
        <div className={`stem-card ${passed ? 'stem-passed' : ''}`}>
          <span className="tape" />
          <strong>{passed ? 'NICE!' : `${stemLetters}-`}</strong>
          <p>
            {passed ? (
              `Passing to ${nextPlayer}...`
            ) : (
              <>
                Any dictionary word.
                <br />
                No repeats!
              </>
            )}
          </p>
          <div className="corner-note">TIER {stemLetters.length >= 3 ? '3' : '2'}</div>
        </div>
        <div className="timer-area">
          <div>
            <span>{paused ? 'PAUSED' : 'TIME LEFT'}</span>
            <strong>{timeLeft.toFixed(1)}s</strong>
          </div>
          <div className="timer-track">
            <i style={{ width: `${(timeLeft / timerDuration) * 100}%` }} />
          </div>
        </div>
      </main>
      <div className="play-actions">
        <ArcadeButton
          tone="teal"
          className={passed ? 'pass-selected' : ''}
          onClick={passTurn}
        >
          {passed ? (
            <>
              VALID! PASSING TO {nextPlayer.toUpperCase()} <Icon name="check" size={16} />
            </>
          ) : (
            <>
              VALID / PASS TO NEXT <Icon name="arrow" size={16} />
            </>
          )}
        </ArcadeButton>
        <ArcadeButton tone="coral" onClick={onFail}>
          OLODO! / FAILED <Icon name="alert" size={16} />
        </ArcadeButton>
        <p>
          UP NEXT: <strong>{nextPlayer.toUpperCase()}</strong> <Icon name="arrow" size={12} />{' '}
          {afterNextPlayer.toUpperCase()}
        </p>
      </div>
    </div>
  )
}

function LocalPromptPlay({
  game,
  prompts,
  players,
  quickFireSeconds,
  onBack,
  onNavigate,
  onFail,
}: {
  game: PromptGameState
  prompts: CatalogPrompt[]
  players: string[]
  quickFireSeconds: number
  onBack: () => void
  onNavigate: (direction: number) => void
  onFail: (playerIndex: number, challenge: string) => void
}) {
  const availableCards = prompts.filter((c) => game.categories.includes(c.category))
  const card = availableCards[game.promptIndex % Math.max(1, availableCards.length)] ?? prompts[0]
  const [timeLeft, setTimeLeft] = useState(quickFireSeconds)
  const [paused, setPaused] = useState(false)
  const [choosingPlayer, setChoosingPlayer] = useState(false)

  useEffect(() => {
    setTimeLeft(quickFireSeconds)
  }, [game.promptIndex, quickFireSeconds])

  useEffect(() => {
    if (!game.timed || paused || timeLeft === 0 || choosingPlayer) return
    const timer = window.setInterval(
      () => setTimeLeft((value) => Math.max(0, value - 1)),
      1000,
    )
    return () => window.clearInterval(timer)
  }, [game.timed, paused, timeLeft, choosingPlayer])

  const catMeta = CATEGORY_META.find((c) => c.name === card?.category) ?? CATEGORY_META[0]

  return (
    <div className="game-screen play-screen prompt-play">
      <GameHeader title="CLASSIC DECK" back={onBack} />
      <div className="prompt-meta">
        <Sticker tone="teal">{(card?.category ?? 'Quick Fire').toUpperCase()}</Sticker>
        <span>
          #{String(game.promptIndex + 1).padStart(2, '0')} / {availableCards.length}
        </span>
      </div>
      <main className="prompt-play-main">
        <article className="big-prompt-card">
          <Sticker>{card?.playStyle ?? 'INDIVIDUAL · 3 ANSWERS'}</Sticker>
          <div className="prompt-symbol">
            <Icon name={catMeta.icon} size={22} />
          </div>
          <h2>{card?.prompt ?? 'Name three animals that live in water.'}</h2>
          <div className="prompt-helper">
            <strong>HOW TO PLAY</strong>
            <p>{card?.helper ?? 'Answer before the countdown hits zero!'}</p>
          </div>
        </article>
        <button
          type="button"
          className={`countdown ${paused ? 'paused' : ''}`}
          onClick={() => setPaused(!paused)}
        >
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="43" />
            <circle
              className="progress"
              cx="50"
              cy="50"
              r="43"
              style={{
                strokeDasharray: `${(timeLeft / Math.max(1, quickFireSeconds)) * 270} 270`,
              }}
            />
          </svg>
          <div>
            <strong>{game.timed ? timeLeft : '∞'}</strong>
            <span>{paused ? 'PAUSED' : game.timed ? 'SECONDS' : 'CASUAL'}</span>
          </div>
        </button>
      </main>
      <div className="play-actions">
        <ArcadeButton tone="coral" onClick={() => setChoosingPlayer(true)}>
          <Icon name="alert" size={16} /> SOMEONE FAILED (OLODO!)
        </ArcadeButton>
        <div className="prev-next">
          <button type="button" onClick={() => onNavigate(-1)}>
            ← PREV
          </button>
          <span>TAP TIMER TO PAUSE</span>
          <button type="button" onClick={() => onNavigate(1)}>
            NEXT →
          </button>
        </div>
      </div>
      {choosingPlayer && (
        <div className="player-picker">
          <div>
            <header>
              <span>
                <Sticker tone="pink">ASSIGN STRIKE</Sticker>
                <h3>Who failed?</h3>
              </span>
              <button
                type="button"
                onClick={() => setChoosingPlayer(false)}
                aria-label="Close picker"
              >
                <Icon name="close" size={16} />
              </button>
            </header>
            {players.map((player, index) => (
              <button
                type="button"
                key={player}
                onClick={() => onFail(index, card?.prompt ?? 'Prompt challenge')}
              >
                <span>{player.slice(0, 1).toUpperCase()}</span>
                <strong>{player}</strong>
                <small>{strikeCount(game.scores[index] || 0)}</small>
                <Icon name="chevron" size={16} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function LocalFailureScreen({
  player,
  strikes,
  threshold,
  challenge,
  forfeits,
  onContinue,
}: {
  player: string
  strikes: number
  threshold: number
  challenge: string
  forfeits: string[]
  onContinue: () => void
}) {
  const [rerollIdx, setRerollIdx] = useState(0)
  const remainingStrikes = Math.max(0, threshold - strikes)
  const forfeitCopy =
    forfeits[rerollIdx % Math.max(1, forfeits.length)] ??
    'Do your most dramatic soap-opera gasp for 5 seconds.'

  return (
    <div className="game-screen failure-bg">
      <div className="failure-pattern">OLODO! OLODO! OLODO!</div>
      <div className="failure-sheet">
        <div className="hazard" />
        <div className="alert-icon">!</div>
        <Sticker tone="pink">OLODO ALERT</Sticker>
        <h2>
          {player.toUpperCase()} CHOKED
          <br />
          <em>{challenge}</em>
        </h2>
        <div className="strike-visual">
          {Array.from({ length: threshold }, (_, index) => (
            <span className={index >= strikes ? 'empty' : ''} key={index}>
              {index < strikes ? '×' : '○'}
            </span>
          ))}
        </div>
        <p className="elimination-copy">
          {remainingStrikes > 0 ? (
            <>
              <strong>
                {remainingStrikes === 1
                  ? 'ONE MORE STRIKE'
                  : `${remainingStrikes} STRIKES LEFT`}
              </strong>{' '}
              before you’re eliminated!
            </>
          ) : (
            <>
              <strong>{strikeCount(threshold)}</strong> — you’re officially an Olodo!
            </>
          )}
        </p>
        <div className="forfeit-box">
          <span>INSTANT SAFE FORFEIT</span>
          <p>{forfeitCopy}</p>
          <button type="button" onClick={() => setRerollIdx((x) => x + 1)}>
            <Icon name="refresh" size={12} /> RE-ROLL FORFEIT
          </button>
        </div>
        <ArcadeButton tone="teal" onClick={onContinue}>
          FORFEIT COMPLETE / NEXT PLAYER <Icon name="arrow" size={16} />
        </ArcadeButton>
        <button type="button" className="skip-link" onClick={onContinue}>
          Skip Forfeit (Safe Play)
        </button>
      </div>
    </div>
  )
}

function LocalVictoryScreen({
  game,
  onRematch,
  onChangeMode,
}: {
  game: WordGameState
  onRematch: () => void
  onChangeMode: () => void
}) {
  const winnerIndex = game.eliminated.findIndex((v) => !v)
  const safeWinnerIndex = winnerIndex >= 0 ? winnerIndex : 0
  const winner = game.players[safeWinnerIndex]
  const ranking = [
    ...game.players.map((player, index) => ({
      player,
      index,
      strikes: game.strikes[index],
      eliminatedAt: game.eliminatedOrder.indexOf(index),
    })),
  ].sort((a, b) => b.strikes - a.strikes || a.eliminatedAt - b.eliminatedAt)

  return (
    <div className="game-screen victory-screen">
      <div className="confetti">
        ✦ <i>▰</i> ● <b>✦</b> ▰ <i>●</i>
      </div>
      <Sticker tone="yellow">GAME COMPLETE</Sticker>
      <div className="trophy">
        <Icon name="crown" size={32} />
      </div>
      <h2>
        ULTIMATE
        <br />
        <em>SURVIVOR</em>
      </h2>
      <div className="winner-name">
        <span>{winner.toUpperCase()}</span>
        <small>IS SAFE!</small>
      </div>
      <section className="leaderboard">
        <h3>
          HALL OF SHAME <span>FINAL RANKING</span>
        </h3>
        {ranking.map((result, index) => (
          <div
            className={result.index === safeWinnerIndex ? 'winner-row' : ''}
            key={result.player}
          >
            <b>{index + 1}</b>
            <i>
              {result.index === safeWinnerIndex ? (
                <Icon name="crown" size={15} />
              ) : index === 0 ? (
                <Icon name="jester" size={15} />
              ) : (
                '×'
              )}
            </i>
            <span>
              <strong>{result.player}</strong>
              <small>
                {result.index === safeWinnerIndex
                  ? 'WINNER'
                  : `${strikeCount(result.strikes)}${index === 0 ? ' · CHIEF OLODO' : ''}`}
              </small>
            </span>
            {result.index === safeWinnerIndex && <Sticker tone="teal">SAFE</Sticker>}
          </div>
        ))}
      </section>
      <ArcadeButton onClick={onRematch}>
        <Icon name="refresh" size={16} /> REMATCH (SAME PLAYERS)
      </ArcadeButton>
      <button type="button" className="change-mode" onClick={onChangeMode}>
        CHANGE MODE / DECK
      </button>
    </div>
  )
}

function RulesDrawer({ close }: { close: () => void }) {
  return (
    <div className="drawer-overlay" onClick={close}>
      <aside className="rules-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-grab" />
        <header>
          <div>
            <Sticker tone="yellow">HOW TO PLAY</Sticker>
            <h2>The Golden Rules</h2>
          </div>
          <button type="button" onClick={close} aria-label="Close rules">
            <Icon name="close" size={16} />
          </button>
        </header>
        <div className="golden-rule">
          <span>01</span>
          <div>
            <strong>THE GROUP IS THE JUDGE</strong>
            <p>
              Pass one phone clockwise OR link 2–10 phones with a 4-letter Room Code for secret
              roles, hot-potato Bomb Link, and Jury Remotes.
            </p>
          </div>
        </div>
        <div className="rule-grid">
          <div>
            <span>02</span>
            <strong>LINKED SECRET ROLES</strong>
            <p>
              In Fake Olodo &amp; Fib &amp; Flame, hide your screen! Each phone receives its own
              role-redacted payload.
            </p>
          </div>
          <div>
            <span>03</span>
            <strong>STRIKES &amp; FORFEITS</strong>
            <p>
              Freeze, misfire, or get caught bluffing and you take a strike plus a safe forfeit.
            </p>
          </div>
        </div>
        <div className="safe-code">
          <h3>SAFE-PLAY CODE OF HONOR</h3>
          <ul>
            <li>
              <Icon name="check" size={14} /> Every forfeit is 100% voluntary
            </li>
            <li>
              <Icon name="check" size={14} /> No powder, mess, or property damage
            </li>
            <li>
              <Icon name="check" size={14} /> Never pressure anyone to drink
            </li>
          </ul>
        </div>
        <ArcadeButton onClick={close}>
          GOT IT — LET’S PLAY <Icon name="arrow" size={16} />
        </ArcadeButton>
      </aside>
    </div>
  )
}
