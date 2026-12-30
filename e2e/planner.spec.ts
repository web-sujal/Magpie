import { expect, test, TODAY } from './fixtures'

const today = (page: import('@playwright/test').Page) => page.locator(`section[aria-label="${TODAY}"]`)
const texts = (page: import('@playwright/test').Page) => today(page).locator('[data-key] p').allTextContents()

test('add, tick, reorder, reload: same order', async ({ page }) => {
  const add = today(page).getByLabel('Add a task')
  for (const t of ['alpha', 'beta', 'gamma']) {
    await add.fill(t)
    await add.press('Enter')
  }
  await today(page).getByRole('checkbox', { name: /done/i }).first().click()

  // Drag gamma above beta, once the ticked row has glided to the bottom (hover waits for the row to be still).
  await expect.poll(() => texts(page)).toEqual(['beta', 'gamma', 'alpha'])
  await today(page).locator('[data-key]', { hasText: 'gamma' }).hover()
  const from = await today(page).locator('[data-key]', { hasText: 'gamma' }).boundingBox()
  const to = await today(page).locator('[data-key]', { hasText: 'beta' }).boundingBox()
  await page.mouse.move(from!.x + 40, from!.y + from!.height / 2)
  await page.mouse.down()
  await page.mouse.move(from!.x + 45, from!.y + 10, { steps: 4 })
  await page.mouse.move(to!.x + 40, to!.y + 4, { steps: 10 })
  await page.mouse.up()

  await expect.poll(() => texts(page)).toEqual(['gamma', 'beta', 'alpha'])
  await page.reload()
  await expect.poll(() => texts(page)).toEqual(['gamma', 'beta', 'alpha'])
})

test('a ticked task in a Someday list stays under its heading, and unticking moves nothing', async ({ page }) => {
  const list = page.getByRole('region', { name: 'Brain dump' })
  const rows = () =>
    list.locator('[data-key]').evaluateAll((all) => all.map((r) => (r.querySelector('p') ?? r.querySelector('span'))!.textContent!.trim()))
  const add = list.getByLabel('Add a task')
  for (const t of ['# Gadgets', 'laptop', 'charger', '# Clothes', 'socks']) {
    await add.fill(t)
    await add.press('Enter')
  }
  const all = ['Gadgets', 'laptop', 'charger', 'Clothes', 'socks']
  await expect.poll(rows).toEqual(all)

  const laptop = list.locator('[data-key]', { hasText: 'laptop' })
  await laptop.getByRole('checkbox').click()
  await expect(laptop.getByRole('checkbox', { name: 'Mark as not done' })).toBeVisible()
  expect(await rows()).toEqual(all)
  await page.reload()
  await expect.poll(rows).toEqual(all)

  // It is a place like any other: another task can be dropped on it.
  const from = (await list.locator('[data-key]', { hasText: 'charger' }).boundingBox())!
  const to = (await laptop.boundingBox())!
  await page.mouse.move(from.x + 60, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + 65, from.y + 5, { steps: 4 })
  await page.mouse.move(to.x + 60, to.y + 4, { steps: 10 })
  await page.mouse.up()
  const moved = ['Gadgets', 'charger', 'laptop', 'Clothes', 'socks']
  await expect.poll(rows).toEqual(moved)

  await laptop.getByRole('checkbox').click()
  await expect(laptop.getByRole('checkbox', { name: 'Mark as done' })).toBeVisible()
  expect(await rows()).toEqual(moved)
})

test('keyboard only', async ({ page }) => {
  await page.keyboard.press('n')
  await page.keyboard.type('first')
  await page.keyboard.press('Enter')
  await page.keyboard.type('second')
  await page.keyboard.press('Enter')
  await expect(today(page).locator('[data-key]')).toHaveCount(2)
  await page.keyboard.press('Escape')
  await page.keyboard.press('j')
  await expect(page.locator('[data-key][data-selected=true]')).toHaveCount(1)
  await page.keyboard.press('Shift+L')
  await expect(page.locator(`section[aria-label="2026-12-13"] [data-key]`)).toHaveCount(1)
  await page.keyboard.press('Control+z')
  await expect(page.locator(`section[aria-label="2026-12-13"] [data-key]`)).toHaveCount(0)
  await page.keyboard.press('x')
  await expect(today(page).getByRole('checkbox', { name: /not done/i })).toHaveCount(1)
})

