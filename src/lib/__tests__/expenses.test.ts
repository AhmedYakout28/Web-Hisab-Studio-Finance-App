import { describe, it, expect } from 'vitest'
import { createExpense, removeExpense, updateExpense, totalExpenses, netProfit } from '../expenses'
import { computeTotals } from '../invoice'
import { makeInvoice, makeExpense } from './helpers'

describe('expenses', () => {
  it('createExpense assigns id and stores fields', () => {
    const e = createExpense({ category: 'travel', description: 'Flight', amountMinor: 25000, date: '2026-01-10' })
    expect(e.id).toBeTruthy()
    expect(e.category).toBe('travel')
    expect(e.amountMinor).toBe(25000)
  })

  it('removeExpense drops only the target id', () => {
    const a = makeExpense({ id: 'a' })
    const b = makeExpense({ id: 'b' })
    expect(removeExpense([a, b], 'a')).toEqual([b])
  })

  it('updateExpense replaces the target and keeps the others', () => {
    const a = makeExpense({ id: 'a', amountMinor: 100 })
    const b = makeExpense({ id: 'b', amountMinor: 200 })
    const updated = makeExpense({ id: 'a', amountMinor: 999 })
    const result = updateExpense([a, b], updated)
    expect(result[0].amountMinor).toBe(999)
    expect(result[1].amountMinor).toBe(200)
  })

  it('totalExpenses sums minor units', () => {
    const a = makeExpense({ amountMinor: 500 })
    const b = makeExpense({ id: 'b', amountMinor: 1250 })
    expect(totalExpenses([a, b])).toBe(1750)
  })

  it('netProfit subtracts expenses from paid invoice totals', () => {
    // paid invoice: one line qty 2 * 1000 = 2000 -> vat 300 -> total 2300
    const paid = makeInvoice({ id: 'p', status: 'paid', items: [{ id: 'i', description: 'x', qty: 2, unitPriceMinor: 1000 }] })
    const sent = makeInvoice({ id: 's', status: 'sent', clientName: 'Other' })
    expect(computeTotals(paid).total).toBe(2300)
    const expenses = [makeExpense({ amountMinor: 300 }), makeExpense({ id: 'b', amountMinor: 200 })]
    expect(netProfit([paid, sent], expenses)).toBe(2300 - 500)
  })
})
