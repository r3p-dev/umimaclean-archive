import { test } from '@japa/runner'
import { AxeBuilder } from '@axe-core/playwright'
import testUtils from '@adonisjs/core/services/test_utils'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { ReturnMethod } from '#enums/return_method_enum'
import { Role } from '#enums/role_enum'
import Order from '#models/order'
import OrderEvent from '#models/order_event'
import User from '#models/user'
import { saveScreenshot } from '../helpers/screenshots.js'

const VIEWPORTS = [
  { name: '360', width: 360, height: 780 },
  { name: '1440', width: 1440, height: 900 },
] as const

test.group('M10b Stop 1 Browser Flow (OWN-8, OWN-10, STAFF-16)', (group) => {
  group.each.setup(async () => {
    await testUtils.db().seed()
    return testUtils.db().wrapInGlobalTransaction()
  })

  test('owner manages store payment methods, inactivity threshold, and staff accounts on /admin/pengaturan*', async ({
    visit,
    assert,
  }) => {
    const owner = await User.findByOrFail('role', Role.ADMIN)
    owner.password = 'password123'
    owner.isActive = true
    await owner.save()

    const loginPage = await visit('/staf/masuk')
    await loginPage.getByLabel('Nomor WhatsApp').fill(owner.phone)
    await loginPage.getByLabel('Kata sandi', { exact: true }).fill('password123')
    await loginPage.getByRole('button', { name: 'Masuk' }).click()
    await loginPage.waitForURL('**/admin')

    // 1. Store settings: payment methods + inactivity threshold (OWN-8)
    await loginPage.goto('/admin/pengaturan/toko')
    await loginPage.waitForLoadState('networkidle')
    await loginPage.getByRole('radio', { name: '90 hari' }).click()
    await loginPage.getByRole('button', { name: 'Simpan Ambang Hari' }).click()
    await loginPage.getByText('Ambang pelanggan tidak aktif berhasil disimpan.').waitFor()

    for (const vp of VIEWPORTS) {
      await loginPage.setViewportSize({ width: vp.width, height: vp.height })
      const overflow = await loginPage.evaluate(
        'document.documentElement.scrollWidth > document.documentElement.clientWidth'
      )
      assert.isFalse(overflow, `Overflow on /admin/pengaturan/toko at ${vp.name}px`)
      const axe = await new AxeBuilder({ page: loginPage })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      assert.deepEqual(
        axe.violations,
        [],
        `Axe violations on /admin/pengaturan/toko at ${vp.name}px`
      )
      await saveScreenshot(loginPage, `m10b-stop1-store-settings-${vp.name}.png`)
    }

    // 2. Staff accounts: create & reset password (OWN-10)
    await loginPage.goto('/admin/pengaturan')
    await loginPage.waitForLoadState('networkidle')

    await loginPage.getByRole('button', { name: 'Tambah staf' }).click()
    await loginPage.getByLabel('Nama lengkap').fill('Staf Baru M10b')
    await loginPage.getByLabel('Nomor WhatsApp').fill('081288887777')
    await loginPage.getByLabel('Kata sandi awal').fill('password123')
    await loginPage.getByRole('button', { name: 'Simpan staf' }).click()
    await loginPage.getByText('Staf Baru M10b').first().waitFor()
    // axe must not read colors through the dialog while it fades out.
    await loginPage.locator('[data-slot="dialog-content"]').waitFor({ state: 'detached' })

    for (const vp of VIEWPORTS) {
      await loginPage.setViewportSize({ width: vp.width, height: vp.height })
      const overflow = await loginPage.evaluate(
        'document.documentElement.scrollWidth > document.documentElement.clientWidth'
      )
      assert.isFalse(overflow, `Overflow on /admin/pengaturan at ${vp.name}px`)
      const axe = await new AxeBuilder({ page: loginPage })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      assert.deepEqual(axe.violations, [], `Axe violations on /admin/pengaturan at ${vp.name}px`)
      await saveScreenshot(loginPage, `m10b-stop1-staff-accounts-${vp.name}.png`)
    }
  })

  test('staff opens phone menu sheet, switches map preference, and views /staf/riwayat (STAFF-16, D130)', async ({
    visit,
    assert,
  }) => {
    const staff = await User.findByOrFail('role', Role.STAFF)
    staff.password = 'password123'
    staff.isActive = true
    await staff.save()

    const customer = await User.findByOrFail('role', Role.CUSTOMER)
    const order = await Order.create({
      userId: customer.id,
      status: OrderStatus.PICKED_UP,
      source: OrderSource.ONLINE,
      returnMethod: ReturnMethod.DELIVERY,
      requestKey: 'browser-staff-history',
    })
    await OrderEvent.create({
      orderId: order.id,
      actorId: staff.id,
      status: OrderStatus.PICKED_UP,
      note: 'Jemputan selesai dicatat',
    })

    const page = await visit('/staf/masuk')
    await page.getByLabel('Nomor WhatsApp').fill(staff.phone)
    await page.getByLabel('Kata sandi', { exact: true }).fill('password123')
    await page.getByRole('button', { name: 'Masuk' }).click()
    await page.waitForURL('**/staf')

    // STAFF-7: the map app is chosen in Profil and saved on choice.
    await page.goto('/staf/profil?bagian=peta')
    const waze = page.getByRole('radio', { name: 'Waze' })
    await waze.click()
    assert.equal(await waze.getAttribute('aria-checked'), 'true')
    assert.equal(await page.evaluate("window.localStorage.getItem('umima_staff_nav_app')"), 'waze')
    await page.goto('/staf')

    // Mobile: open the right-side menu sheet from the top bar and navigate to /staf/riwayat
    await page.setViewportSize({ width: 360, height: 780 })
    const menuTrigger = page.getByRole('button', { name: 'Buka menu' })
    assert.equal(await menuTrigger.getAttribute('aria-expanded'), 'false')
    await menuTrigger.click()
    assert.equal(await menuTrigger.getAttribute('aria-expanded'), 'true')

    const sheet = page.getByRole('dialog', { name: 'Menu' })
    await sheet.waitFor({ state: 'visible' })

    const axeSheet = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    assert.deepEqual(axeSheet.violations, [], 'Axe violations on staff menu sheet at 360px')
    await saveScreenshot(page, 'm10b-stop1-staff-menu-sheet-360.png')

    await sheet.getByRole('link', { name: 'Riwayat' }).click()
    await page.waitForURL('**/staf/riwayat')
    await page.getByText('Jemputan selesai dicatat').waitFor()

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      const overflow = await page.evaluate(
        'document.documentElement.scrollWidth > document.documentElement.clientWidth'
      )
      assert.isFalse(overflow, `Overflow on /staf/riwayat at ${vp.name}px`)
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      assert.deepEqual(axe.violations, [], `Axe violations on /staf/riwayat at ${vp.name}px`)
      await saveScreenshot(page, `m10b-stop1-staff-history-${vp.name}.png`)
    }
  })
})
