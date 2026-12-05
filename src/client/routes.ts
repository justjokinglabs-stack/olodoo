// Web routes for rooms (P2.17). /join/ABCD, /room/ABCD and /tv/ABCD are rewritten to one static
// shell each (next.config.ts), so the screens read the code from the address themselves.

/** The room code in a /join, /room or /tv path: letters and digits, upper case; '' when there is none. */
export function roomCodeFromPath(pathname: string): string {
  return (pathname.split('/')[2] ?? '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8)
}

/** What invites and QR codes point at. */
export function joinUrl(origin: string, code: string): string {
  return `${origin}/join/${encodeURIComponent(code)}`
}
