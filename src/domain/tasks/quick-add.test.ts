import { describe, expect, it } from 'vitest'
import { parseDay } from '../dates/parse'
import { allPhrases, describeQuickAdd, parseQuickAdd, unclearTime } from './quick-add'

const today = '2026-12-22' // a Tuesday
const parse = (input: string, day: string | null = today, dismissed: string[] = []) => parseQuickAdd(input, { today, day, dismissed })

describe('typed dates', () => {
  it.each([
    ['Call the bank tomorrow', 'Call the bank', '2026-12-23'],
    ['Call the bank tmrw', 'Call the bank', '2026-12-23'],
    ['Call the bank 2mrw', 'Call the bank', '2026-12-23'],
    ['Tomorrow, call the bank', 'call the bank', '2026-12-23'],
    ['Run tomorrow morning', 'Run in the morning', '2026-12-23'],
    ['Dinner tonight', 'Dinner tonight', '2026-12-22'],
    ['Pack bags day after tomorrow', 'Pack bags', '2026-12-24'],
    ['Pay rent on 28 dec', 'Pay rent', '2026-12-28'],
    ['Pay rent 28th December', 'Pay rent', '2026-12-28'],
    ['Pay rent dec 28', 'Pay rent', '2026-12-28'],
    ['Pay rent on Monday, 28 Dec', 'Pay rent', '2026-12-28'],
    ['Pay rent by 5 jan', 'Pay rent', '2027-01-05'],
    ['Renew passport 5 March 2028', 'Renew passport', '2028-03-05'],
    ['Pay rent 28/12', 'Pay rent', '2026-12-28'],
    ['Pay rent 12/28', 'Pay rent', '2026-12-28'],
    ['Pay rent 05/01/2027', 'Pay rent', '2027-01-05'],
    ['Pay rent 2027-01-05', 'Pay rent', '2027-01-05'],
    ['Pay rent on the 5th', 'Pay rent', '2027-01-05'],
    ['Pay rent on 5th', 'Pay rent', '2027-01-05'],
    ['Pay rent on the 5th of next month', 'Pay rent', '2027-01-05'],
    ['Submit report friday', 'Submit report', '2026-12-25'],
    ['Submit report by fri', 'Submit report', '2026-12-25'],
    ['Submit report on tuesday', 'Submit report', '2026-12-29'],
    ['Submit report this friday', 'Submit report', '2026-12-25'],
    ['Submit report next friday', 'Submit report', '2027-01-01'],
    ['Submit report monday next week', 'Submit report', '2026-12-28'],
    ['Plan sprint next week', 'Plan sprint', '2026-12-28'],
    ['Clean the flat this weekend', 'Clean the flat', '2026-12-26'],
    ['Clean the flat next weekend', 'Clean the flat', '2027-01-02'],
    ['Review budget next month', 'Review budget', '2027-01-01'],
    ['Send invoices end of month', 'Send invoices', '2026-12-31'],
    ['Follow up in 3 days', 'Follow up', '2026-12-25'],
    ['Follow up after two weeks', 'Follow up', '2027-01-05'],
    ['Follow up in a month', 'Follow up', '2027-01-22'],
    ['Follow up a week from now', 'Follow up', '2026-12-29'],
    ['Prepare friday slides tomorrow', 'Prepare friday slides', '2026-12-23'],
    ['Buy cake (tomorrow)', 'Buy cake', '2026-12-23'],
  ])('%s', (input, text, day) => {
    expect(parse(input)).toMatchObject({ kind: 'task', text, day, repeat: null })
    expect(parse(input)!.marks).toHaveLength(1)
  })

  it.each([
    'Prepare tomorrow’s lunch',
    "Read today's paper",
    'Buy sun cream',
    'Add 1/2 cup milk',
    'Get 24/7',
    'Read the 5th chapter',
    'Buy a 28th birthday gift',
    'Read https://example.com/today',
    'Call Tom',
    'Finish before friday',
    'Fix what broke last monday',
    'Work monday to friday',
    'Meet monday or tuesday',
    'Gym mon, wed, fri',
    'Gym mon wed fri',
    'Report 2025-01-01',
    'March for climate',
    'Tomorrow',
    'Pay 31 feb',
  ])('leaves "%s" as it is', (input) => {
    expect(parse(input)).toMatchObject({ text: input, day: today, repeat: null, marks: [] })
  })

  it('a date typed in a Someday list puts the task on that day', () => {
    expect(parse('Call the bank tomorrow', null)).toMatchObject({ text: 'Call the bank', day: '2026-12-23' })
    expect(parse('Call the bank', null)).toMatchObject({ day: null })
  })

  it('29 February waits for a leap year', () => {
    expect(parse('Party 29 feb')!.day).toBe('2028-02-29')
  })
})

