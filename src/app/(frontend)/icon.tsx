import { appIcon } from './appIcon'

// The favicon, at 192 and 512 px. The manifest uses /install-icon/<size>.
export function generateImageMetadata() {
  return [192, 512].map((size) => ({
    id: String(size),
    size: { width: size, height: size },
    contentType: 'image/png',
  }))
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  return appIcon(Number(await id))
}
