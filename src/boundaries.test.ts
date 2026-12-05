import { globSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// D-013: the mobile build bundles src/client and src/shared without Next.js or server code (P2.12).
const SRC = import.meta.dirname
const SERVER_PACKAGES = /^(next|payload|@payloadcms\/.+|@payload-config|server-only|pg|node:.+)(\/.*)?$/

/** Allowed: packages that are not server-only, and src files under one of `allowedDirs`. */
function violations(file: string, source: string, allowedDirs: string[]): string[] {
  const specs = [...source.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1])
  return specs.filter((spec) => {
    if (spec.startsWith('@/')) return !allowedDirs.some((dir) => spec.startsWith(`@/${dir}/`))
    if (spec.startsWith('.')) {
      const target = path.relative(SRC, path.resolve(path.dirname(file), spec)).split(path.sep).join('/')
      return !allowedDirs.some((dir) => target.startsWith(`${dir}/`))
    }
    return SERVER_PACKAGES.test(spec)
  })
}

// Tests are not bundled, so they may reach across folders.
const scan = (dir: string, allowedDirs: string[]) =>
  globSync(`${dir}/**/*.{ts,tsx}`, { cwd: SRC })
    .filter((rel) => !/\.test\.tsx?$/.test(rel))
    .map((rel) => {
      const file = path.join(SRC, rel)
      return [rel.split(path.sep).join('/'), violations(file, readFileSync(file, 'utf8'), allowedDirs)] as const
    })

describe('folder boundaries (P2.12)', () => {
  it('src/client imports only client, shared and non-server packages', () => {
    const files = scan('client', ['client', 'shared'])
    expect(files.length).toBeGreaterThan(5)
    expect(files.filter(([, bad]) => bad.length)).toEqual([])
  })

  it('src/shared imports only shared and non-server packages', () => {
    const files = scan('shared', ['shared'])
    expect(files.length).toBeGreaterThan(2)
    expect(files.filter(([, bad]) => bad.length)).toEqual([])
  })

  it('flags server imports, including relative ones that leave the folder', () => {
    const file = path.join(SRC, 'client', 'X.tsx')
    const source = `import Link from 'next/link'\nimport { getPayload } from 'payload'\nimport config from '@payload-config'
import { x } from '@/server/rooms/roomService'\nimport { y } from '../lib/payload'\nimport { z } from './ArcadePrimitives'
import { useState } from 'react'\nimport type { T } from '@/shared/contract/types'\nconst m = await import('node:crypto')`
    expect(violations(file, source, ['client', 'shared'])).toEqual([
      'next/link',
      'payload',
      '@payload-config',
      '@/server/rooms/roomService',
      '../lib/payload',
      'node:crypto',
    ])
  })
})
