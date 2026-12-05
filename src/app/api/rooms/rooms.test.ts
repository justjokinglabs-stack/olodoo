import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { GameCatalog } from '@/shared/contract/types'
import { memoryRoomRepo, type RoomRepo } from '@/server/rooms/roomStore'

// The routes run for real; only the platform wiring (Payload, cached catalog) is swapped out.
const ctx = vi.hoisted(() => ({
  repo: null as unknown as RoomRepo,
  now: 1_000_000,
  catalog: null as unknown as GameCatalog,
}))
vi.mock('@/app/api/rooms/roomContext', () => ({ roomContext: async () => ({ ...ctx }) }))

const { POST: createOrJoin } = await import('./route')
const { GET: readState } = await import('./[code]/route')
const { POST: sendAction } = await import('./[code]/action/route')
const viewers = await import('./[code]/viewers/route')
const roomsRoute = await import('./route')
const { GET: readStage } = await import('./[code]/stage/route')

const params = (code: string) => ({ params: Promise.resolve({ code }) })
const post = (url: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })

beforeEach(() => {
  ctx.repo = memoryRoomRepo()
  ctx.catalog = {
    prompts: [],
    stems: [],
    partyPacks: [],
    generatedAt: '',
    mechanics: {
      quickFireSeconds: 5,
      socialSkillsSeconds: 10,
      multiAnswerSeconds: 5,
      bluffInputSeconds: 20,
      hivemindSeconds: 7,
      bombMinFuseSeconds: 16,
      bombMaxFuseSeconds: 28,
      defaultStrikeThreshold: 3,
      maxPartyDevices: 10,
      juryConsensusMode: 'majority',
      enableOnScreenTimer: true,
      enableForfeitRandomizer: true,
      enableAudioHaptics: true,
      strictSafePlayMode: true,
      safeForfeits: ['Do a dramatic gasp.'],
    },
  }
})

describe('room routes', () => {
  it('host, join, read, act and watch through the real handlers', async () => {
    const hosted = await createOrJoin(post('http://x/api/rooms', { intent: 'host', playerName: 'Host' }))
    expect(hosted.status).toBe(200)
    const host = (await hosted.json()) as { session: { roomCode: string; playerId: string; seatToken: string } }
    const code = host.session.roomCode
    const auth = { authorization: `Bearer ${host.session.seatToken}` }

    const joined = await createOrJoin(post('http://x/api/rooms', { intent: 'join', roomCode: code, playerName: 'Ada' }))
    expect(joined.status).toBe(200)

    const state = await readState(new Request(`http://x/api/rooms/${code}`, { headers: auth }), params(code))
    expect(state.status).toBe(200)
    expect(((await state.json()) as { room: { players: unknown[] } }).room.players).toHaveLength(2)

    const acted = await sendAction(
      post(`http://x/api/rooms/${code}/action`, { type: 'START_MATCH', clientActionId: 'start-1' }, auth),
      params(code),
    )
    expect(acted.status).toBe(200)

    const noToken = await readStage(new Request(`http://x/api/rooms/${code}/stage`), params(code))
    expect(noToken.status).toBe(401)
    const minted = await viewers.POST(post(`http://x/api/rooms/${code}/viewers`, {}), params(code))
    const { viewerToken } = (await minted.json()) as { viewerToken: string }
    const stage = await readStage(
      new Request(`http://x/api/rooms/${code}/stage`, { headers: { authorization: `Bearer ${viewerToken}` } }),
      params(code),
    )
    expect(((await stage.json()) as { room: { status: string } }).room.status).toBe('playing')
  })

  it('a state read with only query parameters is 401; the bearer header is 200 (P1.12)', async () => {
    const hosted = await createOrJoin(post('http://x/api/rooms', { intent: 'host', playerName: 'Host' }))
    const { session } = (await hosted.json()) as { session: { roomCode: string; playerId: string; seatToken: string } }
    const code = session.roomCode

    // The old way: credentials in the query string.
    const query = new URLSearchParams({ playerId: session.playerId, secret: session.seatToken })
    const byQuery = await readState(new Request(`http://x/api/rooms/${code}?${query}`), params(code))
    expect(byQuery.status).toBe(401)
    expect(((await byQuery.json()) as { error: { code: string } }).error.code).toBe('TOKEN_INVALID')

    const byBody = await sendAction(
      post(`http://x/api/rooms/${code}/action`, {
        type: 'TOGGLE_READY',
        clientActionId: 'ready-1',
        playerId: session.playerId,
        playerSecret: session.seatToken,
      }),
      params(code),
    )
    expect(byBody.status).toBe(401)

    const byHeader = await readState(
      new Request(`http://x/api/rooms/${code}`, { headers: { authorization: `Bearer ${session.seatToken}` } }),
      params(code),
    )
    expect(byHeader.status).toBe(200)
  })

  it('returns structured errors', async () => {
    const bad = await createOrJoin(
      new Request('http://x/api/rooms', { method: 'POST', body: 'not json' }),
    )
    expect(bad.status).toBe(400)
    expect(await bad.json()).toEqual({
      error: { code: 'INVALID_REQUEST', message: 'Invalid JSON body.', retryable: false },
    })

    const missing = await viewers.POST(post('http://x/api/rooms/ZZZZ/viewers', {}), params('ZZZZ'))
    expect(missing.status).toBe(404)
    expect(((await missing.json()) as { error: { code: string } }).error.code).toBe('ROOM_NOT_FOUND')
  })
})

describe('P1.08 routes', () => {
  it('GET /api/rooms is not exported', () => {
    expect('GET' in roomsRoute).toBe(false)
  })
})
