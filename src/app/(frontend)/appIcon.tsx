import { ImageResponse } from 'next/og'

/** The app icon (P2.18), drawn at build time so no PNG lives in git. Content stays in the maskable safe zone. */
export function appIcon(size: number) {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#ffb800',
          color: '#120b24',
          fontSize: size * 0.46,
          fontWeight: 900,
          letterSpacing: -size * 0.02,
        }}
      >
        O!
      </div>
    ),
    { width: size, height: size },
  )
}
