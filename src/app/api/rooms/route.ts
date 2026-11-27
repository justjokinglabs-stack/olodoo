import { clampStrikeThreshold } from '@/lib/gameLimits'
import { bearerToken, hostRoom, joinRoom, readJsonBody, respond, RoomError } from '@/lib/roomService'
import { roomContext } from './roomContext'

export async function POST(request: Request) {
  return respond(async () => {
    const body = await readJsonBody(request)
    const { repo, catalog, now } = await roomContext()
    if (body.intent === 'join') {
      return joinRoom(repo, catalog, now, { body, token: bearerToken(request.headers) })
    }
    if (body.intent !== 'host') {
      throw new RoomError(400, 'INVALID_REQUEST', 'intent must be "host" or "join".')
    }
    return hostRoom(repo, now, {
      body,
      strikeThreshold: clampStrikeThreshold(catalog.mechanics.defaultStrikeThreshold),
    })
  })
}