describe('typed times', () => {
  it.each([
    ['Call the bank tomorrow 5pm', '2026-12-23', '17:00', 'Tomorrow, 5pm'],
    ['Call the bank tomorrow at 5pm', '2026-12-23', '17:00', 'Tomorrow, 5pm'],
    ['Call the bank tomorrow at 5 pm', '2026-12-23', '17:00', 'Tomorrow, 5pm'],
    ['Call the bank at 5.30 p.m. tomorrow', '2026-12-23', '17:30', 'Tomorrow, 5:30pm'],
    ['Call the bank on fri 17:00', '2026-12-25', '17:00', 'Fri 25 Dec, 5pm'],
    ['Call the bank 12am friday', '2026-12-25', '00:00', 'Fri 25 Dec, 12am'],
    ['Call the bank at noon', today, '12:00', '12pm'],
    ['Call the bank 5pm', today, '17:00', '5pm'],
  ])('%s', (input, day, time, hint) => {
    const parsed = parseQuickAdd(input, { today, day: today, now: '10:00' })
    expect(parsed).toMatchObject({ text: 'Call the bank', day, time })
    expect(describeQuickAdd(parsed, today, today)).toBe(hint)
  })

  it.each([
    ['Call mum tonight at 8', 'Call mum tonight', today, '20:00'],
    ['Call mum at 8 tonight', 'Call mum tonight', today, '20:00'],
    ['Call mum tonight at 10:30', 'Call mum tonight', today, '22:30'],
    ['Run tomorrow morning at 7', 'Run in the morning', '2026-12-23', '07:00'],
    ['Lunch at 12 in the afternoon', 'Lunch', today, '12:00'],
    ['Dinner fri at 8 in the evening', 'Dinner', '2026-12-25', '20:00'],
    ['Call the bank in 2 hours', 'Call the bank', today, '12:00'],
    ['Call the bank in an hour and a half', 'Call the bank', today, '11:30'],
    ['Call the bank in 1.5 hours', 'Call the bank', today, '11:30'],
    ['Call the bank in 1 hour 20 mins', 'Call the bank', today, '11:20'],
    ['Call the bank in half an hour', 'Call the bank', today, '10:30'],
    ['Call the bank 45 minutes from now', 'Call the bank', today, '10:45'],
    ['Call the bank in 15 hours', 'Call the bank', '2026-12-23', '01:00'],
  ])('%s', (input, text, day, time) => {
    expect(parseQuickAdd(input, { today, day: today, now: '10:00' })).toMatchObject({ text, day, time, also: [] })
  })

  it.each(['Party tonight at 2', 'Movie night, meet at 5', 'Meet me at 8 to call the night manager', 'Done within 2 hours'])(
    'leaves the hour in "%s" alone',
    (input) => expect(parse(input)!.time).toBeNull(),
  )

  it.each([
    ['Dentist tomorrow at 5', ['Dentist tomorrow at 5am', 'Dentist tomorrow at 5pm']],
    ['Dentist at 5:30 tomorrow', ['Dentist at 5:30am tomorrow', 'Dentist at 5:30pm tomorrow']],
    ['Send it by 11', ['Send it by 11am', 'Send it by 11pm']],
  ])('asks which half of the day in "%s"', (input, answers) => {
    expect(unclearTime(input, parse(input))!.choices.map((c) => c.value)).toEqual(answers)
    for (const answer of answers) expect(parse(answer)!.time).not.toBeNull()
  })

  it.each(['Look at 3 options', 'Dinner tonight at 8', 'Dentist at 5pm', 'Pay rent by 11 dec', 'Shop from 4 to 5', '# Meet at 5'])(
    'asks nothing in "%s"',
    (input) => expect(unclearTime(input, parse(input)) ?? null).toBeNull(),
  )

  it('several times are one task each, together on one day', () => {
    const at = (input: string, now = '10:00') => parseQuickAdd(input, { today, day: today, now })
    const pills = at('Take pills 8am and 8pm')
    expect(pills).toMatchObject({ text: 'Take pills', day: today, time: '08:00', also: ['20:00'] })
    expect(describeQuickAdd(pills, today, today)).toBe('8am and 8pm: 2 tasks')
    expect(at('Take pills 8am and 8pm', '21:00')!.day).toBe('2026-12-23')
    const daily = at('Take pills every day at 8am, 2pm and 8pm')
    expect(daily).toMatchObject({ text: 'Take pills', time: '08:00', also: ['14:00', '20:00'], repeat: { rule: { freq: 'day' } } })
    expect(describeQuickAdd(daily, today, today)).toBe('Every day at 8am, 2pm and 8pm: 3 tasks')
  })

  it('leaves times that are not decided, and lists typed into a task that exists', () => {
    for (const text of ['Take pills 8am or 8pm', 'Shop between 8am and 8pm']) expect(parse(text)).toMatchObject({ text, marks: [] })
    expect(parseQuickAdd('Take pills 8am and 8pm', { today, day: today, stays: true, editing: true })).toMatchObject({
      time: null,
      marks: [],
    })
  })

  it('a time that has passed today means tomorrow, unless the day was typed', () => {
    const at = (input: string, day: string | null) => parseQuickAdd(input, { today, day, now: '18:00' })!.day
    expect(at('Call the bank 5pm', today)).toBe('2026-12-23')
    expect(at('Call the bank 5pm', null)).toBe('2026-12-23')
    expect(at('Call the bank 8pm', null)).toBe(today)
    expect(at('Call the bank today 5pm', today)).toBe(today)
    expect(at('Call the bank 5pm', '2026-12-28')).toBe('2026-12-28')
  })

  it('a time typed into a task that is on a day does not move it', () => {
    expect(parseQuickAdd('Gym 7am', { today, day: null, now: '18:00', stays: true })).toMatchObject({
      text: 'Gym',
      day: null,
      time: '07:00',
    })
  })

  it.each([
    'Meet at 5',
    'Read John 3:16',
    'Meeting 5-6pm',
    'Meeting 5pm-6pm',
    'Meeting 5pm to 6pm',
    'Finish before 5pm',
    'Buy 5 pmc cells',
    '5pm',
    'Run 13pm',
  ])('leaves "%s" as it is', (input) => {
    expect(parse(input)).toMatchObject({ text: input, time: null, marks: [] })
  })

  it('Backspace turns the time back into text and keeps the date', () => {
    expect(parse('Call the bank tomorrow 5pm', today, ['5pm'])).toMatchObject({ text: 'Call the bank 5pm', day: '2026-12-23', time: null })
  })
})

