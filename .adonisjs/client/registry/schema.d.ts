/* eslint-disable prettier/prettier */
/// <reference path="../manifest.d.ts" />

import type { ExtractBody, ExtractErrorResponse, ExtractQuery, ExtractQueryForGet, ExtractRawResponse, ExtractResponse, Method, PathWithRegistry, PatternsByMethod, RouteWithRegistry } from '@tuyau/core/types'
import type { InferInput, SimpleError } from '@vinejs/vine/types'
import type { routes } from './index.ts'

export type ParamValue = string | number | bigint | boolean

export interface Registry {
  'event_stream': {
    methods: ["GET","HEAD"]
    pattern: '/__transmit/events'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'subscribe': {
    methods: ["POST"]
    pattern: '/__transmit/subscribe'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'unsubscribe': {
    methods: ["POST"]
    pattern: '/__transmit/unsubscribe'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'home': {
    methods: ["GET","HEAD"]
    pattern: '/'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/home_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/home_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/home_controller').default['index']>>>
    }
  }
  'area.check': {
    methods: ["GET","HEAD"]
    pattern: '/area/cek'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/area_validator').checkAreaNameValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/area_check_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/area_check_controller').default['show']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/area_check_controller').default['show']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'legal.terms': {
    methods: ["GET","HEAD"]
    pattern: '/syarat'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'legal.privacy': {
    methods: ["GET","HEAD"]
    pattern: '/privasi'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'seo.robots': {
    methods: ["GET","HEAD"]
    pattern: '/robots.txt'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/seo_controller').default['robots']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/seo_controller').default['robots']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/seo_controller').default['robots']>>>
    }
  }
  'seo.sitemap': {
    methods: ["GET","HEAD"]
    pattern: '/sitemap.xml'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/seo_controller').default['sitemap']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/seo_controller').default['sitemap']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/seo_controller').default['sitemap']>>>
    }
  }
  'webhooks.payment': {
    methods: ["POST"]
    pattern: '/webhooks/payment'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/payment_webhooks_controller').default['handle']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/payment_webhooks_controller').default['handle']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/payment_webhooks_controller').default['handle']>>>
    }
  }
  'guest.track': {
    methods: ["GET","HEAD"]
    pattern: '/lacak'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/order_tracking_controller').default['create']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/order_tracking_controller').default['create']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/order_tracking_controller').default['create']>>>
    }
  }
  'guest.track.submit': {
    methods: ["POST"]
    pattern: '/lacak'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/order_validator').trackOrderValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/order_validator').trackOrderValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/order_tracking_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/order_tracking_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/order_tracking_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customer.orders.show': {
    methods: ["GET","HEAD"]
    pattern: '/pesanan/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/order_tracking_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/order_tracking_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/order_tracking_controller').default['show']>>>
    }
  }
  'customer.orders.unlock': {
    methods: ["POST"]
    pattern: '/pesanan/:id/unlock'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/order_validator').unlockOrderValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/order_validator').unlockOrderValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/order_tracking_controller').default['unlock']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/order_tracking_controller').default['unlock']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/order_tracking_controller').default['unlock']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customer.orders.pay': {
    methods: ["GET","HEAD"]
    pattern: '/pesanan/:id/bayar'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/payments_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/payments_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/payments_controller').default['show']>>>
    }
  }
  'customer.orders.pay.qris': {
    methods: ["POST"]
    pattern: '/pesanan/:id/bayar'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/payments_controller').default['createQris']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/payments_controller').default['createQris']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/payments_controller').default['createQris']>>>
    }
  }
  'customer.orders.receipt': {
    methods: ["GET","HEAD"]
    pattern: '/pesanan/:id/struk'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/payments_controller').default['receipt']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/payments_controller').default['receipt']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/payments_controller').default['receipt']>>>
    }
  }
  'session.create': {
    methods: ["GET","HEAD"]
    pattern: '/masuk'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/session_controller').default['create']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/session_controller').default['create']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/session_controller').default['create']>>>
    }
  }
  'session.store': {
    methods: ["POST"]
    pattern: '/masuk'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/auth').createSessionValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/auth').createSessionValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/session_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/session_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/session_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'session.createStaff': {
    methods: ["GET","HEAD"]
    pattern: '/staf/masuk'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/session_controller').default['createStaff']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/session_controller').default['createStaff']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/session_controller').default['createStaff']>>>
    }
  }
  'session.storeStaff': {
    methods: ["POST"]
    pattern: '/staf/masuk'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/auth').createSessionValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/auth').createSessionValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/session_controller').default['storeStaff']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/session_controller').default['storeStaff']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/session_controller').default['storeStaff']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'register.create': {
    methods: ["GET","HEAD"]
    pattern: '/daftar'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/registration_controller').default['create']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/registration_controller').default['create']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/registration_controller').default['create']>>>
    }
  }
  'register.store': {
    methods: ["POST"]
    pattern: '/daftar'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/registration_validator').createRegistrationValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/registration_validator').createRegistrationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/registration_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/registration_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/registration_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'password_reset.create': {
    methods: ["GET","HEAD"]
    pattern: '/lupa-kata-sandi'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/password_reset_controller').default['create']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/password_reset_controller').default['create']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/password_reset_controller').default['create']>>>
    }
  }
  'password_reset.store': {
    methods: ["POST"]
    pattern: '/lupa-kata-sandi'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/password_reset_validator').forgotPasswordValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/password_reset_validator').forgotPasswordValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/password_reset_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/password_reset_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/password_reset_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'password_reset.edit': {
    methods: ["GET","HEAD"]
    pattern: '/kata-sandi-baru'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/password_reset_controller').default['edit']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/password_reset_controller').default['edit']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/password_reset_controller').default['edit']>>>
    }
  }
  'password_reset.update': {
    methods: ["POST"]
    pattern: '/kata-sandi-baru'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/password_reset_validator').resetPasswordValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/password_reset_validator').resetPasswordValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/password_reset_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/password_reset_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/password_reset_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'otp.show': {
    methods: ["GET","HEAD"]
    pattern: '/verifikasi'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/otp_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/otp_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/otp_controller').default['show']>>>
    }
  }
  'otp.verify': {
    methods: ["POST"]
    pattern: '/verifikasi'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/otp_validator').verifyOtpValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/otp_validator').verifyOtpValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/otp_controller').default['verify']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/otp_controller').default['verify']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/otp_controller').default['verify']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'otp.resend': {
    methods: ["POST"]
    pattern: '/verifikasi/kirim-ulang'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/otp_validator').resendOtpValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/otp_validator').resendOtpValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/otp_controller').default['resend']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/otp_controller').default['resend']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/otp_controller').default['resend']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'session.destroy': {
    methods: ["POST"]
    pattern: '/keluar'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/session_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/session_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/session_controller').default['destroy']>>>
    }
  }
  'account_security.update_password': {
    methods: ["PUT"]
    pattern: '/akun/kata-sandi'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/profile_validator').changePasswordValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/profile_validator').changePasswordValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/account_security_controller').default['updatePassword']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/account_security_controller').default['updatePassword']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/account_security_controller').default['updatePassword']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'area.check_point': {
    methods: ["GET","HEAD"]
    pattern: '/area/cek-titik'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/address_validator').checkPointValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/area_check_controller').default['showPoint']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/area_check_controller').default['showPoint']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/area_check_controller').default['showPoint']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'places.index': {
    methods: ["GET","HEAD"]
    pattern: '/tempat'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/place_validator').searchPlacesValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/places_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/places_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/places_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'proof_photos.show': {
    methods: ["GET","HEAD"]
    pattern: '/foto-bukti/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/proof_photos_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/proof_photos_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/proof_photos_controller').default['show']>>>
    }
  }
  'customer.home': {
    methods: ["GET","HEAD"]
    pattern: '/beranda'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['home']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['home']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['home']>>>
    }
  }
  'customer.orders.create': {
    methods: ["GET","HEAD"]
    pattern: '/pesan'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['create']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['create']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['create']>>>
    }
  }
  'customer.orders.draft': {
    methods: ["POST"]
    pattern: '/pesan'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/order_validator').createOrderValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/order_validator').createOrderValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['storeDraft']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['storeDraft']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['storeDraft']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customer.orders.confirm': {
    methods: ["GET","HEAD"]
    pattern: '/pesan/konfirmasi'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['confirm']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['confirm']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['confirm']>>>
    }
  }
  'customer.orders.store': {
    methods: ["POST"]
    pattern: '/pesan/konfirmasi'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/order_validator').confirmOrderValidator)>|InferInput<(typeof import('#validators/order_validator').createOrderValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/order_validator').confirmOrderValidator)>|InferInput<(typeof import('#validators/order_validator').createOrderValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customer.orders.index': {
    methods: ["GET","HEAD"]
    pattern: '/pesanan'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['index']>>>
    }
  }
  'customer.orders.cancel': {
    methods: ["POST"]
    pattern: '/pesanan/:id/batal'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/order_validator').cancelOrderValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/order_validator').cancelOrderValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['cancel']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['cancel']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/orders_controller').default['cancel']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customer.profile.show': {
    methods: ["GET","HEAD"]
    pattern: '/profil'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
    }
  }
  'customer.profile.edit': {
    methods: ["GET","HEAD"]
    pattern: '/profil/ubah'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['edit']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['edit']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['edit']>>>
    }
  }
  'customer.profile.update': {
    methods: ["PUT"]
    pattern: '/profil'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/profile_validator').updateProfileValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/profile_validator').updateProfileValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customer.phone.edit': {
    methods: ["GET","HEAD"]
    pattern: '/profil/nomor'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['edit']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['edit']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['edit']>>>
    }
  }
  'customer.phone.store': {
    methods: ["POST"]
    pattern: '/profil/nomor'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/profile_validator').changePhoneValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/profile_validator').changePhoneValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customer.password.edit': {
    methods: ["GET","HEAD"]
    pattern: '/profil/kata-sandi'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/account_security_controller').default['editPassword']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/account_security_controller').default['editPassword']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/account_security_controller').default['editPassword']>>>
    }
  }
  'customer.addresses.index': {
    methods: ["GET","HEAD"]
    pattern: '/profil/alamat'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['index']>>>
    }
  }
  'customer.addresses.create': {
    methods: ["GET","HEAD"]
    pattern: '/profil/alamat/baru'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['create']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['create']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['create']>>>
    }
  }
  'customer.addresses.store': {
    methods: ["POST"]
    pattern: '/profil/alamat'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/address_validator').createAddressValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/address_validator').createAddressValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customer.addresses.edit': {
    methods: ["GET","HEAD"]
    pattern: '/profil/alamat/:id/ubah'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['edit']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['edit']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['edit']>>>
    }
  }
  'customer.addresses.update': {
    methods: ["PUT"]
    pattern: '/profil/alamat/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/address_validator').updateAddressValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/address_validator').updateAddressValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customer.addresses.primary': {
    methods: ["POST"]
    pattern: '/profil/alamat/:id/utama'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['makePrimary']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['makePrimary']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['makePrimary']>>>
    }
  }
  'customer.addresses.destroy': {
    methods: ["DELETE"]
    pattern: '/profil/alamat/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/addresses_controller').default['destroy']>>>
    }
  }
  'staff.home': {
    methods: ["GET","HEAD"]
    pattern: '/staf'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['home']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['home']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['home']>>>
    }
  }
  'staff.pickup.index': {
    methods: ["GET","HEAD"]
    pattern: '/staf/jemput'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['pickupIndex']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['pickupIndex']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['pickupIndex']>>>
    }
  }
  'staff.pickup.active': {
    methods: ["GET","HEAD"]
    pattern: '/staf/jemput/tugas'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['pickupActive']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['pickupActive']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['pickupActive']>>>
    }
  }
  'staff.pickup.start': {
    methods: ["POST"]
    pattern: '/staf/jemput/:id/mulai'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['startPickup']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['startPickup']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['startPickup']>>>
    }
  }
  'staff.pickup.arrived': {
    methods: ["POST"]
    pattern: '/staf/jemput/:id/tiba'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['arrivedPickup']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['arrivedPickup']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['arrivedPickup']>>>
    }
  }
  'staff.pickup.finish': {
    methods: ["POST"]
    pattern: '/staf/jemput/:id/selesai'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['finishPickup']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['finishPickup']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['finishPickup']>>>
    }
  }
  'staff.pickup.skip': {
    methods: ["POST"]
    pattern: '/staf/jemput/:id/lewati'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['skipPickup']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['skipPickup']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['skipPickup']>>>
    }
  }
  'staff.delivery.index': {
    methods: ["GET","HEAD"]
    pattern: '/staf/antar'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['deliveryIndex']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['deliveryIndex']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['deliveryIndex']>>>
    }
  }
  'staff.delivery.active': {
    methods: ["GET","HEAD"]
    pattern: '/staf/antar/tugas'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['deliveryActive']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['deliveryActive']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['deliveryActive']>>>
    }
  }
  'staff.delivery.start': {
    methods: ["POST"]
    pattern: '/staf/antar/:id/mulai'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['startDelivery']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['startDelivery']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['startDelivery']>>>
    }
  }
  'staff.delivery.arrived': {
    methods: ["POST"]
    pattern: '/staf/antar/:id/tiba'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['arrivedDelivery']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['arrivedDelivery']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['arrivedDelivery']>>>
    }
  }
  'staff.delivery.finish': {
    methods: ["POST"]
    pattern: '/staf/antar/:id/selesai'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['finishDelivery']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['finishDelivery']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['finishDelivery']>>>
    }
  }
  'staff.delivery.skip': {
    methods: ["POST"]
    pattern: '/staf/antar/:id/lewati'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['skipDelivery']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['skipDelivery']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/trips_controller').default['skipDelivery']>>>
    }
  }
  'staff.process.index': {
    methods: ["GET","HEAD"]
    pattern: '/staf/proses'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['index']>>>
    }
  }
  'staff.process.inspect.start': {
    methods: ["POST"]
    pattern: '/staf/proses/:id/periksa/mulai'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['startInspection']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['startInspection']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['startInspection']>>>
    }
  }
  'staff.process.inspect': {
    methods: ["GET","HEAD"]
    pattern: '/staf/proses/:id/periksa'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['showInspection']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['showInspection']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['showInspection']>>>
    }
  }
  'staff.process.inspect.save': {
    methods: ["POST"]
    pattern: '/staf/proses/:id/periksa'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/workshop_validator').saveInspectionValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/workshop_validator').saveInspectionValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['saveInspection']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['saveInspection']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['saveInspection']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'staff.process.wash': {
    methods: ["GET","HEAD"]
    pattern: '/staf/proses/:id/cuci'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['showWashing']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['showWashing']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['showWashing']>>>
    }
  }
  'staff.process.wash.finish': {
    methods: ["POST"]
    pattern: '/staf/proses/:id/cuci'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['finishWashing']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['finishWashing']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['finishWashing']>>>
    }
  }
  'staff.process.handover': {
    methods: ["POST"]
    pattern: '/staf/proses/:id/serahkan'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['handOver']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['handOver']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['handOver']>>>
    }
  }
  'staff.process.cash': {
    methods: ["POST"]
    pattern: '/staf/proses/:id/tunai'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/payment_validator').cashPaymentValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/payment_validator').cashPaymentValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/counter_payments_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/counter_payments_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/counter_payments_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'staff.print.label': {
    methods: ["GET","HEAD"]
    pattern: '/staf/cetak/:id/label'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['printLabel']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['printLabel']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['printLabel']>>>
    }
  }
  'staff.print.receipt': {
    methods: ["GET","HEAD"]
    pattern: '/staf/cetak/:id/struk'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['printReceipt']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['printReceipt']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/workshop_controller').default['printReceipt']>>>
    }
  }
  'staff.walkin.create': {
    methods: ["GET","HEAD"]
    pattern: '/staf/transaksi'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/walk_in_orders_controller').default['create']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/walk_in_orders_controller').default['create']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/walk_in_orders_controller').default['create']>>>
    }
  }
  'staff.walkin.lookup': {
    methods: ["GET","HEAD"]
    pattern: '/staf/transaksi/cari-pelanggan'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/walk_in_validator').lookupWalkInCustomerValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/walk_in_orders_controller').default['lookupCustomer']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/walk_in_orders_controller').default['lookupCustomer']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/walk_in_orders_controller').default['lookupCustomer']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'staff.walkin.store': {
    methods: ["POST"]
    pattern: '/staf/transaksi'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/walk_in_validator').placeWalkInValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/walk_in_validator').placeWalkInValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/walk_in_orders_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/walk_in_orders_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/walk_in_orders_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'staff.walkin.pay': {
    methods: ["GET","HEAD"]
    pattern: '/staf/transaksi/:id/bayar'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/counter_payments_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/counter_payments_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/counter_payments_controller').default['show']>>>
    }
  }
  'staff.walkin.pay.cash': {
    methods: ["POST"]
    pattern: '/staf/transaksi/:id/bayar/tunai'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/payment_validator').cashPaymentValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/payment_validator').cashPaymentValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/counter_payments_controller').default['storeWalkInCash']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/counter_payments_controller').default['storeWalkInCash']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/counter_payments_controller').default['storeWalkInCash']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'staff.walkin.pay.qris': {
    methods: ["POST"]
    pattern: '/staf/transaksi/:id/bayar/qris'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/counter_payments_controller').default['createQris']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/counter_payments_controller').default['createQris']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/counter_payments_controller').default['createQris']>>>
    }
  }
  'staff.history': {
    methods: ["GET","HEAD"]
    pattern: '/staf/riwayat'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_history_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_history_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/staff_history_controller').default['index']>>>
    }
  }
  'staff.profile': {
    methods: ["GET","HEAD"]
    pattern: '/staf/profil'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
    }
  }
  'staff.profile.edit': {
    methods: ["GET","HEAD"]
    pattern: '/staf/profil/ubah'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['edit']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['edit']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['edit']>>>
    }
  }
  'staff.profile.update': {
    methods: ["PUT"]
    pattern: '/staf/profil'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/profile_validator').updateProfileValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/profile_validator').updateProfileValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'staff.phone.edit': {
    methods: ["GET","HEAD"]
    pattern: '/staf/profil/nomor'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['edit']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['edit']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['edit']>>>
    }
  }
  'staff.phone.store': {
    methods: ["POST"]
    pattern: '/staf/profil/nomor'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/profile_validator').changePhoneValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/profile_validator').changePhoneValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'staff.password.edit': {
    methods: ["GET","HEAD"]
    pattern: '/staf/profil/kata-sandi'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/account_security_controller').default['editPassword']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/account_security_controller').default['editPassword']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/account_security_controller').default['editPassword']>>>
    }
  }
  'admin.home': {
    methods: ["GET","HEAD"]
    pattern: '/admin'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_summary_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_summary_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/owner_summary_controller').default['index']>>>
    }
  }
  'admin.reports.index': {
    methods: ["GET","HEAD"]
    pattern: '/admin/laporan'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['index']>>>
    }
  }
  'admin.reports.costs.store': {
    methods: ["POST"]
    pattern: '/admin/laporan/biaya'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/operating_cost_validator').operatingCostValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/operating_cost_validator').operatingCostValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['storeCost']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['storeCost']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['storeCost']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.reports.costs.update': {
    methods: ["PUT"]
    pattern: '/admin/laporan/biaya/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/operating_cost_validator').operatingCostValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/operating_cost_validator').operatingCostValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['updateCost']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['updateCost']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['updateCost']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.reports.costs.destroy': {
    methods: ["DELETE"]
    pattern: '/admin/laporan/biaya/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['destroyCost']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['destroyCost']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reports_controller').default['destroyCost']>>>
    }
  }
  'admin.exports.orders': {
    methods: ["GET","HEAD"]
    pattern: '/admin/ekspor/pesanan'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exports_controller').default['orders']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exports_controller').default['orders']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exports_controller').default['orders']>>>
    }
  }
  'admin.exports.customers': {
    methods: ["GET","HEAD"]
    pattern: '/admin/ekspor/pelanggan'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exports_controller').default['customers']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exports_controller').default['customers']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exports_controller').default['customers']>>>
    }
  }
  'admin.exports.reports': {
    methods: ["GET","HEAD"]
    pattern: '/admin/ekspor/laporan'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exports_controller').default['reports']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exports_controller').default['reports']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exports_controller').default['reports']>>>
    }
  }
  'admin.exports.activity': {
    methods: ["GET","HEAD"]
    pattern: '/admin/ekspor/aktivitas'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exports_controller').default['activity']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exports_controller').default['activity']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exports_controller').default['activity']>>>
    }
  }
  'admin.activity.index': {
    methods: ["GET","HEAD"]
    pattern: '/admin/aktivitas'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/activity_logs_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/activity_logs_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/activity_logs_controller').default['index']>>>
    }
  }
  'admin.orders.index': {
    methods: ["GET","HEAD"]
    pattern: '/admin/pesanan'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/order_validator').ownerOrderCustomerFilterValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.orders.bulk_cancel': {
    methods: ["POST"]
    pattern: '/admin/pesanan/batal-massal'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/order_validator').ownerBulkCancelOrdersValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/order_validator').ownerBulkCancelOrdersValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['bulkCancel']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['bulkCancel']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['bulkCancel']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.orders.bulk_move': {
    methods: ["POST"]
    pattern: '/admin/pesanan/pindah-massal'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/order_validator').ownerBulkMoveOrdersValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/order_validator').ownerBulkMoveOrdersValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['bulkMove']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['bulkMove']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['bulkMove']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.orders.show': {
    methods: ["GET","HEAD"]
    pattern: '/admin/pesanan/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['show']>>>
    }
  }
  'admin.orders.cancel': {
    methods: ["POST"]
    pattern: '/admin/pesanan/:id/batal'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/order_validator').ownerCancelOrderValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/order_validator').ownerCancelOrderValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['cancel']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['cancel']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['cancel']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.orders.payments.correct': {
    methods: ["POST"]
    pattern: '/admin/pesanan/:orderId/pembayaran/:id/koreksi'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/payment_validator').ownerPaymentCorrectionValidator)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { orderId: ParamValue; id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/payment_validator').ownerPaymentCorrectionValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['correctPayment']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['correctPayment']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/owner_orders_controller').default['correctPayment']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.reconciliation.index': {
    methods: ["GET","HEAD"]
    pattern: '/admin/rekonsiliasi'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/payment_validator').reconciliationFilterValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.reconciliation.recheck': {
    methods: ["POST"]
    pattern: '/admin/rekonsiliasi/:id/cek-ulang'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/payment_validator').reconciliationNoteValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/payment_validator').reconciliationNoteValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['recheck']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['recheck']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['recheck']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.reconciliation.advance': {
    methods: ["POST"]
    pattern: '/admin/rekonsiliasi/:id/lanjutkan'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/payment_validator').reconciliationNoteValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/payment_validator').reconciliationNoteValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['advance']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['advance']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['advance']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.reconciliation.refund': {
    methods: ["POST"]
    pattern: '/admin/rekonsiliasi/:id/refund'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/payment_validator').reconciliationNoteValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/payment_validator').reconciliationNoteValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['markRefunded']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['markRefunded']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['markRefunded']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.reconciliation.mismatch': {
    methods: ["POST"]
    pattern: '/admin/rekonsiliasi/:id/selisih'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/payment_validator').reconciliationResolveMismatchValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/payment_validator').reconciliationResolveMismatchValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['resolveMismatch']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['resolveMismatch']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['resolveMismatch']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.reconciliation.retry_cancel': {
    methods: ["POST"]
    pattern: '/admin/rekonsiliasi/:id/coba-batal'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/payment_validator').reconciliationNoteValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/payment_validator').reconciliationNoteValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['retryCancel']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['retryCancel']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['retryCancel']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.reconciliation.handled': {
    methods: ["POST"]
    pattern: '/admin/rekonsiliasi/:id/tandai-selesai'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/payment_validator').reconciliationNoteValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/payment_validator').reconciliationNoteValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['markHandled']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['markHandled']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/payment_reconciliation_controller').default['markHandled']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.customers.index': {
    methods: ["GET","HEAD"]
    pattern: '/admin/pelanggan'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['index']>>>
    }
  }
  'admin.customers.remind_preview': {
    methods: ["POST"]
    pattern: '/admin/pelanggan/ingatkan/pratinjau'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/customer_reminder_validator').customerIdsValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/customer_reminder_validator').customerIdsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['previewReminders']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['previewReminders']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['previewReminders']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.customers.remind': {
    methods: ["POST"]
    pattern: '/admin/pelanggan/ingatkan'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/customer_reminder_validator').customerIdsValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/customer_reminder_validator').customerIdsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['sendReminders']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['sendReminders']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['sendReminders']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.customers.remind_manual': {
    methods: ["POST"]
    pattern: '/admin/pelanggan/:id/ingatkan-manual'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['recordManualReminder']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['recordManualReminder']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/customers_controller').default['recordManualReminder']>>>
    }
  }
  'admin.customers.reset_password': {
    methods: ["POST"]
    pattern: '/admin/pelanggan/reset-kata-sandi'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/admin_password_reset_validator').adminResetCustomerPasswordValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/admin_password_reset_validator').adminResetCustomerPasswordValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_customer_password_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_customer_password_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/admin_customer_password_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.profile': {
    methods: ["GET","HEAD"]
    pattern: '/admin/profil'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
    }
  }
  'admin.profile.edit': {
    methods: ["GET","HEAD"]
    pattern: '/admin/profil/ubah'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['edit']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['edit']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['edit']>>>
    }
  }
  'admin.profile.update': {
    methods: ["PUT"]
    pattern: '/admin/profil'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/profile_validator').updateProfileValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/profile_validator').updateProfileValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.phone.edit': {
    methods: ["GET","HEAD"]
    pattern: '/admin/profil/nomor'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['edit']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['edit']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['edit']>>>
    }
  }
  'admin.phone.store': {
    methods: ["POST"]
    pattern: '/admin/profil/nomor'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/profile_validator').changePhoneValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/profile_validator').changePhoneValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/phone_change_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.password.edit': {
    methods: ["GET","HEAD"]
    pattern: '/admin/profil/kata-sandi'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/account_security_controller').default['editPassword']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/account_security_controller').default['editPassword']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/account_security_controller').default['editPassword']>>>
    }
  }
  'admin.services.index': {
    methods: ["GET","HEAD"]
    pattern: '/admin/layanan'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/services_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/services_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/services_controller').default['index']>>>
    }
  }
  'admin.services.store': {
    methods: ["POST"]
    pattern: '/admin/layanan'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/service_validator').createServiceValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/service_validator').createServiceValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/services_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/services_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/services_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.services.update': {
    methods: ["PUT"]
    pattern: '/admin/layanan/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/service_validator').updateServiceValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/service_validator').updateServiceValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/services_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/services_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/services_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.services.toggle': {
    methods: ["PATCH"]
    pattern: '/admin/layanan/:id/toggle'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/service_validator').toggleServiceValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/service_validator').toggleServiceValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/services_controller').default['toggleActive']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/services_controller').default['toggleActive']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/services_controller').default['toggleActive']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.services.bulk_toggle': {
    methods: ["POST"]
    pattern: '/admin/layanan/bulk-toggle'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/service_validator').bulkToggleServiceValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/service_validator').bulkToggleServiceValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/services_controller').default['bulkToggleActive']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/services_controller').default['bulkToggleActive']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/services_controller').default['bulkToggleActive']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.services.destroy': {
    methods: ["DELETE"]
    pattern: '/admin/layanan/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/services_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/services_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/services_controller').default['destroy']>>>
    }
  }
  'admin.settings.index': {
    methods: ["GET","HEAD"]
    pattern: '/admin/pengaturan'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['index']>>>
    }
  }
  'admin.settings.staff.store': {
    methods: ["POST"]
    pattern: '/admin/pengaturan/staf'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/staff_account_validator').createStaffAccountValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/staff_account_validator').createStaffAccountValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.settings.staff.update': {
    methods: ["PUT"]
    pattern: '/admin/pengaturan/staf/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/staff_account_validator').updateStaffAccountValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/staff_account_validator').updateStaffAccountValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.settings.staff.reset_password': {
    methods: ["POST"]
    pattern: '/admin/pengaturan/staf/:id/reset-kata-sandi'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['resetPassword']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['resetPassword']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['resetPassword']>>>
    }
  }
  'admin.settings.staff.change_phone': {
    methods: ["PUT"]
    pattern: '/admin/pengaturan/staf/:id/nomor'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/staff_account_validator').changeStaffPhoneValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/staff_account_validator').changeStaffPhoneValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['changePhone']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['changePhone']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['changePhone']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.settings.staff.toggle': {
    methods: ["PATCH"]
    pattern: '/admin/pengaturan/staf/:id/toggle'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/staff_account_validator').toggleStaffActiveValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/staff_account_validator').toggleStaffActiveValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['toggleActive']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['toggleActive']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/staff_accounts_controller').default['toggleActive']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.settings.store': {
    methods: ["GET","HEAD"]
    pattern: '/admin/pengaturan/toko'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/store_settings_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/store_settings_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/store_settings_controller').default['index']>>>
    }
  }
  'admin.settings.store.update': {
    methods: ["PUT"]
    pattern: '/admin/pengaturan/toko'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/setting_validator').storeSettingValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/setting_validator').storeSettingValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/store_settings_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/store_settings_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/store_settings_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.settings.slots': {
    methods: ["GET","HEAD"]
    pattern: '/admin/pengaturan/slot'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/pickup_slots_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/pickup_slots_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/pickup_slots_controller').default['index']>>>
    }
  }
  'admin.settings.slots.update': {
    methods: ["PUT"]
    pattern: '/admin/pengaturan/slot/:weekday'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/pickup_slot_validator').pickupDaySlotsValidator)>>
      paramsTuple: [ParamValue]
      params: { weekday: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/pickup_slot_validator').pickupDaySlotsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/pickup_slots_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/pickup_slots_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/pickup_slots_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.settings.slots.copy': {
    methods: ["POST"]
    pattern: '/admin/pengaturan/slot/:weekday/salin'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/pickup_slot_validator').copyPickupSlotsValidator)>>
      paramsTuple: [ParamValue]
      params: { weekday: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/pickup_slot_validator').copyPickupSlotsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/pickup_slots_controller').default['copy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/pickup_slots_controller').default['copy']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/pickup_slots_controller').default['copy']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.settings.hours.update': {
    methods: ["PUT"]
    pattern: '/admin/pengaturan/jam'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/setting_validator').openingHoursValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/setting_validator').openingHoursValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/store_settings_controller').default['updateHours']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/store_settings_controller').default['updateHours']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/store_settings_controller').default['updateHours']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.settings.payment_methods.update': {
    methods: ["PUT"]
    pattern: '/admin/pengaturan/pembayaran'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/setting_validator').paymentMethodsValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/setting_validator').paymentMethodsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/store_settings_controller').default['updatePaymentMethods']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/store_settings_controller').default['updatePaymentMethods']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/store_settings_controller').default['updatePaymentMethods']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.settings.inactive_days.update': {
    methods: ["PUT"]
    pattern: '/admin/pengaturan/pelanggan-tidak-aktif'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/setting_validator').inactiveCustomerDaysValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/setting_validator').inactiveCustomerDaysValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/store_settings_controller').default['updateInactiveCustomerDays']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/store_settings_controller').default['updateInactiveCustomerDays']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/store_settings_controller').default['updateInactiveCustomerDays']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.areas.index': {
    methods: ["GET","HEAD"]
    pattern: '/admin/pengaturan/area'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/service_areas_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/service_areas_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/service_areas_controller').default['index']>>>
    }
  }
  'admin.areas.toggle': {
    methods: ["PATCH"]
    pattern: '/admin/pengaturan/area/:id/toggle'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/service_areas_controller').default['toggleActive']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/service_areas_controller').default['toggleActive']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/service_areas_controller').default['toggleActive']>>>
    }
  }
}

export namespace Route {
  export type Request<Name extends keyof typeof routes> = RouteWithRegistry.Request<typeof routes, Name>
  export type Response<Name extends keyof typeof routes> = RouteWithRegistry.Response<typeof routes, Name>
  export type Params<Name extends keyof typeof routes> = RouteWithRegistry.Params<typeof routes, Name>
  export type Body<Name extends keyof typeof routes> = RouteWithRegistry.Body<typeof routes, Name>
  export type Query<Name extends keyof typeof routes> = RouteWithRegistry.Query<typeof routes, Name>
  export type Error<Name extends keyof typeof routes> = RouteWithRegistry.Error<typeof routes, Name>
}

export namespace Path {
  export type Request<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Request<typeof routes, M, P>
  export type Response<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Response<typeof routes, M, P>
  export type Params<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Params<typeof routes, M, P>
  export type Body<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Body<typeof routes, M, P>
  export type Query<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Query<typeof routes, M, P>
  export type Error<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Error<typeof routes, M, P>
}
