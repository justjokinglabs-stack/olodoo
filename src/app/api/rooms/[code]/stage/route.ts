import { getStage, respond } from '@/lib/roomService'
import { roomContext } from '../../roomContext'

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params
  return respond(async () => {
    const { repo, catalog, now } = await roomContext()
    return getStage(repo, catalog, now, code.toUpperCase())
  })
}
