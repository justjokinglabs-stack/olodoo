import { appIcon } from '../../appIcon'

// The manifest's icons need fixed addresses; icon.tsx in a route group gets a hashed one (P2.18).
export const dynamicParams = false

export function generateStaticParams() {
  return [{ size: '192' }, { size: '512' }]
}

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  return appIcon(Number((await params).size))
}
