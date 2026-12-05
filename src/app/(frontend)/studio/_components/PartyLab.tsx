'use client'

import { useState } from 'react'
import { Icon, LINKED_MODE_CATALOG } from '@/client/ArcadePrimitives'
import { PlayerDeviceFrame, type ExternalJoinCommand } from '@/client/PlayerDeviceFrame'
import { obtainViewerToken, TvStageView } from '@/client/TvStageView'
import type {
  LinkedGameMode,
  ProjectedRoomState,
  PublicCatalog,
  RoomSessionCredentials,
} from '@/shared/contract/types'

type ExperienceMode = 'linkedStage' | 'tvStage'

/** The multi-phone simulator at /studio/lab (P2.17): several phones and a TV in one browser tab. */
export function PartyLab({ catalog }: { catalog: PublicCatalog }) {
  const [experience, setExperience] = useState<ExperienceMode>('linkedStage')
  const [stageCount, setStageCount] = useState<3 | 4>(3)
  const [quickMode, setQuickMode] = useState<LinkedGameMode>('fake_olodo')
  const [linkingDemo, setLinkingDemo] = useState(false)
  const [activeDemoCode, setActiveDemoCode] = useState<string | null>(null)
  const [slotCommands, setSlotCommands] = useState<Record<number, ExternalJoinCommand>>({})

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
      // The lab's TV gets its viewer token up front; TvStageView finds it in localStorage.
      await obtainViewerToken(roomCode)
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
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${hostData.session.seatToken}`,
          },
          body: JSON.stringify({ type: 'START_MATCH', clientActionId: crypto.randomUUID() }),
        })
      }

      // 4. Fetch fresh role-redacted state for every phone slot
      for (const item of joinedSessions) {
        const stateRes = await fetch(`/api/rooms/${encodeURIComponent(roomCode)}`, {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${item.session.seatToken}` },
        })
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

  const stageNames = ['Tobi', 'Sarah', 'Kwame', 'Maya']

  return (
    <div className={`showcase-canvas ${experience === 'linkedStage' ? 'multi-stage' : ''}`}>
      <div className="experience-switch">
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
