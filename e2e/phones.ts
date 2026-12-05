import { expect, type Browser, type Page } from '@playwright/test'

/** A phone of its own: a fresh browser context, so each player keeps their own seat in localStorage. */
export async function openPhone(browser: Browser): Promise<Page> {
  const context = await browser.newContext()
  return context.newPage()
}

/** Hosts a linked room from the game hub and returns its code. */
export async function hostRoom(page: Page, name: string): Promise<string> {
  await page.goto('/play')
  await page.getByRole('button', { name: /host or join room/i }).click()
  await page.getByLabel(/your nickname/i).fill(name)
  await page.getByRole('button', { name: /create party room/i }).click()
  await page.waitForURL(/\/room\/[A-Z0-9]+$/)
  return new URL(page.url()).pathname.split('/').pop()!
}

/** Joins through the invite link, as a phone that scanned the QR code would. */
export async function joinRoom(page: Page, code: string, name: string): Promise<void> {
  await page.goto(`/join/${code}`)
  await page.getByLabel(/your nickname/i).fill(name)
  await page.getByRole('button', { name: /join linked room/i }).click()
  await page.waitForURL(new RegExp(`/room/${code}$`))
}

/**
 * Waits until one phone shows a button named `name` and returns that phone. For host-only
 * controls: when the server stalls for over 20 s, the host seat can move to another phone (G-021).
 */
export async function phoneWithButton(phones: Page[], name: RegExp): Promise<Page> {
  let found: Page | undefined
  await expect
    .poll(async () => {
      for (const phone of phones) {
        if (await phone.getByRole('button', { name }).first().isVisible()) return (found = phone)
      }
      return undefined
    })
    .toBeDefined()
  return found!
}
