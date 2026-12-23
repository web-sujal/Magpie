import { checkIn, heavy, MONDAY, pile, strong, SUNDAY } from './check-in.data'
import { expect, test } from './fixtures'

test('too much on your plate: sort it out until the panel says so, and undo', async ({ page }) => {
  await checkIn(page, heavy())
  await expect(page.getByRole('heading', { name: 'Too much on your plate.' })).toBeVisible()
  await expect(page.getByText('done, out of 40 picked')).toBeVisible()

  // The card and the chart are about the same tasks.
  await expect(pile(page, /^Today: 1 task$/)).toBeVisible()
  await page.getByRole('button', { name: 'Do it today' }).click()
  await expect(pile(page, /^Today: 2 tasks$/)).toBeVisible()
  await expect(pile(page, /^Monday 14 December: 8 tasks$/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Nothing is stuck.' })).toBeVisible()

  await page.getByRole('status').getByRole('button', { name: 'Undo' }).click()
  await expect(pile(page, /^Today: 1 task$/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Call the bank' })).toBeVisible()

  // Another day, on purpose, settles it too.
  await page.getByRole('button', { name: 'Another day' }).click()
  await page.getByRole('button', { name: /^Tuesday, goes from 0 to 1/ }).click()
  await expect(page.getByRole('heading', { name: 'Nothing is stuck.' })).toBeVisible()

  // Two picked at once.
  await page.getByRole('button', { name: 'Groceries' }).click()
  await page.getByRole('button', { name: 'Laundry' }).click()
  await page.getByRole('group', { name: 'Move 2 tasks to' }).getByRole('button', { name: 'Someday' }).click()
  await expect(page.getByRole('heading', { name: 'That’s better.' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Every coming day fits.' })).toBeVisible()

  // It still says so after coming back.
  await page.reload()
  await expect(page.getByRole('heading', { name: 'That’s better.' })).toBeVisible()
  await page.keyboard.press('g')
  await page.keyboard.press('d')
  await expect(page.locator(`section[aria-label="${MONDAY}"]`).getByText('Groceries')).toHaveCount(0)
})

test('a strong week has nothing to fix, and room for one more', async ({ page }) => {
  await checkIn(page, strong())
  await expect(page.getByRole('heading', { name: 'You really showed up.' })).toBeVisible()
  await page.getByRole('button', { name: 'Add one to Sunday' }).click()
  await expect(page.locator(`#add-${SUNDAY}`)).toBeFocused()
})

test('in the first days it says nothing about you yet', async ({ page }) => {
  await page.getByRole('link', { name: 'Check-in' }).click()
  await expect(page.getByRole('heading', { name: 'Too soon to say.' })).toBeVisible()
  await expect(page.getByText('Day 1 of 7')).toBeVisible()
  await page.getByRole('button', { name: 'Plan today' }).click()
  await expect(page).toHaveURL(/\/$/)
})
