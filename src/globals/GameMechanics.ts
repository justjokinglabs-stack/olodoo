import type { Access, GlobalConfig } from 'payload'
import { revalidateMechanicsGlobal } from '../hooks/revalidateCatalog'

const isPayloadAdmin: Access = ({ req }) => req.user?.collection === 'admins'

// Admin display only (no field, type or validation change); P2.24 decides what they mean.
const unused = { readOnly: true, description: 'Not used by the game yet (see PLAN.md P2.24)' }

export const GameMechanics: GlobalConfig = {
  slug: 'game-mechanics',
  label: 'Game Mechanics',
  access: {
    read: () => true,
    update: isPayloadAdmin,
  },
  // P2.05: draft saves stay out of the main row the game reads.
  versions: { drafts: true, max: 25 },
  admin: {
    group: 'System Safety',
  },
  hooks: {
    afterChange: [revalidateMechanicsGlobal],
  },
  fields: [
    {
      name: 'quickFireSeconds',
      type: 'number',
      required: true,
      min: 3,
      max: 15,
      defaultValue: 5,
    },
    {
      name: 'socialSkillsSeconds',
      type: 'number',
      admin: unused,
      required: true,
      min: 5,
      max: 30,
      defaultValue: 10,
    },
    {
      name: 'multiAnswerSeconds',
      type: 'number',
      admin: unused,
      required: true,
      min: 3,
      max: 20,
      defaultValue: 5,
    },
    {
      name: 'bluffInputSeconds',
      type: 'number',
      required: true,
      min: 10,
      max: 45,
      defaultValue: 20,
    },
    {
      name: 'hivemindSeconds',
      type: 'number',
      required: true,
      min: 4,
      max: 15,
      defaultValue: 6,
    },
    {
      name: 'bombMinFuseSeconds',
      type: 'number',
      required: true,
      min: 10,
      max: 30,
      defaultValue: 15,
    },
    {
      name: 'bombMaxFuseSeconds',
      type: 'number',
      required: true,
      min: 15,
      max: 60,
      defaultValue: 28,
    },
    {
      name: 'defaultStrikeThreshold',
      type: 'number',
      required: true,
      min: 1,
      max: 99,
      defaultValue: 3,
    },
    {
      name: 'maxPartyDevices',
      type: 'number',
      required: true,
      min: 2,
      max: 12,
      defaultValue: 10,
    },
    {
      name: 'juryConsensusMode',
      type: 'select',
      required: true,
      defaultValue: 'majority',
      options: [
        { label: '50% Majority Consensus', value: 'majority' },
        { label: '2-Vote Fast Consensus', value: 'two_votes' },
        { label: 'Host Final Call', value: 'host_override' },
      ],
    },
    {
      name: 'enableOnScreenTimer',
      type: 'checkbox',
      defaultValue: true,
    },
    {
      name: 'enableForfeitRandomizer',
      type: 'checkbox',
      admin: unused,
      defaultValue: true,
    },
    {
      name: 'enableAudioHaptics',
      type: 'checkbox',
      defaultValue: true,
    },
    {
      name: 'strictSafePlayMode',
      type: 'checkbox',
      admin: unused,
      defaultValue: true,
    },
    {
      name: 'safeForfeits',
      type: 'array',
      fields: [
        {
          name: 'text',
          type: 'text',
          required: true,
        },
      ],
    },
  ],
}
