import type { Page } from '@playwright/test'
import { expect, test, TODAY } from './fixtures'

/** One finger, moved in small steps. `hold` rests before moving (a long press), `rest` before letting go (not a flick). */
const finger = async (page: Page) => {
  const session = await page.context().newCDPSession(page)
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: { x: number; y: number }) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] })
  return async (from: { x: number; y: number }, to: { x: number; y: number }, { hold = 0, rest = 0 } = {}) => {
    await touch('touchStart', from)
    await page.waitForTimeout(hold)
    for (let i = 1; i <= 12; i++) {
      await touch('touchMove', { x: from.x + ((to.x - from.x) * i) / 12, y: from.y + ((to.y - from.y) * i) / 12 })
      await page.waitForTimeout(16)
    }
    await page.waitForTimeout(rest)
    await touch('touchEnd')
  }
}

const add = async (page: Page, ...tasks: string[]) => {
  await page.getByRole('button', { name: 'New task' }).tap()
  for (const task of tasks) {
    await page.keyboard.type(task)
    await page.getByRole('button', { name: 'Add', exact: true }).tap()
  }
  await page.getByRole('dialog', { name: 'New task' }).getByRole('button', { name: 'Close' }).tap()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

/** The middle of a task's row. */
const middle = async (page: Page, task: string) => {
  const box = (await page.locator('[data-key]', { hasText: task }).boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

test('dock, + composer and Someday index', async ({ page }) => {
  await page.getByRole('button', { name: 'New task' }).tap()
  await page.keyboard.type('Buy oat milk')
  await page.getByRole('button', { name: 'Add', exact: true }).tap()
  await page.keyboard.type('Water the plants')
  await page.getByRole('button', { name: 'Add', exact: true }).tap()
  await page.getByRole('dialog', { name: 'New task' }).getByRole('button', { name: 'Close' }).tap()
  await expect(page.locator(`section[aria-label="${TODAY}"] [data-key]`)).toHaveCount(2)

  await page.locator('[data-key]', { hasText: 'Buy oat milk' }).tap()
  await page.getByRole('toolbar').getByText('Done').tap()
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()

  await page.getByRole('link', { name: 'Someday' }).tap()
  await page.getByText('Brain dump').tap()
  await page.getByRole('button', { name: 'New task' }).tap()
  await page.keyboard.type('Learn dosa')
  await page.getByRole('button', { name: 'Add', exact: true }).tap()
  await page.goBack()
  await expect(page.locator('section[aria-label="Brain dump"]').getByText('Learn dosa')).toBeVisible()
})

test('typed dates, and moving a task to a date or a Someday list', async ({ page }) => {
  const composer = page.getByRole('dialog', { name: 'New task' })
  await page.getByRole('button', { name: 'New task' }).tap()
  await page.keyboard.type('Call the bank tomorrow')
  await expect(composer.locator('mark')).toHaveText('tomorrow')
  await expect(composer.getByRole('button', { name: /Adding to Tomorrow/ })).toBeVisible()
  await page.getByRole('button', { name: 'Add', exact: true }).tap()
  await expect(page.getByText('Added to Tomorrow')).toBeVisible()
  await page.getByRole('button', { name: 'Show' }).tap()
  const task = page.locator('section[aria-label="2026-12-13"] [data-key]')
  await expect(task).toHaveText('Call the bank')

  await task.tap()
  await page.getByRole('toolbar').getByText('Move').tap()
  const sheet = page.getByRole('dialog', { name: 'Move to' })
  await sheet.getByRole('button', { name: 'Mon 21 Dec' }).tap()
  await expect(page.getByText('Moved to Mon 21 Dec')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).tap()

  await task.tap()
  await page.getByRole('toolbar').getByText('Move').tap()
  await sheet.getByRole('button', { name: 'Brain dump' }).tap()
  await expect(page.getByText('Moved to Brain dump')).toBeVisible()
  await page.getByRole('link', { name: 'Someday' }).tap()
  await page.getByText('Brain dump', { exact: true }).tap()
  await expect(page.locator('section[aria-label="Brain dump"]').getByText('Call the bank')).toBeVisible()
})

test('a second tap opens details, and the sheet drags down to close', async ({ page }) => {
  await page.getByRole('button', { name: 'New task' }).tap()
  await page.keyboard.type('Water the plants')
  await page.getByRole('button', { name: 'Add', exact: true }).tap()
  await page.getByRole('dialog', { name: 'New task' }).getByRole('button', { name: 'Close' }).tap()

  const task = page.locator('[data-key]', { hasText: 'Water the plants' })
  await task.getByText('Water the plants').tap()
  await expect(page.getByRole('toolbar')).toBeVisible()
  await task.getByText('Water the plants').tap()
  const sheet = page.getByRole('dialog', { name: 'Task details' })
  await expect(sheet).toBeVisible()
  await expect(page.getByLabel('Exact time')).toHaveCount(0)

  const swipe = await finger(page)
  // Rest before letting go, so only the distance counts.
  const drag = (by: number) => swipe({ x: 200, y: 300 }, { x: 200, y: 300 + by }, { rest: 120 })
  // A name being typed is kept when the sheet is dragged away.
  await page.getByLabel('Task name').fill('Water the ferns')
  await drag(60)
  await page.waitForTimeout(300)
  await expect(sheet).toBeVisible()
  await drag(260)
  await expect(sheet).toHaveCount(0)
  await expect(page.locator('[data-key]')).toHaveText('Water the ferns')

  // The phone keeps its own clock.
  await page.getByText('Water the ferns').tap()
  await page.getByRole('button', { name: /Remind me/ }).tap()
  await expect(page.getByLabel('Exact time')).toHaveAttribute('type', 'time')
})

test('something shared from another app lands in its own Someday list, also offline', async ({ page, context }) => {
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true)
  // What Android does with the manifest's share_target: a form sent to its address.
  const share = (fields: Record<string, string>) =>
    page.evaluate((values) => {
      const form = Object.assign(document.createElement('form'), { method: 'POST', action: '/share', enctype: 'multipart/form-data' })
      for (const [name, value] of Object.entries(values)) form.append(Object.assign(document.createElement('input'), { name, value }))
      document.body.append(form)
      form.submit()
    }, fields)
  await share({ title: 'How to make dosa', text: 'https://example.com/dosa?a=1&b=2' })
  await expect(page.getByText('Saved to Shared from other apps')).toBeVisible()
  await expect(page).toHaveURL('/someday')
  await context.setOffline(true)
  await share({ text: 'Try the café on 5th' })
  await expect(page.getByText('Saved to Shared from other apps')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: /Shared from other apps/ }).tap()
  await expect(page.locator('section[aria-label="Shared from other apps"] [data-key] p')).toHaveText([
    'How to make dosa',
    'Try the café on 5th',
  ])
})

test('held tasks move: up and down the day, or onto another day of the week', async ({ page }) => {
  await add(page, 'One', 'Two', 'Three')
  const swipe = await finger(page)
  const texts = page.locator('[data-key] p')

  await swipe(await middle(page, 'One'), await middle(page, 'Three'), { hold: 400 })
  await expect(texts).toHaveText(['Two', 'Three', 'One'])

  const monday = (await page.getByRole('button', { name: 'Mon 14 Dec' }).boundingBox())!
  await swipe(await middle(page, 'Two'), { x: monday.x + monday.width / 2, y: monday.y + monday.height / 2 }, { hold: 400, rest: 100 })
  await expect(page.getByText('Moved to Mon 14 Dec')).toBeVisible()
  await expect(texts).toHaveText(['Three', 'One'])
  await page.getByRole('button', { name: 'Undo' }).tap()
  await expect(texts).toHaveText(['Two', 'Three', 'One'])
})

test('swiping sideways turns the day, and a short one does not', async ({ page }) => {
  await expect(page.getByText('A quiet day')).toBeVisible()
  const swipe = await finger(page)
  await swipe({ x: 300, y: 500 }, { x: 240, y: 500 }, { rest: 120 })
  await page.waitForTimeout(300)
  await expect(page.locator(`section[aria-label="${TODAY}"]`)).toBeVisible()
  await swipe({ x: 340, y: 500 }, { x: 120, y: 500 })
  await swipe({ x: 340, y: 500 }, { x: 120, y: 500 })
  await expect(page.locator('section[aria-label="2026-12-14"]')).toBeVisible()
  await expect(page.locator('section[data-place]')).toHaveCount(1)
})

test('swiping a task moves the task, never the day', async ({ page }) => {
  await add(page, 'One', 'Two', 'Three')
  const swipe = await finger(page)
  const row = (task: string) => page.locator('[data-swipe-row]', { hasText: task })
  const left = async (task: string, by: number) => {
    const { y } = await middle(page, task)
    await swipe({ x: 380, y }, { x: 380 - by, y }, { rest: 120 })
  }

  // A short swipe shows what can be done, one task at a time. A tap elsewhere puts it back.
  await left('One', 130)
  await expect(row('One').getByRole('button', { name: 'Move' })).toBeVisible()
  await left('Two', 130)
  await expect(row('Two').getByRole('button', { name: 'Delete' })).toBeVisible()
  await expect(row('One').getByRole('button', { name: 'Move' })).toBeHidden()
  await row('Two').getByRole('button', { name: 'Move' }).tap()
  await page.getByRole('dialog', { name: 'Move to' }).getByRole('button', { name: 'Brain dump' }).tap()
  await expect(page.getByText('Moved to Brain dump')).toBeVisible()
  await expect(page.locator('[data-key] p')).toHaveText(['One', 'Three'])

  // All the way deletes, and Undo brings it back.
  await left('One', 340)
  await expect(page.getByText('Task deleted')).toBeVisible()
  await expect(page.locator('[data-key] p')).toHaveText(['Three'])
  await page.getByRole('button', { name: 'Undo' }).tap()
  await expect(page.locator('[data-key] p')).toHaveText(['One', 'Three'])
  await expect(page.locator(`section[aria-label="${TODAY}"]`)).toBeVisible()

  // Below the tasks the same swipe turns the day.
  await swipe({ x: 380, y: 620 }, { x: 120, y: 620 })
  await expect(page.locator('section[aria-label="2026-12-13"]')).toBeVisible()
  await expect(page.locator('section[data-place]')).toHaveCount(1)
})

test('a chip is picked, and can be none again', async ({ page }) => {
  await add(page, 'Water the plants')
  const task = page.locator('[data-key]', { hasText: 'Water the plants' })
  await task.tap()
  await page.getByRole('toolbar').getByText('Details').tap()
  await page.getByRole('button', { name: /Remind me/ }).tap()
  const times = page.getByRole('radiogroup', { name: 'Usual times' })
  await expect(times.getByRole('radio', { checked: true })).toHaveCount(0)
  await times.getByRole('radio', { name: '5pm' }).tap()
  await expect(times.getByRole('radio', { name: '5pm' })).toBeChecked()
  await expect(page.getByRole('button', { name: /Remind me/ })).toContainText('5pm')
  await page.getByRole('button', { name: 'Remove the time' }).tap()
  await expect(times.getByRole('radio', { checked: true })).toHaveCount(0)

  await page.getByRole('button', { name: /Highlight/ }).tap()
  await page.getByRole('radio', { name: 'Teal' }).tap()
  await expect(page.getByRole('radio', { name: 'Teal' })).toBeChecked()
  await page.getByRole('button', { name: 'Close details' }).tap()
  await expect(task).toHaveClass(/bg-tertiary-container/)
})

test('back closes one thing at a time, and Days is the start', async ({ page }) => {
  await add(page, 'Water the plants')
  const task = page.locator('[data-key]', { hasText: 'Water the plants' })
  await task.tap()
  await page.getByRole('toolbar').getByText('Details').tap()
  await page.getByRole('dialog', { name: 'Task details' }).getByRole('button', { name: /Today/ }).tap()
  await expect(page.getByRole('dialog', { name: 'Move to' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('dialog', { name: 'Move to' })).toHaveCount(0)
  await expect(page.getByRole('dialog', { name: 'Task details' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('toolbar')).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()

  // To Someday and back by the dock leaves nothing behind to walk through.
  await page.getByRole('link', { name: 'Someday' }).tap()
  await page.getByRole('button', { name: /Brain dump/ }).tap()
  await page.getByRole('link', { name: 'Days' }).tap()
  await expect(task).toBeVisible()
  const nav = () =>
    page.evaluate(() => (window as unknown as { navigation: { currentEntry: { index: number } } }).navigation.currentEntry.index)
  await expect.poll(nav).toBe(0)
})

test('search finds a task on another day and goes there', async ({ page }) => {
  await add(page, 'Call the bank tomorrow', 'Buy oat milk')
  await page.getByRole('link', { name: 'Someday' }).tap()
  await page.getByRole('button', { name: 'Search' }).tap()
  await page.keyboard.type('bank')
  await page
    .getByRole('dialog', { name: 'Search' })
    .getByRole('button', { name: /Call the bank/ })
    .tap()
  await expect(page.locator('section[aria-label="2026-12-13"]').getByText('Call the bank')).toBeVisible()
  await expect(page.getByRole('toolbar')).toBeVisible()
})

test('a swipe anywhere along the dock changes page, without reaching for the item', async ({ page }) => {
  const swipe = await finger(page)
  const lit = page.getByRole('navigation', { name: 'Main' }).locator('[aria-current=page]')
  const plus = (await page.getByRole('button', { name: 'New task' }).boundingBox())!
  const thumb = { x: plus.x + plus.width / 2, y: plus.y + plus.height / 2 }
  const by = (dx: number) => ({ x: thumb.x + dx, y: thumb.y })

  await swipe({ ...thumb, x: thumb.x - 80 }, thumb)
  await expect(page).toHaveURL(/check-in/)
  await swipe(thumb, by(-40))
  await expect(page).toHaveURL(/someday/)
  await expect(lit).toHaveText('Someday')
  // The highlight comes to rest exactly on the item, though both changed width on the way.
  await expect
    .poll(() =>
      lit.evaluate((el) => {
        const thumb = el.parentElement!.firstElementChild as HTMLElement
        const [, right, left] = /inset\(0px calc\(100% - ([\d.]+)px\) 0px ([\d.]+)px/.exec(getComputedStyle(thumb).clipPath)!.map(Number)
        const item = el as HTMLElement
        return Math.max(
          Math.abs(thumb.offsetLeft + left - item.offsetLeft),
          Math.abs(thumb.offsetLeft + right - item.offsetLeft - item.offsetWidth),
        )
      }),
    )
    .toBeLessThan(1.5)
  await swipe(thumb, by(-200))
  await expect(page).toHaveURL(/\/$/)
  await expect(lit).toHaveText('Days')

  // Too short to mean it: nothing changes, and `+` was not tapped. (Below about 15px Chrome still calls it a tap.)
  await swipe(thumb, by(-20))
  await expect(page).toHaveURL(/\/$/)
  await page.getByRole('button', { name: 'New task' }).tap()
  await expect(page.getByRole('dialog', { name: 'New task' })).toBeVisible()
})

test('a list is held and dragged, within its tab and to another', async ({ page }) => {
  // Tabs are made on a bigger screen.
  const phone = page.viewportSize()!
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.getByRole('button', { name: 'New list', exact: true }).tap()
  await page.getByLabel('List name').fill('Read')
  await page.getByLabel('List name').press('Enter')
  await page.getByRole('button', { name: 'New tab' }).tap()
  await page.getByLabel('Tab name').fill('Work')
  await page.getByLabel('Tab name').press('Enter')
  await expect(page.getByRole('tab', { name: 'Work' })).toBeVisible()
  await page.setViewportSize(phone)
  await page.goto('/someday')

  const rows = page.locator('[data-pick]')
  await expect(rows).toHaveText(['Brain dump', 'Read'])
  const move = await finger(page)
  const spot = async (name: string, nth = 0) => {
    const box = (await page.getByRole('button', { name, exact: true }).nth(nth).boundingBox())!
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  await move(await spot('Read'), await spot('Brain dump'), { hold: 400, rest: 250 })
  await expect(rows).toHaveText(['Read', 'Brain dump'])
  await move(await spot('Read'), await spot('New list', 2), { hold: 400, rest: 250 })
  await expect(page.getByText('Moved “Read” to Work')).toBeVisible()
  await expect(rows).toHaveText(['Brain dump', 'Read'])
  await expect(page).toHaveURL(/someday/)

  // The button at the top asks which tab, now that there are two.
  await page.getByRole('button', { name: 'New list', exact: true }).first().tap()
  await page.getByRole('dialog', { name: 'New list in' }).getByText('Work').tap()
  const name = page.getByLabel('List name')
  await expect(name).toBeFocused()
  await name.fill('Films')
  await name.press('Enter')
  await page.goBack()
  await expect(rows).toHaveText(['Brain dump', 'Read', 'Films'])
})

test('Enter is a new line on the phone, and several lines are a task each or one task', async ({ page }) => {
  const composer = page.getByRole('dialog', { name: 'New task' })
  const today = page.locator(`section[aria-label="${TODAY}"] [data-key]`)
  await page.getByRole('button', { name: 'New task' }).tap()
  await page.keyboard.type('Milk')
  await page.keyboard.press('Enter')
  await expect(composer.getByRole('radiogroup')).toHaveCount(0)
  await page.keyboard.type('Eggs')
  await expect(composer.getByRole('radio', { name: '2 tasks' })).toBeChecked()
  await composer.getByRole('button', { name: 'Add 2' }).tap()
  await expect(today).toHaveText(['Milk', 'Eggs'])

  await page.keyboard.type('Pack bags')
  await page.keyboard.press('Enter')
  await page.keyboard.type('and the charger')
  await composer.getByRole('radio', { name: 'One task' }).tap()
  await composer.getByRole('button', { name: 'Add 1' }).tap()
  await expect(today).toHaveCount(3)
  await expect(today.last()).toContainText('Pack bags\nand the charger', { useInnerText: true })
})

test('the + on a selected task adds right below it', async ({ page }) => {
  const composer = page.getByRole('dialog', { name: 'New task' })
  const today = page.locator(`section[aria-label="${TODAY}"] [data-key]`)
  await add(page, 'Laptop', 'Gloves')
  await today.filter({ hasText: 'Laptop' }).tap()
  await page.getByRole('button', { name: 'Add below' }).tap()
  await expect(composer.getByRole('button', { name: /Adding to Below Laptop/ })).toBeVisible()
  for (const task of ['Charger', 'Stand']) {
    await page.keyboard.type(task)
    await composer.getByRole('button', { name: 'Add', exact: true }).tap()
  }
  await expect(today).toHaveText(['Laptop', 'Charger', 'Stand', 'Gloves'])
  await page.goBack()
  await expect(composer).toHaveCount(0)
  // The + in the dock is not below anything any more.
  await add(page, 'Muffler')
  await expect(today).toHaveText(['Laptop', 'Charger', 'Stand', 'Gloves', 'Muffler'])
})

test('a heading folds from its arrow, its name still selects it, and a list folds all at once', async ({ page }) => {
  await page.getByRole('link', { name: 'Someday' }).tap()
  await page.getByText('Brain dump').tap()
  await add(page, '# Gadgets', 'Laptop', 'Charger', '# Clothes', 'Socks')
  const rows = page.locator('[data-key]')
  const row = (text: string) => rows.filter({ hasText: text })
  await expect(rows).toHaveCount(5)
  await row('Laptop').getByRole('checkbox').tap()

  // What is selected may fold away: the toolbar goes with it.
  await row('Charger').tap()
  await expect(page.getByRole('toolbar')).toBeVisible()
  await row('Gadgets').getByRole('button', { name: 'Fold', exact: true }).tap()
  await expect(rows).toHaveCount(3)
  await expect(row('Gadgets')).toContainText('1/2')
  await expect(page.getByRole('toolbar')).toHaveCount(0)

  await row('Gadgets').getByText('Gadgets').tap()
  await expect(page.getByRole('toolbar').getByText('Delete')).toBeVisible()
  await expect(page.getByRole('toolbar').getByText('Done')).toHaveCount(0)
  await row('Gadgets').getByRole('button', { name: 'Unfold', exact: true }).tap()
  await expect(rows).toHaveCount(5)

  const menu = page.getByRole('button', { name: 'Brain dump menu' })
  await menu.tap()
  await page.getByRole('menuitem', { name: 'Fold all' }).tap()
  await expect(rows).toHaveCount(2)
  await menu.tap()
  await page.getByRole('menuitem', { name: 'Unfold all' }).tap()
  await expect(rows).toHaveCount(5)
})
