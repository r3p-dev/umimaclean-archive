import { test } from '@japa/runner'
import limiter from '@adonisjs/limiter/services/main'
import router from '@adonisjs/core/services/router'
import testUtils from '@adonisjs/core/services/test_utils'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { normalizePhone } from '#helpers/phone'
import CustomerAddress from '#models/customer_address'
import User from '#models/user'
import { fakeWhatsApp } from '#tests/helpers/fake_whatsapp_service'
import {
  axeViolations,
  billOrder,
  moveOrder,
  placeOrderFor,
  seedShopWithoutOrders,
  signInAsStaff,
} from './journey_helpers.js'

type Page = Parameters<typeof axeViolations>[0]

// GET routes that answer with JSON, a file or a redirect, not a page.
const NOT_PAGES = new Set([
  '/__transmit/events',
  '/area/cek',
  '/area/cek-titik',
  '/robots.txt',
  '/sitemap.xml',
  '/tempat',
  '/foto-bukti/:id',
  '/staf/transaksi/cari-pelanggan',
  '/admin/ekspor/pesanan',
  '/admin/ekspor/pelanggan',
  '/admin/ekspor/laporan',
  '/admin/ekspor/aktivitas',
])

// Route pattern → the axe violations found on it, filled by every test of this group.
const covered = new Map<string, string[]>()

const WIDTHS = [360, 1440]

// Opens a page, checks it rendered at that address (no redirect), and runs axe on it at the
// phone and desktop widths.
async function checkPage(page: Page, pattern: string, url: string = pattern) {
  await page.goto(url)
  await page.waitForLoadState('networkidle')
  if (new URL(page.url()).pathname !== url.split('?')[0]) {
    throw new Error(`${url} redirected to ${page.url()}`)
  }
  const violations: string[] = []
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 })
    // Toasts and dialogs animate in; axe reads colors mid-fade otherwise.
    await page.waitForTimeout(400)
    const found = await axeViolations(page)
    violations.push(...found.map((violation) => `${width}px ${violation}`))
  }
  covered.set(pattern, violations)
  return violations
}

async function staffCustomerAndOrders() {
  const staff = await User.findByOrFail('phone', normalizePhone('081312345678'))
  const customer = await User.findByOrFail('phone', normalizePhone('082111223344'))
  const awaitingPickup = await placeOrderFor(customer, 'axe-pickup')
  const awaitingPayment = await placeOrderFor(customer, 'axe-payment')
  await billOrder(awaitingPayment, staff)
  const completed = await placeOrderFor(customer, 'axe-completed')
  await billOrder(completed, staff)
  await moveOrder(completed, OrderStatus.COMPLETED, staff)
  return { staff, customer, awaitingPickup, awaitingPayment, completed }
}

