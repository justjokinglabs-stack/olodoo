import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ProjectedRoomState } from '@/shared/contract/types'
import { fetchWithTimeout, newerRoom } from './roomSync'

describe('fetchWithTimeout (P2.26)', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('aborts a request that never answers, so the next poll can go out', async () => {
    // A fetch that only settles when its signal aborts, like a hung connection.
    vi.stubGlobal('fetch', (_url: string, init: RequestInit) =>
      new Promise((_resolve, reject) => init.signal?.addEventListener('abort', () => reject(new Error('aborted')))),
    )
    await expect(fetchWithTimeout('/api/rooms/ABCD', {}, 20)).rejects.toThrow('aborted')
  })
})

const room = (roomCode: string, version: number) => ({ roomCode, version }) as ProjectedRoomState

describe('newerRoom (P2.26)', () => {
  it('keeps a newer version when an older poll answers late', () => {
    const shown = room('ABCD', 14)
    expect(newerRoom(shown, room('ABCD', 13))).toBe(shown)
  })

  it('takes the same or a newer version, a different room, or the first state', () => {
    const same = room('ABCD', 14)
    expect(newerRoom(room('ABCD', 14), same)).toBe(same)
    const next = room('ABCD', 15)
    expect(newerRoom(room('ABCD', 14), next)).toBe(next)
    const other = room('WXYZ', 1)
    expect(newerRoom(room('ABCD', 14), other)).toBe(other)
    expect(newerRoom(null, same)).toBe(same)
  })
})
