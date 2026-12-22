import { describe, expect, it } from 'vitest'
import { searchTasks } from './search'
import { DEFAULTS, type Link, type Step, type Task } from './types'

let n = 0
const task = (text: string, minute: number, extra: Partial<Task> = {}) =>
  ({
    ...DEFAULTS.tasks,
    id: `t${++n}`,
    text,
    clocks: { text: `2026-12-12T09:${String(minute).padStart(2, '0')}:00.000Z_0000_a` },
    ...extra,
  }) as Task
const names = (tasks: Task[], q: string, extra: { steps?: Step[]; links?: Link[] } = {}) =>
  searchTasks({ tasks, steps: [], links: [], ...extra }, q, 50).map((f) => f.text)

describe('search', () => {
  it('finds done tasks too, last changed first', () => {
    const tasks = [task('Pay rent', 1), task('Rent a car', 3, { done_at: '2026-12-12' }), task('Rent film', 2), task('Milk', 4)]
    expect(names(tasks, 'rent')).toEqual(['Rent a car', 'Rent film', 'Pay rent'])
  })

  it('looks in notes, steps and links, and says where', () => {
    const a = task('Trip', 1, { notes: 'Book the **train** from Pune' })
    const b = task('Party', 2)
    const step = { task_id: b.id, text: 'train the parrot', deleted_at: null } as Step
    const found = searchTasks({ tasks: [a, b], steps: [step], links: [] }, 'train', 50)
    expect(found.map((f) => [f.text, f.snippet])).toEqual([
      ['Party', 'train the parrot'],
      ['Trip', 'Book the **train** from Pune'],
    ])
  })

  it('needs every word, in any order and place', () => {
    const tasks = [task('Call bank', 1, { notes: 'about the loan' }), task('Call mum', 2)]
    expect(names(tasks, 'loan call')).toEqual(['Call bank'])
  })

  it('leaves out deleted tasks, and shows a repeat once', () => {
    const tasks = [task('Gym', 1, { series_id: 's' }), task('Gym', 2, { series_id: 's' }), task('Gym bag', 3, { deleted_at: 'x' })]
    expect(names(tasks, 'gym')).toEqual(['Gym'])
  })
})
