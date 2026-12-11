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
