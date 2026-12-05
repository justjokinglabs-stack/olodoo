'use client'

import { useMemo, type ReactNode } from 'react'
import type { LinkedGameMode } from '@/shared/contract/types'
import { encodeQrMatrix } from './qrEncoder'
import { joinUrl } from './routes'

export type IconName =
  | 'arrow'
  | 'back'
  | 'share'
  | 'menu'
  | 'pause'
  | 'play'
  | 'volume'
  | 'check'
  | 'chevron'
  | 'search'
  | 'plus'
  | 'dots'
  | 'close'
  | 'refresh'
  | 'bomb'
  | 'crown'
  | 'jester'
  | 'bolt'
  | 'flame'
  | 'radar'
  | 'grid'
  | 'gavel'
  | 'users'
  | 'qr'
  | 'link'
  | 'eye'
  | 'shield'
  | 'upload'
  | 'alert'
  | 'spark'
  | 'cards'
  | 'clock'
  | 'diamond'
  | 'heart'
  | 'home'
  | 'layers'
  | 'sliders'
  | 'history'
  | 'terminal'
  | 'tv'
  | 'ghost'
  | 'download'

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    back: <path d="M19 12H5m5-5-5 5 5 5" />,
    share: <path d="M12 3v12m0-12 4 4m-4-4L8 7M5 11v8h14v-8" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    pause: <path d="M9 5v14M15 5v14" />,
    play: <path d="m8 5 11 7-11 7V5Z" />,
    volume: (
      <>
        <path d="M5 10v4h4l5 4V6l-5 4H5Z" />
        <path d="M18 9a4 4 0 0 1 0 6" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m16 16 5 5" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    dots: (
      <>
        <circle cx="5" cy="12" r="1" fill="currentColor" />
        <circle cx="12" cy="12" r="1" fill="currentColor" />
        <circle cx="19" cy="12" r="1" fill="currentColor" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    refresh: (
      <>
        <path d="M20 11a8 8 0 1 0-2.3 5.7" />
        <path d="M20 5v6h-6" />
      </>
    ),
    bomb: (
      <>
        <circle cx="11" cy="13" r="7" />
        <path d="m16 8 3-3m1-2 1 1m-4-1 1-1" />
      </>
    ),
    crown: <path d="m3 18 2-11 5 4 2-6 2 6 5-4 2 11H3Z" />,
    jester: (
      <>
        <path d="M4 18h16l-2-9-6 4-6-4-2 9Z" />
        <circle cx="6" cy="7" r="1.5" />
        <circle cx="18" cy="7" r="1.5" />
      </>
    ),
    bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />,
    flame: <path d="M12 3c2 3 6 5.5 6 10a6 6 0 1 1-12 0c0-3 2-5.5 4-7 0 2 1 3 2 3 0-2.5 0-4.5 0-6Z" />,
    radar: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="4" />
        <path d="M12 12 18.5 5.5" />
      </>
    ),
    grid: (
      <>
        <rect x="4" y="4" width="6.5" height="6.5" rx="1" />
        <rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
        <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" />
        <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" />
      </>
    ),
    gavel: (
      <>
        <path d="m14 4 6 6-3 3-6-6 3-3Z" />
        <path d="m5 19 8-8M3 21h8" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M3 19c0-3 2.7-5 6-5s6 2 6 5" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M16 14.5c2.5.4 4.5 2 4.5 4.5" />
      </>
    ),
    qr: (
      <>
        <rect x="4" y="4" width="6" height="6" />
        <rect x="14" y="4" width="6" height="6" />
        <rect x="4" y="14" width="6" height="6" />
        <path d="M14 14h3v3h-3zM17 17h3v3h-3zM14 19h2" />
      </>
    ),
    link: (
      <>
        <path d="M10 13a4.5 4.5 0 0 0 6.4 0l2.3-2.3a4.5 4.5 0 0 0-6.4-6.4L11 5.6" />
        <path d="M14 11a4.5 4.5 0 0 0-6.4 0L5.3 13.3a4.5 4.5 0 1 0 6.4 6.4L13 18.4" />
      </>
    ),
    eye: (
      <>
        <path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
        <circle cx="12" cy="12" r="2.8" />
      </>
    ),
    shield: <path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z" />,
    upload: <path d="M12 16V4m0 0-4 4m4-4 4 4M4 17v3h16v-3" />,
    alert: (
      <>
        <path d="M12 8v5" />
        <circle cx="12" cy="16.5" r=".8" fill="currentColor" />
        <path d="M10.3 3.9 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      </>
    ),
    spark: <path d="m12 2 2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2Z" />,
    cards: (
      <>
        <rect x="6" y="4" width="12" height="16" rx="2" />
        <path d="M10 9h4M12 7v4" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
      </>
    ),
    diamond: <path d="m12 3 9 9-9 9-9-9 9-9Z" />,
    heart: <path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10Z" />,
    home: <path d="m4 11 8-7 8 7v9H4v-9Z" />,
    layers: <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5" />,
    sliders: <path d="M4 7h10M18 7h2M14 5v4M4 17h4M12 17h8M8 15v4" />,
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5M12 7v5l3 2" />
      </>
    ),
    terminal: <path d="m6 8 4 4-4 4m6 0h6" />,
    tv: (
      <>
        <rect x="3" y="5" width="18" height="12" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </>
    ),
    ghost: (
      <>
        <path d="M12 3a7 7 0 0 0-7 7v10l2.5-2 2.2 2 2.3-2 2.3 2 2.2-2L19 20V10a7 7 0 0 0-7-7Z" />
        <circle cx="9.5" cy="10.5" r="1" fill="currentColor" />
        <circle cx="14.5" cy="10.5" r="1" fill="currentColor" />
      </>
    ),
    download: <path d="M12 4v12m0 0-4-4m4 4 4-4M4 18v2h16v-2" />,
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

