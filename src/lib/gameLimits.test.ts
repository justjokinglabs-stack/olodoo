import { describe, expect, it } from 'vitest'
import { clampStrikeThreshold, STRIKE_THRESHOLD, STRIKE_THRESHOLD_OPTIONS } from './gameLimits'
import { applyRoomAction, type AuthoritativeRoomData } from './roomEngine'
import type { GameCatalog } from '@/types/olodo'

describe('strike threshold limit (P1.04)', () => {
  it('clamps to one range, with the default for non-numbers', () => {
    expect(STRIKE_THRESHOLD).toEqual({ min: 1, max: 5, default: 3 })
    expect(clampStrikeThreshold(0)).toBe(1)
    expect(clampStrikeThreshold(3)).toBe(3)
    expect(clampStrikeThreshold(2.6)).toBe(3)
    expect(clampStrikeThreshold(50)).toBe(5)
    expect(clampStrikeThreshold(Number.NaN)).toBe(3)
    expect(STRIKE_THRESHOLD_OPTIONS).toEqual([1, 2, 3, 4, 5])
  })

  // Room creation applies clampStrikeThreshold to the catalog default (src/app/api/rooms/route.ts).
  it('a catalog default of 99 gives a room threshold of the max', () => {
    expect(clampStrikeThreshold(99)).toBe(STRIKE_THRESHOLD.max)
  })

  it('CONFIGURE_ROOM clamps the host choice', () => {
    const room: AuthoritativeRoomData = {
      roomCode: 'TEST',
      status: 'lobby',
      activeMode: 'fake_olodo',
      hostPlayerId: 'p1',
      strikeThreshold: 3,
      round: 1,
      version: 1,
      players: ['p1', 'p2'].map((id, i) => ({
        id,
        name: id,
        color: 'amber' as const,
        strikes: 0,
        score: 0,
        eliminated: false,
        eliminatedOrder: null,
        isHost: i === 0,
        isReady: true,
        lastSeenAt: 0,
      })),
      playerSecrets: { p1: 's1', p2: 's2' },
      forfeit: null,
      ghostFeed: [],
      modeState: { kind: 'idle' },
    }
    // CONFIGURE_ROOM never reads catalog content.
    const catalog = { prompts: [], stems: [], partyPacks: [] } as unknown as GameCatalog
    const configure = (strikeThreshold: number) =>
      applyRoomAction(room, 'p1', { type: 'CONFIGURE_ROOM', payload: { strikeThreshold } }, catalog)

    expect(configure(0)).toEqual({})
    expect(room.strikeThreshold).toBe(1)
    configure(50)
    expect(room.strikeThreshold).toBe(STRIKE_THRESHOLD.max)
  })
})
