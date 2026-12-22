import { expect, test, TODAY } from './fixtures'

test('dock, + composer and Someday index', async ({ page }) => {
  await page.getByRole('button', { name: 'New task' }).tap()
  await page.keyboard.type('Buy oat milk')
  await page.keyboard.press('Enter')
  await page.keyboard.type('Water the plants')
  await page.keyboard.press('Enter')
  await page.getByRole('dialog', { name: 'New task' }).getByRole('button', { name: 'Close' }).tap()
  await expect(page.locator(`section[aria-label="${TODAY}"] [data-key]`)).toHaveCount(2)

  await page.locator('[data-key]', { hasText: 'Buy oat milk' }).tap()
  await page.getByRole('toolbar').getByText('Done').tap()
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()

  await page.getByRole('link', { name: 'Someday' }).tap()
  await page.getByText('Brain dump').tap()
  await page.getByRole('button', { name: 'New task' }).tap()
  await page.keyboard.type('Learn dosa')
  await page.keyboard.press('Enter')
  await page.goBack()
  await expect(page.locator('section[aria-label="Brain dump"]').getByText('Learn dosa')).toBeVisible()
})

test('typed dates, and moving a task to a date or a Someday list', async ({ page }) => {
  const composer = page.getByRole('dialog', { name: 'New task' })
  await page.getByRole('button', { name: 'New task' }).tap()
  await page.keyboard.type('Call the bank tomorrow')
  await expect(composer.locator('mark')).toHaveText('tomorrow')
  await expect(composer.getByRole('button', { name: /Adding to Tomorrow/ })).toBeVisible()
  await page.keyboard.press('Enter')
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
  await page.keyboard.press('Enter')
  await page.getByRole('dialog', { name: 'New task' }).getByRole('button', { name: 'Close' }).tap()

  const task = page.locator('[data-key]', { hasText: 'Water the plants' })
  await task.getByText('Water the plants').tap()
  await expect(page.getByRole('toolbar')).toBeVisible()
  await task.getByText('Water the plants').tap()
  const sheet = page.getByRole('dialog', { name: 'Task details' })
  await expect(sheet).toBeVisible()
  await expect(page.getByLabel('Exact time')).toHaveCount(0)

  const finger = await page.context().newCDPSession(page)
  const drag = async (by: number) => {
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
      finger.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: 200, y }] })
    await touch('touchStart', 300)
    for (let i = 1; i <= 8; i++) await touch('touchMove', 300 + (by * i) / 8)
    // Rest before letting go, so only the distance counts.
    await page.waitForTimeout(120)
    await touch('touchEnd')
  }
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