export function ArcadeButton({
  children,
  tone = 'amber',
  onClick,
  className = '',
  disabled = false,
  type = 'button',
}: {
  children: ReactNode
  tone?: 'amber' | 'teal' | 'coral' | 'dark'
  onClick?: () => void
  className?: string
  disabled?: boolean
  type?: 'button' | 'submit'
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`arcade-btn ${tone} ${disabled ? 'disabled' : ''} ${className}`}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

export function Sticker({
  children,
  tone = '',
}: {
  children: ReactNode
  tone?: '' | 'yellow' | 'pink' | 'teal' | 'dark'
}) {
  return <span className={`sticker ${tone}`}>{children}</span>
}

/** "1 STRIKE", "2 STRIKES". */
export const strikeCount = (n: number) => `${n} STRIKE${n === 1 ? '' : 'S'}`

/**
 * True ISO/IEC 18004 Reed-Solomon camera-scannable QR Code SVG with 4-module quiet zone.
 * Pointing an iOS or Android camera at this SVG opens the exact room join URL.
 */
export function RoomCodeMatrixSvg({
  value,
  sizePx = 118,
}: {
  value: string
  sizePx?: number
}) {
  const { matrix, viewSize, pathData } = useMemo(() => {
    const joinPayload =
      typeof window !== 'undefined' && !value.startsWith('http')
        ? joinUrl(window.location.origin, value)
        : value
    const grid = encodeQrMatrix(joinPayload)
    const quiet = 4
    const total = grid.length + quiet * 2
    let d = ''
    for (let r = 0; r < grid.length; r += 1) {
      for (let c = 0; c < grid.length; c += 1) {
        if (grid[r][c]) {
          d += `M${c + quiet},${r + quiet}h1v1h-1z`
        }
      }
    }
    return { matrix: grid, viewSize: total, pathData: d }
  }, [value])

  return (
    <svg
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      width={sizePx}
      height={sizePx}
      className="qr-svg"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Scannable QR code (${matrix.length}x${matrix.length}) to join room ${value}`}
    >
      <rect x="0" y="0" width={viewSize} height={viewSize} fill="#FFFFFF" />
      <path d={pathData} fill="#000000" />
    </svg>
  )
}

export const LINKED_MODE_CATALOG: Array<{
  id: LinkedGameMode
  title: string
  badge: string
  tone: 'coral' | 'teal' | 'amber'
  icon: IconName
  players: string
  summary: string
}> = [
  {
    id: 'fake_olodo',
    title: 'Fake Olodo',
    badge: 'SECRET IMPOSTOR',
    tone: 'coral',
    icon: 'eye',
    players: '3–10 PHONES',
    summary: 'Everyone gets the secret phrase except ONE Fake Olodo. Give 1 clue, spot the liar!',
  },
  {
    id: 'bomb_link',
    title: 'Bomb Link',
    badge: 'HOT POTATO',
    tone: 'amber',
    icon: 'bomb',
    players: '2–10 PHONES',
    summary: 'Shout a valid word and fling the live bomb straight to any friend’s screen!',
  },
  {
    id: 'hivemind',
    title: 'Hivemind',
    badge: 'SYNC OR SINK',
    tone: 'teal',
    icon: 'radar',
    players: '2–12 PHONES',
    summary: 'Everyone locks in an answer at once. Match the herd to survive — Lone Olodos take a strike!',
  },
  {
    id: 'fib_flame',
    title: 'Fib & Flame',
    badge: 'BLUFF & ROAST',
    tone: 'coral',
    icon: 'flame',
    players: '2–10 PHONES',
    summary: 'Write secret fake answers or safe circle roasts, shuffle anonymously, and vote!',
  },
  {
    id: 'crossfire',
    title: 'Crossfire',
    badge: 'SPLIT CONSOLE',
    tone: 'amber',
    icon: 'grid',
    players: '2–8 PHONES',
    summary: 'Your directive’s matching button sits on ANOTHER friend’s phone. Call it out fast!',
  },
  {
    id: 'word_jury',
    title: 'Word Chain + Jury',
    badge: 'JURY BUZZERS',
    tone: 'teal',
    icon: 'gavel',
    players: '2–10 PHONES',
    summary: 'Classic Stem Trap across phones — idle devices become live VALID / OLODO buzzers!',
  },
  {
    id: 'prompt_jury',
    title: 'Deck + Jury Pad',
    badge: 'PROMPT CARDS',
    tone: 'teal',
    icon: 'cards',
    players: '2–10 PHONES',
    summary: 'Prompt cards beam to the hot-seat phone while friends judge with Jury Remotes!',
  },
]
