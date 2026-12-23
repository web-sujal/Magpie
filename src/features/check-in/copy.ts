import type { Week } from '@/domain/check-in/check-in'
import { longDate, WEEKDAY_NAMES, weekdayOf, type Day } from '@/domain/dates/dates'

export const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
export const weekday = (day: Day) => WEEKDAY_NAMES[weekdayOf(day)]

/** "Monday to Thursday", "Monday", or "Last week". */
const span = ({ days, isLastWeek }: Week) => {
  if (isLastWeek) return 'Last week'
  const first = weekday(days[0].day)
  return days.length === 1 ? first : `${first} to ${weekday(days.at(-1)!.day)}`
}

/** What the big panel says: small line, headline, one honest sentence. */
export const verdict = (week: Week, sorted: boolean, today: Day): { top: string; title: string; text: string } => {
  const left = week.picked - week.done
  const undone = `${count(left, 'task')} didn’t get done`
  const date = longDate(today)
  if (sorted) return { top: date, title: 'That’s better.', text: 'Nothing is stuck, and no coming day has more than it can hold.' }
  switch (week.verdict) {
    case 'first':
      return {
        top: 'Your first days',
        title: 'Too soon to say.',
        text: 'A few days can’t tell you much, and guessing wouldn’t be fair to you.',
      }
    case 'strong':
      return {
        top: 'A strong week',
        title: 'You really showed up.',
        text: left ? 'Nearly everything you picked got done. That took work.' : 'Everything you picked got done. That took work.',
      }
    case 'steady':
      return { top: date, title: 'A steady week.', text: 'You’re finishing most of what you pick.' }
    case 'quiet':
      return { top: date, title: 'A quiet week.', text: `${span(week)}, nothing was planned. Rest counts too.` }
    case 'slow':
      return { top: date, title: 'Not much got done.', text: `You didn’t plan too much. ${span(week)}, ${undone} anyway.` }
    case 'heavy':
      return { top: date, title: 'Too much on your plate.', text: `You’re picking more than your days can take. ${span(week)}, ${undone}.` }
  }
}

/** Last week next to this one, and why today is missing. */
export const smallPrint = (week: Week, now: { done: number; size: number }) => {
  const { last } = week
  const parts: string[] = []
  if (last.picked) {
    const when = week.isLastWeek ? 'The week before' : `Last week by ${weekday(week.days.at(-1)!.day)}`
    const again = week.verdict === 'heavy' && last.done / last.picked < 0.7 ? ', so it isn’t just this week' : ''
    parts.push(`${when} it was ${last.done} of ${last.picked}${again}.`)
  }
  if (now.size) parts.push(`Today isn’t counted: ${now.done} of ${now.size} done${now.done < now.size ? ', and there’s still time' : ''}.`)
  return parts.join(' ')
}

const percent = (share: number) => `${Math.round(share * 100)}%`

/** Why a day holds what it holds, from your own days. */
export const limitReason = ({ count: n, within, over }: Week['limit']) =>
  within !== null && over !== null && within > over
    ? `Your days with up to ${n} tasks end ${percent(within)} done. Fuller ones, ${percent(over)}.`
    : `${n} is a careful guess. It follows your own days as they add up.`
