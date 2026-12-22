/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  eventStream: typeof routes['event_stream']
  subscribe: typeof routes['subscribe']
  unsubscribe: typeof routes['unsubscribe']
  home: typeof routes['home']
  area: {
    check: typeof routes['area.check']
    checkPoint: typeof routes['area.check_point']
  }
  legal: {
    terms: typeof routes['legal.terms']
    privacy: typeof routes['legal.privacy']
  }
  seo: {
    robots: typeof routes['seo.robots']
    sitemap: typeof routes['seo.sitemap']
  }
  webhooks: {
    payment: typeof routes['webhooks.payment']
  }
  guest: {
    track: typeof routes['guest.track'] & {
      submit: typeof routes['guest.track.submit']
    }
  }
  customer: {
    orders: {
      show: typeof routes['customer.orders.show']
      unlock: typeof routes['customer.orders.unlock']
      pay: typeof routes['customer.orders.pay'] & {
        qris: typeof routes['customer.orders.pay.qris']
      }
      receipt: typeof routes['customer.orders.receipt']
      create: typeof routes['customer.orders.create']
      draft: typeof routes['customer.orders.draft']
      confirm: typeof routes['customer.orders.confirm']
      store: typeof routes['customer.orders.store']
      index: typeof routes['customer.orders.index']
      cancel: typeof routes['customer.orders.cancel']
    }
    home: typeof routes['customer.home']
    profile: {
      show: typeof routes['customer.profile.show']
      edit: typeof routes['customer.profile.edit']
      update: typeof routes['customer.profile.update']
    }
    phone: {
      edit: typeof routes['customer.phone.edit']
      store: typeof routes['customer.phone.store']
    }
    password: {
      edit: typeof routes['customer.password.edit']
    }
    addresses: {
      index: typeof routes['customer.addresses.index']
      create: typeof routes['customer.addresses.create']
      store: typeof routes['customer.addresses.store']
      edit: typeof routes['customer.addresses.edit']
      update: typeof routes['customer.addresses.update']
      primary: typeof routes['customer.addresses.primary']
      destroy: typeof routes['customer.addresses.destroy']
    }
  }
  session: {
    create: typeof routes['session.create']
    store: typeof routes['session.store']
    createStaff: typeof routes['session.createStaff']
    storeStaff: typeof routes['session.storeStaff']
    destroy: typeof routes['session.destroy']
  }
  register: {
    create: typeof routes['register.create']
    store: typeof routes['register.store']
  }
  passwordReset: {
    create: typeof routes['password_reset.create']
    store: typeof routes['password_reset.store']
    edit: typeof routes['password_reset.edit']
    update: typeof routes['password_reset.update']
  }
  otp: {
    show: typeof routes['otp.show']
    verify: typeof routes['otp.verify']
    resend: typeof routes['otp.resend']
  }
  accountSecurity: {
    updatePassword: typeof routes['account_security.update_password']
  }
  places: {
    index: typeof routes['places.index']
  }
  proofPhotos: {
    show: typeof routes['proof_photos.show']
  }
  staff: {
    home: typeof routes['staff.home']
    pickup: {
      index: typeof routes['staff.pickup.index']
      active: typeof routes['staff.pickup.active']
      start: typeof routes['staff.pickup.start']
      arrived: typeof routes['staff.pickup.arrived']
      finish: typeof routes['staff.pickup.finish']
      skip: typeof routes['staff.pickup.skip']
    }
    delivery: {
      index: typeof routes['staff.delivery.index']
      active: typeof routes['staff.delivery.active']
      start: typeof routes['staff.delivery.start']
      arrived: typeof routes['staff.delivery.arrived']
      finish: typeof routes['staff.delivery.finish']
      skip: typeof routes['staff.delivery.skip']
    }
    process: {
      index: typeof routes['staff.process.index']
      inspect: typeof routes['staff.process.inspect'] & {
        start: typeof routes['staff.process.inspect.start']
        save: typeof routes['staff.process.inspect.save']
      }
      wash: typeof routes['staff.process.wash'] & {
        finish: typeof routes['staff.process.wash.finish']
      }
      handover: typeof routes['staff.process.handover']
      cash: typeof routes['staff.process.cash']
    }
    print: {
      label: typeof routes['staff.print.label']
      receipt: typeof routes['staff.print.receipt']
    }
    walkin: {
      create: typeof routes['staff.walkin.create']
      lookup: typeof routes['staff.walkin.lookup']
      store: typeof routes['staff.walkin.store']
      pay: typeof routes['staff.walkin.pay'] & {
        cash: typeof routes['staff.walkin.pay.cash']
        qris: typeof routes['staff.walkin.pay.qris']
      }
    }
    history: typeof routes['staff.history']
    profile: typeof routes['staff.profile'] & {
      edit: typeof routes['staff.profile.edit']
      update: typeof routes['staff.profile.update']
    }
    phone: {
      edit: typeof routes['staff.phone.edit']
      store: typeof routes['staff.phone.store']
    }
    password: {
      edit: typeof routes['staff.password.edit']
    }
  }
  admin: {
    home: typeof routes['admin.home']
    reports: {
      index: typeof routes['admin.reports.index']
      costs: {
        store: typeof routes['admin.reports.costs.store']
        update: typeof routes['admin.reports.costs.update']
        destroy: typeof routes['admin.reports.costs.destroy']
      }
    }
    exports: {
      orders: typeof routes['admin.exports.orders']
      customers: typeof routes['admin.exports.customers']
      reports: typeof routes['admin.exports.reports']
      activity: typeof routes['admin.exports.activity']
    }
    activity: {
      index: typeof routes['admin.activity.index']
    }
    orders: {
      index: typeof routes['admin.orders.index']
      bulkCancel: typeof routes['admin.orders.bulk_cancel']
      bulkMove: typeof routes['admin.orders.bulk_move']
      show: typeof routes['admin.orders.show']
      cancel: typeof routes['admin.orders.cancel']
      payments: {
        correct: typeof routes['admin.orders.payments.correct']
      }
    }
    reconciliation: {
      index: typeof routes['admin.reconciliation.index']
      recheck: typeof routes['admin.reconciliation.recheck']
      advance: typeof routes['admin.reconciliation.advance']
      refund: typeof routes['admin.reconciliation.refund']
      mismatch: typeof routes['admin.reconciliation.mismatch']
      retryCancel: typeof routes['admin.reconciliation.retry_cancel']
      handled: typeof routes['admin.reconciliation.handled']
    }
    customers: {
      index: typeof routes['admin.customers.index']
      remindPreview: typeof routes['admin.customers.remind_preview']
      remind: typeof routes['admin.customers.remind']
      remindManual: typeof routes['admin.customers.remind_manual']
      resetPassword: typeof routes['admin.customers.reset_password']
    }
    profile: typeof routes['admin.profile'] & {
      edit: typeof routes['admin.profile.edit']
      update: typeof routes['admin.profile.update']
    }
    phone: {
      edit: typeof routes['admin.phone.edit']
      store: typeof routes['admin.phone.store']
    }
    password: {
      edit: typeof routes['admin.password.edit']
    }
    services: {
      index: typeof routes['admin.services.index']
      store: typeof routes['admin.services.store']
      update: typeof routes['admin.services.update']
      toggle: typeof routes['admin.services.toggle']
      bulkToggle: typeof routes['admin.services.bulk_toggle']
      destroy: typeof routes['admin.services.destroy']
    }
    settings: {
      index: typeof routes['admin.settings.index']
      staff: {
        store: typeof routes['admin.settings.staff.store']
        update: typeof routes['admin.settings.staff.update']
        resetPassword: typeof routes['admin.settings.staff.reset_password']
        changePhone: typeof routes['admin.settings.staff.change_phone']
        toggle: typeof routes['admin.settings.staff.toggle']
      }
      store: typeof routes['admin.settings.store'] & {
        update: typeof routes['admin.settings.store.update']
      }
      slots: typeof routes['admin.settings.slots'] & {
        update: typeof routes['admin.settings.slots.update']
        copy: typeof routes['admin.settings.slots.copy']
      }
      hours: {
        update: typeof routes['admin.settings.hours.update']
      }
      paymentMethods: {
        update: typeof routes['admin.settings.payment_methods.update']
      }
      inactiveDays: {
        update: typeof routes['admin.settings.inactive_days.update']
      }
    }
    areas: {
      index: typeof routes['admin.areas.index']
      toggle: typeof routes['admin.areas.toggle']
    }
  }
}
