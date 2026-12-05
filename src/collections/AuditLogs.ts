import type { CollectionConfig } from 'payload'
import { hasRole } from '../access/hasRole'

export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  access: {
    read: hasRole('admin', 'operator'),
    // Entries come only from hooks (writeAudit); a database trigger also blocks UPDATE and DELETE (P2.09).
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  admin: {
    useAsTitle: 'resourceKey',
    group: 'System Safety',
    defaultColumns: ['createdAt', 'actorEmail', 'actionCode', 'resourceKey'],
  },
  fields: [
    {
      name: 'actorName',
      type: 'text',
      required: true,
    },
    {
      name: 'actor',
      type: 'relationship',
      relationTo: 'admins',
    },
    {
      // Kept as text so the entry still names the actor after their account is deleted.
      name: 'actorEmail',
      type: 'text',
    },
    {
      name: 'actionCode',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'resourceKey',
      type: 'text',
      required: true,
    },
    {
      name: 'summary',
      type: 'text',
      required: true,
    },
    {
      name: 'diffSnapshot',
      type: 'json',
    },
  ],
  timestamps: true,
}
