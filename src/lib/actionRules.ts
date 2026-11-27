// Who may send which room action. Pure (no node imports) so the engine and the player UI
// gate on the same table: the UI hides what the engine would reject (PLAN P1.25).
export type RoomStatus = 'lobby' | 'playing' | 'forfeit' | 'victory'

export interface ActionRule {
  /** Room statuses the action is valid in; omitted means any. */
  status?: RoomStatus[]
  /** Who may send it; omitted means any seat. */
  who?: 'host' | 'host_or_failing'
  /** Eliminated seats are rejected while a match runs. */
  alive?: true
}

const GAMEPLAY: ActionRule = { status: ['playing'], alive: true }

/**
 * Every action a seat may send (ARCHITECTURE "API v1"), checked before any action runs;
 * an action without a row is rejected. Host room management, forfeit resolution and
 * heckles stay open to eliminated seats, so a room whose host or last failing seat is out
 * never gets stuck. Checks that need the mode's own state (its phase, the current speaker,
 * the bomb holder, the hot seat, vote and tile targets) run in each action's case.
 */
export const ACTION_RULES: Record<string, ActionRule> = {
  CONFIGURE_ROOM: { who: 'host', status: ['lobby'] },
  ADD_DEMO_BOT: { who: 'host', status: ['lobby'] },
  // victory: the rematch button.
  START_MATCH: { who: 'host', status: ['lobby', 'victory'] },
  TOGGLE_READY: { status: ['lobby'] },
  REMOVE_PLAYER: { who: 'host' },
  REMOVE_VIEWER: { who: 'host' },
  TOGGLE_ROOM_LOCK: { who: 'host', status: ['lobby'] },
  SKIP_AFK_PHASE: { who: 'host', status: ['playing'] },
  RETURN_TO_LOBBY: { who: 'host', status: ['playing', 'forfeit', 'victory'] },
  CONFIRM_ROUND_OUTCOME: { who: 'host', status: ['playing'] },
  REROLL_FORFEIT: { who: 'host_or_failing', status: ['forfeit'] },
  RESOLVE_FORFEIT: { who: 'host_or_failing', status: ['forfeit'] },
  GHOST_HECKLE: {},
  SUBMIT_CLUE: GAMEPLAY,
  OPEN_VOTING: { who: 'host', status: ['playing'] },
  CAST_VOTE: GAMEPLAY,
  GUESS_SECRET: GAMEPLAY,
  FLING_BOMB: GAMEPLAY,
  CALL_CAP: GAMEPLAY,
  SUBMIT_HIVEMIND: GAMEPLAY,
  SUBMIT_BLUFF: GAMEPLAY,
  VOTE_BLUFF: GAMEPLAY,
  TAP_CROSSFIRE_TILE: GAMEPLAY,
  CLAIM_SPOKEN: GAMEPLAY,
  JURY_VERDICT: GAMEPLAY,
}

/** True when ACTION_RULES lets this seat send `type` now (status, host, failing seat, alive). */
export function canSeatAct(
  room: { status: RoomStatus; forfeit?: { failingPlayerIds: string[] } | null },
  seat: { id: string; isHost?: boolean; eliminated?: boolean },
  type: string,
): boolean {
  if (!Object.hasOwn(ACTION_RULES, type)) return false
  const rule = ACTION_RULES[type]
  const matchRunning = room.status === 'playing' || room.status === 'forfeit'
  if (rule.alive && seat.eliminated && matchRunning) return false
  if (rule.who === 'host' && !seat.isHost) return false
  if (rule.who === 'host_or_failing' && !seat.isHost && !room.forfeit?.failingPlayerIds.includes(seat.id)) return false
  return !rule.status || rule.status.includes(room.status)
}
