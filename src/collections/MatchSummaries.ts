import type { CollectionConfig } from 'payload'
import { hasRole } from '../access/hasRole'

/** One row per finished match, written by the room service at victory (P2.10). No tokens or secrets. */
export const MatchSummaries: CollectionConfig = {
  slug: 'match-summaries',
  access: {
    read: hasRole('admin', 'operator'),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  admin: {
    group: 'Live Multiplayer',
    defaultColumns: ['endedAt', 'mode', 'playerCount', 'rounds', 'winnerName'],
  },
  fields: [
    { name: 'mode', type: 'text', required: true, index: true },
    { name: 'playerCount', type: 'number', required: true },
    { name: 'rounds', type: 'number', required: true },
    { name: 'winnerName', type: 'text' },
    { name: 'startedAt', type: 'date' },
    { name: 'endedAt', type: 'date', required: true, index: true },
    { name: 'engineVersion', type: 'number', required: true },
  ],
  timestamps: true,
  versions: false,
}
