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
