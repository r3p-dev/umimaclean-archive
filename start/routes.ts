import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'
import app from '@adonisjs/core/services/app'
import router from '@adonisjs/core/services/router'
import transmit from '@adonisjs/transmit/services/main'
import { areaCheckThrottle, placeThrottle } from '#start/limiter'

transmit.registerRoutes()

router.get('/', [controllers.Home, 'index']).as('home')
router.get('/area/cek', [controllers.AreaCheck, 'show']).as('area.check').use(areaCheckThrottle)
router.on('/syarat').renderInertia('legal/terms', {}).as('legal.terms')
router.on('/privasi').renderInertia('legal/privacy', {}).as('legal.privacy')
router.get('/robots.txt', [controllers.Seo, 'robots'])
router.get('/sitemap.xml', [controllers.Seo, 'sitemap'])
router.post('/webhooks/payment', [controllers.PaymentWebhooks, 'handle']).as('webhooks.payment')

router.get('/lacak', [controllers.OrderTracking, 'create']).as('guest.track')
router.post('/lacak', [controllers.OrderTracking, 'store']).as('guest.track.submit')
router
  .group(() => {
    router.get('/pesanan/:id', [controllers.OrderTracking, 'show']).as('customer.orders.show')
    router
      .post('/pesanan/:id/unlock', [controllers.OrderTracking, 'unlock'])
      .as('customer.orders.unlock')
    router.get('/pesanan/:id/bayar', [controllers.Payments, 'show']).as('customer.orders.pay')
    router
      .post('/pesanan/:id/bayar', [controllers.Payments, 'createQris'])
      .as('customer.orders.pay.qris')
    router
      .get('/pesanan/:id/struk', [controllers.Payments, 'receipt'])
      .as('customer.orders.receipt')
  })
  .where('id', router.matchers.number())

router
  .group(() => {
    router.get('/masuk', [controllers.Session, 'create']).as('session.create')
    router.post('/masuk', [controllers.Session, 'store']).as('session.store')

    router.get('/staf/masuk', [controllers.Session, 'createStaff']).as('session.createStaff')
    router.post('/staf/masuk', [controllers.Session, 'storeStaff']).as('session.storeStaff')

    router.get('/daftar', [controllers.Registration, 'create']).as('register.create')
    router.post('/daftar', [controllers.Registration, 'store']).as('register.store')

    router
      .get('/lupa-kata-sandi', [controllers.PasswordReset, 'create'])
      .as('password_reset.create')
    router.post('/lupa-kata-sandi', [controllers.PasswordReset, 'store']).as('password_reset.store')

    router.get('/kata-sandi-baru', [controllers.PasswordReset, 'edit']).as('password_reset.edit')
    router
      .post('/kata-sandi-baru', [controllers.PasswordReset, 'update'])
      .as('password_reset.update')
  })
  .use(middleware.guest())

// Every OTP purpose: sign-up and password reset as a guest, phone change while signed in (CUST-13).
router.get('/verifikasi', [controllers.Otp, 'show']).as('otp.show')
router.post('/verifikasi', [controllers.Otp, 'verify']).as('otp.verify')
router.post('/verifikasi/kirim-ulang', [controllers.Otp, 'resend']).as('otp.resend')

router
  .group(() => {
    router.post('/keluar', [controllers.Session, 'destroy']).as('session.destroy')
    router
      .put('/akun/kata-sandi', [controllers.AccountSecurity, 'updatePassword'])
      .as('account_security.update_password')
    // Every signed-in role places pins: customers on addresses, staff on walk-in deliveries (AREA-4).
    router
      .get('/area/cek-titik', [controllers.AreaCheck, 'showPoint'])
      .as('area.check_point')
      .use(areaCheckThrottle)
    router.get('/tempat', [controllers.Places, 'index']).as('places.index').use(placeThrottle)
  })
  .use(middleware.auth())

// Open to guests too: the controller checks who may see the photo's order (PHOTO-2).
router
  .get('/foto-bukti/:id', [controllers.ProofPhotos, 'show'])
  .where('id', router.matchers.number())
  .as('proof_photos.show')

