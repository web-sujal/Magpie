'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { addDays } from '@/domain/dates/dates'
import { useUI, type SomedaySize } from '@/features/shell/store'
import { useToday } from '@/features/shell/hooks/useToday'
import { useSomedaySize } from '@/features/someday/hooks/useSomedaySize'
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions'
import { startBelow } from '@/features/tasks/hooks/below'
import { find, isTyping, reorderIndex, step } from './nav'
import { orderedColumns } from './useBoard'

const NEXT_SIZE: Record<SomedaySize, SomedaySize> = { half: 'full', full: 'hidden', hidden: 'half' }
const GO: Record<string, string> = { d: '/', s: '/someday', i: '/check-in', ',': '/settings' }

/** Keyboard-first control (DESIGN.md "Keyboard"). Single keys never fire while typing. */
export const useShortcuts = () => {
  const router = useRouter()
  const [somedaySize, setSomedaySize] = useSomedaySize()
  const today = useToday()
  const actions = useTaskActions()
  const pendingG = useRef(false)

  useEffect(() => {
    const onKey = async (e: KeyboardEvent) => {
      const ui = useUI.getState()
      const mod = e.ctrlKey || e.metaKey

      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        ui.set({ commandOpen: !ui.commandOpen, commandMode: 'run' })
        return
      }
      if (isTyping(e.target) || ui.commandOpen || ui.helpOpen || ui.calendarOpen) return
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        await actions.undo()
        return
      }
      if (mod || e.altKey) return

      if (pendingG.current) {
        pendingG.current = false
        if (e.key.toLowerCase() === 'c') {
          e.preventDefault()
          ui.set({ calendarOpen: true })
          return
        }
        const href = GO[e.key.toLowerCase()]
        if (href) {
          e.preventDefault()
          router.push(href)
        }
        return
      }

      const columns = orderedColumns()
      const pos = find(columns, ui.selection?.key)
      const selectAt = (p: ReturnType<typeof step>) => {
        if (!p) return
        const col = columns[p.col]
        const item = col.items[p.row]
        if (!item) return
        const selection = { key: item.key, ref: item.ref, place: col.place }
        ui.set({ selection, editing: null, ...(ui.details ? { details: selection } : {}) })
      }
      const key = e.key
      const lower = key.toLowerCase()
      const sel = ui.selection

      const dirs: Record<string, 'up' | 'down' | 'left' | 'right'> = {
        j: 'down',
        arrowdown: 'down',
        k: 'up',
        arrowup: 'up',
        h: 'left',
        arrowleft: 'left',
        l: 'right',
        arrowright: 'right',
      }

      if (e.shiftKey && sel && pos && (lower === 'j' || lower === 'k')) {
        e.preventDefault()
        const index = reorderIndex(columns[pos.col], pos.row, lower === 'j' ? 'down' : 'up')
        if (index !== null) await actions.move(sel.ref, sel.place, index)
        return
      }
      if (e.shiftKey && sel && (lower === 'h' || lower === 'l') && 'day' in sel.place) {
        e.preventDefault()
        const day = addDays(sel.place.day, lower === 'h' ? -1 : 1)
        await actions.toDay(sel.ref, day)
        ui.set({ selection: { ...sel, place: { day } } })
        return
      }
      if (dirs[lower] && !e.shiftKey) {
        e.preventDefault()
        selectAt(step(columns, pos, dirs[lower]))
        return
      }

      switch (key) {
        case 'Escape':
          ui.set(ui.details ? { details: null } : { selection: null, editing: null })
          return
        case '?':
          ui.set({ helpOpen: true })
          return
        case 'g':
          pendingG.current = true
          setTimeout(() => (pendingG.current = false), 1200)
          return
        case 't':
          ui.set({ start: null })
          return
        case ',':
          router.push('/settings')
          return
        case '1':
        case '3':
        case '5':
          ui.set({ daysShown: Number(key) as 1 | 3 | 5 })
          return
        case 's':
          setSomedaySize(NEXT_SIZE[somedaySize])
          return
        case 'n': {
          e.preventDefault()
          if (sel && startBelow(sel)) return
          const place = sel?.place ?? { day: today }
          const id = 'day' in place ? `add-${place.day}` : `add-${place.listId}`
          const input = document.getElementById(id) ?? document.getElementById(`add-${today}`)
          if (input) input.focus()
          else ui.set({ adding: place, below: null })
          return
        }
      }

      if (!sel) return
      switch (key) {
        case 'x':
          await actions.setDone(sel.ref, !(pos && columns[pos.col].items[pos.row]?.done))
          return
        case 'e':
        case 'Enter':
          e.preventDefault()
          ui.set({ editing: sel.key })
          return
        case 'd':
          ui.set({ details: sel })
          return
        case 'r':
          ui.set({ details: sel, detailsRows: { ...ui.detailsRows, repeat: true } })
          return
        case 'm':
          // Or the letter lands in the field that opens.
          e.preventDefault()
          ui.set({ commandOpen: true, commandMode: 'move' })
          return
        case 'c':
          void actions.cycleHighlight(sel.ref, sel.key)
          return
        case ' ': {
          const item = pos && columns[pos.col].items[pos.row]
          if (item?.kind === 'heading') {
            e.preventDefault()
            await actions.fold(sel.key)
          }
          return
        }
        case 'Delete':
        case 'Backspace': {
          e.preventDefault()
          const after = pos && (columns[pos.col].items[pos.row + 1] ?? columns[pos.col].items[pos.row - 1])
          await actions.remove(sel.ref)
          ui.set({ selection: after ? { key: after.key, ref: after.ref, place: sel.place } : null })
          return
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [actions, router, today, somedaySize, setSomedaySize])

  // Keep the selected task in view.
  const selected = useUI((s) => s.selection?.key)
  useEffect(() => {
    if (selected) document.querySelector(`[data-key="${CSS.escape(selected)}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [selected])
}
