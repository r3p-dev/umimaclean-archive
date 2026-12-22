import { test } from '@japa/runner'
import { AxeBuilder } from '@axe-core/playwright'
import testUtils from '@adonisjs/core/services/test_utils'
import User from '#models/user'
import { Role } from '#enums/role_enum'

const PUBLIC_PAGES = [
  '/',
  '/syarat',
  '/privasi',
  '/masuk',
  '/staf/masuk',
  '/daftar',
  '/lacak',
  '/lupa-kata-sandi',
  '/_preview/alur',
  '/_preview/cetak',
  '/_preview/404',
  '/_preview/500',
]

test.group('Look and feel', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('{$self} loads nothing from another host, in Indonesian, with one main heading')
    .with(PUBLIC_PAGES)
    .run(async ({ visit, browserContext, assert }, path) => {
      const outsideRequests: string[] = []
      await browserContext.route('**/*', (route) => {
        const url = new URL(route.request().url())
        if (
          url.hostname !== 'localhost' &&
          url.hostname !== '127.0.0.1' &&
          url.hostname !== 'challenges.cloudflare.com'
        ) {
          outsideRequests.push(url.href)
          return route.abort()
        }
        return route.fallback()
      })

      const page = await visit(path)
      await page.waitForLoadState('networkidle')

      assert.deepEqual(outsideRequests, [])
      assert.equal(await page.locator('html').getAttribute('lang'), 'id')
      assert.equal(await page.locator('h1').count(), path === '/_preview/cetak' ? 0 : 1)
    })

  test('stays light when the device prefers a dark theme', async ({ visit, assert }) => {
    const page = await visit('/')
    const background = 'getComputedStyle(document.body).backgroundColor'
    const lightBackground = await page.evaluate(background)

    await page.emulateMedia({ colorScheme: 'dark' })

    assert.equal(await page.evaluate(background), lightBackground)
  })

  test('the first Tab press shows a visible focus ring', async ({ visit, assert }) => {
    const page = await visit('/masuk')
    await page.waitForLoadState('networkidle')
    await page.keyboard.press('Tab')

    const focused = await page.evaluate(`(() => {
      const style = getComputedStyle(document.activeElement)
      return { tag: document.activeElement.tagName, width: style.outlineWidth, shadow: style.boxShadow }
    })()`)
    assert.properties(focused, ['tag', 'width', 'shadow'])
    const { tag, width, shadow } = focused as { tag: string; width: string; shadow: string }
    assert.equal(tag, 'A')
    assert.isTrue(width !== '0px' || shadow !== 'none')
  })

  test('{$self} has no WCAG 2.1 AA violations (axe)')
    .with([
      '/',
      '/syarat',
      '/privasi',
      '/masuk',
      '/staf/masuk',
      '/daftar',
      '/lupa-kata-sandi',
      '/_preview/404',
      '/_preview/500',
    ])
    .run(async ({ visit, assert }, path) => {
      const page = await visit(path)
      await page.waitForLoadState('networkidle')

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .exclude('iframe[src*="cloudflare"]')
        .analyze()

      const violations = results.violations.map(
        (violation) => `${violation.id}: ${violation.nodes.map((node) => node.target).join(' | ')}`
      )
      assert.deepEqual(violations, [])
    })

  test('authenticated page {path} has no WCAG 2.1 AA violations (axe)')
    .with([
      { role: Role.CUSTOMER, path: '/beranda' },
      { role: Role.CUSTOMER, path: '/profil' },
      { role: Role.CUSTOMER, path: '/profil/ubah' },
      { role: Role.CUSTOMER, path: '/profil/nomor' },
      { role: Role.STAFF, path: '/staf' },
      { role: Role.STAFF, path: '/staf/profil' },
      { role: Role.ADMIN, path: '/admin' },
      { role: Role.ADMIN, path: '/admin/profil' },
      { role: Role.ADMIN, path: '/admin/layanan' },
    ] as const)
    .run(async ({ visit, browserContext, assert }, item) => {
      const user = await User.create({
        fullName: `User ${item.role}`,
        phone:
          item.role === Role.CUSTOMER
            ? '6281200000010'
            : item.role === Role.STAFF
              ? '6281200000003'
              : '6281200000001',
        password: 'password123',
        role: item.role,
        isActive: true,
      })

      await browserContext.loginAs(user)
      const page = await visit(item.path)
      await page.waitForLoadState('networkidle')

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()

      const violations = results.violations.map(
        (violation) => `${violation.id}: ${violation.nodes.map((node) => node.target).join(' | ')}`
      )
      assert.deepEqual(violations, [])
    })

  test('{$self} does not scroll sideways at 360 px')
    .with(PUBLIC_PAGES)
    .run(async ({ visit, assert }, path) => {
      const page = await visit(path)
      await page.setViewportSize({ width: 360, height: 780 })
      await page.waitForLoadState('networkidle')

      assert.isAtMost(Number(await page.evaluate('document.documentElement.scrollWidth')), 360)
    })

  test('authenticated page {path} does not scroll sideways at 360 px')
    .with([
      { role: Role.CUSTOMER, path: '/beranda' },
      { role: Role.CUSTOMER, path: '/profil' },
      { role: Role.CUSTOMER, path: '/profil/ubah' },
      { role: Role.CUSTOMER, path: '/profil/nomor' },
      { role: Role.STAFF, path: '/staf' },
      { role: Role.STAFF, path: '/staf/profil' },
      { role: Role.ADMIN, path: '/admin' },
      { role: Role.ADMIN, path: '/admin/profil' },
      { role: Role.ADMIN, path: '/admin/layanan' },
    ] as const)
    .run(async ({ visit, browserContext, assert }, item) => {
      const user = await User.create({
        fullName: `User ${item.role}`,
        phone:
          item.role === Role.CUSTOMER
            ? '6281200000010'
            : item.role === Role.STAFF
              ? '6281200000003'
              : '6281200000001',
        password: 'password123',
        role: item.role,
        isActive: true,
      })

      await browserContext.loginAs(user)
      const page = await visit(item.path)
      await page.setViewportSize({ width: 360, height: 780 })
      await page.waitForLoadState('networkidle')

      assert.isAtMost(Number(await page.evaluate('document.documentElement.scrollWidth')), 360)
    })

  test('the legal pages keep the navigation of who is signed in, with no item current (D151)', async ({
    visit,
    browserContext,
    assert,
  }) => {
    const guestPage = await visit('/syarat')
    await guestPage.getByRole('contentinfo').waitFor()

    for (const [role, phone, navigation] of [
      [Role.CUSTOMER, '6281200000021', 'Navigasi akun'],
      [Role.STAFF, '6281200000022', 'Navigasi staf'],
      [Role.ADMIN, '6281200000023', 'Navigasi owner'],
    ] as const) {
      await browserContext.clearCookies()
      await browserContext.loginAs(
        await User.create({
          fullName: `User ${role}`,
          phone,
          password: 'password123',
          role,
          isActive: true,
        })
      )
      for (const path of ['/syarat', '/privasi']) {
        const page = await visit(path)
        const nav = page.getByRole('navigation', { name: navigation })
        await nav.waitFor()
        assert.equal(await nav.locator('[aria-current]').count(), 0)
        assert.equal(await page.getByRole('contentinfo').count(), 0)
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()
        assert.deepEqual(
          results.violations.map((violation) => violation.id),
          []
        )
      }
    }
  })

  test('the before and after slider moves with the keyboard', async ({ visit, assert }) => {
    const page = await visit('/')
    const slider = page.getByRole('slider', { name: /membandingkan sebelum dan sesudah/ })
    await slider.focus()
    await page.keyboard.press('ArrowRight')

    assert.equal(await slider.inputValue(), '51')
  })
})