describe('typed repeats', () => {
  const week = (...weekdays: string[]) => ({ freq: 'week', interval: 1, weekdays })
  it.each([
    ['Stretch every day', 'Stretch', { freq: 'day', interval: 1 }, today, 'Every day'],
    ['Stretch everyday', 'Stretch', { freq: 'day', interval: 1 }, today, 'Every day'],
    ['Stretch daily at 7am', 'Stretch', { freq: 'day', interval: 1 }, today, 'Every day at 7am'],
    ['Stretch every morning', 'Stretch in the morning', { freq: 'day', interval: 1 }, today, 'Every day'],
    ['Water plants alternate days', 'Water plants', { freq: 'day', interval: 2 }, today, 'Every 2 days'],
    ['Standup every weekday', 'Standup', week('mon', 'tue', 'wed', 'thu', 'fri'), today, 'Every weekday'],
    ['Standup every mon to fri', 'Standup', week('mon', 'tue', 'wed', 'thu', 'fri'), today, 'Every weekday'],
    ['Water plants every weekend', 'Water plants', week('sat', 'sun'), '2026-12-26', 'Sat 26 Dec, then every weekend'],
    ['System design twice a week', 'System design', { freq: 'week', interval: 1, times: 2 }, today, 'Twice a week, any day'],
    ['Meditate once a week', 'Meditate', { freq: 'week', interval: 1, times: 1 }, today, 'Once a week, any day'],
    ['Knee holds 3x/week', 'Knee holds', { freq: 'week', interval: 1, times: 3 }, today, '3 times a week, any day'],
    ['Run three times per week', 'Run', { freq: 'week', interval: 1, times: 3 }, today, '3 times a week, any day'],
    ['Bins every 2 weeks', 'Bins', { freq: 'week', interval: 2 }, today, 'Every 2 weeks on Tue'],
    ['Gym every mon, thu', 'Gym', week('mon', 'thu'), '2026-12-24', 'Thu 24 Dec, then every Mon and Thu'],
    ['Gym every Thursday and Monday', 'Gym', week('mon', 'thu'), '2026-12-24', 'Thu 24 Dec, then every Mon and Thu'],
    ['Gym on mondays', 'Gym', week('mon'), '2026-12-28', 'Mon 28 Dec, then every Mon'],
    ['Bins every other monday', 'Bins', { ...week('mon'), interval: 2 }, '2026-12-28', 'Mon 28 Dec, then every 2 weeks on Mon'],
    ['Every monday call mum at 6pm', 'call mum', week('mon'), '2026-12-28', 'Mon 28 Dec, 6pm, then every Mon'],
    ['Rent every month', 'Rent', { freq: 'month', interval: 1 }, today, 'Every month on the 22nd'],
    ['Rent every month on the 5th', 'Rent', { freq: 'month', interval: 1 }, '2027-01-05', 'Tue 5 Jan 2027, then every month on the 5th'],
    ['Rent on the 5th of every month', 'Rent', { freq: 'month', interval: 1 }, '2027-01-05', 'Tue 5 Jan 2027, then every month on the 5th'],
    ['VAT every quarter', 'VAT', { freq: 'month', interval: 3 }, today, 'Every 3 months on the 22nd'],
    ['Mum’s birthday every 15 jan', 'Mum’s birthday', { freq: 'year', interval: 1 }, '2027-01-15', 'Fri 15 Jan 2027, then every year'],
    ['Renew every year on 5 march', 'Renew', { freq: 'year', interval: 1 }, '2027-03-05', 'Fri 5 Mar 2027, then every year'],
    [
      'Mum’s birthday on jan 15th every year',
      'Mum’s birthday',
      { freq: 'year', interval: 1 },
      '2027-01-15',
      'Fri 15 Jan 2027, then every year',
    ],
    ['Gym every day starting tomorrow', 'Gym', { freq: 'day', interval: 1 }, '2026-12-23', 'Tomorrow, then every day'],
  ])('%s', (input, text, rule, day, hint) => {
    const parsed = parse(input)
    expect(parsed).toMatchObject({ text, day, repeat: { rule, ends_on: null } })
    expect(describeQuickAdd(parsed, today, today)).toBe(hint)
  })

  it('can end', () => {
    expect(parse('Antibiotics every day until 31 dec')).toMatchObject({
      text: 'Antibiotics',
      day: today,
      repeat: { ends_on: '2026-12-31' },
    })
  })

  it.each(['Read every chapter', 'Write weekly report', 'every day'])('leaves "%s" as it is', (input) => {
    expect(parse(input)).toMatchObject({ text: input, repeat: null, marks: [] })
  })

  it('Someday tasks cannot repeat, so the phrase stays text there', () => {
    expect(parse('Gym every mon, thu', null)).toMatchObject({ text: 'Gym every mon, thu', day: null, repeat: null, marks: [] })
  })
})

