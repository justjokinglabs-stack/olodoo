/**
 * Zero-asset Web Audio API arcade sound synthesizer + mobile Vibration haptics.
 * Respects both user mute controls and Ops Studio's `enableAudioHaptics` setting.
 */

export type ArcadeSfxKind =
  | 'tick'
  | 'pass'
  | 'strike'
  | 'bomb_catch'
  | 'heckle'
  | 'victory'

let sharedCtx: AudioContext | null = null
// iOS starts Web Audio only inside a tap. The first tap anywhere unlocks it, and until then
// sounds are skipped, so a poll result never makes a context iOS keeps silent (P2.18).
let unlocked = false
if (typeof window !== 'undefined') {
  const unlock = () => {
    unlocked = true
    const ctx = getAudioContext()
    if (ctx) {
      const silent = ctx.createBufferSource()
      silent.buffer = ctx.createBuffer(1, 1, 22050)
      silent.connect(ctx.destination)
      silent.start(0)
    }
    for (const type of ['touchend', 'click', 'keydown']) window.removeEventListener(type, unlock, true)
  }
  for (const type of ['touchend', 'click', 'keydown']) window.addEventListener(type, unlock, true)
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtor) return null
  if (!sharedCtx) {
    sharedCtx = new AudioCtor()
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => undefined)
  }
  return sharedCtx
}

export function triggerHaptic(pattern: number | number[], enabled = true) {
  if (!enabled || typeof navigator === 'undefined' || !('vibrate' in navigator)) return
  try {
    navigator.vibrate(pattern)
  } catch {
    // Ignore unsupported device vibration contexts
  }
}

export function playArcadeSfx(
  kind: ArcadeSfxKind,
  options?: { muted?: boolean; enabled?: boolean },
) {
  const enabled = options?.enabled !== false
  if (!enabled) return

  if (kind === 'pass') triggerHaptic(18, enabled)
  else if (kind === 'strike') triggerHaptic([90, 40, 140], enabled)
  else if (kind === 'bomb_catch') triggerHaptic([60, 35, 70], enabled)
  else if (kind === 'victory') triggerHaptic([40, 30, 40, 30, 90], enabled)

  if (options?.muted || !unlocked) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime

  const playNote = (
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.11,
  ) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now + startOffset)
    gain.gain.setValueAtTime(0.0001, now + startOffset)
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now + startOffset)
    osc.stop(now + startOffset + duration + 0.02)
  }

  switch (kind) {
    case 'tick':
      playNote(880, 0, 0.045, 'square', 0.05)
      break
    case 'pass':
      playNote(523.25, 0, 0.08, 'triangle', 0.11)
      playNote(659.25, 0.06, 0.09, 'triangle', 0.11)
      playNote(783.99, 0.12, 0.14, 'triangle', 0.12)
      break
    case 'strike':
      playNote(220, 0, 0.18, 'sawtooth', 0.13)
      playNote(155.56, 0.14, 0.28, 'sawtooth', 0.14)
      break
    case 'bomb_catch':
      playNote(740, 0, 0.07, 'square', 0.09)
      playNote(987.77, 0.08, 0.09, 'square', 0.1)
      break
    case 'heckle':
      playNote(622.25, 0, 0.07, 'sine', 0.08)
      playNote(493.88, 0.07, 0.09, 'sine', 0.08)
      break
    case 'victory':
      playNote(523.25, 0, 0.1, 'triangle', 0.11)
      playNote(659.25, 0.1, 0.1, 'triangle', 0.11)
      playNote(783.99, 0.2, 0.12, 'triangle', 0.12)
      playNote(1046.5, 0.32, 0.26, 'triangle', 0.13)
      break
  }
}
