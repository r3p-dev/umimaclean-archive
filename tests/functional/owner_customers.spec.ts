import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import app from '@adonisjs/core/services/app'
import { ActivityCategory } from '#enums/activity_category_enum'
import { Role } from '#enums/role_enum'
import ActivityLog from '#models/activity_log'
import User from '#models/user'
import ReminderService from '#services/reminder_service'
import WhatsAppService, {
  type MessageKind,
  type SendMessageResult,
} from '#services/whatsapp_service'
import { fakeWhatsApp } from '../helpers/fake_whatsapp_service.js'

test.group('Owner Customers & Come-Back Reminders Functional (OWN-6, OWN-14, MSG-1.6)', (group) => {
  group.each.setup(async () => {
    await testUtils.db().seed()
    return testUtils.db().wrapInGlobalTransaction()
  })

  test('OWN-6: guest redirected and customer/staff refused on /admin/pelanggan routes', async ({
    client,
  }) => {
    const staff = await User.findByOrFail('role', Role.STAFF)
    const customer = await User.findByOrFail('role', Role.CUSTOMER)

    const guestRes = await client.get('/admin/pelanggan').redirects(0)
    guestRes.assertStatus(302)
    guestRes.assertHeader('location', '/staf/masuk')

    const customerRes = await client.get('/admin/pelanggan').loginAs(customer)
    customerRes.assertStatus(403)

    const staffRes = await client.get('/admin/pelanggan').loginAs(staff)
    staffRes.assertStatus(403)

    const staffPost = await client
      .post('/admin/pelanggan/ingatkan')
      .loginAs(staff)
      .withCsrfToken()
      .json({ customerIds: [customer.id] })
    staffPost.assertStatus(403)
  })

  test('OWN-6: /admin/pelanggan renders masked phones, walk-in badge, and filters', async ({
    client,
    assert,
  }) => {
    const owner = await User.findByOrFail('role', Role.ADMIN)
    await User.create({
      fullName: 'Walkin Tanpa Sandi',
      phone: '6281777888999',
      password: 'walkin-unshared-password',
      role: Role.CUSTOMER,
      isActive: false,
    })

    const res = await client.get('/admin/pelanggan?search=Walkin').loginAs(owner).withInertia()
    res.assertStatus(200)
    res.assertInertiaComponent('admin/customers')

    const items = (
      res.inertiaProps.customers as {
        items: Array<{ fullName: string; isRegistered: boolean; phoneMasked: string }>
      }
    ).items
    assert.lengthOf(items, 1)
    assert.equal(items[0].fullName, 'Walkin Tanpa Sandi')
    assert.isFalse(items[0].isRegistered)
    assert.notInclude(items[0].phoneMasked, '81777888999')
  })

  test('OWN-14: preview, background send, and manual reminder recording work and log activity', async ({
    client,
    assert,
  }) => {
    const owner = await User.findByOrFail('role', Role.ADMIN)
    const customer = await User.findByOrFail('role', Role.CUSTOMER)

    const previewRes = await client
      .post('/admin/pelanggan/ingatkan/pratinjau')
      .loginAs(owner)
      .withCsrfToken()
      .json({ customerIds: [customer.id] })
    previewRes.assertStatus(200)
    assert.lengthOf(previewRes.body().items, 1)
    assert.include(previewRes.body().items[0].whatsappUrl, 'https://wa.me/')

    class FakeWhatsAppService extends WhatsAppService {
      override isEnabled(): boolean {
        return true
      }

      override async sendMessage(
        phone: string,
        _text: string,
        _kind: MessageKind = 'otp'
      ): Promise<SendMessageResult> {
        return { sent: true, phone, reason: 'delivered' }
      }
    }

    app.container.swap(WhatsAppService, () => new FakeWhatsAppService())
    try {
      const sendRes = await client
        .post('/admin/pelanggan/ingatkan')
        .header('Referer', '/admin/pelanggan')
        .loginAs(owner)
        .withCsrfToken()
        .json({ customerIds: [customer.id] })
        .redirects(0)
      sendRes.assertStatus(302)

      const reminderService = await app.container.make(ReminderService)
      await reminderService.waitForBackgroundBatches()
    } finally {
      app.container.swap(WhatsAppService, () => fakeWhatsApp)
    }

    await customer.refresh()
    assert.isNotNull(customer.lastRemindedAt)

    const manualRes = await client
      .post(`/admin/pelanggan/${customer.id}/ingatkan-manual`)
      .loginAs(owner)
      .withCsrfToken()
    manualRes.assertStatus(200)

    const logs = await ActivityLog.query()
      .where('user_id', owner.id)
      .where('category', ActivityCategory.ACCOUNT)
      .where('action', 'customer.come_back_reminder')
    assert.isAtLeast(logs.length, 2)
  })

  test('D118 (3): customer password reset redirects to /admin/pelanggan', async ({ client }) => {
    const owner = await User.findByOrFail('role', Role.ADMIN)
    const customer = await User.query()
      .where('role', Role.CUSTOMER)
      .where('is_active', true)
      .firstOrFail()

    const res = await client
      .post('/admin/pelanggan/reset-kata-sandi')
      .header('Referer', '/admin/pelanggan')
      .loginAs(owner)
      .withCsrfToken()
      .json({ phone: customer.phone })
      .redirects(0)
    res.assertStatus(302)
    res.assertHeader('location', '/admin/pelanggan')
  })

  test('GET /admin/pelanggan respects per=10|25|50 and falls back to 25 for invalid values (D165)', async ({
    client,
    assert,
  }) => {
    const owner = await User.findByOrFail('role', Role.ADMIN)
    for (let i = 1; i <= 14; i++) {
      await User.create({
        fullName: `Pelanggan Per ${String(i).padStart(2, '0')}`,
        phone: `628127700${String(i).padStart(4, '0')}`,
        password: 'password123',
        role: Role.CUSTOMER,
        isActive: true,
      })
    }

    const per10 = await client.get('/admin/pelanggan?per=10').loginAs(owner).withInertia()
    per10.assertStatus(200)
    const p10 = (per10.inertiaProps as any).customers
    assert.equal(p10.meta.perPage, 10)
    assert.lengthOf(p10.items, 10)
    assert.isAtLeast(p10.meta.lastPage, 2)

    const invalid = await client.get('/admin/pelanggan?per=999').loginAs(owner).withInertia()
    invalid.assertStatus(200)
    const pInvalid = (invalid.inertiaProps as any).customers
    assert.equal(pInvalid.meta.perPage, 25)
  })
})
