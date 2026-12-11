import { describe, expect, it } from 'vitest'
import { dropIndex } from './drop'

const mon = { day: '2026-12-14' }
const tue = { day: '2026-12-15' }

describe('drop index', () => {
  it('moving down within a list takes the target slot', () => {
    // [a, b, c]: drag a onto c → a ends up last (index 2 among [b, c] + a).
    expect(dropIndex({ kind: 'task', place: mon, index: 0 }, { kind: 'task', place: mon, index: 2 })).toEqual({ place: mon, index: 2 })
  })

  it('dropping on another day inserts before the task under the pointer', () => {
    expect(dropIndex({ kind: 'task', place: mon, index: 0 }, { kind: 'task', place: tue, index: 1 })).toEqual({ place: tue, index: 1 })
  })

  it('dropping on the column itself goes to the end', () => {
    expect(dropIndex({ kind: 'task', place: mon, index: 0 }, { kind: 'container', place: tue, size: 3 })).toEqual({ place: tue, index: 3 })
    expect(dropIndex({ kind: 'task', place: mon, index: 0 }, { kind: 'container', place: mon, size: 3 })).toEqual({ place: mon, index: 2 })
  })
})