router
  .group(() => {
    router.get('/beranda', [controllers.Orders, 'home']).as('customer.home')
    router.get('/pesan', [controllers.Orders, 'create']).as('customer.orders.create')
    router.post('/pesan', [controllers.Orders, 'storeDraft']).as('customer.orders.draft')
    router.get('/pesan/konfirmasi', [controllers.Orders, 'confirm']).as('customer.orders.confirm')
    router.post('/pesan/konfirmasi', [controllers.Orders, 'store']).as('customer.orders.store')
    router.get('/pesanan', [controllers.Orders, 'index']).as('customer.orders.index')
    router
      .post('/pesanan/:id/batal', [controllers.Orders, 'cancel'])
      .where('id', router.matchers.number())
      .as('customer.orders.cancel')
    router.get('/profil', [controllers.Profile, 'show']).as('customer.profile.show')
    router.get('/profil/ubah', [controllers.Profile, 'edit']).as('customer.profile.edit')
    router.put('/profil', [controllers.Profile, 'update']).as('customer.profile.update')
    router.get('/profil/nomor', [controllers.PhoneChange, 'edit']).as('customer.phone.edit')
    router.post('/profil/nomor', [controllers.PhoneChange, 'store']).as('customer.phone.store')
    router
      .get('/profil/kata-sandi', [controllers.AccountSecurity, 'editPassword'])
      .as('customer.password.edit')
    router.get('/profil/alamat', [controllers.Addresses, 'index']).as('customer.addresses.index')
    router
      .get('/profil/alamat/baru', [controllers.Addresses, 'create'])
      .as('customer.addresses.create')
    router.post('/profil/alamat', [controllers.Addresses, 'store']).as('customer.addresses.store')
    router
      .group(() => {
        router
          .get('/profil/alamat/:id/ubah', [controllers.Addresses, 'edit'])
          .as('customer.addresses.edit')
        router
          .put('/profil/alamat/:id', [controllers.Addresses, 'update'])
          .as('customer.addresses.update')
        router
          .post('/profil/alamat/:id/utama', [controllers.Addresses, 'makePrimary'])
          .as('customer.addresses.primary')
        router
          .delete('/profil/alamat/:id', [controllers.Addresses, 'destroy'])
          .as('customer.addresses.destroy')
      })
      .where('id', router.matchers.number())
  })
  .use(middleware.customer())

