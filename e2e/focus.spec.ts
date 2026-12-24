import { expect, test, TODAY } from './fixtures'

const background = (el: Element) => getComputedStyle(el).backgroundColor

test('one day on the light theme dims and blurs everything but its card', async ({ page }) => {
  const card = page.locator(`section[aria-label="${TODAY}"]`)
  const frame = page.locator('div:has(> main)')
  const titleBar = page.locator('meta[name="theme-color"]').first()
  const bright = await card.evaluate(background)

  await page.keyboard.press('1')
  await expect(frame).toHaveCSS('background-color', 'rgb(205, 174, 162)')
  await expect(titleBar).toHaveAttribute('content', '#cdaea2')
  expect(await card.evaluate(background)).toBe(bright)

  // Out of focus until pointed at.
  const header = page.locator('main header').first()
  const rail = page.getByRole('navigation', { name: 'Main' })
  await card.hover()
  await expect(header).toHaveCSS('filter', 'blur(5px)')
  await header.hover()
  await expect(header).toHaveCSS('filter', 'none')
  await expect(rail).toHaveCSS('filter', 'blur(5px)')

  // Someday sharpens while a task is on its way there.
  const someday = page.getByRole('region', { name: 'Someday' })
  await card.getByLabel('Add a task').fill('alpha')
  await card.getByLabel('Add a task').press('Enter')
  await card.locator('[data-key]').hover()
  await expect(someday).toHaveCSS('filter', 'blur(5px)')
  const row = (await card.locator('[data-key]').boundingBox())!
  await page.mouse.move(row.x + 60, row.y + 15)
  await page.mouse.down()
  await page.mouse.move(row.x + 80, row.y + 60, { steps: 6 })
  await expect(someday).toHaveCSS('filter', 'none')
  await page.mouse.up()

  await page.getByRole('button', { name: 'Dark theme' }).click()
  await expect(frame).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await page.getByRole('button', { name: 'Light theme' }).click()
  await page.keyboard.press('3')
  await expect(frame).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(titleBar).toHaveAttribute('content', '#fbf8f3')
})

test('Settings links to the landing page and GitHub', async ({ page }) => {
  await page.goto('/settings')
  await expect(page.getByRole('link', { name: 'Magpie on GitHub' })).toHaveAttribute('href', 'https://github.com/web-sujal/Magpie')
  await expect(page.getByRole('link', { name: 'Tell me what’s annoying' })).toHaveAttribute('href', /Magpie\/issues\/new\?title=Feedback/)
  await page.getByRole('link', { name: 'What Magpie can do' }).click()
  await expect(page).toHaveURL('/landing-page')
  await expect(page.getByRole('link', { name: 'Star on GitHub' })).toHaveAttribute('href', 'https://github.com/web-sujal/Magpie')
})
