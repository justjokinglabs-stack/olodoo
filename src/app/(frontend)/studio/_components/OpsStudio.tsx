'use client'

import { useEffect, useState, useTransition, type ChangeEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Icon, Sticker, type IconName } from '@/client/ArcadePrimitives'
import { MECHANIC_LIMITS, STRIKE_THRESHOLD, STRIKE_THRESHOLD_OPTIONS } from '@/shared/game/gameLimits'
import { evaluateStemDensity } from '@/lib/stemDictionary'
import {
  addStemOpsAction,
  bulkImportPromptsOpsAction,
  saveMechanicsOpsAction,
  savePartyPackOpsAction,
  savePromptOpsAction,
} from '@/app/(frontend)/actions'
import type {
  ActiveRoomSummary,
  CatalogAuditEntry,
  CatalogMechanics,
  CatalogPartyPack,
  CatalogPrompt,
  CatalogStem,
  GameCatalog,
  PartyPackMode,
  PromptCategory,
} from '@/shared/contract/types'

function parseCsvMatrix(csvText: string): string[][] {
  const rows: string[][] = []
  let currentRow: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < csvText.length; i += 1) {
    const ch = csvText[i]
    const next = csvText[i + 1]
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"'
        i += 1
      } else if (ch === '"') {
        inQuotes = false
      } else {
        field += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      currentRow.push(field.trim())
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i += 1
      currentRow.push(field.trim())
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow)
      }
      currentRow = []
      field = ''
    } else {
      field += ch
    }
  }
  currentRow.push(field.trim())
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow)
  }
  return rows
}

function downloadBrowserFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

type AdminView = 'overview' | 'prompts' | 'stems' | 'mechanics' | 'audit'
type SimulatorRole = 'host' | 'innocent' | 'fake_olodo' | 'jury'

const PACK_MODE_LEGEND = [
  ['Fake Olodo', 'fake_olodo', 'lime'],
  ['Bomb Link', 'bomb_link', 'cyan'],
  ['Hivemind', 'hivemind', 'violet'],
  ['Fib & Flame', 'fib_flame', 'orange'],
  ['Crossfire', 'crossfire', 'gray'],
] as const

// Same note as the admin fields in src/globals/GameMechanics.ts.
const UNUSED_SETTING_NOTE = 'Not used by the game yet (see PLAN.md P2.24)'

