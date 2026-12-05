import { describe, expect, it } from 'vitest'
import type { PayloadRequest } from 'payload'
import { hasRole, userHasRole } from './hasRole'

const reqFor = (user: unknown) => ({ req: { user } as PayloadRequest })
const admin = (roles: string[] | null) => ({ id: 'a1', collection: 'admins', email: 'a@x.test', roles })

describe('hasRole', () => {
  it('denies signed-out requests', () => {
    expect(hasRole('admin', 'editor', 'operator')(reqFor(null))).toBe(false)
  })

  it('allows an admin holding one of the roles', () => {
    expect(hasRole('editor', 'admin')(reqFor(admin(['editor'])))).toBe(true)
    expect(hasRole('operator', 'admin')(reqFor(admin(['admin'])))).toBe(true)
  })

  it('denies an admin without a matching role', () => {
    expect(hasRole('admin')(reqFor(admin(['editor', 'operator'])))).toBe(false)
    expect(hasRole('editor')(reqFor(admin([])))).toBe(false)
    expect(hasRole('editor')(reqFor(admin(null)))).toBe(false)
  })

  it('denies users of any other collection, whatever roles they claim', () => {
    expect(userHasRole({ ...admin(['admin']), collection: 'users' } as never, 'admin')).toBe(false)
  })
})
