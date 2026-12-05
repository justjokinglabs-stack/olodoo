import { applyAction, bearerToken, readJsonBody, respond } from '@/server/rooms/roomService'
import { roomContext } from '../../roomContext'

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params
  return respond(async () => {
    const body = await readJsonBody(request)
    const { repo, catalog, now } = await roomContext()
    return applyAction(repo, catalog, now, {
      roomCode: code.toUpperCase(),
      token: bearerToken(request.headers),
      body,
    })
  })
}
