import type { CollectionConfig } from 'payload'
import { hasRole } from '../access/hasRole'
import {
  createCatalogAfterChangeHook,
  createCatalogAfterDeleteHook,
} from '../hooks/revalidateCatalog'

const canEdit = hasRole('editor', 'admin')

export const Prompts: CollectionConfig = {
  slug: 'prompts',
  access: {
    // Signed-in staff (any role) see drafts; everyone else sees published documents only (P2.05).
    read: ({ req }) => req.user?.collection === 'admins' || { _status: { equals: 'published' } },
    create: canEdit,
    update: canEdit,
    delete: canEdit,
  },
  admin: {
    useAsTitle: 'prompt',
    group: 'Game Catalog',
    defaultColumns: ['code', 'prompt', 'category', 'difficulty', 'active'],
  },
  hooks: {
    afterChange: [
      createCatalogAfterChangeHook({
        listTag: 'olodo-prompts',
        detailPrefix: 'prompt',
        resourcePrefix: 'prompt',
      }),
    ],
    afterDelete: [
      createCatalogAfterDeleteHook({
        listTag: 'olodo-prompts',
        detailPrefix: 'prompt',
        resourcePrefix: 'prompt',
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
      name: 'prompt',
      type: 'textarea',
      required: true,
      maxLength: 160,
    },
    {
      name: 'helper',
      type: 'text',
      required: true,
      maxLength: 180,
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'Quick Fire', value: 'Quick Fire' },
        { label: 'Brainstorms', value: 'Brainstorms' },
        { label: 'Under Pressure', value: 'Under Pressure' },
        { label: 'No Mercy', value: 'No Mercy' },
        { label: 'Social Skills', value: 'Social Skills' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'playStyle',
      type: 'select',
      required: true,
      defaultValue: 'INDIVIDUAL · 3 ANSWERS',
      options: [
        { label: 'Individual · 3 Answers', value: 'INDIVIDUAL · 3 ANSWERS' },
        { label: 'Individual · 1 Answer', value: 'INDIVIDUAL · 1 ANSWER' },
        { label: 'All Players · Turn-Taking', value: 'ALL PLAYERS · TURN-TAKING' },
        { label: 'All Players', value: 'ALL PLAYERS' },
      ],
    },
    {
      name: 'answersRequired',
      type: 'number',
      required: true,
      min: 1,
      max: 10,
      defaultValue: 3,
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
        { label: 'Brutal', value: 'Brutal' },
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
