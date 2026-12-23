'use client'

import { useRef } from 'react'
import { cn } from '@/lib/cn'
import { useTravel } from '../hooks/useTravel'
import { wave } from '../shapes'

/** Material's wavy progress line. The wave always travels, and the line eases to a new value. */
const WaveBar = ({ value, label, className }: { value: number; label: string; className?: string }) => {
  const svg = useRef<SVGSVGElement>(null)
  const path = useRef<SVGPathElement>(null)
  const rest = useRef<SVGLineElement>(null)
  const shown = useRef({ value: 0, at: 0 })

  useTravel(svg, (seconds, still) => {
    const width = svg.current!.clientWidth
    const gone = Math.min(0.05, seconds - shown.current.at)
    shown.current.at = seconds
    shown.current.value += (value - shown.current.value) * (still ? 1 : 1 - Math.exp(-gone / 0.18))
    const end = 3 + (width - 6) * shown.current.value
    path.current!.setAttribute('d', wave(3, end, 10, 4, 40, still ? 0 : seconds * 4.6))
    rest.current!.setAttribute('x1', String(Math.min(end + 12, width - 3)))
    rest.current!.setAttribute('x2', String(width - 3))
  })

  return (
    <svg
      ref={svg}
      role="img"
      aria-label={label}
      className={cn('block h-5 w-full overflow-visible fill-none stroke-current stroke-[6]', className)}
      strokeLinecap="round"
    >
      <path ref={path} />
      <line ref={rest} y1={10} y2={10} opacity={value < 1 ? 0.32 : 0} />
    </svg>
  )
}

export default WaveBar