function MultiRolePhoneSimulator({
  role,
  onRoleChange,
  previewCopy,
  previewCategory,
  secretWord,
}: {
  role: SimulatorRole
  onRoleChange: (r: SimulatorRole) => void
  previewCopy: string
  previewCategory: string
  secretWord: string
}) {
  return (
    <div className="simulator-wrap">
      <div className="simulator-header">
        <div>
          <span className="live-dot" /> LIVE MULTI-ROLE SIMULATOR
        </div>
        <strong>{role.toUpperCase()}</strong>
      </div>
      <div className="sim-role-tabs">
        {(
          [
            ['host', 'HOST'],
            ['innocent', 'INNOCENT'],
            ['fake_olodo', 'IMPOSTOR'],
            ['jury', 'JURY'],
          ] as const
        ).map(([id, label]) => (
          <button
            type="button"
            key={id}
            className={role === id ? 'active' : ''}
            onClick={() => onRoleChange(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="iphone">
        <div className="island" />
        <div className="phone-top">
          <span>9:41</span>
          <b>OLODO!</b>
          <span>RM K7X9</span>
        </div>
        <div className="phone-category">
          {previewCategory} <span>{role.toUpperCase()}</span>
        </div>
        <article
          className={`phone-prompt ${role === 'fake_olodo' ? 'sim-impostor' : role === 'jury' ? 'sim-jury' : ''}`}
        >
          <small>
            {role === 'fake_olodo'
              ? 'SECRET IMPOSTOR ROLE'
              : role === 'innocent'
                ? `SECRET: ${secretWord}`
                : role === 'jury'
                  ? 'LINKED JURY BUZZER'
                  : 'HOST CONTROLLER'}
          </small>
          <div>
            <Icon
              name={
                role === 'fake_olodo'
                  ? 'eye'
                  : role === 'jury'
                    ? 'gavel'
                    : role === 'innocent'
                      ? 'shield'
                      : 'bolt'
              }
              size={16}
            />
          </div>
          <h3>
            {role === 'fake_olodo'
              ? 'YOU ARE THE FAKE OLODO — BLEND IN!'
              : role === 'jury'
                ? 'Did Tobi answer before zero?'
                : previewCopy}
          </h3>
          <p>
            {role === 'fake_olodo'
              ? 'Secret phrase redacted on this device by server projection.'
              : 'Synchronized across linked phones via Payload room state.'}
          </p>
        </article>
        <div className="phone-timer">
          <svg viewBox="0 0 50 50">
            <circle cx="25" cy="25" r="21" />
            <circle className="progress" cx="25" cy="25" r="21" />
          </svg>
          <strong>5</strong>
        </div>
        <div className="phone-actions">
          <button type="button">{role === 'jury' ? 'VALID ✓' : 'PASS →'}</button>
          <button type="button">{role === 'jury' ? 'OLODO! ×' : 'STRIKE ×'}</button>
        </div>
        <div className="home-bar" />
      </div>
    </div>
  )
}

export function OpsStudio({
  catalog,
  liveRooms,
  auditLogs,
  adminEmail,
}: {
  catalog: GameCatalog
  liveRooms: ActiveRoomSummary[]
  auditLogs: CatalogAuditEntry[]
  adminEmail: string | null
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [view, setView] = useState<AdminView>('overview')
  const [simRole, setSimRole] = useState<SimulatorRole>('host')
  const [toast, setToast] = useState<string | null>(null)
  const [globalQuery, setGlobalQuery] = useState('')

  // Live local mirrors backed by server catalog
  const [prompts, setPrompts] = useState<CatalogPrompt[]>(catalog.prompts)
  const [stems, setStems] = useState<CatalogStem[]>(catalog.stems)
  const [partyPacks, setPartyPacks] = useState<CatalogPartyPack[]>(catalog.partyPacks)
  const [mechanics, setMechanics] = useState<CatalogMechanics>(catalog.mechanics)
  const [selectedPromptPreview, setSelectedPromptPreview] = useState(
    catalog.prompts[0]?.prompt ?? 'Name three animals that live in water.',
  )

  useEffect(() => {
    setPrompts(catalog.prompts)
    setStems(catalog.stems)
    setPartyPacks(catalog.partyPacks)
    setMechanics(catalog.mechanics)
  }, [catalog])

  // Save handlers refresh even after a failed action: that drops the optimistic local
  // edit, and an expired session makes /studio redirect to the login page.
  const notify = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 4200)
  }

  const navLinks: Array<{ id: AdminView; label: string; icon: IconName; count?: number }> = [
    { id: 'overview', label: 'Mission Control', icon: 'home' },
    {
      id: 'prompts',
      label: 'Prompts & Party Packs',
      icon: 'layers',
      count: prompts.length + partyPacks.length,
    },
    { id: 'stems', label: 'Stem Lab', icon: 'terminal', count: stems.length },
    { id: 'mechanics', label: 'Game Mechanics', icon: 'sliders' },
    { id: 'audit', label: 'Audit & Rollback', icon: 'history' },
  ]

  const activeFakePack = partyPacks.find((p) => p.gameMode === 'fake_olodo')
  const previewCategory =
    view === 'stems'
      ? 'STEM TRAP'
      : simRole === 'fake_olodo' || simRole === 'innocent'
        ? activeFakePack?.categoryHint ?? 'PARTY FEAST'
        : 'QUICK FIRE'

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="brand-mark">O</div>
          <div>
            <strong>
              OLODO <span>UPRISING</span>
            </strong>
            <small>
              <i /> OPS STUDIO v1.0
            </small>
          </div>
        </div>

        <nav>
          {navLinks.map((link) => (
            <button
              type="button"
              key={link.id}
              className={view === link.id ? 'active' : ''}
              onClick={() => setView(link.id)}
            >
              <i>
                <Icon name={link.icon} size={15} />
              </i>
              <span>{link.label}</span>
              {typeof link.count === 'number' && <b>{link.count}</b>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="edge-card">
            <header>
              <span>
                <i /> PAYLOAD CLOUD
              </span>
              <strong>CONNECTED</strong>
            </header>
            <div>
              <span className="edge-bar-fill" />
            </div>
            <footer>
              <span>{liveRooms.length} recent rooms</span>
            </footer>
          </div>
          <Link href="/admin" className="cms-direct-link">
            Open Payload Admin (/admin) ↗
          </Link>
          <Link href="/studio/lab" className="back-game block">
            → Test 3-Phone Linked Stage
          </Link>
          <Link href="/" className="back-game block">
            ← Return to Player App
          </Link>
        </div>
      </aside>

      <div className="admin-content">
        <header className="admin-topbar">
          <div className="global-search">
            <Icon name="search" size={14} />
            <input
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Filter prompts, party packs, stems, or room codes..."
            />
            <kbd>⌘ K</kbd>
          </div>
          <div className="topbar-right">
            <div className="rooms">
              <i />
              <span>
                <strong>{liveRooms.length}</strong> RECENT ROOMS
              </span>
            </div>
            <button
              type="button"
              className="deploy"
              onClick={() => {
                router.refresh()
                notify('Synced fresh snapshot from Payload CMS.')
              }}
            >
              {isPending ? 'SYNCING...' : 'REFRESH LIVE DATA'} <kbd>↻</kbd>
            </button>
          </div>
        </header>

        {toast && <div className="ops-toast">{toast}</div>}

        <div className="admin-workspace">
          <main>
            {view === 'overview' && (
              <OverviewPanel
                prompts={prompts}
                stems={stems}
                partyPacks={partyPacks}
                liveRooms={liveRooms}
                auditLogs={auditLogs}
                adminEmail={adminEmail}
                onOpenStems={() => setView('stems')}
              />
            )}
            {view === 'prompts' && (
              <ContentCmsPanel
                prompts={prompts}
                partyPacks={partyPacks}
                searchQuery={globalQuery}
                onPreviewChange={setSelectedPromptPreview}
                onBulkImportPrompts={(imported) => {
                  setPrompts((prev) => {
                    const existingCodes = new Set(prev.map((p) => p.code))
                    const fresh = imported.filter((p) => !existingCodes.has(p.code))
                    return [...fresh, ...prev]
                  })
                  startTransition(async () => {
                    const res = await bulkImportPromptsOpsAction(imported)
                    notify(res.message)
                    router.refresh()
                  })
                }}
                onSavePrompt={(nextPrompt) => {
                  setPrompts((prev) => {
                    const idx = prev.findIndex((p) => p.code === nextPrompt.code)
                    if (idx >= 0) {
                      const copy = [...prev]
                      copy[idx] = nextPrompt
                      return copy
                    }
                    return [nextPrompt, ...prev]
                  })
                  setSelectedPromptPreview(nextPrompt.prompt)
                  startTransition(async () => {
                    const res = await savePromptOpsAction(nextPrompt)
                    notify(res.message)
                    router.refresh()
                  })
                }}
                onSavePartyPack={(nextPack) => {
                  setPartyPacks((prev) => [nextPack, ...prev])
                  setSelectedPromptPreview(nextPack.promptText)
                  startTransition(async () => {
                    const res = await savePartyPackOpsAction({
                      code: nextPack.code,
                      title: nextPack.title,
                      gameMode: nextPack.gameMode,
                      categoryHint: nextPack.categoryHint,
                      promptText: nextPack.promptText,
                      secretWord: nextPack.secretWord ?? undefined,
                      truthAnswer: nextPack.truthAnswer ?? undefined,
                      timerSeconds: nextPack.timerSeconds,
                      difficulty: nextPack.difficulty,
                    })
                    notify(res.message)
                    router.refresh()
                  })
                }}
              />
            )}
            {view === 'stems' && (
              <StemLabPanel
                stems={stems}
                onPreviewStem={(letters) =>
                  setSelectedPromptPreview(`Say a word beginning with “${letters}—”`)
                }
                onCreateStem={(input) => {
                  const density = evaluateStemDensity(input.letters)
                  if (!density.valid) {
                    notify(`Blocked: ${density.stem} has only ${density.count} words (30 required).`)
                    return
                  }
                  const optimistic: CatalogStem = {
                    id: `staged-${density.stem}`,
                    letters: density.stem,
                    slug: density.stem.toLowerCase(),
                    tier: input.tier,
                    difficulty: input.difficulty,
                    timerSeconds: input.timerSeconds,
                    validWordCount: density.count,
                    sampleWords: density.samples.slice(0, 6),
                    chokeRate: 0,
                    attemptsCount: 0,
                    active: true,
                  }
                  setStems((prev) => [
                    optimistic,
                    ...prev.filter((s) => s.letters !== density.stem),
                  ])
                  startTransition(async () => {
                    const res = await addStemOpsAction(input)
                    notify(res.message)
                    router.refresh()
                  })
                }}
              />
            )}
            {view === 'mechanics' && (
              <MechanicsPanel
                mechanics={mechanics}
                onSave={(updated) => {
                  setMechanics(updated)
                  startTransition(async () => {
                    const res = await saveMechanicsOpsAction(updated)
                    notify(res.message)
                    router.refresh()
                  })
                }}
              />
            )}
            {view === 'audit' && (
              <AuditPanel
                auditLogs={auditLogs}
                searchQuery={globalQuery}
                onExportNotify={notify}
                onRollback={() => {
                  const baseline: CatalogMechanics = {
                    ...mechanics,
                    quickFireSeconds: 5,
                    socialSkillsSeconds: 10,
                    multiAnswerSeconds: 5,
                    bluffInputSeconds: 20,
                    hivemindSeconds: 6,
                    defaultStrikeThreshold: 3,
                    maxPartyDevices: 10,
                    juryConsensusMode: 'majority',
                    enableOnScreenTimer: true,
                    enableForfeitRandomizer: true,
                    enableAudioHaptics: true,
                    strictSafePlayMode: true,
                  }
                  setMechanics(baseline)
                  startTransition(async () => {
                    const res = await saveMechanicsOpsAction(baseline)
                    notify(res.ok ? `Baseline v1.0.0 restored. ${res.message}` : res.message)
                    router.refresh()
                  })
                }}
              />
            )}
          </main>

          <aside className="preview-pane">
            <MultiRolePhoneSimulator
              role={simRole}
              onRoleChange={setSimRole}
              previewCopy={selectedPromptPreview}
              previewCategory={previewCategory}
              secretWord={activeFakePack?.secretWord ?? 'SMOKEY JOLLOF RICE'}
            />
          </aside>
        </div>
      </div>
    </div>
  )
}

function OverviewPanel({
  prompts,
  stems,
  partyPacks,
  liveRooms,
  auditLogs,
  adminEmail,
  onOpenStems,
}: {
  prompts: CatalogPrompt[]
  stems: CatalogStem[]
  partyPacks: CatalogPartyPack[]
  liveRooms: ActiveRoomSummary[]
  auditLogs: CatalogAuditEntry[]
  adminEmail: string | null
  onOpenStems: () => void
}) {
  // Every figure here is counted from the loaded data; the stem floor is the Stems collection's validator.
  const totalSeats = liveRooms.reduce((acc, r) => acc + r.playerCount, 0)
  const stockedPackModes = new Set(partyPacks.map((p) => p.gameMode)).size
  const kpis = [
    ['RECENT PARTY ROOMS', `${liveRooms.length} ROOMS`, `${totalSeats} seats in them`, 'cyan'],
    [
      'PARTY PACK INVENTORY',
      `${partyPacks.length} PACKS`,
      `${stockedPackModes} of ${PACK_MODE_LEGEND.length} pack modes stocked`,
      'lime',
    ],
    ['CLASSIC PROMPT CARDS', `${prompts.filter((p) => p.active).length} / ${prompts.length}`, 'active / total', 'orange'],
    ['VALIDATED WORD STEMS', `${stems.length} STEMS`, 'Min 30-word floor', 'violet'],
  ] as const

  return (
    <div className="admin-module">
      <div className="admin-title">
        <div>
          <span className="eyebrow">MISSION CONTROL</span>
          <h1 className="wrap-anywhere">{adminEmail ? `Hello, ${adminEmail}.` : 'Hello.'}</h1>
          <p>Payload inventory and the most recently updated rooms, as of the last refresh.</p>
        </div>
        <Link href="/studio/lab" className="primary-btn">
          <Icon name="users" size={14} /> Open 3-Phone Linked Stage
        </Link>
      </div>

      <div className="metric-grid">
        {kpis.map((m, idx) => (
          <article key={m[0]}>
            <header>
              <span>{m[0]}</span>
              <i className={m[3]}>
                <Icon
                  name={(['users', 'layers', 'cards', 'terminal'] as IconName[])[idx]}
                  size={13}
                />
              </i>
            </header>
            <strong>{m[1]}</strong>
            <footer>
              <b>LIVE</b>
              <span>{m[2]}</span>
            </footer>
          </article>
        ))}
      </div>

      <div className="chart-grid">
        <article className="panel playthrough">
          <header>
            <div>
              <h3>Linked Multiplayer Mode Share</h3>
              <p>Party packs per pack-based mode (the jury modes use stems and prompts)</p>
            </div>
            <Sticker tone="dark">{PACK_MODE_LEGEND.length} MODES</Sticker>
          </header>
          <div className="donut-row">
            <div className="donut">
              <div>
                <strong>{partyPacks.length}</strong>
                <span>PACKS</span>
              </div>
            </div>
            <div className="legend">
              {PACK_MODE_LEGEND.map(([label, key, color]) => {
                const count = partyPacks.filter((p) => p.gameMode === key).length
                return (
                  <div key={key}>
                    <i className={color} />
                    <span>{label}</span>
                    <strong>{count} packs</strong>
                  </div>
                )
              })}
            </div>
          </div>
        </article>

        <article className="panel choke">
          <header>
            <div>
              <h3>The Hesitation Board</h3>
              <p>Choke rates as stored in Payload; gameplay does not record them yet</p>
            </div>
            <Sticker tone="dark">STORED</Sticker>
          </header>
          {stems.slice(0, 4).map((s, idx) => (
            <div className="choke-row" key={s.letters}>
              <b>0{idx + 1}</b>
              <code>{s.letters}</code>
              <div>
                <span style={{ width: `${Math.min(100, s.chokeRate)}%` }} />
              </div>
              <strong>{s.chokeRate}%</strong>
              <small>{s.attemptsCount.toLocaleString()} tries</small>
            </div>
          ))}
          <button type="button" className="text-button" onClick={onOpenStems}>
            Open Stem Lab <Icon name="arrow" size={13} />
          </button>
        </article>
      </div>

      <article className="activity panel">
        <header>
          <div>
            <h3>Live Linked Rooms &amp; System Stream</h3>
            <p>Active rooms in `party-rooms` + recent `audit-logs`</p>
          </div>
          <span className="streaming">
            <i /> SNAPSHOT
          </span>
        </header>
        {liveRooms.map((rm) => (
          <div className="activity-row" key={rm.roomCode}>
            <code>
              {rm.updatedAt ? new Date(rm.updatedAt).toISOString().slice(11, 19) : 'NOW'}
            </code>
            <span className="event cyan">PARTY_ROOM</span>
            <strong>Room {rm.roomCode}</strong>
            <span>
              {rm.activeMode.replace('_', ' ').toUpperCase()} · {rm.playerCount} phones ·{' '}
              {rm.status.toUpperCase()}
            </span>
            <b>R{rm.round}</b>
          </div>
        ))}
        {auditLogs.slice(0, 4).map((entry) => (
          <div className="activity-row" key={entry.id}>
            <code>
              {entry.createdAt
                ? new Date(entry.createdAt).toISOString().slice(11, 19)
                : 'SYNC'}
            </code>
            <span className="event orange">{entry.actionCode}</span>
            <strong>{entry.resourceKey}</strong>
            <span>{entry.summary}</span>
            <b>{entry.actorName}</b>
          </div>
        ))}
      </article>
    </div>
  )
}

function ContentCmsPanel({
  prompts,
  partyPacks,
  searchQuery,
  onPreviewChange,
  onBulkImportPrompts,
  onSavePrompt,
  onSavePartyPack,
}: {
  prompts: CatalogPrompt[]
  partyPacks: CatalogPartyPack[]
  searchQuery: string
  onPreviewChange: (text: string) => void
  onBulkImportPrompts: (rows: CatalogPrompt[]) => void
  onSavePrompt: (p: CatalogPrompt) => void
  onSavePartyPack: (p: CatalogPartyPack) => void
}) {
  const [subTab, setSubTab] = useState<'classic' | 'party'>('party')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [packModeFilter, setPackModeFilter] = useState<'all' | PartyPackMode>('all')
  const [editingPrompt, setEditingPrompt] = useState<CatalogPrompt | null>(null)
  const [creatingPack, setCreatingPack] = useState(false)
  const [csvModalOpen, setCsvModalOpen] = useState(false)
  const [csvRaw, setCsvRaw] = useState(
    [
      'code,prompt,helper,category,difficulty,answersRequired',
      'QF-088,"Name three street snacks sold after sunset.","Shout all 3 before zero!",Quick Fire,Easy,3',
      'BS-089,"Name movies where the villain had a point.","Go clockwise — no repeats!",Brainstorms,Medium,1',
      'NM-090,"Count backwards from 43 by 4s.","One slip and the group hits OLODO!",No Mercy,Brutal,1',
    ].join('\n'),
  )

  const parsedCsvPrompts = (() => {
    const matrix = parseCsvMatrix(csvRaw)
    if (matrix.length === 0) return []
    const startIdx = matrix[0][0]?.toLowerCase() === 'code' ? 1 : 0
    return matrix
      .slice(startIdx)
      .map((cols, idx): CatalogPrompt | null => {
        const code = (cols[0] ?? '').toUpperCase()
        const prompt = cols[1] ?? ''
        if (!code || prompt.length < 5) return null
        const helper = cols[2] || 'Judge quickly as a circle!'
        const rawCat = cols[3] as PromptCategory
        const allowedCats: PromptCategory[] = [
          'Quick Fire',
          'Brainstorms',
          'Under Pressure',
          'No Mercy',
          'Social Skills',
        ]
        const category = allowedCats.includes(rawCat) ? rawCat : 'Quick Fire'
        const rawDiff = cols[4] as CatalogPrompt['difficulty']
        const difficulty = (['Easy', 'Medium', 'Hard', 'Brutal'] as const).includes(rawDiff)
          ? rawDiff
          : 'Medium'
        const answersRequired = Math.max(1, Number(cols[5] || 1))
        return {
          id: `staged-csv-${idx}`,
          code,
          slug: code.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          prompt,
          helper,
          category,
          playStyle:
            answersRequired >= 3 ? 'INDIVIDUAL · 3 ANSWERS' : 'INDIVIDUAL · 1 ANSWER',
          answersRequired,
          difficulty,
          active: true,
        }
      })
      .filter((item): item is CatalogPrompt => Boolean(item))
  })()

  const handleCsvFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvRaw(reader.result)
      }
    }
    reader.readAsText(file)
  }

  // New Party Pack modal state
  const [packCode, setPackCode] = useState('FO-009')
  const [packTitle, setPackTitle] = useState('')
  const [packMode, setPackMode] = useState<PartyPackMode>('fake_olodo')
  const [packHint, setPackHint] = useState('NIGHTLIFE & VIBES')
  const [packPrompt, setPackPrompt] = useState('')
  const [packSecret, setPackSecret] = useState('')

  const q = searchQuery.trim().toLowerCase()
  const visiblePrompts = prompts.filter((p) => {
    const catOk = categoryFilter === 'All' || p.category === categoryFilter
    const searchOk =
      !q || p.code.toLowerCase().includes(q) || p.prompt.toLowerCase().includes(q)
    return catOk && searchOk
  })

  const visiblePacks = partyPacks.filter((p) => {
    const modeOk = packModeFilter === 'all' || p.gameMode === packModeFilter
    const searchOk =
      !q ||
      p.code.toLowerCase().includes(q) ||
      p.title.toLowerCase().includes(q) ||
      p.promptText.toLowerCase().includes(q)
    return modeOk && searchOk
  })

  return (
    <div className="admin-module">
      <div className="admin-title">
        <div>
          <span className="eyebrow">CONTENT SYSTEM</span>
          <h1>Prompt &amp; Party Pack CMS</h1>
          <p>Manage linked multiplayer game packs and classic pass-and-play prompt cards.</p>
        </div>
        <div className="admin-actions">
          <button
            type="button"
            className="secondary-btn"
            onClick={() => setCsvModalOpen(true)}
          >
            <Icon name="upload" size={13} /> Bulk Import CSV
          </button>
          <button
            type="button"
            className="secondary-btn"
            onClick={() =>
              setEditingPrompt({
                id: `staged-${Date.now()}`,
                code: `QF-0${prompts.length + 10}`,
                slug: `qf-0${prompts.length + 10}`,
                prompt: 'Name three songs that make everyone rush the dancefloor.',
                helper: 'Shout all 3 before zero!',
                category: 'Quick Fire',
                playStyle: 'INDIVIDUAL · 3 ANSWERS',
                answersRequired: 3,
                difficulty: 'Easy',
                active: true,
              })
            }
          >
            <Icon name="plus" size={13} /> New Classic Prompt
          </button>
          <button
            type="button"
            className="primary-btn"
            onClick={() => setCreatingPack(true)}
          >
            <Icon name="plus" size={13} /> New Linked Party Pack
          </button>
        </div>
      </div>

      <div className="tier-tabs">
        <button
          type="button"
          className={subTab === 'party' ? 'active' : ''}
          onClick={() => setSubTab('party')}
        >
          Linked Party Packs <span>{partyPacks.length} MULTIPLAYER PACKS</span>
        </button>
        <button
          type="button"
          className={subTab === 'classic' ? 'active' : ''}
          onClick={() => setSubTab('classic')}
        >
          Classic Prompt Deck <span>{prompts.length} PASS &amp; PLAY CARDS</span>
        </button>
      </div>

      {subTab === 'party' ? (
        <>
          <div className="filter-tabs">
            {(
              [
                ['all', `All Modes (${partyPacks.length})`],
                ['fake_olodo', 'Fake Olodo'],
                ['bomb_link', 'Bomb Link'],
                ['hivemind', 'Hivemind'],
                ['fib_flame', 'Fib & Flame'],
                ['crossfire', 'Crossfire'],
              ] as const
            ).map(([id, label]) => (
              <button
                type="button"
                key={id}
                className={packModeFilter === id ? 'active' : ''}
                onClick={() => setPackModeFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="data-table">
            <div className="table-row table-head">
              <span>#</span>
              <span>CODE</span>
              <span>TITLE &amp; PROMPT</span>
              <span>LINKED MODE</span>
              <span>HINT</span>
              <span>SEC</span>
              <span>DIFF.</span>
              <span>ACTIVE</span>
              <span />
            </div>
            {visiblePacks.map((pack, i) => (
              <div
                className="table-row"
                key={pack.id}
                onClick={() => onPreviewChange(pack.promptText)}
              >
                <span>{i + 1}</span>
                <code>{pack.code}</code>
                <strong>
                  {pack.title} — {pack.promptText}
                </strong>
                <span>
                  <i className={`category-badge c${i % 5}`}>{pack.gameMode}</i>
                </span>
                <span>{pack.categoryHint}</span>
                <span>{pack.timerSeconds}s</span>
                <span>
                  <i className="difficulty">{pack.difficulty}</i>
                </span>
                <span>
                  <span className={`toggle ${pack.active ? 'on' : ''}`}>
                    <i />
                  </span>
                </span>
                <button type="button" onClick={() => onPreviewChange(pack.promptText)}>
                  <Icon name="eye" size={13} />
                </button>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="filter-tabs">
            {[
              'All',
              'Quick Fire',
              'Brainstorms',
              'Under Pressure',
              'No Mercy',
              'Social Skills',
            ].map((cat) => (
              <button
                type="button"
                key={cat}
                className={categoryFilter === cat ? 'active' : ''}
                onClick={() => setCategoryFilter(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="data-table">
            <div className="table-row table-head">
              <span>#</span>
              <span>ID</span>
              <span>PROMPT TEXT</span>
              <span>CATEGORY</span>
              <span>MODE</span>
              <span>ANS.</span>
              <span>DIFFICULTY</span>
              <span>STATUS</span>
              <span />
            </div>
            {visiblePrompts.map((row, i) => (
              <div
                className="table-row"
                key={row.id}
                onClick={() => onPreviewChange(row.prompt)}
              >
                <span>{i + 1}</span>
                <code>{row.code}</code>
                <strong>{row.prompt}</strong>
                <span>
                  <i className={`category-badge c${i % 5}`}>{row.category}</i>
                </span>
                <span>{row.playStyle.split('·')[0]}</span>
                <span>{row.answersRequired}</span>
                <span>
                  <i className={`difficulty ${row.difficulty === 'Brutal' ? 'd3' : ''}`}>
                    {row.difficulty}
                  </i>
                </span>
                <span>
                  <button
                    type="button"
                    className={`toggle ${row.active ? 'on' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onSavePrompt({ ...row, active: !row.active })
                    }}
                    aria-label="Toggle active"
                  >
                    <i />
                  </button>
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setEditingPrompt(row)
                  }}
                  aria-label="Edit prompt"
                >
                  <Icon name="dots" size={14} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {editingPrompt && (
        <div className="edit-overlay">
          <div className="edit-modal">
            <header>
              <div>
                <span className="eyebrow">LIVE CARD EDITOR</span>
                <h2>Edit {editingPrompt.code}</h2>
              </div>
              <button type="button" onClick={() => setEditingPrompt(null)}>
                <Icon name="close" size={16} />
              </button>
            </header>
            <label>
              Prompt text <span>{editingPrompt.prompt.length}/160</span>
              <textarea
                value={editingPrompt.prompt}
                onChange={(e) =>
                  setEditingPrompt({ ...editingPrompt, prompt: e.target.value })
                }
              />
            </label>
            <div className="edit-fields">
              <label>
                Category
                <select
                  value={editingPrompt.category}
                  onChange={(e) =>
                    setEditingPrompt({
                      ...editingPrompt,
                      category: e.target.value as PromptCategory,
                    })
                  }
                >
                  <option value="Quick Fire">Quick Fire</option>
                  <option value="Brainstorms">Brainstorms</option>
                  <option value="Under Pressure">Under Pressure</option>
                  <option value="No Mercy">No Mercy</option>
                  <option value="Social Skills">Social Skills</option>
                </select>
              </label>
              <label>
                Difficulty
                <select
                  value={editingPrompt.difficulty}
                  onChange={(e) =>
                    setEditingPrompt({
                      ...editingPrompt,
                      difficulty: e.target.value as CatalogPrompt['difficulty'],
                    })
                  }
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                  <option value="Brutal">Brutal</option>
                </select>
              </label>
            </div>
            <div className="modal-preview">
              <small>MOBILE SCALE PREVIEW</small>
              <strong>{editingPrompt.prompt}</strong>
            </div>
            <footer>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setEditingPrompt(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-btn"
                onClick={() => {
                  onSavePrompt(editingPrompt)
                  setEditingPrompt(null)
                }}
              >
                Save &amp; publish
              </button>
            </footer>
          </div>
        </div>
      )}

      {creatingPack && (
        <div className="edit-overlay">
          <div className="edit-modal">
            <header>
              <div>
                <span className="eyebrow">LINKED MULTIPLAYER PACK</span>
                <h2>Create Party Pack</h2>
              </div>
              <button type="button" onClick={() => setCreatingPack(false)}>
                <Icon name="close" size={16} />
              </button>
            </header>
            <div className="edit-fields">
              <label>
                Pack Code
                <input
                  className="modal-input"
                  value={packCode}
                  onChange={(e) => setPackCode(e.target.value.toUpperCase())}
                />
              </label>
              <label>
                Linked Game Mode
                <select
                  value={packMode}
                  onChange={(e) => setPackMode(e.target.value as PartyPackMode)}
                >
                  <option value="fake_olodo">Fake Olodo (Impostor)</option>
                  <option value="bomb_link">Bomb Link (Hot Potato)</option>
                  <option value="hivemind">Hivemind (Sync or Sink)</option>
                  <option value="fib_flame">Fib &amp; Flame (Bluff)</option>
                  <option value="crossfire">Crossfire (Split Console)</option>
                </select>
              </label>
            </div>
            <div className="edit-fields">
              <label>
                Pack Title
                <input
                  className="modal-input"
                  value={packTitle}
                  onChange={(e) => setPackTitle(e.target.value)}
                  placeholder="e.g. Friday Rooftop"
                />
              </label>
              <label>
                Category Hint
                <input
                  className="modal-input"
                  value={packHint}
                  onChange={(e) => setPackHint(e.target.value)}
                />
              </label>
            </div>
            {packMode === 'fake_olodo' && (
              <label>
                Secret Phrase (Hidden from Fake Olodo)
                <input
                  className="modal-input"
                  value={packSecret}
                  onChange={(e) => setPackSecret(e.target.value)}
                  placeholder="e.g. VIP WRISTBAND"
                />
              </label>
            )}
            <label>
              Prompt Instructions
              <textarea
                value={packPrompt}
                onChange={(e) => setPackPrompt(e.target.value)}
                placeholder="Instructions shown on connected phones..."
              />
            </label>
            <footer>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setCreatingPack(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-btn"
                onClick={() => {
                  if (!packTitle.trim() || !packPrompt.trim()) return
                  onSavePartyPack({
                    id: `staged-${Date.now()}`,
                    code: packCode || 'FO-099',
                    slug: (packCode || 'fo-099').toLowerCase(),
                    title: packTitle.trim(),
                    gameMode: packMode,
                    categoryHint: packHint.trim() || 'PARTY PACK',
                    promptText: packPrompt.trim(),
                    secretWord: packMode === 'fake_olodo' ? packSecret || 'VIP PASS' : null,
                    truthAnswer: null,
                    decoyOptions: packSecret ? [packSecret, 'DECOY A', 'DECOY B'] : [],
                    crossfirePairs: [],
                    timerSeconds: 25,
                    difficulty: 'Medium',
                    active: true,
                  })
                  setCreatingPack(false)
                }}
              >
                Save Party Pack
              </button>
            </footer>
          </div>
        </div>
      )}
      {csvModalOpen && (
        <div className="edit-overlay">
          <div className="edit-modal">
            <header>
              <div>
                <span className="eyebrow">BULK INVENTORY INGEST</span>
                <h2>Import Prompts via CSV</h2>
              </div>
              <button type="button" onClick={() => setCsvModalOpen(false)}>
                <Icon name="close" size={16} />
              </button>
            </header>
            <label>
              Upload `.csv` file or edit RFC-4180 rows below
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileUpload}
                className="modal-input"
              />
            </label>
            <label>
              CSV Payload <span>{parsedCsvPrompts.length} valid rows detected</span>
              <textarea
                value={csvRaw}
                onChange={(e) => setCsvRaw(e.target.value)}
              />
            </label>
            <footer>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setCsvModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-btn"
                disabled={parsedCsvPrompts.length === 0}
                onClick={() => {
                  onBulkImportPrompts(parsedCsvPrompts)
                  setSubTab('classic')
                  setCsvModalOpen(false)
                }}
              >
                Import {parsedCsvPrompts.length} Prompts
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  )
}

function StemLabPanel({
  stems,
  onPreviewStem,
  onCreateStem,
}: {
  stems: CatalogStem[]
  onPreviewStem: (letters: string) => void
  onCreateStem: (input: {
    letters: string
    tier: 'tier1' | 'tier2' | 'tier3'
    difficulty: 'easy' | 'medium' | 'hard'
    timerSeconds: number
  }) => void
}) {
  const [stem, setStem] = useState('DW')
  const [tier, setTier] = useState<'tier1' | 'tier2' | 'tier3'>('tier2')
  const [timerSeconds, setTimerSeconds] = useState(5)
  const density = evaluateStemDensity(stem)

  return (
    <div className="admin-module">
      <div className="admin-title">
        <div>
          <span className="eyebrow">WORD ENGINE</span>
          <h1>Stem Lab</h1>
          <p>Build fair traps for Word Chain &amp; Bomb Link with 30-word minimum validation.</p>
        </div>
      </div>

      <div className="tier-tabs">
        {(
          [
            ['tier1', 'Tier 1', '1-LETTER'],
            ['tier2', 'Tier 2', '2-LETTER BLENDS'],
            ['tier3', 'Tier 3', '3-LETTER CLUSTERS'],
          ] as const
        ).map(([id, title, sub]) => (
          <button
            type="button"
            key={id}
            className={tier === id ? 'active' : ''}
            onClick={() => setTier(id)}
          >
            {title} <span>{sub}</span>
          </button>
        ))}
      </div>

      <div className="stem-workspace">
        <article className="panel new-stem">
          <div className="panel-title">
            <span>01</span>
            <div>
              <h3>New stem</h3>
              <p>Enter 1–3 characters to validate against the dictionary.</p>
            </div>
          </div>
          <label>
            STEM CHARACTERS
            <div className="stem-input">
              <input
                maxLength={3}
                value={stem}
                onChange={(e) => {
                  const next = e.target.value.toUpperCase()
                  setStem(next)
                  if (next) onPreviewStem(next)
                }}
              />
              <span>{stem.length}/3</span>
            </div>
          </label>
          <div className="stem-options">
            <label>
              Tier
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as 'tier1' | 'tier2' | 'tier3')}
              >
                <option value="tier1">Tier 1 · Single</option>
                <option value="tier2">Tier 2 · Blends</option>
                <option value="tier3">Tier 3 · Clusters</option>
              </select>
            </label>
            <label>
              Timer
              <select
                value={timerSeconds}
                onChange={(e) => setTimerSeconds(Number(e.target.value))}
              >
                <option value={5}>5 seconds</option>
                <option value={7}>7 seconds</option>
                <option value={10}>10 seconds</option>
              </select>
            </label>
          </div>
          <button
            type="button"
            className="primary-btn"
            disabled={!density.valid}
            onClick={() =>
              onCreateStem({
                letters: density.stem,
                tier,
                difficulty: density.stem.length >= 3 ? 'hard' : 'medium',
                timerSeconds,
              })
            }
          >
            Add to production ({stems.filter((s) => s.active).length} active)
          </button>
        </article>

        <article className="panel density">
          <header>
            <div>
              <span className="eyebrow">VOCABULARY DENSITY CHECKER</span>
              <h3>Fairness verification</h3>
            </div>
            <span className={density.valid ? 'pass-pill' : 'blocked-pill'}>
              {density.valid ? '✓ PASSED' : '× BLOCKED'}
            </span>
          </header>
          <div className={`density-score ${density.valid ? 'valid' : 'invalid'}`}>
            <div>
              <strong>{density.count}</strong>
              <span>
                VALID ENGLISH
                <br />
                WORDS FOUND
              </span>
            </div>
            <div className="density-meter">
              <span
                style={{
                  width: `${Math.min(100, Math.max(4, (density.count / 50) * 100))}%`,
                }}
              />
              <small>MINIMUM 30 REQUIRED</small>
            </div>
          </div>
          <div className="word-samples">
            <span>SAMPLE MATCHES</span>
            <div>
              {(density.samples.length > 0 ? density.samples : ['No valid words found']).map(
                (word) => (
                  <code key={word}>{word}</code>
                ),
              )}
            </div>
          </div>
          <p className={density.valid ? 'validation-note' : 'validation-note error'}>
            {density.valid
              ? '✓ This stem has enough common words for fair Word Chain and Bomb Link play.'
              : '× This stem is too restrictive (< 30 words). Payload collection validation blocks it.'}
          </p>
        </article>
      </div>

      <article className="blocked-demo panel">
        <div>
          <code>XQ</code>
          <span>
            <strong>BLOCKED: 0 words found</strong>
            <small>Minimum 30 words required for production.</small>
          </span>
        </div>
        <button type="button" onClick={() => setStem('XQ')}>
          Inspect blocked stem →
        </button>
      </article>
    </div>
  )
}

function MechanicsPanel({
  mechanics,
  onSave,
}: {
  mechanics: CatalogMechanics
  onSave: (m: CatalogMechanics) => void
}) {
  const [draft, setDraft] = useState<CatalogMechanics>(mechanics)

  useEffect(() => {
    setDraft(mechanics)
  }, [mechanics])

  return (
    <div className="admin-module">
      <div className="admin-title">
        <div>
          <span className="eyebrow">LIVE CONFIGURATION</span>
          <h1>Game Mechanics</h1>
          <p>Global rules update linked party rooms and pass-and-play timers.</p>
        </div>
        <button type="button" className="primary-btn" onClick={() => onSave(draft)}>
          Save changes
        </button>
      </div>

      <div className="mechanics-grid">
        <article className="panel config-card">
          <header>
            <span>01</span>
            <div>
              <h3>Timer defaults</h3>
              <p>Configure pacing across solo &amp; linked party games.</p>
            </div>
          </header>
          <div className="slider-row">
            <div>
              <strong>Quick Fire / Stem Trap</strong>
              <code>{draft.quickFireSeconds}s</code>
            </div>
            <input
              type="range"
              min={MECHANIC_LIMITS.quickFireSeconds.min}
              max={MECHANIC_LIMITS.quickFireSeconds.max}
              value={draft.quickFireSeconds}
              onChange={(e) =>
                setDraft({ ...draft, quickFireSeconds: Number(e.target.value) })
              }
            />
            <small>
              <span>{MECHANIC_LIMITS.quickFireSeconds.min} SEC</span>
              <span>{MECHANIC_LIMITS.quickFireSeconds.max} SEC</span>
            </small>
          </div>
          <div className="slider-row">
            <div>
              <strong>Hivemind Cutoff</strong>
              <code>{draft.hivemindSeconds}s</code>
            </div>
            <input
              type="range"
              min={MECHANIC_LIMITS.hivemindSeconds.min}
              max={MECHANIC_LIMITS.hivemindSeconds.max}
              value={draft.hivemindSeconds}
              onChange={(e) =>
                setDraft({ ...draft, hivemindSeconds: Number(e.target.value) })
              }
            />
            <small>
              <span>{MECHANIC_LIMITS.hivemindSeconds.min} SEC</span>
              <span>{MECHANIC_LIMITS.hivemindSeconds.max} SEC</span>
            </small>
          </div>
          <div className="slider-row">
            <div>
              <strong>Fib &amp; Flame Bluff Input</strong>
              <code>{draft.bluffInputSeconds}s</code>
            </div>
            <input
              type="range"
              min={MECHANIC_LIMITS.bluffInputSeconds.min}
              max={MECHANIC_LIMITS.bluffInputSeconds.max}
              value={draft.bluffInputSeconds}
              onChange={(e) =>
                setDraft({ ...draft, bluffInputSeconds: Number(e.target.value) })
              }
            />
            <small>
              <span>{MECHANIC_LIMITS.bluffInputSeconds.min} SEC</span>
              <span>{MECHANIC_LIMITS.bluffInputSeconds.max} SEC</span>
            </small>
          </div>
        </article>

        <article className="panel config-card">
          <header>
            <span>02</span>
            <div>
              <h3>Strikes &amp; Linked Jury Consensus</h3>
              <p>Elimination rules and multi-phone jury threshold.</p>
            </div>
          </header>
          <div className="life-options">
            {STRIKE_THRESHOLD_OPTIONS.map((x) => (
              <button
                type="button"
                className={draft.defaultStrikeThreshold === x ? 'active' : ''}
                onClick={() => setDraft({ ...draft, defaultStrikeThreshold: x })}
                key={x}
              >
                <strong>{x}</strong>
                <span>{x === 1 ? 'LIFE' : 'LIVES'}</span>
                {x === STRIKE_THRESHOLD.default && <small>DEFAULT</small>}
              </button>
            ))}
          </div>
          <div className="jury-select-row">
            <label>
              JURY REMOTE CONSENSUS
              <select
                value={draft.juryConsensusMode}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    juryConsensusMode: e.target.value as CatalogMechanics['juryConsensusMode'],
                  })
                }
              >
                <option value="majority">50% Majority Consensus</option>
                <option value="two_votes">2-Vote Fast Consensus</option>
                <option value="host_override">Host Final Override</option>
              </select>
            </label>
          </div>
        </article>

        <article className="panel config-card feature-card">
          <header>
            <span>03</span>
            <div>
              <h3>Feature controls</h3>
              <p>Runtime gameplay and safety guardrails.</p>
            </div>
          </header>
          {(
            [
              ['enableOnScreenTimer', 'Enable On-Screen Timer', 'Visible urgency bar on phones', false],
              ['enableForfeitRandomizer', 'Forfeit Randomizer', UNUSED_SETTING_NOTE, true],
              ['enableAudioHaptics', 'Audio & Haptic Cues', 'Bomb Link & panic cues', false],
              ['strictSafePlayMode', 'Strict Safe Play Mode', UNUSED_SETTING_NOTE, true],
            ] as const
          ).map(([field, label, desc, unused]) => (
            <div className="feature-row" key={field}>
              <span>
                <strong>{label}</strong>
                <small>{desc}</small>
              </span>
              <button
                type="button"
                className={`toggle ${draft[field] ? 'on' : ''} ${unused ? 'locked' : ''} disabled:cursor-not-allowed`}
                disabled={unused}
                onClick={() => setDraft({ ...draft, [field]: !draft[field] })}
                aria-label={label}
              >
                <i />
              </button>
            </div>
          ))}
        </article>
      </div>
    </div>
  )
}

function AuditPanel({
  auditLogs,
  searchQuery,
  onExportNotify,
  onRollback,
}: {
  auditLogs: CatalogAuditEntry[]
  searchQuery: string
  onExportNotify: (msg: string) => void
  onRollback: () => void
}) {
  const [selectedJson, setSelectedJson] = useState<string | null>(null)
  const q = searchQuery.trim().toLowerCase()
  const filtered = auditLogs.filter(
    (a) =>
      !q ||
      a.actionCode.toLowerCase().includes(q) ||
      a.resourceKey.toLowerCase().includes(q) ||
      a.actorName.toLowerCase().includes(q),
  )

  const exportAuditCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`
    const lines = [
      'timestamp,actor,action,resource,summary',
      ...filtered.map((row) =>
        [
          esc(row.createdAt || 'BASELINE'),
          esc(row.actorName),
          esc(row.actionCode),
          esc(row.resourceKey),
          esc(row.summary),
        ].join(','),
      ),
    ]
    downloadBrowserFile('olodo-audit-log.csv', lines.join('\n'), 'text/csv;charset=utf-8')
    onExportNotify(`Exported ${filtered.length} audit records to olodo-audit-log.csv.`)
  }

  const exportAuditJson = () => {
    const bundle = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        totalRecords: filtered.length,
        records: filtered,
      },
      null,
      2,
    )
    downloadBrowserFile('olodo-audit-log.json', bundle, 'application/json')
    onExportNotify(`Exported ${filtered.length} audit records to olodo-audit-log.json.`)
  }

  return (
    <div className="admin-module">
      <div className="admin-title">
        <div>
          <span className="eyebrow">SYSTEM SAFETY</span>
          <h1>Audit &amp; Rollback</h1>
          <p>Payload history of catalog &amp; mechanics changes.</p>
        </div>
        <div className="admin-actions">
          <button type="button" className="secondary-btn" onClick={exportAuditCsv}>
            <Icon name="download" size={13} /> Export CSV
          </button>
          <button type="button" className="secondary-btn" onClick={exportAuditJson}>
            <Icon name="download" size={13} /> Export JSON
          </button>
        </div>
      </div>

      <div className="safety-banner">
        <div className="safety-icon">!</div>
        <div>
          <span>EMERGENCY SAFETY NET</span>
          <h3>Need to restore the default mechanics baseline?</h3>
          <p>Resets timers, strike limits, and jury consensus to Official Baseline v1.0.0.</p>
        </div>
        <button type="button" onClick={onRollback}>
          Rollback to Official Baseline <strong>v1.0.0</strong>
        </button>
      </div>

      <article className="panel audit-table">
        <header>
          <div>
            <h3>Audit Log</h3>
            <p>Stored in Payload `audit-logs` · {auditLogs.length} recent events</p>
          </div>
        </header>
        <div className="audit-row head">
          <span>TIMESTAMP</span>
          <span>USER</span>
          <span>ACTION</span>
          <span>RESOURCE</span>
          <span>DIFF</span>
        </div>
        {filtered.map((row, idx) => (
          <div className="audit-row" key={row.id}>
            <code>
              {row.createdAt
                ? new Date(row.createdAt).toISOString().slice(0, 19).replace('T', ' ')
                : 'BASELINE'}
            </code>
            <span>
              <i className={`avatar a${idx % 3}`}>{row.actorName.slice(0, 1).toUpperCase()}</i>
              {row.actorName}
            </span>
            <code className={`action a${idx % 4}`}>{row.actionCode}</code>
            <code>{row.resourceKey}</code>
            <button
              type="button"
              onClick={() =>
                setSelectedJson(JSON.stringify(row.diffSnapshot ?? { summary: row.summary }, null, 2))
              }
            >
              View JSON ↗
            </button>
          </div>
        ))}
      </article>

      {selectedJson && (
        <div className="edit-overlay" onClick={() => setSelectedJson(null)}>
          <div className="edit-modal" onClick={(e) => e.stopPropagation()}>
            <header>
              <div>
                <span className="eyebrow">AUDIT PAYLOAD</span>
                <h2>Diff Snapshot</h2>
              </div>
              <button type="button" onClick={() => setSelectedJson(null)}>
                <Icon name="close" size={16} />
              </button>
            </header>
            <pre className="json-viewer">{selectedJson}</pre>
          </div>
        </div>
      )}
    </div>
  )
}
