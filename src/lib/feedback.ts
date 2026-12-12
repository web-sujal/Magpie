/**
 * Small touches of sound and vibration, like a premium app. Both are made on the device:
 * vibration through navigator.vibrate (Android), sound through Web Audio (no files to load).
 * Each can be switched off in Settings; the choice is kept on this device only.
 */

export type Cue = 'tap' | 'done' | 'add' | 'delete' | 'nav' | 'drop' | 'open'

const VIBRATE: Record<Cue, number | number[]> = {
  tap: 6,
  nav: 8,
  open: 10,
  add: 12,
  drop: 14,
  done: [10, 50, 16],
  delete: 22,
}

/** Notes as [frequency Hz, start s, length s, volume]. Soft sines with a quick fade, never harsh. */
const SOUND: Record<Cue, [number, number, number, number][]> = {
  tap: [[1400, 0, 0.03, 0.035]],
  nav: [[880, 0, 0.05, 0.04]],
  open: [
    [660, 0, 0.06, 0.04],
    [990, 0.04, 0.08, 0.035],
  ],
  add: [
    [740, 0, 0.07, 0.05],
    [1110, 0.05, 0.1, 0.045],
  ],
  drop: [[520, 0, 0.08, 0.06]],
  done: [
    [880, 0, 0.08, 0.06],
    [1320, 0.07, 0.16, 0.055],
  ],
  delete: [
    [330, 0, 0.09, 0.06],
    [220, 0.06, 0.12, 0.05],
  ],
}

const KEYS = { sound: 'magpie:sound', haptics: 'magpie:haptics' } as const

export const feedbackOn = (kind: keyof typeof KEYS) => {
  if (typeof localStorage === 'undefined') return false
  return localStorage.getItem(KEYS[kind]) !== 'off'
}

export const setFeedback = (kind: keyof typeof KEYS, on: boolean) => localStorage.setItem(KEYS[kind], on ? 'on' : 'off')

let audio: AudioContext | null = null

const play = (cue: Cue) => {
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
  const now = audio.currentTime
  for (const [freq, at, length, volume] of SOUND[cue]) {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0, now + at)
    gain.gain.linearRampToValueAtTime(volume, now + at + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + at + length)
    osc.connect(gain).connect(audio.destination)
    osc.start(now + at)
    osc.stop(now + at + length + 0.02)
  }
}

export const feedback = (cue: Cue) => {
  if (typeof window === 'undefined') return
  try {
    // After the next frame, so any back-button step the tap opens (useBackLayer, pushed during the commit)
    // is already in history: in Chrome a vibration can end the tap's user activation.
    if (feedbackOn('haptics') && 'vibrate' in navigator) requestAnimationFrame(() => navigator.vibrate(VIBRATE[cue]))
    if (feedbackOn('sound')) play(cue)
  } catch {
    // Feedback is a nicety; never let it break an action.
  }
}
