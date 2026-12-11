import { test as base, expect } from '@playwright/test'

/** Every test starts on Saturday 12 Dec 2026 with an empty device database. */
export const TODAY = '2026-12-12'

export const test = base.extend({
  page: async ({ page }, provide) => {
    await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00`))
    await page.goto('/')
    await expect(page.locator(`section[aria-label="${TODAY}"]`)).toBeVisible()
    await provide(page)
  },
})

export { expect }
