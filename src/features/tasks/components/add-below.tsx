'use client'

import { useEffect, useLayoutEffect } from 'react'
import type { Place } from '@/data/commands/queries'
import { useUI } from '@/features/shell/store'
import { useTaskActions } from '../hooks/useTaskActions'
import AddTask from './add-task'

const ID = 'add-below'
const field = () => document.getElementById(ID) as HTMLTextAreaElement | null

/** A field right under a task. It moves on below each task it adds, until Escape or until it is left empty. */
const AddBelow = ({ place, under }: { place: Place; under: string }) => {
  const actions = useTaskActions()
  const set = useUI((s) => s.set)

  // Again each time it moves: an element that changes place loses the focus.
  useLayoutEffect(() => {
    field()?.focus()
    field()?.scrollIntoView({ block: 'nearest' })
  }, [under])

  // Its day or list left the screen: it should not be waiting there later.
  useEffect(() => () => void setTimeout(() => !field() && set({ below: null })), [set])

  return (
    <div
      data-between
      onBlur={() =>
        requestAnimationFrame(() => {
          const el = field()
          if (el && document.hasFocus() && document.activeElement !== el && !el.value.trim()) set({ below: null })
        })
      }
    >
      <AddTask
        id={ID}
        label="Add below"
        day={'day' in place ? place.day : null}
        onAdd={(text, dismissed) => void actions.add(place, text, dismissed, useUI.getState().below)}
        onEscape={() => {
          const { below } = useUI.getState()
          set({ below: null, selection: below && { key: below.key, ref: below.ref, place } })
        }}
      />
    </div>
  )
}

export default AddBelow
