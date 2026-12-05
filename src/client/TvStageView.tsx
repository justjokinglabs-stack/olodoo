'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArcadeButton,
  Icon,
  LINKED_MODE_CATALOG,
  RoomCodeMatrixSvg,
  Sticker,
} from './ArcadePrimitives'
import { playArcadeSfx } from './arcadeAudio'
import { roomCodeFromPath } from './routes'
import { fetchWithTimeout } from './roomSync'
import type { ProjectedRoomState } from '@/shared/contract/types'

const tokenKey = (code: string) => `olodo.viewer.${code}`
const minting = new Map<string, Promise<string | null>>()

/** The TV's viewer token for a room: reused from localStorage, else minted (a room allows 2 TVs). */
export async function obtainViewerToken(code: string): Promise<string | null> {
  try {
    const saved = window.localStorage.getItem(tokenKey(code))
    if (saved) return saved
  } catch {
    // storage blocked: mint a fresh one below
  }
  // Callers that ask while a mint is out share it, so one TV never takes both TV slots.
  let pending = minting.get(code)
  if (!pending) {
    pending = mintViewerToken(code).finally(() => minting.delete(code))
    minting.set(code, pending)
  }
  return pending
}

async function mintViewerToken(code: string): Promise<string | null> {
  const res = await fetchWithTimeout(`/api/rooms/${encodeURIComponent(code)}/viewers`, { method: 'POST' })
  if (!res.ok) return null
  const { viewerToken } = (await res.json()) as { viewerToken?: string }
  if (!viewerToken) return null
  try {
    window.localStorage.setItem(tokenKey(code), viewerToken)
  } catch {
    // keeps working until the page reloads
  }
  return viewerToken
}

