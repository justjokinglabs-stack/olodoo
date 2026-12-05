import { addViewer, respond } from '@/server/rooms/roomService'
import { roomContext } from '../../roomContext'

export async function POST(
  _request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params
  return respond(async () => {
    const { repo, now } = await roomContext()
    return addViewer(repo, now, code.toUpperCase())
  })
}