test('N adds below the selected task, one after another', async ({ page }) => {
  const add = today(page).getByLabel('Add a task')
  for (const t of ['alpha', 'omega']) {
    await add.fill(t)
    await add.press('Enter')
  }
  await today(page).locator('[data-key]', { hasText: 'alpha' }).click()
  await page.keyboard.press('n')
  await expect(page.locator('#add-below')).toBeFocused()
  // Typed without waiting: nothing is lost while the field moves down.
  await page.keyboard.type('one')
  await page.keyboard.press('Enter')
  await page.keyboard.type('two')
  await page.keyboard.press('Enter')
  await page.keyboard.type('three')
  await page.keyboard.press('Enter')
  await expect.poll(() => texts(page)).toEqual(['alpha', 'one', 'two', 'three', 'omega'])
  await expect(page.locator('#add-below')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('#add-below')).toHaveCount(0)
  await expect(page.locator('[data-key][data-selected=true]')).toHaveText('three')

  // Left empty, it goes away.
  await page.getByRole('toolbar').getByRole('button', { name: 'Add below' }).click()
  await expect(page.locator('#add-below')).toBeFocused()
  await add.click()
  await expect(page.locator('#add-below')).toHaveCount(0)
})

test('after an update a message says so once, and the page shows what is new', async ({ page }) => {
  const add = today(page).getByLabel('Add a task')
  await add.fill('alpha')
  await add.press('Enter')
  await expect(today(page).locator('[data-key]')).toHaveCount(1)
  // The first visit has nothing to catch up on.
  await page.waitForTimeout(2000)
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        const open = indexedDB.open('magpie')
        open.onsuccess = () => {
          const tx = open.result.transaction('settings', 'readwrite')
          tx.objectStore('settings').clear()
          tx.oncomplete = () => (open.result.close(), done())
        }
      }),
  )
  await page.reload()
  await page.getByRole('button', { name: 'Show me' }).click()
  await expect(page.getByRole('heading', { name: 'What’s new' })).toBeVisible()
  await page.goBack()
  await expect(today(page)).toBeVisible()
  await page.reload()
  await expect(today(page).locator('[data-key]')).toHaveCount(1)
  await page.waitForTimeout(2000)
  await expect(page.getByRole('button', { name: 'Show me' })).toHaveCount(0)
})

test('drag to a slot in another day', async ({ page }) => {
  const add = async (day: string, text: string) => {
    const field = page.locator(`section[aria-label="${day}"]`).getByLabel('Add a task')
    await field.fill(text)
    await field.press('Enter')
    await expect(page.locator('[data-key]', { hasText: text })).toBeVisible()
  }
  await add(TODAY, 'alpha')
  await add('2026-12-13', 'beta')
  await add('2026-12-13', 'gamma')

  const from = await page.locator('[data-key]', { hasText: 'alpha' }).boundingBox()
  const to = await page.locator('[data-key]', { hasText: 'gamma' }).boundingBox()
  await page.mouse.move(from!.x + 40, from!.y + 15)
  await page.mouse.down()
  await page.mouse.move(from!.x + 50, from!.y + 18, { steps: 4 })
  await page.mouse.move(to!.x + 40, to!.y + 10, { steps: 10 })
  // A gap opens where it will land.
  await expect.poll(async () => (await page.locator('[data-key]', { hasText: 'gamma' }).boundingBox())!.y).toBeGreaterThan(to!.y + 20)
  await page.mouse.up()

  const tomorrow = page.locator('section[aria-label="2026-12-13"] [data-key] p')
  await expect.poll(() => tomorrow.allTextContents()).toEqual(['beta', 'alpha', 'gamma'])
})

test('changing days keeps half-typed text', async ({ page }) => {
  const field = page.locator('#add-2026-12-13')
  await field.fill('half a thought')
  await page.getByRole('button', { name: 'Next day' }).click()
  await expect(page.locator(`section[aria-label="${TODAY}"]`)).toHaveCount(0)
  await expect(field).toHaveValue('half a thought')
})

test('works offline after the first visit', async ({ page, context }) => {
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  const add = today(page).getByLabel('Add a task')
  await add.fill('written offline')
  await add.press('Enter')
  await expect(today(page).getByText('written offline')).toBeVisible()
  // Reaching the server after reconnecting is tested once sync exists (step 10).
})