router
  .group(() => {
    router.get('/staf', [controllers.Trips, 'home']).as('staff.home')
    router.get('/staf/jemput', [controllers.Trips, 'pickupIndex']).as('staff.pickup.index')
    router.get('/staf/jemput/tugas', [controllers.Trips, 'pickupActive']).as('staff.pickup.active')
    router
      .post('/staf/jemput/:id/mulai', [controllers.Trips, 'startPickup'])
      .where('id', router.matchers.number())
      .as('staff.pickup.start')
    router
      .post('/staf/jemput/:id/tiba', [controllers.Trips, 'arrivedPickup'])
      .where('id', router.matchers.number())
      .as('staff.pickup.arrived')
    router
      .post('/staf/jemput/:id/selesai', [controllers.Trips, 'finishPickup'])
      .where('id', router.matchers.number())
      .as('staff.pickup.finish')
    router
      .post('/staf/jemput/:id/lewati', [controllers.Trips, 'skipPickup'])
      .where('id', router.matchers.number())
      .as('staff.pickup.skip')
    router.get('/staf/antar', [controllers.Trips, 'deliveryIndex']).as('staff.delivery.index')
    router
      .get('/staf/antar/tugas', [controllers.Trips, 'deliveryActive'])
      .as('staff.delivery.active')
    router
      .post('/staf/antar/:id/mulai', [controllers.Trips, 'startDelivery'])
      .where('id', router.matchers.number())
      .as('staff.delivery.start')
    router
      .post('/staf/antar/:id/tiba', [controllers.Trips, 'arrivedDelivery'])
      .where('id', router.matchers.number())
      .as('staff.delivery.arrived')
    router
      .post('/staf/antar/:id/selesai', [controllers.Trips, 'finishDelivery'])
      .where('id', router.matchers.number())
      .as('staff.delivery.finish')
    router
      .post('/staf/antar/:id/lewati', [controllers.Trips, 'skipDelivery'])
      .where('id', router.matchers.number())
      .as('staff.delivery.skip')
    router.get('/staf/proses', [controllers.Workshop, 'index']).as('staff.process.index')
    router
      .post('/staf/proses/:id/periksa/mulai', [controllers.Workshop, 'startInspection'])
      .where('id', router.matchers.number())
      .as('staff.process.inspect.start')
    router
      .get('/staf/proses/:id/periksa', [controllers.Workshop, 'showInspection'])
      .where('id', router.matchers.number())
      .as('staff.process.inspect')
    router
      .post('/staf/proses/:id/periksa', [controllers.Workshop, 'saveInspection'])
      .where('id', router.matchers.number())
      .as('staff.process.inspect.save')
    router
      .get('/staf/proses/:id/cuci', [controllers.Workshop, 'showWashing'])
      .where('id', router.matchers.number())
      .as('staff.process.wash')
    router
      .post('/staf/proses/:id/cuci', [controllers.Workshop, 'finishWashing'])
      .where('id', router.matchers.number())
      .as('staff.process.wash.finish')
    router
      .post('/staf/proses/:id/serahkan', [controllers.Workshop, 'handOver'])
      .where('id', router.matchers.number())
      .as('staff.process.handover')
    router
      .post('/staf/proses/:id/tunai', [controllers.CounterPayments, 'store'])
      .where('id', router.matchers.number())
      .as('staff.process.cash')
    router
      .get('/staf/cetak/:id/label', [controllers.Workshop, 'printLabel'])
      .where('id', router.matchers.number())
      .as('staff.print.label')
    router
      .get('/staf/cetak/:id/struk', [controllers.Workshop, 'printReceipt'])
      .where('id', router.matchers.number())
      .as('staff.print.receipt')
    router.get('/staf/transaksi', [controllers.WalkInOrders, 'create']).as('staff.walkin.create')
    router
      .get('/staf/transaksi/cari-pelanggan', [controllers.WalkInOrders, 'lookupCustomer'])
      .as('staff.walkin.lookup')
    router.post('/staf/transaksi', [controllers.WalkInOrders, 'store']).as('staff.walkin.store')
    router
      .get('/staf/transaksi/:id/bayar', [controllers.CounterPayments, 'show'])
      .where('id', router.matchers.number())
      .as('staff.walkin.pay')
    router
      .post('/staf/transaksi/:id/bayar/tunai', [controllers.CounterPayments, 'storeWalkInCash'])
      .where('id', router.matchers.number())
      .as('staff.walkin.pay.cash')
    router
      .post('/staf/transaksi/:id/bayar/qris', [controllers.CounterPayments, 'createQris'])
      .where('id', router.matchers.number())
      .as('staff.walkin.pay.qris')
    router.get('/staf/riwayat', [controllers.StaffHistory, 'index']).as('staff.history')
    router.get('/staf/profil', [controllers.Profile, 'show']).as('staff.profile')
    router.get('/staf/profil/ubah', [controllers.Profile, 'edit']).as('staff.profile.edit')
    router.put('/staf/profil', [controllers.Profile, 'update']).as('staff.profile.update')
    router.get('/staf/profil/nomor', [controllers.PhoneChange, 'edit']).as('staff.phone.edit')
    router.post('/staf/profil/nomor', [controllers.PhoneChange, 'store']).as('staff.phone.store')
    router
      .get('/staf/profil/kata-sandi', [controllers.AccountSecurity, 'editPassword'])
      .as('staff.password.edit')
  })
  .use(middleware.staff())

