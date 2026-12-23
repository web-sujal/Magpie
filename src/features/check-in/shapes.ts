/** A scalloped badge in a 200 by 200 box: more and deeper lobes look spikier. */
export const cookie = (lobes: number, depth: number) => {
  let d = ''
  for (let i = 0; i <= 240; i++) {
    const a = (i / 240) * Math.PI * 2
    const r = 97 - depth + depth * Math.cos(a * lobes)
    d += `${i ? 'L' : 'M'}${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`
  }
  return `${d}Z`
}

/** A wavy line from `from` to `to`, `phase` radians along. */
export const wave = (from: number, to: number, y: number, height: number, length: number, phase: number) => {
  let d = ''
  for (let x = from; x < to; x += 2)
    d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${(y + height * Math.sin((x / length) * Math.PI * 2 - phase)).toFixed(2)}`
  return d
}
