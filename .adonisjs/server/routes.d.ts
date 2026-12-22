import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'event_stream': { paramsTuple?: []; params?: {} }
    'subscribe': { paramsTuple?: []; params?: {} }
    'unsubscribe': { paramsTuple?: []; params?: {} }
    'home': { paramsTuple?: []; params?: {} }
    'area.check': { paramsTuple?: []; params?: {} }
    'legal.terms': { paramsTuple?: []; params?: {} }
    'legal.privacy': { paramsTuple?: []; params?: {} }
    'seo.robots': { paramsTuple?: []; params?: {} }
    'seo.sitemap': { paramsTuple?: []; params?: {} }
    'webhooks.payment': { paramsTuple?: []; params?: {} }
    'guest.track': { paramsTuple?: []; params?: {} }
    'guest.track.submit': { paramsTuple?: []; params?: {} }
    'customer.orders.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.orders.unlock': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.orders.pay': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.orders.pay.qris': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.orders.receipt': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'session.create': { paramsTuple?: []; params?: {} }
    'session.store': { paramsTuple?: []; params?: {} }
    'session.createStaff': { paramsTuple?: []; params?: {} }
    'session.storeStaff': { paramsTuple?: []; params?: {} }
    'register.create': { paramsTuple?: []; params?: {} }
    'register.store': { paramsTuple?: []; params?: {} }
    'password_reset.create': { paramsTuple?: []; params?: {} }
    'password_reset.store': { paramsTuple?: []; params?: {} }
    'password_reset.edit': { paramsTuple?: []; params?: {} }
    'password_reset.update': { paramsTuple?: []; params?: {} }
    'otp.show': { paramsTuple?: []; params?: {} }
    'otp.verify': { paramsTuple?: []; params?: {} }
    'otp.resend': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
    'account_security.update_password': { paramsTuple?: []; params?: {} }
    'area.check_point': { paramsTuple?: []; params?: {} }
    'places.index': { paramsTuple?: []; params?: {} }
    'proof_photos.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.home': { paramsTuple?: []; params?: {} }
    'customer.orders.create': { paramsTuple?: []; params?: {} }
    'customer.orders.draft': { paramsTuple?: []; params?: {} }
    'customer.orders.confirm': { paramsTuple?: []; params?: {} }
    'customer.orders.store': { paramsTuple?: []; params?: {} }
    'customer.orders.index': { paramsTuple?: []; params?: {} }
    'customer.orders.cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.profile.show': { paramsTuple?: []; params?: {} }
    'customer.profile.edit': { paramsTuple?: []; params?: {} }
    'customer.profile.update': { paramsTuple?: []; params?: {} }
    'customer.phone.edit': { paramsTuple?: []; params?: {} }
    'customer.phone.store': { paramsTuple?: []; params?: {} }
    'customer.password.edit': { paramsTuple?: []; params?: {} }
    'customer.addresses.index': { paramsTuple?: []; params?: {} }
    'customer.addresses.create': { paramsTuple?: []; params?: {} }
    'customer.addresses.store': { paramsTuple?: []; params?: {} }
    'customer.addresses.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.addresses.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.addresses.primary': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.addresses.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.home': { paramsTuple?: []; params?: {} }
    'staff.pickup.index': { paramsTuple?: []; params?: {} }
    'staff.pickup.active': { paramsTuple?: []; params?: {} }
    'staff.pickup.start': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.pickup.arrived': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.pickup.finish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.pickup.skip': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.delivery.index': { paramsTuple?: []; params?: {} }
    'staff.delivery.active': { paramsTuple?: []; params?: {} }
    'staff.delivery.start': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.delivery.arrived': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.delivery.finish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.delivery.skip': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.process.index': { paramsTuple?: []; params?: {} }
    'staff.process.inspect.start': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.process.inspect': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.process.inspect.save': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.process.wash': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.process.wash.finish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.process.handover': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.process.cash': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.print.label': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.print.receipt': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.walkin.create': { paramsTuple?: []; params?: {} }
    'staff.walkin.lookup': { paramsTuple?: []; params?: {} }
    'staff.walkin.store': { paramsTuple?: []; params?: {} }
    'staff.walkin.pay': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.walkin.pay.cash': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.walkin.pay.qris': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.history': { paramsTuple?: []; params?: {} }
    'staff.profile': { paramsTuple?: []; params?: {} }
    'staff.profile.edit': { paramsTuple?: []; params?: {} }
    'staff.profile.update': { paramsTuple?: []; params?: {} }
    'staff.phone.edit': { paramsTuple?: []; params?: {} }
    'staff.phone.store': { paramsTuple?: []; params?: {} }
    'staff.password.edit': { paramsTuple?: []; params?: {} }
    'admin.home': { paramsTuple?: []; params?: {} }
    'admin.reports.index': { paramsTuple?: []; params?: {} }
    'admin.reports.costs.store': { paramsTuple?: []; params?: {} }
    'admin.reports.costs.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.reports.costs.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.exports.orders': { paramsTuple?: []; params?: {} }
    'admin.exports.customers': { paramsTuple?: []; params?: {} }
    'admin.exports.reports': { paramsTuple?: []; params?: {} }
    'admin.exports.activity': { paramsTuple?: []; params?: {} }
    'admin.activity.index': { paramsTuple?: []; params?: {} }
    'admin.orders.index': { paramsTuple?: []; params?: {} }
    'admin.orders.bulk_cancel': { paramsTuple?: []; params?: {} }
    'admin.orders.bulk_move': { paramsTuple?: []; params?: {} }
    'admin.orders.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.orders.cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.orders.payments.correct': { paramsTuple: [ParamValue,ParamValue]; params: {'orderId': ParamValue,'id': ParamValue} }
    'admin.reconciliation.index': { paramsTuple?: []; params?: {} }
    'admin.reconciliation.recheck': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.reconciliation.advance': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.reconciliation.refund': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.reconciliation.mismatch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.reconciliation.retry_cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.reconciliation.handled': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.customers.index': { paramsTuple?: []; params?: {} }
    'admin.customers.remind_preview': { paramsTuple?: []; params?: {} }
    'admin.customers.remind': { paramsTuple?: []; params?: {} }
    'admin.customers.remind_manual': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.customers.reset_password': { paramsTuple?: []; params?: {} }
    'admin.profile': { paramsTuple?: []; params?: {} }
    'admin.profile.edit': { paramsTuple?: []; params?: {} }
    'admin.profile.update': { paramsTuple?: []; params?: {} }
    'admin.phone.edit': { paramsTuple?: []; params?: {} }
    'admin.phone.store': { paramsTuple?: []; params?: {} }
    'admin.password.edit': { paramsTuple?: []; params?: {} }
    'admin.services.index': { paramsTuple?: []; params?: {} }
    'admin.services.store': { paramsTuple?: []; params?: {} }
    'admin.services.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.services.toggle': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.services.bulk_toggle': { paramsTuple?: []; params?: {} }
    'admin.services.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.settings.index': { paramsTuple?: []; params?: {} }
    'admin.settings.staff.store': { paramsTuple?: []; params?: {} }
    'admin.settings.staff.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.settings.staff.reset_password': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.settings.staff.change_phone': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.settings.staff.toggle': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.settings.store': { paramsTuple?: []; params?: {} }
    'admin.settings.store.update': { paramsTuple?: []; params?: {} }
    'admin.settings.slots': { paramsTuple?: []; params?: {} }
    'admin.settings.slots.update': { paramsTuple: [ParamValue]; params: {'weekday': ParamValue} }
    'admin.settings.slots.copy': { paramsTuple: [ParamValue]; params: {'weekday': ParamValue} }
    'admin.settings.hours.update': { paramsTuple?: []; params?: {} }
    'admin.settings.payment_methods.update': { paramsTuple?: []; params?: {} }
    'admin.settings.inactive_days.update': { paramsTuple?: []; params?: {} }
    'admin.areas.index': { paramsTuple?: []; params?: {} }
    'admin.areas.toggle': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  GET: {
    'event_stream': { paramsTuple?: []; params?: {} }
    'home': { paramsTuple?: []; params?: {} }
    'area.check': { paramsTuple?: []; params?: {} }
    'legal.terms': { paramsTuple?: []; params?: {} }
    'legal.privacy': { paramsTuple?: []; params?: {} }
    'seo.robots': { paramsTuple?: []; params?: {} }
    'seo.sitemap': { paramsTuple?: []; params?: {} }
    'guest.track': { paramsTuple?: []; params?: {} }
    'customer.orders.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.orders.pay': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.orders.receipt': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'session.create': { paramsTuple?: []; params?: {} }
    'session.createStaff': { paramsTuple?: []; params?: {} }
    'register.create': { paramsTuple?: []; params?: {} }
    'password_reset.create': { paramsTuple?: []; params?: {} }
    'password_reset.edit': { paramsTuple?: []; params?: {} }
    'otp.show': { paramsTuple?: []; params?: {} }
    'area.check_point': { paramsTuple?: []; params?: {} }
    'places.index': { paramsTuple?: []; params?: {} }
    'proof_photos.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.home': { paramsTuple?: []; params?: {} }
    'customer.orders.create': { paramsTuple?: []; params?: {} }
    'customer.orders.confirm': { paramsTuple?: []; params?: {} }
    'customer.orders.index': { paramsTuple?: []; params?: {} }
    'customer.profile.show': { paramsTuple?: []; params?: {} }
    'customer.profile.edit': { paramsTuple?: []; params?: {} }
    'customer.phone.edit': { paramsTuple?: []; params?: {} }
    'customer.password.edit': { paramsTuple?: []; params?: {} }
    'customer.addresses.index': { paramsTuple?: []; params?: {} }
    'customer.addresses.create': { paramsTuple?: []; params?: {} }
    'customer.addresses.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.home': { paramsTuple?: []; params?: {} }
    'staff.pickup.index': { paramsTuple?: []; params?: {} }
    'staff.pickup.active': { paramsTuple?: []; params?: {} }
    'staff.delivery.index': { paramsTuple?: []; params?: {} }
    'staff.delivery.active': { paramsTuple?: []; params?: {} }
    'staff.process.index': { paramsTuple?: []; params?: {} }
    'staff.process.inspect': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.process.wash': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.print.label': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.print.receipt': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.walkin.create': { paramsTuple?: []; params?: {} }
    'staff.walkin.lookup': { paramsTuple?: []; params?: {} }
    'staff.walkin.pay': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.history': { paramsTuple?: []; params?: {} }
    'staff.profile': { paramsTuple?: []; params?: {} }
    'staff.profile.edit': { paramsTuple?: []; params?: {} }
    'staff.phone.edit': { paramsTuple?: []; params?: {} }
    'staff.password.edit': { paramsTuple?: []; params?: {} }
    'admin.home': { paramsTuple?: []; params?: {} }
    'admin.reports.index': { paramsTuple?: []; params?: {} }
    'admin.exports.orders': { paramsTuple?: []; params?: {} }
    'admin.exports.customers': { paramsTuple?: []; params?: {} }
    'admin.exports.reports': { paramsTuple?: []; params?: {} }
    'admin.exports.activity': { paramsTuple?: []; params?: {} }
    'admin.activity.index': { paramsTuple?: []; params?: {} }
    'admin.orders.index': { paramsTuple?: []; params?: {} }
    'admin.orders.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.reconciliation.index': { paramsTuple?: []; params?: {} }
    'admin.customers.index': { paramsTuple?: []; params?: {} }
    'admin.profile': { paramsTuple?: []; params?: {} }
    'admin.profile.edit': { paramsTuple?: []; params?: {} }
    'admin.phone.edit': { paramsTuple?: []; params?: {} }
    'admin.password.edit': { paramsTuple?: []; params?: {} }
    'admin.services.index': { paramsTuple?: []; params?: {} }
    'admin.settings.index': { paramsTuple?: []; params?: {} }
    'admin.settings.store': { paramsTuple?: []; params?: {} }
    'admin.settings.slots': { paramsTuple?: []; params?: {} }
    'admin.areas.index': { paramsTuple?: []; params?: {} }
  }
  HEAD: {
    'event_stream': { paramsTuple?: []; params?: {} }
    'home': { paramsTuple?: []; params?: {} }
    'area.check': { paramsTuple?: []; params?: {} }
    'legal.terms': { paramsTuple?: []; params?: {} }
    'legal.privacy': { paramsTuple?: []; params?: {} }
    'seo.robots': { paramsTuple?: []; params?: {} }
    'seo.sitemap': { paramsTuple?: []; params?: {} }
    'guest.track': { paramsTuple?: []; params?: {} }
    'customer.orders.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.orders.pay': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.orders.receipt': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'session.create': { paramsTuple?: []; params?: {} }
    'session.createStaff': { paramsTuple?: []; params?: {} }
    'register.create': { paramsTuple?: []; params?: {} }
    'password_reset.create': { paramsTuple?: []; params?: {} }
    'password_reset.edit': { paramsTuple?: []; params?: {} }
    'otp.show': { paramsTuple?: []; params?: {} }
    'area.check_point': { paramsTuple?: []; params?: {} }
    'places.index': { paramsTuple?: []; params?: {} }
    'proof_photos.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.home': { paramsTuple?: []; params?: {} }
    'customer.orders.create': { paramsTuple?: []; params?: {} }
    'customer.orders.confirm': { paramsTuple?: []; params?: {} }
    'customer.orders.index': { paramsTuple?: []; params?: {} }
    'customer.profile.show': { paramsTuple?: []; params?: {} }
    'customer.profile.edit': { paramsTuple?: []; params?: {} }
    'customer.phone.edit': { paramsTuple?: []; params?: {} }
    'customer.password.edit': { paramsTuple?: []; params?: {} }
    'customer.addresses.index': { paramsTuple?: []; params?: {} }
    'customer.addresses.create': { paramsTuple?: []; params?: {} }
    'customer.addresses.edit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.home': { paramsTuple?: []; params?: {} }
    'staff.pickup.index': { paramsTuple?: []; params?: {} }
    'staff.pickup.active': { paramsTuple?: []; params?: {} }
    'staff.delivery.index': { paramsTuple?: []; params?: {} }
    'staff.delivery.active': { paramsTuple?: []; params?: {} }
    'staff.process.index': { paramsTuple?: []; params?: {} }
    'staff.process.inspect': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.process.wash': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.print.label': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.print.receipt': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.walkin.create': { paramsTuple?: []; params?: {} }
    'staff.walkin.lookup': { paramsTuple?: []; params?: {} }
    'staff.walkin.pay': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.history': { paramsTuple?: []; params?: {} }
    'staff.profile': { paramsTuple?: []; params?: {} }
    'staff.profile.edit': { paramsTuple?: []; params?: {} }
    'staff.phone.edit': { paramsTuple?: []; params?: {} }
    'staff.password.edit': { paramsTuple?: []; params?: {} }
    'admin.home': { paramsTuple?: []; params?: {} }
    'admin.reports.index': { paramsTuple?: []; params?: {} }
    'admin.exports.orders': { paramsTuple?: []; params?: {} }
    'admin.exports.customers': { paramsTuple?: []; params?: {} }
    'admin.exports.reports': { paramsTuple?: []; params?: {} }
    'admin.exports.activity': { paramsTuple?: []; params?: {} }
    'admin.activity.index': { paramsTuple?: []; params?: {} }
    'admin.orders.index': { paramsTuple?: []; params?: {} }
    'admin.orders.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.reconciliation.index': { paramsTuple?: []; params?: {} }
    'admin.customers.index': { paramsTuple?: []; params?: {} }
    'admin.profile': { paramsTuple?: []; params?: {} }
    'admin.profile.edit': { paramsTuple?: []; params?: {} }
    'admin.phone.edit': { paramsTuple?: []; params?: {} }
    'admin.password.edit': { paramsTuple?: []; params?: {} }
    'admin.services.index': { paramsTuple?: []; params?: {} }
    'admin.settings.index': { paramsTuple?: []; params?: {} }
    'admin.settings.store': { paramsTuple?: []; params?: {} }
    'admin.settings.slots': { paramsTuple?: []; params?: {} }
    'admin.areas.index': { paramsTuple?: []; params?: {} }
  }
  POST: {
    'subscribe': { paramsTuple?: []; params?: {} }
    'unsubscribe': { paramsTuple?: []; params?: {} }
    'webhooks.payment': { paramsTuple?: []; params?: {} }
    'guest.track.submit': { paramsTuple?: []; params?: {} }
    'customer.orders.unlock': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.orders.pay.qris': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'session.store': { paramsTuple?: []; params?: {} }
    'session.storeStaff': { paramsTuple?: []; params?: {} }
    'register.store': { paramsTuple?: []; params?: {} }
    'password_reset.store': { paramsTuple?: []; params?: {} }
    'password_reset.update': { paramsTuple?: []; params?: {} }
    'otp.verify': { paramsTuple?: []; params?: {} }
    'otp.resend': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
    'customer.orders.draft': { paramsTuple?: []; params?: {} }
    'customer.orders.store': { paramsTuple?: []; params?: {} }
    'customer.orders.cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer.phone.store': { paramsTuple?: []; params?: {} }
    'customer.addresses.store': { paramsTuple?: []; params?: {} }
    'customer.addresses.primary': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.pickup.start': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.pickup.arrived': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.pickup.finish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.pickup.skip': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.delivery.start': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.delivery.arrived': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.delivery.finish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.delivery.skip': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.process.inspect.start': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.process.inspect.save': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.process.wash.finish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.process.handover': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.process.cash': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.walkin.store': { paramsTuple?: []; params?: {} }
    'staff.walkin.pay.cash': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.walkin.pay.qris': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.phone.store': { paramsTuple?: []; params?: {} }
    'admin.reports.costs.store': { paramsTuple?: []; params?: {} }
    'admin.orders.bulk_cancel': { paramsTuple?: []; params?: {} }
    'admin.orders.bulk_move': { paramsTuple?: []; params?: {} }
    'admin.orders.cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.orders.payments.correct': { paramsTuple: [ParamValue,ParamValue]; params: {'orderId': ParamValue,'id': ParamValue} }
    'admin.reconciliation.recheck': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.reconciliation.advance': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.reconciliation.refund': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.reconciliation.mismatch': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.reconciliation.retry_cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.reconciliation.handled': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.customers.remind_preview': { paramsTuple?: []; params?: {} }
    'admin.customers.remind': { paramsTuple?: []; params?: {} }
    'admin.customers.remind_manual': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.customers.reset_password': { paramsTuple?: []; params?: {} }
    'admin.phone.store': { paramsTuple?: []; params?: {} }
    'admin.services.store': { paramsTuple?: []; params?: {} }
    'admin.services.bulk_toggle': { paramsTuple?: []; params?: {} }
    'admin.settings.staff.store': { paramsTuple?: []; params?: {} }
    'admin.settings.staff.reset_password': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.settings.slots.copy': { paramsTuple: [ParamValue]; params: {'weekday': ParamValue} }
  }
  PUT: {
    'account_security.update_password': { paramsTuple?: []; params?: {} }
    'customer.profile.update': { paramsTuple?: []; params?: {} }
    'customer.addresses.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.profile.update': { paramsTuple?: []; params?: {} }
    'admin.reports.costs.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.profile.update': { paramsTuple?: []; params?: {} }
    'admin.services.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.settings.staff.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.settings.staff.change_phone': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.settings.store.update': { paramsTuple?: []; params?: {} }
    'admin.settings.slots.update': { paramsTuple: [ParamValue]; params: {'weekday': ParamValue} }
    'admin.settings.hours.update': { paramsTuple?: []; params?: {} }
    'admin.settings.payment_methods.update': { paramsTuple?: []; params?: {} }
    'admin.settings.inactive_days.update': { paramsTuple?: []; params?: {} }
  }
  DELETE: {
    'customer.addresses.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.reports.costs.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.services.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  PATCH: {
    'admin.services.toggle': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.settings.staff.toggle': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.areas.toggle': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}