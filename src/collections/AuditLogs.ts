import type { Access, CollectionConfig } from 'payload'

const isPayloadAdmin: Access = ({ req }) => req.user?.collection === 'admins'

export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  access: {
    read: isPayloadAdmin,
    create: isPayloadAdmin,
    update: () => false,
    delete: isPayloadAdmin,
  },
  admin: {
    useAsTitle: 'resourceKey',
    group: 'System Safety',
    defaultColumns: ['createdAt', 'actorName', 'actionCode', 'resourceKey'],
  },
  fields: [
    {
      name: 'actorName',
      type: 'text',
      required: true,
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
