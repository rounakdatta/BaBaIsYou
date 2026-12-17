import { devices, expect, test } from '@playwright/test'

test('loads, pauses, restarts, and switches levels', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/')
  await page.getByRole('link', { name: 'Start', exact: true }).click()
  await page.getByRole('button', { name: 'Where Do I Go?', exact: true }).click()

  const canvas = page.locator('#game-layer canvas')
  await expect(canvas).toBeVisible()
  await expect.poll(async () => Number(await canvas.getAttribute('width'))).toBeGreaterThan(0)

  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Resume', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeHidden()

  await page.keyboard.press('r')
  await expect(page.getByText('Are you sure you want to restart?')).toBeVisible()
  await page.getByRole('button', { name: 'Yes', exact: true }).click()
  await expect(page.getByText('Are you sure you want to restart?')).toBeHidden()

  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Return to menu', exact: true }).click()
  await page.getByRole('button', { name: 'Now What Is This?', exact: true }).click()
  await expect(canvas).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible()

  expect(errors).toEqual([])
})

test.describe('Android', () => {
  test.use({ isMobile: true, hasTouch: true, userAgent: devices['Pixel 7'].userAgent, viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 })

  test('solves a level with a swipe and taps across rotation', async ({ page }) => {
    test.setTimeout(60000)
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('/')
    await page.getByRole('link', { name: 'Start' }).tap()
    await page.getByRole('button', { name: 'Where Do I Go?' }).tap()
    const canvas = page.locator('canvas')
    await expect(canvas).toBeInViewport({ ratio: 0.99 })

    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 180, y: 240 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 100, y: 240 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.setViewportSize({ width: 740, height: 320 })
    await expect(canvas).toBeInViewport({ ratio: 0.99 })
    await expect.poll(async () => (await canvas.boundingBox())?.width).toBeGreaterThan(360)

    // Break the wall rule, assemble the win rule and reach the goal.
    const moves = { L: 'left', R: 'right', U: 'up', D: 'down' }
    for (const step of 'LLUULLLLLUUURRRDRUUUURRRRRDLLDLUULDDD') {
      const direction = moves[step as keyof typeof moves]
      await page.getByRole('button', { name: 'Move ' + direction }).tap()
    }
    await expect(page.getByRole('img', { name: 'Congratulations' })).toBeVisible()
    await page.getByRole('button', { name: 'Return to menu' }).tap()
    await expect(page.getByText('Choose a level')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('pause, restart and browser Back work without a keyboard', async ({ page }) => {
    await page.goto('/#/levels')
    await page.getByRole('button', { name: 'Volcano' }).tap()
    const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap()
    await tap('Pause')
    await tap('Resume')
    await tap('Restart level')
    await tap('No')
    await tap('Restart level')
    await tap('Yes')
    await expect(page.locator('canvas')).toBeInViewport({ ratio: 0.99 })
    await tap('Move right')
    await page.goBack()
    await expect(page.getByText('Choose a level')).toBeVisible()
  })
})
