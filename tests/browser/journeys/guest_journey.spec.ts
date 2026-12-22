import { test } from '@japa/runner'
import limiter from '@adonisjs/limiter/services/main'
import testUtils from '@adonisjs/core/services/test_utils'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { normalizePhone } from '#helpers/phone'
import Order from '#models/order'
import User from '#models/user'
import { axeViolations, placeOrderFor } from './journey_helpers.js'

test.group(
  'Journey: guest, from the landing page to an order link (GUEST-1, GUEST-4, GUEST-6)',
  (group) => {
    group.each.setup(async () => {
      await limiter.clear(['memory'])
      await testUtils.db().seed()
      return testUtils.db().wrapInGlobalTransaction()
    })

    test('landing, area check, WhatsApp link and unlocking an order with 4 digits', async ({
      visit,
      browserContext,
      assert,
    }) => {
      // 1. The landing page and its area check (GUEST-1).
      const page = await visit('/')
      // The form reacts only once React has hydrated the server-rendered page.
      await page.waitForLoadState('networkidle')
      await page.getByRole('textbox', { name: 'Alamat Anda bisa dijemput?' }).fill('Coblong')
      await page
        .getByRole('status')
        .getByText(/Kec\. Coblong, .* masuk area layanan\./)
        .waitFor()
      assert.deepEqual(await axeViolations(page), [], 'landing')

      // 2. The WhatsApp link is a navigation to wa.me in a new tab, never a fetch from the page.
      const whatsappLink = page.getByRole('link', { name: 'Tanya lewat WhatsApp' })
      assert.match((await whatsappLink.getAttribute('href')) ?? '', /^https:\/\/wa\.me\//)
      const [popup] = await Promise.all([browserContext.waitForEvent('page'), whatsappLink.click()])
      await popup.close()

      // 3. An order link someone shares: the last 4 digits unlock it for this session (GUEST-4).
      const customer = await User.findByOrFail('phone', normalizePhone('082111223344'))
      const order = await placeOrderFor(customer, 'guest-journey')
      await page.goto(`/pesanan/${order.id}`)
      await page.getByRole('heading', { name: `Lacak pesanan ${order.number()}` }).waitFor()
      assert.deepEqual(await axeViolations(page), [], 'locked order')
      const last4 = customer.phone.slice(-4)
      for (let digit = 0; digit < 4; digit++) {
        await page.getByLabel(`Digit ${digit + 1} dari 4`).fill(last4[digit])
      }
      await page.getByRole('heading', { name: order.number() }).waitFor()
      assert.deepEqual(await axeViolations(page), [], 'unlocked order')
    })

    test('a walk-in customer tracks an order with the number on the receipt (GUEST-14)', async ({
      visit,
    }) => {
      const customer = await User.findByOrFail('phone', normalizePhone('081234567890'))
      // Seeded walk-in customer (database/seeders/user_seeder.ts); orders are not seeded in tests.
      const order = await Order.create({
        userId: customer.id,
        source: OrderSource.WALK_IN,
        status: OrderStatus.IN_INSPECTION,
        requestKey: 'guest-journey-track',
      })

      const page = await visit('/')
      await page.waitForLoadState('networkidle')
      await page.getByRole('contentinfo').getByRole('link', { name: 'Lacak pesanan' }).click()
      await page.getByRole('heading', { name: 'Lacak pesanan' }).waitFor()

      async function submitTrackForm(lastDigits: string) {
        for (const [index, digit] of [...lastDigits].entries()) {
          await page.getByLabel(`Digit ${index + 1} dari 4`).fill(digit)
        }
        await page.getByRole('button', { name: 'Lihat pesanan' }).click()
      }

      // A wrong pair keeps the number and clears the digits.
      await page.getByLabel('Nomor pesanan').fill(order.number())
      await submitTrackForm('0000')
      await page
        .getByRole('alert')
        .getByText('Nomor pesanan atau 4 angka tidak cocok. Cek lagi struk kamu.')
        .waitFor()

      await submitTrackForm('7890')
      await page.getByRole('heading', { name: order.number() }).waitFor()
    })
  }
)
