import { describe, expect, it } from 'vitest'
import { canSeatAct } from './actionRules'
import { clampStrikeThreshold, clampToLimit, MECHANIC_LIMITS, STRIKE_THRESHOLD, STRIKE_THRESHOLD_OPTIONS } from './gameLimits'
import { applyRoomAction, type AuthoritativeRoomData } from '@/server/engine/roomEngine'
import type { GameCatalog } from '@/shared/contract/types'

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

describe('studio mechanic ranges (P1.26)', () => {
  it.each(Object.entries(MECHANIC_LIMITS))('%s clamps to its range and falls back to the default', (_name, limit) => {
    expect(clampToLimit(limit, limit.min - 1)).toBe(limit.min)
    expect(clampToLimit(limit, limit.max + 1)).toBe(limit.max)
    expect(clampToLimit(limit, limit.min)).toBe(limit.min)
    expect(clampToLimit(limit, limit.max)).toBe(limit.max)
    expect(clampToLimit(limit, undefined)).toBe(limit.default)
    expect(clampToLimit(limit, Number.NaN)).toBe(limit.default)
    expect(limit.default).toBeGreaterThanOrEqual(limit.min)
    expect(limit.default).toBeLessThanOrEqual(limit.max)
  })

  it('keeps the ranges the schema and the save action agreed on', () => {
    expect(MECHANIC_LIMITS.bluffInputSeconds).toMatchObject({ min: 10, max: 45 })
    expect(MECHANIC_LIMITS.quickFireSeconds).toMatchObject({ min: 3, max: 15 })
    expect(MECHANIC_LIMITS.hivemindSeconds).toMatchObject({ min: 4, max: 15 })
  })
})

describe('canSeatAct mirrors ACTION_RULES (P1.25)', () => {
  const host = { id: 'h', isHost: true }
  const guest = { id: 'g' }
  const forfeit = { failingPlayerIds: ['g'] }
  it('host-only actions are hidden from guests', () => {
    expect(canSeatAct({ status: 'playing' }, host, 'CONFIRM_ROUND_OUTCOME')).toBe(true)
    expect(canSeatAct({ status: 'playing' }, guest, 'CONFIRM_ROUND_OUTCOME')).toBe(false)
  })
  it('forfeit actions go to the host and the struck seat only', () => {
    expect(canSeatAct({ status: 'forfeit', forfeit }, guest, 'REROLL_FORFEIT')).toBe(true)
    expect(canSeatAct({ status: 'forfeit', forfeit }, { id: 'x' }, 'REROLL_FORFEIT')).toBe(false)
    expect(canSeatAct({ status: 'forfeit', forfeit }, host, 'RESOLVE_FORFEIT')).toBe(true)
  })
  it('ghosts lose gameplay actions but keep heckles; unknown actions are refused', () => {
    expect(canSeatAct({ status: 'playing' }, { id: 'g', eliminated: true }, 'CALL_CAP')).toBe(false)
    expect(canSeatAct({ status: 'playing' }, { id: 'g', eliminated: true }, 'GHOST_HECKLE')).toBe(true)
    expect(canSeatAct({ status: 'playing' }, host, 'constructor')).toBe(false)
  })
})
