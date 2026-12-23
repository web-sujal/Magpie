'use client'

import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'

const COLOURS = ['bg-amber-container', 'bg-primary-container', 'bg-secondary-container', 'bg-primary']
const SHAPES = ['50%', '30%', '50% 50% 12% 50%']

const throwAll = () =>
  Array.from({ length: 22 }, (_, i) => {
    const angle = (i / 22) * Math.PI * 2 + Math.random() * 0.3
    const reach = 110 + Math.random() * 190
    return {
      x: Math.cos(angle) * reach,
      y: Math.sin(angle) * reach + 60,
      rotate: Math.random() * 300 - 150,
      size: 10 + Math.random() * 16,
    }
  })

/** A handful of Magpie's shapes thrown from the middle of the headline, once, for good news. */
const Burst = ({ onDone }: { onDone: () => void }) => {
  const [pieces] = useState(throwAll)
  if (useReducedMotion()) return null
  return (
    <div aria-hidden className="pointer-events-none fixed top-[24vh] left-1/2 z-30 lg:left-[28vw]">
      {pieces.map(({ size, ...to }, i) => (
        <motion.i
          key={i}
          className={`absolute ${COLOURS[i % COLOURS.length]}`}
          style={{ width: size, height: size, borderRadius: SHAPES[i % SHAPES.length] }}
          initial={{ x: 0, y: 0, scale: 0.2, opacity: 1 }}
          animate={{ ...to, scale: 1, opacity: [1, 1, 0] }}
          transition={{ duration: 1.1, ease: [0.16, 0.8, 0.3, 1] }}
          onAnimationComplete={i === 0 ? onDone : undefined}
        />
      ))}
    </div>
  )
}

export default Burst
