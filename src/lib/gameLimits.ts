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

// Studio mechanics ranges (PLAN P1.26): the form sliders and saveMechanicsOpsAction use these.
// shortcut: src/globals/GameMechanics.ts still has its own literals, align after the user OKs a schema change.
export const MECHANIC_LIMITS = {
  quickFireSeconds: { min: 3, max: 15, default: 5 },
  socialSkillsSeconds: { min: 5, max: 30, default: 10 },
  multiAnswerSeconds: { min: 3, max: 20, default: 5 },
  bluffInputSeconds: { min: 10, max: 45, default: 20 },
  hivemindSeconds: { min: 4, max: 15, default: 6 },
  maxPartyDevices: { min: 2, max: 12, default: 10 },
  // Per-item timers on one stem / one bluff prompt (stem and Fib & Flame create actions).
  stemTimerSeconds: { min: 3, max: 15, default: 5 },
  bluffPromptTimerSeconds: { min: 5, max: 90, default: 20 },
} as const

export type MechanicLimit = { min: number; max: number; default: number }

/** Clamp to a limit; missing or non-numeric input gets the default. */
export function clampToLimit(limit: MechanicLimit, n: unknown): number {
  const v = Number(n)
  if (n === undefined || n === null || n === '' || !Number.isFinite(v)) return limit.default
  return Math.min(limit.max, Math.max(limit.min, v))
}
