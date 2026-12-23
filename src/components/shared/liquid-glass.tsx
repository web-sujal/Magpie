'use client'

import { useEffect, useRef } from 'react'

/**
 * Liquid glass for pill-shaped bars: an SVG filter that bends what is behind the
 * rim, used through `backdrop-filter: url()`. Chromium only; it sets `html.lg`
 * there and the CSS keeps frosted glass everywhere else. The map is redrawn once
 * a bar's size settles, not on every frame.
 */
const LiquidGlass = ({ target }: { target: string }) => {
  const image = useRef<SVGFEImageElement>(null)

  useEffect(() => {
    const chromium = 'userAgentData' in navigator
    if (!chromium || matchMedia('(prefers-reduced-transparency: reduce)').matches) return
    document.documentElement.classList.add('lg')
    let timer = 0
    let last = ''
    const draw = () => {
      const bar = document.querySelector<HTMLElement>(target)
      const img = image.current
      if (!bar || !img) return
      const w = Math.round(bar.offsetWidth)
      const h = Math.round(bar.offsetHeight)
      if (!w || !h || `${w}x${h}` === last) return
      last = `${w}x${h}`
      img.setAttribute('width', String(w))
      img.setAttribute('height', String(h))
      img.setAttribute('href', pillMap(w, h))
    }
    const ro = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = window.setTimeout(draw, last ? 120 : 0)
    })
    let seen: HTMLElement | null = null
    const watch = () => {
      const bar = document.querySelector<HTMLElement>(target)
      // Only a new bar: observing the same one again would measure it on every change anywhere on the page.
      if (!bar || bar === seen) return
      if (seen) ro.unobserve(seen)
      seen = bar
      ro.observe(bar)
    }
    watch()
    const mo = new MutationObserver(watch)
    mo.observe(document.body, { childList: true, subtree: true })
    return () => {
      ro.disconnect()
      mo.disconnect()
      clearTimeout(timer)
      document.documentElement.classList.remove('lg')
    }
  }, [target])

  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <filter id="lg" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feImage ref={image} result="map" preserveAspectRatio="none" x="0" y="0" />
        <feGaussianBlur in="SourceGraphic" stdDeviation="1.2" result="soft" />
        <feDisplacementMap in="soft" in2="map" scale="38" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  )
}

/** Red and green hold the x and y push: strongest at the rim, none in the middle. */
const pillMap = (w: number, h: number, bezel = 18) => {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(w, h)
  const r = h / 2
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const cx = Math.min(Math.max(x, r), w - r)
      const dx = x - cx
      const dy = y - r
      const dist = Math.hypot(dx, dy) || 1
      const inset = r - dist
      const k = inset < bezel ? (1 - Math.max(inset, 0) / bezel) ** 2 : 0
      const i = (y * w + x) * 4
      img.data[i] = 128 + (dx / dist) * k * 127
      img.data[i + 1] = 128 + (dy / dist) * k * 127
      img.data[i + 2] = 128
      img.data[i + 3] = 255
    }
  ctx.putImageData(img, 0, 0)
  return canvas.toDataURL()
}

export default LiquidGlass
