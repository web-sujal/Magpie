/**
 * Hybrid logical clock, written as one string that sorts correctly as text:
 *   '2026-12-11T11:12:00.000Z_0003_k7f3a9'  (time, counter, device id)
 * It never goes backwards and two devices never produce the same value,
 * so "newer" is just `a > b`.
 */
export type ClockState = { wall: number; counter: number; device: string }

const MAX_COUNTER = 9999

export const formatClock = ({ wall, counter, device }: ClockState) =>
  `${new Date(wall).toISOString()}_${String(counter).padStart(4, '0')}_${device}`

export const parseClock = (clock: string): ClockState => {
  const [iso, counter, device] = clock.split('_')
  return { wall: Date.parse(iso), counter: Number(counter), device }
}

const normalise = (s: ClockState): ClockState => (s.counter > MAX_COUNTER ? { ...s, wall: s.wall + 1, counter: 0 } : s)

/** A new clock for a local change. */
export const tick = (state: ClockState, now: number): ClockState =>
  normalise(now > state.wall ? { ...state, wall: now, counter: 0 } : { ...state, counter: state.counter + 1 })

/** Move forward past a clock seen from elsewhere, so our next change sorts after it. */
export const observe = (state: ClockState, remote: string, now: number): ClockState => {
  const r = parseClock(remote)
  if (Number.isNaN(r.wall)) return state
  const wall = Math.max(state.wall, r.wall, now)
  const counter =
    wall === state.wall && wall === r.wall
      ? Math.max(state.counter, r.counter) + 1
      : wall === state.wall
        ? state.counter + 1
        : wall === r.wall
          ? r.counter + 1
          : 0
  return normalise({ ...state, wall, counter })
}

/** A short random device id: letters and digits only (never '_'). */
export const newDeviceId = (random: () => number = Math.random) =>
  Array.from({ length: 8 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(random() * 36)]).join('')
