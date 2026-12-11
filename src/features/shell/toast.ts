'use client'

import { create } from 'zustand'

export type Toast = { id: number; message: string; action?: { label: string; run: () => void } }

type Toasts = { toast: Toast | null; show: (t: Omit<Toast, 'id'>) => void; hide: () => void }

let n = 0
let timer: ReturnType<typeof setTimeout> | undefined

/** One short message at a time, e.g. "List deleted · Undo". */
export const useToast = create<Toasts>((set) => ({
  toast: null,
  show: (t) => {
    clearTimeout(timer)
    set({ toast: { ...t, id: ++n } })
    timer = setTimeout(() => set({ toast: null }), 6000)
  },
  hide: () => set({ toast: null }),
}))