test.group('Accessibility: axe on every page (NFR-2)', (group) => {
  group.each.setup(async () => {
    await limiter.clear(['memory'])
    await (
      await testUtils.db().truncate()
    )()
    await seedShopWithoutOrders()
    fakeWhatsApp.clear()
    return testUtils.db().truncate()
  })

  test('guest pages', async ({ visit, assert }) => {
    const { customer, awaitingPickup } = await staffCustomerAndOrders()
    const page = await visit('/')
    // The _preview pages render the error pages and print templates outside production, where
    // a real error shows the debug page instead.
    const guestPages = [
      '/',
      '/syarat',
      '/privasi',
      '/masuk',
      '/staf/masuk',
      '/daftar',
      '/lacak',
      '/lupa-kata-sandi',
      '/_preview/404',
      '/_preview/500',
      '/_preview/alur',
      '/_preview/cetak',
      '/_preview/og',
    ]
    for (const pattern of guestPages) {
      assert.deepEqual(await checkPage(page, pattern), [], pattern)
    }
    assert.deepEqual(
      await checkPage(page, '/pesanan/:id', `/pesanan/${awaitingPickup.id}`),
      [],
      'locked order'
    )

    // The code and new-password pages exist only inside the reset flow.
    await page.goto('/lupa-kata-sandi')
    await page.locator('input[name="cf-turnstile-response"]').first().waitFor({ state: 'attached' })
    await page.locator('input[name="phone"]').fill(customer.phone)
    await page.locator('button[type="submit"]').click()
    await page.waitForURL('**/verifikasi')
    assert.deepEqual(await checkPage(page, '/verifikasi'), [], '/verifikasi')
    const code = fakeWhatsApp.getLatestOtpCode(customer.phone)!
    for (let digit = 0; digit < 6; digit++) {
      await page.locator(`input[aria-label="Digit ${digit + 1} dari 6"]`).fill(code[digit])
    }
    await page.locator('button[type="submit"]').click()
    await page.waitForURL('**/kata-sandi-baru')
    assert.deepEqual(await checkPage(page, '/kata-sandi-baru'), [], '/kata-sandi-baru')
  })

  test('customer pages', async ({ visit, assert }) => {
    const { customer, awaitingPayment, completed } = await staffCustomerAndOrders()
    const addresses = await CustomerAddress.query().where('user_id', customer.id).orderBy('id')
    const address = addresses[0]
    // The seeded customer has the maximum of three; the new-address page needs room for one more.
    await addresses.at(-1)!.delete()
    const page = await visit('/masuk')
    await page.waitForLoadState('networkidle')
    await page.getByLabel('Nomor WhatsApp').fill(customer.phone)
    await page.getByLabel('Kata sandi', { exact: true }).fill('password123')
    await page.getByRole('button', { name: 'Masuk', exact: true }).click()
    await page.waitForURL('**/beranda')

    const pages: [string, string][] = [
      ['/beranda', '/beranda'],
      ['/pesanan', '/pesanan'],
      ['/pesanan/:id', `/pesanan/${awaitingPayment.id}`],
      ['/pesanan/:id/bayar', `/pesanan/${awaitingPayment.id}/bayar`],
      ['/pesanan/:id/struk', `/pesanan/${completed.id}/struk`],
      ['/profil', '/profil'],
      ['/profil/ubah', '/profil/ubah'],
      ['/profil/nomor', '/profil/nomor'],
      ['/profil/kata-sandi', '/profil/kata-sandi'],
      ['/profil/alamat', '/profil/alamat'],
      ['/profil/alamat/baru', '/profil/alamat/baru'],
      ['/profil/alamat/:id/ubah', `/profil/alamat/${address.id}/ubah`],
      ['/pesan', '/pesan'],
    ]
    for (const [pattern, url] of pages) {
      assert.deepEqual(await checkPage(page, pattern, url), [], url)
    }

    // The confirmation page shows the draft the order form saved.
    await page.getByLabel('Jenis barang').fill('Air Force 1')
    await page.getByLabel('Ukuran (EU)').selectOption('42')
    await page.getByRole('button', { name: 'Lanjut ke Konfirmasi' }).click()
    await page.waitForURL('**/pesan/konfirmasi')
    assert.deepEqual(await checkPage(page, '/pesan/konfirmasi'), [], '/pesan/konfirmasi')
  })

  test('staff pages', async ({ visit, assert }) => {
    const { staff, customer, awaitingPickup, awaitingPayment, completed } =
      await staffCustomerAndOrders()
    await moveOrder(awaitingPickup, OrderStatus.IN_INSPECTION, staff)
    await moveOrder(awaitingPayment, OrderStatus.IN_CLEANING, staff)
    const pickup = await placeOrderFor(customer, 'axe-trip-pickup')
    const walkIn = await placeOrderFor(customer, 'axe-walk-in')
    walkIn.source = OrderSource.WALK_IN
    await walkIn.save()
    await billOrder(walkIn, staff)

    const page = await visit('/staf/masuk')
    await signInAsStaff(page, '081312345678')
    await page.waitForURL('**/staf')

    const pages: [string, string][] = [
      ['/staf', '/staf'],
      ['/staf/jemput', '/staf/jemput'],
      ['/staf/antar', '/staf/antar'],
      ['/staf/proses', '/staf/proses'],
      ['/staf/proses/:id/periksa', `/staf/proses/${awaitingPickup.id}/periksa`],
      ['/staf/proses/:id/cuci', `/staf/proses/${awaitingPayment.id}/cuci`],
      ['/staf/cetak/:id/label', `/staf/cetak/${completed.id}/label`],
      ['/staf/cetak/:id/struk', `/staf/cetak/${completed.id}/struk`],
      ['/staf/transaksi', '/staf/transaksi'],
      ['/staf/transaksi/:id/bayar', `/staf/transaksi/${walkIn.id}/bayar`],
      ['/staf/riwayat', '/staf/riwayat'],
      ['/staf/profil', '/staf/profil'],
      ['/staf/profil/ubah', '/staf/profil/ubah'],
      ['/staf/profil/nomor', '/staf/profil/nomor'],
      ['/staf/profil/kata-sandi', '/staf/profil/kata-sandi'],
    ]
    for (const [pattern, url] of pages) {
      assert.deepEqual(await checkPage(page, pattern, url), [], url)
    }

    // A trip page exists while a trip runs: pickup first, then delivery once it is done.
    await page.goto('/staf/jemput')
    await page.getByRole('button', { name: 'Mulai' }).first().click()
    await page.waitForURL('**/staf/jemput/tugas')
    assert.deepEqual(await checkPage(page, '/staf/jemput/tugas'), [], '/staf/jemput/tugas')
    await moveOrder(pickup, OrderStatus.READY_FOR_DELIVERY, staff)
    pickup.tripStaffId = null
    await pickup.save()
    await page.goto('/staf/antar')
    await page.getByRole('button', { name: 'Mulai' }).first().click()
    await page.waitForURL('**/staf/antar/tugas')
    assert.deepEqual(await checkPage(page, '/staf/antar/tugas'), [], '/staf/antar/tugas')
  })
    // Seventeen staff pages at two widths take 50–60 s, close to the 60 s default (D154).
    .timeout(90_000)

  test('owner pages', async ({ visit, assert }) => {
    const { completed } = await staffCustomerAndOrders()
    const page = await visit('/staf/masuk')
    await signInAsStaff(page, '081298765432')
    await page.waitForURL('**/admin')

    const pages: [string, string][] = [
      ['/admin', '/admin'],
      ['/admin/laporan', '/admin/laporan'],
      ['/admin/aktivitas', '/admin/aktivitas'],
      ['/admin/pesanan', '/admin/pesanan'],
      ['/admin/pesanan/:id', `/admin/pesanan/${completed.id}`],
      ['/admin/rekonsiliasi', '/admin/rekonsiliasi'],
      ['/admin/pelanggan', '/admin/pelanggan'],
      ['/admin/profil', '/admin/profil'],
      ['/admin/profil/ubah', '/admin/profil/ubah'],
      ['/admin/profil/nomor', '/admin/profil/nomor'],
      ['/admin/profil/kata-sandi', '/admin/profil/kata-sandi'],
      ['/admin/layanan', '/admin/layanan'],
      ['/admin/pengaturan', '/admin/pengaturan'],
      ['/admin/pengaturan/toko', '/admin/pengaturan/toko'],
      ['/admin/pengaturan/slot', '/admin/pengaturan/slot'],
      ['/admin/pengaturan/area', '/admin/pengaturan/area'],
    ]
    for (const [pattern, url] of pages) {
      assert.deepEqual(await checkPage(page, pattern, url), [], url)
    }
  })

  test('every page route of start/routes.ts was checked', ({ assert }) => {
    const pagePatterns = Object.values(router.toJSON())
      .flat()
      .filter((route) => route.methods.includes('GET') && !NOT_PAGES.has(route.pattern))
      .map((route) => route.pattern)
    const table = pagePatterns.map((pattern) => {
      const violations = covered.get(pattern)
      return `${pattern.padEnd(32)} ${violations ? (violations.length ? 'FAIL' : 'pass') : 'NOT CHECKED'}`
    })
    console.log(['axe coverage (route → result):', ...table].join('\n'))
    assert.deepEqual(
      pagePatterns.filter((pattern) => !covered.has(pattern)),
      [],
      'pages without an axe check'
    )
  })
})
