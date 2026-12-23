import crypto from 'node:crypto'
import { inject } from '@adonisjs/core'
import { Exception } from '@adonisjs/core/exceptions'
import logger from '@adonisjs/core/services/logger'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import transmit from '@adonisjs/transmit/services/main'
import { DateTime } from 'luxon'
import { ActivityCategory } from '#enums/activity_category_enum'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus } from '#enums/order_status_enum'
import { PaymentMethod, PaymentMethodLabel } from '#enums/payment_method_enum'
import { PaymentStatus, PaymentStatusLabel } from '#enums/payment_status_enum'
import { formatRupiah } from '#helpers/money'
import { ZONE } from '#helpers/opening_hours'
import { paymentReminderText, walkInReceivedText } from '#helpers/order_messages'
import { signalOrderChanged } from '#helpers/order_signals'
import { normalizePhone } from '#helpers/phone'
import ActivityLog from '#models/activity_log'
import Bill from '#models/bill'
import Order from '#models/order'
import Payment from '#models/payment'
import User from '#models/user'
import OrderService from '#services/order_service'
import SettingService from '#services/setting_service'
import WhatsAppService from '#services/whatsapp_service'
import env from '#start/env'

const BELIBAYAR_BASE_URL = 'https://api.belibayar.id'
const REQUEST_TIMEOUT_MS = 10_000
const QRIS_EXPIRY_MINUTES = 15
const QRIS_MAX_CHARGES_PER_WINDOW = 5
const QRIS_RATE_WINDOW_MINUTES = 15
const REMINDER_WINDOW_START_HOUR = 10
const REMINDER_WINDOW_END_HOUR = 15

// PAY-6: first reminder 24h after bill, then every 2 days; clamped to 10:00–15:00 Asia/Jakarta.
export function nextPaymentReminderAt(
  billCreatedAt: DateTime,
  lastRemindedAt: DateTime | null
): DateTime {
  const rawDue = lastRemindedAt
    ? lastRemindedAt.plus({ days: 2 })
    : billCreatedAt.plus({ hours: 24 })
  const jakarta = rawDue.setZone(ZONE)

  if (jakarta.hour < REMINDER_WINDOW_START_HOUR) {
    return jakarta.set({ hour: REMINDER_WINDOW_START_HOUR, minute: 0, second: 0, millisecond: 0 })
  }
  if (jakarta.hour >= REMINDER_WINDOW_END_HOUR) {
    return jakarta
      .plus({ days: 1 })
      .set({ hour: REMINDER_WINDOW_START_HOUR, minute: 0, second: 0, millisecond: 0 })
  }
  return jakarta
}

export type QrisPaymentStatus = 'pending' | 'paid' | 'expired' | 'cancelled' | 'failed'

export interface QrisChargeResult {
  reference: string
  transactionId: string
  qrContent: string | null
  qrUrl: string | null
  status: QrisPaymentStatus
  expiresAt: DateTime
}

export interface PaymentStatusResult {
  reference: string
  transactionId: string | null
  status: QrisPaymentStatus
  amount: number
  paidAt: DateTime | null
  expiresAt: DateTime | null
}

export type ReconciliationFlag =
  'refund_due' | 'cancel_failed' | 'amount_mismatch' | 'paid_order_waiting' | 'pending_expired'

export type ReconciliationPaymentItem = {
  id: number
  orderId: number
  orderNumber: string
  orderStatus: OrderStatus
  customerName: string
  status: PaymentStatus
  statusLabel: string
  amount: number
  settledAmount: number | null
  reference: string | null
  expiresAtLabel: string | null
  paidAtLabel: string | null
  createdAtLabel: string
  note: string | null
  flags: ReconciliationFlag[]
}

export type ReconciliationSummary = {
  total: number
  refundDue: number
  amountMismatch: number
  cancelFailed: number
  paidOrderWaiting: number
  pendingExpired: number
}

export type ReconciliationFilter = 'cek' | 'semua'

export type ReconciliationPage = {
  items: ReconciliationPaymentItem[]
  filter: ReconciliationFilter
  flaggedCount: number
  meta: {
    total: number
    perPage: number
    currentPage: number
    lastPage: number
  }
  qrisConfigured: boolean
}

export type PaymentCorrectionInput = {
  method?: PaymentMethod
  channel?: string | null
  amount?: number
  markAsPaid?: boolean
  reason: string
}

function reconciliationFlagsFor(
  status: PaymentStatus,
  orderStatus: OrderStatus,
  expiresAt: DateTime | null,
  now: DateTime
): ReconciliationFlag[] {
  const flags: ReconciliationFlag[] = []
  if (status === PaymentStatus.REFUND_DUE) {
    flags.push('refund_due')
  }
  if (status === PaymentStatus.CANCEL_FAILED) {
    flags.push('cancel_failed')
  }
  if (status === PaymentStatus.AMOUNT_MISMATCH) {
    flags.push('amount_mismatch')
  }
  if (status === PaymentStatus.PAID && orderStatus === OrderStatus.AWAITING_PAYMENT) {
    flags.push('paid_order_waiting')
  }
  if (status === PaymentStatus.PENDING && expiresAt !== null && expiresAt < now) {
    flags.push('pending_expired')
  }
  return flags
}

const RECONCILIATION_WINDOW_DAYS = 30
const CORRECTABLE_TO_PAID_STATUSES = new Set<PaymentStatus>([
  PaymentStatus.PENDING,
  PaymentStatus.EXPIRED,
  PaymentStatus.FAILED,
  PaymentStatus.CANCELLED,
  PaymentStatus.CANCEL_FAILED,
])

interface PaymentApiResponse<T> {
  success?: boolean
  messages?: string
  data?: T
}

interface QrisChargeData {
  reference?: string
  transaction_id?: string
  qr_content?: string
  qr_url?: string
  qr_code?: string
  status?: string
  expired_at?: number
}

interface PaymentStatusData {
  reference?: string
  transaction_id?: string
  status?: string
  amount?: number
  paid_at?: number
  expired_at?: number
}

interface TransitionOptions {
  actor: User | null
  note?: string | null
  settledAmount?: number | null
  transactionId?: string | null
  paidAt?: DateTime | null
}

// Belibayar requires an email, but shared.md §11 sends it no phone number: a keyed hash of the
// number gives each customer the same placeholder without revealing the number (D137).
export function placeholderEmailForPhone(phone: string): string {
  const appKey = env.get('APP_KEY').release()
  const digest = crypto
    .createHmac('sha256', appKey)
    .update(normalizePhone(phone) || 'pelanggan')
    .digest('hex')
  return `pelanggan-${digest.slice(0, 16)}@pelanggan.umimaclean.id`
}

function mapQrisStatus(raw: string | undefined): QrisPaymentStatus {
  switch (raw?.toLowerCase()) {
    case 'paid':
    case 'settlement':
    case 'success':
      return 'paid'
    case 'expired':
    case 'expire':
      return 'expired'
    case 'cancelled':
    case 'canceled':
    case 'cancel':
      return 'cancelled'
    case 'failed':
    case 'deny':
    case 'failure':
      return 'failed'
    default:
      return 'pending'
  }
}

@inject()
export default class PaymentService {
  constructor(
    protected orderService: OrderService,
    protected settings: SettingService,
    protected whatsapp: WhatsAppService
  ) {}

