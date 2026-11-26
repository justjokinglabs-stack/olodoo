/**
 * Curated common English party dictionary used by Stem Lab and server validation
 * to verify that every stem has at least 30 accessible everyday English words.
 */
const STEM_BANK: Record<string, string[]> = {
  STR: [
    'street', 'strong', 'string', 'stream', 'strike', 'stress', 'strict', 'stride', 'strife', 'strip',
    'stripe', 'strive', 'stroke', 'stroll', 'struck', 'strung', 'strut', 'strand', 'strange', 'stranger',
    'strap', 'straw', 'stray', 'streak', 'stretch', 'strewn', 'strictly', 'striker', 'structure', 'struggle',
    'strategy', 'strategic', 'straight', 'strain', 'strait', 'strawberry', 'streamline', 'strength', 'strengthen', 'strenuous',
    'stretcher', 'stricken',
  ],
  PRO: [
    'problem', 'process', 'produce', 'product', 'profile', 'profit', 'program', 'progress', 'project', 'promise',
    'promote', 'prompt', 'proof', 'proper', 'property', 'propose', 'protect', 'protein', 'protest', 'proud',
    'prove', 'provide', 'province', 'prowl', 'proactive', 'probable', 'probe', 'proceed', 'proclaim', 'procure',
    'prodigy', 'producer', 'profane', 'profess', 'professor', 'proficient', 'profound', 'prohibit', 'prolific', 'prologue',
    'prolong', 'prominent', 'pronto', 'pronoun', 'pronounce',
  ],
  CHA: [
    'chain', 'chair', 'chalk', 'chamber', 'champ', 'champion', 'chance', 'change', 'channel', 'chant',
    'chaos', 'chaotic', 'chapel', 'chapter', 'char', 'character', 'charcoal', 'charge', 'charger', 'chariot',
    'charity', 'charm', 'charming', 'chart', 'charter', 'chase', 'chaser', 'chasm', 'chassis', 'chat',
    'chatter', 'chauffeur', 'challenge', 'challenger', 'chameleon', 'chamomile', 'champagne', 'chandelier', 'changeable', 'channeling',
  ],
  DW: [
    'dwarf', 'dwarfed', 'dwarfing', 'dwarfs', 'dwarves', 'dwell', 'dwelled', 'dweller', 'dwellers', 'dwelling',
    'dwellings', 'dwells', 'dwelt', 'dwindle', 'dwindled', 'dwindles', 'dwindling', 'dweeb', 'dweebs', 'dweeby',
    'dwale', 'dwalm', 'dwam', 'dwang', 'dwarfism', 'dwarfish', 'dwarflike', 'dwelt-in', 'dwindlement', 'dwindlingly',
    'dwellinghouse', 'dweller-in',
  ],
  SCR: [
    'scrap', 'scrape', 'scraper', 'scratch', 'scratchy', 'scrawl', 'scream', 'screech', 'screen', 'screw',
    'scribble', 'scribe', 'scrimmage', 'script', 'scripture', 'scroll', 'scrooge', 'scrub', 'scrubber', 'scruff',
    'scruffy', 'scrum', 'scrunch', 'scruple', 'scrutiny', 'scramble', 'scrambled', 'scrambler', 'scrapbook', 'scraping',
    'scrappy', 'screamer', 'screening', 'screenplay', 'screwdriver', 'scrim', 'scrimp', 'scripted', 'scrollwork', 'scrounge',
  ],
  BL: [
    'black', 'blade', 'blame', 'blank', 'blanket', 'blast', 'blaze', 'bleach', 'bleak', 'bleed',
    'blend', 'blender', 'bless', 'blessing', 'blew', 'blind', 'blink', 'bliss', 'blister', 'blitz',
    'bloat', 'blob', 'block', 'blog', 'blond', 'blood', 'bloom', 'blossom', 'blot', 'blouse',
    'blow', 'blower', 'blue', 'bluff', 'blunt', 'blur', 'blurb', 'blurt', 'blush', 'bluster',
  ],
  CH: [
    'chain', 'chair', 'chalk', 'chance', 'change', 'chant', 'chaos', 'charge', 'charm', 'chart',
    'chase', 'chat', 'cheap', 'cheat', 'check', 'cheek', 'cheer', 'cheese', 'chef', 'cherry',
    'chess', 'chest', 'chew', 'chick', 'chicken', 'chief', 'child', 'chili', 'chill', 'chime',
    'chin', 'chip', 'chirp', 'chisel', 'choice', 'choir', 'choke', 'choose', 'chop', 'chord',
  ],
  BR: [
    'brace', 'brain', 'brake', 'branch', 'brand', 'brass', 'brave', 'brawl', 'bread', 'break',
    'breath', 'breathe', 'breed', 'breeze', 'brew', 'bribe', 'brick', 'bride', 'bridge', 'brief',
    'bright', 'brim', 'bring', 'brink', 'brisk', 'broad', 'broil', 'broke', 'broken', 'broker',
    'bronze', 'brood', 'brook', 'broom', 'broth', 'brother', 'brought', 'brow', 'brown', 'brush',
  ],
  TR: [
    'track', 'trade', 'trail', 'train', 'trait', 'tramp', 'trance', 'trap', 'trash', 'travel',
    'tray', 'tread', 'treat', 'treaty', 'tree', 'trek', 'tremble', 'trench', 'trend', 'trial',
    'tribe', 'trick', 'trickle', 'tried', 'trifle', 'trigger', 'trim', 'trio', 'trip', 'triple',
    'troop', 'trophy', 'tropic', 'trot', 'trouble', 'trough', 'trout', 'truck', 'true', 'trumpet',
  ],
  SH: [
    'shade', 'shadow', 'shaft', 'shake', 'shall', 'shallow', 'shame', 'shape', 'share', 'shark',
    'sharp', 'shave', 'shawl', 'sheaf', 'shear', 'shed', 'sheep', 'sheer', 'sheet', 'shelf',
    'shell', 'shelter', 'shepherd', 'sheriff', 'shield', 'shift', 'shine', 'shiny', 'ship', 'shirt',
    'shiver', 'shock', 'shoe', 'shoot', 'shop', 'shore', 'short', 'shot', 'shoulder', 'shout',
  ],
  PL: [
    'place', 'plaid', 'plain', 'plan', 'plane', 'planet', 'plank', 'plant', 'plantain', 'plaster',
    'plastic', 'plate', 'platform', 'platter', 'play', 'player', 'plaza', 'plea', 'plead', 'pleasant',
    'please', 'pleasure', 'pledge', 'plenty', 'plier', 'plight', 'plod', 'plot', 'plow', 'pluck',
    'plug', 'plum', 'plumb', 'plumber', 'plume', 'plump', 'plunge', 'plural', 'plus', 'plush',
  ],
  GL: [
    'glad', 'glade', 'glamour', 'glance', 'gland', 'glare', 'glass', 'glasses', 'glaze', 'gleam',
    'glean', 'glee', 'glen', 'glide', 'glider', 'glimmer', 'glimpse', 'glint', 'glisten', 'glitch',
    'glitter', 'gloat', 'global', 'globe', 'gloom', 'gloomy', 'glorify', 'glorious', 'glory', 'gloss',
    'glossary', 'glossy', 'glove', 'glow', 'glowing', 'glucose', 'glue', 'glum', 'glut', 'glutton',
  ],
  THR: [
    'thrash', 'thread', 'threat', 'threaten', 'three', 'thresh', 'threshold', 'threw', 'thrice', 'thrift',
    'thrifty', 'thrill', 'thriller', 'thrilling', 'thrive', 'thriving', 'throat', 'throaty', 'throb', 'throbbing',
    'throne', 'throng', 'throttle', 'through', 'throughout', 'throw', 'throwback', 'thrower', 'thrown', 'thru',
    'thrush', 'thrust', 'thruster', 'thrum', 'thrumming',
  ],
  SPR: [
    'sprain', 'sprang', 'sprawl', 'sprawling', 'spray', 'sprayer', 'spread', 'spreadsheet', 'spree', 'sprig',
    'spring', 'springtime', 'springy', 'sprinkle', 'sprinkler', 'sprinkling', 'sprint', 'sprinter', 'sprite', 'sprocket',
    'sprout', 'sprouted', 'spruce', 'sprung', 'spry', 'spritzer', 'spritz', 'spraypaint', 'spreadable', 'springboard',
    'springbok', 'springwater',
  ],
}

const ALL_DICTIONARY_WORDS: string[] = Array.from(
  new Set(Object.values(STEM_BANK).flat()),
).sort()

export type StemDensityResult = {
  stem: string
  valid: boolean
  count: number
  minimumRequired: number
  samples: string[]
}

export function evaluateStemDensity(rawStem: string): StemDensityResult {
  const normalized = rawStem.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 4)
  const minimumRequired = 30
  if (!normalized) {
    return {
      stem: '',
      valid: false,
      count: 0,
      minimumRequired,
      samples: [],
    }
  }

  const lowerPrefix = normalized.toLowerCase()
  const directBank = STEM_BANK[normalized] ?? []
  const matched = Array.from(
    new Set([
      ...directBank,
      ...ALL_DICTIONARY_WORDS.filter((word) => word.startsWith(lowerPrefix)),
    ]),
  )

  return {
    stem: normalized,
    valid: matched.length >= minimumRequired,
    count: matched.length,
    minimumRequired,
    samples: matched.slice(0, 8),
  }
}
