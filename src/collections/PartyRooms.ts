import type { CollectionConfig } from 'payload'
import { hasRole } from '../access/hasRole'

/**
 * Server-authoritative linked-device rooms.
 * Public access is disabled on raw Payload endpoints so players cannot inspect
 * hidden impostor roles, unrevealed bluffs, or player secret tokens; clients
 * communicate exclusively through `/api/rooms` role-projected route handlers.
 */
export const PartyRooms: CollectionConfig = {
  slug: 'party-rooms',
  access: {
    read: hasRole('admin', 'operator'),
    // Rooms change only through the room engine (overrideAccess), never by hand (P2.09).
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  admin: {
    useAsTitle: 'roomCode',
    group: 'Live Multiplayer',
    defaultColumns: ['roomCode', 'activeMode', 'status', 'round', 'lastActivityAt'],
  },
  fields: [
    {
      name: 'roomCode',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      minLength: 4,
      maxLength: 6,
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      index: true,
      defaultValue: 'lobby',
      options: [
        { label: 'Lobby', value: 'lobby' },
        { label: 'Playing', value: 'playing' },
        { label: 'Safe Forfeit', value: 'forfeit' },
        { label: 'Victory / Hall of Shame', value: 'victory' },
        { label: 'Closed', value: 'closed' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'activeMode',
      type: 'select',
      required: true,
      defaultValue: 'fake_olodo',
      options: [
        { label: 'Fake Olodo', value: 'fake_olodo' },
        { label: 'Bomb Link', value: 'bomb_link' },
        { label: 'Hivemind', value: 'hivemind' },
        { label: 'Fib & Flame', value: 'fib_flame' },
        { label: 'Crossfire', value: 'crossfire' },
        { label: 'Word Chain + Jury', value: 'word_jury' },
        { label: 'Prompt Deck + Jury', value: 'prompt_jury' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'hostPlayerId',
      type: 'text',
      required: true,
    },
    {
      name: 'strikeThreshold',
      type: 'number',
      required: true,
      min: 1,
      max: 10,
      defaultValue: 3,
    },
    {
      name: 'round',
      type: 'number',
      required: true,
      defaultValue: 1,
    },
    {
      name: 'version',
      type: 'number',
      required: true,
      defaultValue: 1,
    },
    {
      name: 'players',
      type: 'json',
      required: true,
    },
    {
      name: 'playerSecrets',
      type: 'json',
      required: true,
    },
    {
      name: 'modeState',
      type: 'json',
      required: true,
    },
    {
      name: 'lastActivityAt',
      type: 'date',
      index: true,
      admin: { position: 'sidebar' },
    },
  ],
  timestamps: true,
}