test('a typed date is highlighted, and Backspace turns it back into text', async ({ page }) => {
  const add = today(page).getByLabel('Add a task')
  await add.pressSequentially('Call the bank tomorrow')
  await expect(today(page).locator('mark')).toHaveText('tomorrow')
  await expect(today(page).getByRole('status')).toHaveText('Tomorrow')
  await add.press('Enter')
  await expect(page.locator('section[aria-label="2026-12-13"] [data-key]')).toHaveText('Call the bank')

  await add.pressSequentially('Call the bank tomorrow')
  await add.press('Backspace')
  await expect(add).toHaveValue('Call the bank tomorrow')
  await expect(today(page).locator('mark')).toHaveCount(0)
  // The next one deletes as usual, and typing it again highlights it again.
  await add.press('Backspace')
  await expect(add).toHaveValue('Call the bank tomorro')
  await add.press('w')
  await expect(today(page).locator('mark')).toHaveCount(1)
  await add.press('Backspace')
  await add.press('Enter')
  await expect.poll(() => texts(page)).toEqual(['Call the bank tomorrow'])

  // Editing the saved text leaves that phrase alone, and reads a new one.
  await page.locator('[data-key]', { hasText: 'Call the bank tomorrow' }).dblclick()
  await page.keyboard.press('End')
  await page.keyboard.type(' every monday')
  await expect(today(page).locator('mark')).toHaveText('every monday')
  await page.keyboard.press('Enter')
  await expect(page.locator('section[aria-label="2026-12-14"] [data-key]')).toHaveText('Call the bank tomorrow')
})

test('a pasted list is split into tasks, or kept as one, and Undo takes it all back', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const add = today(page).getByLabel('Add a task')
  const paste = async (text: string) => {
    await page.evaluate((t) => navigator.clipboard.writeText(t), text)
    await add.focus()
    await page.keyboard.press('ControlOrMeta+v')
  }
  await paste('- Milk\n- Eggs\n\n- Call mum tomorrow')
  await expect(today(page).getByRole('button', { name: '3 tasks' })).toBeVisible()
  await expect(today(page).locator('mark')).toHaveText('tomorrow')
  await add.press('Enter')
  await expect.poll(() => texts(page)).toEqual(['Milk', 'Eggs'])
  await expect(page.locator('section[aria-label="2026-12-13"] [data-key]')).toHaveText('Call mum')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect.poll(() => texts(page)).toEqual([])

  await add.pressSequentially('Pack bags')
  await add.press('Shift+Enter')
  await add.pressSequentially('and the charger')
  await add.press('Control+Enter')
  await expect(add).toBeFocused()
  await expect(today(page).locator('[data-key]')).toHaveCount(1)
  await add.pressSequentially('Lock up')
  await add.press('Shift+Enter')
  await add.pressSequentially('and leave')
  await today(page).getByRole('button', { name: 'One task' }).click()
  await expect(add).toBeFocused()
  await expect(today(page).locator('[data-key]')).toHaveCount(2)

  // Too long for one name: only splitting is left.
  await paste(`${'a'.repeat(300)}\n${'b'.repeat(300)}`)
  await expect(today(page).getByRole('button', { name: 'One task' })).toBeDisabled()
})

test('search opens the match, done or not, and Ctrl+Enter still adds', async ({ page }) => {
  const add = today(page).getByLabel('Add a task')
  await add.fill('Pay rent on 28 dec')
  await add.press('Enter')
  await add.fill('Rent a car')
  await add.press('Enter')
  await today(page).getByRole('checkbox').click()
  await add.press('Escape')

  await page.keyboard.press('Control+k')
  await page.keyboard.type('rent')
  await expect(page.getByRole('option')).toHaveText([/Add “rent” to today/, /Rent a car/, /Pay rent/])
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('section[aria-label="2026-12-28"] [data-key]')).toHaveText('Pay rent')

  await page.keyboard.press('Control+k')
  await page.keyboard.type('rent')
  await page.keyboard.press('Control+Enter')
  await page.keyboard.press('Escape')
  await page.keyboard.press('t')
  await expect.poll(() => texts(page)).toEqual(['rent', 'Rent a car'])
})

