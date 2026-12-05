import type { Access, CollectionConfig, FieldHook } from 'payload'
import { hasRole, ROLES, userHasRole } from '../access/hasRole'
import { writeAudit } from '../hooks/audit'

const isAdmin = hasRole('admin')

// Everyone may see and edit their own account (email, password); admins see and edit all (P2.09).
const adminOrSelf: Access = ({ req: { user } }) =>
  userHasRole(user, 'admin') || (user ? { id: { equals: user.id } } : false)

// The first account has nobody to grant it a role, so it starts as admin.
const firstAccountIsAdmin: FieldHook = async ({ operation, req, value }) => {
  if (operation !== 'create') return value
  const { totalDocs } = await req.payload.count({ collection: 'admins', overrideAccess: true, req })
  return totalDocs === 0 ? ['admin'] : value
}

export const Admins: CollectionConfig = {
  slug: 'admins',
  access: {
    create: isAdmin,
    // An admin cannot delete their own account, so the last admin cannot remove themselves.
    delete: ({ req: { user } }) => userHasRole(user, 'admin') && { id: { not_equals: user?.id } },
    read: adminOrSelf,
    update: adminOrSelf,
  },
  admin: {
    useAsTitle: 'email',
    // Editors and operators reach their own account through the account menu.
    hidden: ({ user }) => !userHasRole(user, 'admin'),
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
  },
  hooks: {
    afterChange: [
      async ({ doc, operation, previousDoc, req }) => {
        const before: string[] = operation === 'create' ? [] : (previousDoc?.roles ?? [])
        const after: string[] = doc.roles ?? []
        if (operation === 'update' && before.join() === after.join()) return doc
        await writeAudit(req, {
          actionCode: operation === 'create' ? 'ADMIN_CREATE' : 'ADMIN_ROLES_UPDATE',
          resourceKey: `admin.${doc.email}`,
          summary: `${doc.email}: ${after.join(', ') || 'no roles'}`,
          diffSnapshot: { before, after },
        })
        return doc
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        await writeAudit(req, {
          actionCode: 'ADMIN_DELETE',
          resourceKey: `admin.${doc.email}`,
          summary: `Deleted ${doc.email}`,
          diffSnapshot: { before: doc.roles ?? [] },
        })
        return doc
      },
    ],
  },
  fields: [
    // Email added by default
    {
      name: 'roles',
      type: 'select',
      hasMany: true,
      options: [...ROLES],
      defaultValue: ['editor'],
      saveToJWT: true,
      access: {
        create: isAdmin,
        update: isAdmin,
      },
      hooks: {
        beforeChange: [firstAccountIsAdmin],
      },
    },
  ],
  versions: false,
}
