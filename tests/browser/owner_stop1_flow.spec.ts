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

test.group('Owner Stop 1 Browser Flow (OWN-1, OWN-2)', (group) => {
  group.each.setup(async () => {
    await testUtils.db().seed()
    return testUtils.db().wrapInGlobalTransaction()
  })

  test('owner views real summary on /admin and filters /admin/aktivitas with zero axe violations', async ({
    visit,
    assert,
  }) => {
    const owner = await User.findByOrFail('role', Role.ADMIN)
    owner.password = 'password123'
    owner.isActive = true
    await owner.save()

    const page = await visit('/staf/masuk')
    await page.locator('input[name="phone"]').fill(owner.phone)
    await page.locator('input[name="password"]').fill('password123')
    await page.locator('button[type="submit"]').click()
    await page.waitForURL('**/admin')
    await page.waitForLoadState('networkidle')

    await page.assertExists('text=Omzet hari ini')
    await page.assertExists('text=Layanan terlaris bulan ini')
    await page.assertExists('text=Aktivitas terbaru')

    const adminAxe = await new AxeBuilder({ page }).analyze()
    assert.deepEqual(adminAxe.violations, [])

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await saveScreenshot(page, `owner_dashboard_${viewport.name}.png`)
    }

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.getByRole('link', { name: 'Lihat semua' }).click()
    await page.waitForURL('**/admin/aktivitas')
    await page.waitForLoadState('networkidle')

    await page.assertExists('h1:has-text("Aktivitas Staf")')
    await page.getByRole('button', { name: 'Autentikasi' }).click()
    await page.waitForURL('**/admin/aktivitas?category=auth')
    await page.waitForLoadState('networkidle')
    await page.mouse.move(0, 0)
    await page.waitForTimeout(250)
    await page.assertExists('text=Masuk ke sistem')

    const activityAxe = await new AxeBuilder({ page }).analyze()
    assert.deepEqual(activityAxe.violations, [])

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await saveScreenshot(page, `owner_activity_${viewport.name}.png`)
    }
  })
})