export function TvStageView({
  initialRoomCode,
  codeFromUrl = false,
  audioEnabled,
  onLaunchDemoParty,
}: {
  initialRoomCode: string | null
  /** On the /tv/ABCD page (P2.17): watch the room in the address, and keep the address on the room watched. */
  codeFromUrl?: boolean
  audioEnabled: boolean
  /** The studio lab's demo button; real TVs have none. */
  onLaunchDemoParty?: () => void
}) {
  const [codeInput, setCodeInput] = useState(initialRoomCode ?? '')
  const [watchingCode, setWatchingCode] = useState(initialRoomCode ?? '')
  const [room, setRoom] = useState<ProjectedRoomState | null>(null)
  const [muted, setMuted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const prevStatusRef = useRef<string>('')
  const prevGhostIdRef = useRef<string>('')

  useEffect(() => {
    const code = codeFromUrl ? roomCodeFromPath(window.location.pathname) : initialRoomCode
    if (code) {
      setCodeInput(code)
      setWatchingCode(code)
    }
  }, [initialRoomCode, codeFromUrl])

  useEffect(() => {
    const path = `/tv/${watchingCode}`
    if (codeFromUrl && watchingCode && path !== window.location.pathname) {
      window.history.replaceState(null, '', path)
    }
  }, [codeFromUrl, watchingCode])

  // One poll at a time, as on the phones (PlayerDeviceFrame).
  const pollInFlight = useRef(false)
  const fetchStage = useCallback(
    async (targetCode: string) => {
      if (!targetCode || pollInFlight.current) return
      pollInFlight.current = true
      try {
        const token = await obtainViewerToken(targetCode)
        if (!token) {
          setError(`Could not attach to room ${targetCode}. It may have 2 TV screens already, or be gone.`)
          return
        }
        const res = await fetchWithTimeout(`/api/rooms/${encodeURIComponent(targetCode)}/stage`, {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) {
          if (res.status === 401) {
            // Removed by the host: forget the token; WATCH asks for a new one.
            try {
              window.localStorage.removeItem(tokenKey(targetCode))
            } catch {
              // nothing to clear
            }
            setWatchingCode('')
            setRoom(null)
            setError('The host removed this TV screen. Press WATCH to reconnect.')
            return
          }
          setError(res.status === 410 ? 'This room has ended.' : `Room ${targetCode} not found.`)
          return
        }
        const data = (await res.json()) as { room?: ProjectedRoomState }
        if (data.room) {
          setError(null)
          setRoom(data.room)
          if (prevStatusRef.current && prevStatusRef.current !== data.room.status) {
            if (data.room.status === 'forfeit') {
              playArcadeSfx('strike', { muted, enabled: audioEnabled })
            } else if (data.room.status === 'victory') {
              playArcadeSfx('victory', { muted, enabled: audioEnabled })
            }
          }
          prevStatusRef.current = data.room.status
          const topGhost = data.room.ghostFeed[0]?.id ?? ''
          if (topGhost && prevGhostIdRef.current && topGhost !== prevGhostIdRef.current) {
            playArcadeSfx('heckle', { muted, enabled: audioEnabled })
          }
          prevGhostIdRef.current = topGhost
        }
      } catch {
        // Retry on next tick
      } finally {
        pollInFlight.current = false
      }
    },
    [audioEnabled, muted],
  )

  useEffect(() => {
    if (!watchingCode) return
    void fetchStage(watchingCode)
    const timer = window.setInterval(() => void fetchStage(watchingCode), 1000)
    return () => window.clearInterval(timer)
  }, [watchingCode, fetchStage])

  const modeMeta =
    LINKED_MODE_CATALOG.find((m) => m.id === room?.activeMode) ?? LINKED_MODE_CATALOG[0]

  return (
    <div className="tv-stage-shell">
      <header className="tv-stage-header">
        <div className="tv-brand">
          <Sticker tone="yellow">BIG SCREEN SPECTATOR</Sticker>
          <h1>
            OLODO <em>TV STAGE</em>
          </h1>
        </div>

        <div className="tv-room-Connect">
          <input
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            maxLength={6}
            placeholder="ROOM CODE"
            aria-label="Room code to spectate"
          />
          <button
            type="button"
            className="tv-watch-btn"
            onClick={() => codeInput.trim().length >= 4 && setWatchingCode(codeInput.trim().toUpperCase())}
          >
            <Icon name="tv" size={14} /> WATCH
          </button>
          <button
            type="button"
            className={`tv-mute-btn ${muted ? 'muted' : ''}`}
            onClick={() => setMuted(!muted)}
            aria-label={muted ? 'Unmute TV audio' : 'Mute TV audio'}
          >
            <Icon name="volume" size={15} /> {muted ? 'MUTED' : 'SFX ON'}
          </button>
        </div>
      </header>

      {!room ? (
        <div className="tv-empty-card">
          <Sticker tone="teal">NO ROOM CONNECTED</Sticker>
          <h2>
            Type the Room Code from the host's phone above
            {onLaunchDemoParty ? ', or launch a 3-Phone Demo!' : '.'}
          </h2>
          {error && <p className="coral-text">{error}</p>}
          {onLaunchDemoParty && (
            <ArcadeButton tone="amber" onClick={onLaunchDemoParty} className="tv-cta-narrow">
              LAUNCH 3-PHONE LINKED DEMO <Icon name="bolt" size={16} />
            </ArcadeButton>
          )}
        </div>
      ) : (
        <div className="tv-stage-grid">
          <section className="tv-main-arena">
            <div className="tv-arena-top">
              <Sticker tone="teal">
                {modeMeta.title.toUpperCase()} · ROUND {room.round}
              </Sticker>
              <span className="tv-status-pill">{room.status.toUpperCase()}</span>
            </div>

            {room.status === 'lobby' && (
              <div className="tv-lobby-hero">
                <RoomCodeMatrixSvg value={room.roomCode} sizePx={184} />
                <div>
                  <span className="room-eyebrow">SCAN WITH CAMERA OR ENTER CODE</span>
                  <strong className="tv-giant-code">{room.roomCode}</strong>
                  <p>
                    {room.players.length} devices connected · Waiting for Host to start{' '}
                    <strong>{modeMeta.title}</strong>!
                  </p>
                </div>
              </div>
            )}

            {room.status === 'forfeit' && room.forfeit && (
              <div className="tv-forfeit-arena">
                <Sticker tone="pink">OLODO ALERT · SAFE FORFEIT</Sticker>
                <h2>{room.forfeit.failingNames.join(' & ').toUpperCase()} CHOKED!</h2>
                <p className="tv-sub-challenge">{room.forfeit.challenge}</p>
                <div className="tv-forfeit-prompt">{room.forfeit.forfeitPrompt}</div>
              </div>
            )}

            {room.status === 'victory' && (
              <div className="tv-forfeit-arena">
                <Sticker tone="yellow">GAME COMPLETE</Sticker>
                <h2>HALL OF SHAME CROWNED!</h2>
                <p className="tv-sub-challenge">
                  Check the right-hand scoreboard for final Survivor &amp; Chief Olodo rankings!
                </p>
              </div>
            )}

            {room.status === 'playing' && room.modeState.kind === 'fake_olodo' && (
              <div className="tv-mode-arena">
                <div className="tv-prompt-banner">
                  <small>CATEGORY HINT (SECRET PHRASE HIDDEN ON TV)</small>
                  <h2>{room.modeState.categoryHint}</h2>
                  <p>{room.modeState.promptText}</p>
                </div>
                {room.modeState.phase === 'reveal' ? (
                  <div className="tv-forfeit-prompt">
                    <strong>{room.modeState.outcomeSummary}</strong> — Secret was{' '}
                    <code>{room.modeState.secretWord}</code>
                  </div>
                ) : (
                  <div className="tv-cards-grid">
                    {room.players
                      .filter((p) => !p.eliminated)
                      .map((p) => {
                        const votesAgainst = room.modeState.kind === 'fake_olodo'
                          ? (room.modeState.voteCounts?.[p.id] ?? 0)
                          : 0
                        const clue =
                          room.modeState.kind === 'fake_olodo'
                            ? room.modeState.clues[p.id]
                            : undefined
                        return (
                          <div key={p.id} className="tv-clue-card">
                            <header>
                              <strong>{p.name}</strong>
                              {votesAgainst > 0 && (
                                <Sticker tone="pink">{votesAgainst} VOTES</Sticker>
                              )}
                            </header>
                            <p>{clue ? `“${clue}”` : 'Thinking of a clue...'}</p>
                          </div>
                        )
                      })}
                  </div>
                )}
              </div>
            )}

            {room.status === 'playing' && room.modeState.kind === 'bomb_link' && (
              <div className="tv-mode-arena">
                <div className="tv-prompt-banner">
                  <small>{room.modeState.categoryHint}</small>
                  <h2>{room.modeState.promptText}</h2>
                </div>
                <div className="tv-cards-grid">
                  {room.players
                    .filter((p) => !p.eliminated)
                    .map((p) => {
                      const holding =
                        room.modeState.kind === 'bomb_link' && room.modeState.holderId === p.id
                      return (
                        <div
                          key={p.id}
                          className={`tv-clue-card ${holding ? 'tv-bomb-holder' : ''}`}
                        >
                          <header>
                            <strong>{p.name}</strong>
                            {holding && <Sticker tone="pink">HOLDING BOMB!</Sticker>}
                          </header>
                          <p>{holding ? 'SHOUT & FLING NOW!' : 'Safe — ready to Call Cap'}</p>
                        </div>
                      )
                    })}
                </div>
              </div>
            )}

            {room.status === 'playing' && room.modeState.kind === 'hivemind' && (
              <div className="tv-mode-arena">
                <div className="tv-prompt-banner">
                  <small>{room.modeState.categoryHint}</small>
                  <h2>{room.modeState.promptText}</h2>
                </div>
                {room.modeState.phase === 'input' ? (
                  <div className="tv-forfeit-prompt">
                    {room.modeState.lockedPlayerIds.length} /{' '}
                    {room.players.filter((p) => !p.eliminated).length} PHONES LOCKED IN!
                  </div>
                ) : (
                  <div className="tv-cards-grid">
                    {room.modeState.clusters.map((c) => (
                      <div
                        key={c.normalized}
                        className={`tv-clue-card ${c.isSafeMajority ? '' : 'tv-bomb-holder'}`}
                      >
                        <header>
                          <strong>{c.label}</strong>
                          <Sticker tone={c.isSafeMajority ? 'teal' : 'pink'}>
                            {c.isSafeMajority ? 'HIVEMIND SAFE' : 'LONE OLODO'}
                          </Sticker>
                        </header>
                        <p>
                          {c.playerIds
                            .map((id) => room.players.find((p) => p.id === id)?.name ?? 'Player')
                            .join(', ')}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {room.status === 'playing' && room.modeState.kind === 'fib_flame' && (
              <div className="tv-mode-arena">
                <div className="tv-prompt-banner">
                  <small>{room.modeState.categoryHint}</small>
                  <h2>{room.modeState.promptText}</h2>
                </div>
                {room.modeState.phase === 'write_bluff' ? (
                  <div className="tv-forfeit-prompt">
                    WRITING SECRET BLUFFS: {room.modeState.submittedPlayerIds.length} /{' '}
                    {room.players.filter((p) => !p.eliminated).length} LOCKED
                  </div>
                ) : (
                  <div className="tv-cards-grid">
                    {room.modeState.options.map((opt, idx) => (
                      <div key={opt.optionId} className="tv-clue-card">
                        <header>
                          <strong>CARD {String.fromCharCode(65 + idx)}</strong>
                          {room.modeState.kind === 'fib_flame' &&
                            room.modeState.phase === 'reveal' && (
                            <Sticker tone={opt.isTruth ? 'teal' : 'yellow'}>
                              {opt.isTruth
                                ? 'REAL TRUTH'
                                : `${room.players.find((p) => p.id === opt.authorId)?.name ?? 'Player'}'s Bluff`}
                            </Sticker>
                          )}
                        </header>
                        <p>{opt.text}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {room.status === 'playing' &&
              (room.modeState.kind === 'crossfire' ||
                room.modeState.kind === 'word_jury' ||
                room.modeState.kind === 'prompt_jury') && (
                <div className="tv-mode-arena">
                  <div className="tv-prompt-banner">
                    <small>
                      {room.modeState.kind === 'crossfire'
                        ? room.modeState.categoryHint
                        : room.modeState.stemOrCategory}
                    </small>
                    <h2>
                      {room.modeState.kind === 'crossfire'
                        ? `CLEARED ${room.modeState.clearedCount} / ${room.modeState.totalDirectives} DIRECTIVES`
                        : room.modeState.challengeTitle}
                    </h2>
                    <p>
                      {room.modeState.kind === 'crossfire'
                        ? room.modeState.lastEvent
                        : room.modeState.helperText}
                    </p>
                  </div>
                </div>
              )}
          </section>

          <aside className="tv-side-rail">
            <div className="tv-join-mini">
              <RoomCodeMatrixSvg value={room.roomCode} sizePx={82} />
              <div>
                <span>JOIN ROOM</span>
                <strong>{room.roomCode}</strong>
                <small>Scan camera QR</small>
              </div>
            </div>

            <div className="tv-scoreboard">
              <h3>LIVE STANDINGS</h3>
              {room.players.map((p) => {
                const isAfk = !p.isBot && room.serverNow - p.lastSeenAt > 12000
                return (
                  <div key={p.id} className="tv-player-row">
                    <span className={`avatar-dot ${p.color}`}>
                      {p.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div>
                      <strong>
                        {p.name} {p.isBot ? '[AI]' : ''} {p.isHost ? '♛' : ''}
                      </strong>
                      <small>
                        {p.eliminated
                          ? 'GHOST JURY'
                          : isAfk
                            ? 'AFK'
                            : `${p.strikes}/${room.strikeThreshold} STRIKES`}
                      </small>
                    </div>
                    <b>{p.score} PTS</b>
                  </div>
                )
              })}
            </div>

            <div className="tv-ghost-feed">
              <h3>
                <Icon name="ghost" size={14} /> GHOST JURY &amp; HECKLES
              </h3>
              {room.ghostFeed.length === 0 ? (
                <p className="tv-empty-note">Eliminated players can beam live heckles here!</p>
              ) : (
                room.ghostFeed.map((item) => (
                  <div key={item.id} className="tv-heckle-pill">
                    <strong>{item.senderName}:</strong> <span>{item.label}</span>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
