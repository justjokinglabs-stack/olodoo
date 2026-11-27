// G-003 has no decision yet, so the max is 5: what CONFIGURE_ROOM and both player UIs
// already enforced (PLAN P1.04). P1.20 aligns the Payload schema limits with it.
export const STRIKE_THRESHOLD = { min: 1, max: 5, default: 3 } as const

/** Every allowed threshold, for the pickers. */
export const STRIKE_THRESHOLD_OPTIONS = Array.from(
  { length: STRIKE_THRESHOLD.max - STRIKE_THRESHOLD.min + 1 },
  (_, i) => STRIKE_THRESHOLD.min + i,
)

export function clampStrikeThreshold(n: number): number {
  if (!Number.isFinite(n)) return STRIKE_THRESHOLD.default
  return Math.min(STRIKE_THRESHOLD.max, Math.max(STRIKE_THRESHOLD.min, Math.round(n)))
}
