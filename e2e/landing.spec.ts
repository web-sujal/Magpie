import { expect, test } from '@playwright/test'

test('a task typed on the landing page lands on its day, and the button opens the app', async ({ page }) => {
  await page.goto('/landing-page')
  const field = page.getByLabel('Try it: type a task')
  await field.click()
  await field.fill('Buy stamps tomorrow at 7am')
  await field.press('Enter')
  await expect(page.getByRole('region', { name: 'Tomorrow' })).toContainText('Buy stamps')
  await page.getByRole('link', { name: 'Start planning' }).first().click()
  await expect(page).toHaveURL('/')
})

test('a shared link has a picture, from both addresses', async ({ page, request }) => {
  for (const url of ['/', '/landing-page']) {
    await page.goto(url)
    const picture = await page.locator('meta[property="og:image"]').getAttribute('content')
    const { pathname, search } = new URL(picture!)
    expect((await request.get(pathname + search)).headers()['content-type']).toBe('image/png')
  }
})

test('an untouched planner says how to write a task, until the first one', async ({ page }) => {
  await page.goto('/')
  const hint = page.getByText('Type it how you’d say it')
  await expect(hint).toHaveCount(1)
  const field = page.getByLabel('Add a task').first()
  await field.fill('Call mum tomorrow at 6pm')
  await field.press('Enter')
  await expect(page.getByText('Call mum', { exact: true })).toBeVisible()
  await expect(hint).toHaveCount(0)
})
