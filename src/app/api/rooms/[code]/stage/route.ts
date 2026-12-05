import { bearerToken, getStage, respond } from '@/server/rooms/roomService'
import { roomContext } from '../../roomContext'

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params
  return respond(async () => {
    const { repo, catalog, now } = await roomContext()
    return getStage(repo, catalog, now, {
      roomCode: code.toUpperCase(),
      token: bearerToken(request.headers),
    })
  })
}
