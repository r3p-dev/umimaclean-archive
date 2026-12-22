import { test } from '@japa/runner'
import { AxeBuilder } from '@axe-core/playwright'
import testUtils from '@adonisjs/core/services/test_utils'
import User from '#models/user'
import { Role } from '#enums/role_enum'
import { saveScreenshot, saveScreenshotLog } from '../helpers/screenshots.js'

type Page = ConstructorParameters<typeof AxeBuilder>[0]['page']

const VIEWPORTS = [
  { name: '360', width: 360, height: 780 },
  { name: '390', width: 390, height: 844 },
  { name: '1440', width: 1440, height: 900 },
] as const

const PROFILES = [
  { role: Role.CUSTOMER, path: '/profil', name: 'pelanggan' },
  { role: Role.STAFF, path: '/staf/profil', name: 'staf' },
  { role: Role.ADMIN, path: '/admin/profil', name: 'owner' },
] as const

async function axeViolations(page: Page) {
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  return axe.violations.map(
    (violation) => `${violation.id}: ${violation.nodes.map((node) => node.target).join(' | ')}`
  )
}

function signOutButton(page: Page, role: Role) {
  // Customers and staff have the account panel (D150, D153); the owner still has the "Akun" card.
  const place =
    role !== Role.ADMIN
      ? page.getByRole('complementary', { name: 'Akun' })
      : page.locator('[data-slot="card"]', { hasText: 'Keluar dari akun ini' })
  return place.getByRole('button', { name: 'Keluar' })
}

async function scrollWidth(page: Page) {
  return Number(await page.evaluate('document.documentElement.scrollWidth'))
}

test.group('Signing out and dashboard cards (D107)', (group) => {
  group.each.setup(async () => {
    await testUtils.db().seed()
    return testUtils.db().wrapInGlobalTransaction()
  })

  test('every role signs out from its Profil page: customers and staff in the account panel, the owner in the "Akun" card', async ({
    visit,
    browserContext,
    assert,
  }) => {
    const logLines: string[] = []
    for (const profile of PROFILES) {
      const user = await User.query().where('role', profile.role).firstOrFail()
      // A name long enough to need two lines at 360 px.
      user.fullName = `${user.fullName} Kusumawardhani Wijayakusuma`
      await user.save()
      for (const viewport of VIEWPORTS) {
        await browserContext.clearCookies()
        await browserContext.loginAs(user)
        const page = await visit(profile.path)
        await page.setViewportSize({ width: viewport.width, height: viewport.height })
        await page.waitForLoadState('networkidle')

        // A long name wraps: never cut, never under "Ubah" (staff and owner only).
        const name = page.locator('[data-slot="account-name"]')
        assert.equal(await name.innerText(), user.fullName)
        // A string, like the other page checks here: the test tsconfig has no DOM types.
        const nameFits = Boolean(
          await page.evaluate(
            `(() => { const el = document.querySelector('[data-slot="account-name"]'); return el.scrollWidth <= el.clientWidth })()`
          )
        )
        assert.isTrue(nameFits, `${profile.name} name cut at ${viewport.name}px`)
        // Squeezed into a narrow column, a name breaks inside its words: keep it wide.
        const nameWidth = (await name.boundingBox())!.width
        assert.isAtLeast(nameWidth, 150, `${profile.name} name squeezed at ${viewport.name}px`)
        const edit = page.getByRole('link', { name: 'Ubah' })
        if ((await edit.count()) > 0) {
          const [nameBox, editBox] = [await name.boundingBox(), await edit.boundingBox()]
          // "Ubah" sits beside the name on wide screens and below it on phones: never on top.
          const isBeside = nameBox!.x + nameBox!.width <= editBox!.x
          const isBelow = nameBox!.y + nameBox!.height <= editBox!.y
          assert.isTrue(isBeside || isBelow, `name and Ubah overlap at ${viewport.name}px`)
        }
        await signOutButton(page, profile.role).waitFor()
        // On a phone /profil is only the menu, so no section is the current one (D151).
        if (profile.role !== Role.ADMIN) {
          const current = page.getByRole('navigation', { name: 'Pengaturan akun' })
          assert.equal(
            await current.locator('[aria-current="page"]').count(),
            viewport.width >= 768 ? 1 : 0
          )
        }
        // Staff and owner also find it at the bottom of the desktop side nav.
        if (profile.role !== Role.CUSTOMER && viewport.width >= 1024) {
          assert.equal(
            await page
              .locator('aside:not([aria-label="Akun"])')
              .getByRole('button', { name: 'Keluar' })
              .count(),
            1
          )
        }
        const width = await scrollWidth(page)
        assert.isAtMost(width, viewport.width, `${profile.name} at ${viewport.name}px`)
        const violations = await axeViolations(page)
        assert.deepEqual(
          violations,
          [],
          `${profile.name} at ${viewport.name}px: ${violations.join(', ')}`
        )
        await saveScreenshot(page, `profil-${profile.name}-${viewport.name}.png`)
        logLines.push(`profil-${profile.name}-${viewport.name}: scrollWidth=${width} axe=none`)
      }

      const page = await visit(profile.path)
      await signOutButton(page, profile.role).click()
      await page.waitForURL(/\/(staf\/)?masuk$/)
    }
    await saveScreenshotLog('profil-screenshots.log', logLines)
  })

  test('the edit, phone and password pages look the same for every role (D108)', async ({
    visit,
    browserContext,
    assert,
  }) => {
    for (const profile of PROFILES) {
      const user = await User.query().where('role', profile.role).firstOrFail()
      await browserContext.clearCookies()
      await browserContext.loginAs(user)
      for (const [suffix, shot] of [
        ['/ubah', 'ubah'],
        ['/nomor', 'nomor'],
        ['/kata-sandi', 'kata-sandi'],
      ] as const) {
        for (const viewport of VIEWPORTS) {
          const page = await visit(`${profile.path}${suffix}`)
          await page.setViewportSize({ width: viewport.width, height: viewport.height })
          await page.waitForLoadState('networkidle')
          if (suffix !== '/ubah') {
            await page.locator('input[name="currentPassword"]').waitFor()
          } else {
            await page.getByRole('link', { name: 'Ganti nomor WhatsApp' }).waitFor()
          }
          assert.isAtMost(await scrollWidth(page), viewport.width)
          const violations = await axeViolations(page)
          assert.deepEqual(violations, [], `${profile.name}${suffix} at ${viewport.name}px`)
          await saveScreenshot(page, `profil-${shot}-${profile.name}-${viewport.name}.png`)
        }
      }
    }
  })
    // Three roles × three pages × three viewports (27 loads with axe) can exceed the 60 s default.
    .timeout(90_000)

  // The staff Beranda has its own count tiles since D153.
  test('the owner summary uses the stat card', async ({ visit, browserContext, assert }) => {
    for (const [role, path, name] of [[Role.ADMIN, '/admin', 'owner']] as const) {
      const user = await User.query().where('role', role).firstOrFail()
      await browserContext.clearCookies()
      await browserContext.loginAs(user)
      for (const viewport of VIEWPORTS) {
        const page = await visit(path)
        await page.setViewportSize({ width: viewport.width, height: viewport.height })
        await page.waitForLoadState('networkidle')
        const cards = page.locator('[data-slot="stat-card"]')
        assert.isAtLeast(await cards.count(), 3)
        assert.isAtMost(await scrollWidth(page), viewport.width)
        assert.deepEqual(await axeViolations(page), [], `${name} at ${viewport.name}px`)
        await saveScreenshot(page, `beranda-${name}-${viewport.name}.png`)
      }
    }
  })
})
