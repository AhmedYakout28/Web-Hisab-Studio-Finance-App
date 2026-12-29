import type { Expense, Invoice, InvoiceItem } from '../types'

export function makeItem(description = 'Item', qty = 1, unitPriceMinor = 1000): InvoiceItem {
  return { id: `item-${description}`, description, qty, unitPriceMinor }
}

export function makeInvoice(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: 'inv-1',
    number: 'INV-001',
    clientName: 'Acme',
    issueDate: '2026-01-01',
    dueDate: '2026-02-01',
    currency: 'SAR',
    status: 'sent',
    items: [makeItem()],
    discountType: 'none',
    discountValue: 0,
    ...overrides,
  }
}

export function makeExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: 'exp-1',
    category: 'office',
    description: 'Stationery',
    amountMinor: 500,
    date: '2026-01-05',
    ...overrides,
  }
}
