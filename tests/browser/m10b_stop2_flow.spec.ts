import { test } from '@japa/runner'
import { AxeBuilder } from '@axe-core/playwright'
import testUtils from '@adonisjs/core/services/test_utils'
import { Role } from '#enums/role_enum'
import User from '#models/user'
import { saveScreenshot } from '../helpers/screenshots.js'

const VIEWPORTS = [
  { name: '360', width: 360, height: 780 },
  { name: '1440', width: 1440, height: 900 },
] as const

test.group('M10b Stop 2 Browser Flow (OWN-6, OWN-14, D118)', (group) => {
  group.each.setup(async () => {
    await testUtils.db().seed()
    return testUtils.db().wrapInGlobalTransaction()
  })

  test('owner views /admin/pelanggan, previews come-back reminder, and sees moved password reset card', async ({
    visit,
    assert,
  }) => {
    const owner = await User.findByOrFail('role', Role.ADMIN)
    owner.password = 'password123'
    owner.isActive = true
    await owner.save()

    const customer = await User.query()
      .where('role', Role.CUSTOMER)
      .where('is_active', true)
      .firstOrFail()

    const page = await visit('/staf/masuk')
    await page.getByLabel('Nomor WhatsApp').fill(owner.phone)
    await page.getByLabel('Kata sandi', { exact: true }).fill('password123')
    await page.getByRole('button', { name: 'Masuk' }).click()
    await page.waitForURL('**/admin')

    await page.goto('/admin/pelanggan')
    await page.waitForLoadState('networkidle')
    await page.getByText('Reset Kata Sandi Pelanggan').waitFor()
    await page.getByText(customer.fullName).first().waitFor()

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      const overflow = await page.evaluate(
        'document.documentElement.scrollWidth > document.documentElement.clientWidth'
      )
      assert.isFalse(overflow, `Overflow on /admin/pelanggan at ${vp.name}px`)
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      assert.deepEqual(axe.violations, [], `Axe violations on /admin/pelanggan at ${vp.name}px`)
      await saveScreenshot(page, `m10b-stop2-customers-${vp.name}.png`)
    }

    // Select first customer and open reminder preview dialog
    await page.setViewportSize({ width: 1440, height: 900 })
    await page
      .getByRole('checkbox', { name: `Pilih pelanggan ${customer.fullName}` })
      .first()
      .check({ force: true })
    await page.getByRole('button', { name: 'Kirim pengingat' }).click()
    const dialog = page.getByRole('dialog', { name: 'Pratinjau Pengingat Kembali' })
    await dialog.waitFor({ state: 'visible' })
    await saveScreenshot(page, 'm10b-stop2-reminder-preview-1440.png')
    await dialog.getByRole('button', { name: 'Tutup' }).first().click()
  })
})
