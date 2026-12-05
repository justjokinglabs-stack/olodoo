import type { CollectionConfig } from 'payload'
import { hasRole } from '../access/hasRole'
import {
  createCatalogAfterChangeHook,
  createCatalogAfterDeleteHook,
} from '../hooks/revalidateCatalog'
import { evaluateStemDensity } from '../lib/stemDictionary'

const canEdit = hasRole('editor', 'admin')

export const Stems: CollectionConfig = {
  slug: 'stems',
  access: {
    // Signed-in staff (any role) see drafts; everyone else sees published documents only (P2.05).
    read: ({ req }) => req.user?.collection === 'admins' || { _status: { equals: 'published' } },
    create: canEdit,
    update: canEdit,
    delete: canEdit,
  },
  admin: {
    useAsTitle: 'letters',
    group: 'Game Catalog',
    defaultColumns: ['letters', 'tier', 'difficulty', 'validWordCount', 'chokeRate', 'active'],
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && typeof data.letters === 'string') {
          const cleaned = data.letters.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 4)
          data.letters = cleaned
          const density = evaluateStemDensity(cleaned)
          if (typeof data.validWordCount !== 'number' || data.validWordCount < density.count) {
            data.validWordCount = density.count
          }
          if (!Array.isArray(data.sampleWords) || data.sampleWords.length === 0) {
            data.sampleWords = density.samples.slice(0, 6).map((word) => ({ word }))
          }
        }
        return data
      },
    ],
    afterChange: [
      createCatalogAfterChangeHook({
        listTag: 'olodo-stems',
        detailPrefix: 'stem',
        resourcePrefix: 'stem',
      }),
    ],
    afterDelete: [
      createCatalogAfterDeleteHook({
        listTag: 'olodo-stems',
        detailPrefix: 'stem',
        resourcePrefix: 'stem',
      }),
    ],
  },
  fields: [
    {
      name: 'letters',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      minLength: 1,
      maxLength: 4,
      validate: (value: string | null | undefined) => {
        if (!value || value.trim().length === 0) return 'Stem characters are required.'
        const density = evaluateStemDensity(value)
        if (!density.valid) {
          return `Stem "${density.stem || value}" only matches ${density.count} common words (minimum 30 required for fair gameplay).`
        }
        return true
      },
    },
    {
      name: 'slug',
      type: 'slug',
      useAsSlug: 'letters',
    },
    {
      name: 'tier',
      type: 'select',
      required: true,
      defaultValue: 'tier2',
      options: [
        { label: 'Tier 1 · 1-Letter', value: 'tier1' },
        { label: 'Tier 2 · 2-Letter Blends', value: 'tier2' },
        { label: 'Tier 3 · 3-Letter Clusters', value: 'tier3' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'difficulty',
      type: 'select',
      required: true,
      defaultValue: 'medium',
      options: [
        { label: 'Easy', value: 'easy' },
        { label: 'Medium', value: 'medium' },
        { label: 'No Mercy (Hard)', value: 'hard' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'timerSeconds',
      type: 'number',
      required: true,
      min: 3,
      max: 15,
      defaultValue: 5,
    },
    {
      name: 'validWordCount',
      type: 'number',
      required: true,
      min: 30,
      defaultValue: 35,
      validate: (value: number | null | undefined) => {
        if (typeof value !== 'number' || value < 30) {
          return 'Minimum 30 valid English words required for production.'
        }
        return true
      },
    },
    {
      name: 'sampleWords',
      type: 'array',
      minRows: 3,
      fields: [
        {
          name: 'word',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      name: 'chokeRate',
      type: 'number',
      min: 0,
      max: 100,
      defaultValue: 48,
    },
    {
      name: 'attemptsCount',
      type: 'number',
      min: 0,
      defaultValue: 8400,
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
