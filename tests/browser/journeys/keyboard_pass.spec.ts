import { test } from '@japa/runner'
import limiter from '@adonisjs/limiter/services/main'
import testUtils from '@adonisjs/core/services/test_utils'
import { OrderStatus } from '#enums/order_status_enum'
import { normalizePhone } from '#helpers/phone'
import User from '#models/user'
import { saveElementScreenshot } from '#tests/helpers/screenshots'
import {
  type axeViolations,
  moveOrder,
  placeOrderFor,
  seedShopWithoutOrders,
  signInAsStaff,
} from './journey_helpers.js'

type Page = Parameters<typeof axeViolations>[0]

type FocusStop = { name: string; hasVisibleFocus: boolean; isAfterPrevious: boolean }

// Presses Tab through the page and describes each stop: what it is, whether a focus indicator
// shows (an outline or Tailwind's ring, which is a box-shadow), and whether it follows the
// previous stop in document order, which is the reading order of these layouts.
async function tabThrough(page: Page, presses: number) {
  const stops: FocusStop[] = []
  await page.evaluate(() => {
    const doc = (globalThis as any).document
    doc.activeElement?.blur()
    ;(globalThis as any).previousFocus = null
  })
  for (let press = 0; press < presses; press++) {
    await page.keyboard.press('Tab')
    const stop = await page.evaluate(() => {
      const scope = globalThis as any
      const element = scope.document.activeElement
      if (!element || element === scope.document.body) return null
      const style = scope.getComputedStyle(element)
      const previous = scope.previousFocus
      scope.previousFocus = element
      return {
        name: `${element.tagName.toLowerCase()} "${(element.getAttribute('aria-label') ?? element.textContent ?? '').trim().slice(0, 40)}"`,
        hasVisibleFocus: style.outlineStyle !== 'none' || style.boxShadow !== 'none',
        // Node.DOCUMENT_POSITION_FOLLOWING is 4.
        isAfterPrevious: !previous || Boolean(previous.compareDocumentPosition(element) & 4),
      }
    })
    if (!stop) break
    stops.push(stop)
  }
  return stops
}

function problemsIn(stops: FocusStop[]) {
  return stops
    .filter((stop) => !stop.hasVisibleFocus || !stop.isAfterPrevious)
    .map(
      (stop) =>
        `${stop.name}: ${stop.hasVisibleFocus ? '' : 'no visible focus '}${stop.isAfterPrevious ? '' : 'out of order'}`
    )
}

// Opens a dialog or sheet from the keyboard, then checks that focus moves in, stays in while
// tabbing, Escape closes it, and focus returns to the control that opened it.
async function checkDialogFocus(page: Page, trigger: ReturnType<Page['getByRole']>) {
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await dialog.waitFor()
  await page.waitForTimeout(300)
  const insideAfterTabs: boolean[] = []
  for (let press = 0; press < 12; press++) {
    insideAfterTabs.push(
      await dialog.evaluate((element: any) =>
        element.contains((globalThis as any).document.activeElement)
      )
    )
    await page.keyboard.press('Tab')
  }
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  const isFocusBack = await trigger.evaluate(
    (element) => element === (globalThis as any).document.activeElement
  )
  return { isFocusTrapped: insideAfterTabs.every(Boolean), isFocusBack }
}

test.group('Accessibility: keyboard pass (NFR-2)', (group) => {
  group.each.setup(async () => {
    await limiter.clear(['memory'])
    await (
      await testUtils.db().truncate()
    )()
    await seedShopWithoutOrders()
    return testUtils.db().truncate()
  })

  test('guest and customer pages: tab order follows the page and focus is always visible', async ({
    visit,
    assert,
  }) => {
    const page = await visit('/')
    await page.waitForLoadState('networkidle')
    assert.deepEqual(problemsIn(await tabThrough(page, 30)), [], 'landing')

    // Tab from the selected tab moves focus into the price list panel (the add-ons toggle).
    for (const width of [360, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      await page.getByRole('tab').first().focus()
      await page.keyboard.press('Tab')
      const panel = page.getByRole('tabpanel')
      const addonToggle = panel.getByRole('button')
      assert.isTrue(
        await addonToggle.evaluate((element: any) => element.matches('[data-focus-visible]'))
      )
      await saveElementScreenshot(page.locator('#harga'), `landing-pricing-focus-${width}.png`)
    }

    await page.goto('/masuk')
    await page.waitForLoadState('networkidle')
    const loginStops = await tabThrough(page, 10)
    assert.deepEqual(problemsIn(loginStops), [], 'sign-in')
    assert.isTrue(
      loginStops.some((stop) => stop.name.startsWith('input')),
      'the form is reachable'
    )

    await page.getByLabel('Nomor WhatsApp').fill('082111223344')
    await page.getByLabel('Kata sandi', { exact: true }).fill('password123')
    await page.getByLabel('Kata sandi', { exact: true }).press('Enter')
    await page.waitForURL('**/beranda')
    await page.waitForLoadState('networkidle')
    assert.deepEqual(problemsIn(await tabThrough(page, 20)), [], 'customer home')
  })

  test('staff: the menu sheet traps focus, Escape closes it and focus returns', async ({
    visit,
    assert,
  }) => {
    const page = await visit('/staf/masuk')
    await page.setViewportSize({ width: 360, height: 800 })
    await signInAsStaff(page, '081312345678')
    await page.waitForURL('**/staf')
    await page.waitForLoadState('networkidle')
    assert.deepEqual(problemsIn(await tabThrough(page, 20)), [], 'staff home')

    const menu = page.getByRole('button', { name: 'Buka menu' })
    assert.deepEqual(await checkDialogFocus(page, menu), {
      isFocusTrapped: true,
      isFocusBack: true,
    })
  })

  test('owner: the navigation sheet and the cancel dialog trap and return focus', async ({
    visit,
    assert,
  }) => {
    const staff = await User.findByOrFail('phone', normalizePhone('081312345678'))
    const customer = await User.findByOrFail('phone', normalizePhone('082111223344'))
    const order = await placeOrderFor(customer, 'keyboard-cancel')
    await moveOrder(order, OrderStatus.PICKED_UP, staff)

    const page = await visit('/staf/masuk')
    await signInAsStaff(page, '081298765432')
    await page.waitForURL('**/admin')
    await page.waitForLoadState('networkidle')
    assert.deepEqual(problemsIn(await tabThrough(page, 25)), [], 'owner summary')

    await page.goto(`/admin/pesanan/${order.id}`)
    await page.waitForLoadState('networkidle')
    const cancel = page.getByRole('button', { name: 'Batalkan Pesanan' })
    assert.deepEqual(await checkDialogFocus(page, cancel), {
      isFocusTrapped: true,
      isFocusBack: true,
    })

    await page.setViewportSize({ width: 360, height: 800 })
    const navigation = page.getByRole('button', { name: 'Buka menu navigasi' })
    assert.deepEqual(await checkDialogFocus(page, navigation), {
      isFocusTrapped: true,
      isFocusBack: true,
    })
  })
})
