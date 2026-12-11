'use client'

import { useEffect } from 'react'

/** Registers the offline service worker in production builds only (it would fight hot reload in dev). */
export const useServiceWorker = () => {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    void navigator.serviceWorker.register('/sw.js', { scope: '/' })
  }, [])
}
