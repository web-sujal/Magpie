import { expect, test } from '@playwright/test'

test('the landing page is never wider than the phone', async ({ page }) => {
  await page.goto('/landing-page')
  await expect(page.getByRole('region', { name: 'Tomorrow' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - screen.width)).toBe(0)
})
