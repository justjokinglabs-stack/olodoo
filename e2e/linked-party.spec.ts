import { expect, test, type Page } from '@playwright/test'
import { hostRoom, joinRoom, openPhone, phoneWithButton } from './phones'

test('three phones and a TV play a linked jury round to its outcome', async ({ browser }) => {
  const host = await openPhone(browser)
  const ada = await openPhone(browser)
  const bola = await openPhone(browser)
  const phones = [host, ada, bola]
  const names = new Map<Page, string>([
    [host, 'Tobi'],
    [ada, 'Ada'],
    [bola, 'Bola'],
  ])
  let code = ''

  await test.step('one phone hosts and two join through the invite link', async () => {
    code = await hostRoom(host, 'Tobi')
    await joinRoom(ada, code, 'Ada')
    await joinRoom(bola, code, 'Bola')
    for (const phone of phones) await expect(phone.getByText('LINKED DEVICES (3/10)')).toBeVisible()
  })

  await test.step('a refresh keeps the seat', async () => {
    await ada.reload()
    await expect(ada).toHaveURL(new RegExp(`/room/${code}$`))
    await expect(ada.getByText('Ada (YOU)')).toBeVisible()
  })

  const tv = await openPhone(browser)
  await test.step('a TV attaches to the room', async () => {
    await tv.goto(`/tv/${code}`)
    await expect(tv.getByText(/3 devices connected/i)).toBeVisible()
    // Park the TV until the outcome: one less page polling keeps a slow dev machine responsive.
    // It keeps its viewer token in localStorage.
    await tv.goto('about:blank')
  })

  await test.step('the host picks Deck + Jury Pad and starts it', async () => {
    await host.getByRole('button', { name: 'Deck + Jury Pad', exact: true }).click()
    await host.getByRole('button', { name: /^3\s*best$/i }).click()
    await expect(host.getByText('3 STRIKES TO ELIMINATE')).toBeVisible()
    // Guests join ready; their phones follow the host's pick.
    for (const guest of [ada, bola]) {
      await expect(guest.getByText('DECK + JURY PAD', { exact: true })).toBeVisible()
      await expect(guest.getByRole('button', { name: /ready! waiting for host/i })).toBeVisible()
    }
    await host.getByRole('button', { name: /start deck \+ jury pad \(3p\)/i }).click()
  })

  let hotSeat = host
  await test.step('the jury calls OLODO on the hot seat', async () => {
    const banner = (await host.locator('.turn-banner span').textContent()) ?? ''
    const hotName = banner.includes('YOUR HOT SEAT') ? 'Tobi' : banner.replace('JUDGING:', '').trim()
    hotSeat = phones.find((p) => names.get(p)!.toUpperCase() === hotName.toUpperCase())!
    // The round's own timer strikes the hot seat too, so a juror whose phone is still catching up
    // when it runs out changes the path, not the outcome checked in the next step.
    await Promise.all(
      phones
        .filter((p) => p !== hotSeat)
        .map((juror) =>
          juror.getByRole('button', { name: /^olodo!/i }).click({ timeout: 8_000 }).catch(() => undefined),
        ),
    )
  })

  await test.step('the strike lands on every phone and on the TV', async () => {
    await expect(hotSeat.getByText('YOU CHOKED!')).toBeVisible()
    for (const phone of phones.filter((p) => p !== hotSeat)) {
      await expect(phone.getByText('ROOM OLODO ALERT')).toBeVisible()
    }
    for (const phone of phones) await expect(phone.getByText(/2 strikes left/i)).toBeVisible()
    await tv.goto(`/tv/${code}`)
    await expect(tv.getByText(`${names.get(hotSeat)!.toUpperCase()} CHOKED!`)).toBeVisible()
  })

  await test.step('the host takes everyone back to the lobby from the forfeit', async () => {
    const hostNow = await phoneWithButton(phones, /back to lobby/i)
    await hostNow.getByRole('button', { name: /back to lobby/i }).click()
    for (const phone of phones) await expect(phone.getByText('ACTIVE PARTY MODE')).toBeVisible()
  })

  await test.step('the host removes a player, whose phone drops back to the hub', async () => {
    const hostNow = await phoneWithButton(phones, /^remove (tobi|ada|bola)$/i)
    const remove = hostNow.getByRole('button', { name: /^remove (tobi|ada|bola)$/i }).first()
    const removedName = ((await remove.getAttribute('aria-label')) ?? '').replace('Remove ', '')
    const removed = phones.find((p) => names.get(p) === removedName)!
    await remove.click()
    await expect(hostNow.getByText('LINKED DEVICES (2/10)')).toBeVisible()
    await expect(removed.getByRole('button', { name: /join linked room/i })).toBeVisible()
  })
})
