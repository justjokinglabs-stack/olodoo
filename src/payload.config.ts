import path from 'path'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { resendAdapter } from '@payloadcms/email-resend'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import { en as adminLanguage } from '@payloadcms/translations/languages/en'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import { Admins } from './collections/Admins'
import { AuditLogs } from './collections/AuditLogs'
import { Media } from './collections/Media'
import { Folders } from './collections/Folders'
import { PartyPacks } from './collections/PartyPacks'
import { PartyRooms } from './collections/PartyRooms'
import { MatchSummaries } from './collections/MatchSummaries'
import { Prompts } from './collections/Prompts'
import { Stems } from './collections/Stems'
import { Tags } from './collections/Tags'
import { GameMechanics } from './globals/GameMechanics'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// D-007: our own Postgres (Neon, D-039) and Vercel Blob.
export default buildConfig({
  admin: {
    user: Admins.slug,
    constrainWidth: true,
    dashboard: {
      widgets: [],
      defaultLayout: [
        { widgetSlug: 'activity', width: 'full' },
        { widgetSlug: 'collections', width: 'full' },
      ],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: { 'en': adminLanguage },
  },
  collections: [
    Admins,
    Media,
    Folders,
    Tags,
    Prompts,
    Stems,
    PartyPacks,
    PartyRooms,
    MatchSummaries,
    AuditLogs,
  ],
  globals: [GameMechanics],
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  localization: {
    locales: [{ code: 'en', label: 'English' }],
    fallback: true,
    defaultLocale: 'en',
  },
  // Payload refuses to start with an empty secret, so a missing env var fails closed.
  secret: process.env.PAYLOAD_SECRET ?? '',
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL },
    idType: 'uuid',
    // Schema changes go through committed migrations only (P2.03), never dev push.
    push: false,
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  // Password-reset email (P2.09). Without a key, Payload writes emails to the server log instead.
  email: process.env.RESEND_API_KEY
    ? resendAdapter({
        apiKey: process.env.RESEND_API_KEY,
        defaultFromAddress: process.env.EMAIL_FROM ?? '',
        defaultFromName: 'Olodo Uprising',
      })
    : undefined,
  editor: lexicalEditor(),
  graphQL: { disable: true },
  // Payload 4 takes storage adapters under `storage`, not `plugins`.
  storage: [
    vercelBlobStorage({
      // Media is publicly readable, so serve straight from the Blob CDN instead of proxying through Payload.
      collections: { media: { disablePayloadAccessControl: true } },
      token: process.env.BLOB_READ_WRITE_TOKEN,
    }),
  ],
})
