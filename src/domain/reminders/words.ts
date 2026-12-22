import { timeLabel, type Time } from '../dates/time'

// Everything a notification says. A friend, not a manager: never "overdue",
// "missed" or a streak, and never a reason to feel behind (DESIGN.md, Voice).

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const count = (n: number) => NUMBERS[n] ?? String(n)
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
/** Phones cut long lines anyway, and a message has a size limit. */
const short = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

type Words = { title: string; body: string }

export const taskWords = (text: string, time: Time, late: boolean): Words => ({
  title: short(text, 120),
  body: late ? `This one was for ${timeLabel(time)}. Still good whenever you are.` : `It’s ${timeLabel(time)}, whenever you’re ready.`,
})

export const groupWords = (texts: string[]): Words => ({
  title: `${capital(count(texts.length))} little things for now`,
  body: short(texts.map((t) => short(t, 40)).join(', '), 180),
})

export const morningWords = (texts: string[]): Words => ({
  title: 'Good morning',
  body:
    texts.length === 0
      ? 'Nothing planned today. Enjoy the space.'
      : texts.length === 1
        ? `Just one thing today: ${short(texts[0], 100)}`
        : `${capital(count(texts.length))} things today. Come have a look.`,
})

export const nightWords = ({ left, done, tomorrow }: { left: number; done: number; tomorrow: number }): Words => ({
  title: 'How was today?',
  body: [
    left > 0 ? 'Whatever’s left can wait.' : done > 0 ? 'Everything’s done. Sleep well.' : '',
    tomorrow > 0
      ? `Tomorrow has ${count(tomorrow)} ${tomorrow === 1 ? 'thing' : 'things'} so far. Want a look?`
      : 'Want to give tomorrow a little shape?',
  ]
    .filter(Boolean)
    .join(' '),
})
