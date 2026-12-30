import { test, expect } from '@playwright/test'

const FILA_CARRETERA = 8

const TECLA_ENTER = 'Enter'
const TECLA_ARRIBA = 'ArrowUp'

test.describe('Partida', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/frogger/index.html?debug=1')
    await page.evaluate(() => localStorage.clear())
    await page.waitForFunction(() => !!window.__game)
    await page.locator('canvas').click()
  })

  test('smoke @fast: el canvas carga y el juego arranca en MENU', async ({ page }) => {
    await expect(page.locator('canvas')).toBeVisible()
    await expect.poll(() => page.evaluate(() => window.__game?.state)).toBe('MENU')
  })

  test('salto de la rana @fast', async ({ page }) => {
    await page.keyboard.press(TECLA_ENTER)
    await expect.poll(() => page.evaluate(() => window.__game?.state)).toBe('PLAYING')

    const antes = await page.evaluate(() => window.__game.frog.position.y)
    await page.keyboard.press(TECLA_ARRIBA)

    const despues = await page.evaluate(() => window.__game.frog.position.y)
    expect(despues).toBeLessThan(antes)
  })

  test('muerte por carro: estado DYING y pérdida de vida', async ({ page }) => {
    await page.keyboard.press(TECLA_ENTER)
    await expect.poll(() => page.evaluate(() => window.__game?.state)).toBe('PLAYING')

    await page.evaluate((fila) => {
      window.__game.frog.position.x = 100
      window.__game.frog.position.y = fila * 16
    }, FILA_CARRETERA)

    await expect
      .poll(() => page.evaluate(() => window.__game?.state), { timeout: 15_000 })
      .toBe('DYING')
    await expect.poll(() => page.evaluate(() => window.__game?.lives), { timeout: 15_000 }).toBe(2)
  })

  test('récord persistente tras recarga', async ({ page }) => {
    await page.keyboard.press(TECLA_ENTER)
    await expect.poll(() => page.evaluate(() => window.__game?.state)).toBe('PLAYING')
    await page.evaluate(() => window.__game.addScore(5000))

    const guardado = await page.evaluate(() => localStorage.getItem('frogger_highscore'))
    expect(Number(guardado)).toBe(5000)

    await page.reload()
    await page.waitForLoadState('domcontentloaded')
    const trasRecarga = await page.evaluate(() => localStorage.getItem('frogger_highscore'))
    expect(Number(trasRecarga)).toBe(5000)
  })
})
