'use client'

import { useEffect, useState } from 'react'
import { Icon, LINKED_MODE_CATALOG } from './ArcadePrimitives'
import { PlayerDeviceFrame, type ExternalJoinCommand } from './PlayerDeviceFrame'
import { OpsStudio } from './OpsStudio'
import { TvStageView } from './TvStageView'
import type {
  GameCatalog,
  LinkedGameMode,
  ProjectedRoomState,
  RoomSessionCredentials,
} from '@/types/olodo'

type ExperienceMode = 'solo' | 'linkedStage' | 'tvStage' | 'admin'

export function OlodoExperience({ catalog }: { catalog: GameCatalog }) {
  const [experience, setExperience] = useState<ExperienceMode>('solo')
  const [stageCount, setStageCount] = useState<3 | 4>(3)
  const [quickMode, setQuickMode] = useState<LinkedGameMode>('fake_olodo')
  const [linkingDemo, setLinkingDemo] = useState(false)
  const [activeDemoCode, setActiveDemoCode] = useState<string | null>(null)
  const [urlRoomCode, setUrlRoomCode] = useState('')
  const [slotCommands, setSlotCommands] = useState<Record<number, ExternalJoinCommand>>({})

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const code = (params.get('room') ?? '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
    if (code.length >= 4) {
      setUrlRoomCode(code)
    }
  }, [])

  const autoLinkDemoStage = async (modeToStart: LinkedGameMode, autoStartMatch = true) => {
    setLinkingDemo(true)
    try {
      const names = ['Tobi', 'Sarah', 'Kwame', 'Maya'].slice(0, stageCount)
      // 1. Create room on Phone 1 (Host)
      const hostRes = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intent: 'host',
          playerName: names[0],
          activeMode: modeToStart,
        }),
      })
      const hostData = (await hostRes.json()) as {
        session?: RoomSessionCredentials
        room?: ProjectedRoomState
      }
      if (!hostData.session || !hostData.room) return

      const roomCode = hostData.session.roomCode
      const nextCommands: Record<number, ExternalJoinCommand> = {}
      const nonce = Date.now()

      // 2. Join remaining phones sequentially so seats are deterministic
      const joinedSessions: Array<{
        idx: number
        session: RoomSessionCredentials
        room: ProjectedRoomState
      }> = [{ idx: 0, session: hostData.session, room: hostData.room }]

      for (let i = 1; i < names.length; i += 1) {
        const joinRes = await fetch('/api/rooms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            intent: 'join',
            playerName: names[i],
            roomCode,
          }),
        })
        const joinData = (await joinRes.json()) as {
          session?: RoomSessionCredentials
          room?: ProjectedRoomState
        }
        if (joinData.session && joinData.room) {
          joinedSessions.push({
            idx: i,
            session: joinData.session,
            room: joinData.room,
          })
        }
      }

      // 3. Optionally start the match immediately so all phones receive their role-projected cards
      if (autoStartMatch) {
        await fetch(`/api/rooms/${encodeURIComponent(roomCode)}/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            playerId: hostData.session.playerId,
            playerSecret: hostData.session.playerSecret,
            type: 'START_MATCH',
          }),
        })
      }

      // 4. Fetch fresh role-redacted state for every phone slot
      for (const item of joinedSessions) {
        const stateRes = await fetch(
          `/api/rooms/${encodeURIComponent(roomCode)}?playerId=${encodeURIComponent(item.session.playerId)}&secret=${encodeURIComponent(item.session.playerSecret)}`,
          { cache: 'no-store' },
        )
        const stateData = (await stateRes.json()) as { room?: ProjectedRoomState }
        nextCommands[item.idx] = {
          nonce,
          roomCode,
          playerName: item.session.playerName,
          precreatedSession: item.session,
          precreatedRoom: stateData.room ?? item.room,
        }
      }

      setActiveDemoCode(roomCode)
      setSlotCommands(nextCommands)
    } finally {
      setLinkingDemo(false)
    }
  }

  if (experience === 'admin') {
    return (
      <OpsStudio
        catalog={catalog}
        onExit={() => setExperience('solo')}
        onLaunchLinkedStage={() => {
          setExperience('linkedStage')
          void autoLinkDemoStage(quickMode, true)
        }}
      />
    )
  }

  const stageNames = ['Tobi', 'Sarah', 'Kwame', 'Maya']

  return (
    <div className={`showcase-canvas ${experience === 'linkedStage' ? 'multi-stage' : ''}`}>
      <div className="experience-switch">
        <button
          type="button"
          className={experience === 'solo' ? 'active' : ''}
          onClick={() => setExperience('solo')}
        >
          1 PHONE · PLAYER APP
        </button>
        <button
          type="button"
          className={experience === 'linkedStage' ? 'active' : ''}
          onClick={() => setExperience('linkedStage')}
        >
          LINKED PARTY ({stageCount} PHONES)
        </button>
        <button
          type="button"
          className={experience === 'tvStage' ? 'active' : ''}
          onClick={() => setExperience('tvStage')}
        >
          TV STAGE
        </button>
        <button type="button" onClick={() => setExperience('admin')}>
          OPS STUDIO ↗
        </button>
      </div>

      {experience === 'linkedStage' && (
        <div className="stage-control-bar">
          <div className="stage-control-left">
            <Icon name="link" size={14} />
            <span>MULTI-DEVICE PARTY LAB</span>
            {activeDemoCode && <code>LIVE ROOM: {activeDemoCode}</code>}
          </div>
          <div className="stage-control-actions">
            <select
              aria-label="Select linked party game"
              value={quickMode}
              onChange={(e) => setQuickMode(e.target.value as LinkedGameMode)}
            >
              {LINKED_MODE_CATALOG.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title} ({m.badge})
                </option>
              ))}
            </select>
            <button
              type="button"
              className="stage-count-btn"
              onClick={() => setStageCount(stageCount === 3 ? 4 : 3)}
            >
              {stageCount === 3 ? '+ 4TH PHONE' : '3 PHONES'}
            </button>
            <button
              type="button"
              className="stage-autolink-btn"
              disabled={linkingDemo}
              onClick={() => void autoLinkDemoStage(quickMode, true)}
            >
              <Icon name="bolt" size={13} />{' '}
              {linkingDemo
                ? 'LINKING PHONES...'
                : `INSTANT LINK & DEAL (${stageCount} PHONES)`}
            </button>
          </div>
        </div>
      )}

      {experience === 'tvStage' ? (
        <TvStageView
          initialRoomCode={activeDemoCode}
          audioEnabled={catalog.mechanics.enableAudioHaptics}
          onLaunchDemoParty={() => {
            setExperience('linkedStage')
            void autoLinkDemoStage(quickMode, true)
          }}
        />
      ) : experience === 'solo' ? (
        <PlayerDeviceFrame
          catalog={catalog}
          slotIndex={0}
          defaultPlayerName="Tobi"
          initialUrlRoomCode={urlRoomCode}
          onOpenTvStage={(code) => {
            setActiveDemoCode(code)
            setExperience('tvStage')
          }}
        />
      ) : (
        <div className={`multi-phone-grid cols-${stageCount}`}>
          {Array.from({ length: stageCount }, (_, idx) => (
            <PlayerDeviceFrame
              key={idx}
              catalog={catalog}
              slotIndex={idx}
              slotLabel={`PHONE ${idx + 1} · ${stageNames[idx].toUpperCase()}${idx === 0 ? ' (HOST)' : ''}`}
              defaultPlayerName={stageNames[idx]}
              compactStage
              externalJoin={slotCommands[idx] ?? null}
              onOpenTvStage={(code) => {
                setActiveDemoCode(code)
                setExperience('tvStage')
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
