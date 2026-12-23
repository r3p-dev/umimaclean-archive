import { test } from '@japa/runner'
import { AxeBuilder } from '@axe-core/playwright'
import testUtils from '@adonisjs/core/services/test_utils'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { ReturnMethod } from '#enums/return_method_enum'
import { Role } from '#enums/role_enum'
import Order from '#models/order'
import User from '#models/user'
import { saveScreenshot } from '../helpers/screenshots.js'

const VIEWPORTS = [
  { name: '360', width: 360, height: 780 },
  { name: '1440', width: 1440, height: 900 },
] as const

test.group('Owner Stop 2 Browser Flow (OWN-3, MSG-1.5)', (group) => {
  group.each.setup(async () => {
    await testUtils.db().seed()
    return testUtils.db().wrapInGlobalTransaction()
  })

  test('owner searches /admin/pesanan, views /admin/pesanan/:id, and cancels with zero axe violations', async ({
    visit,
    assert,
  }) => {
    const owner = await User.findByOrFail('role', Role.ADMIN)
    owner.password = 'password123'
    owner.isActive = true
    await owner.save()

    const customer = await User.create({
      fullName: 'Siti Browser',
      phone: '6281299887766',
      password: 'walkin-unshared-password',
      role: Role.CUSTOMER,
      isActive: false,
    })

    const order = await Order.create({
      userId: customer.id,
      source: OrderSource.ONLINE,
      status: OrderStatus.AWAITING_PICKUP,
      returnMethod: ReturnMethod.DELIVERY,
      requestKey: 'browser-stop2-order',
    })

    const page = await visit('/staf/masuk')
    await page.locator('input[name="phone"]').fill(owner.phone)
    await page.locator('input[name="password"]').fill('password123')
    await page.locator('button[type="submit"]').click()
    await page.waitForURL('**/admin')

    await page.goto('/admin/pesanan')
    await page.waitForLoadState('networkidle')
    await page.assertExists('h1:has-text("Pesanan")')
    await page.assertExists(`text=${order.number()}`)

    const listAxe = await new AxeBuilder({ page }).analyze()
    assert.deepEqual(listAxe.violations, [])

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await saveScreenshot(page, `owner_orders_${viewport.name}.png`)
    }

    // Floating bulk bar check (D164): appears on check, clears on Escape, does not cover last row at 360 px.
    await page.setViewportSize({ width: 360, height: 780 })
    const rowCheckbox = page
      .getByRole('checkbox', { name: `Pilih pesanan ${order.number()}` })
      .last()
    await rowCheckbox.click({ force: true })
    const bulkBar = page.getByRole('region', { name: 'Aksi massal' })
    await bulkBar.waitFor({ state: 'visible' })
    await page.evaluate('window.scrollTo(0, document.documentElement.scrollHeight)')
    await page.waitForTimeout(150)
    const lastRowBox = await page.locator('ul.md\\:hidden > li').last().boundingBox()
    const bulkBarBox = await bulkBar.boundingBox()
    assert.isNotNull(lastRowBox)
    assert.isNotNull(bulkBarBox)
    assert.isAtMost(lastRowBox!.y + lastRowBox!.height, bulkBarBox!.y + 2)
    await saveScreenshot(page, 'owner_orders_bulk_360.png')
    await page.setViewportSize({ width: 1440, height: 900 })
    await saveScreenshot(page, 'owner_orders_bulk_1440.png')
    await page.keyboard.press('Escape')
    await bulkBar.waitFor({ state: 'hidden' })

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.getByRole('link', { name: order.number() }).click()
    await page.waitForURL(`**/admin/pesanan/${order.id}`)
    await page.waitForLoadState('networkidle')

    await page.assertExists(`h1:has-text("${order.number()}")`)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByRole('button', { name: 'Batalkan pesanan' }).click()
    await page.locator('#owner-cancel-reason').fill('Dibatalkan lewat browser test')
    await page
      .locator('[data-slot="dialog-content"]')
      .getByRole('button', { name: 'Batalkan pesanan' })
      .click()
    await page.locator('[data-slot="dialog-content"]').waitFor({ state: 'detached' })
    await page.waitForLoadState('networkidle')
    await page.assertExists('text=Dibatalkan')

    const detailAxe = await new AxeBuilder({ page }).analyze()
    assert.deepEqual(detailAxe.violations, [])

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await saveScreenshot(page, `owner_order_detail_${viewport.name}.png`)
    }
  })
})
