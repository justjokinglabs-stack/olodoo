import type { PayloadRequest } from 'payload'

export const ROLES = ['admin', 'editor', 'operator'] as const
export type Role = (typeof ROLES)[number]

/** True when the signed-in admin holds any of the roles (P2.09). */
export function userHasRole(user: PayloadRequest['user'] | null | undefined, ...roles: Role[]) {
  return user?.collection === 'admins' && (user.roles ?? []).some((role) => roles.includes(role))
}

/** Fits collection, global and field access alike: it only reads `req.user`. */
export const hasRole =
  (...roles: Role[]) =>
  ({ req }: { req: PayloadRequest }) =>
    userHasRole(req.user, ...roles)
