import type { AppData, Currency, DiscountType, Expense, Invoice, InvoiceItem, InvoiceStatus } from './types'
import { isInvoiceStatus } from './types'
import { sanitizeText } from './sanitize'
import { STORAGE_VERSION } from './storage'

export type ImportResult = { ok: true; data: AppData } | { ok: false; error: string }

const CURRENCIES: readonly Currency[] = ['SAR', 'EGP', 'USD']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCurrency(value: unknown): value is Currency {
  return typeof value === 'string' && (CURRENCIES as readonly string[]).includes(value)
}

function isDiscountType(value: unknown): value is DiscountType {
  return value === 'none' || value === 'percent' || value === 'amount'
}

export function exportDataJson(data: AppData): string {
  return JSON.stringify(
    { version: STORAGE_VERSION, invoices: data.invoices, expenses: data.expenses },
    null,
    2,
  )
}

function sanitizeItem(raw: unknown): InvoiceItem | null {
  if (!isRecord(raw)) return null
  if (typeof raw.id !== 'string' || typeof raw.description !== 'string') return null
  const qty = typeof raw.qty === 'number' ? raw.qty : 0
  const unitPriceMinor = typeof raw.unitPriceMinor === 'number' ? raw.unitPriceMinor : 0
  return {
    id: sanitizeText(raw.id),
    description: sanitizeText(raw.description),
    qty,
    unitPriceMinor,
  }
}

function sanitizeInvoice(raw: unknown): Invoice | null {
  if (!isRecord(raw)) return null
  if (typeof raw.id !== 'string' || typeof raw.number !== 'string' || typeof raw.clientName !== 'string') return null
  if (!Array.isArray(raw.items)) return null
  const items: InvoiceItem[] = []
  for (const entry of raw.items) {
    const item = sanitizeItem(entry)
    if (item === null) return null
    items.push(item)
  }
  const invoice: Invoice = {
    id: sanitizeText(raw.id),
    number: sanitizeText(raw.number),
    clientName: sanitizeText(raw.clientName),
    issueDate: typeof raw.issueDate === 'string' ? raw.issueDate : '',
    dueDate: typeof raw.dueDate === 'string' ? raw.dueDate : '',
    currency: isCurrency(raw.currency) ? raw.currency : 'SAR',
    status: isInvoiceStatus(raw.status) ? (raw.status as InvoiceStatus) : 'draft',
    items,
    discountType: isDiscountType(raw.discountType) ? raw.discountType : 'none',
    discountValue: typeof raw.discountValue === 'number' ? raw.discountValue : 0,
  }
  if (typeof raw.notes === 'string') return { ...invoice, notes: sanitizeText(raw.notes) }
  return invoice
}

function sanitizeExpense(raw: unknown): Expense | null {
  if (!isRecord(raw)) return null
  if (typeof raw.id !== 'string' || typeof raw.category !== 'string') return null
  return {
    id: sanitizeText(raw.id),
    category: sanitizeText(raw.category),
    description: typeof raw.description === 'string' ? sanitizeText(raw.description) : '',
    amountMinor: typeof raw.amountMinor === 'number' ? raw.amountMinor : 0,
    date: typeof raw.date === 'string' ? raw.date : '',
  }
}

export function importDataJson(text: string): ImportResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, error: 'invalid json' }
  }
  if (!isRecord(parsed)) return { ok: false, error: 'root must be an object' }
  if (!Array.isArray(parsed.invoices)) return { ok: false, error: 'invoices must be an array' }
  if (!Array.isArray(parsed.expenses)) return { ok: false, error: 'expenses must be an array' }

  const invoices: Invoice[] = []
  for (const entry of parsed.invoices) {
    const invoice = sanitizeInvoice(entry)
    if (invoice === null) return { ok: false, error: 'invalid invoice entry' }
    invoices.push(invoice)
  }
  const expenses: Expense[] = []
  for (const entry of parsed.expenses) {
    const expense = sanitizeExpense(entry)
    if (expense === null) return { ok: false, error: 'invalid expense entry' }
    expenses.push(expense)
  }
  return { ok: true, data: { version: STORAGE_VERSION, invoices, expenses } }
}
