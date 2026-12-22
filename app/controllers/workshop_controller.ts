import { inject } from '@adonisjs/core'
import { urlFor } from '@adonisjs/core/services/url_builder'
import type { HttpContext } from '@adonisjs/core/http'
import { appUrl } from '#config/app'
import { ItemKindLabel } from '#enums/item_kind_enum'
import { OrderAddressKind } from '#enums/order_address_kind_enum'
import { OrderItemPhase } from '#enums/order_item_phase_enum'
import { OrderSource } from '#enums/order_source_enum'
import { OrderStatus, OrderStatusLabel } from '#enums/order_status_enum'
import { PaymentMethodLabel } from '#enums/payment_method_enum'
import { ReturnMethod, ReturnMethodLabel } from '#enums/return_method_enum'
import { ZONE } from '#helpers/opening_hours'
import { formatRupiah } from '#helpers/money'
import { billReadyText, whatsappMessageUrl } from '#helpers/order_messages'
import { fieldError } from '#helpers/validation'
import type BillLine from '#models/bill_line'
import type Order from '#models/order'
import WhatsAppService from '#services/whatsapp_service'
import WorkshopService from '#services/workshop_service'
import { saveInspectionValidator } from '#validators/workshop_validator'

function workshopItemSummary(order: Order): string {
  const inspected = order.items.filter((item) => item.phase === OrderItemPhase.INSPECTED)
  const list =
    inspected.length > 0
      ? inspected
      : order.items.filter((item) => item.phase === OrderItemPhase.DECLARED)
  const counts = new Map<string, number>()
  for (const item of list) {
    const label = ItemKindLabel[item.itemKind]
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  return Array.from(counts.entries())
    .map(([label, count]) => `${count} ${label.toLowerCase()}`)
    .join(', ')
}

@inject()
export default class WorkshopController {
  constructor(
    protected workshop: WorkshopService,
    protected whatsapp: WhatsAppService
  ) {}

  async index({ inertia }: HttpContext) {
    const queue = await this.workshop.listWorkshopQueue()
    const whatsappEnabled = this.whatsapp.isEnabled()

    function serializeRow(order: Order) {
      const activeBill = order.bills[0] ?? null
      const phone = order.user?.phone ?? null
      const showBillWhatsapp =
        !whatsappEnabled &&
        order.status === OrderStatus.AWAITING_PAYMENT &&
        order.source === OrderSource.ONLINE &&
        activeBill !== null &&
        phone !== null

      return {
        id: order.id,
        number: order.number(),
        status: order.status,
        statusLabel: OrderStatusLabel[order.status],
        source: order.source,
        returnMethod: order.returnMethod,
        returnMethodLabel:
          ReturnMethodLabel[order.returnMethod as ReturnMethod] ?? order.returnMethod,
        customerName: order.user?.fullName ?? 'Pelanggan',
        itemSummary: workshopItemSummary(order),
        billTotal: activeBill?.total ?? null,
        createdAt: order.createdAt.toISO()!,
        whatsappUrl: showBillWhatsapp
          ? whatsappMessageUrl(
              phone,
              billReadyText({ id: order.id, number: order.number() }, activeBill.total)
            )
          : null,
      }
    }

    return inertia.render('staff/process/queue', {
      periksa: queue.periksa.map(serializeRow),
      bayar: queue.bayar.map(serializeRow),
      cuci: queue.cuci.map(serializeRow),
      ambil: queue.ambil.map(serializeRow),
      total: queue.total,
    })
  }

  async startInspection({ auth, params, response, session }: HttpContext) {
    const order = await this.workshop.startInspection(Number(params.id), auth.user!)
    session.flash('success', `Pemeriksaan ${order.number()} dimulai.`)
    return response.redirect().toRoute('staff.process.inspect', { id: order.id })
  }

  async showInspection({ inertia, params }: HttpContext) {
    const { order, activeBill, services } = await this.workshop.getInspectionContext(
      Number(params.id)
    )

    const declaredItems = order.items
      .filter((item) => item.phase === OrderItemPhase.DECLARED)
      .map((item) => ({
        id: item.id,
        itemKind: item.itemKind,
        brand: item.brand,
        type: item.type,
        size: item.size,
      }))

    const linesByItem = new Map<number, BillLine[]>()
    if (activeBill) {
      for (const line of activeBill.lines) {
        const list = linesByItem.get(line.orderItemId) ?? []
        list.push(line)
        linesByItem.set(line.orderItemId, list)
      }
    }

    const inspectedItems = order.items
      .filter((item) => item.phase === OrderItemPhase.INSPECTED)
      .map((item) => {
        const itemLines = linesByItem.get(item.id) ?? []
        const mainLine = itemLines.find((line) => line.serviceType === 'main') ?? null
        const addonLines = itemLines.filter((line) => line.serviceType === 'addon')
        return {
          id: item.id,
          itemKind: item.itemKind,
          name: item.name ?? item.displayName(),
          size: item.size ?? '',
          conditionNote: item.conditionNote ?? '',
          mainServiceId: mainLine?.serviceId ?? null,
          mainChargedPrice: mainLine?.chargedPrice ?? null,
          addons: addonLines.map((line) => ({
            serviceId: line.serviceId,
            chargedPrice: line.chargedPrice,
          })),
        }
      })

    const whatsappUrl =
      !this.whatsapp.isEnabled() &&
      order.status === OrderStatus.AWAITING_PAYMENT &&
      order.source === OrderSource.ONLINE &&
      activeBill &&
      order.user?.phone
        ? whatsappMessageUrl(
            order.user.phone,
            billReadyText({ id: order.id, number: order.number() }, activeBill.total)
          )
        : null

    return inertia.render('staff/process/inspection', {
      order: {
        id: order.id,
        number: order.number(),
        status: order.status,
        statusLabel: OrderStatusLabel[order.status],
        source: order.source,
        returnMethod: order.returnMethod,
        returnMethodLabel:
          ReturnMethodLabel[order.returnMethod as ReturnMethod] ?? order.returnMethod,
        note: order.note,
        customerName: order.user?.fullName ?? 'Pelanggan',
      },
      declaredItems,
      inspectedItems,
      activeBill: activeBill
        ? {
            id: activeBill.id,
            total: activeBill.total,
            updatedAt: activeBill.updatedAt.toISO()!,
          }
        : null,
      whatsappUrl,
      services: services.map((service) => ({
        id: service.id,
        name: service.name,
        description: service.description ?? null,
        type: service.type,
        itemKinds: service.itemKinds,
        price: service.price,
        isStartingFrom: service.isStartingFrom,
      })),
    })
  }

  async saveInspection({ auth, params, request, response, session }: HttpContext) {
    const payload = await request.validateUsing(saveInspectionValidator)
    const { order, bill, isReinspection } = await this.workshop.saveInspection(
      Number(params.id),
      payload,
      auth.user!
    )

    session.flash(
      'success',
      isReinspection
        ? `Tagihan ${order.number()} diperbarui (${formatRupiah(bill.total)}).`
        : `Pemeriksaan ${order.number()} disimpan (${formatRupiah(bill.total)}).`
    )
    if (order.source === OrderSource.WALK_IN) {
      return response.redirect().toRoute('staff.walkin.pay', { id: order.id })
    }
    return response.redirect().toRoute('staff.process.inspect', { id: order.id })
  }

  async showWashing({ inertia, params }: HttpContext) {
    const { order, activeBill } = await this.workshop.getWashingContext(Number(params.id))

    return inertia.render('staff/process/washing', {
      order: {
        id: order.id,
        number: order.number(),
        status: order.status,
        statusLabel: OrderStatusLabel[order.status],
        returnMethod: order.returnMethod,
        returnMethodLabel:
          ReturnMethodLabel[order.returnMethod as ReturnMethod] ?? order.returnMethod,
        customerName: order.user?.fullName ?? 'Pelanggan',
        note: order.note,
      },
      items: order.items.map((item) => {
        const services = (activeBill?.lines ?? [])
          .filter((line) => line.orderItemId === item.id)
          .map((line) => line.serviceName)
          .join(' + ')
        return {
          id: item.id,
          itemKind: item.itemKind,
          itemKindLabel: ItemKindLabel[item.itemKind],
          name: item.displayName(),
          size: item.size ?? '',
          conditionNote: item.conditionNote ?? '',
          serviceSummary: services || null,
        }
      }),
      billTotal: activeBill?.total ?? null,
    })
  }

  async finishWashing({ auth, params, request, response, session }: HttpContext) {
    const photo = request.file('photo', {
      size: '8mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp'],
    })
    if (!photo) {
      fieldError('photo', 'Foto bukti pencucian wajib diambil.', 'photo.required')
    }
    if (photo.hasErrors) {
      fieldError('photo', photo.errors[0]?.message ?? 'Foto bukti tidak valid.', 'photo.invalid')
    }

    const order = await this.workshop.finishWashing(Number(params.id), photo, auth.user!)
    session.flash('success', `Pencucian ${order.number()} selesai.`)
    return response.redirect().toRoute('staff.process.index')
  }

  async handOver({ auth, params, response, session }: HttpContext) {
    const order = await this.workshop.handOverOrder(Number(params.id), auth.user!)
    session.flash('success', `Pesanan ${order.number()} diserahkan dan selesai.`)
    return response.redirect().toRoute('staff.process.index')
  }

  async printLabel({ inertia, params }: HttpContext) {
    const { order, activeBill } = await this.workshop.getLabelContext(Number(params.id))

    const inspected = order.items.filter((i) => i.phase === OrderItemPhase.INSPECTED)
    const items =
      inspected.length > 0
        ? inspected
        : order.items.filter((i) => i.phase === OrderItemPhase.DECLARED)
    const deliveryAddress =
      order.addresses.find((a) => a.kind === OrderAddressKind.DELIVERY) ??
      order.addresses[0] ??
      null

    const isPaid =
      order.status === OrderStatus.IN_CLEANING ||
      order.status === OrderStatus.READY_FOR_DELIVERY ||
      order.status === OrderStatus.IN_DELIVERY ||
      order.status === OrderStatus.READY_FOR_COLLECTION ||
      order.status === OrderStatus.COMPLETED

    return inertia.render('staff/print/label', {
      label: {
        id: order.id,
        number: order.number(),
        returnMethod: order.returnMethod,
        returnMethodLabel:
          ReturnMethodLabel[order.returnMethod as ReturnMethod] ?? order.returnMethod,
        recipient: deliveryAddress?.recipientName ?? order.user?.fullName ?? 'Pelanggan',
        phone: deliveryAddress?.recipientPhone ?? order.user?.phone ?? null,
        address: deliveryAddress?.addressText ?? null,
        details: deliveryAddress?.details ?? null,
        itemCount: items.length,
        items: items.map((item) => item.displayName()),
        isPaid,
        due: activeBill?.total ?? null,
      },
    })
  }

  async printReceipt({ inertia, params }: HttpContext) {
    const { order, activeBill, paidPayment } = await this.workshop.getReceiptContext(
      Number(params.id)
    )

    const linesByItem = new Map<number, BillLine[]>()
    for (const line of activeBill?.lines ?? []) {
      const list = linesByItem.get(line.orderItemId) ?? []
      list.push(line)
      linesByItem.set(line.orderItemId, list)
    }

    const receiptItems = order.items.map((item) => {
      const lines = linesByItem.get(item.id) ?? []
      const main = lines.find((l) => l.serviceType === 'main') ?? null
      const addons = lines.filter((l) => l.serviceType === 'addon')
      const subtotal = lines.reduce((sum, l) => sum + l.chargedPrice, 0)
      return {
        name: item.displayName(),
        main: main ? { name: main.serviceName, price: main.chargedPrice } : null,
        addons: addons.map((a) => ({ name: a.serviceName, price: a.chargedPrice })),
        subtotal,
      }
    })

    return inertia.render('staff/print/receipt', {
      receipt: {
        id: order.id,
        number: order.number(),
        customer: order.user?.fullName ?? 'Pelanggan',
        createdAt: (activeBill?.createdAt ?? order.createdAt)
          .setZone(ZONE)
          .setLocale('id')
          .toFormat('d LLL yyyy HH:mm'),
        items: receiptItems,
        total: activeBill?.total ?? 0,
        // GUEST-9: the QR holds the plain order link; the 4 digits stay the lock (D152).
        trackUrl: new URL(urlFor('customer.orders.show', { id: order.id }), appUrl).href,
        trackAddress: `${new URL(appUrl).host}/lacak`,
        payment: paidPayment
          ? {
              method:
                PaymentMethodLabel[paidPayment.method as keyof typeof PaymentMethodLabel] ??
                paidPayment.method,
              paidAt: (paidPayment.paidAt ?? paidPayment.updatedAt)
                .setZone(ZONE)
                .setLocale('id')
                .toFormat('d LLL yyyy HH:mm'),
              cashReceived: paidPayment.cashReceived,
              change: paidPayment.changeAmount,
              transactionId: paidPayment.transactionId,
            }
          : null,
      },
    })
  }
}
