import { devices, expect, test, type Page } from '@playwright/test'

async function play(page: Page, steps: string) {
  const keys: Record<string, string> = {
    L: 'ArrowLeft', R: 'ArrowRight', U: 'ArrowUp', D: 'ArrowDown', W: 'Space', Z: 'z'
  }
  for (const step of steps) await page.keyboard.press(keys[step], { delay: 30 })
}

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
  await expect(canvas).toBeVisible()

  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Return to menu', exact: true }).click()
  await page.getByRole('button', { name: 'Now What Is This?', exact: true }).click()
  await expect(canvas).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible()

  expect(errors).toEqual([])
})

test('checks for a win when a player becomes the goal', async ({ page }) => {
  // Complete the second rule with WIN. The player never
  // touches the flag, so collision-only checks would miss this win.
  await page.route('**/bonus04.json', async route => {
    const response = await route.fetch()
    const board = await response.json()
    for (const group of board.thingsMap) {
      if (group.name === 'Text_BOX') group.name = 'Text_ROCK'
      else if (group.name === 'Text_ROCK') {
        group.thingSetup = group.thingSetup.filter((piece: { defaultBlockY: number }) => piece.defaultBlockY === 0)
      } else if (group.name === 'Text_WIN') {
        group.thingSetup[0].defaultBlockX = 4
      }
    }
    await route.fulfill({ json: board })
  })
  await page.goto('/#/play/21')
  await expect(page.locator('canvas')).toBeVisible()
  await play(page, 'RRRUULL')
  await expect(page.getByRole('img', { name: 'Congratulations' })).toBeVisible()
})

test('undo restores lost control and reverses transformations', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/#/play/20')
  await expect(page.locator('canvas')).toBeVisible()
  const undo = page.getByRole('button', { name: 'Undo', exact: true })
  await play(page, 'W')
  await expect(undo).toBeDisabled()
  await play(page, 'D')
  await expect(page.getByText('No more You')).toBeVisible()
  await play(page, 'Z')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(undo).toBeDisabled()
  await play(page, 'RRDURDRURRRRRRRR')
  await page.getByRole('button', { name: 'Next level' }).click()
  await expect(page.getByRole('heading', { name: 'Weight Exchange' })).toBeVisible()
  await expect(page.locator('canvas')).toBeVisible()
  await expect(undo).toBeDisabled()
  await play(page, 'RRRUULL')
  await play(page, 'ZZZZZZZ')
  await expect(undo).toBeDisabled()
  await play(page, 'RRRUULLRRUUUDDDD')
  await expect(page.getByRole('img', { name: 'Congratulations' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Next level' })).toHaveCount(0)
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

  test('wait, rewind, recover from sinking, and retain solved levels', async ({ page }) => {
    test.setTimeout(60000)
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const tap = (name: string) => button(name).tap()
    await page.goto('/#/levels')
    await tap('Passing Star')
    await expect(button('Undo')).toBeDisabled()
    await tap('Wait')
    await tap('Undo')
    await expect(button('Undo')).toBeDisabled()
    await play(page, 'RRRUURUU')
    await tap('Wait')
    await tap('Next level')
    await expect(page.getByRole('heading', { name: 'One Way Fare' })).toBeVisible()
    await expect(page.locator('canvas')).toBeVisible()
    await expect(button('Undo')).toBeDisabled()

    // Sink the box, walk into the remaining water and rewind both losses.
    await play(page, 'RUURRRR')
    await tap('Undo last turn')
    await tap('Undo')
    await tap('Undo')
    await tap('Move right')
    await play(page, 'LLLLUURDLDRRRRRRRRR')
    await expect(page.getByRole('img', { name: 'Congratulations' })).toBeVisible()
    await tap('Return to menu')
    await expect(page).toHaveURL(/#\/levels$/)
    await page.reload()
    await expect(button('Passing Star')).toHaveAccessibleDescription('Solved')
    await expect(button('One Way Fare')).toHaveAccessibleDescription('Solved')
    await expect(page.getByText('2 / 21')).toBeVisible()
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
