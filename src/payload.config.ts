import path from 'path'
import { buildFigmaConfig } from '@payloadcms/figma'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { en as adminLanguage } from '@payloadcms/translations/languages/en'
import { fileURLToPath } from 'url'
import { Admins } from './collections/Admins'
import { AuditLogs } from './collections/AuditLogs'
import { Media } from './collections/Media'
import { Folders } from './collections/Folders'
import { PartyPacks } from './collections/PartyPacks'
import { PartyRooms } from './collections/PartyRooms'
import { Prompts } from './collections/Prompts'
import { Stems } from './collections/Stems'
import { Tags } from './collections/Tags'
import { GameMechanics } from './globals/GameMechanics'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildFigmaConfig({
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
  plugins: [mcpPlugin({})],
  figma: {},
})
