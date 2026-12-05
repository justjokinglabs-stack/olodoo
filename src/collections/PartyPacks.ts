import type { CollectionConfig } from 'payload'
import { hasRole } from '../access/hasRole'
import {
  createCatalogAfterChangeHook,
  createCatalogAfterDeleteHook,
} from '../hooks/revalidateCatalog'

const canEdit = hasRole('editor', 'admin')

export const PartyPacks: CollectionConfig = {
  slug: 'party-packs',
  access: {
    // Packs hold secret words and true answers; the game reads them server-side (D-016).
    read: hasRole('editor', 'admin', 'operator'),
    create: canEdit,
    update: canEdit,
    delete: canEdit,
  },
  admin: {
    useAsTitle: 'title',
    group: 'Game Catalog',
    defaultColumns: ['code', 'title', 'gameMode', 'categoryHint', 'difficulty', 'active'],
  },
  hooks: {
    afterChange: [
      createCatalogAfterChangeHook({
        listTag: 'olodo-party-packs',
        detailPrefix: 'pack',
        resourcePrefix: 'party_pack',
      }),
    ],
    afterDelete: [
      createCatalogAfterDeleteHook({
        listTag: 'olodo-party-packs',
        detailPrefix: 'pack',
        resourcePrefix: 'party_pack',
      }),
    ],
  },
  fields: [
    {
      name: 'code',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      maxLength: 24,
    },
    {
      name: 'slug',
      type: 'slug',
      useAsSlug: 'code',
    },
    {
      name: 'title',
      type: 'text',
      required: true,
      maxLength: 100,
    },
    {
      name: 'gameMode',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'Fake Olodo (Social Deduction)', value: 'fake_olodo' },
        { label: 'Bomb Link (Hot Potato Relay)', value: 'bomb_link' },
        { label: 'Hivemind (Sync or Sink)', value: 'hivemind' },
        { label: 'Fib & Flame (Bluff & Vote)', value: 'fib_flame' },
        { label: 'Crossfire (Co-op Split Console)', value: 'crossfire' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'categoryHint',
      type: 'text',
      required: true,
      maxLength: 80,
    },
    {
      name: 'promptText',
      type: 'textarea',
      required: true,
      maxLength: 220,
    },
    {
      name: 'secretWord',
      type: 'text',
      maxLength: 80,
      admin: {
        condition: (_, siblingData) => siblingData?.gameMode === 'fake_olodo',
      },
    },
    {
      name: 'truthAnswer',
      type: 'text',
      maxLength: 100,
      admin: {
        condition: (_, siblingData) => siblingData?.gameMode === 'fib_flame',
      },
    },
    {
      name: 'decoyOptions',
      type: 'array',
      fields: [
        {
          name: 'option',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      name: 'crossfirePairs',
      type: 'array',
      admin: {
        condition: (_, siblingData) => siblingData?.gameMode === 'crossfire',
      },
      fields: [
        {
          name: 'directive',
          type: 'text',
          required: true,
        },
        {
          name: 'tileLabel',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      name: 'timerSeconds',
      type: 'number',
      required: true,
      min: 4,
      max: 90,
      defaultValue: 20,
    },
    {
      name: 'difficulty',
      type: 'select',
      required: true,
      defaultValue: 'Medium',
      options: [
        { label: 'Easy', value: 'Easy' },
        { label: 'Medium', value: 'Medium' },
        { label: 'Hard', value: 'Hard' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'active',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar' },
    },
  ],
  timestamps: true,
  // P2.05: admins can save drafts; the game only reads published documents.
  versions: { drafts: true, maxPerDoc: 25 },
}
