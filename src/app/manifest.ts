import type { MetadataRoute } from 'next'

// Installable from the browser menu (P2.18); it opens straight to the games.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Olodo Uprising',
    short_name: 'Olodo',
    description: 'Pass-and-play and linked multi-phone party games.',
    start_url: '/play',
    scope: '/',
    display: 'standalone',
    background_color: '#120b24',
    theme_color: '#120b24',
    icons: [
      { src: '/install-icon/192', sizes: '192x192', type: 'image/png' },
      { src: '/install-icon/512', sizes: '512x512', type: 'image/png' },
      { src: '/install-icon/512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
