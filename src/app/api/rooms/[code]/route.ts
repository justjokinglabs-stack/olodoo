import { getRoomState, respond } from '@/lib/roomService'
import { roomContext } from '../roomContext'

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params
  const url = new URL(request.url)
  return respond(async () => {
    const { repo, catalog, now } = await roomContext()
    return getRoomState(repo, catalog, now, {
      roomCode: code.toUpperCase(),
      credentials: {
        playerId: url.searchParams.get('playerId') ?? '',
        secret: url.searchParams.get('secret') ?? '',
      },
    })
  })
}
