'use client'

import { useEffect, useRef, useState } from 'react'
import {
  ArcadeButton,
  Icon,
  LINKED_MODE_CATALOG,
  RoomCodeMatrixSvg,
  Sticker,
  strikeCount,
} from './ArcadePrimitives'
import { canSeatAct } from '@/shared/game/actionRules'
import { playArcadeSfx } from './arcadeAudio'
import { joinUrl } from './routes'
import { STRIKE_THRESHOLD_OPTIONS } from '@/shared/game/gameLimits'
import type {
  LinkedGameMode,
  ProjectedBombLinkState,
  ProjectedCrossfireState,
  ProjectedFakeOlodoState,
  ProjectedFibFlameState,
  ProjectedHivemindState,
  ProjectedJuryModeState,
  ProjectedRoomState,
} from '@/shared/contract/types'

/** Same rule the engine applies (ACTION_RULES): hide buttons this seat would only get an error from. */
function seatCan(room: ProjectedRoomState, type: string) {
  const seat = room.players.find((p) => p.id === room.myPlayerId)
  return canSeatAct(room, { id: room.myPlayerId, isHost: room.hostPlayerId === room.myPlayerId, eliminated: seat?.eliminated }, type)
}

/** Shown where a host-only button would be. */
function WaitingForHost() {
  return <div className="jury-watch-pill">WAITING FOR THE HOST...</div>
}

/** Shown to an eliminated seat where a play button would be (the engine rejects ghosts' moves). */
function GhostWatching() {
  return <div className="jury-watch-pill">YOU’RE OUT THIS MATCH — WATCH AND HECKLE ABOVE!</div>
}

function usePhaseCountdown(phaseEndsAt: number | undefined, serverNow: number) {
  const [secondsLeft, setSecondsLeft] = useState(0)

  useEffect(() => {
    if (!phaseEndsAt) {
      setSecondsLeft(0)
      return
    }
    const offset = serverNow - Date.now()
    const update = () => {
      const remainingMs = Math.max(0, phaseEndsAt - (Date.now() + offset))
      setSecondsLeft(remainingMs / 1000)
    }
    update()
    const timer = window.setInterval(update, 100)
    return () => window.clearInterval(timer)
  }, [phaseEndsAt, serverNow])

  return secondsLeft
}

export function PartyHubScreen({
  defaultName,
  prefilledCode,
  busy,
  error,
  onBack,
  onHost,
  onJoin,
}: {
  defaultName: string
  prefilledCode: string
  busy: boolean
  error: string | null
  onBack: () => void
  onHost: (playerName: string, mode: LinkedGameMode) => void
  onJoin: (playerName: string, roomCode: string) => void
}) {
  const [tab, setTab] = useState<'host' | 'join'>(prefilledCode ? 'join' : 'host')
  const [nickname, setNickname] = useState(defaultName)
  const [roomCode, setRoomCode] = useState(prefilledCode)
  const [selectedMode, setSelectedMode] = useState<LinkedGameMode>('fake_olodo')

  useEffect(() => {
    if (prefilledCode) {
      setRoomCode(prefilledCode)
      setTab('join')
    }
  }, [prefilledCode])

  return (
    <div className="game-screen scroll-screen">
      <header className="game-header">
        <button className="icon-tile" onClick={onBack} aria-label="Back to modes">
          <Icon name="back" size={16} />
        </button>
        <div className="mini-logo">
          PARTY <span>LINK</span>
        </div>
        <span className="header-spacer" />
      </header>

      <div className="setup-body">
        <Sticker tone="teal">MULTI-DEVICE UPRISING</Sticker>
        <h2 className="party-hero-h2">
          Link Phones.
          <br />
          <em>Double Chaos.</em>
        </h2>
        <p className="party-subcopy">
          Secret roles, live bomb flinging, simultaneous bluffs &amp; jury buzzers across 2–10 phones.
        </p>

        <div className="party-tab-switch">
          <button
            type="button"
            className={tab === 'host' ? 'active' : ''}
            onClick={() => setTab('host')}
          >
            <strong>HOST ROOM</strong>
            <small>GET 4-CHAR CODE</small>
          </button>
          <button
            type="button"
            className={tab === 'join' ? 'active' : ''}
            onClick={() => setTab('join')}
          >
            <strong>JOIN ROOM</strong>
            <small>ENTER FRIEND CODE</small>
          </button>
        </div>

        <label className="party-field-label">
          YOUR NICKNAME
          <input
            className="party-text-input"
            maxLength={18}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="e.g. Tobi"
          />
        </label>

        {tab === 'join' ? (
          <div className="party-join-panel">
            <label className="party-field-label">
              4-LETTER ROOM CODE
              <input
                className="party-code-input"
                maxLength={6}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="K7X9"
              />
            </label>
            {error && <div className="party-error-pill">{error}</div>}
            <ArcadeButton
              tone="teal"
              disabled={busy || !nickname.trim() || roomCode.trim().length < 4}
              onClick={() => onJoin(nickname.trim(), roomCode.trim())}
            >
              {busy ? 'LINKING DEVICE...' : 'JOIN LINKED ROOM'} <Icon name="link" size={16} />
            </ArcadeButton>
          </div>
        ) : (
          <div className="party-host-panel">
            <div className="party-field-label">STARTING PARTY GAME</div>
            <div className="linked-mode-picker">
              {LINKED_MODE_CATALOG.map((mode) => (
                <button
                  type="button"
                  key={mode.id}
                  className={`linked-mode-item ${selectedMode === mode.id ? 'selected' : ''}`}
                  onClick={() => setSelectedMode(mode.id)}
                >
                  <span className={`linked-mode-icon ${mode.tone}`}>
                    <Icon name={mode.icon} size={17} />
                  </span>
                  <div>
                    <div className="linked-mode-row">
                      <strong>{mode.title}</strong>
                      <small>{mode.badge}</small>
                    </div>
                    <p>{mode.summary}</p>
                  </div>
                </button>
              ))}
            </div>
            {error && <div className="party-error-pill">{error}</div>}
            <ArcadeButton
              tone="amber"
              disabled={busy || !nickname.trim()}
              onClick={() => onHost(nickname.trim(), selectedMode)}
            >
              {busy ? 'CREATING ROOM...' : 'CREATE PARTY ROOM'} <Icon name="arrow" size={16} />
            </ArcadeButton>
          </div>
        )}
      </div>
    </div>
  )
}

