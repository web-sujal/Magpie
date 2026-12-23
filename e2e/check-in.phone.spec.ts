import { checkIn, heavy, pile, strong } from './check-in.data'
import { expect, test } from './fixtures'

test('picking tasks covers the dock with the choices, and back puts it away', async ({ page }) => {
  await checkIn(page, heavy())
  await page.getByRole('button', { name: 'Weekly plan' }).tap()
  const choices = page.getByRole('group', { name: 'Move “Weekly plan” to' })
  await expect(choices).toBeInViewport({ ratio: 1 })
  const picked = await page.getByRole('button', { name: 'Weekly plan', exact: true }).boundingBox()
  await expect.poll(async () => (await choices.boundingBox())!.y).toBeGreaterThan(picked!.y)

  await page.goBack()
  await expect(choices).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Too much on your plate.' })).toBeAttached()

  await page.getByRole('button', { name: 'Weekly plan' }).tap()
  await choices.getByRole('button', { name: /^Sunday/ }).tap()
  await expect(pile(page, /^Sunday 13 December: 1 task$/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Check-in' })).toBeVisible()
})

test('nothing sticks out sideways on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await checkIn(page, heavy())
  await expect(page.getByRole('heading', { name: 'Too much on your plate.' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  const wide = await page.evaluate(() =>
    [...document.querySelectorAll('section button, section h1, section h2')]
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.textContent),
  )
  expect(wide).toEqual([])
})

test('“Add one to Sunday” opens that day ready to type', async ({ page }) => {
  await checkIn(page, strong())
  await page.getByRole('button', { name: 'Add one to Sunday' }).tap()
  await expect(page.getByRole('dialog', { name: 'New task' })).toBeVisible()
})
