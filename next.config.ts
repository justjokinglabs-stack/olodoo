import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
  images: {
    // Media is served from Vercel Blob (P2.02); Next's default loader optimizes it.
    remotePatterns: [{ protocol: 'https', hostname: '*.public.blob.vercel-storage.com' }],
  },
  // Prerender source maps add ~100 MB per static build worker
  enablePrerenderSourceMaps: false,
  experimental: {
    // Caps static build workers (~250-380 MB each) to lower `next build` peak memory
    cpus: 2,
  },
  // Room pages are one static shell each; the screen reads the code from the address (P2.17).
  async rewrites() {
    return [
      { source: '/join/:code', destination: '/join' },
      { source: '/room/:code', destination: '/room' },
      { source: '/tv/:code', destination: '/tv' },
    ]
  },
  async redirects() {
    // Invites and QR codes from before P2.17 used /?room=ABCD.
    return [
      {
        source: '/',
        has: [{ type: 'query', key: 'room', value: '(?<code>[A-Za-z0-9]{4,8})' }],
        destination: '/join/:code',
        permanent: false,
      },
    ]
  },
  env: {
    // Public origin of the site; server code reads secrets from process.env, never from here.
    NEXT_PUBLIC_SITE_URL: process.env.PUBLIC_WEB_ORIGIN || 'http://localhost:3000',
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