export function LinkedRoomScreen({
  room,
  busy,
  error,
  audioEnabled = true,
  onAction,
  onLeaveRoom,
  onOpenTvStage,
}: {
  room: ProjectedRoomState
  busy: boolean
  error: string | null
  audioEnabled?: boolean
  onAction: (type: string, payload?: Record<string, unknown>) => void
  onLeaveRoom: () => void
  onOpenTvStage?: (roomCode: string) => void
}) {
  const [showQr, setShowQr] = useState(false)
  const [copied, setCopied] = useState(false)
  const [muted, setMuted] = useState(false)
  const me = room.players.find((p) => p.id === room.myPlayerId) ?? room.players[0]
  const isHost = room.hostPlayerId === room.myPlayerId
  const prevStatusRef = useRef(room.status)
  const prevBombHolderRef = useRef<string | null>(null)
  const prevGhostIdRef = useRef<string>('')

  // Trigger Web Audio + Haptic feedback on room state transitions
  useEffect(() => {
    if (prevStatusRef.current !== room.status) {
      if (room.status === 'forfeit') {
        playArcadeSfx('strike', { muted, enabled: audioEnabled })
      } else if (room.status === 'victory') {
        playArcadeSfx('victory', { muted, enabled: audioEnabled })
      } else if (room.status === 'playing' && prevStatusRef.current === 'lobby') {
        playArcadeSfx('pass', { muted, enabled: audioEnabled })
      }
      prevStatusRef.current = room.status
    }

    if (room.modeState.kind === 'bomb_link') {
      if (
        prevBombHolderRef.current !== room.modeState.holderId &&
        room.modeState.holderId === room.myPlayerId
      ) {
        playArcadeSfx('bomb_catch', { muted, enabled: audioEnabled })
      }
      prevBombHolderRef.current = room.modeState.holderId
    }

    const newestGhost = room.ghostFeed[0]?.id ?? ''
    if (newestGhost && prevGhostIdRef.current && newestGhost !== prevGhostIdRef.current) {
      playArcadeSfx('heckle', { muted, enabled: audioEnabled })
    }
    prevGhostIdRef.current = newestGhost
  }, [room, muted, audioEnabled])

  const copyInvite = async () => {
    const inviteUrl = joinUrl(window.location.origin, room.roomCode)
    await navigator.clipboard?.writeText(inviteUrl).catch(() => undefined)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  if (room.status === 'lobby') {
    const selectedMeta =
      LINKED_MODE_CATALOG.find((m) => m.id === room.activeMode) ?? LINKED_MODE_CATALOG[0]
    return (
      <div className="game-screen scroll-screen">
        <header className="game-header">
          <button className="icon-tile" onClick={onLeaveRoom} aria-label="Leave room">
            <Icon name="back" size={16} />
          </button>
          <div className="mini-logo">
            ROOM <span>{room.roomCode}</span>
          </div>
          <button className="mini-action" onClick={copyInvite}>
            <Icon name="share" size={13} /> {copied ? 'COPIED!' : 'INVITE'}
          </button>
        </header>

        <div className="setup-body">
          <div className="room-code-banner">
            <div>
              <span className="room-eyebrow">SCAN OR TYPE CODE ON OTHER PHONES</span>
              <strong className="room-big-code">{room.roomCode}</strong>
              <div className="room-banner-btns">
                <button type="button" onClick={() => setShowQr(!showQr)}>
                  <Icon name="qr" size={13} /> {showQr ? 'HIDE QR' : 'SHOW QR'}
                </button>
                <button type="button" onClick={copyInvite}>
                  <Icon name="link" size={13} /> {copied ? 'LINK COPIED' : 'COPY LINK'}
                </button>
                {onOpenTvStage && (
                  <button type="button" onClick={() => onOpenTvStage(room.roomCode)}>
                    <Icon name="tv" size={13} /> TV STAGE
                  </button>
                )}
              </div>
            </div>
            {showQr && <RoomCodeMatrixSvg value={room.roomCode} />}
          </div>

          <div className="lobby-section-head">
            <span>
              LINKED DEVICES ({room.players.length}/10)
            </span>
            {isHost && (
              <button
                type="button"
                className="tiny-pill-btn"
                onClick={() => onAction('ADD_DEMO_BOT')}
              >
                <Icon name="plus" size={12} /> ADD AI/SEAT
              </button>
            )}
          </div>

          {isHost && (
            <>
              <div className="lobby-section-head">
                <span>TV SCREENS ({room.viewers.length}/2)</span>
                <button
                  type="button"
                  className="tiny-pill-btn"
                  aria-pressed={room.locked}
                  onClick={() => onAction('TOGGLE_ROOM_LOCK')}
                >
                  {room.locked ? 'ROOM LOCKED · UNLOCK' : 'LOCK ROOM'}
                </button>
              </div>
              {room.viewers.map((v, i) => (
                <div key={v.id} className="roster-chip">
                  <div>
                    <strong>TV {i + 1}</strong>
                  </div>
                  <button
                    type="button"
                    className="kick-seat-btn"
                    onClick={() => onAction('REMOVE_VIEWER', { viewerId: v.id })}
                    aria-label={`Remove TV ${i + 1}`}
                    title={`Remove TV ${i + 1}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </>
          )}

          <div className="lobby-roster">
            {room.players.map((p) => {
              const isAfk = !p.isBot && room.serverNow - p.lastSeenAt > 12000
              return (
                <div
                  key={p.id}
                  className={`roster-chip ${p.id === room.myPlayerId ? 'me' : ''}`}
                >
                  <span className={`avatar-dot ${p.color}`}>
                    {p.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <strong>
                      {p.name} {p.isBot ? '[AI]' : p.id === room.myPlayerId ? '(YOU)' : ''}
                    </strong>
                    <small>
                      {p.isHost
                        ? 'HOST PHONE'
                        : isAfk
                          ? 'AFK · IDLE'
                          : p.isBot
                            ? 'AUTO AI BOT'
                            : p.isReady
                              ? 'READY'
                              : 'WAITING'}
                    </small>
                  </div>
                  {p.isHost ? (
                    <i className="host-crown">
                      <Icon name="crown" size={14} />
                    </i>
                  ) : (
                    isHost && (
                      <button
                        type="button"
                        className="kick-seat-btn"
                        onClick={() => onAction('REMOVE_PLAYER', { targetPlayerId: p.id })}
                        aria-label={`Remove ${p.name}`}
                        title={`Remove ${p.name}`}
                      >
                        ×
                      </button>
                    )
                  )}
                </div>
              )
            })}
          </div>

          <div className="lobby-section-head">
            <span>ACTIVE PARTY MODE</span>
            <Sticker tone={selectedMeta.tone === 'coral' ? 'pink' : selectedMeta.tone === 'teal' ? 'teal' : 'yellow'}>
              {selectedMeta.badge}
            </Sticker>
          </div>

          {isHost ? (
            <>
              <div className="lobby-mode-pills">
                {LINKED_MODE_CATALOG.map((m) => (
                  <button
                    type="button"
                    key={m.id}
                    className={room.activeMode === m.id ? 'active' : ''}
                    onClick={() => onAction('CONFIGURE_ROOM', { activeMode: m.id })}
                  >
                    <Icon name={m.icon} size={13} />
                    <span>{m.title}</span>
                  </button>
                ))}
              </div>
              <p className="lobby-mode-desc">{selectedMeta.summary}</p>

              <div className="lobby-section-head">
                <span>STRIKE LIMIT</span>
                <small>{strikeCount(room.strikeThreshold)} TO ELIMINATE</small>
              </div>
              <div className="strike-select compact">
                {STRIKE_THRESHOLD_OPTIONS.map((x) => (
                  <button
                    type="button"
                    key={x}
                    className={room.strikeThreshold === x ? 'selected' : ''}
                    onClick={() => onAction('CONFIGURE_ROOM', { strikeThreshold: x })}
                  >
                    <strong>{x}</strong>
                    <small>{x === 3 ? 'BEST' : x === 1 ? 'BRUTAL' : 'LIVES'}</small>
                  </button>
                ))}
              </div>

              {error && <div className="party-error-pill">{error}</div>}
              <ArcadeButton
                tone="teal"
                disabled={busy || room.players.length < 2}
                onClick={() => onAction('START_MATCH')}
              >
                START {selectedMeta.title.toUpperCase()} ({room.players.length}P){' '}
                <Icon name="arrow" size={16} />
              </ArcadeButton>
            </>
          ) : (
            <div className="guest-waiting-card">
              <strong>{selectedMeta.title.toUpperCase()}</strong>
              <p>{selectedMeta.summary}</p>
              <ArcadeButton
                tone={me?.isReady ? 'teal' : 'amber'}
                onClick={() => onAction('TOGGLE_READY')}
              >
                {me?.isReady ? 'READY! WAITING FOR HOST' : 'TAP WHEN READY'}{' '}
                <Icon name="check" size={16} />
              </ArcadeButton>
            </div>
          )}
        </div>
      </div>
    )
  }

  if (room.status === 'forfeit' && room.forfeit) {
    const isChoker = room.forfeit.failingPlayerIds.includes(room.myPlayerId)
    const primaryChoker =
      room.players.find((p) => p.id === room.forfeit?.failingPlayerIds[0]) ?? me
    const remaining = Math.max(0, room.strikeThreshold - (primaryChoker?.strikes ?? 1))

    return (
      <div className="game-screen failure-bg">
        <div className="failure-pattern">OLODO! OLODO! OLODO!</div>
        <div className="failure-sheet">
          <div className="hazard" />
          <div className="alert-icon">!</div>
          <Sticker tone="pink">{isChoker ? 'YOU CHOKED!' : 'ROOM OLODO ALERT'}</Sticker>
          <h2>
            {room.forfeit.failingNames.join(' & ').toUpperCase()}
            <br />
            <em>{room.forfeit.challenge}</em>
          </h2>
          <div className="strike-visual">
            {Array.from({ length: room.strikeThreshold }, (_, idx) => (
              <span
                className={idx >= (primaryChoker?.strikes ?? 1) ? 'empty' : ''}
                key={idx}
              >
                {idx < (primaryChoker?.strikes ?? 1) ? '×' : '○'}
              </span>
            ))}
          </div>
          <p className="elimination-copy">
            {remaining > 0 ? (
              <>
                <strong>
                  {remaining === 1 ? 'ONE MORE STRIKE' : `${remaining} STRIKES LEFT`}
                </strong>{' '}
                before elimination!
              </>
            ) : (
              <>
                <strong>{strikeCount(room.strikeThreshold)}</strong> — eliminated as an Olodo!
              </>
            )}
          </p>
          <div className="forfeit-box">
            <span>100% VOLUNTARY SAFE FORFEIT</span>
            <p>{room.forfeit.forfeitPrompt}</p>
            {seatCan(room, 'REROLL_FORFEIT') && (
              <button type="button" onClick={() => onAction('REROLL_FORFEIT')}>
                <Icon name="refresh" size={12} /> RE-ROLL SAFE FORFEIT
              </button>
            )}
          </div>
          {seatCan(room, 'RESOLVE_FORFEIT') ? (
            <>
              <ArcadeButton tone="teal" onClick={() => onAction('RESOLVE_FORFEIT')}>
                FORFEIT DONE · NEXT ROUND <Icon name="arrow" size={16} />
              </ArcadeButton>
              <button
                type="button"
                className="skip-link"
                onClick={() => onAction('RESOLVE_FORFEIT')}
              >
                Skip Forfeit (Safe Play Honor Code)
              </button>
            </>
          ) : (
            <div className="jury-watch-pill">
              WATCHING {room.forfeit.failingNames.join(', ').toUpperCase()} PERFORM FORFEIT...
            </div>
          )}
          {seatCan(room, 'RETURN_TO_LOBBY') && (
            <button type="button" className="skip-link" onClick={() => onAction('RETURN_TO_LOBBY')}>
              Back to lobby (switch game)
            </button>
          )}
        </div>
      </div>
    )
  }

  if (room.status === 'victory') {
    const survivors = room.players.filter((p) => !p.eliminated)
    const winner =
      survivors.sort((a, b) => b.score - a.score)[0] ??
      [...room.players].sort((a, b) => a.strikes - b.strikes || b.score - a.score)[0]
    const ranking = [...room.players].sort(
      (a, b) => b.strikes - a.strikes || a.score - b.score,
    )

    return (
      <div className="game-screen victory-screen">
        <Sticker tone="yellow">ROOM {room.roomCode} · COMPLETE</Sticker>
        <div className="trophy">
          <Icon name="crown" size={32} />
        </div>
        <h2>
          ULTIMATE
          <br />
          <em>SURVIVOR</em>
        </h2>
        <div className="winner-name">
          <span>{winner?.name.toUpperCase()}</span>
          <small>{winner?.score ?? 0} PTS</small>
        </div>
        <section className="leaderboard">
          <h3>
            HALL OF SHAME <span>STRIKES &amp; PTS</span>
          </h3>
          {ranking.map((p, idx) => (
            <div className={p.id === winner?.id ? 'winner-row' : ''} key={p.id}>
              <b>{idx + 1}</b>
              <i>
                {p.id === winner?.id ? (
                  <Icon name="crown" size={15} />
                ) : idx === 0 ? (
                  <Icon name="jester" size={15} />
                ) : (
                  '×'
                )}
              </i>
              <span>
                <strong>
                  {p.name} {p.id === room.myPlayerId ? '(YOU)' : ''}
                </strong>
                <small>
                  {strikeCount(p.strikes)} · {p.score} PTS
                  {idx === 0 && p.id !== winner?.id ? ' · CHIEF OLODO' : ''}
                </small>
              </span>
              {p.id === winner?.id && <Sticker tone="teal">SAFE</Sticker>}
            </div>
          ))}
        </section>
        {isHost ? (
          <>
            <ArcadeButton onClick={() => onAction('START_MATCH')}>
              <Icon name="refresh" size={16} /> REMATCH IN ROOM {room.roomCode}
            </ArcadeButton>
            <button
              type="button"
              className="change-mode"
              onClick={() => onAction('RETURN_TO_LOBBY')}
            >
              SWITCH LINKED PARTY GAME (KEEP PLAYERS)
            </button>
          </>
        ) : (
          <div className="jury-watch-pill">WAITING FOR HOST TO LAUNCH REMATCH...</div>
        )}
      </div>
    )
  }

  // === ACTIVE GAMEPLAY BY LINKED MODE ===
  return (
    <div className="game-screen play-screen scroll-screen">
      <header className="play-top compact">
        <Sticker tone="yellow">
          RM {room.roomCode} · R{room.round}
        </Sticker>
        <div className="mini-player-pill">
          <span>{me?.name.toUpperCase()}</span>
          <small>
            {me?.eliminated ? 'GHOST' : `${me?.strikes ?? 0}/${room.strikeThreshold}×`}
          </small>
        </div>
        <div>
          <button
            type="button"
            className={muted ? 'control-active' : ''}
            onClick={() => setMuted(!muted)}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          >
            <Icon name="volume" size={14} />
          </button>
          {isHost && (
            <button
              type="button"
              onClick={() => onAction('SKIP_AFK_PHASE')}
              aria-label="Skip AFK player or advance timer"
              title="Skip AFK / Advance Phase"
            >
              <Icon name="bolt" size={14} />
            </button>
          )}
          {isHost && (
            <button
              type="button"
              onClick={() => onAction('RETURN_TO_LOBBY')}
              aria-label="Return room to lobby"
              title="Back to Lobby"
            >
              <Icon name="menu" size={14} />
            </button>
          )}
        </div>
      </header>

      {me?.eliminated && (
        <div className="ghost-jury-console">
          <div className="ghost-jury-head">
            <Icon name="ghost" size={15} />
            <strong>GHOST OLODO JURY · SEND LIVE HECKLE</strong>
          </div>
          <div className="ghost-heckle-btns">
            {['PURE CAP!', 'CHOKING!', 'TOO SLOW!', 'PLOT TWIST!'].map((label) => (
              <button
                type="button"
                key={label}
                onClick={() => onAction('GHOST_HECKLE', { label })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {room.ghostFeed.length > 0 && (
        <div className="ghost-live-ticker">
          <Icon name="ghost" size={12} />
          <strong>{room.ghostFeed[0].senderName}:</strong>
          <span>{room.ghostFeed[0].label}</span>
        </div>
      )}

      {error && <div className="party-error-pill inline-err">{error}</div>}

      {room.modeState.kind === 'fake_olodo' && (
        <FakeOlodoView
          room={room}
          state={room.modeState}
          onAction={onAction}
        />
      )}
      {room.modeState.kind === 'bomb_link' && (
        <BombLinkView
          room={room}
          state={room.modeState}
          onAction={onAction}
        />
      )}
      {room.modeState.kind === 'hivemind' && (
        <HivemindView
          room={room}
          state={room.modeState}
          onAction={onAction}
        />
      )}
      {room.modeState.kind === 'fib_flame' && (
        <FibFlameView
          room={room}
          state={room.modeState}
          onAction={onAction}
        />
      )}
      {room.modeState.kind === 'crossfire' && (
        <CrossfireView
          room={room}
          state={room.modeState}
          onAction={onAction}
        />
      )}
      {(room.modeState.kind === 'word_jury' || room.modeState.kind === 'prompt_jury') && (
        <JuryModeView
          room={room}
          state={room.modeState}
          onAction={onAction}
        />
      )}
    </div>
  )
}

function FakeOlodoView({
  room,
  state,
  onAction,
}: {
  room: ProjectedRoomState
  state: ProjectedFakeOlodoState
  onAction: (type: string, payload?: Record<string, unknown>) => void
}) {
  const [hiddenCard, setHiddenCard] = useState(false)
  const [clueInput, setClueInput] = useState('')
  const timeLeft = usePhaseCountdown(state.phaseEndsAt, room.serverNow)
  const currentSpeakerId = state.speakerOrder[state.speakerIndex] ?? state.speakerOrder[0]
  const currentSpeaker = room.players.find((p) => p.id === currentSpeakerId)
  const isMySpeakerTurn = currentSpeakerId === room.myPlayerId
  const isImpostor = state.myRole === 'fake_olodo'

  return (
    <div className="linked-stage-body">
      <div className={`role-card ${isImpostor ? 'impostor' : 'innocent'} ${hiddenCard ? 'concealed' : ''}`}>
        <div className="role-card-top">
          <Sticker tone={isImpostor ? 'pink' : 'teal'}>
            {hiddenCard
              ? 'SCREEN HIDDEN'
              : isImpostor
                ? 'YOU ARE THE FAKE OLODO'
                : 'INNOCENT CIRCLE'}
          </Sticker>
          <button
            type="button"
            className="peek-btn"
            onClick={() => setHiddenCard(!hiddenCard)}
          >
            <Icon name="eye" size={13} /> {hiddenCard ? 'SHOW' : 'HIDE'}
          </button>
        </div>
        <div className="role-category">CATEGORY: {state.categoryHint}</div>
        {hiddenCard ? (
          <strong className="role-secret">TAP SHOW TO PEEK</strong>
        ) : isImpostor && !state.secretWord ? (
          <>
            <strong className="role-secret coral-text">BLEND IN &amp; BLUFF!</strong>
            <p>Listen to others’ clues, fake knowing the secret, and dodge the vote!</p>
          </>
        ) : (
          <>
            <strong className="role-secret">{state.secretWord}</strong>
            <p>{state.promptText}</p>
          </>
        )}
      </div>

      {state.phase === 'clue_circle' && (
        <div className="phase-box">
          <div className="phase-header">
            <span>
              SPEAKING NOW: <strong>{isMySpeakerTurn ? 'YOU' : currentSpeaker?.name.toUpperCase()}</strong>
            </span>
            <code>{timeLeft.toFixed(0)}s</code>
          </div>
          <div className="clue-feed">
            {room.players
              .filter((p) => !p.eliminated)
              .map((p) => (
                <div key={p.id} className="clue-chip">
                  <strong>{p.name}:</strong>{' '}
                  <span>{state.clues[p.id] ? `“${state.clues[p.id]}”` : 'Waiting...'}</span>
                </div>
              ))}
          </div>
          {state.clues[room.myPlayerId] ? (
            <div className="locked-status">✓ CLUE LOCKED — LISTENING TO CIRCLE</div>
          ) : !isMySpeakerTurn ? (
            // The engine takes clues in speaker order only, so nobody else gets a box to type in.
            <div className="locked-status">
              WAIT YOUR TURN — LISTEN TO {currentSpeaker?.name.toUpperCase() ?? 'THE SPEAKER'}
            </div>
          ) : (
            <div className="quick-clue-bar">
              <input
                value={clueInput}
                onChange={(e) => setClueInput(e.target.value)}
                placeholder="Say your clue aloud, or type it..."
                aria-label="Your clue"
                maxLength={40}
              />
              <button
                type="button"
                onClick={() => {
                  onAction('SUBMIT_CLUE', { clue: clueInput || 'Spoke aloud' })
                  setClueInput('')
                }}
              >
                DONE
              </button>
            </div>
          )}
          {seatCan(room, 'OPEN_VOTING') && (
            <button
              type="button"
              className="skip-link"
              onClick={() => onAction('OPEN_VOTING')}
            >
              Everyone spoke → Jump to Accusation Vote
            </button>
          )}
        </div>
      )}

      {state.phase === 'voting' && (
        <div className="phase-box">
          <div className="phase-header">
            <span>WHO IS THE FAKE OLODO?</span>
            <code>{timeLeft.toFixed(0)}s</code>
          </div>
          {!seatCan(room, 'CAST_VOTE') ? (
            <GhostWatching />
          ) : (
          <div className="vote-grid">
            {room.players
              .filter((p) => !p.eliminated)
              .map((p) => {
                const selected = state.myVoteTargetId === p.id
                return (
                  <button
                    type="button"
                    key={p.id}
                    disabled={p.id === room.myPlayerId}
                    className={`vote-tile ${selected ? 'selected' : ''}`}
                    onClick={() => onAction('CAST_VOTE', { targetPlayerId: p.id })}
                  >
                    <strong>{p.name}</strong>
                    <small>
                      {p.id === room.myPlayerId
                        ? 'YOU'
                        : state.clues[p.id]
                          ? `“${state.clues[p.id]}”`
                          : 'ACCUSE'}
                    </small>
                  </button>
                )
              })}
          </div>
          )}
        </div>
      )}

      {state.phase === 'last_stand' && (
        <div className="phase-box">
          <div className="phase-header">
            <span>FAKE OLODO CAUGHT! LAST STAND!</span>
            <code>{timeLeft.toFixed(0)}s</code>
          </div>
          {isImpostor ? (
            <>
              <p className="phase-sub">Guess the secret phrase right now to STEAL IMMUNITY:</p>
              <div className="vote-grid">
                {state.decoyOptions.map((opt) => (
                  <button
                    type="button"
                    key={opt}
                    className="vote-tile"
                    onClick={() => onAction('GUESS_SECRET', { guess: opt })}
                  >
                    <strong>{opt}</strong>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="locked-status">
              CAUGHT! FAKE OLODO HAS {timeLeft.toFixed(0)}s TO GUESS THE SECRET WORD...
            </div>
          )}
        </div>
      )}

      {state.phase === 'reveal' && (
        <div className="phase-box reveal-highlight">
          <Sticker tone="yellow">ROUND VERDICT</Sticker>
          <h4 className="reveal-title">{state.outcomeSummary}</h4>
          <p className="phase-sub">
            Secret Phrase: <strong>{state.secretWord}</strong>
          </p>
          {seatCan(room, 'CONFIRM_ROUND_OUTCOME') ? (
            <ArcadeButton tone="coral" onClick={() => onAction('CONFIRM_ROUND_OUTCOME')}>
              APPLY STRIKES &amp; CONTINUE <Icon name="arrow" size={16} />
            </ArcadeButton>
          ) : (
            <WaitingForHost />
          )}
        </div>
      )}
    </div>
  )
}

function BombLinkView({
  room,
  state,
  onAction,
}: {
  room: ProjectedRoomState
  state: ProjectedBombLinkState
  onAction: (type: string, payload?: Record<string, unknown>) => void
}) {
  const [word, setWord] = useState('')
  const hasBomb = state.holderId === room.myPlayerId
  const holder = room.players.find((p) => p.id === state.holderId)
  const targets = room.players.filter((p) => !p.eliminated && p.id !== room.myPlayerId)

  // Poll slightly faster when holding critical bomb so server fuse triggers right away
  return (
    <div className={`linked-stage-body ${hasBomb ? 'bomb-active-bg' : ''}`}>
      <div className={`bomb-card ${state.urgency} ${hasBomb ? 'holding' : ''}`}>
        <div className="bomb-badge-row">
          <Sticker tone={hasBomb ? 'pink' : 'yellow'}>{state.categoryHint}</Sticker>
          <span className="pass-pill-counter">{state.passCount} PASSES</span>
        </div>
        <div className={`bomb-orb ${state.urgency}`}>
          <Icon name="bomb" size={34} />
        </div>
        <h3>{hasBomb ? 'BOMB IS ON YOUR PHONE!' : `${holder?.name.toUpperCase()} HAS THE BOMB`}</h3>
        <p>{state.promptText}</p>
        {state.bouncedMessage && <div className="bounce-alert">{state.bouncedMessage}</div>}
      </div>

      {state.usedWords.length > 0 && (
        <div className="used-words-strip">
          <span>USED:</span>
          {state.usedWords.slice(-5).map((w) => (
            <code key={w}>{w}</code>
          ))}
        </div>
      )}

      {hasBomb ? (
        <div className="phase-box">
          <label className="party-field-label">
            SHOUT ALOUD OR TYPE WORD (NO REPEATS!)
            <input
              className="party-text-input"
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="Type word (optional) & tap target below!"
              maxLength={28}
            />
          </label>
          <div className="party-field-label">TAP A FRIEND TO FLING THE BOMB:</div>
          <div className="fling-grid">
            {targets.map((t) => (
              <button
                type="button"
                key={t.id}
                className="fling-target-btn"
                onClick={() => {
                  onAction('FLING_BOMB', { targetPlayerId: t.id, spokenWord: word })
                  setWord('')
                }}
              >
                <span className={`avatar-dot ${t.color}`}>{t.name.slice(0, 1).toUpperCase()}</span>
                <strong>FLING TO {t.name.toUpperCase()}</strong>
                <Icon name="arrow" size={14} />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="phase-box">
          <div className="locked-status">
            {state.lastSpokenWord
              ? `LAST PASS: “${state.lastSpokenWord}”`
              : 'BRACE YOURSELF — IT CAN FLY TO YOUR SCREEN ANY SECOND!'}
          </div>
          {state.previousHolderId && state.previousHolderId !== room.myPlayerId && seatCan(room, 'CALL_CAP') && (
            <ArcadeButton tone="coral" onClick={() => onAction('CALL_CAP')}>
              <Icon name="gavel" size={16} /> CALL CAP / INVALID PASS! ({state.capVoterIds.length})
            </ArcadeButton>
          )}
        </div>
      )}
    </div>
  )
}

function HivemindView({
  room,
  state,
  onAction,
}: {
  room: ProjectedRoomState
  state: ProjectedHivemindState
  onAction: (type: string, payload?: Record<string, unknown>) => void
}) {
  const [answer, setAnswer] = useState('')
  const timeLeft = usePhaseCountdown(state.phaseEndsAt, room.serverNow)
  const totalAlive = room.players.filter((p) => !p.eliminated).length

  return (
    <div className="linked-stage-body">
      <div className="hivemind-card">
        <Sticker tone="teal">{state.categoryHint}</Sticker>
        <h3>{state.promptText}</h3>
        {state.phase === 'input' && (
          <div className="timer-area compact-timer">
            <div>
              <span>MIND-MELD CUTOFF</span>
              <strong>{timeLeft.toFixed(1)}s</strong>
            </div>
            <div className="timer-track">
              <i style={{ width: `${Math.min(100, (timeLeft / 10) * 100)}%` }} />
            </div>
          </div>
        )}
      </div>

      {state.phase === 'input' ? (
        state.myAnswer ? (
          <div className="phase-box">
            <div className="locked-status">
              ✓ LOCKED “{state.myAnswer.toUpperCase()}” ({state.lockedPlayerIds.length}/{totalAlive}{' '}
              PHONES SYNCED)
            </div>
          </div>
        ) : !seatCan(room, 'SUBMIT_HIVEMIND') ? (
          <GhostWatching />
        ) : (
          <div className="phase-box">
            <div className="suggestion-pills">
              {state.quickSuggestions.map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => onAction('SUBMIT_HIVEMIND', { answer: s })}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="quick-clue-bar">
              <input
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={(e) =>
                  e.key === 'Enter' && answer.trim() && onAction('SUBMIT_HIVEMIND', { answer })
                }
                placeholder="Or type custom answer..."
                maxLength={28}
              />
              <button
                type="button"
                onClick={() => answer.trim() && onAction('SUBMIT_HIVEMIND', { answer })}
              >
                LOCK
              </button>
            </div>
          </div>
        )
      ) : (
        <div className="phase-box">
          <Sticker tone="yellow">HIVEMIND CLUSTERS</Sticker>
          <div className="cluster-list">
            {state.clusters.map((cluster) => (
              <div
                key={cluster.normalized}
                className={`cluster-row ${cluster.isSafeMajority ? 'safe' : 'outlier'}`}
              >
                <div>
                  <strong>{cluster.label}</strong>
                  <small>
                    {cluster.playerIds
                      .map((id) => room.players.find((p) => p.id === id)?.name ?? 'Player')
                      .join(', ')}
                  </small>
                </div>
                <Sticker tone={cluster.isSafeMajority ? 'teal' : 'pink'}>
                  {cluster.isSafeMajority ? `${cluster.playerIds.length} SAFE` : 'LONE OLODO'}
                </Sticker>
              </div>
            ))}
          </div>
          {seatCan(room, 'CONFIRM_ROUND_OUTCOME') ? (
            <ArcadeButton
              tone={state.loneOlodoIds.length > 0 ? 'coral' : 'teal'}
              onClick={() => onAction('CONFIRM_ROUND_OUTCOME')}
            >
              {state.loneOlodoIds.length > 0
                ? 'DEAL STRIKE TO LONE OLODO'
                : '100% HIVEMIND! NEXT ROUND'}{' '}
              <Icon name="arrow" size={16} />
            </ArcadeButton>
          ) : (
            <WaitingForHost />
          )}
        </div>
      )}
    </div>
  )
}

function FibFlameView({
  room,
  state,
  onAction,
}: {
  room: ProjectedRoomState
  state: ProjectedFibFlameState
  onAction: (type: string, payload?: Record<string, unknown>) => void
}) {
  const [bluff, setBluff] = useState('')
  const timeLeft = usePhaseCountdown(state.phaseEndsAt, room.serverNow)
  const totalAlive = room.players.filter((p) => !p.eliminated).length

  return (
    <div className="linked-stage-body">
      <div className="fib-prompt-card">
        <div className="role-card-top">
          <Sticker tone="pink">{state.categoryHint}</Sticker>
          {state.phase !== 'reveal' && <code>{timeLeft.toFixed(0)}s</code>}
        </div>
        <h3>{state.promptText}</h3>
      </div>

      {state.phase === 'write_bluff' && (
        <div className="phase-box">
          {state.myBluff ? (
            <div className="locked-status">
              ✓ BLUFF SUBMITTED ({state.submittedPlayerIds.length}/{totalAlive} READY)
            </div>
          ) : !seatCan(room, 'SUBMIT_BLUFF') ? (
            <GhostWatching />
          ) : (
            <>
              <textarea
                className="bluff-textarea"
                maxLength={58}
                value={bluff}
                onChange={(e) => setBluff(e.target.value)}
                placeholder={
                  state.isGroupRoast
                    ? 'Write a hilarious safe roast for the circle...'
                    : 'Write a believable fake answer to fool your friends...'
                }
              />
              <ArcadeButton
                tone="amber"
                disabled={!bluff.trim()}
                onClick={() => {
                  onAction('SUBMIT_BLUFF', { text: bluff })
                  setBluff('')
                }}
              >
                LOCK IN SECRET BLUFF <Icon name="flame" size={16} />
              </ArcadeButton>
            </>
          )}
        </div>
      )}

      {state.phase === 'vote_card' && (
        <div className="phase-box">
          <div className="party-field-label">
            {state.isGroupRoast ? 'VOTE FUNNIEST ANSWER:' : 'FIND THE REAL TRUTH — DODGE BLUFFS!'}
          </div>
          <div className="fib-options-stack">
            {state.options.map((opt) => (
              <button
                type="button"
                key={opt.optionId}
                disabled={opt.isMine || !seatCan(room, 'VOTE_BLUFF')}
                className={`fib-option-btn ${state.myVoteOptionId === opt.optionId ? 'selected' : ''}`}
                onClick={() => onAction('VOTE_BLUFF', { optionId: opt.optionId })}
              >
                <strong>{opt.text}</strong>
                {opt.isMine && <small>YOUR BLUFF</small>}
              </button>
            ))}
          </div>
          {!seatCan(room, 'VOTE_BLUFF') && <GhostWatching />}
        </div>
      )}

      {state.phase === 'reveal' && (
        <div className="phase-box">
          <Sticker tone="yellow">BLUFFS EXPOSED</Sticker>
          <div className="cluster-list">
            {state.options.map((opt) => {
              const authorName = opt.isTruth
                ? 'OFFICIAL TRUTH (+150)'
                : `${room.players.find((p) => p.id === opt.authorId)?.name ?? 'Player'}'s Bluff (+100/vote)`
              return (
                <div
                  key={opt.optionId}
                  className={`cluster-row ${opt.isTruth ? 'safe' : ''}`}
                >
                  <div>
                    <strong>{opt.text}</strong>
                    <small>{authorName}</small>
                  </div>
                  <Sticker tone={opt.isTruth ? 'teal' : 'yellow'}>
                    {(opt.voterIds ?? []).length} VOTE{(opt.voterIds ?? []).length === 1 ? '' : 'S'}
                  </Sticker>
                </div>
              )
            })}
          </div>
          {seatCan(room, 'CONFIRM_ROUND_OUTCOME') ? (
            <ArcadeButton tone="coral" onClick={() => onAction('CONFIRM_ROUND_OUTCOME')}>
              {state.failingIds.length > 0 ? 'ASSIGN STRIKE TO 0-VOTE OLODO' : 'NEXT ROUND'}{' '}
              <Icon name="arrow" size={16} />
            </ArcadeButton>
          ) : (
            <WaitingForHost />
          )}
        </div>
      )}
    </div>
  )
}

function CrossfireView({
  room,
  state,
  onAction,
}: {
  room: ProjectedRoomState
  state: ProjectedCrossfireState
  onAction: (type: string, payload?: Record<string, unknown>) => void
}) {
  const timeLeft = usePhaseCountdown(state.phaseEndsAt, room.serverNow)

  return (
    <div className="linked-stage-body">
      <div className="crossfire-directive-box">
        <div className="role-card-top">
          <Sticker tone="yellow">
            CLEARED {state.clearedCount}/{state.totalDirectives}
          </Sticker>
          {state.phase === 'active' && <code>{timeLeft.toFixed(1)}s</code>}
        </div>
        <div className="directive-eyebrow">SHOUT THIS DIRECTIVE TO YOUR TEAM:</div>
        <h3>{state.myDirective ?? 'YOUR QUEUE CLEAR — HELP TAP FOR FRIENDS!'}</h3>
        {state.lastEvent && <small className="crossfire-status">{state.lastEvent}</small>}
      </div>

      {state.phase === 'active' ? (
        <div className="crossfire-pad">
          <div className="party-field-label">YOUR CONSOLE BUTTONS (TAP ONLY WHEN CALLED!):</div>
          <div className="crossfire-grid">
            {state.myTiles.map((label) => (
              <button
                type="button"
                key={label}
                className="crossfire-tile"
                onClick={() => onAction('TAP_CROSSFIRE_TILE', { tileLabel: label })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="phase-box reveal-highlight">
          <Sticker tone="teal">CONSOLES SYNCHRONIZED</Sticker>
          <h4 className="reveal-title">TEAM CLEARED ALL DIRECTIVES! +100 PTS EACH!</h4>
          {seatCan(room, 'CONFIRM_ROUND_OUTCOME') ? (
            <ArcadeButton tone="teal" onClick={() => onAction('CONFIRM_ROUND_OUTCOME')}>
              NEXT CROSSFIRE WAVE <Icon name="arrow" size={16} />
            </ArcadeButton>
          ) : (
            <WaitingForHost />
          )}
        </div>
      )}
    </div>
  )
}

function JuryModeView({
  room,
  state,
  onAction,
}: {
  room: ProjectedRoomState
  state: ProjectedJuryModeState
  onAction: (type: string, payload?: Record<string, unknown>) => void
}) {
  const [claim, setClaim] = useState('')
  const timeLeft = usePhaseCountdown(state.phaseEndsAt, room.serverNow)
  const isHotSeat = state.activePlayerId === room.myPlayerId
  const activePlayer = room.players.find((p) => p.id === state.activePlayerId)

  return (
    <div className="linked-stage-body">
      <div className={`turn-banner ${isHotSeat ? 'turn-passed' : ''}`}>
        <span>
          {isHotSeat ? 'YOUR HOT SEAT!' : `JUDGING: ${activePlayer?.name.toUpperCase()}`}
        </span>
        <strong>{timeLeft.toFixed(1)}s LEFT</strong>
      </div>

      <div className="jury-challenge-card">
        <Sticker tone="teal">{state.stemOrCategory}</Sticker>
        <h3 className={state.kind === 'word_jury' ? 'giant-stem' : ''}>{state.challengeTitle}</h3>
        <p>{state.helperText}</p>
        {state.spokenClaim && (
          <div className="claimed-banner">
            {activePlayer?.name}: “{state.spokenClaim}”
          </div>
        )}
      </div>

      {isHotSeat ? (
        <div className="phase-box">
          <div className="quick-clue-bar">
            <input
              value={claim}
              onChange={(e) => setClaim(e.target.value)}
              placeholder="Shout aloud or type your answer here..."
              maxLength={44}
            />
            <button
              type="button"
              onClick={() => {
                onAction('CLAIM_SPOKEN', { claim: claim || 'Answered out loud!' })
                setClaim('')
              }}
            >
              SEND
            </button>
          </div>
          <p className="phase-sub">Linked friends are voting VALID or OLODO on their phones!</p>
        </div>
      ) : !seatCan(room, 'JURY_VERDICT') ? (
        <div className="phase-box">
          <GhostWatching />
        </div>
      ) : (
        <div className="phase-box">
          <div className="party-field-label">LIVE JURY BUZZER — YOU MAKE THE CALL:</div>
          <div className="jury-buzzer-row">
            <ArcadeButton
              tone="teal"
              onClick={() => onAction('JURY_VERDICT', { verdict: 'valid', hype: 'CLEAN PASS!', round: room.round })}
            >
              VALID ({state.validVoterIds.length}) <Icon name="check" size={16} />
            </ArcadeButton>
            <ArcadeButton
              tone="coral"
              onClick={() => onAction('JURY_VERDICT', { verdict: 'strike', hype: 'CHOKED!', round: room.round })}
            >
              OLODO! ({state.strikeVoterIds.length}) <Icon name="gavel" size={16} />
            </ArcadeButton>
          </div>
          {state.hypeFeed.length > 0 && (
            <div className="used-words-strip">
              {state.hypeFeed.map((h, idx) => (
                <code key={`${h.playerName}-${idx}`}>
                  {h.playerName}: {h.label}
                </code>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
