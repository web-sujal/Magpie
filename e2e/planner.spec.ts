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

  // Drag gamma above beta.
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

test('keyboard only', async ({ page }) => {
  await page.keyboard.press('n')
  await page.keyboard.type('first')
  await page.keyboard.press('Enter')
  await page.keyboard.type('second')
  await page.keyboard.press('Enter')
  await expect(today(page).locator('[data-key]')).toHaveCount(2)
  await page.keyboard.press('Escape')
  await page.keyboard.press('j')
  await expect(page.locator('[aria-selected=true], [data-selected=true]')).toHaveCount(1)
  await page.keyboard.press('Shift+L')
  await expect(page.locator(`section[aria-label="2026-12-13"] [data-key]`)).toHaveCount(1)
  await page.keyboard.press('Control+z')
  await expect(page.locator(`section[aria-label="2026-12-13"] [data-key]`)).toHaveCount(0)
  await page.keyboard.press('x')
  await expect(today(page).getByRole('checkbox', { name: /not done/i })).toHaveCount(1)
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
