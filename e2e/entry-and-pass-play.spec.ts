import { expect, test } from '@playwright/test'

test('an old /?room= link lands on the join form with the code filled in', async ({ page }) => {
  await page.goto('/?room=K7X9')
  await expect(page).toHaveURL(/\/join\/K7X9/)
  await expect(page.getByLabel(/room code/i)).toHaveValue('K7X9')
})

test('Pass & Play Word Chain runs to a winner on one phone', async ({ page }) => {
  await page.goto('/play')
  await page.getByRole('button', { name: /select word chain/i }).click()
  await page.getByRole('button', { name: 'Remove Kwame' }).click()
  await page.getByRole('button', { name: 'Remove Maya' }).click()
  await page.getByRole('button', { name: /^1\s*brutal$/i }).click()
  await page.getByRole('button', { name: /start word chain/i }).click()

  // Tobi goes first; a failed turn (tapped, or the countdown running out) is one strike, which is the limit.
  await expect(page.getByText(/tobi’s turn/i)).toBeVisible()
  await page.getByRole('button', { name: /olodo! \/ failed/i }).click()
  await expect(page.getByText(/tobi choked/i)).toBeVisible()
  await page.getByRole('button', { name: /forfeit complete/i }).click()

  await expect(page.getByText('GAME COMPLETE')).toBeVisible()
  await expect(page.locator('.winner-name')).toContainText(/sarah/i)
})

test('the Classic Prompt deck explains an empty deck instead of starting it', async ({ page }) => {
  await page.goto('/play')
  const liveCards = Number(((await page.getByText(/\d+ live cards/i).textContent()) ?? '').match(/\d+/)?.[0])
  await page.getByRole('button', { name: /select prompt deck/i }).click()
  const start = page.getByRole('button', { name: /start prompt deck/i })
  if (liveCards === 0) {
    await expect(page.getByRole('status')).toContainText(/no prompt cards are live yet/i)
    await expect(start).toBeDisabled()
  } else {
    await start.click()
    await expect(page.getByText(new RegExp(`#01 / ${liveCards}`))).toBeVisible()
  }
})
