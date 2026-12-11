import { describe, expect, it } from 'vitest'
import { byPosition, countTasks, groupByHeadings, keyAfterLastOpen, keyAtTop, MAX_KEY_LENGTH, placeAt, sortForDisplay } from './order'

type Row = { id: string; position: string; done_at: string | null; kind?: 'task' | 'heading' }
const t = (id: string, position: string, done_at: string | null = null, kind: Row['kind'] = 'task'): Row => ({
  id,
  position,
  done_at,
  kind,
})

describe('order', () => {
  it('gives the same order every time, ties broken by id', () => {
    const rows = [t('b', 'a0V'), t('a', 'a0V'), t('c', 'a0')]
    const once = [...rows].sort(byPosition).map((r) => r.id)
    const again = [...rows]
      .reverse()
      .sort(byPosition)
      .map((r) => r.id)
    expect(once).toEqual(['c', 'a', 'b'])
    expect(again).toEqual(once)
  })

  it('new tasks go above done ones; done are newest first', () => {
    const rows = [t('open', 'a0'), t('old', 'a1', '2026-12-11T09:00:00Z'), t('new', 'a2', '2026-12-11T10:00:00Z')]
    const next = t('added', keyAfterLastOpen(rows))
    const { open, done } = sortForDisplay([...rows, next])
    expect(open.map((r) => r.id)).toEqual(['open', 'added'])
    expect(done.map((r) => r.id)).toEqual(['new', 'old'])
  })

  it('moving one task changes one row', () => {
    const others = [t('a', 'a0'), t('b', 'a1'), t('c', 'a2')]
    const { position, rekeyed } = placeAt(others, 1)
    expect(rekeyed).toEqual([])
    expect(position > 'a0' && position < 'a1').toBe(true)
  })

  it('the same neighbours give the same key on two devices', () => {
    const others = [t('a', 'a0'), t('b', 'a1')]
    expect(placeAt(others, 1).position).toBe(placeAt(others, 1).position)
  })

  it('re-keys when neighbours tie or keys grow too long, keeping the order', () => {
    const tied = [t('a', 'a0'), t('b', 'a0')]
    const placed = placeAt(tied, 1)
    const rows = [
      { id: 'a', position: placed.rekeyed.find((r) => r.id === 'a')?.position ?? 'a0' },
      { id: 'x', position: placed.position },
      { id: 'b', position: placed.rekeyed.find((r) => r.id === 'b')?.position ?? 'a0' },
    ]
    expect([...rows].sort(byPosition).map((r) => r.id)).toEqual(['a', 'x', 'b'])
  })

  it('keeps keys short when tasks keep landing in the same gap', () => {
    let rows = [t('a', 'a0'), t('b', 'a1')]
    let sawRekey = false
    for (let i = 0; i < 300; i++) {
      // Always drop the new task right after "a": the worst case for key growth.
      const { position, rekeyed } = placeAt(rows, 1)
      sawRekey ||= rekeyed.length > 0
      rows = rows.map((r) => ({ ...r, position: rekeyed.find((k) => k.id === r.id)?.position ?? r.position }))
      rows = [...rows, t(`n${i}`, position)].sort(byPosition)
      expect(rows[1].id).toBe(`n${i}`)
      expect(Math.max(...rows.map((r) => r.position.length))).toBeLessThanOrEqual(MAX_KEY_LENGTH)
    }
    expect(sawRekey).toBe(true)
    expect(rows[0].id).toBe('a')
    expect(rows.at(-1)!.id).toBe('b')
  })

  it('puts rolled-over tasks above today', () => {
    expect(keyAtTop([t('a', 'a0')]) < 'a0').toBe(true)
  })

  it('a heading owns tasks up to the next heading; the count ignores headings', () => {
    const open = [t('loose', 'a0'), t('h1', 'a1', null, 'heading'), t('x', 'a2'), t('h2', 'a3', null, 'heading'), t('y', 'a4')]
    const groups = groupByHeadings(open)
    expect(groups.map((g) => [g.heading?.id ?? null, g.tasks.map((r) => r.id)])).toEqual([
      [null, ['loose']],
      ['h1', ['x']],
      ['h2', ['y']],
    ])
    expect(countTasks(open)).toBe(3)
  })

  it('deleting a heading keeps its tasks (they join the group above)', () => {
    const open = [t('h1', 'a0', null, 'heading'), t('x', 'a1'), t('h2', 'a2', null, 'heading'), t('y', 'a3')]
    const withoutH2 = open.filter((r) => r.id !== 'h2')
    expect(groupByHeadings(withoutH2)).toEqual([{ heading: open[0], tasks: [open[1], open[3]] }])
  })
})
