import type { ProjectedRoomState } from '@/shared/contract/types'

/**
 * The room state to show when `next` arrives. On a slow network a poll sent before a tap can
 * answer after it, so an older version of the same room never replaces a newer one (the room
 * version only goes up). Equal versions replace, so presence and the server clock stay fresh.
 */
export function newerRoom(
  prev: ProjectedRoomState | null,
  next: ProjectedRoomState,
): ProjectedRoomState {
  return prev && prev.roomCode === next.roomCode && prev.version > next.version ? prev : next
}

/** How long a room poll may take before it is dropped and the next one goes out. */
export const POLL_TIMEOUT_MS = 10_000

/**
 * `fetch` that gives up after `ms`, so a hung request cannot stop a one-at-a-time poll for good.
 * A timer and AbortController rather than AbortSignal.timeout, which older iPhones lack.
 */
export async function fetchWithTimeout(url: string, init: RequestInit = {}, ms = POLL_TIMEOUT_MS) {
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), ms)
  try {
    return await fetch(url, { ...init, signal: abort.signal })
  } finally {
    clearTimeout(timer)
  }
}