router
  .group(() => {
    router.get('/admin', [controllers.OwnerSummary, 'index']).as('admin.home')
    router.get('/admin/laporan', [controllers.Reports, 'index']).as('admin.reports.index')
    router
      .post('/admin/laporan/biaya', [controllers.Reports, 'storeCost'])
      .as('admin.reports.costs.store')
    router
      .put('/admin/laporan/biaya/:id', [controllers.Reports, 'updateCost'])
      .where('id', router.matchers.number())
      .as('admin.reports.costs.update')
    router
      .delete('/admin/laporan/biaya/:id', [controllers.Reports, 'destroyCost'])
      .where('id', router.matchers.number())
      .as('admin.reports.costs.destroy')
    router.get('/admin/ekspor/pesanan', [controllers.Exports, 'orders']).as('admin.exports.orders')
    router
      .get('/admin/ekspor/pelanggan', [controllers.Exports, 'customers'])
      .as('admin.exports.customers')
    router
      .get('/admin/ekspor/laporan', [controllers.Exports, 'reports'])
      .as('admin.exports.reports')
    router
      .get('/admin/ekspor/aktivitas', [controllers.Exports, 'activity'])
      .as('admin.exports.activity')
    router.get('/admin/aktivitas', [controllers.ActivityLogs, 'index']).as('admin.activity.index')
    router.get('/admin/pesanan', [controllers.OwnerOrders, 'index']).as('admin.orders.index')
    router
      .post('/admin/pesanan/batal-massal', [controllers.OwnerOrders, 'bulkCancel'])
      .as('admin.orders.bulk_cancel')
    router
      .post('/admin/pesanan/pindah-massal', [controllers.OwnerOrders, 'bulkMove'])
      .as('admin.orders.bulk_move')
    router
      .get('/admin/pesanan/:id', [controllers.OwnerOrders, 'show'])
      .where('id', router.matchers.number())
      .as('admin.orders.show')
    router
      .post('/admin/pesanan/:id/batal', [controllers.OwnerOrders, 'cancel'])
      .where('id', router.matchers.number())
      .as('admin.orders.cancel')
    router
      .post('/admin/pesanan/:orderId/pembayaran/:id/koreksi', [
        controllers.OwnerOrders,
        'correctPayment',
      ])
      .where('orderId', router.matchers.number())
      .where('id', router.matchers.number())
      .as('admin.orders.payments.correct')

    router
      .get('/admin/rekonsiliasi', [controllers.PaymentReconciliation, 'index'])
      .as('admin.reconciliation.index')
    router
      .post('/admin/rekonsiliasi/:id/cek-ulang', [controllers.PaymentReconciliation, 'recheck'])
      .where('id', router.matchers.number())
      .as('admin.reconciliation.recheck')
    router
      .post('/admin/rekonsiliasi/:id/lanjutkan', [controllers.PaymentReconciliation, 'advance'])
      .where('id', router.matchers.number())
      .as('admin.reconciliation.advance')
    router
      .post('/admin/rekonsiliasi/:id/refund', [controllers.PaymentReconciliation, 'markRefunded'])
      .where('id', router.matchers.number())
      .as('admin.reconciliation.refund')
    router
      .post('/admin/rekonsiliasi/:id/selisih', [
        controllers.PaymentReconciliation,
        'resolveMismatch',
      ])
      .where('id', router.matchers.number())
      .as('admin.reconciliation.mismatch')
    router
      .post('/admin/rekonsiliasi/:id/coba-batal', [
        controllers.PaymentReconciliation,
        'retryCancel',
      ])
      .where('id', router.matchers.number())
      .as('admin.reconciliation.retry_cancel')
    router
      .post('/admin/rekonsiliasi/:id/tandai-selesai', [
        controllers.PaymentReconciliation,
        'markHandled',
      ])
      .where('id', router.matchers.number())
      .as('admin.reconciliation.handled')
    router.get('/admin/pelanggan', [controllers.Customers, 'index']).as('admin.customers.index')
    router
      .post('/admin/pelanggan/ingatkan/pratinjau', [controllers.Customers, 'previewReminders'])
      .as('admin.customers.remind_preview')
    router
      .post('/admin/pelanggan/ingatkan', [controllers.Customers, 'sendReminders'])
      .as('admin.customers.remind')
    router
      .post('/admin/pelanggan/:id/ingatkan-manual', [controllers.Customers, 'recordManualReminder'])
      .where('id', router.matchers.number())
      .as('admin.customers.remind_manual')
    router
      .post('/admin/pelanggan/reset-kata-sandi', [controllers.AdminCustomerPassword, 'store'])
      .as('admin.customers.reset_password')
    router.get('/admin/profil', [controllers.Profile, 'show']).as('admin.profile')
    router.get('/admin/profil/ubah', [controllers.Profile, 'edit']).as('admin.profile.edit')
    router.put('/admin/profil', [controllers.Profile, 'update']).as('admin.profile.update')
    router.get('/admin/profil/nomor', [controllers.PhoneChange, 'edit']).as('admin.phone.edit')
    router.post('/admin/profil/nomor', [controllers.PhoneChange, 'store']).as('admin.phone.store')
    router
      .get('/admin/profil/kata-sandi', [controllers.AccountSecurity, 'editPassword'])
      .as('admin.password.edit')
    router.get('/admin/layanan', [controllers.Services, 'index']).as('admin.services.index')
    router.post('/admin/layanan', [controllers.Services, 'store']).as('admin.services.store')
    router.put('/admin/layanan/:id', [controllers.Services, 'update']).as('admin.services.update')
    router
      .patch('/admin/layanan/:id/toggle', [controllers.Services, 'toggleActive'])
      .as('admin.services.toggle')
    router
      .post('/admin/layanan/bulk-toggle', [controllers.Services, 'bulkToggleActive'])
      .as('admin.services.bulk_toggle')
    router
      .delete('/admin/layanan/:id', [controllers.Services, 'destroy'])
      .as('admin.services.destroy')

    router.get('/admin/pengaturan', [controllers.StaffAccounts, 'index']).as('admin.settings.index')
    router
      .post('/admin/pengaturan/staf', [controllers.StaffAccounts, 'store'])
      .as('admin.settings.staff.store')
    router
      .put('/admin/pengaturan/staf/:id', [controllers.StaffAccounts, 'update'])
      .where('id', router.matchers.number())
      .as('admin.settings.staff.update')
    router
      .post('/admin/pengaturan/staf/:id/reset-kata-sandi', [
        controllers.StaffAccounts,
        'resetPassword',
      ])
      .where('id', router.matchers.number())
      .as('admin.settings.staff.reset_password')
    router
      .put('/admin/pengaturan/staf/:id/nomor', [controllers.StaffAccounts, 'changePhone'])
      .where('id', router.matchers.number())
      .as('admin.settings.staff.change_phone')
    router
      .patch('/admin/pengaturan/staf/:id/toggle', [controllers.StaffAccounts, 'toggleActive'])
      .where('id', router.matchers.number())
      .as('admin.settings.staff.toggle')
    router
      .get('/admin/pengaturan/toko', [controllers.StoreSettings, 'index'])
      .as('admin.settings.store')
    router
      .put('/admin/pengaturan/toko', [controllers.StoreSettings, 'update'])
      .as('admin.settings.store.update')
    router
      .get('/admin/pengaturan/slot', [controllers.PickupSlots, 'index'])
      .as('admin.settings.slots')
    router
      .put('/admin/pengaturan/slot/:weekday', [controllers.PickupSlots, 'update'])
      .where('weekday', router.matchers.number())
      .as('admin.settings.slots.update')
    router
      .post('/admin/pengaturan/slot/:weekday/salin', [controllers.PickupSlots, 'copy'])
      .where('weekday', router.matchers.number())
      .as('admin.settings.slots.copy')
    router
      .put('/admin/pengaturan/jam', [controllers.StoreSettings, 'updateHours'])
      .as('admin.settings.hours.update')
    router
      .put('/admin/pengaturan/pembayaran', [controllers.StoreSettings, 'updatePaymentMethods'])
      .as('admin.settings.payment_methods.update')
    router
      .put('/admin/pengaturan/pelanggan-tidak-aktif', [
        controllers.StoreSettings,
        'updateInactiveCustomerDays',
      ])
      .as('admin.settings.inactive_days.update')

    router
      .get('/admin/pengaturan/area', [controllers.ServiceAreas, 'index'])
      .as('admin.areas.index')
    router
      .patch('/admin/pengaturan/area/:id/toggle', [controllers.ServiceAreas, 'toggleActive'])
      .as('admin.areas.toggle')
  })
  .use(middleware.admin())

// Previews of the page templates and error pages that have no real page yet; never in production.
if (!app.inProduction) {
  router
    .group(() => {
      router.on('/alur').renderInertia('customer/flow_template_preview', {})
      router.on('/cetak').renderInertia('staff/print_template_preview', {})
      router.on('/404').renderInertia('errors/not_found', {})
      router.on('/500').renderInertia('errors/server_error', {})
      router.on('/og').renderInertia('og_image', {})
    })
    .prefix('/_preview')
}
