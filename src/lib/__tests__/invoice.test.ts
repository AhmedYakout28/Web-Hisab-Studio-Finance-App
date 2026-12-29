import { describe, it, expect } from 'vitest'
import { computeTotals, lineTotal, filterInvoices } from '../invoice'
import { isInvoiceStatus, INVOICE_STATUSES } from '../types'
import { makeInvoice, makeItem } from './helpers'

describe('invoice math', () => {
  it('VAT 15% applies once at the boundary on the discounted base (VAT on discounted subtotal)', () => {
    // subtotal = 2*1500 + 1*2500 = 5500; percent 10 -> discount 550;
    // taxableBase = 4950; vat = roundHalfUp(4950*0.15) = roundHalfUp(742.5) = 743;
    // total = 4950 + 743 = 5693
    const inv = makeInvoice({
      items: [makeItem('A', 2, 1500), makeItem('B', 1, 2500)],
      discountType: 'percent',
      discountValue: 10,
    })
    const t = computeTotals(inv)
    expect(t.subtotal).toBe(5500)
    expect(t.discount).toBe(550)
    expect(t.taxableBase).toBe(4950)
    expect(t.vat).toBe(743)
    expect(t.total).toBe(5693)
  })

  it('discount percent is applied to the subtotal (percent discount)', () => {
    const inv = makeInvoice({ items: [makeItem()], discountType: 'percent', discountValue: 15 })
    // subtotal 1000 -> discount roundHalfUp(1000*15/100)=150; taxableBase 850; vat roundHalfUp(127.5)=128; total 978
    const t = computeTotals(inv)
    expect(t.subtotal).toBe(1000)
    expect(t.discount).toBe(150)
    expect(t.vat).toBe(128)
    expect(t.total).toBe(978)
  })

  it('discount amount is clamped to the subtotal (amount discount clamped)', () => {
    const inv = makeInvoice({ items: [makeItem()], discountType: 'amount', discountValue: 99999 })
    const t = computeTotals(inv)
    expect(t.discount).toBe(1000)
    expect(t.taxableBase).toBe(0)
    expect(t.vat).toBe(0)
    expect(t.total).toBe(0)
  })

  it('discount is EITHER percent or amount, never both', () => {
    const byPercent = makeInvoice({ items: [makeItem()], discountType: 'percent', discountValue: 50 })
    expect(computeTotals(byPercent).discount).toBe(500)
    const byAmount = makeInvoice({ items: [makeItem()], discountType: 'amount', discountValue: 300 })
    expect(computeTotals(byAmount).discount).toBe(300)
    const none = makeInvoice({ items: [makeItem()], discountType: 'none', discountValue: 0 })
    expect(computeTotals(none).discount).toBe(0)
  })

  it('lineTotal is qty * unitPriceMinor', () => {
    expect(lineTotal(makeItem('A', 3, 500))).toBe(1500)
  })

  it('invoice status model accepts draft/sent/paid/overdue', () => {
    expect(INVOICE_STATUSES).toEqual(['draft', 'sent', 'paid', 'overdue'])
    expect(isInvoiceStatus('paid')).toBe(true)
    expect(isInvoiceStatus('overdue')).toBe(true)
    expect(isInvoiceStatus('bogus')).toBe(false)
  })

  it('search filter matches client name or invoice number', () => {
    const acme = makeInvoice({ id: '1', clientName: 'Acme', number: 'INV-1' })
    const globex = makeInvoice({ id: '2', clientName: 'Globex', number: 'INV-2', status: 'paid' })
    expect(filterInvoices([acme, globex], { query: 'acme' })).toEqual([acme])
    expect(filterInvoices([acme, globex], { query: 'INV-2' })).toEqual([globex])
    expect(filterInvoices([acme, globex], { status: 'paid' })).toEqual([globex])
  })
})
