import { test, expect } from '@playwright/test'

const DOCS_URL = 'https://github.com/KouzouAkizuki/Frogger-Visual_Computing_2026-II'

test.describe('Menú', () => {
  test('golden @fast: el menú principal coincide con el baseline', async ({ page }) => {
    await page.goto('/frogger/index.html?debug=1')
    await page.waitForFunction(() => window.__game?.state === 'MENU')
    await page.waitForTimeout(500)
    await expect(page).toHaveScreenshot('menu-principal.png', { maxDiffPixelRatio: 0.01 })
  })

  test('DOCUMENTACION abre el repositorio de KouzouAkizuki', async ({ page }) => {
    await page.goto('/frogger/index.html?debug=1')
    await page.waitForFunction(() => window.__game?.state === 'MENU')
    await page.locator('canvas').click()

    await page.evaluate(() => {
      window.__docsUrl = null
      window.open = (url) => {
        window.__docsUrl = url
        return null
      }
    })

    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')

    await expect.poll(() => page.evaluate(() => window.__docsUrl)).toBe(DOCS_URL)
  })
})