  #getApiKey(): string | undefined {
    const key = env.get('BELIBAYAR_API_KEY')?.trim()
    return key || undefined
  }

  #getSecret(): string | undefined {
    const secret = env.get('BELIBAYAR_SECRET')?.trim()
    return secret || undefined
  }

  #getWebhookSecret(): string | undefined {
    const secret = env.get('BELIBAYAR_WEBHOOK_SECRET')?.trim()
    return secret || undefined
  }

  #apiPrefix(): string {
    const sandbox = env.get('BELIBAYAR_SANDBOX') ?? true
    return sandbox ? '/direct/v1/sandbox' : '/direct/v1'
  }

  #signRawBody(rawBody: string, secret: string): string {
    return crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
  }

  // Belibayar GET /direct/v1/payment/status/:reference uses legacy v1 signature:
  // canonical = ":" + unix_seconds_timestamp with X-Timestamp header.
  #signLegacyGet(timestamp: string, secret: string): string {
    return crypto.createHmac('sha256', secret).update(`:${timestamp}`).digest('hex')
  }

  isQrisConfigured(): boolean {
    return Boolean(this.#getApiKey() && this.#getSecret())
  }

  verifyWebhookSignature(rawBody: string | Buffer, signatureHeader: string | undefined): boolean {
    const secret = this.#getWebhookSecret()
    if (!secret) {
      logger.warn({ reason: 'missing_webhook_secret' }, 'Belibayar webhook signature rejected')
      return false
    }
    if (!signatureHeader) {
      logger.warn({ reason: 'missing_signature_header' }, 'Belibayar webhook signature rejected')
      return false
    }

    const trimmed = signatureHeader.trim().toLowerCase()
    if (!/^[0-9a-f]{64}$/.test(trimmed)) {
      logger.warn({ reason: 'invalid_signature_format' }, 'Belibayar webhook signature rejected')
      return false
    }

    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
    const valid = crypto.timingSafeEqual(Buffer.from(trimmed, 'hex'), Buffer.from(expected, 'hex'))
    if (!valid) {
      logger.warn({ reason: 'signature_mismatch' }, 'Belibayar webhook signature rejected')
    }
    return valid
  }

  #broadcastPaymentUpdate(orderId: number, status: string): void {
    try {
      transmit.broadcast(`orders/${orderId}/payment`, { status })
    } catch (error) {
      logger.warn({ err: error, orderId, status }, 'Failed to broadcast payment update')
    }
  }

  // NFR-4: Belibayar down, slow or answering garbage becomes the feature's own Indonesian
  // message instead of a raw network error on screen.
  #belibayarUnreachable(error: unknown, reference: string, message: string): never {
    logger.warn({ err: error, reference }, 'Belibayar request error')
    throw new Exception(message, { status: 502 })
  }

  async chargeQris(input: {
    reference: string
    amount: number
    customerName: string
    customerPhone: string
    expiredTimeSeconds: number
    callbackUrl?: string
  }): Promise<QrisChargeResult> {
    const apiKey = this.#getApiKey()
    const secret = this.#getSecret()
    if (!apiKey || !secret) {
      throw new Exception('Pembayaran QRIS sedang tidak tersedia.', { status: 503 })
    }

    const payload: Record<string, unknown> = {
      reference: input.reference,
      amount: input.amount,
      pay_method: { method: 'qris' },
      static_qr: false,
      customer_name: input.customerName,
      customer_email: placeholderEmailForPhone(input.customerPhone),
      expired_time: input.expiredTimeSeconds,
    }
    if (input.callbackUrl) {
      payload.callback_url = input.callbackUrl
    }

    const rawBody = JSON.stringify(payload)
    const signature = this.#signRawBody(rawBody, secret)
    const url = `${BELIBAYAR_BASE_URL}${this.#apiPrefix()}/payment/charge`

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'X-Api-Key': apiKey,
        'X-Signature': signature,
        'Content-Type': 'application/json',
      },
      body: rawBody,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    }).catch((error) =>
      this.#belibayarUnreachable(
        error,
        input.reference,
        'Gagal membuat kode QRIS. Silakan coba lagi atau bayar di toko.'
      )
    )

    const json = (await response
      .json()
      .catch(() => ({ success: false }))) as PaymentApiResponse<QrisChargeData>
    if (!response.ok || !json.success || !json.data) {
      logger.warn(
        { status: response.status, reference: input.reference, messages: json.messages },
        'Belibayar charge request failed'
      )
      throw new Exception('Gagal membuat kode QRIS. Silakan coba lagi atau bayar di toko.', {
        status: 502,
      })
    }

    const data = json.data
    if (
      !data.transaction_id ||
      !data.expired_at ||
      (!data.qr_content && !data.qr_url && !data.qr_code)
    ) {
      throw new Exception('Respons Belibayar tidak lengkap.', { status: 502 })
    }

    return {
      reference: data.reference ?? input.reference,
      transactionId: data.transaction_id,
      qrContent: data.qr_content ?? null,
      qrUrl: data.qr_url ?? data.qr_code ?? null,
      status: mapQrisStatus(data.status),
      expiresAt: DateTime.fromSeconds(data.expired_at),
    }
  }

  async inquiryStatus(reference: string): Promise<PaymentStatusResult> {
    const apiKey = this.#getApiKey()
    const secret = this.#getSecret()
    if (!apiKey || !secret) {
      throw new Exception('Pembayaran QRIS sedang tidak tersedia.', { status: 503 })
    }

    const timestamp = Math.floor(Date.now() / 1000).toString()
    const signature = this.#signLegacyGet(timestamp, secret)
    const url = `${BELIBAYAR_BASE_URL}${this.#apiPrefix()}/payment/status/${encodeURIComponent(reference)}`

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-Api-Key': apiKey,
        'X-Timestamp': timestamp,
        'X-Signature': signature,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    }).catch((error) =>
      this.#belibayarUnreachable(
        error,
        reference,
        'Gagal memeriksa status pembayaran. Coba beberapa saat lagi.'
      )
    )

    const json = (await response
      .json()
      .catch(() => ({ success: false }))) as PaymentApiResponse<PaymentStatusData>
    if (!response.ok || !json.success || !json.data) {
      logger.warn(
        { status: response.status, reference, messages: json.messages },
        'Belibayar status inquiry failed'
      )
      throw new Exception('Gagal memeriksa status pembayaran. Coba beberapa saat lagi.', {
        status: 502,
      })
    }

    const data = json.data
    return {
      reference: data.reference ?? reference,
      transactionId: data.transaction_id ?? null,
      status: mapQrisStatus(data.status),
      amount: typeof data.amount === 'number' ? data.amount : 0,
      paidAt: typeof data.paid_at === 'number' ? DateTime.fromSeconds(data.paid_at) : null,
      expiresAt: typeof data.expired_at === 'number' ? DateTime.fromSeconds(data.expired_at) : null,
    }
  }

  async cancelCharge(reference: string, reason?: string): Promise<boolean> {
    const apiKey = this.#getApiKey()
    const secret = this.#getSecret()
    if (!apiKey || !secret) {
      return false
    }

    const rawBody = JSON.stringify({
      reference,
      reason: reason ?? 'Dibatalkan oleh sistem merchant',
    })
    const signature = this.#signRawBody(rawBody, secret)
    const url = `${BELIBAYAR_BASE_URL}${this.#apiPrefix()}/payment/cancel`

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'X-Api-Key': apiKey,
          'X-Signature': signature,
          'Content-Type': 'application/json',
        },
        body: rawBody,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })

      const json = (await response.json()) as PaymentApiResponse<{ status?: string }>
      if (!response.ok || !json.success) {
        logger.warn(
          { status: response.status, reference, messages: json.messages },
          'Belibayar cancel request failed'
        )
        return false
      }

      return true
    } catch (error) {
      logger.warn({ error, reference }, 'Belibayar cancel request failed')
      return false
    }
  }

  // PAY-3, PAY-7: the single writer of Payment.status.
  async transitionPayment(
    payment: Payment,
    nextStatus: PaymentStatus,
    options: TransitionOptions,
    transaction: TransactionClientContract
  ): Promise<Payment> {
    const locked = await Payment.query({ client: transaction })
      .where('id', payment.id)
      .forUpdate()
      .firstOrFail()

    const current = locked.status as PaymentStatus
    if (!locked.canTransitionTo(nextStatus)) {
      throw new Exception(
        `Status pembayaran tidak bisa diubah dari "${PaymentStatusLabel[current]}" ke "${PaymentStatusLabel[nextStatus]}".`,
        { status: 409 }
      )
    }

    const updates: Partial<Payment> = { status: nextStatus }
    if (options.note !== undefined) updates.note = options.note
    if (options.settledAmount !== undefined) updates.settledAmount = options.settledAmount
    if (options.transactionId !== undefined) updates.transactionId = options.transactionId
    if (options.paidAt !== undefined) updates.paidAt = options.paidAt

    try {
      await locked.useTransaction(transaction).merge(updates).save()
    } catch (error) {
      const pgCode = (error as { code?: string; constraint?: string })?.code
      const constraint = (error as { constraint?: string })?.constraint
      if (pgCode === '23505' && constraint === 'payments_one_paid_per_order_unique') {
        throw new Exception('Pesanan ini sudah dibayar.', { status: 409 })
      }
      throw error
    }

    if (options.actor?.canAccessStaff()) {
      await ActivityLog.create(
        {
          userId: options.actor.id,
          orderId: locked.orderId,
          category: ActivityCategory.PAYMENT,
          action: 'payments.status',
          description: `Pembayaran #${locked.id}: ${PaymentStatusLabel[nextStatus]}`,
          isSensitive: false,
        },
        { client: transaction }
      )
    }

    return locked
  }

  async getPayPageContext(orderId: number) {
    const order = await Order.query()
      .where('id', orderId)
      .preload('user')
      .preload('bills', (bills) =>
        bills.whereNull('replaced_at').preload('lines', (lines) => lines.orderBy('id', 'asc'))
      )
      .firstOrFail()

    const activeBill = order.bills[0] ?? null
    const payments = await Payment.query().where('order_id', order.id).orderBy('id', 'desc')
    const paidPayment = payments.find((p) => p.status === PaymentStatus.PAID) ?? null
    const latestQris = payments.find((p) => p.method === PaymentMethod.QRIS) ?? null
    const methods = await this.settings.getPaymentMethodSettings()

    return {
      order,
      activeBill,
      paidPayment,
      latestQris,
      qrisAvailable: methods.qris && this.isQrisConfigured(),
      qrisEnabledByStore: methods.qris,
      qrisConfigured: this.isQrisConfigured(),
      cashAvailable: methods.cash,
    }
  }

  // PAY-1, CUST-10: create or return a live 15-minute QRIS charge (max 5 new charges / 15 min).
  async startQrisPayment(orderId: number): Promise<Payment> {
    const methods = await this.settings.getPaymentMethodSettings()
    if (!methods.qris || !this.isQrisConfigured()) {
      throw new Exception('Pembayaran QRIS sedang tidak tersedia. Silakan bayar di toko.', {
        status: 503,
      })
    }

    const order = await Order.query()
      .where('id', orderId)
      .preload('user')
      .preload('bills', (bills) => bills.whereNull('replaced_at'))
      .firstOrFail()

    if (order.status !== OrderStatus.AWAITING_PAYMENT) {
      throw new Exception(`Pesanan ${order.number()} tidak sedang menunggu pembayaran.`, {
        status: 409,
      })
    }

    const activeBill = order.bills[0]
    if (!activeBill) {
      throw new Exception(`Tagihan aktif untuk pesanan ${order.number()} belum tersedia.`, {
        status: 409,
      })
    }

    const alreadyPaid = await Payment.query()
      .where('order_id', order.id)
      .where('status', PaymentStatus.PAID)
      .first()
    if (alreadyPaid) {
      throw new Exception('Pesanan ini sudah dibayar.', { status: 409 })
    }

    const now = DateTime.now()
    const liveQris = await Payment.query()
      .where('order_id', order.id)
      .where('bill_id', activeBill.id)
      .where('method', PaymentMethod.QRIS)
      .where('status', PaymentStatus.PENDING)
      .where('expires_at', '>', now.toSQL()!)
      .orderBy('id', 'desc')
      .first()

    if (liveQris) {
      return liveQris
    }

    const windowStart = now.minus({ minutes: QRIS_RATE_WINDOW_MINUTES })
    const recentRow = await Payment.query()
      .where('order_id', order.id)
      .where('method', PaymentMethod.QRIS)
      .where('created_at', '>=', windowStart.toSQL()!)
      .count('* as total')
      .first()

    const recentCount = Number(recentRow?.$extras.total ?? 0)
    if (recentCount >= QRIS_MAX_CHARGES_PER_WINDOW) {
      throw new Exception(
        'Terlalu banyak permintaan kode QRIS. Tunggu beberapa menit sebelum mencoba lagi.',
        { status: 429 }
      )
    }

    const suffix = crypto.randomBytes(3).toString('hex')
    const reference = `${order.number()}-Q${recentCount + 1}-${suffix}`
    const expiredTimeSeconds = Math.floor(now.plus({ minutes: QRIS_EXPIRY_MINUTES }).toSeconds())

    const charge = await this.chargeQris({
      reference,
      amount: activeBill.total,
      customerName: order.user?.fullName ?? 'Pelanggan',
      customerPhone: order.user?.phone ?? '',
      expiredTimeSeconds,
    })

    return Payment.create({
      orderId: order.id,
      billId: activeBill.id,
      method: PaymentMethod.QRIS,
      channel: 'QRIS',
      status: PaymentStatus.PENDING,
      amount: activeBill.total,
      reference: charge.reference,
      transactionId: charge.transactionId,
      qrContent: charge.qrContent,
      qrUrl: charge.qrUrl,
      expiresAt: charge.expiresAt,
    })
  }

  // PAY-2, PAY-4, PAY-7: idempotently apply Belibayar status confirmed via inquiry.
  async applyQrisStatus(
    reference: string,
    qrisResult: PaymentStatusResult
  ): Promise<{ payment: Payment | null; changed: boolean }> {
    const outcome = await db.transaction(async (trx) => {
      const lookup = await Payment.query({ client: trx }).where('reference', reference).first()
      if (!lookup) {
        return { payment: null, changed: false }
      }

      // Lock Order before Payment to match cancelOrderByOwner and prevent deadlocks.
      const order = await Order.query({ client: trx })
        .where('id', lookup.orderId)
        .forUpdate()
        .firstOrFail()

      const payment = await Payment.query({ client: trx })
        .where('id', lookup.id)
        .forUpdate()
        .firstOrFail()

      const currentStatus = payment.status as PaymentStatus
      if (
        currentStatus === PaymentStatus.PAID &&
        qrisResult.status === 'paid' &&
        payment.method !== PaymentMethod.QRIS
      ) {
        logger.warn(
          { paymentId: payment.id, reference },
          'Belibayar reported paid for a payment corrected to another method'
        )
      }
      if (
        currentStatus !== PaymentStatus.PENDING &&
        currentStatus !== PaymentStatus.CANCEL_FAILED
      ) {
        return { payment, changed: false }
      }

      const activeBill = await Bill.query({ client: trx })
        .where('order_id', order.id)
        .whereNull('replaced_at')
        .first()

      const existingPaid = await Payment.query({ client: trx })
        .where('order_id', order.id)
        .where('status', PaymentStatus.PAID)
        .first()

      if (currentStatus === PaymentStatus.CANCEL_FAILED) {
        if (qrisResult.status === 'paid') {
          const updated = await this.transitionPayment(
            payment,
            PaymentStatus.REFUND_DUE,
            {
              actor: null,
              settledAmount: qrisResult.amount,
              transactionId: qrisResult.transactionId ?? payment.transactionId,
              paidAt: qrisResult.paidAt ?? DateTime.now(),
              note: 'Pembayaran masuk setelah pembatalan gagal',
            },
            trx
          )
          return { payment: updated, changed: true }
        }
        if (qrisResult.status === 'cancelled') {
          const updated = await this.transitionPayment(
            payment,
            PaymentStatus.CANCELLED,
            { actor: null, note: 'Dikonfirmasi dibatalkan oleh Belibayar' },
            trx
          )
          return { payment: updated, changed: true }
        }
        return { payment, changed: false }
      }

      // currentStatus === 'pending'
      if (qrisResult.status === 'paid') {
        if (
          existingPaid ||
          order.status === OrderStatus.CANCELLED ||
          !activeBill ||
          payment.billId !== activeBill.id
        ) {
          const updated = await this.transitionPayment(
            payment,
            PaymentStatus.REFUND_DUE,
            {
              actor: null,
              settledAmount: qrisResult.amount,
              transactionId: qrisResult.transactionId ?? payment.transactionId,
              paidAt: qrisResult.paidAt ?? DateTime.now(),
              note: 'Pembayaran QRIS masuk untuk pesanan yang sudah dibayar/dibatalkan/diganti',
            },
            trx
          )
          return { payment: updated, changed: true }
        }

        if (qrisResult.amount !== activeBill.total) {
          const updated = await this.transitionPayment(
            payment,
            PaymentStatus.AMOUNT_MISMATCH,
            {
              actor: null,
              settledAmount: qrisResult.amount,
              transactionId: qrisResult.transactionId ?? payment.transactionId,
              paidAt: qrisResult.paidAt ?? DateTime.now(),
              note: `Nominal Belibayar (${qrisResult.amount}) berbeda dengan tagihan (${activeBill.total})`,
            },
            trx
          )
          return { payment: updated, changed: true }
        }

        const updated = await this.transitionPayment(
          payment,
          PaymentStatus.PAID,
          {
            actor: null,
            settledAmount: qrisResult.amount,
            transactionId: qrisResult.transactionId ?? payment.transactionId,
            paidAt: qrisResult.paidAt ?? DateTime.now(),
          },
          trx
        )

        await this.#advanceOrderOnPaid(order, null, 'Pembayaran QRIS lunas', trx)

        return { payment: updated, changed: true }
      }

      if (qrisResult.status === 'expired') {
        const updated = await this.transitionPayment(
          payment,
          PaymentStatus.EXPIRED,
          { actor: null },
          trx
        )
        return { payment: updated, changed: true }
      }

      if (qrisResult.status === 'failed') {
        const updated = await this.transitionPayment(
          payment,
          PaymentStatus.FAILED,
          { actor: null },
          trx
        )
        return { payment: updated, changed: true }
      }

      if (qrisResult.status === 'cancelled') {
        const updated = await this.transitionPayment(
          payment,
          PaymentStatus.CANCELLED,
          { actor: null },
          trx
        )
        return { payment: updated, changed: true }
      }

      return { payment, changed: false }
    })

    if (outcome.changed && outcome.payment) {
      if (outcome.payment.status === PaymentStatus.PAID) {
        await this.#completePaidPaymentSideEffects(
          outcome.payment.orderId,
          outcome.payment.settledAmount ?? outcome.payment.amount,
          'Pembayaran QRIS lunas',
          null,
          { cancelOtherQris: false }
        )
      } else {
        this.#broadcastPaymentUpdate(outcome.payment.orderId, outcome.payment.status)
        signalOrderChanged(outcome.payment.orderId, { channels: ['order', 'admin_orders'] })
      }
    }

    return outcome
  }

  // PAY-2: verify X-Belibayar-Signature, skip withdrawal.* events, confirm via inquiry, apply.
  async handleWebhook(
    rawBody: string,
    signatureHeader: string | undefined
  ): Promise<{ ignored: boolean; changed: boolean }> {
    if (!rawBody) {
      logger.warn({ reason: 'missing_raw_body' }, 'Belibayar webhook rejected')
      throw new Exception('Payload webhook kosong.', { status: 400 })
    }
    if (!this.verifyWebhookSignature(rawBody, signatureHeader)) {
      throw new Exception('Signature webhook tidak valid.', { status: 403 })
    }

    let payload: Record<string, unknown>
    try {
      payload = JSON.parse(rawBody) as Record<string, unknown>
    } catch {
      throw new Exception('Payload webhook tidak valid.', { status: 400 })
    }

    // Belibayar sends withdrawal.* webhooks with an `event` key to the same URL; acknowledge 200.
    if (Object.hasOwn(payload, 'event')) {
      return { ignored: true, changed: false }
    }

    const reference = typeof payload.reference === 'string' ? payload.reference.trim() : ''
    if (!reference) {
      throw new Exception('Referensi webhook tidak ditemukan.', { status: 400 })
    }

    const inquiry = await this.inquiryStatus(reference)
    const result = await this.applyQrisStatus(reference, inquiry)
    return { ignored: false, changed: result.changed }
  }

  // STAFF-14, PAY-4: counter cash payment without calling Belibayar; cancels any live QRIS after commit.
  async recordCashPayment(orderId: number, cashReceived: number, actor: User): Promise<Payment> {
    const methods = await this.settings.getPaymentMethodSettings()
    if (!methods.cash) {
      throw new Exception('Pembayaran tunai sedang dinonaktifkan.', { status: 409 })
    }

    const created = await db.transaction(async (trx) => {
      const order = await Order.query({ client: trx })
        .where('id', orderId)
        .forUpdate()
        .firstOrFail()

      if (order.status !== OrderStatus.AWAITING_PAYMENT) {
        throw new Exception(`Pesanan ${order.number()} tidak sedang menunggu pembayaran.`, {
          status: 409,
        })
      }

      const activeBill = await Bill.query({ client: trx })
        .where('order_id', order.id)
        .whereNull('replaced_at')
        .first()

      if (!activeBill) {
        throw new Exception(`Tagihan aktif untuk pesanan ${order.number()} belum ada.`, {
          status: 409,
        })
      }

      if (cashReceived < activeBill.total) {
        throw new Exception('Uang tunai yang diterima kurang dari total tagihan.', {
          status: 422,
        })
      }

      let payment: Payment
      try {
        payment = await Payment.create(
          {
            orderId: order.id,
            billId: activeBill.id,
            method: PaymentMethod.CASH,
            channel: 'Tunai',
            status: PaymentStatus.PAID,
            amount: activeBill.total,
            settledAmount: activeBill.total,
            cashReceived,
            changeAmount: cashReceived - activeBill.total,
            paidAt: DateTime.now(),
            recordedById: actor.id,
          },
          { client: trx }
        )
      } catch (error) {
        const pgCode = (error as { code?: string; constraint?: string })?.code
        const constraint = (error as { constraint?: string })?.constraint
        if (pgCode === '23505' && constraint === 'payments_one_paid_per_order_unique') {
          throw new Exception('Pesanan ini sudah dibayar.', { status: 409 })
        }
        throw error
      }

      await ActivityLog.create(
        {
          userId: actor.id,
          orderId: order.id,
          category: ActivityCategory.PAYMENT,
          action: 'payments.cash',
          description: `${order.number()}: pembayaran tunai Rp${activeBill.total.toLocaleString('id-ID')} diterima`,
          isSensitive: false,
        },
        { client: trx }
      )

      await this.#advanceOrderOnPaid(order, actor, 'Pembayaran tunai diterima', trx)

      return payment
    })

    await this.#completePaidPaymentSideEffects(
      orderId,
      created.amount,
      'Pesanan dibayar tunai',
      actor
    )
    return created
  }

  // MSG-1.1 (GUEST-9, MSG-3): send walk-in order_received after commit when payment becomes paid.
  // When WHATSAPP_ENABLED=false, WhatsAppService.sendMessage returns early without sending (D123).
  async #sendWalkInOrderReceived(orderId: number, amountPaid: number): Promise<void> {
    try {
      const order = await Order.query().where('id', orderId).preload('user').first()
      if (!order || order.source !== OrderSource.WALK_IN || !order.user?.phone) {
        return
      }
      const text = walkInReceivedText({ id: order.id, number: order.number() }, amountPaid)
      await this.whatsapp.sendMessage(order.user.phone, text, 'order_received')
    } catch (error) {
      logger.warn({ err: error, orderId }, 'Walk-in order received message failed')
    }
  }

  // PAY-4: cancel any live pending QRIS charges after commit (never throws to caller).
  async cancelLiveQrisPayments(
    orderId: number,
    reason: string,
    actor: User | null = null
  ): Promise<void> {
    const pendingQris = await Payment.query()
      .where('order_id', orderId)
      .where('method', PaymentMethod.QRIS)
      .where('status', PaymentStatus.PENDING)
      .whereNotNull('reference')

    for (const payment of pendingQris) {
      if (!payment.reference) continue
      const ok = await this.cancelCharge(payment.reference, reason)
      await db.transaction(async (trx) => {
        const locked = await Payment.query({ client: trx })
          .where('id', payment.id)
          .forUpdate()
          .first()
        if (!locked || locked.status !== PaymentStatus.PENDING) {
          return
        }
        await this.transitionPayment(
          locked,
          ok ? PaymentStatus.CANCELLED : PaymentStatus.CANCEL_FAILED,
          { actor, note: reason },
          trx
        )
      })
    }
  }

  // PAY-6: send due payment reminders for online orders in 10:00–15:00 Asia/Jakarta. Never calls Belibayar.
  async sendDuePaymentReminders(now: DateTime = DateTime.now()): Promise<{
    checked: number
    sent: number
    skippedOutsideWindow: boolean
    skippedDisabled: boolean
  }> {
    if (!this.whatsapp.isEnabled()) {
      return { checked: 0, sent: 0, skippedOutsideWindow: false, skippedDisabled: true }
    }

    const jakartaNow = now.setZone(ZONE)
    if (
      jakartaNow.hour < REMINDER_WINDOW_START_HOUR ||
      jakartaNow.hour >= REMINDER_WINDOW_END_HOUR
    ) {
      return { checked: 0, sent: 0, skippedOutsideWindow: true, skippedDisabled: false }
    }

    const candidates = await Order.query()
      .where('source', OrderSource.ONLINE)
      .where('status', OrderStatus.AWAITING_PAYMENT)
      .preload('user')
      .preload('bills', (bills) => bills.whereNull('replaced_at'))
      .preload('payments')

    let sent = 0
    for (const order of candidates) {
      const activeBill = order.bills[0]
      if (!activeBill || !order.user?.phone) {
        continue
      }

      const hasPaid = order.payments.some((p) => p.status === PaymentStatus.PAID)
      const hasMismatch = order.payments.some((p) => p.status === PaymentStatus.AMOUNT_MISMATCH)
      if (hasPaid || hasMismatch) {
        continue
      }

      const dueAt = nextPaymentReminderAt(activeBill.createdAt, order.lastPaymentRemindedAt)
      if (jakartaNow < dueAt) {
        continue
      }

      try {
        const text = paymentReminderText({ id: order.id, number: order.number() }, activeBill.total)
        const result = await this.whatsapp.sendMessage(order.user.phone, text, 'payment_reminder')
        if (result.sent) {
          await order.merge({ lastPaymentRemindedAt: now }).save()
          sent += 1
        }
      } catch (error) {
        logger.warn({ err: error, orderId: order.id }, 'Payment reminder send failed')
      }
    }

    return { checked: candidates.length, sent, skippedOutsideWindow: false, skippedDisabled: false }
  }

  /**
   * Shared inside-transaction step when a payment becomes `paid`: moves `awaiting_payment`
   * orders to `in_cleaning` idempotently.
   */
  async #advanceOrderOnPaid(
    order: Order,
    actor: User | null,
    note: string,
    trx: TransactionClientContract
  ): Promise<void> {
    if (order.status === OrderStatus.AWAITING_PAYMENT) {
      await this.orderService.transitionOrder(order, OrderStatus.IN_CLEANING, { actor, note }, trx)
    }
  }

  /**
   * Shared after-commit side effects when a payment becomes `paid`: cancels any remaining live
   * QRIS (PAY-4), broadcasts Transmit update, and sends walk-in MSG-1.1 once (D125, D123).
   */
  async #completePaidPaymentSideEffects(
    orderId: number,
    amountPaid: number,
    cancelReason: string,
    actor: User | null,
    options: { cancelOtherQris?: boolean } = {}
  ): Promise<void> {
    if (options.cancelOtherQris !== false) {
      await this.cancelLiveQrisPayments(orderId, cancelReason, actor)
    }
    this.#broadcastPaymentUpdate(orderId, PaymentStatus.PAID)
    await this.#sendWalkInOrderReceived(orderId, amountPaid)
  }

  async #assertNoOtherPaidPayment(
    orderId: number,
    exceptPaymentId: number,
    trx: TransactionClientContract
  ): Promise<void> {
    const otherPaid = await Payment.query({ client: trx })
      .where('order_id', orderId)
      .where('status', PaymentStatus.PAID)
      .whereNot('id', exceptPaymentId)
      .first()
    if (otherPaid) {
      throw new Exception('Pesanan ini sudah memiliki pembayaran lunas lain.', { status: 409 })
    }
  }

  /**
   * Owner payment correction (OWN-4, PAY-4, PAY-7): updates method/channel/amount and/or sets
   * an unpaid payment to `paid` with a required reason and sensitive activity log entry.
   */
  async correctPayment(
    orderId: number,
    paymentId: number,
    input: PaymentCorrectionInput,
    owner: User
  ): Promise<Payment> {
    if (!owner.canAccessAdmin()) {
      throw new Exception('Hanya pemilik yang dapat mengoreksi pembayaran.', { status: 403 })
    }

    const existing = await Payment.query()
      .where('id', paymentId)
      .where('order_id', orderId)
      .firstOrFail()

    if (
      input.markAsPaid &&
      existing.status === PaymentStatus.PENDING &&
      existing.method === PaymentMethod.QRIS &&
      existing.reference
    ) {
      if (!this.isQrisConfigured()) {
        throw new Exception(
          'QRIS masih aktif di penyedia pembayaran. Coba lagi atau cek ulang di Rekonsiliasi.',
          { status: 409 }
        )
      }
      const cancelledAtProvider = await this.cancelCharge(existing.reference, input.reason)
      if (!cancelledAtProvider) {
        throw new Exception(
          'QRIS masih aktif di penyedia pembayaran. Coba lagi atau cek ulang di Rekonsiliasi.',
          { status: 409 }
        )
      }
    }

    const { updatedPayment, becamePaid, amountPaid } = await db.transaction(async (trx) => {
      // Lock Order before Payment to match cancelOrderByOwner and prevent deadlocks.
      const order = await Order.query({ client: trx })
        .where('id', orderId)
        .forUpdate()
        .firstOrFail()

      // Scope by both paymentId and orderId so a nested route cannot touch another order's payment.
      const locked = await Payment.query({ client: trx })
        .where('id', paymentId)
        .where('order_id', orderId)
        .forUpdate()
        .firstOrFail()

      if (locked.status !== existing.status) {
        throw new Exception('Status pembayaran baru saja berubah. Muat ulang dan coba lagi.', {
          status: 409,
        })
      }

      const changes: string[] = []
      if (input.method !== undefined && input.method !== locked.method) {
        changes.push(
          `metode ${PaymentMethodLabel[locked.method as PaymentMethod] ?? locked.method} → ${PaymentMethodLabel[input.method]}`
        )
        locked.method = input.method
      }

      if (input.channel !== undefined) {
        const nextChannel = input.channel?.trim() || null
        if (nextChannel !== locked.channel) {
          changes.push(`kanal "${locked.channel ?? '-'}" → "${nextChannel ?? '-'}"`)
          locked.channel = nextChannel
        }
      }

      if (input.amount !== undefined && input.amount !== locked.amount) {
        changes.push(`nominal ${formatRupiah(locked.amount)} → ${formatRupiah(input.amount)}`)
        locked.amount = input.amount
      }

      if (changes.length > 0) {
        locked.note = input.reason
        await locked.useTransaction(trx).save()
      }

      let markedPaid = false
      let current = locked
      if (input.markAsPaid) {
        if (order.status === OrderStatus.CANCELLED) {
          throw new Exception('Pesanan yang dibatalkan tidak bisa ditandai lunas.', { status: 409 })
        }
        if (order.status !== OrderStatus.AWAITING_PAYMENT) {
          throw new Exception('Pesanan tidak sedang menunggu pembayaran.', { status: 409 })
        }
        if (!CORRECTABLE_TO_PAID_STATUSES.has(locked.status as PaymentStatus)) {
          throw new Exception(
            `Pembayaran berstatus "${PaymentStatusLabel[locked.status as PaymentStatus]}" tidak dapat diubah ke lunas.`,
            { status: 409 }
          )
        }

        await this.#assertNoOtherPaidPayment(order.id, locked.id, trx)

        try {
          current = await this.transitionPayment(
            locked,
            PaymentStatus.PAID,
            {
              actor: owner,
              note: input.reason,
              paidAt: locked.paidAt ?? DateTime.now(),
              settledAmount: locked.amount,
            },
            trx
          )
        } catch (error) {
          const pgCode = (error as { code?: string; constraint?: string })?.code
          const constraint = (error as { constraint?: string })?.constraint
          if (pgCode === '23505' && constraint === 'payments_one_paid_per_order_unique') {
            throw new Exception('Pesanan ini sudah memiliki pembayaran lunas lain.', {
              status: 409,
            })
          }
          throw error
        }

        await this.#advanceOrderOnPaid(
          order,
          owner,
          `Koreksi pembayaran lunas: ${input.reason}`,
          trx
        )
        changes.push('status → Lunas')
        markedPaid = true
      }

      await ActivityLog.create(
        {
          userId: owner.id,
          orderId: order.id,
          category: ActivityCategory.PAYMENT,
          action: 'payments.correct',
          description: `${order.number()}: koreksi pembayaran #${current.id} (${changes.join(', ') || 'catatan diperbarui'}) — ${input.reason}`,
          isSensitive: true,
        },
        { client: trx }
      )

      if (!markedPaid && changes.length > 0) {
        signalOrderChanged(order.id, { channels: ['order', 'admin_orders'] }, trx)
      }

      return {
        updatedPayment: current,
        becamePaid: markedPaid,
        amountPaid: current.settledAmount ?? current.amount,
      }
    })

    if (becamePaid) {
      await this.#completePaidPaymentSideEffects(
        orderId,
        amountPaid,
        'Pembayaran dikoreksi lunas',
        owner
      )
    }

    return updatedPayment
  }

  private reconciliationQuery(
    windowStart: DateTime,
    options: { flaggedOnly?: boolean; now?: DateTime } = {}
  ) {
    const query = Payment.query()
      .where('method', PaymentMethod.QRIS)
      .where((scope) => {
        scope
          .where('created_at', '>=', windowStart.toJSDate())
          .orWhereIn('status', [
            PaymentStatus.REFUND_DUE,
            PaymentStatus.CANCEL_FAILED,
            PaymentStatus.AMOUNT_MISMATCH,
          ])
          .orWhere((subQuery) => {
            subQuery
              .where('status', PaymentStatus.PAID)
              .whereHas('order', (oq) => oq.where('status', OrderStatus.AWAITING_PAYMENT))
          })
      })

    if (options.flaggedOnly) {
      const now = options.now ?? DateTime.now()
      query.where((flagScope) => {
        flagScope
          .whereIn('status', [
            PaymentStatus.REFUND_DUE,
            PaymentStatus.CANCEL_FAILED,
            PaymentStatus.AMOUNT_MISMATCH,
          ])
          .orWhere((subQuery) => {
            subQuery
              .where('status', PaymentStatus.PAID)
              .whereHas('order', (oq) => oq.where('status', OrderStatus.AWAITING_PAYMENT))
          })
          .orWhere((subQuery) => {
            subQuery
              .where('status', PaymentStatus.PENDING)
              .whereNotNull('expires_at')
              .where('expires_at', '<', now.toJSDate())
          })
      })
    }

    return query
  }

  /**
   * Counts QRIS charges needing attention using the same query and flag rules as
   * `listReconciliationPayments` (OWN-2, OWN-5).
   */
  async getReconciliationSummary(now: DateTime = DateTime.now()): Promise<ReconciliationSummary> {
    const windowStart = now.setZone(ZONE).startOf('day').minus({ days: RECONCILIATION_WINDOW_DAYS })
    const payments = await this.reconciliationQuery(windowStart).preload('order', (oq) =>
      oq.select('id', 'status')
    )

    const summary: ReconciliationSummary = {
      total: 0,
      refundDue: 0,
      amountMismatch: 0,
      cancelFailed: 0,
      paidOrderWaiting: 0,
      pendingExpired: 0,
    }

    for (const payment of payments) {
      const flags = reconciliationFlagsFor(
        payment.status as PaymentStatus,
        payment.order.status,
        payment.expiresAt,
        now
      )
      if (flags.length === 0) {
        continue
      }
      summary.total += 1
      if (flags.includes('refund_due')) summary.refundDue += 1
      if (flags.includes('amount_mismatch')) summary.amountMismatch += 1
      if (flags.includes('cancel_failed')) summary.cancelFailed += 1
      if (flags.includes('paid_order_waiting')) summary.paidOrderWaiting += 1
      if (flags.includes('pending_expired')) summary.pendingExpired += 1
    }

    return summary
  }

  /**
   * Lists recent QRIS charges (30-day window) plus any older unresolved flagged charges for
   * `/admin/rekonsiliasi` with server-side pagination (OWN-5).
   */
  async listReconciliationPayments(
    options: { page?: number; perPage?: number; filter?: ReconciliationFilter; now?: DateTime } = {}
  ): Promise<ReconciliationPage> {
    const page = Math.max(1, options.page ?? 1)
    const perPage = Math.min(100, Math.max(1, options.perPage ?? 25))
    const now = options.now ?? DateTime.now()
    const windowStart = now.setZone(ZONE).startOf('day').minus({ days: RECONCILIATION_WINDOW_DAYS })
    const summary = await this.getReconciliationSummary(now)
    const activeFilter: ReconciliationFilter =
      options.filter ?? (summary.total > 0 ? 'cek' : 'semua')

    const paginated = await this.reconciliationQuery(windowStart, {
      flaggedOnly: activeFilter === 'cek',
      now,
    })
      .preload('order', (oq) => oq.preload('user'))
      .orderBy('createdAt', 'desc')
      .orderBy('id', 'desc')
      .paginate(page, perPage)

    const items: ReconciliationPaymentItem[] = paginated.all().map((payment) => {
      const status = payment.status as PaymentStatus
      const flags = reconciliationFlagsFor(status, payment.order.status, payment.expiresAt, now)

      return {
        id: payment.id,
        orderId: payment.orderId,
        orderNumber: payment.order.number(),
        orderStatus: payment.order.status,
        customerName: payment.order.user.fullName,
        status,
        statusLabel: PaymentStatusLabel[status],
        amount: payment.amount,
        settledAmount: payment.settledAmount,
        reference: payment.reference,
        expiresAtLabel: payment.expiresAt
          ? payment.expiresAt.setZone(ZONE).setLocale('id').toFormat('d LLL yyyy, HH.mm')
          : null,
        paidAtLabel: payment.paidAt
          ? payment.paidAt.setZone(ZONE).setLocale('id').toFormat('d LLL yyyy, HH.mm')
          : null,
        createdAtLabel: payment.createdAt
          .setZone(ZONE)
          .setLocale('id')
          .toFormat('d LLL yyyy, HH.mm'),
        note: payment.note,
        flags,
      }
    })

    return {
      items,
      filter: activeFilter,
      flaggedCount: summary.total,
      meta: {
        total: paginated.total,
        perPage: paginated.perPage,
        currentPage: paginated.currentPage,
        lastPage: paginated.lastPage,
      },
      qrisConfigured: this.isQrisConfigured(),
    }
  }

  /**
   * Re-checks a QRIS charge with Belibayar (`inquiryStatus` + `applyQrisStatus`) and advances
   * `awaiting_payment` orders idempotently if already `paid` (OWN-5, D128).
   */
  async recheckQrisPayment(paymentId: number, note: string, owner: User): Promise<Payment> {
    if (!this.isQrisConfigured()) {
      throw new Exception('Konfigurasi Belibayar belum tersedia.', { status: 409 })
    }

    const payment = await Payment.query().where('id', paymentId).preload('order').firstOrFail()
    if (payment.method !== PaymentMethod.QRIS || !payment.reference) {
      throw new Exception('Pembayaran ini tidak memiliki referensi QRIS Belibayar.', {
        status: 409,
      })
    }

    const inquiry = await this.inquiryStatus(payment.reference)
    const outcome = await this.applyQrisStatus(payment.reference, inquiry)
    const latest = outcome.payment ?? (await Payment.findOrFail(paymentId))

    if (latest.status === PaymentStatus.PAID) {
      await this.advancePaidOrder(paymentId, note, owner, { logPrefix: 'Cek ulang QRIS' })
    } else {
      await ActivityLog.create({
        userId: owner.id,
        orderId: payment.orderId,
        category: ActivityCategory.PAYMENT,
        action: 'payments.reconcile.recheck',
        description: `${payment.order.number()}: cek ulang QRIS #${payment.id} (${PaymentStatusLabel[latest.status as PaymentStatus]}) — ${note}`,
        isSensitive: false,
      })
    }

    return latest
  }

  /**
   * Idempotently advances an order stuck in `awaiting_payment` when its QRIS payment is `paid`
   * (OWN-5, D128). Works even without Belibayar keys.
   */
  async advancePaidOrder(
    paymentId: number,
    note: string,
    owner: User,
    options: { logPrefix?: string } = {}
  ): Promise<void> {
    const lookup = await Payment.findOrFail(paymentId)

    const { orderId, amountPaid, movedOrder } = await db.transaction(async (trx) => {
      // Lock Order before Payment to match cancelOrderByOwner and prevent deadlocks.
      const order = await Order.query({ client: trx })
        .where('id', lookup.orderId)
        .forUpdate()
        .firstOrFail()

      const locked = await Payment.query({ client: trx })
        .where('id', paymentId)
        .forUpdate()
        .firstOrFail()

      if (locked.status !== PaymentStatus.PAID) {
        throw new Exception('Pembayaran ini belum berstatus lunas.', { status: 409 })
      }

      const wasWaiting = order.status === OrderStatus.AWAITING_PAYMENT
      await this.#advanceOrderOnPaid(order, owner, note, trx)

      await ActivityLog.create(
        {
          userId: owner.id,
          orderId: order.id,
          category: ActivityCategory.PAYMENT,
          action: 'payments.reconcile.advance',
          description: `${order.number()}: ${options.logPrefix ?? 'lanjutkan pesanan lunas'} #${locked.id} — ${note}`,
          isSensitive: false,
        },
        { client: trx }
      )

      return {
        orderId: order.id,
        amountPaid: locked.settledAmount ?? locked.amount,
        movedOrder: wasWaiting,
      }
    })

    if (movedOrder) {
      await this.#completePaidPaymentSideEffects(
        orderId,
        amountPaid,
        'Pesanan dilanjutkan setelah pembayaran lunas',
        owner
      )
    }
  }

  /**
   * Marks a `refund_due` payment as `refunded` after an out-of-band refund (OWN-5, PAY-7).
   */
  async markPaymentRefunded(paymentId: number, note: string, owner: User): Promise<Payment> {
    return db.transaction(async (trx) => {
      const locked = await Payment.query({ client: trx })
        .where('id', paymentId)
        .preload('order')
        .forUpdate()
        .firstOrFail()

      const updated = await this.transitionPayment(
        locked,
        PaymentStatus.REFUNDED,
        { actor: owner, note },
        trx
      )

      await ActivityLog.create(
        {
          userId: owner.id,
          orderId: locked.orderId,
          category: ActivityCategory.PAYMENT,
          action: 'payments.reconcile.refunded',
          description: `${locked.order.number()}: tandai refund selesai #${locked.id} — ${note}`,
          isSensitive: false,
        },
        { client: trx }
      )

      signalOrderChanged(locked.orderId, { channels: ['order', 'admin_orders'] }, trx)

      return updated
    })
  }

  /**
   * Resolves an `amount_mismatch` payment by accepting it as `paid` (if no other paid payment
   * exists) or marking it `refunded` (OWN-5, PAY-7).
   */
  async resolveAmountMismatch(
    paymentId: number,
    resolution: 'accept' | 'refund',
    note: string,
    owner: User
  ): Promise<Payment> {
    const lookup = await Payment.findOrFail(paymentId)

    const { updatedPayment, acceptedPaid, amountPaid } = await db.transaction(async (trx) => {
      // Lock Order before Payment to match cancelOrderByOwner and prevent deadlocks.
      const order = await Order.query({ client: trx })
        .where('id', lookup.orderId)
        .forUpdate()
        .firstOrFail()

      const locked = await Payment.query({ client: trx })
        .where('id', paymentId)
        .forUpdate()
        .firstOrFail()

      if (locked.status !== PaymentStatus.AMOUNT_MISMATCH) {
        throw new Exception('Pembayaran ini tidak berstatus nominal tidak cocok.', {
          status: 409,
        })
      }

      if (resolution === 'accept') {
        if (order.status === OrderStatus.CANCELLED) {
          throw new Exception('Pesanan yang dibatalkan tidak bisa menerima pembayaran.', {
            status: 409,
          })
        }
        await this.#assertNoOtherPaidPayment(order.id, locked.id, trx)

        const updated = await this.transitionPayment(
          locked,
          PaymentStatus.PAID,
          { actor: owner, note, paidAt: locked.paidAt ?? DateTime.now() },
          trx
        )
        await this.#advanceOrderOnPaid(order, owner, `Selisih diterima: ${note}`, trx)

        await ActivityLog.create(
          {
            userId: owner.id,
            orderId: order.id,
            category: ActivityCategory.PAYMENT,
            action: 'payments.reconcile.mismatch_accept',
            description: `${order.number()}: terima selisih pembayaran #${locked.id} — ${note}`,
            isSensitive: true,
          },
          { client: trx }
        )

        return {
          updatedPayment: updated,
          acceptedPaid: true,
          amountPaid: updated.settledAmount ?? updated.amount,
        }
      }

      const updated = await this.transitionPayment(
        locked,
        PaymentStatus.REFUNDED,
        { actor: owner, note },
        trx
      )
      await ActivityLog.create(
        {
          userId: owner.id,
          orderId: order.id,
          category: ActivityCategory.PAYMENT,
          action: 'payments.reconcile.mismatch_refund',
          description: `${order.number()}: refund selisih pembayaran #${locked.id} — ${note}`,
          isSensitive: false,
        },
        { client: trx }
      )

      signalOrderChanged(order.id, { channels: ['order', 'admin_orders'] }, trx)

      return { updatedPayment: updated, acceptedPaid: false, amountPaid: 0 }
    })

    if (acceptedPaid) {
      await this.#completePaidPaymentSideEffects(
        updatedPayment.orderId,
        amountPaid,
        'Selisih pembayaran diterima',
        owner
      )
    }

    return updatedPayment
  }

  /**
   * Retries cancelling a `cancel_failed` QRIS charge at Belibayar (OWN-5, PAY-7).
   */
  async retryFailedCancel(paymentId: number, note: string, owner: User): Promise<Payment> {
    if (!this.isQrisConfigured()) {
      throw new Exception('Konfigurasi Belibayar belum tersedia.', { status: 409 })
    }

    const payment = await Payment.query().where('id', paymentId).preload('order').firstOrFail()
    if (payment.status !== PaymentStatus.CANCEL_FAILED || !payment.reference) {
      throw new Exception('Pembayaran ini tidak dalam status gagal dibatalkan.', { status: 409 })
    }

    const ok = await this.cancelCharge(payment.reference, note)
    if (!ok) {
      await ActivityLog.create({
        userId: owner.id,
        orderId: payment.orderId,
        category: ActivityCategory.PAYMENT,
        action: 'payments.reconcile.retry_cancel_failed',
        description: `${payment.order.number()}: coba ulang batal QRIS #${payment.id} gagal — ${note}`,
        isSensitive: false,
      })
      throw new Exception('Pembatalan ke Belibayar masih gagal. Coba lagi atau tandai selesai.', {
        status: 502,
      })
    }

    return db.transaction(async (trx) => {
      const locked = await Payment.query({ client: trx })
        .where('id', paymentId)
        .forUpdate()
        .firstOrFail()
      const updated = await this.transitionPayment(
        locked,
        PaymentStatus.CANCELLED,
        { actor: owner, note },
        trx
      )
      await ActivityLog.create(
        {
          userId: owner.id,
          orderId: payment.orderId,
          category: ActivityCategory.PAYMENT,
          action: 'payments.reconcile.retry_cancel',
          description: `${payment.order.number()}: coba ulang batal QRIS #${payment.id} berhasil — ${note}`,
          isSensitive: false,
        },
        { client: trx }
      )
      signalOrderChanged(payment.orderId, { channels: ['order', 'admin_orders'] }, trx)
      return updated
    })
  }

  /**
   * Marks a `cancel_failed` QRIS charge as handled (`cancelled`) manually (OWN-5, PAY-7).
   */
  async markCancelFailedHandled(paymentId: number, note: string, owner: User): Promise<Payment> {
    return db.transaction(async (trx) => {
      const locked = await Payment.query({ client: trx })
        .where('id', paymentId)
        .preload('order')
        .forUpdate()
        .firstOrFail()

      if (locked.status !== PaymentStatus.CANCEL_FAILED) {
        throw new Exception('Pembayaran ini tidak dalam status gagal dibatalkan.', { status: 409 })
      }

      const updated = await this.transitionPayment(
        locked,
        PaymentStatus.CANCELLED,
        { actor: owner, note },
        trx
      )
      await ActivityLog.create(
        {
          userId: owner.id,
          orderId: locked.orderId,
          category: ActivityCategory.PAYMENT,
          action: 'payments.reconcile.cancel_handled',
          description: `${locked.order.number()}: tandai batal gagal selesai #${locked.id} — ${note}`,
          isSensitive: false,
        },
        { client: trx }
      )
      signalOrderChanged(locked.orderId, { channels: ['order', 'admin_orders'] }, trx)
      return updated
    })
  }
}
