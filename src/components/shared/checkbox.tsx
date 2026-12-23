'use client'

import type { ComponentProps } from 'react'
import SpringCheck, { useSpringCheck } from '@/components/react-bits/spring-check'

/** A tick on its own, with no words beside it that change with it. */
const Checkbox = (props: Omit<ComponentProps<typeof SpringCheck>, 't'>) => {
  const t = useSpringCheck(props.checked)
  return <SpringCheck t={t} {...props} />
}

export default Checkbox
