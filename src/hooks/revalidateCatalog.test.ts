import { describe, expect, it } from 'vitest'
import { changesPublished } from './revalidateCatalog'

describe('changesPublished (P2.05)', () => {
  it('skips saves of a never-published draft', () => {
    expect(changesPublished({ _status: 'draft' }, undefined)).toBe(false)
    expect(changesPublished({ _status: 'draft' }, { _status: 'draft' })).toBe(false)
  })

  it('fires on publish, published edits and unpublish', () => {
    expect(changesPublished({ _status: 'published' }, { _status: 'draft' })).toBe(true)
    expect(changesPublished({ _status: 'published' }, { _status: 'published' })).toBe(true)
    expect(changesPublished({ _status: 'draft' }, { _status: 'published' })).toBe(true)
  })

  it('fires for documents saved before drafts existed', () => {
    expect(changesPublished({}, {})).toBe(true)
  })
})