test('jump to a date, and move a task to any date', async ({ page }) => {
  const add = today(page).getByLabel('Add a task')
  await add.fill('Renew passport')
  await add.press('Enter')
  await add.press('Escape')
  await page.locator('[data-key]').click()
  await page.keyboard.press('m')
  await page.getByRole('option', { name: 'Pick a date' }).click()
  await page.getByRole('button', { name: 'Next month' }).click()
  await page.getByRole('button', { name: 'Wed 20 Jan 2027' }).click()
  await expect(page.getByText('Moved to Wed 20 Jan 2027')).toBeVisible()

  await page.keyboard.press('Escape')
  await page.keyboard.press('g')
  await page.keyboard.press('c')
  await page.getByRole('button', { name: 'Next month' }).click()
  await page.getByRole('button', { name: 'Wed 20 Jan 2027' }).click()
  await expect(page.locator('section[aria-label="2027-01-20"] [data-key]')).toHaveText('Renew passport')
})

test('a downloaded backup brings everything back after a reset', async ({ page }) => {
  const add = today(page).getByLabel('Add a task')
  await add.fill('Keep me')
  await add.press('Enter')
  await expect(today(page).locator('[data-key]')).toHaveCount(1)
  await page.goto('/settings')
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download everything' }).click()
  const file = await (await downloading).path()
  await page.getByRole('button', { name: 'Reset all data' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Reset all data' }).click()
  await expect(page.getByText('All cleared')).toBeVisible()

  await page.getByLabel('Backup file').setInputFiles(file)
  await expect(page.getByRole('dialog')).toContainText('1 task and 1 list')
  await page.getByRole('dialog').getByRole('button', { name: 'Restore' }).click()
  await expect(page.getByText('1 task brought back')).toBeVisible()
  await page.goto('/')
  await expect.poll(() => texts(page)).toEqual(['Keep me'])
})

test('a typed time shows on the task, and can be changed in details', async ({ page }) => {
  const add = today(page).getByLabel('Add a task')
  await add.pressSequentially('Call the bank tomorrow at 5 pm')
  await expect(today(page).locator('mark')).toHaveText(['tomorrow', 'at 5 pm'])
  await expect(today(page).getByRole('status')).toHaveText('Tomorrow, 5pm')
  await add.press('Enter')
  const task = page.locator('section[aria-label="2026-12-13"] [data-key]')
  await expect(task).toHaveText('Call the bank5pm')
  // Tomorrow is on screen, so nothing needs to say where it went.
  await expect(page.getByText('Added to Tomorrow')).toHaveCount(0)

  await task.click()
  await page.keyboard.press('d')
  await page.getByRole('button', { name: /Remind me/ }).click()
  const remind = page.getByRole('button', { name: /Remind me/ })
  await page.getByRole('button', { name: 'Exact time' }).click()
  await page.getByRole('spinbutton', { name: 'Hour' }).press('ArrowDown')
  const minute = page.getByRole('spinbutton', { name: 'Minute' })
  await minute.press('PageUp')
  await expect(minute).toHaveText(/55/)
  // Turning the wheel saves nothing until the button is pressed, and does not move to another task.
  await expect(remind).toContainText('5pm')
  await page.getByRole('button', { name: 'Set 6:55pm' }).click()
  await expect(remind).toContainText('6:55pm')
  await page.getByRole('button', { name: 'Remove the time' }).click()
  await page.getByRole('button', { name: 'Close details' }).click()
  await expect(task).toHaveText('Call the bank')
})

test('a weekly goal stays on today until its turns are done, and can be changed in details', async ({ page }) => {
  const add = today(page).getByLabel('Add a task')
  await add.fill('System design twice a week')
  await add.press('Enter')
  await add.press('Escape')
  const row = today(page).locator('[data-key]')
  await expect(row).toHaveText(/System design.*1 of 2/)
  await row.getByRole('checkbox').click()
  await expect(row).toHaveCount(2)
  await expect(row.first()).toHaveText(/2 of 2/)
  await row.first().getByRole('checkbox').click()
  await expect(today(page).getByRole('checkbox', { checked: true })).toHaveCount(2)
  await expect(row).toHaveCount(2)
  await expect(page.locator('section[aria-label="2026-12-13"] [data-key]')).toHaveCount(0)
  const monday = page.locator('section[aria-label="2026-12-14"] [data-key]')
  await expect(monday).toHaveText(/1 of 2/)

  await monday.click()
  await page.keyboard.press('d')
  await page.getByRole('button', { name: /Repeat/ }).click()
  await page.getByRole('button', { name: 'More times' }).click()
  await expect(page.getByText('3 times a week, any day')).toBeVisible()
  await page.getByRole('button', { name: 'Close details' }).click()
  await expect(monday).toHaveText(/1 of 3/)
})

test('a daily one left undone is still on its day after midnight, and not on today twice', async ({ page }) => {
  const day = (d: string) => page.locator(`section[aria-label="${d}"] [data-key]`)
  await today(page).getByLabel('Add a task').fill('Log spending every day')
  await today(page).getByLabel('Add a task').press('Enter')
  await expect(day('2026-12-14')).toHaveText('Log spending')

  // Nobody opened Magpie on the 13th; it is now past midnight.
  await page.clock.setFixedTime(new Date('2026-12-14T01:30:00'))
  await page.reload()
  await expect(day('2026-12-14')).toHaveText('Log spending')
  await page.getByRole('button', { name: 'Previous day' }).click()
  await expect(day('2026-12-13')).toHaveText('Log spending')
  await day('2026-12-13').getByRole('checkbox').click()
  await page.reload()
  await expect(day('2026-12-14').getByRole('checkbox')).not.toBeChecked()
})

test('a step on a repeat stays on its day until it is given to later ones', async ({ page }) => {
  const add = today(page).getByLabel('Add a task')
  await add.fill('Gym every day')
  await add.press('Enter')
  await add.press('Escape')
  const open = async (day: string) => {
    await page.locator(`section[aria-label="${day}"] [data-key]`).click()
    await page.keyboard.press('d')
  }
  const steps = page.getByRole('textbox', { name: 'Step', exact: true })
  const question = page.getByRole('group', { name: 'Saved here. Later ones too?' })
  const addStep = async (text: string) => {
    await page.getByLabel('Add a step').fill(text)
    await page.getByLabel('Add a step').press('Enter')
  }
  await open('2026-12-13')
  await addStep('20 more pushups')
  await question.getByRole('button', { name: 'Just this one' }).click()
  await expect(question).toHaveCount(0)
  await addStep('Stretch')
  await question.getByRole('button', { name: 'This and later ones' }).click()
  await expect(steps).toHaveCount(2)
  await page.getByRole('button', { name: 'Close details' }).click()

  await open('2026-12-14')
  await expect(steps).toHaveCount(1)
  await expect(steps).toHaveValue('Stretch')
  // Ticking a step of a day nobody has opened asks nothing, and sticks.
  await page.getByRole('checkbox', { name: 'Mark step as done' }).click()
  await expect(page.getByRole('checkbox', { name: 'Mark step as not done' })).toHaveCount(1)
  await expect(question).toHaveCount(0)
  await page.getByRole('button', { name: 'Close details' }).click()
  await expect(today(page).locator('[data-key]')).toHaveText('Gym')
})

test('a push shows a notification, and opening Magpie from it goes to its day', async ({ page, context, baseURL }) => {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  // This browser does not keep notifications, so note what it is asked to show.
  const worker = context.serviceWorkers()[0]
  await worker.evaluate(() => {
    const scope = self as unknown as { shown: unknown[]; registration: { showNotification: unknown } }
    scope.shown = []
    scope.registration.showNotification = async (title: string, { body, actions }: { body: string; actions: { title: string }[] }) =>
      scope.shown.push([title, body, ...actions.map((a) => a.title)])
  })
  const devtools = await context.newCDPSession(page)
  const registered = new Promise<string>((resolve) =>
    devtools.on(
      'ServiceWorker.workerRegistrationUpdated',
      ({ registrations }) => registrations[0] && resolve(registrations[0].registrationId),
    ),
  )
  await devtools.send('ServiceWorker.enable')
  const task = { id: 'bank', series_id: null, occurrence_on: null }
  await devtools.send('ServiceWorker.deliverPushMessage', {
    origin: baseURL!,
    registrationId: await registered,
    data: JSON.stringify({ title: 'Call the bank', body: 'It’s 5pm, whenever you’re ready.', tag: 'task:bank', day: '2026-12-13', task }),
  })
  await expect
    .poll(() => worker.evaluate(() => (self as unknown as { shown: unknown[] }).shown))
    .toEqual([['Call the bank', 'It’s 5pm, whenever you’re ready.', 'Done', 'In an hour']])

  await page.goto('/?day=2026-12-13')
  await expect(page.locator('section[aria-label="2026-12-13"]')).toBeVisible()
  await expect(today(page)).toHaveCount(0)
  await expect(page).toHaveURL('/')
})

test('"at 5" asks which half of the day', async ({ page }) => {
  const add = today(page).getByLabel('Add a task')
  await add.pressSequentially('Dentist tomorrow at 5')
  await today(page).getByRole('button', { name: '5pm' }).click()
  await expect(add).toHaveValue('Dentist tomorrow at 5pm')
  await expect(add).toBeFocused()
  await expect(today(page).getByRole('status')).toHaveText('Tomorrow, 5pm')
  await add.press('Enter')
  await expect(page.locator('section[aria-label="2026-12-13"] [data-key]')).toHaveText('Dentist5pm')
})

test('a Someday list moves to another tab with its tasks, and Undo brings it back', async ({ page }) => {
  const list = page.locator('section[aria-label="Brain dump"]')
  await list.getByLabel('Add a task').fill('Hollow Knight')
  await list.getByLabel('Add a task').press('Enter')
  await page.getByRole('button', { name: 'New tab' }).click()
  await page.getByLabel('Tab name').fill('Entertainment')
  await page.getByLabel('Tab name').press('Enter')
  await page.getByRole('tab', { name: 'My lists' }).click()

  await list.getByRole('button', { name: 'Brain dump menu' }).click()
  await expect(page.getByRole('menuitem')).toHaveText(['Rename', 'Move to Entertainment', 'Delete list'])
  await page.getByRole('menuitem', { name: 'Move to Entertainment' }).click()
  await expect(list).toHaveCount(0)
  await page.getByRole('tab', { name: 'Entertainment' }).click()
  await expect(list.locator('[data-key]')).toHaveText('Hollow Knight')

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(list).toHaveCount(0)
  await page.getByRole('tab', { name: 'My lists' }).click()
  await expect(list.locator('[data-key]')).toHaveText('Hollow Knight')
})

test('lists and tabs are arranged by dragging, and a list can be dropped on a tab', async ({ page }) => {
  const someday = page.locator('section[aria-label="Someday"]')
  const list = (name: string) => someday.locator('h3', { hasText: name })
  const tab = (name: string) => someday.getByRole('tab', { name })
  const drag = async (from: import('@playwright/test').Locator, to: import('@playwright/test').Locator) => {
    const [a, b] = [(await from.boundingBox())!, (await to.boundingBox())!]
    await page.mouse.move(a.x + 20, a.y + a.height / 2)
    // A press goes to what is drawn, which can be a frame behind the page.
    await expect.poll(() => from.evaluate((el) => el.matches(':hover'))).toBe(true)
    await page.mouse.down()
    // Past the middle of the other one.
    await page.mouse.move(b.x + b.width * 0.7, b.y + b.height / 2, { steps: 12 })
    await page.waitForTimeout(250)
    await page.mouse.up()
  }
  for (const name of ['Read', 'Listen']) {
    await someday.getByRole('button', { name: 'New list', exact: true }).click()
    await page.getByLabel('List name').fill(name)
    await page.getByLabel('List name').press('Enter')
    await expect(list(name)).toBeVisible()
  }
  await drag(list('Brain dump'), list('Read'))
  await expect(someday.locator('h3')).toHaveText(['Read', 'Brain dump', 'Listen'])

  for (const name of ['Entertainment', 'Work']) {
    await page.getByRole('button', { name: 'New tab' }).click()
    await page.getByLabel('Tab name').fill(name)
    await page.getByLabel('Tab name').press('Enter')
  }
  await drag(tab('Work'), tab('My lists'))
  await expect(someday.getByRole('tab')).toHaveText(['Work', 'My lists', 'Entertainment'])

  await tab('My lists').click()
  await drag(list('Read'), tab('Entertainment'))
  await expect(page.getByText('Moved “Read” to Entertainment')).toBeVisible()
  await expect(someday.locator('h3')).toHaveText(['Brain dump', 'Listen'])

  // With more tabs to pick from, they open beside the menu; the keyboard gets there too.
  await list('Listen').hover()
  await someday.getByRole('button', { name: 'Listen menu' }).click()
  await expect(page.getByRole('menuitem')).toHaveText(['Rename', 'Move to', 'Delete list'])
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('menu', { name: 'Move to' }).getByRole('menuitem')).toHaveText(['Work', 'Entertainment'])
  await page.keyboard.press('Enter')
  await expect(page.getByText('Moved “Listen” to Work')).toBeVisible()
  await expect(someday.locator('h3')).toHaveText(['Brain dump'])
})