describe('turning a phrase back into text', () => {
  it('stays off, also for the words inside it', () => {
    expect(parse('Call the bank tomorrow', today, ['tomorrow'])).toMatchObject({ text: 'Call the bank tomorrow', day: today, marks: [] })
    expect(parse('Gym every monday', today, ['every monday'])).toMatchObject({ text: 'Gym every monday', repeat: null, marks: [] })
  })

  it('other phrases still work', () => {
    expect(parse('Prepare friday slides tomorrow', today, ['tomorrow'])!.day).toBe('2026-12-25')
  })

  it('finds every phrase in saved text, so an edit does not move it', () => {
    const saved = 'Prepare friday slides tomorrow'
    expect(parse(saved, today, allPhrases(saved, { today, day: today }))!.marks).toEqual([])
  })
})

it('"# " makes a heading, and blank input nothing', () => {
  expect(parse('#  Errands ')).toMatchObject({ kind: 'heading', text: 'Errands' })
  expect(parse('   ')).toBeNull()
})

it('reads a whole text as one date', () => {
  expect(parseDay('28 dec', today)).toBe('2026-12-28')
  expect(parseDay('next fri', today)).toBe('2027-01-01')
  expect(parseDay('buy milk tomorrow', today)).toBeNull()
})

it.each([
  ['Team call every monday until march', '2026-12-28', '2027-02-28'],
  ['Team call every monday until end of march', '2026-12-28', '2027-03-31'],
  ['Team call every monday till march 2028', '2026-12-28', '2028-02-29'],
  ['Team call every monday until 5 march', '2026-12-28', '2027-03-05'],
  ['Team call every monday until december', '2026-12-28', '2027-11-30'],
  ['Team call every monday until end of december', '2026-12-28', '2026-12-31'],
  ['Team call every monday starting february', '2027-02-01', null],
])('%s', (input, day, ends_on) => {
  expect(parse(input)).toMatchObject({ text: 'Team call', day, repeat: { ends_on } })
})
