import type { DiscountType, Invoice, InvoiceItem, InvoiceStatus } from './types'
import { roundHalfUp } from './money'

export const VAT_RATE = 0.15

export interface InvoiceTotals {
  subtotal: number
  discount: number
  taxableBase: number
  vat: number
  total: number
}

export interface InvoiceFilter {
  query?: string
  status?: InvoiceStatus | 'all'
}

export function lineTotal(item: InvoiceItem): number {
  return item.qty * item.unitPriceMinor
}

/** Discount is EITHER percent OR amount (single active discountType). */
export function computeDiscount(subtotal: number, type: DiscountType, value: number): number {
  if (type === 'percent') {
    const raw = roundHalfUp((subtotal * value) / 100)
    return Math.max(0, Math.min(raw, subtotal))
  }
  if (type === 'amount') {
    return Math.max(0, Math.min(value, subtotal))
  }
  return 0
}

export function computeTotals(invoice: Invoice): InvoiceTotals {
  const subtotal = invoice.items.reduce((sum, item) => sum + lineTotal(item), 0)
  const discount = computeDiscount(subtotal, invoice.discountType, invoice.discountValue)
  const taxableBase = subtotal - discount
  const vat = roundHalfUp(taxableBase * VAT_RATE)
  const total = taxableBase + vat
  return { subtotal, discount, taxableBase, vat, total }
}

export function filterInvoices(invoices: Invoice[], filter: InvoiceFilter = {}): Invoice[] {
  const query = (filter.query ?? '').trim().toLowerCase()
  const status = filter.status ?? 'all'
  return invoices.filter((inv) => {
    if (status !== 'all' && inv.status !== status) return false
    if (query === '') return true
    return (
      inv.clientName.toLowerCase().includes(query) ||
      inv.number.toLowerCase().includes(query)
    )
  })
}
